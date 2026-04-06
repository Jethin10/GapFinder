import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { api, StatusResponse } from '../lib/api';

interface ProcessingViewProps {
  queryId: number;
  onComplete: () => void;
}

export function ProcessingView({ queryId, onComplete }: ProcessingViewProps) {
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    let isMounted = true;
    let pollInterval: ReturnType<typeof setInterval>;

    const poll = async () => {
      try {
        const res = await api.getStatus(queryId);
        if (!isMounted) return;
        
        setStatus(res);

        if (res.status === 'completed') {
          clearInterval(pollInterval);
          setTimeout(onComplete, 800);
        } else if (res.status === 'failed') {
          clearInterval(pollInterval);
        }
      } catch (err) {
        console.error("Polling error", err);
      }
    };

    poll();
    pollInterval = setInterval(poll, 1000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [queryId, onComplete]);

  const progress = status?.progress || 0;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 relative">
      {/* Background ambient glow for processing */}
      <motion.div 
        animate={{ opacity: [0.05, 0.15, 0.05], scale: [0.8, 1.2, 0.8] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/10 rounded-full blur-[100px] pointer-events-none"
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl flex flex-col relative z-10"
      >
        <div className="flex justify-between items-end mb-4">
          <div className="text-center h-8 flex flex-col justify-end">
            <motion.p 
              key={status?.current_step}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              className="text-xs font-mono text-gray-400 uppercase tracking-[0.3em]"
            >
              {status?.current_step || "Initializing sequence..."}
            </motion.p>
          </div>
          <div className="font-display text-7xl md:text-8xl font-bold tracking-tighter text-white leading-none">
            {progress}<span className="text-gray-600 text-4xl">%</span>
          </div>
        </div>

        <div className="h-[2px] w-full bg-white/10 overflow-hidden relative">
          <motion.div 
            className="absolute top-0 left-0 h-full bg-white"
            animate={{ width: `${progress}%` }}
            transition={{ ease: "easeOut", duration: 0.5 }}
          />
        </div>
      </motion.div>
    </div>
  );
}
