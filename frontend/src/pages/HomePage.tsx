import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchGaps } from '../services/api';
import type { SearchFilters } from '../types';

const EXAMPLE_QUERIES = [
    'Graph Neural Networks for Drug Discovery',
    'Federated Learning Privacy Preserving',
    'Vision Transformers Medical Imaging',
    'Reinforcement Learning Robotics',
    'Large Language Models Reasoning',
    'Neural Architecture Search Efficient',
];

export default function HomePage() {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState<SearchFilters>({
        year_start: 2020,
        year_end: 2026,
        min_citations: 5,
        max_papers: 5000,
        max_repos: 1000,
    });

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setError('');

        try {
            const result = await searchGaps({ query: query.trim(), filters });
            navigate(`/processing/${result.query_id}`);
        } catch (err: any) {
            setError(err?.response?.data?.detail || 'Failed to start analysis. Is the backend running?');
            setLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSearch();
    };

    return (
        <div style={{ maxWidth: 800, margin: '0 auto', paddingTop: 80 }}>
            {/* Hero */}
            <div className="text-center animate-fade-in-up">
                <h1 style={{
                    fontSize: '3.5rem',
                    fontWeight: 900,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.1,
                    marginBottom: 16,
                    background: 'var(--gradient-primary)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}>
                    Discover Research Gaps
                </h1>
                <p style={{
                    fontSize: '1.25rem',
                    color: 'var(--text-secondary)',
                    maxWidth: 560,
                    margin: '0 auto 40px',
                    lineHeight: 1.5,
                }}>
                    AI-powered discovery of untapped research opportunities in Machine Learning.
                    Analyze papers, repos, and trends to find your next breakthrough.
                </p>
            </div>

            {/* Search Bar */}
            <div className="animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                <div style={{
                    display: 'flex',
                    gap: 12,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xl)',
                    padding: 8,
                    boxShadow: 'var(--shadow-lg)',
                }}>
                    <input
                        id="search-input"
                        className="input"
                        style={{
                            border: 'none',
                            background: 'transparent',
                            flex: 1,
                            fontSize: '1.0625rem',
                        }}
                        placeholder="Enter a research topic, e.g. 'Graph Neural Networks'"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                    />
                    <button
                        id="search-btn"
                        className="btn btn-primary btn-lg"
                        onClick={handleSearch}
                        disabled={loading || !query.trim()}
                        style={{ borderRadius: 'var(--radius-lg)', minWidth: 140 }}
                    >
                        {loading ? (
                            <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
                        ) : (
                            '🔍 Analyze'
                        )}
                    </button>
                </div>

                {error && (
                    <p style={{
                        color: 'var(--error)',
                        marginTop: 12,
                        fontSize: '0.875rem',
                        textAlign: 'center',
                    }}>
                        {error}
                    </p>
                )}
            </div>

            {/* Filters Toggle */}
            <div className="text-center mt-16 animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
                <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowFilters(!showFilters)}
                    style={{ margin: '0 auto' }}
                >
                    {showFilters ? '▲ Hide Filters' : '▼ Advanced Filters'}
                </button>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="card mt-16 animate-fade-in-up" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 16,
                }}>
                    <div>
                        <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>
                            Year Start
                        </label>
                        <input
                            className="input"
                            type="number"
                            value={filters.year_start}
                            onChange={(e) => setFilters({ ...filters, year_start: +e.target.value })}
                            min={2000}
                            max={2026}
                        />
                    </div>
                    <div>
                        <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>
                            Year End
                        </label>
                        <input
                            className="input"
                            type="number"
                            value={filters.year_end}
                            onChange={(e) => setFilters({ ...filters, year_end: +e.target.value })}
                            min={2000}
                            max={2026}
                        />
                    </div>
                    <div>
                        <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>
                            Min Citations
                        </label>
                        <input
                            className="input"
                            type="number"
                            value={filters.min_citations}
                            onChange={(e) => setFilters({ ...filters, min_citations: +e.target.value })}
                            min={0}
                        />
                    </div>
                    <div>
                        <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>
                            Max Papers
                        </label>
                        <input
                            className="input"
                            type="number"
                            value={filters.max_papers}
                            onChange={(e) => setFilters({ ...filters, max_papers: +e.target.value })}
                            min={100}
                            max={10000}
                        />
                    </div>
                </div>
            )}

            {/* Example Queries */}
            <div className="mt-24 animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
                <p style={{
                    textAlign: 'center',
                    fontSize: '0.875rem',
                    color: 'var(--text-muted)',
                    marginBottom: 16,
                }}>
                    Try an example query:
                </p>
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'center',
                }}>
                    {EXAMPLE_QUERIES.map((q) => (
                        <button
                            key={q}
                            className="btn btn-secondary btn-sm"
                            onClick={() => setQuery(q)}
                            style={{ fontSize: '0.8125rem' }}
                        >
                            {q}
                        </button>
                    ))}
                </div>
            </div>

            {/* Feature Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 16,
                marginTop: 64,
            }} className="animate-fade-in-up" >
                {[
                    { icon: '📄', title: 'Paper Analysis', desc: 'Analyzes thousands of papers from Semantic Scholar' },
                    { icon: '🧠', title: 'Gap Detection', desc: 'Uses NLP + network analysis to find research gaps' },
                    { icon: '💡', title: 'AI Questions', desc: 'LLM-powered research question generation' },
                ].map((f) => (
                    <div className="card text-center" key={f.title} style={{ padding: 32 }}>
                        <div style={{ fontSize: '2rem', marginBottom: 12 }}>{f.icon}</div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 8 }}>{f.title}</h3>
                        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{f.desc}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
