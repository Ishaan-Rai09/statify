"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  RadialBarChart,
  RadialBar,
} from "recharts"
import { HeatmapChart } from "@/components/charts/heatmap-chart"
import type { SpotifyAudioFeatures, SpotifyTrack } from "@/lib/types"
import { SkeletonCard } from "@/components/skeleton-card"
import { EmptyState } from "@/components/empty-state"
import { ErrorBoundary } from "@/components/error-boundary"

interface RecentPlaysResponse {
  items: Array<{ played_at?: string }>
}

interface TopArtistsResponse {
  topGenres: Array<{ name: string; count: number }>
}

interface TopTracksResponse {
  tracks: SpotifyTrack[]
}

interface AudioFeaturesResponse {
  audioFeatures: SpotifyAudioFeatures[]
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function buildEmptyMatrix() {
  return Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0))
}

function parseRecentMatrix(items: Array<{ played_at?: string }>) {
  const matrix = buildEmptyMatrix()

  for (const item of items) {
    if (!item.played_at) continue
    const date = new Date(item.played_at)
    if (Number.isNaN(date.getTime())) continue

    const day = date.getDay()
    const hour = date.getHours()
    matrix[day][hour] += 1
  }

  return matrix
}

function sumHours(matrix: number[][], hours: number[]) {
  let total = 0
  for (const hour of hours) {
    for (let day = 0; day < matrix.length; day += 1) {
      total += matrix[day][hour] ?? 0
    }
  }
  return total
}

