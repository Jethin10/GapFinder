// ── GapFinder TypeScript Interfaces ───────────────────────────

export interface SearchFilters {
    year_start: number;
    year_end: number;
    min_citations: number;
    max_papers: number;
    max_repos: number;
}

export interface SearchRequest {
    query: string;
    filters: SearchFilters;
}

export interface SearchResponse {
    query_id: number;
    status: string;
    estimated_time: number;
}

export interface StatusResponse {
    query_id: number;
    status: string;
    progress: number;
    current_step: string | null;
    estimated_completion: string | null;
}

export interface Paper {
    id: string;
    title: string;
    abstract?: string;
    authors: string[];
    year?: number;
    citation_count: number;
    venue?: string;
    url?: string;
}

export interface Gap {
    id: number;
    gap_type: string;
    title: string;
    description?: string;
    paper_count: number;
    repo_count: number;
    gap_score: number;
    novelty_score: number;
    feasibility_score: number;
    impact_score: number;
    demand_score: number;
    research_questions: string[];
    trend?: string;
}

export interface Topic {
    id: number;
    label: string;
    keywords: string[];
    paper_count: number;
    repo_count: number;
    growth_rate: number;
    trend?: string;
    year_distribution: Record<number, number>;
}

export interface VisualizationNode {
    id: string;
    label: string;
    group: number;
    size: number;
    color?: string;
    paper_count: number;
    repo_count: number;
    gap_score: number;
}

export interface VisualizationEdge {
    source: string;
    target: string;
    weight: number;
}

export interface ResultsSummary {
    papers_analyzed: number;
    repos_analyzed: number;
    topics_identified: number;
    gaps_identified: number;
    processing_time: number;
}

export interface ResultsResponse {
    query_id: number;
    query_text: string;
    summary: ResultsSummary;
    gaps: Gap[];
    topics: Topic[];
    visualization_data: {
        nodes: VisualizationNode[];
        edges: VisualizationEdge[];
    };
}

export interface GapDetail extends Gap {
    evidence?: Record<string, any>;
    related_papers: Paper[];
    related_gaps: Gap[];
}
