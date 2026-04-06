import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { SearchHero } from './components/SearchHero';
import { ProcessingView } from './components/ProcessingView';
import { ResultsDashboard } from './components/ResultsDashboard';
import { api, ResultsResponse } from './lib/api';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

type AppState = 'IDLE' | 'POLLING' | 'RESULTS';

const BlackHoleBackground = memo(function BlackHoleBackground() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const frameRef = useRef<number | null>(null);

  const springX = useSpring(mouseX, { stiffness: 40, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 40, damping: 20 });

  // Interactive 3D Parallax based on mouse position
  const rotateX = useTransform(springY, [-0.5, 0.5], [15, -15]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-15, 15]);
  const translateX = useTransform(springX, [-0.5, 0.5], [-30, 30]);
  const translateY = useTransform(springY, [-0.5, 0.5], [-30, 30]);
  const stars = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const size = Math.random() * 2 + 0.5;
        const colors = ['bg-white', 'bg-blue-100', 'bg-orange-50', 'bg-indigo-50'];
        return {
          id: `star-${i}`,
          size,
          color: colors[Math.floor(Math.random() * colors.length)],
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          opacityLow: Math.random() * 0.5 + 0.1,
          opacityHigh: Math.random() * 0.8 + 0.4,
          duration: Math.random() * 4 + 3,
          delay: Math.random() * 3,
        };
      }),
    []
  );
  const dustParticles = useMemo(
    () =>
      Array.from({ length: 15 }, (_, i) => ({
        id: `fg-dust-${i}`,
        width: Math.random() * 6 + 2,
        height: Math.random() * 2 + 1,
        top: `${Math.random() * 100}%`,
        opacity: Math.random() * 0.3 + 0.1,
        duration: Math.random() * 1.5 + 0.5,
        delay: Math.random() * 5,
      })),
    []
  );
  const orbitParticles = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        id: i,
        delay: Math.random() * 8,
        duration: Math.random() * 5 + 2,
        size: Math.random() * 3 + 1,
        initialRotation: Math.random() * 360,
        distance: Math.random() * 350 + 160,
      })),
    []
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) - 0.5;
      const y = (e.clientY / window.innerHeight) - 0.5;

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }

      frameRef.current = requestAnimationFrame(() => {
        mouseX.set(x);
        mouseY.set(y);
        frameRef.current = null;
      });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [mouseX, mouseY]);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-[#020202] flex items-center justify-center">
      {/* Deep space noise - Optimized opacity */}
      <div 
        className="absolute inset-0 opacity-[0.1] mix-blend-overlay z-0" 
        style={{ 
          backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' 
        }} 
      />

      {/* Starfield Background - Reduced count for performance, added will-change */}
      <div className="absolute inset-0 z-0">
        {stars.map((star) => (
            <motion.div
              key={star.id}
              className={`absolute ${star.color} rounded-full will-change-transform`}
              style={{
                width: star.size,
                height: star.size,
                top: star.top,
                left: star.left,
                opacity: star.opacityLow,
              }}
              animate={{
                opacity: [star.opacityLow, star.opacityHigh, star.opacityLow],
                scale: [1, 1.2, 1]
              }}
              transition={{
                duration: star.duration,
                repeat: Infinity,
                ease: "easeInOut",
                delay: star.delay
              }}
            />
          ))}
      </div>

      {/* Nebula Glows - Optimized blur */}
      <motion.div 
        animate={{ opacity: [0.03, 0.06, 0.03], scale: [1, 1.05, 1] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-[80vw] h-[80vw] max-w-[1000px] max-h-[1000px] bg-indigo-500/20 rounded-full blur-[100px] mix-blend-screen will-change-transform"
        style={{ top: '10%', left: '10%' }}
      />
      <motion.div 
        animate={{ opacity: [0.03, 0.06, 0.03], scale: [1, 1.1, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 5 }}
        className="absolute w-[60vw] h-[60vw] max-w-[800px] max-h-[800px] bg-blue-500/20 rounded-full blur-[80px] mix-blend-screen will-change-transform"
        style={{ bottom: '10%', right: '10%' }}
      />

      {/* Interactive Parallax Wrapper */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center will-change-transform"
        style={{ 
          rotateX, 
          rotateY, 
          x: translateX, 
          y: translateY,
          transformStyle: 'preserve-3d' 
        }}
      >
        {/* Container - Fixed size, dynamically scaled, with subtle floating animation */}
        <motion.div 
          className="relative flex items-center justify-center z-10 will-change-transform" 
          animate={{ y: [-15, 15, -15], rotateZ: [-1, 1, -1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          style={{ 
            width: '1000px',
            height: '1000px',
            perspective: '1000px', 
            transformStyle: 'preserve-3d',
            transform: 'scale(calc(max(100vw, 100vh) / 500))'
          }}
        >
          
          {/* Deep Background Core Glow */}
          <motion.div 
            animate={{ scale: [1, 1.05, 1], opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-[50%] h-[50%] bg-white/20 rounded-full blur-[80px] will-change-transform"
            style={{ transform: 'translateZ(-400px)' }}
          />

          {/* Cinematic Anamorphic Lens Flare */}
          <motion.div
            animate={{ opacity: [0.3, 0.6, 0.3], scaleX: [1, 1.3, 1], scaleY: [1, 1.5, 1] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-[180%] h-[2px] bg-cyan-400/30 blur-[4px] will-change-transform"
            style={{ transform: 'translateZ(-100px) rotate(-5deg)' }}
          />
          <motion.div
            animate={{ opacity: [0.1, 0.4, 0.1], scaleX: [1, 1.1, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-[200%] h-[1px] bg-cyan-200/50 blur-[1px] will-change-transform"
            style={{ transform: 'translateZ(-100px) rotate(-5deg)' }}
          />

          {/* Accretion Disk Container (3D Tilted) */}
          <motion.div 
            className="absolute inset-0 flex items-center justify-center will-change-transform"
            style={{ transformStyle: 'preserve-3d' }}
            animate={{ rotateX: [65, 70, 65], rotateY: [-5, 5, -5] }}
            transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* Gravitational Waves (Ripples in spacetime) */}
            <motion.div
              animate={{ scale: [0.3, 2.5], opacity: [0.4, 0], borderWidth: ['8px', '1px'] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeOut" }}
              className="absolute w-[40%] h-[40%] rounded-full border-cyan-300/30 blur-[2px] will-change-transform"
            />
            <motion.div
              animate={{ scale: [0.3, 2.5], opacity: [0.4, 0], borderWidth: ['8px', '1px'] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeOut", delay: 4 }}
              className="absolute w-[40%] h-[40%] rounded-full border-cyan-300/30 blur-[2px] will-change-transform"
            />

            {/* Outer faint dust */}
            <motion.div 
              animate={{ rotateZ: 360 }}
              transition={{ duration: 100, repeat: Infinity, ease: "linear" }}
              className="absolute w-[90%] h-[90%] rounded-full border-[1px] border-white/10 blur-[2px] will-change-transform"
            />
            <motion.div 
              animate={{ rotateZ: -360 }}
              transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
              className="absolute w-[85%] h-[85%] rounded-full border-[2px] border-dashed border-white/10 blur-[1px] will-change-transform"
            />

            {/* Middle Ring - Doppler Beaming (Blue approaching, Red receding) */}
            <motion.div 
              animate={{ rotateZ: -360 }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
              className="absolute w-[70%] h-[70%] rounded-full border-[8px] border-white/5 border-l-cyan-300/30 border-r-orange-500/20 blur-[4px] will-change-transform"
            />
            <motion.div 
              animate={{ rotateZ: 360 }}
              transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
              className="absolute w-[68%] h-[68%] rounded-full border-[2px] border-white/10 border-l-cyan-200/40 blur-[1px] will-change-transform"
            />

            {/* Inner Bright Ring - Doppler Beaming */}
            <motion.div 
              animate={{ rotateZ: 360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              className="absolute w-[48%] h-[48%] rounded-full border-[16px] border-white/5 border-l-cyan-200/80 border-r-orange-600/40 blur-[6px] shadow-[0_0_80px_rgba(165,243,252,0.2)] will-change-transform"
            />
            <motion.div 
              animate={{ rotateZ: -360 }}
              transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              className="absolute w-[46%] h-[46%] rounded-full border-[4px] border-dashed border-white/20 border-l-cyan-100/60 blur-[2px] will-change-transform"
            />

            {/* Innermost intense plasma ring - Doppler Beaming */}
            <motion.div 
              animate={{ rotateZ: -360 }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              className="absolute w-[32%] h-[32%] rounded-full border-[6px] border-white/20 border-l-cyan-100/90 border-r-orange-400/60 blur-[3px] shadow-[0_0_40px_rgba(165,243,252,0.5)] will-change-transform"
            />
            <motion.div 
              animate={{ rotateZ: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute w-[31%] h-[31%] rounded-full border-[2px] border-white/80 blur-[1px] will-change-transform"
            />
          </motion.div>

          {/* Gravitational Lensing Ring (Optimized: Removed backdrop-blur for performance) */}
          <div 
            className="absolute w-[34%] h-[34%] rounded-full border border-white/10 shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]"
            style={{ transform: 'translateZ(5px)' }}
          />

          {/* Event Horizon (The Void) */}
          <div 
            className="absolute w-[28%] h-[28%] bg-black rounded-full shadow-[0_0_100px_rgba(0,0,0,1)]" 
            style={{ transform: 'translateZ(10px)' }}
          >
            {/* Photon Sphere */}
            <motion.div 
              animate={{ rotateZ: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              className="absolute inset-[-4px] rounded-full border-[3px] border-white/50 border-r-white/100 blur-[3px] will-change-transform"
            />
            <motion.div 
              animate={{ rotateZ: -360 }}
              transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
              className="absolute inset-[-2px] rounded-full border-[1px] border-white/80 border-l-transparent blur-[1px] will-change-transform"
            />
            <div className="absolute inset-0 rounded-full bg-black" />
            
            {/* Singularity Spark */}
            <motion.div
              animate={{ opacity: [0, 0.8, 0], scale: [0, 1.5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 2 }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[4px] h-[4px] bg-white rounded-full blur-[1px] will-change-transform"
            />
          </div>

          {/* Relativistic Jets (Poles) */}
          <motion.div
            animate={{ opacity: [0.1, 0.3, 0.1], scaleY: [1, 1.2, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-[2px] h-[150%] bg-gradient-to-b from-transparent via-cyan-100/30 to-transparent blur-[4px] will-change-transform"
            style={{ transform: 'translateZ(5px)' }}
          />

          {/* Subtle Particles orbiting - Reduced count for performance */}
          <div className="absolute inset-0 flex items-center justify-center" style={{ transform: 'translateZ(20px)' }}>
            {orbitParticles.map((particle) => (
                <motion.div
                  key={particle.id}
                  className="absolute flex items-center justify-center will-change-transform"
                  initial={{ rotateZ: particle.initialRotation, scale: 1, opacity: 0 }}
                  animate={{ 
                    rotateZ: particle.initialRotation + 180, 
                    scale: 0.1,
                    opacity: [0, 1, 0]
                  }}
                  transition={{ 
                    duration: particle.duration,
                    repeat: Infinity,
                    delay: particle.delay,
                    ease: "easeIn"
                  }}
                >
                  <div 
                    className="bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,1)]"
                    style={{ 
                      width: particle.size, 
                      height: particle.size,
                      transform: `translateX(${particle.distance}px)` 
                    }}
                  />
                </motion.div>
              ))}
          </div>
        </motion.div>
      </motion.div>

      {/* Foreground Hyper-fast dust (Warp effect) */}
      <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
        {dustParticles.map((particle) => (
            <motion.div
              key={particle.id}
              className="absolute bg-white rounded-full blur-[2px] will-change-transform"
              style={{
                width: particle.width,
                height: particle.height,
                top: particle.top,
                left: `-10%`,
                opacity: particle.opacity,
              }}
              animate={{
                left: ['-10%', '110%'],
              }}
              transition={{
                duration: particle.duration,
                repeat: Infinity,
                ease: "linear",
                delay: particle.delay
              }}
            />
          ))}
      </div>
    </div>
  );
});

export default function App() {
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [queryId, setQueryId] = useState<number | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (query: string) => {
    try {
      setError(null);
      const res = await api.search({ query });
      setQueryId(res.query_id);
      setAppState('POLLING');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Search failed';
      setError(message);
      console.error("Search failed", err);
    }
  };

  const handleComplete = async (id: number) => {
    try {
      setError(null);
      const res = await api.getResults(id);
      setResults(res);
      setAppState('RESULTS');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch results';
      setError(message);
      setAppState('IDLE');
      console.error("Failed to fetch results", err);
    }
  };

  const handleReset = () => {
    setAppState('IDLE');
    setQueryId(null);
    setResults(null);
    setError(null);
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col overflow-x-hidden bg-black">
      <BlackHoleBackground />

      <header className="w-full px-8 py-8 flex justify-between items-center relative z-40">
        <div 
          className="flex items-center gap-3 cursor-pointer group"
          onClick={handleReset}
        >
          <div className="w-4 h-4 bg-white rounded-sm transform group-hover:rotate-90 transition-transform duration-500 ease-[cubic-bezier(0.87,0,0.13,1)] shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
          <span className="font-display font-medium tracking-tight text-lg text-white">Aara</span>
        </div>
        
        <div className="hidden md:flex items-center gap-6 font-mono text-[10px] uppercase tracking-widest text-gray-500">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
            System Online
          </span>
          <span>v2.0.4</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col relative z-10">
        {error && (
          <div className="mx-auto mt-4 w-full max-w-3xl px-6">
            <div className="border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100 backdrop-blur-sm">
              {error}
            </div>
          </div>
        )}

        {appState === 'IDLE' && (
          <SearchHero onSearch={handleSearch} />
        )}
        
        {appState === 'POLLING' && queryId && (
          <ProcessingView queryId={queryId} onComplete={() => handleComplete(queryId)} />
        )}

        {appState === 'RESULTS' && results && (
          <ResultsDashboard results={results} onNewSearch={handleReset} />
        )}
      </main>
    </div>
  );
}
