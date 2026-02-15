import { motion } from 'framer-motion';
import { BookOpen, GitBranch, Lightbulb, Clock, Users, Star } from 'lucide-react';

const stats = [
    { icon: BookOpen, value: '50K+', label: 'Papers Analyzed' },
    { icon: GitBranch, value: '12K+', label: 'Repos Scanned' },
    { icon: Lightbulb, value: '3,200+', label: 'Gaps Discovered' },
    { icon: Clock, value: '<5min', label: 'Avg. Analysis Time' },
];

const logos = ['MIT', 'Stanford', 'DeepMind', 'OpenAI', 'Berkeley'];

export default function Stats() {
    return (
        <section id="stats" className="relative py-14 px-6 lg:px-10" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 340px' }}>
            <div className="max-w-7xl mx-auto">

                {/* Trusted By strip */}
                <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="flex items-center justify-center gap-6 mb-10 flex-wrap"
                >
                    <span className="text-xs font-medium text-ink-muted uppercase tracking-widest flex-shrink-0">Trusted by researchers at</span>
                    <div className="h-px w-8 bg-surface-200 hidden sm:block" />
                    <div className="flex items-center gap-6 md:gap-10">
                        {logos.map((name) => (
                            <span key={name} className="text-base font-display font-bold text-surface-300 tracking-tight italic select-none">{name}</span>
                        ))}
                    </div>
                </motion.div>

                {/* Stats Card — dark treatment */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.6 }}
                    className="bg-ink rounded-3xl p-8 md:p-12 relative overflow-hidden"
                >
                    {/* Subtle grid pattern on dark */}
                    <div className="absolute inset-0 opacity-[0.04]"
                        style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.15) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.15) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

                    {/* Accent glow */}
                    <div className="absolute -top-20 -right-20 w-60 h-60 bg-brand-500/20 rounded-full blur-2xl" />

                    <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
                        {stats.map((stat, i) => {
                            const Icon = stat.icon;
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.5, delay: i * 0.1, ease: 'easeOut' }}
                                    className="stat-block items-center text-center"
                                >
                                    <div className="w-11 h-11 bg-white/10 rounded-xl flex items-center justify-center mb-3">
                                        <Icon size={20} className="text-brand-400" />
                                    </div>
                                    <div className="text-4xl md:text-5xl font-display font-bold text-white tracking-tight">{stat.value}</div>
                                    <div className="text-sm text-white/50 mt-1">{stat.label}</div>
                                </motion.div>
                            );
                        })}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
