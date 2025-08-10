"use client";

import React, {useEffect, useRef, useState} from 'react'
import * as d3 from "d3";
import {ChartProps} from "@/src/types";

export type RawPoint = [number, number | null | (number | null)[]]

export default function Chart({
                                  rawData,
                                  height = 240,
                                  margin = {top: 12, right: 16, bottom: 28, left: 44},
                                  colors = ['#1f77b4', '#10b981', '#ef4444'],
                              }: ChartProps) {
    const svgRef = useRef<SVGSVGElement | null>(null)
    const wrapperRef = useRef<HTMLDivElement | null>(null)
    const [width, setWidth] = useState<number>(700)

    useEffect(() => {
        if (!wrapperRef.current)
            return

        const el = wrapperRef.current
        const ro = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const w = entry.contentRect.width
                if (w && w !== width) setWidth(Math.floor(w))
            }
        })

        ro.observe(el)
        setWidth(Math.floor(el.clientWidth || width))
        return () => ro.disconnect()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wrapperRef.current])

    useEffect(() => {
        if (!svgRef.current) return
        if (!rawData || rawData.length === 0) {
            d3.select(svgRef.current).selectAll('*').remove()
            return
        }

        const sample = rawData.find((d) => d[1] !== null && d[1] !== undefined)

        if (!sample) {
            d3.select(svgRef.current).selectAll('*').remove()
            return
        }

        const isMulti = Array.isArray(sample[1])

        const w = Math.max(200, width)
        const h = height
        const innerWidth = w - margin.left - margin.right
        const innerHeight = h - margin.top - margin.bottom

        d3.select(svgRef.current).selectAll('*').remove()

        const svg = d3.select(svgRef.current).attr('viewBox', `0 0 ${w} ${h}`)
        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)
        const xValues = rawData.map((d) => d[0])
        const xDomain = d3.extent(xValues) as [number, number]

        if (xDomain[0] === xDomain[1]) {
            xDomain[0] = xDomain[0] - 1
            xDomain[1] = xDomain[1] + 1
        }

        const xScale = d3.scaleLinear().domain(xDomain).range([0, innerWidth])

        if (!isMulti) {
            const numericVals = rawData
                .map((d) => (d[1] as number | null))
                .filter((v): v is number => v !== null && v !== undefined)

            if (numericVals.length === 0) {
                g.append('text').attr('x', innerWidth / 2).attr('y', innerHeight / 2).attr('text-anchor', 'middle').text('No valid data')
                return
            }

            let yDomain = d3.extent(numericVals) as [number, number]
            if (yDomain[0] === yDomain[1])
                yDomain = [yDomain[0] - 1, yDomain[1] + 1]

            const yScale = d3.scaleLinear().domain(yDomain).nice().range([innerHeight, 0])

            const xAxis = d3.axisBottom(xScale).ticks(Math.min(6, rawData.length))
            const yAxis = d3.axisLeft(yScale).ticks(4)

            g.append('g').attr('transform', `translate(0,${innerHeight})`).call(xAxis as any)
            g.append('g').call(yAxis as any)

            const line = d3
                .line<[number, number]>()
                .defined((d) => d[1] != null)
                .x((d) => xScale(d[0]))
                .y((d) => yScale(d[1]))

            const plotData = rawData.map((d) => [d[0], d[1] as number | null] as [number, number | null])

            g.append('path')
                .datum(plotData)
                .attr('fill', 'none')
                .attr('stroke', colors[0])
                .attr('stroke-width', 2)
                .attr('stroke-linejoin', 'round')
                .attr('stroke-linecap', 'round')
                .attr('d', line as any)

            g.selectAll('circle.point')
                .data(plotData.filter((d) => d[1] != null) as [number, number][])
                .join('circle')
                .attr('class', 'point')
                .attr('cx', (d) => xScale(d[0]))
                .attr('cy', (d) => yScale(d[1]))
                .attr('r', 3)
                .attr('fill', colors[0])
        } else {
            const numSeries = 3
            const allNumbers: number[] = []
            rawData.forEach(([, v]) => {
                if (Array.isArray(v)) {
                    for (let i = 0; i < numSeries; i++) {
                        const val = (v as (number | null)[])[i]
                        if (val != null && !Number.isNaN(val)) allNumbers.push(val as number)
                    }
                }
            })

            if (allNumbers.length === 0) {
                g.append('text').attr('x', innerWidth / 2).attr('y', innerHeight / 2).attr('text-anchor', 'middle').text('No valid data')
                return
            }

            let yDomain = d3.extent(allNumbers) as [number, number]
            if (yDomain[0] === yDomain[1]) {
                yDomain = [yDomain[0] - 1, yDomain[1] + 1]
            }
            const yScale = d3.scaleLinear().domain(yDomain).nice().range([innerHeight, 0])

            // axes
            const xAxis = d3.axisBottom(xScale).ticks(Math.min(6, rawData.length))
            const yAxis = d3.axisLeft(yScale).ticks(4)

            g.append('g').attr('transform', `translate(0,${innerHeight})`).call(xAxis as any)
            g.append('g').call(yAxis as any)

            for (let si = 0; si < numSeries; si++) {
                const seriesPoints: [number, number][] = []
                rawData.forEach(([x, v]) => {
                    if (!Array.isArray(v)) return
                    const arr = v as (number | null)[]
                    const y = arr[si]
                    if (y != null && !Number.isNaN(y)) seriesPoints.push([x, y as number])
                })

                if (seriesPoints.length === 0) continue

                const line = d3
                    .line<[number, number]>()
                    .x((d) => xScale(d[0]))
                    .y((d) => yScale(d[1]))

                g.append('path')
                    .datum(seriesPoints)
                    .attr('fill', 'none')
                    .attr('stroke', colors[si])
                    .attr('stroke-width', 2)
                    .attr('stroke-linejoin', 'round')
                    .attr('stroke-linecap', 'round')
                    .attr('d', line as any)

                g.selectAll(`circle.point-${si}`)
                    .data(seriesPoints)
                    .join('circle')
                    .attr('class', `point-${si}`)
                    .attr('cx', (d) => xScale(d[0]))
                    .attr('cy', (d) => yScale(d[1]))
                    .attr('r', 3)
                    .attr('fill', colors[si])
            }

            const legend = g.append('g').attr('transform', `translate(${innerWidth - 120}, 0)`)
            const labels = ['Series A', 'Series B', 'Series C']

            labels.forEach((label, i) => {
                const row = legend.append('g').attr('transform', `translate(0, ${i * 16})`)
                row.append('rect').attr('width', 10).attr('height', 10).attr('fill', colors[i])
                row
                    .append('text')
                    .attr('x', 14)
                    .attr('y', 9)
                    .attr('font-size', 11)
                    .attr('fill', '#333')
                    .text(label)
            })
        }

        const zoom = d3
            .zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.5, 5])
            .translateExtent([
                [0, 0],
                [width, height],
            ])
            .on('zoom', event => {
                g.attr('transform', event.transform.toString());
            });

        svg.call(zoom);

        g.append('rect').attr('width', innerWidth).attr('height', innerHeight).attr('fill', 'transparent')

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rawData, width, height, margin.left, margin.right, margin.top, margin.bottom, colors.join(',')])

    return (
        <div ref={wrapperRef} className="w-full">
            <svg
                ref={svgRef}
                role="img"
                aria-label="Chart"
                style={{width: '100%', height: `${height}px`, display: 'block'}}
            />
        </div>
    )
}
