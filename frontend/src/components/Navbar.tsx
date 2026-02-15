import { useState } from 'react';
import { Search, Menu, X } from 'lucide-react';

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-surface-50/90 backdrop-blur-md border-b border-surface-200/50">
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
                <div className="flex items-center justify-between h-16">

                    {/* Logo */}
                    <a href="/" className="flex items-center gap-2.5 group">
                        <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center shadow-sm group-hover:shadow-glow transition-shadow duration-300">
                            <span className="text-white font-display font-bold text-sm">G</span>
                        </div>
                        <span className="font-display font-bold text-lg text-ink tracking-tight">
                            Gap<span className="text-brand-500">Finder</span>
                        </span>
                    </a>

                    {/* Desktop Links */}
                    <div className="hidden md:flex items-center gap-8">
                        <a href="#features" className="text-sm font-medium text-ink-light hover:text-ink transition-colors">Features</a>
                        <a href="#how-it-works" className="text-sm font-medium text-ink-light hover:text-ink transition-colors">How it works</a>
                        <a href="#stats" className="text-sm font-medium text-ink-light hover:text-ink transition-colors">Impact</a>
                    </div>

                    {/* Desktop CTA */}
                    <div className="hidden md:flex items-center gap-3">
                        <button className="btn-brand text-sm py-2.5 px-5" onClick={() => {
                            const el = document.getElementById('hero-search');
                            if (el) { el.scrollIntoView({ behavior: 'smooth' }); setTimeout(() => el.focus(), 500); }
                            else window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}>
                            Start Analysis
                        </button>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button
                        className="md:hidden p-2 rounded-xl hover:bg-surface-100 transition-colors"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        {menuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {menuOpen && (
                <div className="md:hidden bg-white border-t border-surface-200 shadow-card-lg animate-slide-up">
                    <div className="px-6 py-4 space-y-3">
                        <a href="#features" className="block text-sm font-medium text-ink-light hover:text-ink py-2">Features</a>
                        <a href="#how-it-works" className="block text-sm font-medium text-ink-light hover:text-ink py-2">How it works</a>
                        <a href="#stats" className="block text-sm font-medium text-ink-light hover:text-ink py-2">Impact</a>
                        <button className="btn-brand text-sm py-2.5 px-5 w-full justify-center mt-2" onClick={() => {
                            setMenuOpen(false);
                            const el = document.getElementById('hero-search');
                            if (el) { el.scrollIntoView({ behavior: 'smooth' }); setTimeout(() => el.focus(), 500); }
                            else window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}>
                            Start Analysis
                        </button>
                    </div>
                </div>
            )}
        </nav>
    );
}
