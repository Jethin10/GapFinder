import { motion } from 'framer-motion';
import { Search, Cpu, BarChart3, CheckCircle, ArrowRight } from 'lucide-react';

const steps = [
    { number: '01', icon: Search, title: 'Enter Your Topic', description: 'Type any ML research area — from "transformer pruning" to "federated learning". Set optional filters for year range and citation thresholds.' },
    { number: '02', icon: Cpu, title: 'AI Analyzes Everything', description: 'Our pipeline fetches papers from Semantic Scholar, scans GitHub repos, generates embeddings, clusters topics, and builds citation networks.' },
    { number: '03', icon: BarChart3, title: 'Gaps Are Scored', description: 'Implementation, research, and cross-domain gaps are detected and scored using a weighted novelty × feasibility × impact formula.' },
    { number: '04', icon: CheckCircle, title: 'Get Research Questions', description: 'LLM-generated research questions for each gap, plus full evidence reports you can export as Markdown or JSON.' },
];

export default function HowItWorks() {
    return (
        <section id="how-it-works" className="py-20 px-6 lg:px-10" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 500px' }}>
            <div className="max-w-7xl mx-auto">

                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-14"
                >
                    <div className="section-label mx-auto mb-4">
                        <ArrowRight size={12} />
                        4-Step Pipeline
                    </div>
                    <h2 className="text-display text-ink font-display mb-4">
                        From Query to <span className="text-gradient-brand">Discovery</span>
                    </h2>
                    <p className="text-ink-light max-w-xl mx-auto">
                        Our analysis pipeline runs in the background while you wait. Typical results in under 5 minutes.
                    </p>
                </motion.div>

                {/* Steps */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: '-50px' }}
                    variants={{
                        visible: { transition: { staggerChildren: 0.12 } }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
                >
                    {steps.map((step, i) => {
                        const Icon = step.icon;
                        return (
                            <motion.div
                                key={i}
                                variants={{
                                    hidden: { opacity: 0, y: 40 },
                                    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } }
                                }}
                                className="relative group will-change-transform"
                            >
                                {/* Connector line */}
                                {i < steps.length - 1 && (
                                    <div className="hidden lg:block absolute top-12 left-full w-5 h-[2px] bg-surface-300 z-0" />
                                )}

                                <div className="card p-6 relative z-10 h-full border-t-2 border-t-transparent group-hover:border-t-brand-500 transition-colors duration-300">
                                    <div className="text-5xl font-display font-bold text-surface-200 group-hover:text-brand-500/20 transition-colors mb-3 leading-none">
                                        {step.number}
                                    </div>
                                    <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-brand-500 group-hover:shadow-glow transition-colors duration-300">
                                        <Icon size={18} className="text-brand-500 group-hover:text-white transition-colors" />
                                    </div>
                                    <h3 className="text-lg font-display font-semibold text-ink mb-2">{step.title}</h3>
                                    <p className="text-sm text-ink-light leading-relaxed">{step.description}</p>
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>

            </div>
        </section>
    );
}
