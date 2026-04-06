import { api, ResultsResponse, Gap } from '../lib/api';
import { motion, animate } from 'motion/react';
import { Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TopicConstellation } from './TopicConstellation';

interface ResultsDashboardProps {
  results: ResultsResponse;
  onNewSearch: () => void;
}

function toTitleCase(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function humanizeGapTitle(title: string, gapType: Gap['gap_type']) {
  const normalizedTitle = title.replace(/\s*[×x]\s*/g, ' x ').trim();
  const plusParts = normalizedTitle.split('+').map((part) => part.trim()).filter(Boolean);

  if (plusParts.length >= 3) {
    const [first, second, ...rest] = plusParts;
    const tail = rest.join(' ');

    if (gapType === 'implementation') {
      return `Building ${toTitleCase(first)} systems for ${toTitleCase(`${second} ${tail}`)}`;
    }
    if (gapType === 'cross_domain') {
      return `Combining ${toTitleCase(first)} with ${toTitleCase(`${second} ${tail}`)}`;
    }
    return `${toTitleCase(`${first} ${second}`)} for ${toTitleCase(tail)}`;
  }

  if (plusParts.length === 2) {
    const [first, second] = plusParts;
    if (gapType === 'cross_domain') {
      return `Combining ${toTitleCase(first)} with ${toTitleCase(second)}`;
    }
    return `${toTitleCase(first)} for ${toTitleCase(second)}`;
  }

  if (normalizedTitle.includes(' x ')) {
    const pair = normalizedTitle.split(' x ').map((part) => part.trim()).filter(Boolean);
    if (pair.length === 2) {
      return `Combining ${toTitleCase(pair[0])} with ${toTitleCase(pair[1])}`;
    }
  }

  return title;
}

function AnimatedCounter({ value }: { value: number }) {
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (node) {
      const controls = animate(0, value, {
        duration: 1.5,
        ease: "easeOut",
        onUpdate(val) {
          node.textContent = Math.round(val).toLocaleString();
        }
      });
      return () => controls.stop();
    }
  }, [value]);

  return <div ref={nodeRef} className="font-display text-4xl font-medium tracking-tighter text-white" />;
}

