import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Search } from 'lucide-react';

interface SearchHeroProps {
  onSearch: (query: string) => void;
}

export function SearchHero({ onSearch }: SearchHeroProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const suggestions = [
    "Graph Neural Networks for Drug Discovery",
    "Multimodal Reasoning in Robotics",
    "RLHF for Symbolic Logic",
    "Edge Computing for LLMs"
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const }
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 relative w-full">
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-5xl mx-auto text-center relative z-10"
      >
        <motion.h1 variants={itemVariants} className="font-display text-[12vw] md:text-[140px] font-bold tracking-tighter text-white mb-2 leading-none">
          Aara.
        </motion.h1>
        
        <motion.p variants={itemVariants} className="text-gray-400 mb-16 text-lg md:text-2xl max-w-2xl mx-auto font-light tracking-tight">
          Synthesize academic papers and GitHub repositories to uncover strategic opportunities.
        </motion.p>

        <motion.form variants={itemVariants} onSubmit={handleSubmit} className="mb-20 relative max-w-4xl mx-auto w-full">
          <div className="relative flex items-center border-b-2 border-white/20 transition-all duration-500 focus-within:border-white pb-4 group">
            <div className="pl-2 pr-6">
              <Search className={`w-8 h-8 transition-colors duration-500 ${isFocused ? 'text-white' : 'text-gray-600 group-hover:text-gray-400'}`} />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="What are you researching?"
              className="w-full bg-transparent border-none outline-none text-3xl md:text-5xl placeholder-gray-500 font-display tracking-tight text-white"
            />
            <button
              type="submit"
              disabled={!query.trim()}
              className="w-16 h-16 shrink-0 rounded-full bg-white text-black flex items-center justify-center disabled:opacity-0 disabled:scale-50 transition-all duration-500 hover:bg-gray-200 ml-4"
            >
              <ArrowRight className="w-8 h-8" />
            </button>
          </div>
        </motion.form>

        <motion.div variants={itemVariants}>
          <p className="text-xs text-gray-400 mb-8 uppercase tracking-[0.3em] font-mono">Trending Inquiries</p>
          <div className="flex flex-wrap justify-center gap-4">
            {suggestions.map((sug, i) => (
              <motion.button
                key={i}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSearch(sug)}
                className="text-sm font-mono px-5 py-3 rounded-none border border-white/10 text-gray-400 hover:border-white hover:text-white transition-all duration-300 bg-black/50 backdrop-blur-sm"
              >
                {sug}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

