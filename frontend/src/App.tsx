import { Routes, Route, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Stats from './components/Stats';
import Features from './components/Features';
import HowItWorks from './components/HowItWorks';
import CTA from './components/CTA';
import Footer from './components/Footer';
import ProcessingPage from './pages/ProcessingPage';
import ResultsPage from './pages/ResultsPage';
import GapDetailPage from './pages/GapDetailPage';
import { searchGaps } from './services/api';

// ── Landing Page (all the sections) ──
function LandingPage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSearch = async (query: string) => {
        if (!query.trim() || loading) return;
        setLoading(true);
        setError('');

        try {
            const result = await searchGaps({
                query: query.trim(),
                filters: {
                    year_start: 2018,
                    year_end: new Date().getFullYear(),
                    min_citations: 5,
                    max_papers: 200,
                    max_repos: 50,
                },
            });
            navigate(`/processing/${result.query_id}`);
        } catch (err: any) {
            setError(
                err?.response?.data?.detail ||
                'Failed to start analysis. Make sure the backend is running on port 8000.'
            );
            setLoading(false);
        }
    };

    const scrollToSearch = () => {
        const heroEl = document.getElementById('hero-search');
        if (heroEl) {
            heroEl.scrollIntoView({ behavior: 'smooth' });
            heroEl.focus();
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <>
            <Navbar />
            <Hero onSearch={handleSearch} loading={loading} error={error} />
            <Stats />
            <Features />
            <HowItWorks />
            <CTA onSearch={scrollToSearch} />
            <Footer />
        </>
    );
}

// ── App with Router ──
function App() {
    return (
        <div className="min-h-screen bg-surface-50 text-ink">
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/processing/:queryId" element={<ProcessingPage />} />
                <Route path="/results/:queryId" element={<ResultsPage />} />
                <Route path="/gaps/:gapId" element={<GapDetailPage />} />
            </Routes>
        </div>
    );
}

export default App;
