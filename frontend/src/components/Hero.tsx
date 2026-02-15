import { useState, useRef, useEffect } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Search, ArrowRight, Sparkles } from 'lucide-react';
import { InteractiveRobotSpline } from '@/components/ui/interactive-3d-robot';

interface HeroProps {
    onSearch: (query: string) => void;
    loading?: boolean;
    error?: string;
}

const ROBOT_SCENE_URL = "https://prod.spline.design/PyzDhpQ9E5f1E3MT/scene.splinecode";

const exampleQueries = [
    'Transformer pruning techniques',
    'Few-shot learning in NLP',
    'Efficient fine-tuning methods',
    'Graph neural network scalability',
    'Multimodal representation learning',
];

export default function Hero({ onSearch, loading = false, error = '' }: HeroProps) {
    const [query, setQuery] = useState('');
    const [placeholderIdx, setPlaceholderIdx] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const heroRef = useRef<HTMLDivElement>(null);

    // Scroll-based parallax
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
    const yText = useTransform(scrollYProgress, [0, 1], [0, -20]);
    const y3D = useTransform(scrollYProgress, [0, 1], [0, -30]);
    const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

    // Rotating placeholder
    useEffect(() => {
        const id = setInterval(() => setPlaceholderIdx(i => (i + 1) % exampleQueries.length), 3000);
        return () => clearInterval(id);
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim()) onSearch(query.trim());
    };

    return (
        <section ref={heroRef} className="relative min-h-screen overflow-hidden pt-20 pb-8">

            {/* ── Background ── */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{ backgroundImage: 'linear-gradient(rgba(0,0,0,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.08) 1px,transparent 1px)', backgroundSize: '60px 60px' }} />
                <div className="absolute -top-40 right-0 w-[400px] h-[400px] bg-gradient-to-br from-brand-500/8 to-brand-300/4 rounded-full blur-2xl" />
                <div className="absolute bottom-0 -left-20 w-[300px] h-[300px] bg-gradient-to-tr from-brand-500/5 to-transparent rounded-full blur-2xl" />
            </div>

            {/* ── Content ── */}
            <motion.div style={{ opacity: fade }} className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 h-[calc(100vh-5rem)] flex items-center">
                <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center w-full">

                    {/* ═══ LEFT — Text + Search ═══ */}
                    <motion.div style={{ y: yText }} className="relative z-20 will-change-transform">

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6 }} className="section-label mb-6">
                            <Sparkles size={12} /> AI-Powered Research Intelligence
                        </motion.div>

                        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, delay: 0.15 }}
                            className="text-hero text-ink mb-6 font-display leading-[0.95]">
                            UNCOVER{' '}<span className="text-gradient-brand">RESEARCH</span><br />
                            GAPS THAT<br />
                            <span className="relative inline-block">
                                MATTER
                                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none">
                                    <path d="M2 8C40 3 80 2 100 5C140 8 170 4 198 7" stroke="#FF6B2C" strokeWidth="3" strokeLinecap="round" />
                                </svg>
                            </span>
                        </motion.h1>

                        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.3 }}
                            className="text-lg text-ink-light max-w-md mb-8 leading-relaxed">
                            Analyze thousands of papers to surface
                            <span className="text-ink font-medium"> unexplored research opportunities</span> nobody else has found.
                        </motion.p>

                        {/* Search */}
                        <motion.form onSubmit={handleSubmit}
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.45 }} className="relative max-w-md mb-5">
                            <div className="relative group">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-500/20 to-brand-300/20 rounded-2xl opacity-0 group-focus-within:opacity-100 blur transition-opacity duration-500" />
                                <div className="relative flex items-center bg-white border border-surface-200 rounded-2xl shadow-card group-focus-within:border-brand-500 group-focus-within:shadow-glow transition-shadow duration-300">
                                    <Search size={18} className="ml-5 text-ink-muted flex-shrink-0" />
                                    <input ref={inputRef} id="hero-search" type="text" value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder={exampleQueries[placeholderIdx]}
                                        disabled={loading}
                                        className="w-full bg-transparent px-4 py-4 text-base text-ink outline-none placeholder:text-ink-muted font-sans disabled:opacity-50" />
                                    <button type="submit" disabled={loading}
                                        className="flex-shrink-0 mr-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl px-5 py-2.5 font-display font-semibold text-sm flex items-center gap-1.5 transition-colors duration-200 hover:shadow-glow active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed">
                                        {loading ? (
                                            <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Analyzing...</>
                                        ) : (
                                            <>Analyze <ArrowRight size={14} /></>
                                        )}
                                    </button>
                                </div>
                            </div>
                            {error && (
                                <p className="mt-2 text-sm text-red-500 font-medium">{error}</p>
                            )}
                        </motion.form>

                        {/* Chips */}
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: 0.6 }} className="flex flex-wrap gap-2">
                            <span className="text-xs text-ink-muted font-medium">Try:</span>
                            {['LLM Alignment', 'Vision Transformers', 'RL for Robotics'].map(q => (
                                <button key={q} onClick={() => { setQuery(q); inputRef.current?.focus(); }}
                                    className="text-xs px-3 py-1.5 rounded-full bg-surface-100 text-ink-light hover:bg-brand-500/10 hover:text-brand-600 transition-colors cursor-pointer font-medium border border-transparent hover:border-brand-500/20">
                                    {q}
                                </button>
                            ))}
                        </motion.div>
                    </motion.div>

                    {/* ═══ RIGHT — Interactive 3D Robot ═══ */}
                    <motion.div
                        style={{ y: y3D }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                        className="relative z-10 w-full h-[550px] lg:h-[650px] will-change-transform"
                    >
                        {/* Soft brand glow creates warm halo */}
                        <div className="absolute inset-0 bg-gradient-to-br from-brand-500/15 via-brand-200/8 to-transparent rounded-full blur-3xl scale-75 pointer-events-none" />

                        {/* Decorative orbit ring */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-[420px] h-[420px] border border-dashed border-brand-500/10 rounded-full animate-spin-slow" />
                        </div>

                        {/* 3D Scene — brand orange color overlay */}
                        <div
                            className="relative w-full h-full overflow-hidden"
                            style={{
                                clipPath: 'inset(0 0 100px 0 round 24px)',
                            }}
                        >
                            {/* Desaturate the robot so blend works on neutral tones */}
                            <div style={{ filter: 'grayscale(100%) brightness(1.3) contrast(1.1)' }} className="w-full h-full">
                                <InteractiveRobotSpline
                                    scene={ROBOT_SCENE_URL}
                                    className="w-full h-full"
                                />
                            </div>
                            {/* Orange color overlay — mix-blend-mode:color replaces hue while keeping luminance */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{ backgroundColor: 'rgba(232, 97, 58, 0.7)', mixBlendMode: 'color' }}
                            />
                        </div>

                        {/* Bottom blend into page — tall fade to fully hide dark base */}
                        <div className="absolute bottom-0 left-0 right-0 h-56 bg-gradient-to-t from-surface-50 via-surface-50/90 via-40% to-transparent pointer-events-none z-20" />
                    </motion.div>
                </div>
            </motion.div>

            {/* ── Scroll indicator ── */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
                style={{ opacity: fade }}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-ink-muted z-10">
                <span className="text-xs font-medium tracking-wide uppercase">Scroll to explore</span>
                <div className="w-5 h-8 rounded-full border-2 border-surface-300 flex items-start justify-center p-1">
                    <div className="w-1 h-2 bg-brand-500 rounded-full animate-float" />
                </div>
            </motion.div>
        </section>
    );
}
