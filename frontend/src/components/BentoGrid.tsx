import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, Zap, Sparkles } from 'lucide-react';

interface BentoCardProps {
    title: string;
    subtitle: string;
    icon: React.ElementType;
    className?: string;
    delay: number;
}

const BentoCard = ({ title, subtitle, icon: Icon, className, delay }: BentoCardProps) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay, duration: 0.5 }}
        className={`glass-panel rounded-3xl p-6 flex flex-col justify-between hover:bg-white/10 transition-colors cursor-pointer group ${className}`}
    >
        <div className="flex justify-between items-start">
            <div className="bg-space-800 p-3 rounded-2xl group-hover:scale-110 transition-transform">
                <Icon className="w-6 h-6 text-neon-purple" />
            </div>
            <Sparkles className="w-4 h-4 text-neon-cyan opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        <div>
            <h3 className="text-xl font-semibold text-white mb-1 group-hover:text-neon-cyan transition-colors">{title}</h3>
            <p className="text-sm text-slate-400">{subtitle}</p>
        </div>
    </motion.div>
);

export default function BentoGrid() {
    return (
        <section className="py-20 px-4 max-w-7xl mx-auto">
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                className="mb-12 text-center"
            >
                <h2 className="text-3xl md:text-5xl font-bold mb-4">Explore the <span className="text-gradient">Library</span></h2>
                <p className="text-slate-400">Discover insights across millions of papers.</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 auto-rows-[180px]">
                <BentoCard
                    title="Trending Insights"
                    subtitle="What's hot in AI right now?"
                    icon={TrendingUp}
                    className="md:col-span-2 md:row-span-2"
                    delay={0.1}
                />
                <BentoCard
                    title="Deep Dive"
                    subtitle="Comprehensive Analysis"
                    icon={BookOpen}
                    className="md:col-span-1 md:row-span-1"
                    delay={0.2}
                />
                <BentoCard
                    title="Gap Scout"
                    subtitle="Find missing links"
                    icon={Zap}
                    className="md:col-span-1 md:row-span-2 bg-gradient-to-br from-space-900 to-space-800"
                    delay={0.3}
                />
                <BentoCard
                    title="New Arrivals"
                    subtitle="Fresh from ArXiv"
                    icon={Sparkles}
                    className="md:col-span-1 md:row-span-1"
                    delay={0.4}
                />
            </div>
        </section>
    );
}
