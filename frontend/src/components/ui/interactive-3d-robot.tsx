'use client';

import { Suspense, lazy, memo, useRef, useEffect, useCallback } from 'react';
import type { Application } from '@splinetool/runtime';
const Spline = lazy(() => import('@splinetool/react-spline'));

interface InteractiveRobotSplineProps {
    scene: string;
    className?: string;
}

export const InteractiveRobotSpline = memo(function InteractiveRobotSpline({ scene, className }: InteractiveRobotSplineProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);

    // Pause/resume Spline when in/out of viewport
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                const app = appRef.current;
                if (!app) return;
                if (entry.isIntersecting) {
                    app.play();
                } else {
                    app.stop();
                }
            },
            { threshold: 0, rootMargin: '100px' }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handleLoad = useCallback((splineApp: Application) => {
        appRef.current = splineApp;
    }, []);

    return (
        <div ref={containerRef} className={`w-full h-full ${className || ''}`}>
            <Suspense
                fallback={
                    <div className="w-full h-full flex items-center justify-center bg-surface-50">
                        <svg className="animate-spin h-8 w-8 text-brand-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l2-2.647z"></path>
                        </svg>
                    </div>
                }
            >
                <Spline
                    scene={scene}
                    className="w-full h-full"
                    onLoad={handleLoad}
                />
            </Suspense>
        </div>
    );
});
