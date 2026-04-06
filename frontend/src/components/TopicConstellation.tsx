import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useMemo, useRef } from 'react';
import type { Topic } from '../lib/api';

interface TopicConstellationProps {
  topics: Topic[];
}

type NodePoint = Topic & {
  x: number;
  y: number;
  r: number;
  color: string;
  glow: string;
  shortLabel: string;
  driftX: number;
  driftY: number;
};

const CHART_SIZE = 400;
const CHART_CENTER = 200;
const SAFE_LEFT = 36;
const SAFE_RIGHT = 364;
const SAFE_TOP = 34;
const SAFE_BOTTOM = 306;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function shortenLabel(label: string) {
  if (label.length <= 24) {
    return label;
  }
  return `${label.slice(0, 21)}...`;
}

function getTrendColor(trend: string) {
  switch (trend) {
    case 'emerging':
      return { color: '#F8FAFC', glow: 'rgba(248,250,252,0.85)' };
    case 'growing':
      return { color: '#7DD3FC', glow: 'rgba(125,211,252,0.72)' };
    case 'stable':
      return { color: '#C4B5FD', glow: 'rgba(196,181,253,0.74)' };
    case 'declining':
      return { color: '#FCA5A5', glow: 'rgba(252,165,165,0.62)' };
    default:
      return { color: '#94A3B8', glow: 'rgba(148,163,184,0.55)' };
  }
}

function estimateLabelWidth(label: string) {
  return clamp(label.length * 5.8, 54, 132);
}

function buildNodes(topics: Topic[]): NodePoint[] {
  const sorted = [...topics]
    .map((topic) => ({
      ...topic,
      paper_count: Math.max(topic.paper_count, 1),
      repo_count: Math.max(topic.repo_count, 1),
      growth_rate: Number.isFinite(topic.growth_rate) ? topic.growth_rate : 0,
    }))
    .sort((a, b) => b.paper_count - a.paper_count)
    .slice(0, 8);

  const maxPapers = Math.max(...sorted.map((topic) => topic.paper_count), 1);
  const maxRepos = Math.max(...sorted.map((topic) => topic.repo_count), 1);
  const minGrowth = Math.min(...sorted.map((topic) => topic.growth_rate), 0);
  const maxGrowth = Math.max(...sorted.map((topic) => topic.growth_rate), 1);
  const growthSpan = Math.max(maxGrowth - minGrowth, 1);

  return sorted.map((topic, index) => {
    const angle = (-Math.PI / 2) + (index / Math.max(sorted.length, 1)) * (Math.PI * 2);
    const growthFactor = (topic.growth_rate - minGrowth) / growthSpan;
    const paperFactor = topic.paper_count / maxPapers;
    const repoFactor = topic.repo_count / maxRepos;
    const orbitalRadius = 98 + (1 - growthFactor) * 44 + (index % 2 === 0 ? 10 : -8);
    const ellipticalY = orbitalRadius * 0.72;
    const drift = (index % 2 === 0 ? 1 : -1) * repoFactor * 14;
    const { color, glow } = getTrendColor(topic.trend);

    return {
      ...topic,
      x: clamp(CHART_CENTER + Math.cos(angle) * orbitalRadius + drift, SAFE_LEFT + 18, SAFE_RIGHT - 18),
      y: clamp(CHART_CENTER + Math.sin(angle) * ellipticalY, SAFE_TOP + 18, SAFE_BOTTOM - 20),
      r: clamp(10 + paperFactor * 22 + repoFactor * 6, 12, 32),
      color,
      glow,
      shortLabel: shortenLabel(topic.label),
      driftX: index % 2 === 0 ? 4 : -4,
      driftY: index % 3 === 0 ? -3 : 3,
    };
  });
}

function getLabelLayout(node: NodePoint) {
  const labelWidth = estimateLabelWidth(node.shortLabel);
  const preferRight = node.x < CHART_CENTER;
  const labelX = preferRight
    ? clamp(node.x + node.r + 16, SAFE_LEFT + labelWidth / 2, SAFE_RIGHT - labelWidth)
    : clamp(node.x - node.r - 16, SAFE_LEFT + labelWidth, SAFE_RIGHT - labelWidth / 2);
  const anchor: 'start' | 'end' = preferRight ? 'start' : 'end';
  const labelY = clamp(node.y - node.r - 8, SAFE_TOP + 10, SAFE_BOTTOM - 18);

  return {
    x: labelX,
    anchor,
    y: labelY,
  };
}

