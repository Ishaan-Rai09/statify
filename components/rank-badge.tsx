import { cn } from "@/lib/utils"

interface RankBadgeProps {
  rank: number
  className?: string
}

export function RankBadge({ rank, className }: RankBadgeProps) {
  const colorClass =
    rank === 1
      ? "text-[#f5c542]"
      : rank === 2
        ? "text-[#cbd5e1]"
        : rank === 3
          ? "text-[#d09f7a]"
          : "text-muted-foreground"

  return (
    <div
      className={cn(
        "font-mono text-lg font-bold tabular-nums",
        colorClass,
        className
      )}
    >
      #{rank}
    </div>
  )
}
