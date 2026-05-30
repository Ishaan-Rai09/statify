"use client"

import type { TimeRange } from "@/lib/types"
import { cn } from "@/lib/utils"

const options: Array<{ label: string; value: TimeRange }> = [
  { label: "Last 4 Weeks", value: "short_term" },
  { label: "6 Months", value: "medium_term" },
  { label: "All Time", value: "long_term" },
]

interface TimeRangeTabsProps {
  value: TimeRange
  onChange: (value: TimeRange) => void
  className?: string
}

export function TimeRangeTabs({ value, onChange, className }: TimeRangeTabsProps) {
  const activeIndex = options.findIndex((option) => option.value === value)
  const translatePercent = activeIndex < 0 ? 0 : activeIndex * 100

  return (
    <div
      className={cn(
        "relative flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1",
        className
      )}
    >
      <span
        className="absolute inset-y-1 left-1 w-1/3 rounded-full bg-primary/15 border border-primary/40 transition-transform duration-300"
        style={{ transform: `translateX(${translatePercent}%)` }}
      />
      <span
        className="absolute bottom-0 left-3 h-0.5 w-[calc(33.333%-1.5rem)] bg-primary/70 transition-transform duration-300"
        style={{ transform: `translateX(${translatePercent}%)` }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "relative z-10 flex-1 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-colors",
            option.value === value
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
