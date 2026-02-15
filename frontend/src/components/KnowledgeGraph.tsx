import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { VisualizationNode, VisualizationEdge } from '../types';

interface KnowledgeGraphProps {
    data: {
        nodes: VisualizationNode[];
        edges: VisualizationEdge[];
    };
    onNodeClick?: (node: VisualizationNode) => void;
}

export default function KnowledgeGraph({ data, onNodeClick }: KnowledgeGraphProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

    // Handle resize
    useEffect(() => {
        if (!wrapperRef.current) return;

        const resizeObserver = new ResizeObserver((entries) => {
            if (entries[0]) {
                const { width, height } = entries[0].contentRect;
                setDimensions({ width, height });
            }
        });

        resizeObserver.observe(wrapperRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    // D3 Rendering
    useEffect(() => {
        if (!data.nodes.length || !svgRef.current) return;

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove(); // Clear previous render

        const { width, height } = dimensions;

        // Zoom behavior
        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.1, 4])
            .on('zoom', (event) => {
                container.attr('transform', event.transform);
            });

        svg.call(zoom);

        // Color scale for topics
        const colorScale = d3.scaleOrdinal(d3.schemeTableau10);

        // Container for graph elements
        const container = svg.append('g');

        // Force simulation
        const simulation = d3.forceSimulation(data.nodes as d3.SimulationNodeDatum[])
            .force('link', d3.forceLink(data.edges)
                .id((d: any) => d.id)
                .distance(100)
                .strength(0.1)
            )
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collide', d3.forceCollide().radius((d: any) => (d.size || 5) + 5));

        // Render edges
        const link = container.append('g')
            .attr('stroke', 'var(--border)')
            .attr('stroke-opacity', 0.6)
            .selectAll('line')
            .data(data.edges)
            .join('line')
            .attr('stroke-width', (d) => Math.sqrt(d.weight || 1));

        // Render nodes
        const node = container.append('g')
            .attr('stroke', '#fff')
            .attr('stroke-width', 1.5)
            .selectAll('circle')
            .data(data.nodes)
            .join('circle')
            .attr('r', (d) => d.size || 5 + (d.paper_count || 0) * 0.5)
            .attr('fill', (d) => d.color || colorScale(String(d.group)))
            .attr('cursor', 'pointer')
            .call(drag(simulation) as any)
            .on('click', (event, d) => {
                event.stopPropagation();
                onNodeClick?.(d);
            });

        // Node labels (only for large nodes)
        const label = container.append('g')
            .attr('class', 'labels')
            .selectAll('text')
            .data(data.nodes.filter(n => (n.size || 0) > 8)) // Only label prominent nodes
            .join('text')
            .attr('dy', -10)
            .attr('text-anchor', 'middle')
            .text((d) => d.label)
            .attr('fill', 'var(--text-secondary)')
            .attr('font-size', '10px')
            .attr('pointer-events', 'none');

        // Tooltip
        node.append('title')
            .text((d) => `${d.label}\nPapers: ${d.paper_count}\nScore: ${d.gap_score?.toFixed(1) || 'N/A'}`);

        // Simulation tick
        simulation.on('tick', () => {
            link
                .attr('x1', (d: any) => d.source.x)
                .attr('y1', (d: any) => d.source.y)
                .attr('x2', (d: any) => d.target.x)
                .attr('y2', (d: any) => d.target.y);

            node
                .attr('cx', (d: any) => d.x)
                .attr('cy', (d: any) => d.y);

            label
                .attr('x', (d: any) => d.x)
                .attr('y', (d: any) => d.y);
        });

        // Cleanup
        return () => {
            simulation.stop();
        };
    }, [data, dimensions, onNodeClick]);

    // Drag behavior
    function drag(simulation: d3.Simulation<d3.SimulationNodeDatum, undefined>) {
        function dragstarted(event: any) {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            event.subject.fx = event.subject.x;
            event.subject.fy = event.subject.y;
        }

        function dragged(event: any) {
            event.subject.fx = event.x;
            event.subject.fy = event.y;
        }

        function dragended(event: any) {
            if (!event.active) simulation.alphaTarget(0);
            event.subject.fx = null;
            event.subject.fy = null;
        }

        return d3.drag()
            .on('start', dragstarted)
            .on('drag', dragged)
            .on('end', dragended);
    }

    return (
        <div
            ref={wrapperRef}
            className="card"
            style={{
                width: '100%',
                height: '600px',
                overflow: 'hidden',
                position: 'relative',
                padding: 0
            }}
        >
            <svg
                ref={svgRef}
                width="100%"
                height="100%"
                style={{ display: 'block', background: 'var(--bg-card)' }}
            />
            <div style={{
                position: 'absolute',
                bottom: 16,
                left: 16,
                background: 'var(--bg-glass)',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
                pointerEvents: 'none'
            }}>
                Scroll to zoom • Drag to move
            </div>
        </div>
    );
}