export function ResultsDashboard({ results, onNewSearch }: ResultsDashboardProps) {
  const { summary, gaps, topics, query_text } = results;
  const chartTopics = topics
    .map((topic) => ({
      ...topic,
      paper_count: Math.max(topic.paper_count, 1),
      repo_count: Math.max(topic.repo_count, 1),
      growth_rate: Number.isFinite(topic.growth_rate) ? topic.growth_rate : 0,
    }))
    .sort((a, b) => b.paper_count - a.paper_count);

  const handleExport = async (format: 'json' | 'markdown') => {
    const exportPayload = await api.exportResults(results.query_id, format);
    const content =
      typeof exportPayload.content === 'string'
        ? exportPayload.content
        : JSON.stringify(exportPayload.content, null, 2);
    const mimeType =
      format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8';
    const extension = format === 'markdown' ? 'md' : 'json';
    const dataStr = `data:${mimeType},${encodeURIComponent(content)}`;
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `aara_export_${format}.${extension}`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-24 relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="mb-24"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-none border border-white/10 mb-6 bg-black">
              <span className="w-1.5 h-1.5 bg-white" />
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-400">Analysis Complete</span>
            </div>
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter text-white mb-4 leading-none">
              {query_text}
            </h1>
            <p className="text-gray-500 font-mono text-xs uppercase tracking-[0.2em]">
              Processed in {summary.processing_time}s
            </p>
          </div>
          
          <div className="flex gap-4 shrink-0">
            <motion.button 
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void handleExport('json')}
              className="px-6 py-3 rounded-none border border-white/20 text-sm text-gray-400 hover:border-white hover:text-white transition-all duration-300 flex items-center gap-2 bg-black"
            >
              <Download className="w-4 h-4" />
              Export
            </motion.button>
            <motion.button 
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={onNewSearch}
              className="px-6 py-3 rounded-none bg-white text-black text-sm font-medium hover:bg-gray-200 transition-all duration-300"
            >
              New Query
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Papers Analyzed', value: summary.papers_analyzed },
            { label: 'Repositories', value: summary.repos_analyzed },
            { label: 'Topics Mapped', value: summary.topics_identified },
            { label: 'Gaps Found', value: summary.gaps_identified },
          ].map((stat, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.6, ease: "easeOut" }}
              className="bg-[#111] border border-white/10 rounded-none p-8 hover:border-white/30 transition-colors"
            >
              <div className="text-[10px] text-gray-500 mb-4 uppercase tracking-[0.2em] font-mono">{stat.label}</div>
              <AnimatedCounter value={stat.value} />
            </motion.div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
        <div className="min-w-0 space-y-8">
          <div className="flex items-center justify-between border-b-2 border-white/10 pb-6 mb-8">
            <h2 className="font-display text-3xl font-bold tracking-tighter text-white">Strategic Opportunities</h2>
            <span className="font-mono text-[10px] text-gray-500 uppercase tracking-[0.2em]">Ranked by Score</span>
          </div>
          <div className="space-y-8">
            {gaps.map((gap, i) => (
              <GapCard key={gap.id} gap={gap} index={i} />
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-8">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#111] border border-white/10 rounded-none p-6 md:p-8 xl:sticky xl:top-8"
          >
            <h3 className="font-display text-2xl font-bold tracking-tighter text-white mb-8">Topic Landscape</h3>
            <div className="mb-10 aspect-square min-h-[320px] w-full max-w-full overflow-hidden border border-white/10 bg-black">
              <TopicConstellation topics={chartTopics} />
            </div>
            
            <div className="space-y-4">
              <div className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em] mb-6 border-b border-white/10 pb-2">Top Clusters</div>
              {chartTopics.slice(0, 5).map((topic, i) => (
                <motion.div 
                  key={topic.id} 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + (i * 0.1) }}
                  className="flex flex-col items-start gap-3 border border-transparent p-3 text-sm transition-colors hover:border-white/10 hover:bg-white/5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0 pr-0 font-medium text-gray-400 transition-colors group-hover:text-white sm:pr-4">
                    {topic.label}
                  </span>
                  <span className={`font-mono text-[10px] uppercase tracking-widest px-2 py-1 ${
                    topic.trend === 'emerging' ? 'bg-white text-black' : 'bg-black border border-white/10 text-gray-400'
                  }`}>
                    {topic.trend}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function GapCard({ gap, index }: { gap: Gap, index: number }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const displayTitle = humanizeGapTitle(gap.title, gap.gap_type);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, scale: 1.01 }}
      onMouseMove={handleMouseMove}
      className="group relative bg-[#111] border border-white/10 shadow-lg hover:border-white/30 rounded-none p-8 md:p-10 transition-all duration-500 overflow-hidden"
    >
      {/* Mouse Spotlight Glow */}
      <div 
        className="absolute inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(255,255,255,0.03), transparent 40%)`
        }}
      />

      <div className="relative z-10 flex flex-col gap-10 xl:flex-row xl:items-start">
        <div className="flex-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-none bg-black border border-white/10 mb-6 group-hover:border-white/30 transition-colors duration-500">
            <span className="font-mono text-[10px] text-gray-400 uppercase tracking-[0.2em] group-hover:text-white transition-colors duration-500">
              {gap.gap_type.replace('_', ' ')} Gap
            </span>
          </div>
          
          <h3 className="font-display text-3xl md:text-4xl font-bold tracking-tighter text-white mb-4 leading-tight group-hover:text-white transition-colors duration-500">
            {displayTitle}
          </h3>
          
          <p className="text-gray-400 text-lg mb-8 leading-relaxed font-light">
            {gap.description}
          </p>
          
          <div className="bg-black p-6 border border-white/5 group-hover:border-white/10 transition-colors duration-500">
            <h4 className="font-mono text-[10px] text-gray-500 uppercase tracking-[0.2em] mb-4 border-b border-white/10 pb-2">Research Questions</h4>
            <ul className="space-y-4">
              {gap.research_questions.map((q, i) => (
                <li key={i} className="text-sm text-gray-300 flex items-start gap-4">
                  <span className="text-white mt-0.5 font-mono text-xs opacity-50">0{i+1}</span>
                  <span className="leading-relaxed">{q.replaceAll(gap.title, displayTitle)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="grid shrink-0 gap-6 xl:w-72">
          <div className="relative overflow-hidden border border-white/5 bg-black p-8 text-center transition-colors duration-500 group-hover:border-white/20">
            <div className="relative z-10">
              <div className="font-display text-6xl font-bold tracking-tighter text-white mb-2">
                <AnimatedCounter value={gap.gap_score} />
              </div>
              <div className="font-mono text-[10px] text-gray-500 uppercase tracking-[0.2em]">Opportunity Score</div>
            </div>
          </div>
          
          <div className="space-y-6 border border-white/5 bg-black p-8 transition-colors duration-500 group-hover:border-white/10">
            <ScoreBar label="Novelty" score={gap.novelty_score} delay={index * 0.1 + 0.2} />
            <ScoreBar label="Feasibility" score={gap.feasibility_score} delay={index * 0.1 + 0.3} />
            <ScoreBar label="Impact" score={gap.impact_score} delay={index * 0.1 + 0.4} />
            <ScoreBar label="Demand" score={gap.demand_score} delay={index * 0.1 + 0.5} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ScoreBar({ label, score, delay = 0 }: { label: string, score: number, delay?: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-2">
        <span className="text-gray-400 font-light">{label}</span>
        <span className="text-white font-mono">{score.toFixed(1)}</span>
      </div>
      <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${(score / 10) * 100}%` }}
          transition={{ duration: 1, delay, ease: [0.16, 1, 0.3, 1] }}
          className="h-full bg-gradient-to-r from-gray-600 to-white rounded-full"
        />
      </div>
    </div>
  );
}
