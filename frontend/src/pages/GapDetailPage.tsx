import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Code2, Lightbulb, ExternalLink, GitBranch } from 'lucide-react';
import { getGapDetail } from '../services/api';
import type { GapDetail } from '../types';

const GAP_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    research: { label: '🔬 Research Gap', color: 'text-blue-500 bg-blue-50 border-blue-200' },
    implementation: { label: '⚙️ Implementation Gap', color: 'text-amber-600 bg-amber-50 border-amber-200' },
    cross_domain: { label: '🔗 Cross-Domain Gap', color: 'text-purple-500 bg-purple-50 border-purple-200' },
};

export default function GapDetailPage() {
    const { gapId } = useParams<{ gapId: string }>();
    const navigate = useNavigate();
    const [gap, setGap] = useState<GapDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!gapId) return;
        (async () => {
            try {
                const data = await getGapDetail(Number(gapId));
                setGap(data);
            } catch (err: any) {
                setError(err?.response?.data?.detail || 'Failed to load gap details');
            } finally {
                setLoading(false);
            }
        })();
    }, [gapId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-ink-muted font-medium">Loading gap details...</p>
                </div>
            </div>
        );
    }

    if (error || !gap) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center px-6">
                <div className="text-center">
                    <p className="text-red-500 text-lg font-medium mb-4">{error || 'Gap not found'}</p>
                    <button
                        className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-display font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft size={14} /> Go Back
                    </button>
                </div>
            </div>
        );
    }

    const scoreColor = gap.gap_score >= 7 ? 'text-green-500' :
        gap.gap_score >= 4 ? 'text-amber-500' : 'text-ink-muted';
    const scoreRingColor = gap.gap_score >= 7 ? '#22c55e' :
        gap.gap_score >= 4 ? '#f59e0b' : '#94a3b8';
    const typeConfig = GAP_TYPE_CONFIG[gap.gap_type] || GAP_TYPE_CONFIG.research;

    return (
        <div className="min-h-screen bg-surface-50 pt-24 pb-16 px-6 lg:px-10">
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="max-w-4xl mx-auto"
            >
                {/* Back */}
                <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors mb-6"
                >
                    <ArrowLeft size={14} /> Back to Results
                </button>

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-start gap-6 mb-10">
                    <div className="flex-1">
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border mb-3 ${typeConfig.color}`}>
                            {typeConfig.label}
                        </span>
                        <h1 className="text-2xl md:text-3xl font-display font-bold text-ink tracking-tight mb-3">
                            {gap.title}
                        </h1>
                        <p className="text-ink-light leading-relaxed">{gap.description}</p>
                    </div>

                    {/* Score Ring */}
                    <div className="flex-shrink-0 w-24 h-24 relative">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="6" className="text-surface-100" />
                            <circle cx="50" cy="50" r="42" fill="none" stroke={scoreRingColor} strokeWidth="6"
                                strokeDasharray={`${gap.gap_score * 26.4} 264`} strokeLinecap="round" />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className={`text-2xl font-display font-bold ${scoreColor}`}>{gap.gap_score.toFixed(1)}</span>
                            <span className="text-[0.6rem] text-ink-muted uppercase tracking-wider">Score</span>
                        </div>
                    </div>
                </div>

                {/* Score Breakdown */}
                <div className="bg-white border border-surface-200 rounded-2xl p-6 shadow-card mb-6">
                    <h2 className="text-sm font-display font-semibold text-ink mb-5">Score Breakdown</h2>
                    <div className="flex flex-col gap-4">
                        <DetailScoreBar label="Novelty" value={gap.novelty_score} color="bg-blue-400" desc="How under-explored is this area?" />
                        <DetailScoreBar label="Feasibility" value={gap.feasibility_score} color="bg-green-400" desc="Can a researcher realistically pursue this?" />
                        <DetailScoreBar label="Impact" value={gap.impact_score} color="bg-amber-400" desc="How impactful would contributions be?" />
                        <DetailScoreBar label="Demand" value={gap.demand_score} color="bg-purple-400" desc="How much interest exists?" />
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-white border border-surface-200 rounded-2xl p-4 shadow-card text-center">
                        <BookOpen size={16} className="mx-auto text-brand-500 mb-1" />
                        <div className="text-xl font-display font-bold text-ink">{gap.paper_count}</div>
                        <div className="text-xs text-ink-muted">Papers</div>
                    </div>
                    <div className="bg-white border border-surface-200 rounded-2xl p-4 shadow-card text-center">
                        <Code2 size={16} className="mx-auto text-brand-500 mb-1" />
                        <div className="text-xl font-display font-bold text-ink">{gap.repo_count}</div>
                        <div className="text-xs text-ink-muted">Repos</div>
                    </div>
                    <div className="bg-white border border-surface-200 rounded-2xl p-4 shadow-card text-center">
                        <Lightbulb size={16} className="mx-auto text-brand-500 mb-1" />
                        <div className="text-xl font-display font-bold text-ink">{gap.research_questions.length}</div>
                        <div className="text-xs text-ink-muted">Questions</div>
                    </div>
                </div>

                {/* Research Questions */}
                {gap.research_questions.length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-sm font-display font-semibold text-ink mb-4 flex items-center gap-2">
                            <Lightbulb size={16} className="text-brand-500" /> Research Questions
                        </h2>
                        <div className="flex flex-col gap-3">
                            {gap.research_questions.map((q, i) => (
                                <div key={i} className="bg-white border border-surface-200 rounded-2xl p-5 shadow-card flex gap-4 items-start">
                                    <span className="w-7 h-7 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center font-display font-bold text-xs flex-shrink-0">
                                        {i + 1}
                                    </span>
                                    <p className="text-sm text-ink leading-relaxed">{q}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Evidence */}
                {gap.evidence && Object.keys(gap.evidence).length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-sm font-display font-semibold text-ink mb-4">📊 Evidence</h2>
                        <div className="bg-white border border-surface-200 rounded-2xl p-5 shadow-card">
                            <pre className="text-xs text-ink-light whitespace-pre-wrap break-all font-mono">
                                {JSON.stringify(gap.evidence, null, 2)}
                            </pre>
                        </div>
                    </div>
                )}

                {/* Related Papers */}
                {gap.related_papers.length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-sm font-display font-semibold text-ink mb-4 flex items-center gap-2">
                            <BookOpen size={16} className="text-brand-500" /> Related Papers ({gap.related_papers.length})
                        </h2>
                        <div className="flex flex-col gap-3">
                            {gap.related_papers.map((paper) => (
                                <div key={paper.id} className="bg-white border border-surface-200 rounded-2xl p-5 shadow-card">
                                    <div className="flex items-start justify-between gap-3 mb-2">
                                        <h3 className="text-sm font-semibold text-ink flex-1">{paper.title}</h3>
                                        <span className="text-xs text-ink-muted font-mono flex-shrink-0">
                                            {paper.year} · {paper.citation_count} cites
                                        </span>
                                    </div>
                                    {paper.abstract && (
                                        <p className="text-xs text-ink-light line-clamp-3 mb-2">{paper.abstract}</p>
                                    )}
                                    <div className="flex items-center gap-3 text-xs text-ink-muted">
                                        <span>{paper.authors.slice(0, 3).join(', ')}{paper.authors.length > 3 ? ` +${paper.authors.length - 3}` : ''}</span>
                                        {paper.url && (
                                            <a href={paper.url} target="_blank" rel="noopener noreferrer"
                                                className="text-brand-500 hover:text-brand-600 inline-flex items-center gap-1">
                                                View <ExternalLink size={10} />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Related Gaps */}
                {gap.related_gaps.length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-sm font-display font-semibold text-ink mb-4 flex items-center gap-2">
                            <GitBranch size={16} className="text-brand-500" /> Related Gaps
                        </h2>
                        <div className="flex flex-col gap-3">
                            {gap.related_gaps.map((rg) => {
                                const rgScore = rg.gap_score >= 7 ? 'text-green-500' :
                                    rg.gap_score >= 4 ? 'text-amber-500' : 'text-ink-muted';
                                return (
                                    <Link
                                        to={`/gaps/${rg.id}`}
                                        key={rg.id}
                                        className="bg-white border border-surface-200 rounded-2xl p-4 shadow-card flex items-center gap-4 hover:shadow-card-lg transition-shadow no-underline"
                                    >
                                        <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${(GAP_TYPE_CONFIG[rg.gap_type] || GAP_TYPE_CONFIG.research).color}`}>
                                            {rg.gap_type}
                                        </span>
                                        <span className="flex-1 text-sm font-medium text-ink">{rg.title}</span>
                                        <span className={`font-mono text-sm font-bold ${rgScore}`}>{rg.gap_score.toFixed(1)}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    );
}


/* ── Detailed Score Bar ──────────────────────────────────── */

function DetailScoreBar({ label, value, color, desc }: {
    label: string;
    value: number;
    color: string;
    desc: string;
}) {
    return (
        <div>
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{label}</span>
                    <span className="text-xs text-ink-muted hidden sm:inline">{desc}</span>
                </div>
                <span className="text-sm font-mono font-bold text-ink">{value.toFixed(1)}</span>
            </div>
            <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                <motion.div
                    className={`h-full rounded-full ${color}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${(value / 10) * 100}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                />
            </div>
        </div>
    );
}