export function TopicConstellation({ topics }: TopicConstellationProps) {
  const nodes = useMemo(() => buildNodes(topics), [topics]);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const frameRef = useRef<number | null>(null);
  const springX = useSpring(pointerX, { stiffness: 85, damping: 18, mass: 0.7 });
  const springY = useSpring(pointerY, { stiffness: 85, damping: 18, mass: 0.7 });
  const orbitX = useTransform(springX, [-0.5, 0.5], [-12, 12]);
  const orbitY = useTransform(springY, [-0.5, 0.5], [-10, 10]);
  const nodeX = useTransform(springX, [-0.5, 0.5], [-8, 8]);
  const nodeY = useTransform(springY, [-0.5, 0.5], [-7, 7]);
  const coreX = useTransform(springX, [-0.5, 0.5], [-5, 5]);
  const coreY = useTransform(springY, [-0.5, 0.5], [-4, 4]);

  const handlePointerMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const normalizedX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const normalizedY = (event.clientY - bounds.top) / bounds.height - 0.5;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = requestAnimationFrame(() => {
      pointerX.set(normalizedX);
      pointerY.set(normalizedY);
      frameRef.current = null;
    });
  };

  const handlePointerLeave = () => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      className="relative flex h-full w-full cursor-grab flex-col overflow-hidden bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.14),rgba(2,6,23,0.92)_45%,#020202_78%)] active:cursor-grabbing"
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
    >
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:28px_28px] opacity-30" />
        <motion.div
          className="absolute left-1/2 top-[48%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-200/10"
          style={{ x: coreX, y: coreY }}
        />
        <motion.div
          className="absolute left-1/2 top-[48%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5"
          style={{ x: orbitX, y: orbitY }}
        />
        <motion.div
          className="absolute left-1/2 top-[48%] h-[21rem] w-[21rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.03]"
          style={{ x: orbitX, y: orbitY }}
        />

        <motion.svg
          viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}
          className="relative z-10 h-full w-full"
          style={{ x: nodeX, y: nodeY }}
        >
          <defs>
            <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
              <stop offset="38%" stopColor="rgba(125,211,252,0.55)" />
              <stop offset="100%" stopColor="rgba(2,6,23,0)" />
            </radialGradient>
          </defs>

          <motion.circle cx={CHART_CENTER} cy={CHART_CENTER} r="42" fill="url(#core-glow)" style={{ x: coreX, y: coreY }} />
          <motion.circle cx={CHART_CENTER} cy={CHART_CENTER} r="13" fill="#F8FAFC" fillOpacity="0.95" style={{ x: coreX, y: coreY }} />

          {nodes.map((node, index) => (
            <motion.g
              key={`link-${node.id}`}
              animate={{ x: [0, node.driftX * 0.35, 0], y: [0, node.driftY * 0.35, 0] }}
              transition={{ duration: 7 + index, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
            >
              <line
                x1={CHART_CENTER}
                y1={CHART_CENTER}
                x2={node.x}
                y2={node.y}
                stroke={node.color}
                strokeOpacity={0.18 + (index / Math.max(nodes.length, 1)) * 0.14}
                strokeWidth="1.35"
                strokeDasharray={index % 2 === 0 ? '0' : '3 6'}
              />
            </motion.g>
          ))}

          {nodes.map((node, index) => {
            const label = getLabelLayout(node);

            return (
              <motion.g
                key={node.id}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: [0, node.driftX, 0],
                  y: [0, node.driftY, 0],
                }}
                transition={{
                  opacity: { delay: 0.15 + index * 0.08, duration: 0.55 },
                  scale: { delay: 0.15 + index * 0.08, duration: 0.55 },
                  x: { duration: 8 + index, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
                  y: { duration: 6.5 + index, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
                }}
              >
                <circle cx={node.x} cy={node.y} r={node.r + 10} fill={node.glow} fillOpacity="0.12" />
                <circle cx={node.x} cy={node.y} r={node.r + 4} fill={node.glow} fillOpacity="0.16" />
                <circle cx={node.x} cy={node.y} r={node.r} fill={node.color} fillOpacity="0.95" />
                <circle cx={node.x} cy={node.y} r={Math.max(3, node.r / 4.5)} fill="#020617" fillOpacity="0.85" />

                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  className="fill-black text-[9px] font-semibold tracking-[0.18em]"
                >
                  {node.paper_count}
                </text>

                <text
                  x={label.x}
                  y={label.y}
                  textAnchor={label.anchor}
                  className="fill-white text-[11px] font-medium tracking-[0.02em]"
                >
                  {node.shortLabel}
                </text>
                <text
                  x={label.x}
                  y={label.y + 15}
                  textAnchor={label.anchor}
                  className="fill-slate-400 text-[8px] uppercase tracking-[0.23em]"
                >
                  {`${node.trend} · ${node.repo_count} repos`}
                </text>
              </motion.g>
            );
          })}
        </motion.svg>
      </div>

      <div className="pointer-events-none border-t border-white/10 bg-black/55 px-4 py-3 backdrop-blur-sm">
        <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-slate-500">Constellation Logic</p>
        <p className="mt-1 text-[11px] text-slate-300">
          Bigger nodes = more papers. Outer orbit = faster growth. Brighter nodes = stronger momentum.
        </p>
      </div>
    </div>
  );
}
