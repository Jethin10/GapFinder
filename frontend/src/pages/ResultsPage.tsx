import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Search, FileText, GitBranch, Lightbulb, BarChart3, Network, BookOpen, Code2 } from 'lucide-react';
import { getResults, exportResults } from '../services/api';
import type { ResultsResponse, Gap, Topic } from '../types';

const GAP_TYPE_CONFIG: Record<string, { label: string; icon: typeof Lightbulb; color: string }> = {
    research: { label: 'Research', icon: Lightbulb, color: 'text-blue-500 bg-blue-50 border-blue-200' },
    implementation: { label: 'Implementation', icon: Code2, color: 'text-amber-600 bg-amber-50 border-amber-200' },
    cross_domain: { label: 'Cross-Domain', icon: GitBranch, color: 'text-purple-500 bg-purple-50 border-purple-200' },
};

const TREND_CONFIG: Record<string, { color: string; label: string }> = {
    emerging: { color: 'text-green-600 bg-green-50', label: '🚀 Emerging' },
    growing: { color: 'text-blue-600 bg-blue-50', label: '📈 Growing' },
    stable: { color: 'text-gray-600 bg-gray-50', label: '— Stable' },
    declining: { color: 'text-red-500 bg-red-50', label: '📉 Declining' },
};

export default function ResultsPage() {
    const { queryId } = useParams<{ queryId: string }>();
    const navigate = useNavigate();
    const [results, setResults] = useState<ResultsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState<'gaps' | 'topics'>('gaps');

    useEffect(() => {
        if (!queryId) return;
        (async () => {
            try {
                const data = await getResults(Number(queryId));
                setResults(data);
            } catch (err: any) {
                setError(err?.response?.data?.detail || 'Failed to load results');
            } finally {
                setLoading(false);
            }
        })();
    }, [queryId]);

    const handleExport = async (format: string) => {
        if (!queryId) return;
        try {
            const data = await exportResults(Number(queryId), format);
            if (format === 'markdown' || format === 'json') {
                const content = format === 'json' ? JSON.stringify(data.content, null, 2) : data.content;
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `gapfinder-results.${format === 'json' ? 'json' : 'md'}`;
                a.click();
                URL.revokeObjectURL(url);
            }
        } catch (err) {
            console.error('Export failed:', err);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-ink-muted font-medium">Loading results...</p>
                </div>
            </div>
        );
    }

    if (error || !results) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center px-6">
                <div className="text-center">
                    <p className="text-red-500 text-lg font-medium mb-4">{error || 'No results found'}</p>
                    <button
                        className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-display font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
                        onClick={() => navigate('/')}
                    >
                        <ArrowLeft size={14} /> New Search
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-50 pt-24 pb-16 px-6 lg:px-10">
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="max-w-6xl mx-auto"
            >
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-10">
                    <div>
                        <button
                            onClick={() => navigate('/')}
                            className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors mb-3"
                        >
                            <ArrowLeft size={14} /> Back to Search
                        </button>
                        <h1 className="text-2xl md:text-3xl font-display font-bold text-ink tracking-tight">
                            {results.query_text}
                        </h1>
                        <p className="text-sm text-ink-muted mt-1">
                            Processed in {results.summary.processing_time}s
                        </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                        <button
                            onClick={() => handleExport('markdown')}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-light bg-white border border-surface-200 px-4 py-2 rounded-xl hover:bg-surface-50 transition-colors"
                        >
                            <Download size={14} /> Export MD
                        </button>
                        <button
                            onClick={() => handleExport('json')}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-light bg-white border border-surface-200 px-4 py-2 rounded-xl hover:bg-surface-50 transition-colors"
                        >
                            <Download size={14} /> Export JSON
                        </button>
                        <button
                            onClick={() => navigate('/')}
                            className="inline-flex items-center gap-1.5 text-sm font-display font-semibold bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-xl transition-colors"
                        >
                            <Search size={14} /> New Search
                        </button>
                    </div>
                </div>

                {/* Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                    {[
                        { label: 'Papers Analyzed', value: results.summary.papers_analyzed, icon: BookOpen },
                        { label: 'Repos Analyzed', value: results.summary.repos_analyzed, icon: Code2 },
                        { label: 'Topics Found', value: results.summary.topics_identified, icon: BarChart3 },
                        { label: 'Gaps Identified', value: results.summary.gaps_identified, icon: Lightbulb },
                    ].map((stat) => (
                        <div key={stat.label} className="bg-white border border-surface-200 rounded-2xl p-5 shadow-card">
                            <stat.icon size={18} className="text-brand-500 mb-2" />
                            <div className="text-2xl font-display font-bold text-ink">{stat.value.toLocaleString()}</div>
                            <div className="text-xs text-ink-muted mt-0.5">{stat.label}</div>
                        </div>
                    ))}
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-8">
                    <button
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeTab === 'gaps'
                                ? 'bg-brand-500 text-white shadow-glow'
                                : 'bg-white border border-surface-200 text-ink-light hover:bg-surface-50'
                            }`}
                        onClick={() => setActiveTab('gaps')}
                    >
                        Gaps ({results.gaps.length})
                    </button>
                    <button
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeTab === 'topics'
                                ? 'bg-brand-500 text-white shadow-glow'
                                : 'bg-white border border-surface-200 text-ink-light hover:bg-surface-50'
                            }`}
                        onClick={() => setActiveTab('topics')}
                    >
                        Topics ({results.topics.length})
                    </button>
                </div>

                {/* Gap Cards */}
                {activeTab === 'gaps' && (
                    <div className="flex flex-col gap-4">
                        {results.gaps.map((gap, i) => (
                            <GapCard key={gap.id} gap={gap} rank={i + 1} onClick={() => navigate(`/gaps/${gap.id}`)} />
                        ))}
                        {results.gaps.length === 0 && (
                            <div className="bg-white border border-surface-200 rounded-2xl p-12 text-center shadow-card">
                                <p className="text-ink-muted">No gaps detected. Try a broader search query.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Topic Cards */}
                {activeTab === 'topics' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {results.topics.map((topic) => (
                            <TopicCard key={topic.id} topic={topic} />
                        ))}
                    </div>
                )}
            </motion.div>
        </div>
    );
}


/* ── Gap Card Component ──────────────────────────────────── */

function GapCard({ gap, rank, onClick }: { gap: Gap; rank: number; onClick: () => void }) {
    const scoreColor = gap.gap_score >= 7 ? 'text-green-500' :
        gap.gap_score >= 4 ? 'text-amber-500' : 'text-ink-muted';
    const scoreBg = gap.gap_score >= 7 ? 'bg-green-50 border-green-200' :
        gap.gap_score >= 4 ? 'bg-amber-50 border-amber-200' : 'bg-surface-50 border-surface-200';
    const typeConfig = GAP_TYPE_CONFIG[gap.gap_type] || GAP_TYPE_CONFIG.research;

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: rank * 0.05 }}
            className="bg-white border border-surface-200 rounded-2xl p-6 shadow-card hover:shadow-card-lg transition-shadow cursor-pointer group"
            onClick={onClick}
        >
            <div className="flex items-start gap-4">
                {/* Score */}
                <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center flex-shrink-0 border ${scoreBg}`}>
                    <span className={`text-lg font-display font-bold ${scoreColor}`}>{gap.gap_score.toFixed(1)}</span>
                    <span className="text-[0.6rem] text-ink-muted uppercase">Score</span>
                </div>

                <div className="flex-1 min-w-0">
                    {/* Meta */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="text-xs font-mono text-ink-muted">#{rank}</span>
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${typeConfig.color}`}>
                            {typeConfig.label}
                        </span>
                        {gap.trend && TREND_CONFIG[gap.trend] && (
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TREND_CONFIG[gap.trend].color}`}>
                                {TREND_CONFIG[gap.trend].label}
                            </span>
                        )}
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-base font-display font-semibold text-ink group-hover:text-brand-500 transition-colors mb-1">
                        {gap.title}
                    </h3>
                    <p className="text-sm text-ink-light line-clamp-2 mb-3">{gap.description}</p>

                    {/* Meta counts */}
                    <div className="flex items-center gap-4 text-xs text-ink-muted">
                        <span className="flex items-center gap-1"><BookOpen size={12} /> {gap.paper_count} papers</span>
                        <span className="flex items-center gap-1"><Code2 size={12} /> {gap.repo_count} repos</span>
                        {gap.research_questions.length > 0 && (
                            <span className="flex items-center gap-1"><Lightbulb size={12} /> {gap.research_questions.length} questions</span>
                        )}
                    </div>

                    {/* Score breakdown bars */}
                    <div className="grid grid-cols-2 gap-2 mt-3">
                        <ScoreBar label="Novelty" value={gap.novelty_score} color="bg-blue-400" />
                        <ScoreBar label="Feasibility" value={gap.feasibility_score} color="bg-green-400" />
                        <ScoreBar label="Impact" value={gap.impact_score} color="bg-amber-400" />
                        <ScoreBar label="Demand" value={gap.demand_score} color="bg-purple-400" />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}


/* ── Score Bar Component ─────────────────────────────────── */

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <div className="flex items-center gap-2">
            <span className="text-[0.65rem] text-ink-muted w-16 flex-shrink-0">{label}</span>
            <div className="flex-1 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${(value / 10) * 100}%` }} />
            </div>
            <span className="text-[0.65rem] font-mono text-ink-muted w-6 text-right">{value.toFixed(1)}</span>
        </div>
    );
}


/* ── Topic Card Component ────────────────────────────────── */

function TopicCard({ topic }: { topic: Topic }) {
    const trend = TREND_CONFIG[topic.trend || ''];
    return (
        <div className="bg-white border border-surface-200 rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-display font-semibold text-ink">{topic.label}</h3>
                {trend && (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trend.color}`}>{trend.label}</span>
                )}
            </div>

            <div className="flex gap-4 mb-3 text-xs text-ink-muted">
                <span className="flex items-center gap-1"><BookOpen size={12} /> {topic.paper_count} papers</span>
                <span className="flex items-center gap-1"><Code2 size={12} /> {topic.repo_count} repos</span>
            </div>

            {topic.growth_rate !== 0 && (
                <p className={`text-xs font-semibold mb-3 ${topic.growth_rate > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {topic.growth_rate > 0 ? '▲' : '▼'} {Math.abs(topic.growth_rate).toFixed(0)}% YoY growth
                </p>
            )}

            {topic.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {topic.keywords.slice(0, 5).map((kw) => (
                        <span key={kw} className="px-2 py-0.5 rounded-full bg-surface-100 text-ink-muted text-[0.7rem]">
                            {kw}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