function sumDays(matrix: number[][], dayIndexes: number[]) {
  return dayIndexes.reduce((acc, day) => acc + matrix[day].reduce((sum, value) => sum + value, 0), 0)
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`
}

function getMoodLabel(energy: number, valence: number) {
  const highEnergy = energy >= 0.6
  const highValence = valence >= 0.6

  if (highEnergy && highValence) return "Euphoric"
  if (highEnergy && !highValence) return "Intense"
  if (!highEnergy && highValence) return "Mellow"
  return "Brooding"
}

export function InsightsClient() {
  const [matrix, setMatrix] = useState<number[][]>(buildEmptyMatrix())
  const [isLoading, setIsLoading] = useState(true)
  const [genreData, setGenreData] = useState<Array<{ name: string; count: number; percent: number }>>([])
  const [audioMetrics, setAudioMetrics] = useState({
    valence: 0,
    energy: 0,
    danceability: 0,
    electronic: 0,
  })

  useEffect(() => {
    let isMounted = true

    const loadInsights = async () => {
      try {
        const [recentResponse, artistsResponse, tracksResponse] = await Promise.all([
          fetch("/api/spotify/recent"),
          fetch("/api/spotify/top-artists?time_range=medium_term"),
          fetch("/api/spotify/top-tracks?time_range=medium_term"),
        ])

        const recentData = (await recentResponse.json()) as RecentPlaysResponse
        const nextMatrix = parseRecentMatrix(recentData.items ?? [])

        const artistsData = (await artistsResponse.json()) as TopArtistsResponse
        const topGenres = artistsData.topGenres ?? []
        const genreTotal = topGenres.reduce((sum, genre) => sum + genre.count, 0)
        const nextGenres = topGenres.slice(0, 10).map((genre) => ({
          name: genre.name,
          count: genre.count,
          percent: genreTotal ? genre.count / genreTotal : 0,
        }))

        const tracksData = (await tracksResponse.json()) as TopTracksResponse
        const topTrackIds = (tracksData.tracks ?? []).slice(0, 20).map((track) => track.id).filter(Boolean)

        let metrics = { valence: 0, energy: 0, danceability: 0, electronic: 0 }

        if (topTrackIds.length > 0) {
          const audioResponse = await fetch(`/api/spotify/audio-features?ids=${topTrackIds.join(",")}`)
          const audioData = (await audioResponse.json()) as AudioFeaturesResponse
          const features = audioData.audioFeatures ?? []

          if (features.length > 0) {
            const totals = features.reduce(
              (acc, feature) => {
                acc.valence += feature.valence ?? 0
                acc.energy += feature.energy ?? 0
                acc.danceability += feature.danceability ?? 0
                acc.electronic += 1 - (feature.acousticness ?? 0)
                return acc
              },
              { valence: 0, energy: 0, danceability: 0, electronic: 0 }
            )

            const count = features.length
            metrics = {
              valence: totals.valence / count,
              energy: totals.energy / count,
              danceability: totals.danceability / count,
              electronic: totals.electronic / count,
            }
          }
        }

        if (isMounted) {
          setMatrix(nextMatrix)
          setGenreData(nextGenres)
          setAudioMetrics(metrics)
        }
      } catch (error) {
        console.error("Failed to load insights", error)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadInsights()

    return () => {
      isMounted = false
    }
  }, [])

  const insights = useMemo(() => {
    const nightHours = [22, 23, 0, 1, 2]
    const morningHours = [6, 7, 8, 9, 10]
    const afternoonHours = [12, 13, 14, 15, 16, 17]
    const eveningHours = [18, 19, 20, 21]

    const windows = [
      { label: "🌙 Night owl — most active 10pm–2am", value: sumHours(matrix, nightHours) },
      { label: "☀️ Early bird — most active 6am–10am", value: sumHours(matrix, morningHours) },
      { label: "✨ Afternoon groove — most active 12pm–6pm", value: sumHours(matrix, afternoonHours) },
      { label: "🌆 Evening listener — most active 6pm–10pm", value: sumHours(matrix, eveningHours) },
    ]

    const topWindow = windows.reduce((top, current) => (current.value > top.value ? current : top), windows[0])

    const weekendTotal = sumDays(matrix, [0, 6])
    const weekdayTotal = sumDays(matrix, [1, 2, 3, 4, 5])

    const weekendLabel = weekendTotal >= weekdayTotal
      ? "📅 Weekend listener"
      : "📅 Weekday listener"

    const dayTotals = matrix.map((row) => row.reduce((sum, value) => sum + value, 0))
    const peakDayIndex = dayTotals.reduce((bestIndex, value, index) => (value > dayTotals[bestIndex] ? index : bestIndex), 0)
    const peakDayLabel = `🔥 Peak day: ${days[peakDayIndex]}`

    return [topWindow.label, weekendLabel, peakDayLabel]
  }, [matrix])

  const totalPlays = useMemo(() => {
    return matrix.flat().reduce((sum, value) => sum + value, 0)
  }, [matrix])

  const personalityTags = useMemo(() => {
    const baseMood = getMoodLabel(audioMetrics.energy, audioMetrics.valence)
    const dancer = audioMetrics.danceability >= 0.65 ? "Dancer" : null
    const secondary = dancer ?? (audioMetrics.electronic >= 0.6 ? "Synth" : "Acoustic")
    return [baseMood, secondary]
  }, [audioMetrics])

  return (
    <div className="container mx-auto px-6 py-12 space-y-12">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Insights</p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold mt-2">Listening heatmap</h1>
        <p className="text-muted-foreground mt-3 max-w-2xl">
          A week-at-a-glance view of when your music hits hardest.
        </p>
      </div>

      <ErrorBoundary>
        {isLoading ? (
          <SkeletonCard className="h-[360px]" />
        ) : totalPlays === 0 ? (
          <EmptyState />
        ) : (
          <div className="glass-panel rounded-3xl border border-white/10 p-6">
            <HeatmapChart matrix={matrix} />
          </div>
        )}
      </ErrorBoundary>

      {totalPlays > 0 ? (
        <div className="flex flex-wrap gap-3">
          {insights.map((chip) => (
            <div
              key={chip}
              className="glass-card rounded-full border border-white/10 px-4 py-2 text-sm text-foreground/90"
            >
              {chip}
            </div>
          ))}
        </div>
      ) : null}

      <ErrorBoundary>
        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <SkeletonCard className="h-[420px]" />
            <SkeletonCard className="h-[420px]" />
          </div>
        ) : totalPlays === 0 ? null : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl border border-white/10 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-display">Genre diversity</h2>
                  <p className="text-sm text-muted-foreground">Top 10 genres from your artists</p>
                </div>
              </div>
              <div className="h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={genreData} layout="vertical" margin={{ left: 12, right: 28 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fill: "#cbd5e1", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(29,185,84,0.1)" }}
                      content={({ payload }) => {
                        const data = payload?.[0]?.payload as { name: string; count: number; percent: number } | undefined
                        if (!data) return null
                        return (
                          <div className="rounded-lg border border-white/10 bg-black/80 px-3 py-2 text-xs text-white">
                            <div className="font-medium">{data.name}</div>
                            <div>{data.count} plays • {formatPercent(data.percent)}</div>
                          </div>
                        )
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="#1DB954"
                      radius={[10, 10, 10, 10]}
                      isAnimationActive
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-3xl border border-white/10 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-display">Mood score</h2>
                  <p className="text-sm text-muted-foreground">Audio feature averages</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {([
                  { label: "Happiness", value: audioMetrics.valence },
                  { label: "Energy", value: audioMetrics.energy },
                  { label: "Dance", value: audioMetrics.danceability },
                  { label: "Electronic", value: audioMetrics.electronic },
                ] as const).map((metric) => (
                  <div key={metric.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">
                      {metric.label}
                    </div>
                    <div className="h-36">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          cx="50%"
                          cy="50%"
                          innerRadius="70%"
                          outerRadius="100%"
                          data={[{ value: Math.round(metric.value * 100) }]}
                          startAngle={90}
                          endAngle={-270}
                        >
                          <RadialBar dataKey="value" cornerRadius={999} fill="#1DB954" />
                          <circle cx="50%" cy="50%" r="42%" fill="rgba(255,255,255,0.06)" />
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="text-center text-lg font-semibold">{formatPercent(metric.value)}</div>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <div className="text-sm text-muted-foreground">Music personality</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {personalityTags.map((tag) => (
                    <div
                      key={tag}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em]"
                    >
                      {tag}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </ErrorBoundary>
    </div>
  )
}
