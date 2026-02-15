// ── GapFinder API Client ──────────────────────────────────────

import axios from 'axios';
import type {
    SearchRequest,
    SearchResponse,
    StatusResponse,
    ResultsResponse,
    GapDetail,
} from '../types';

const api = axios.create({
    baseURL: '/api/v1',
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
});

export const searchGaps = async (data: SearchRequest): Promise<SearchResponse> => {
    const response = await api.post('/search', data);
    return response.data;
};

export const getStatus = async (queryId: number): Promise<StatusResponse> => {
    const response = await api.get(`/status/${queryId}`);
    return response.data;
};

export const getResults = async (queryId: number): Promise<ResultsResponse> => {
    const response = await api.get(`/results/${queryId}`);
    return response.data;
};

export const getGapDetail = async (gapId: number): Promise<GapDetail> => {
    const response = await api.get(`/gaps/${gapId}`);
    return response.data;
};

export const exportResults = async (
    queryId: number,
    format: string = 'markdown'
): Promise<any> => {
    const response = await api.post('/export', {
        query_id: queryId,
        format,
        include: ['gaps', 'questions', 'papers'],
    });
    return response.data;
};

export default api;
