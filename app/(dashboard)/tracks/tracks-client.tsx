"use client"

import Image from "next/image"
import { memo, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { RankBadge } from "@/components/rank-badge"
import type { SpotifyTrack } from "@/lib/types"
import { EmptyState } from "@/components/empty-state"
import { ErrorBoundary } from "@/components/error-boundary"

interface TracksClientProps {
  tracks: SpotifyTrack[]
}

const numberFormatter = new Intl.NumberFormat("en-US")

const TrackRow = memo(function TrackRow({
  track,
  rank,
  animationDelay,
}: {
  track: SpotifyTrack
  rank: number
  animationDelay: string
}) {
  const popularity = track.popularity ?? 0

  return (
    <div
      className="glass-card rounded-2xl border border-white/10 p-4 flex items-center gap-4 animate-fade-up"
      style={{ animationDelay }}
    >
      <RankBadge rank={rank} />
      <div className="h-12 w-12 rounded-xl overflow-hidden bg-white/5 border border-white/10">
        {track.album?.images?.[0]?.url ? (
          <Image
            src={track.album.images[0].url}
            alt={track.name}
            width={48}
            height={48}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : null}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{track.name}</div>
        <div className="text-xs text-muted-foreground truncate">
          {track.artists?.map((artist) => artist.name).join(", ")}
          {track.album?.name ? ` • ${track.album.name}` : ""}
        </div>
      </div>
      <div className="w-28">
        <div className="text-xs text-muted-foreground mb-1">{popularity}</div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${popularity}%` }}
          />
        </div>
      </div>
    </div>
  )
})

export function TracksClient({ tracks }: TracksClientProps) {
  const [query, setQuery] = useState("")
  const [visibleCount, setVisibleCount] = useState(15)

  const filteredTracks = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return tracks

    return tracks.filter((track) => {
      const artistNames = track.artists?.map((artist) => artist.name).join(" ") ?? ""
      const albumName = track.album?.name ?? ""
      return `${track.name} ${artistNames} ${albumName}`.toLowerCase().includes(normalized)
    })
  }, [query, tracks])

  const visibleTracks = filteredTracks.slice(0, visibleCount)
  const hasListeningData = tracks.length > 0

  return (
    <div className="container mx-auto px-6 py-12 space-y-8">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Tracks</p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold mt-2">Top tracks</h1>
        <p className="text-muted-foreground mt-3 max-w-xl">
          Your most replayed songs, ranked by Spotify.
        </p>
      </div>

      <div className="glass-panel rounded-2xl border border-white/10 p-4">
        <Input
          placeholder="Search tracks, artists, albums"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setVisibleCount(15)
          }}
          className="h-11 bg-transparent"
        />
      </div>

      <ErrorBoundary>
        {!hasListeningData ? (
          <EmptyState />
        ) : (
          <div className="space-y-3">
            {visibleTracks.length === 0 ? (
              <EmptyState title="No matches" description="Try a different track or artist." />
            ) : (
              visibleTracks.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  rank={index + 1}
                  animationDelay={`${index * 30}ms`}
                />
              ))
            )}
          </div>
        )}
      </ErrorBoundary>

      {visibleCount < filteredTracks.length ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => setVisibleCount((count) => count + 15)}
          >
            Show more ({numberFormatter.format(filteredTracks.length - visibleTracks.length)} remaining)
          </Button>
        </div>
      ) : null}
    </div>
  )
}
