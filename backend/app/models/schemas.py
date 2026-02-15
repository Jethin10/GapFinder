"""
SQLAlchemy ORM models + Pydantic request/response schemas.
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field
from sqlalchemy import (
    Column,
    DateTime,
    Float,
    Integer,
    String,
    Text,
    func,
)
from app.models.database import Base


# ═══════════════════════════════════════════════════════════════
#  SQLAlchemy ORM Models
# ═══════════════════════════════════════════════════════════════

class PaperModel(Base):
    """Academic paper from Semantic Scholar."""
    __tablename__ = "papers"

    id = Column(String(64), primary_key=True)  # Semantic Scholar paper ID
    query_id = Column(Integer, index=True)
    title = Column(Text, nullable=False)
    abstract = Column(Text)
    authors = Column(Text)  # JSON array string
    year = Column(Integer, index=True)
    citation_count = Column(Integer, default=0, index=True)
    venue = Column(String(256))
    url = Column(Text)
    doi = Column(String(128))
    fields_of_study = Column(Text)  # JSON array string
    references = Column(Text)  # JSON array of paper IDs
    topic_id = Column(Integer)  # assigned after clustering
    embedding_id = Column(Integer)  # index in FAISS
    created_at = Column(DateTime, default=func.now())

    def get_authors(self) -> list[str]:
        if self.authors:
            return json.loads(self.authors)
        return []

    def get_references(self) -> list[str]:
        if self.references:
            return json.loads(self.references)
        return []


class RepositoryModel(Base):
    """GitHub repository."""
    __tablename__ = "repositories"

    id = Column(String(128), primary_key=True)  # GitHub repo ID
    query_id = Column(Integer, index=True)
    name = Column(String(256), nullable=False)
    full_name = Column(String(256), nullable=False)
    description = Column(Text)
    stars = Column(Integer, default=0, index=True)
    forks = Column(Integer, default=0)
    language = Column(String(64))
    topics = Column(Text)  # JSON array string
    last_updated = Column(DateTime)
    repo_created_at = Column(DateTime)
    url = Column(Text)
    readme_content = Column(Text)
    topic_id = Column(Integer)  # assigned after clustering
    fetched_at = Column(DateTime, default=func.now())

    def get_topics(self) -> list[str]:
        if self.topics:
            return json.loads(self.topics)
        return []


class TopicModel(Base):
    """Extracted research topic / cluster."""
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query_id = Column(Integer, index=True)
    label = Column(String(256), nullable=False)
    keywords = Column(Text)  # JSON array string
    paper_count = Column(Integer, default=0)
    repo_count = Column(Integer, default=0)
    avg_citations = Column(Float, default=0.0)
    growth_rate = Column(Float, default=0.0)  # year-over-year %
    trend = Column(String(32))  # "emerging", "growing", "stable", "declining"
    created_at = Column(DateTime, default=func.now())


class GapModel(Base):
    """Identified research or implementation gap."""
    __tablename__ = "gaps"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query_id = Column(Integer, index=True)
    gap_type = Column(String(50))  # research, implementation, cross_domain, documentation
    title = Column(Text, nullable=False)
    description = Column(Text)
    paper_count = Column(Integer, default=0)
    repo_count = Column(Integer, default=0)
    gap_score = Column(Float, default=0.0, index=True)
    novelty_score = Column(Float, default=0.0)
    feasibility_score = Column(Float, default=0.0)
    impact_score = Column(Float, default=0.0)
    demand_score = Column(Float, default=0.0)
    evidence = Column(Text)  # JSON object string
    research_questions = Column(Text)  # JSON array string
    related_paper_ids = Column(Text)  # JSON array of paper IDs
    topic_id = Column(Integer)
    created_at = Column(DateTime, default=func.now())


class QueryModel(Base):
    """User search query / analysis session."""
    __tablename__ = "queries"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query_text = Column(Text, nullable=False)
    filters = Column(Text)  # JSON object string
    status = Column(String(20), default="pending")  # pending, processing, completed, failed
    progress = Column(Integer, default=0)  # 0-100
    current_step = Column(String(256))
    papers_count = Column(Integer, default=0)
    repos_count = Column(Integer, default=0)
    topics_count = Column(Integer, default=0)
    gaps_count = Column(Integer, default=0)
    processing_time = Column(Integer)  # seconds
    error_message = Column(Text)
    created_at = Column(DateTime, default=func.now())
    completed_at = Column(DateTime)


# ═══════════════════════════════════════════════════════════════
#  Pydantic Request / Response Schemas
# ═══════════════════════════════════════════════════════════════

class SearchFilters(BaseModel):
    year_start: int = 2020
    year_end: int = 2026
    min_citations: int = 5
    max_papers: int = 5000
    max_repos: int = 1000


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=256, description="Research topic")
    filters: SearchFilters = SearchFilters()


class SearchResponse(BaseModel):
    query_id: int
    status: str
    estimated_time: int  # seconds


class StatusResponse(BaseModel):
    query_id: int
    status: str
    progress: int
    current_step: Optional[str] = None
    estimated_completion: Optional[str] = None


class PaperOut(BaseModel):
    id: str
    title: str
    abstract: Optional[str] = None
    authors: list[str] = []
    year: Optional[int] = None
    citation_count: int = 0
    venue: Optional[str] = None
    url: Optional[str] = None


class GapOut(BaseModel):
    id: int
    gap_type: str
    title: str
    description: Optional[str] = None
    paper_count: int = 0
    repo_count: int = 0
    gap_score: float = 0.0
    novelty_score: float = 0.0
    feasibility_score: float = 0.0
    impact_score: float = 0.0
    demand_score: float = 0.0
    research_questions: list[str] = []
    trend: Optional[str] = None


class TopicOut(BaseModel):
    id: int
    label: str
    keywords: list[str] = []
    paper_count: int = 0
    repo_count: int = 0
    growth_rate: float = 0.0
    trend: Optional[str] = None
    year_distribution: dict[int, int] = {}


class VisualizationNode(BaseModel):
    id: str
    label: str
    group: int = 0
    size: float = 1.0
    color: Optional[str] = None
    paper_count: int = 0
    repo_count: int = 0
    gap_score: float = 0.0


class VisualizationEdge(BaseModel):
    source: str
    target: str
    weight: float = 1.0


class ResultsResponse(BaseModel):
    query_id: int
    query_text: str
    summary: dict
    gaps: list[GapOut]
    topics: list[TopicOut]
    visualization_data: dict  # {nodes: [], edges: []}


class GapDetailResponse(GapOut):
    evidence: Optional[dict] = None
    related_papers: list[PaperOut] = []
    related_gaps: list[GapOut] = []


class ExportRequest(BaseModel):
    query_id: int
    format: str = "markdown"  # pdf, markdown, json, bibtex
    include: list[str] = ["gaps", "questions", "papers"]
