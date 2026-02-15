"""
Analysis pipeline — orchestrates the full gap discovery workflow as a background task.
"""

import asyncio
import json
import time
from datetime import datetime
from typing import Optional

from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.database import async_session
from app.models.schemas import (
    GapModel,
    PaperModel,
    QueryModel,
    RepositoryModel,
    TopicModel,
)
from app.services.ingestion.semantic_scholar import SemanticScholarConnector
from app.services.ingestion.open_alex import OpenAlexConnector
from app.services.ingestion.google_scholar import GoogleScholarConnector
from app.services.ingestion.github_connector import GitHubConnector
from app.services.analysis.embeddings import EmbeddingService
from app.services.analysis.topic_extractor import TopicExtractor
from app.services.analysis.citation_network import CitationNetworkAnalyzer
from app.services.analysis.trend_analyzer import TrendAnalyzer
from app.services.gap_detection.detector import GapDetector
from app.services.gap_detection.scorer import GapScorer
from app.services.question_gen.llm_generator import QuestionGenerator


# In-memory store for task progress (MVP — replace with Redis for production)
task_store: dict[int, dict] = {}


async def update_progress(query_id: int, progress: int, step: str):
    """Update task progress in memory and DB."""
    logger.info(f"🔄 Progress Update: {progress}% - {step}")
    
    # Update memory immediately
    task_store[query_id] = {
        "progress": progress,
        "current_step": step,
        "status": "processing",
    }
    
    # Try to update DB, but don't block/fail if locked
    try:
        async with async_session() as session:
            from sqlalchemy import update
            stmt = update(QueryModel).where(QueryModel.id == query_id).values(
                progress=progress,
                current_step=step,
                status="processing",
            )
            await session.execute(stmt)
            await session.commit()
    except Exception as e:
        logger.warning(f"⚠️ Failed to update DB progress (ignoring): {e}")


