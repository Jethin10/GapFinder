"""
API routes for GapFinder.
"""

import asyncio
import json
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from loguru import logger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.database import get_db
from app.models.schemas import (
    ExportRequest,
    GapDetailResponse,
    GapModel,
    GapOut,
    PaperModel,
    PaperOut,
    QueryModel,
    ResultsResponse,
    SearchRequest,
    SearchResponse,
    StatusResponse,
    TopicModel,
    TopicOut,
)
from app.tasks.pipeline import run_pipeline, task_store

router = APIRouter()


# ═══════════════════════════════════════════════════════════════
#  POST /search — initiate gap analysis
# ═══════════════════════════════════════════════════════════════

@router.post("/search", response_model=SearchResponse)
async def search(
    request: SearchRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Initiate a new gap analysis for a research topic."""
    logger.info(f"🚀 RECEIVED SEARCH REQUEST: '{request.query}'")

    # Create query record
    query = QueryModel(
        query_text=request.query,
        filters=json.dumps(request.filters.model_dump()),
        status="pending",
        progress=0,
        current_step="Initializing...",
    )
    db.add(query)
    await db.commit()
    await db.refresh(query)

    # Initialize task store
    task_store[query.id] = {
        "progress": 0,
        "current_step": "Starting analysis...",
        "status": "processing",
    }

    # Launch pipeline in background
    background_tasks.add_task(
        run_pipeline,
        query.id,
        request.query,
        request.filters.model_dump(),
    )

    # Estimate time based on paper count
    estimated_seconds = min(request.filters.max_papers // 10, 600)

    return SearchResponse(
        query_id=query.id,
        status="processing",
        estimated_time=estimated_seconds,
    )


# ═══════════════════════════════════════════════════════════════
#  GET /status/{query_id} — check processing status
# ═══════════════════════════════════════════════════════════════

@router.get("/status/{query_id}", response_model=StatusResponse)
async def get_status(query_id: int, db: AsyncSession = Depends(get_db)):
    """Check the processing status of a gap analysis."""
    # First check in-memory store (fastest)
    if query_id in task_store:
        task = task_store[query_id]
        return StatusResponse(
            query_id=query_id,
            status=task["status"],
            progress=task["progress"],
            current_step=task.get("current_step"),
        )

    # Fall back to DB
    result = await db.execute(
        select(QueryModel).where(QueryModel.id == query_id)
    )
    query = result.scalar_one_or_none()

    if not query:
        raise HTTPException(status_code=404, detail="Query not found")

    return StatusResponse(
        query_id=query.id,
        status=query.status,
        progress=query.progress,
        current_step=query.current_step,
    )


# ═══════════════════════════════════════════════════════════════
#  GET /results/{query_id} — get full results
# ═══════════════════════════════════════════════════════════════

@router.get("/results/{query_id}", response_model=ResultsResponse)
async def get_results(query_id: int, db: AsyncSession = Depends(get_db)):
    """Get the full gap analysis results."""
    # Get query info
    result = await db.execute(
        select(QueryModel).where(QueryModel.id == query_id)
    )
    query = result.scalar_one_or_none()

    if not query:
        raise HTTPException(status_code=404, detail="Query not found")

    if query.status != "completed":
        raise HTTPException(
            status_code=400,
            detail=f"Query is still {query.status}. Check /status/{query_id}",
        )

    # Get gaps
    gap_result = await db.execute(
        select(GapModel)
        .where(GapModel.query_id == query_id)
        .order_by(GapModel.gap_score.desc())
    )
    gap_models = gap_result.scalars().all()

    gaps = []
    for g in gap_models:
        try:
            questions = json.loads(g.research_questions) if g.research_questions else []
        except (json.JSONDecodeError, TypeError):
            questions = []

        gaps.append(GapOut(
            id=g.id,
            gap_type=g.gap_type or "research",
            title=g.title,
            description=g.description,
            paper_count=g.paper_count or 0,
            repo_count=g.repo_count or 0,
            gap_score=g.gap_score or 0.0,
            novelty_score=g.novelty_score or 0.0,
            feasibility_score=g.feasibility_score or 0.0,
            impact_score=g.impact_score or 0.0,
            demand_score=g.demand_score or 0.0,
            research_questions=questions,
        ))

    # Get topics
    topic_result = await db.execute(
        select(TopicModel)
        .where(TopicModel.query_id == query_id)
        .order_by(TopicModel.paper_count.desc())
    )
    topic_models = topic_result.scalars().all()

    topics = []
    for t in topic_models:
        try:
            keywords = json.loads(t.keywords) if t.keywords else []
        except (json.JSONDecodeError, TypeError):
            keywords = []

        topics.append(TopicOut(
            id=t.id,
            label=t.label,
            keywords=keywords,
            paper_count=t.paper_count or 0,
            repo_count=t.repo_count or 0,
            growth_rate=t.growth_rate or 0.0,
            trend=t.trend,
        ))

    # Get viz data from task store or generate basic structure
    viz_data = task_store.get(query_id, {}).get("viz_data", {"nodes": [], "edges": []})

    return ResultsResponse(
        query_id=query.id,
        query_text=query.query_text,
        summary={
            "papers_analyzed": query.papers_count or 0,
            "repos_analyzed": query.repos_count or 0,
            "topics_identified": query.topics_count or 0,
            "gaps_identified": query.gaps_count or 0,
            "processing_time": query.processing_time or 0,
        },
        gaps=gaps,
        topics=topics,
        visualization_data=viz_data,
    )


# ═══════════════════════════════════════════════════════════════
#  GET /gaps/{gap_id} — detailed gap info
# ═══════════════════════════════════════════════════════════════

@router.get("/gaps/{gap_id}", response_model=GapDetailResponse)
async def get_gap_detail(gap_id: int, db: AsyncSession = Depends(get_db)):
    """Get detailed information about a specific gap."""
    result = await db.execute(
        select(GapModel).where(GapModel.id == gap_id)
    )
    gap = result.scalar_one_or_none()

    if not gap:
        raise HTTPException(status_code=404, detail="Gap not found")

    # Parse JSON fields
    try:
        questions = json.loads(gap.research_questions) if gap.research_questions else []
    except (json.JSONDecodeError, TypeError):
        questions = []

    try:
        evidence = json.loads(gap.evidence) if gap.evidence else {}
    except (json.JSONDecodeError, TypeError):
        evidence = {}

    # Parse related paper IDs
    try:
        paper_ids = json.loads(gap.related_paper_ids) if gap.related_paper_ids else []
    except (json.JSONDecodeError, TypeError):
        paper_ids = []

    # Fetch related papers
    related_papers = []
    if paper_ids:
        paper_result = await db.execute(
            select(PaperModel).where(PaperModel.id.in_(paper_ids[:10]))
        )
        for p in paper_result.scalars().all():
            try:
                authors = json.loads(p.authors) if p.authors else []
            except (json.JSONDecodeError, TypeError):
                authors = []
            related_papers.append(PaperOut(
                id=p.id,
                title=p.title,
                abstract=p.abstract,
                authors=authors,
                year=p.year,
                citation_count=p.citation_count or 0,
                venue=p.venue,
                url=p.url,
            ))

    # If no explicit related papers, fetch top papers from same query
    if not related_papers:
        paper_result = await db.execute(
            select(PaperModel)
            .where(PaperModel.query_id == gap.query_id)
            .order_by(PaperModel.citation_count.desc())
            .limit(10)
        )
        for p in paper_result.scalars().all():
            try:
                authors = json.loads(p.authors) if p.authors else []
            except (json.JSONDecodeError, TypeError):
                authors = []
            related_papers.append(PaperOut(
                id=p.id,
                title=p.title,
                abstract=p.abstract,
                authors=authors,
                year=p.year,
                citation_count=p.citation_count or 0,
                venue=p.venue,
                url=p.url,
            ))

    # Fetch related gaps (same query, different gap)
    related_gap_result = await db.execute(
        select(GapModel)
        .where(GapModel.query_id == gap.query_id, GapModel.id != gap_id)
        .order_by(GapModel.gap_score.desc())
        .limit(5)
    )
    related_gaps = []
    for rg in related_gap_result.scalars().all():
        try:
            rg_questions = json.loads(rg.research_questions) if rg.research_questions else []
        except (json.JSONDecodeError, TypeError):
            rg_questions = []
        related_gaps.append(GapOut(
            id=rg.id,
            gap_type=rg.gap_type or "research",
            title=rg.title,
            description=rg.description,
            paper_count=rg.paper_count or 0,
            repo_count=rg.repo_count or 0,
            gap_score=rg.gap_score or 0.0,
            novelty_score=rg.novelty_score or 0.0,
            feasibility_score=rg.feasibility_score or 0.0,
            impact_score=rg.impact_score or 0.0,
            demand_score=rg.demand_score or 0.0,
            research_questions=rg_questions,
        ))

    return GapDetailResponse(
        id=gap.id,
        gap_type=gap.gap_type or "research",
        title=gap.title,
        description=gap.description,
        paper_count=gap.paper_count or 0,
        repo_count=gap.repo_count or 0,
        gap_score=gap.gap_score or 0.0,
        novelty_score=gap.novelty_score or 0.0,
        feasibility_score=gap.feasibility_score or 0.0,
        impact_score=gap.impact_score or 0.0,
        demand_score=gap.demand_score or 0.0,
        research_questions=questions,
        evidence=evidence,
        related_papers=related_papers,
        related_gaps=related_gaps,
    )


# ═══════════════════════════════════════════════════════════════
#  POST /export — export results
# ═══════════════════════════════════════════════════════════════

@router.post("/export")
async def export_results(request: ExportRequest, db: AsyncSession = Depends(get_db)):
    """Export gap analysis results."""
    # Get query
    result = await db.execute(
        select(QueryModel).where(QueryModel.id == request.query_id)
    )
    query = result.scalar_one_or_none()
    if not query:
        raise HTTPException(status_code=404, detail="Query not found")

    # Get gaps
    gap_result = await db.execute(
        select(GapModel)
        .where(GapModel.query_id == request.query_id)
        .order_by(GapModel.gap_score.desc())
    )
    gaps = gap_result.scalars().all()

    if request.format == "markdown":
        content = _generate_markdown(query, gaps)
        return {"format": "markdown", "content": content}
    elif request.format == "json":
        data = _generate_json(query, gaps)
        return {"format": "json", "content": data}
    else:
        return {"format": request.format, "content": "Format not yet supported"}


def _generate_markdown(query, gaps) -> str:
    """Generate markdown export."""
    lines = [
        f"# GapFinder Analysis: {query.query_text}",
        f"",
        f"**Papers Analyzed:** {query.papers_count or 0}",
        f"**Repositories Analyzed:** {query.repos_count or 0}",
        f"**Gaps Identified:** {query.gaps_count or 0}",
        f"",
        f"---",
        f"",
        f"## Identified Gaps",
        f"",
    ]

    for i, gap in enumerate(gaps, 1):
        try:
            questions = json.loads(gap.research_questions) if gap.research_questions else []
        except (json.JSONDecodeError, TypeError):
            questions = []

        lines.extend([
            f"### {i}. {gap.title}",
            f"",
            f"- **Type:** {gap.gap_type}",
            f"- **Score:** {gap.gap_score:.1f}/10",
            f"- **Papers:** {gap.paper_count} | **Repos:** {gap.repo_count}",
            f"",
            f"{gap.description or ''}",
            f"",
        ])

        if questions:
            lines.append("**Research Questions:**")
            for q in questions:
                lines.append(f"1. {q}")
            lines.append("")

        lines.append("---\n")

    return "\n".join(lines)


def _generate_json(query, gaps) -> dict:
    """Generate JSON export."""
    gap_list = []
    for gap in gaps:
        try:
            questions = json.loads(gap.research_questions) if gap.research_questions else []
        except (json.JSONDecodeError, TypeError):
            questions = []
        try:
            evidence = json.loads(gap.evidence) if gap.evidence else {}
        except (json.JSONDecodeError, TypeError):
            evidence = {}

        gap_list.append({
            "title": gap.title,
            "type": gap.gap_type,
            "score": gap.gap_score,
            "paper_count": gap.paper_count,
            "repo_count": gap.repo_count,
            "description": gap.description,
            "research_questions": questions,
            "evidence": evidence,
        })

    return {
        "query": query.query_text,
        "papers_analyzed": query.papers_count,
        "repos_analyzed": query.repos_count,
        "gaps": gap_list,
    }
