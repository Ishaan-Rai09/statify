"use client"

import Image from "next/image"
import type React from "react"
import { memo, useMemo, useState } from "react"
import { Music4, Users, Sparkles, Radio } from "lucide-react"
import { TimeRangeTabs } from "@/components/time-range-tabs"
import { useCountUp } from "@/hooks/use-count-up"
import type { SpotifyArtist, SpotifyTrack, TimeRange } from "@/lib/types"
import { cn } from "@/lib/utils"
import { SkeletonCard } from "@/components/skeleton-card"
import { EmptyState } from "@/components/empty-state"
import { ErrorBoundary } from "@/components/error-boundary"

interface GenreCount {
  name: string
  count: number
}

interface DashboardClientProps {
  initialTracks: SpotifyTrack[]
  initialArtists: SpotifyArtist[]
  initialGenres: GenreCount[]
  initialTimeRange: TimeRange
}

interface TopTracksResponse {
  tracks: SpotifyTrack[]
  timeRange: TimeRange
}

interface TopArtistsResponse {
  artists: SpotifyArtist[]
  timeRange: TimeRange
  topGenres: GenreCount[]
}

const numberFormatter = new Intl.NumberFormat("en-US")

function StatCard({
  label,
  value,
  icon: Icon,
  subtitle,
  variant = "default",
}: {
  label: string
  value: number
  icon: React.ComponentType<{ className?: string }>
  subtitle?: string
  variant?: "default" | "accent"
}) {
  const animatedValue = useCountUp(value)

  return (
    <div
      className={cn(
        "glass-card rounded-2xl p-6 border border-white/10 transition-all duration-300",
        "hover:shadow-[0_0_30px_rgba(29,185,84,0.18)]"
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-3xl sm:text-4xl font-semibold tracking-tight">
            {numberFormatter.format(Math.round(animatedValue))}
          </div>
          <div className="text-sm text-muted-foreground mt-1">{label}</div>
          {subtitle ? (
            <div className="text-xs text-foreground/80 mt-1 truncate">{subtitle}</div>
          ) : null}
        </div>
        <div
          className={cn(
            "h-12 w-12 rounded-full border border-white/10 flex items-center justify-center",
            variant === "accent" ? "bg-primary/15 text-primary" : "bg-white/5 text-foreground"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

const TrackPreviewRow = memo(function TrackPreviewRow({
  track,
  rank,
}: {
  track: SpotifyTrack
  rank: number
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="text-lg font-semibold text-muted-foreground w-6">{rank}</div>
      <div className="h-12 w-12 rounded-xl overflow-hidden bg-white/5 border border-white/10">
        {track.album?.images?.[0]?.url ? (
          <Image
            src={track.album.images[0].url}
            alt={track.name}
            width={64}
            height={64}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : null}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{track.name}</div>
        <div className="text-xs text-muted-foreground truncate">
          {track.artists?.map((artist) => artist.name).join(", ")}
        </div>
      </div>
      <div className="text-xs text-muted-foreground">Popularity {track.popularity}</div>
    </div>
  )
})

const ArtistPreviewRow = memo(function ArtistPreviewRow({
  artist,
  rank,
}: {
  artist: SpotifyArtist
  rank: number
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="text-lg font-semibold text-muted-foreground w-6">{rank}</div>
      <div className="h-12 w-12 rounded-xl overflow-hidden bg-white/5 border border-white/10">
        {artist.images?.[0]?.url ? (
          <Image
            src={artist.images[0].url}
            alt={artist.name}
            width={64}
            height={64}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : null}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{artist.name}</div>
        <div className="text-xs text-muted-foreground truncate">
          {artist.genres?.slice(0, 2).join(" / ") || "No genre data"}
        </div>
      </div>
      <div className="text-xs text-muted-foreground">
        {numberFormatter.format(artist.followers?.total ?? 0)} followers
      </div>
    </div>
  )
})

export function DashboardClient({
  initialTracks,
  initialArtists,
  initialGenres,
  initialTimeRange,
}: DashboardClientProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>(initialTimeRange)
  const [tracks, setTracks] = useState<SpotifyTrack[]>(initialTracks)
  const [artists, setArtists] = useState<SpotifyArtist[]>(initialArtists)
  const [topGenres, setTopGenres] = useState<GenreCount[]>(initialGenres)
  const [isLoading, setIsLoading] = useState(false)
  const hasListeningData = tracks.length > 0 || artists.length > 0

  const stats = useMemo(() => {
    const totalArtists = artists.length
    const totalTracks = tracks.length
    const topGenre = topGenres[0]?.name ?? "Unknown"
    const topGenreCount = topGenres[0]?.count ?? 0
    const averagePopularity = totalTracks
      ? Math.round(tracks.reduce((acc, track) => acc + (track.popularity ?? 0), 0) / totalTracks)
      : 0

    return { totalArtists, totalTracks, topGenre, topGenreCount, averagePopularity }
  }, [artists, tracks, topGenres])

  const handleTimeRangeChange = async (nextRange: TimeRange) => {
    if (nextRange === timeRange) return
    setTimeRange(nextRange)
    setIsLoading(true)

    try {
      const [tracksResponse, artistsResponse] = await Promise.all([
        fetch(`/api/spotify/top-tracks?time_range=${nextRange}`),
        fetch(`/api/spotify/top-artists?time_range=${nextRange}`),
      ])

      const tracksData = (await tracksResponse.json()) as TopTracksResponse
      const artistsData = (await artistsResponse.json()) as TopArtistsResponse

      setTracks(tracksData.tracks ?? [])
      setArtists(artistsData.artists ?? [])
      setTopGenres(artistsData.topGenres ?? [])
    } catch (error) {
      console.error("Failed to refresh time range", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-6 py-12 space-y-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Overview</p>
          <h1 className="text-4xl sm:text-5xl font-display font-semibold mt-2">Your listening pulse</h1>
          <p className="text-muted-foreground mt-3 max-w-xl">
            A focused snapshot of your top tracks, artists, and listening character.
          </p>
        </div>
        <TimeRangeTabs value={timeRange} onChange={handleTimeRangeChange} className="w-full max-w-md" />
      </div>

      <ErrorBoundary onRetry={() => handleTimeRangeChange(timeRange)}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <SkeletonCard key={`stat-skeleton-${index}`} className="h-[110px]" />
            ))
          ) : (
            <>
              <StatCard label="Total Artists" value={stats.totalArtists} icon={Users} />
              <StatCard label="Total Tracks" value={stats.totalTracks} icon={Music4} />
              <StatCard
                label="Top Genre"
                value={stats.topGenreCount}
                subtitle={stats.topGenre}
                icon={Sparkles}
                variant="accent"
              />
              <StatCard label="Avg Popularity" value={stats.averagePopularity} icon={Radio} variant="accent" />
            </>
          )}
        </div>
      </ErrorBoundary>

      <ErrorBoundary onRetry={() => handleTimeRangeChange(timeRange)}>
        {!hasListeningData ? (
          <EmptyState />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-display">Top Tracks</h2>
                  <p className="text-sm text-muted-foreground">Your most played right now</p>
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-primary">
                  {timeRange.replace("_", " ")}
                </span>
              </div>
              <div className="mt-6 space-y-4">
                {isLoading
                  ? Array.from({ length: 5 }).map((_, index) => (
                      <SkeletonCard key={`track-skeleton-${index}`} className="h-14" />
                    ))
                  : tracks.slice(0, 5).map((track, index) => (
                      <TrackPreviewRow key={track.id} track={track} rank={index + 1} />
                    ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-6 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-display">Top Artists</h2>
                  <p className="text-sm text-muted-foreground">Who defines your sound</p>
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-primary">
                  {timeRange.replace("_", " ")}
                </span>
              </div>
              <div className="mt-6 space-y-4">
                {isLoading
                  ? Array.from({ length: 5 }).map((_, index) => (
                      <SkeletonCard key={`artist-skeleton-${index}`} className="h-14" />
                    ))
                  : artists.slice(0, 5).map((artist, index) => (
                      <ArtistPreviewRow key={artist.id} artist={artist} rank={index + 1} />
                    ))}
              </div>
            </div>
          </div>
        )}
      </ErrorBoundary>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Refreshing insights...</div>
      ) : null}
    </div>
  )
}
