import { motion } from 'framer-motion';
import { Github, BookOpen, Code2, Heart } from 'lucide-react';

const footerLinks = [
    {
        title: 'Product',
        links: [
            { label: 'Features', href: '#features' },
            { label: 'How It Works', href: '#how-it-works' },
            { label: 'Pricing', href: '#' },
        ],
    },
    {
        title: 'Resources',
        links: [
            { label: 'API Docs', href: '#' },
            { label: 'Sample Reports', href: '#' },
            { label: 'Research Blog', href: '#' },
        ],
    },
    {
        title: 'Connect',
        links: [
            { label: 'GitHub', href: '#' },
            { label: 'Discord', href: '#' },
            { label: 'Twitter/X', href: '#' },
        ],
    },
];

export default function Footer() {
    return (
        <motion.footer
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="py-14 px-6 lg:px-10 border-t border-surface-200/80 bg-surface-50"
        >
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-10">

                    {/* Brand Column */}
                    <div className="col-span-2">
                        <div className="flex items-center gap-2.5 mb-4">
                            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
                                <span className="text-white font-display font-bold text-sm">G</span>
                            </div>
                            <span className="font-display font-bold text-lg text-ink tracking-tight">
                                Gap<span className="text-brand-500">Finder</span>
                            </span>
                        </div>
                        <p className="text-sm text-ink-light leading-relaxed max-w-xs mb-4">
                            AI-powered research gap detection for machine learning. Surface unexplored opportunities in any research domain.
                        </p>
                        <div className="flex items-center gap-3">
                            <a href="#" className="w-9 h-9 rounded-xl bg-surface-100 flex items-center justify-center text-ink-muted hover:bg-brand-500/10 hover:text-brand-500 transition-colors">
                                <Github size={16} />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-surface-100 flex items-center justify-center text-ink-muted hover:bg-brand-500/10 hover:text-brand-500 transition-colors">
                                <BookOpen size={16} />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-surface-100 flex items-center justify-center text-ink-muted hover:bg-brand-500/10 hover:text-brand-500 transition-colors">
                                <Code2 size={16} />
                            </a>
                        </div>
                    </div>

                    {/* Link Columns */}
                    {footerLinks.map((group) => (
                        <div key={group.title}>
                            <h4 className="font-display font-semibold text-sm text-ink mb-3">{group.title}</h4>
                            <ul className="space-y-2">
                                {group.links.map((link) => (
                                    <li key={link.label}>
                                        <a href={link.href} className="text-sm text-ink-light hover:text-brand-500 transition-colors">
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom bar */}
                <div className="pt-6 border-t border-surface-200/60 flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-ink-muted">
                        © {new Date().getFullYear()} GapFinder · Built with FastAPI & React
                    </p>
                    <p className="text-xs text-ink-muted flex items-center gap-1">
                        Made with <Heart size={10} className="text-brand-500" /> for the research community
                    </p>
                </div>
            </div>
        </motion.footer>
    );
}
