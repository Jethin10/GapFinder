import { motion } from 'framer-motion';
import { Search, Cpu, BarChart3, FileText, ArrowRight, Sparkles, Network, BrainCircuit } from 'lucide-react';

interface FeatureCardProps {
    icon: React.ElementType;
    title: string;
    description: string;
    className?: string;
    index: number;
}

const FeatureCard = ({ icon: Icon, title, description, className = '', index }: FeatureCardProps) => (
    <motion.div
        variants={{
            hidden: { opacity: 0, y: 30 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } }
        }}
        className={`card p-6 md:p-8 flex flex-col justify-between group will-change-transform ${className}`}
    >
        <div>
            <div className="w-12 h-12 bg-brand-500/10 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 group-hover:bg-brand-500/15 transition-colors duration-300">
                <Icon size={22} className="text-brand-500" />
            </div>
            <h3 className="text-lg font-display font-semibold text-ink mb-2 group-hover:text-brand-500 transition-colors">{title}</h3>
            <p className="text-sm text-ink-light leading-relaxed">{description}</p>
        </div>
        <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-brand-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            Learn more <ArrowRight size={12} />
        </div>
    </motion.div>
);

const features = [
    { icon: Search, title: 'Smart Paper Ingestion', description: 'Fetches and filters thousands of papers from Semantic Scholar with citation-aware ranking and abstract analysis.' },
    { icon: Network, title: 'Citation Network Analysis', description: 'Builds directed graphs with PageRank and community detection to identify foundational papers.' },
    { icon: BrainCircuit, title: 'Topic Clustering', description: 'UMAP + HDBSCAN clustering extracts research themes with automatic keyword labeling.' },
    { icon: Sparkles, title: 'Gap Detection Engine', description: 'Identifies implementation, research, and cross-domain gaps scored by novelty, feasibility, and impact.' },
    { icon: Cpu, title: 'AI Question Generation', description: 'LLM-powered research question generation with structured prompting and template fallbacks.' },
    { icon: FileText, title: 'Export & Share', description: 'Download your analysis as Markdown or JSON. Share gap reports with your research team instantly.' },
];

export default function Features() {
    return (
        <section id="features" className="relative py-20 px-6 lg:px-10 bg-surface-100/40" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 600px' }}>
            {/* Subtle dot pattern */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
                style={{ backgroundImage: 'radial-gradient(circle, #000 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

            <div className="max-w-7xl mx-auto relative z-10">

                {/* Section Header */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-14"
                >
                    <div className="section-label mx-auto mb-4">
                        <Sparkles size={12} />
                        Core Capabilities
                    </div>
                    <h2 className="text-display text-ink font-display mb-4">
                        How <span className="text-gradient-brand">GapFinder</span> Works
                    </h2>
                    <p className="text-ink-light max-w-xl mx-auto">
                        From raw papers to actionable research gaps — our pipeline handles the heavy lifting so you can focus on what matters.
                    </p>
                </motion.div>

                {/* Feature Grid */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: '-50px' }}
                    variants={{
                        visible: { transition: { staggerChildren: 0.1 } }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6"
                >
                    {features.map((feature, i) => (
                        <FeatureCard key={i} {...feature} index={i} />
                    ))}
                </motion.div>

            </div>
        </section>
    );
}
