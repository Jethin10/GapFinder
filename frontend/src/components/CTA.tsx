import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Zap, Shield, Clock } from 'lucide-react';

interface CTAProps {
    onSearch: () => void;
}

const perks = [
    { icon: Zap, label: 'Instant Results' },
    { icon: Shield, label: 'Secure & Private' },
    { icon: Clock, label: 'Free to Start' },
];

export default function CTA({ onSearch }: CTAProps) {
    return (
        <section className="py-16 px-6 lg:px-10" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 400px' }}>
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="max-w-4xl mx-auto text-center relative will-change-transform"
            >

                <div className="relative card p-12 md:p-16 bg-gradient-to-br from-ink via-ink to-ink/95 border-ink overflow-hidden">
                    {/* Subtle grid pattern */}
                    <div className="absolute inset-0 opacity-[0.04]"
                        style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.15) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.15) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

                    {/* Corner accents */}
                    <div className="absolute top-0 right-0 w-40 h-40 bg-brand-500/15 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-brand-500/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />

                    <div className="relative z-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-400 text-xs font-display font-semibold uppercase tracking-widest mb-6">
                            <Sparkles size={12} />
                            Ready to Discover?
                        </div>

                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-white mb-4 leading-tight">
                            Stop Guessing.<br />
                            Start <span className="text-brand-400">Finding</span>.
                        </h2>

                        <p className="text-white/60 max-w-lg mx-auto mb-8">
                            Enter any ML research topic and let our engine uncover the gaps nobody else has found.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
                            <button onClick={onSearch} className="inline-flex items-center gap-2 bg-brand-500 text-white font-display font-semibold px-8 py-4 rounded-xl cursor-pointer hover:bg-brand-600 active:scale-[0.98] transition-colors text-base">
                                Start Free Analysis
                                <ArrowRight size={16} />
                            </button>
                            <button className="inline-flex items-center gap-2 bg-white/10 text-white border border-white/10 font-display font-semibold px-8 py-4 rounded-xl cursor-pointer hover:bg-white/15 active:scale-[0.98] transition-colors text-base">
                                View Sample Report
                            </button>
                        </div>

                        {/* Perks */}
                        <div className="flex items-center justify-center gap-6 flex-wrap">
                            {perks.map(({ icon: Icon, label }) => (
                                <div key={label} className="flex items-center gap-2 text-sm text-white/40">
                                    <Icon size={14} className="text-brand-400" />
                                    {label}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </motion.div>
        </section>
    );
}