async def run_pipeline(query_id: int, query_text: str, filters: dict):
    """
    Run the full gap discovery pipeline.

    Steps:
        1. Fetch papers from Semantic Scholar
        2. Fetch repos from GitHub
        3. Generate embeddings
        4. Extract topics via clustering
        5. Build citation network
        6. Analyze temporal trends
        7. Detect gaps
        8. Score gaps
        9. Generate research questions

    Args:
        query_id: Database query ID
        query_text: User's search query
        filters: Search filters (year_start, year_end, min_citations, max_papers, max_repos)
    """
    start_time = time.time()
    logger.info(f"=== Starting pipeline for query #{query_id}: '{query_text}' ===")

    try:
        papers = [] # Initialize to avoid UnboundLocalError if all sources fail
        # ── Step 1: Fetch papers ───────────────────────────────
        await update_progress(query_id, 5, "Fetching papers from Semantic Scholar...")
        
        # Callback for detailed progress (sync wrapper for async update)
        def on_paper_progress(fetched, total, status_msg=None):
            if status_msg:
                # If there's a specific status (e.g. Rate Limit), show it
                asyncio.create_task(update_progress(query_id, 5, f"Fetching papers: {status_msg}"))
            else:
                # Otherwise just show counts
                pct = int(5 + (fetched / total) * 10) if total > 0 else 5
                asyncio.create_task(update_progress(query_id, pct, f"Fetched {fetched}/{total} papers..."))

        logger.info(f"Fetching papers for query: {query_text}")
        
        # Fallback chain: Google Scholar → OpenAlex → Semantic Scholar → Local DB

        # ── Start of cascading fallback chain ────────────────────────
        # We need a variable `papers` to be set. 
        # If it was set by Bohrium above, we are good.
        # If not, we enter the chain.
        
        if not papers: 
            # ── Fallback 1: Google Scholar (Primary Backup) ────────────────
            try:
                await update_progress(query_id, 5, "Fetching papers from Google Scholar...")
                gs_connector = GoogleScholarConnector()
                # Limit to 20 for GS to avoid blocks
                papers = await gs_connector.fetch_papers(
                    query=query_text,
                    limit=20, 
                    year_start=filters.get("year_start", 2020),
                    year_end=filters.get("year_end", 2026),
                    min_citations=filters.get("min_citations", 0),
                    on_progress=on_paper_progress,
                )
                if papers:
                    logger.info(f"Google Scholar success: {len(papers)} papers")
            except Exception as e_gs:
                logger.warning(f"⚠️ Google Scholar failed: {e_gs}")

        if not papers:
            # ── Fallback 2: OpenAlex (Secondary Backup) ────────────────────
            try:
                await update_progress(query_id, 5, "Google/Bohrium failed, trying OpenAlex...")
                open_alex = OpenAlexConnector()
                papers = await open_alex.fetch_papers(
                    query=query_text,
                    limit=filters.get("max_papers", 100),
                    # OpenAlex doesn't support all filters strictly in this connector yet, but passing them is good practice
                    year_start=filters.get("year_start", 2020),
                    year_end=filters.get("year_end", 2026),
                    min_citations=filters.get("min_citations", 0),
                    on_progress=on_paper_progress,
                )
                if papers:
                    logger.info(f"OpenAlex success: {len(papers)} papers")
            except Exception as e_oa:
                logger.warning(f"⚠️ OpenAlex failed: {e_oa}")

        if not papers:
             # ── Fallback 3: Semantic Scholar (Last Resort) ────────────────
            try:
                await update_progress(query_id, 5, "All primaries failed, trying Semantic Scholar...")
                scholar = SemanticScholarConnector()
                # Add a small delay to respect rate limits if we're hitting it hard
                await asyncio.sleep(3.0) 
                papers = await scholar.fetch_papers(
                    query=query_text,
                    limit=filters.get("max_papers", 100),
                    year_start=filters.get("year_start", 2020),
                    year_end=filters.get("year_end", 2026),
                    min_citations=filters.get("min_citations", 5),
                    on_progress=on_paper_progress,
                )
                if papers:
                    logger.info(f"Semantic Scholar success: {len(papers)} papers")
            except Exception as e_ss:
                 logger.error(f"❌ Semantic Scholar failed: {e_ss}")

        if not papers:
            # ── Fallback 4: Local Database (Offline/Demo Mode) ──────────────
            await update_progress(query_id, 5, "⚠️ APIs failed. Searching local database (Offline Mode)...")
            logger.warning("All external APIs failed. Attempting to fetch from local DB.")
            
            async with async_session() as session:
                from sqlalchemy import select, or_
                from app.models.schemas import PaperModel
                
                # Simple keyword match
                stmt = select(PaperModel).where(
                    or_(
                        PaperModel.title.ilike(f"%{query_text}%"),
                        PaperModel.abstract.ilike(f"%{query_text}%")
                    )
                ).limit(20)
                
                result = await session.execute(stmt)
                db_papers = result.scalars().all()
                
                if db_papers:
                    logger.info(f"✅ Found {len(db_papers)} papers in local DB.")
                    for p in db_papers:
                        papers.append({
                            "id": p.id,
                            "title": p.title,
                            "abstract": p.abstract,
                            "authors": p.authors,
                            "year": p.year,
                            "citation_count": p.citation_count,
                            "venue": p.venue,
                            "url": p.url,
                            "fields_of_study": p.fields_of_study,
                            "references": p.references
                        })
                else:
                    # If query specific search fails, return SEEDED papers if any
                    # This is purely for DEMO reliability
                    stmt_seed = select(PaperModel).where(PaperModel.query_id == -1).limit(10)
                    result_seed = await session.execute(stmt_seed)
                    seed_papers = result_seed.scalars().all()
                    if seed_papers:
                         logger.info(f"⚠️ No exact match in DB, returning {len(seed_papers)} seeded papers for demo.")
                         for p in seed_papers:
                            papers.append({
                                "id": p.id,
                                "title": p.title,
                                "abstract": p.abstract,
                                "authors": p.authors,
                                "year": p.year,
                                "citation_count": p.citation_count,
                                "venue": p.venue,
                                "url": p.url,
                                "fields_of_study": p.fields_of_study,
                                "references": p.references
                            })

        await update_progress(query_id, 15, f"Fetched {len(papers)} papers")
        logger.info(f"Step 1 complete: {len(papers)} papers")

        if not papers:
            await _fail_pipeline(query_id, "No papers found for this query. Try broader keywords.")
            return

        # ── Step 2: Fetch repos ────────────────────────────────
        await update_progress(query_id, 20, "Fetching repositories from GitHub...")

        github = GitHubConnector()
        repos = await github.fetch_repos(
            query=query_text,
            min_stars=10,
            limit=filters.get("max_repos", 1000),
        )

        await update_progress(query_id, 30, f"Fetched {len(repos)} repositories")
        logger.info(f"Step 2 complete: {len(repos)} repos")

        # ── Step 3: Save raw data to DB ────────────────────────
        await update_progress(query_id, 33, "Saving data to database...")
        await _save_papers(query_id, papers)
        await _save_repos(query_id, repos)

        # Prepare for analysis
        paper_data = papers
        abstracts = [p.get("abstract", "") for p in papers if p.get("abstract") and len(p.get("abstract", "")) > 10]

        if not abstracts:
            logger.warning("No abstracts found in fetched papers. Skipping content analysis.")
            await update_progress(query_id, 100, "Finished (No abstracts to analyze)")
            await _complete_pipeline(query_id, len(papers), len(repos), 0, 0, int(time.time() - start_time), {})
            return

        # ── Step 4: Generate embeddings ────────────────────────
        await update_progress(query_id, 38, f"Generating embeddings for {len(abstracts)} papers...")
        
        def _generate_embeddings(abstracts):
            service = EmbeddingService()
            # unique abstracts to save time
            unique_abstracts = list(set(abstracts))
            emb = service.encode(unique_abstracts)
            # map back to original size if needed, but for now just build index with unique
            service.build_index(emb, unique_abstracts)
            return emb, service

        embeddings, embedding_service = await asyncio.to_thread(_generate_embeddings, abstracts)

        await update_progress(query_id, 48, "Embeddings generated")
        logger.info(f"Step 4 complete: {embeddings.shape} embeddings")

        # ── Step 5: Extract topics ─────────────────────────────
        await update_progress(query_id, 50, "Extracting research topics...")

        async def _extract_topics_async(embeddings, abstracts, paper_data):
            # Dynamic min_cluster_size based on paper count
            min_size = max(5, len(paper_data) // 50)
            extractor = TopicExtractor(min_cluster_size=min_size)
            return await extractor.extract_topics(embeddings, abstracts, paper_data)

        topics = await _extract_topics_async(embeddings, abstracts, paper_data)

        await update_progress(query_id, 60, f"Found {len(topics)} topics")
        logger.info(f"Step 5 complete: {len(topics)} topics")

        if not topics:
            await _fail_pipeline(query_id, "Could not extract coherent topics. Try different keywords.")
            return

        # ── Step 6: Citation network ───────────────────────────
        await update_progress(query_id, 63, "Building citation network...")

        def _analyze_network(paper_data, topics):
            analyzer = CitationNetworkAnalyzer()
            analyzer.build_network(paper_data)
            analyzer.calculate_metrics()
            analyzer.find_communities()
            return analyzer.get_visualization_data(topics)

        viz_data = await asyncio.to_thread(_analyze_network, paper_data, topics)

        await update_progress(query_id, 70, "Citation network analyzed")
        logger.info("Step 6 complete: citation network")

        # ── Step 7: Temporal trends ────────────────────────────
        await update_progress(query_id, 73, "Analyzing temporal trends...")

        def _analyze_trends(topics):
            analyzer = TrendAnalyzer()
            return analyzer.analyze_trends(topics)

        topics = await asyncio.to_thread(_analyze_trends, topics)

        await update_progress(query_id, 78, "Trends analyzed")
        logger.info("Step 7 complete: trends")

        # ── Step 8: Detect gaps ────────────────────────────────
        await update_progress(query_id, 80, "Identifying research gaps...")

        def _detect_gaps(topics, repos, paper_data):
            detector = GapDetector()
            return detector.detect_gaps(topics, repos, paper_data)

        gaps = await asyncio.to_thread(_detect_gaps, topics, repos, paper_data)

        await update_progress(query_id, 85, f"Found {len(gaps)} gaps")
        logger.info(f"Step 8 complete: {len(gaps)} gaps")

        # ── Step 9: Score gaps ─────────────────────────────────
        await update_progress(query_id, 87, "Scoring gaps...")

        def _score_gaps(gaps, topics):
            scorer = GapScorer()
            return scorer.score_gaps(gaps, topics)

        gaps = await asyncio.to_thread(_score_gaps, gaps, topics)

        logger.info("Step 9 complete: gaps scored")

        # ── Step 10: Generate research questions & insights ────
        await update_progress(query_id, 90, "Generating strategic insights...")

        generator = QuestionGenerator()
        
        # Analyze top 10 gaps
        for gap in gaps[:10]:
            # Get related papers for this gap
            related = []
            topic_id = gap.get("topic_id")
            if topic_id is not None:
                # Find the topic that matches this gap
                for topic in topics:
                    if topic.get("cluster_id") == topic_id:
                        related = topic.get("papers", [])[:5]
                        break
            
            # 1. Generate deep strategic insight (replaces simple description)
            try:
                insight = await generator.generate_gap_insight(gap, related)
                if insight and len(insight) > 20:
                    gap["description"] = insight
            except Exception as e:
                logger.warning(f"Failed to generate insight for gap {gap.get('title')}: {e}")

            # 2. Generate actionable research questions
            try:
                questions = await generator.generate_questions(gap, related)
                gap["research_questions"] = questions
            except Exception as e:
                logger.warning(f"Failed to generate questions for gap: {e}")
                gap["research_questions"] = []

        await update_progress(query_id, 95, "Research questions generated")
        logger.info("Step 10 complete: questions & insights generated")

        # ── Step 11: Save results to DB ────────────────────────
        await update_progress(query_id, 97, "Saving results...")
        await _save_topics(query_id, topics)
        await _save_gaps(query_id, gaps)

        # ── Done ───────────────────────────────────────────────
        elapsed = int(time.time() - start_time)
        await _complete_pipeline(
            query_id, len(papers), len(repos), len(topics), len(gaps), elapsed, viz_data
        )

        logger.info(
            f"=== Pipeline complete for query #{query_id} in {elapsed}s ==="
        )

    except Exception as e:
        logger.exception(f"Pipeline failed for query #{query_id}: {e}")
        await _fail_pipeline(query_id, str(e))


async def _save_papers(query_id: int, papers: list[dict]):
    """Save papers to database."""
    async with async_session() as session:
        for paper in papers:
            model = PaperModel(
                id=paper["id"],
                query_id=query_id,
                title=paper.get("title", ""),
                abstract=paper.get("abstract"),
                authors=paper.get("authors"),
                year=paper.get("year"),
                citation_count=paper.get("citation_count", 0),
                venue=paper.get("venue"),
                url=paper.get("url"),
                fields_of_study=paper.get("fields_of_study"),
                references=paper.get("references"),
            )
            session.add(model)
        try:
            await session.commit()
        except Exception as e:
            await session.rollback()
            logger.warning(f"Some papers already exist, skipping: {e}")


async def _save_repos(query_id: int, repos: list[dict]):
    """Save repos to database."""
    async with async_session() as session:
        for repo in repos:
            model = RepositoryModel(
                id=repo["id"],
                query_id=query_id,
                name=repo.get("name", ""),
                full_name=repo.get("full_name", ""),
                description=repo.get("description"),
                stars=repo.get("stars", 0),
                forks=repo.get("forks", 0),
                language=repo.get("language"),
                topics=repo.get("topics"),
                url=repo.get("url"),
                readme_content=repo.get("readme_content"),
            )
            session.add(model)
        try:
            await session.commit()
        except Exception as e:
            await session.rollback()
            logger.warning(f"Some repos already exist, skipping: {e}")


async def _save_topics(query_id: int, topics: list[dict]):
    """Save topics to database."""
    async with async_session() as session:
        for topic in topics:
            model = TopicModel(
                query_id=query_id,
                label=topic.get("label", "Unknown"),
                keywords=json.dumps(topic.get("keywords", [])),
                paper_count=topic.get("paper_count", 0),
                repo_count=topic.get("repo_count", 0),
                avg_citations=topic.get("avg_citations", 0.0),
                growth_rate=topic.get("growth_rate", 0.0),
                trend=topic.get("trend"),
            )
            session.add(model)
        await session.commit()


async def _save_gaps(query_id: int, gaps: list[dict]):
    """Save gaps to database."""
    async with async_session() as session:
        for gap in gaps:
            model = GapModel(
                query_id=query_id,
                gap_type=gap.get("gap_type", "research"),
                title=gap.get("title", ""),
                description=gap.get("description"),
                paper_count=gap.get("paper_count", 0),
                repo_count=gap.get("repo_count", 0),
                gap_score=gap.get("gap_score", 0.0),
                novelty_score=gap.get("novelty_score", 0.0),
                feasibility_score=gap.get("feasibility_score", 0.0),
                impact_score=gap.get("impact_score", 0.0),
                demand_score=gap.get("demand_score", 0.0),
                evidence=json.dumps(gap.get("evidence", {})),
                research_questions=json.dumps(gap.get("research_questions", [])),
                topic_id=gap.get("topic_id"),
            )
            session.add(model)
        await session.commit()


async def _complete_pipeline(
    query_id: int, papers: int, repos: int, topics: int, gaps: int,
    elapsed: int, viz_data: dict
):
    """Mark pipeline as complete."""
    task_store[query_id] = {
        "progress": 100,
        "current_step": "Analysis complete",
        "status": "completed",
        "viz_data": viz_data,
    }
    async with async_session() as session:
        from sqlalchemy import update
        stmt = update(QueryModel).where(QueryModel.id == query_id).values(
            status="completed",
            progress=100,
            current_step="Analysis complete",
            papers_count=papers,
            repos_count=repos,
            topics_count=topics,
            gaps_count=gaps,
            processing_time=elapsed,
            completed_at=datetime.utcnow(),
        )
        await session.execute(stmt)
        await session.commit()


async def _fail_pipeline(query_id: int, error: str):
    """Mark pipeline as failed."""
    task_store[query_id] = {
        "progress": 0,
        "current_step": f"Failed: {error}",
        "status": "failed",
    }
    async with async_session() as session:
        from sqlalchemy import update
        stmt = update(QueryModel).where(QueryModel.id == query_id).values(
            status="failed",
            error_message=error,
        )
        await session.execute(stmt)
        await session.commit()
