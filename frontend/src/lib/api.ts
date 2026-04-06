export interface SearchFilters {
  year_start?: number;
  year_end?: number;
  min_citations?: number;
  max_papers?: number;
  max_repos?: number;
}

export interface SearchRequest {
  query: string;
  filters?: SearchFilters;
}

export interface SearchResponse {
  query_id: number;
  status: 'processing';
  estimated_time: number;
}

export interface StatusResponse {
  query_id: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  current_step: string;
  estimated_completion?: string | null;
}

export interface Gap {
  id: number;
  gap_type: 'research' | 'implementation' | 'cross_domain' | 'documentation' | string;
  title: string;
  description: string;
  paper_count: number;
  repo_count: number;
  gap_score: number;
  novelty_score: number;
  feasibility_score: number;
  impact_score: number;
  demand_score: number;
  research_questions: string[];
}

export interface Topic {
  id: number;
  label: string;
  keywords: string[];
  paper_count: number;
  repo_count: number;
  growth_rate: number;
  trend: 'emerging' | 'growing' | 'stable' | 'declining' | 'unknown' | string;
}

export interface ResultsResponse {
  query_id: number;
  query_text: string;
  summary: {
    papers_analyzed: number;
    repos_analyzed: number;
    topics_identified: number;
    gaps_identified: number;
    processing_time: number;
  };
  gaps: Gap[];
  topics: Topic[];
  visualization_data: {
    nodes: Array<Record<string, unknown>>;
    edges: Array<Record<string, unknown>>;
  };
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  return response.json() as Promise<T>;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') {
      return data.detail;
    }
    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((item: { msg?: string }) => item.msg)
        .filter(Boolean)
        .join(', ');
    }
  } catch {
    // Fall through to status text.
  }

  return response.statusText || 'Request failed';
}

export const api = {
  search(req: SearchRequest): Promise<SearchResponse> {
    return request<SearchResponse>('/search', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  },

  getStatus(queryId: number): Promise<StatusResponse> {
    return request<StatusResponse>(`/status/${queryId}`);
  },

  getResults(queryId: number): Promise<ResultsResponse> {
    return request<ResultsResponse>(`/results/${queryId}`);
  },

  exportResults(queryId: number, format: 'json' | 'markdown') {
    return request<{ format: string; content: unknown }>('/export', {
      method: 'POST',
      body: JSON.stringify({
        query_id: queryId,
        format,
      }),
    });
  },
};
