"use client"

import { useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const hourLabels = Array.from({ length: 24 }, (_, hour) => hour)

const cellSize = 28
const cellGap = 6
const leftPadding = 52
const topPadding = 28

interface TooltipState {
  label: string
  x: number
  y: number
}

interface HeatmapChartProps {
  matrix: number[][]
  className?: string
}

function formatHourLabel(hour: number) {
  const period = hour >= 12 ? "pm" : "am"
  const normalized = hour % 12 === 0 ? 12 : hour % 12
  return `${normalized}${period}`
}

function formatTooltipLabel(dayIndex: number, hourIndex: number, count: number) {
  const day = days[dayIndex] ?? ""
  const hourLabel = formatHourLabel(hourIndex)
  const plural = count === 1 ? "play" : "plays"
  return `${count} ${plural} on ${day} at ${hourLabel}`
}

function getCellColor(count: number, maxCount: number) {
  if (count <= 0) return "rgba(29,185,84,0.05)"
  const intensity = maxCount ? count / maxCount : 0
  if (intensity < 0.4) return "rgba(29,185,84,0.3)"
  return "#1DB954"
}

export function HeatmapChart({ matrix, className }: HeatmapChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const maxCount = useMemo(() => {
    return matrix.flat().reduce((max, value) => Math.max(max, value), 0)
  }, [matrix])

  const width = leftPadding + hourLabels.length * (cellSize + cellGap) - cellGap
  const height = topPadding + days.length * (cellSize + cellGap) - cellGap

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <svg width={width} height={height} className="overflow-visible">
        {hourLabels.map((hour) => {
          if (hour % 3 !== 0) return null
          const x = leftPadding + hour * (cellSize + cellGap)
          return (
            <text
              key={`hour-${hour}`}
              x={x + cellSize / 2}
              y={topPadding - 10}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {formatHourLabel(hour)}
            </text>
          )
        })}

        {days.map((day, dayIndex) => {
          const y = topPadding + dayIndex * (cellSize + cellGap) + cellSize / 1.6
          return (
            <text
              key={`day-${day}`}
              x={leftPadding - 12}
              y={y}
              textAnchor="end"
              className="fill-muted-foreground text-[11px]"
            >
              {day}
            </text>
          )
        })}

        {matrix.map((row, dayIndex) =>
          row.map((count, hourIndex) => {
            const x = leftPadding + hourIndex * (cellSize + cellGap)
            const y = topPadding + dayIndex * (cellSize + cellGap)
            const color = getCellColor(count, maxCount)

            return (
              <rect
                key={`cell-${dayIndex}-${hourIndex}`}
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={8}
                fill={color}
                className="heatmap-cell"
                style={{ animationDelay: `${hourIndex * 40}ms` }}
                onMouseEnter={(event) => {
                  const container = containerRef.current
                  if (!container) return

                  const bounds = container.getBoundingClientRect()
                  setTooltip({
                    label: formatTooltipLabel(dayIndex, hourIndex, count),
                    x: event.clientX - bounds.left + 12,
                    y: event.clientY - bounds.top - 12,
                  })
                }}
                onMouseMove={(event) => {
                  const container = containerRef.current
                  if (!container) return

                  const bounds = container.getBoundingClientRect()
                  setTooltip((current) =>
                    current
                      ? {
                          ...current,
                          x: event.clientX - bounds.left + 12,
                          y: event.clientY - bounds.top - 12,
                        }
                      : null
                  )
                }}
                onMouseLeave={() => setTooltip(null)}
              />
            )
          })
        )}
      </svg>

      {tooltip ? (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-white/10 bg-black/80 px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.label}
        </div>
      ) : null}
    </div>
  )
}
