import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { getStatus } from '../services/api';
import type { StatusResponse } from '../types';

const PIPELINE_STEPS = [
    { label: 'Fetching papers', threshold: 15 },
    { label: 'Fetching repositories', threshold: 30 },
    { label: 'Saving data', threshold: 35 },
    { label: 'Generating embeddings', threshold: 48 },
    { label: 'Extracting topics', threshold: 60 },
    { label: 'Building citation network', threshold: 70 },
    { label: 'Analyzing trends', threshold: 78 },
    { label: 'Detecting gaps', threshold: 85 },
    { label: 'Scoring gaps', threshold: 90 },
    { label: 'Generating questions', threshold: 95 },
    { label: 'Saving results', threshold: 100 },
];

export default function ProcessingPage() {
    const { queryId } = useParams<{ queryId: string }>();
    const navigate = useNavigate();
    const [status, setStatus] = useState<StatusResponse | null>(null);
    const [error, setError] = useState('');
    const intervalRef = useRef<number | null>(null);

    useEffect(() => {
        if (!queryId) return;

        const poll = async () => {
            try {
                const data = await getStatus(Number(queryId));
                setStatus(data);

                if (data.status === 'completed') {
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    setTimeout(() => navigate(`/results/${queryId}`), 1200);
                } else if (data.status === 'failed') {
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    setError(data.current_step || 'Analysis failed');
                }
            } catch (err: any) {
                setError('Lost connection to server');
                if (intervalRef.current) clearInterval(intervalRef.current);
            }
        };

        poll();
        intervalRef.current = window.setInterval(poll, 2000);

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [queryId, navigate]);

    const progress = status?.progress ?? 0;
    const isComplete = progress >= 100;

    return (
        <div className="min-h-screen bg-surface-50 flex items-start justify-center px-6 pt-28 pb-16">
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-xl"
            >
                {/* Header */}
                <div className="text-center mb-10">
                    <div className="mb-6">
                        {isComplete ? (
                            <CheckCircle2 size={48} className="mx-auto text-green-500" />
                        ) : (
                            <Loader2 size={48} className="mx-auto text-brand-500 animate-spin" />
                        )}
                    </div>

                    <h1 className="text-3xl font-display font-bold text-ink tracking-tight mb-2">
                        {isComplete ? 'Analysis Complete!' : 'Analyzing Research Landscape'}
                    </h1>

                    <p className="text-ink-muted text-base">
                        {status?.current_step || 'Initializing pipeline...'}
                    </p>
                </div>

                {/* Progress Bar */}
                <div className="mb-10">
                    <div className="flex justify-between mb-2">
                        <span className="text-xs font-medium text-ink-muted uppercase tracking-wider">Progress</span>
                        <span className="text-sm font-display font-bold text-brand-500">{progress}%</span>
                    </div>
                    <div className="w-full h-3 bg-surface-100 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                        />
                    </div>
                </div>

                {/* Pipeline Steps */}
                <div className="bg-white border border-surface-200 rounded-2xl shadow-card p-6">
                    <h3 className="text-xs font-medium text-ink-muted uppercase tracking-wider mb-5">
                        Pipeline Steps
                    </h3>
                    <div className="flex flex-col gap-3">
                        {PIPELINE_STEPS.map((step) => {
                            const done = progress >= step.threshold;
                            const active = !done && progress >= step.threshold - 15;
                            return (
                                <div
                                    key={step.label}
                                    className={`flex items-center gap-3 transition-opacity duration-300 ${done || active ? 'opacity-100' : 'opacity-30'
                                        }`}
                                >
                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${done
                                            ? 'bg-green-500 text-white'
                                            : active
                                                ? 'bg-brand-500 text-white animate-pulse'
                                                : 'bg-surface-100 text-ink-muted'
                                        }`}>
                                        {done ? '✓' : active ? '●' : '○'}
                                    </span>
                                    <span className={`text-sm ${done
                                            ? 'text-ink font-medium'
                                            : active
                                                ? 'text-brand-500 font-semibold'
                                                : 'text-ink-muted'
                                        }`}>
                                        {step.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Error State */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 bg-red-50 border border-red-200 rounded-2xl p-6 text-center"
                    >
                        <AlertTriangle size={24} className="mx-auto text-red-500 mb-3" />
                        <p className="text-red-600 font-display font-semibold mb-1">Analysis Failed</p>
                        <p className="text-red-500/70 text-sm mb-5">{error}</p>
                        <button
                            onClick={() => navigate('/')}
                            className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-display font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
                        >
                            <ArrowLeft size={14} /> Try Again
                        </button>
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
}
