import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { Topic } from '../types';

interface TrendChartProps {
    topic: Topic;
}

export default function TrendChart({ topic }: TrendChartProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(300);
    const height = 100;

    // Handle resize
    useEffect(() => {
        if (!wrapperRef.current) return;
        const resizeObserver = new ResizeObserver((entries) => {
            if (entries[0]) setWidth(entries[0].contentRect.width);
        });
        resizeObserver.observe(wrapperRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    // Render chart
    useEffect(() => {
        if (!svgRef.current || !topic.year_distribution) return;

        // Parse data: record to sorted array
        const data = Object.entries(topic.year_distribution)
            .map(([year, count]) => ({ year: parseInt(year), count: Number(count) }))
            .sort((a, b) => a.year - b.year);

        if (data.length < 2) return;

        // Fill in missing years with 0
        const minYear = data[0].year;
        const maxYear = data[data.length - 1].year;
        const fullData = [];
        for (let y = minYear; y <= maxYear; y++) {
            const existing = data.find(d => d.year === y);
            fullData.push(existing || { year: y, count: 0 });
        }

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();

        const margin = { top: 5, right: 5, bottom: 20, left: 25 };
        const chartWidth = width - margin.left - margin.right;
        const chartHeight = height - margin.top - margin.bottom;

        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

        // Scales
        const x = d3.scaleLinear()
            .domain([minYear, maxYear] as [number, number])
            .range([0, chartWidth]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(fullData, d => d.count) as number])
            .range([chartHeight, 0]);

        // Area generator
        const area = d3.area<any>()
            .x(d => x(d.year))
            .y0(chartHeight)
            .y1(d => y(d.count))
            .curve(d3.curveMonotoneX);

        // Color based on trend
        let color = 'var(--text-secondary)';
        if (topic.trend === 'emerging' || topic.growth_rate > 20) color = 'var(--trend-emerging)';
        else if (topic.trend === 'declining' || topic.growth_rate < -20) color = 'var(--trend-declining)';
        else if (topic.trend === 'growing') color = 'var(--trend-growing)';

        // Gradient
        const gradientId = `gradient-${topic.id}`;
        const gradient = svg.append('defs')
            .append('linearGradient')
            .attr('id', gradientId)
            .attr('x1', '0%')
            .attr('y1', '0%')
            .attr('x2', '0%')
            .attr('y2', '100%');

        gradient.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', 0.5);
        gradient.append('stop').attr('offset', '100%').attr('stop-color', color).attr('stop-opacity', 0);

        // Draw area
        g.append('path')
            .datum(fullData)
            .attr('fill', `url(#${gradientId})`)
            .attr('stroke', color)
            .attr('stroke-width', 1.5)
            .attr('d', area);

        // Axes
        const xAxis = d3.axisBottom(x)
            .ticks(Math.min(fullData.length, 5)) // Limit ticks
            .tickFormat(d => String(d))
            .tickSize(0)
            .tickPadding(6);

        const yAxis = d3.axisLeft(y)
            .ticks(3)
            .tickSize(0)
            .tickPadding(6);

        g.append('g')
            .attr('transform', `translate(0,${chartHeight})`)
            .call(xAxis)
            .attr('color', 'var(--text-muted)')
            .select('.domain').remove();

        g.append('g')
            .call(yAxis)
            .attr('color', 'var(--text-muted)')
            .select('.domain').remove();

    }, [topic, width]);

    return (
        <div ref={wrapperRef} style={{ width: '100%', height: `${height}px` }}>
            <svg ref={svgRef} width="100%" height="100%" style={{ overflow: 'visible' }} />
        </div>
    );
}
