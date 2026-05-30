"use client"

import Image from "next/image"
import { memo, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { RankBadge } from "@/components/rank-badge"
import type { SpotifyArtist, SpotifyTrack } from "@/lib/types"
import { EmptyState } from "@/components/empty-state"
import { ErrorBoundary } from "@/components/error-boundary"

interface ArtistsClientProps {
  artists: SpotifyArtist[]
  tracks: SpotifyTrack[]
}

const numberFormatter = new Intl.NumberFormat("en-US")

function formatFollowers(count: number) {
  if (count >= 1_000_000_000) {
    return `${(count / 1_000_000_000).toFixed(1)}B followers`
  }

  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}M followers`
  }

  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1)}K followers`
  }

  return `${numberFormatter.format(count)} followers`
}

export function ArtistsClient({ artists, tracks }: ArtistsClientProps) {
  const [query, setQuery] = useState("")
  const [visibleCount, setVisibleCount] = useState(15)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filteredArtists = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return artists

    return artists.filter((artist) => artist.name.toLowerCase().includes(normalized))
  }, [artists, query])

  const visibleArtists = filteredArtists.slice(0, visibleCount)
  const hasListeningData = artists.length > 0

  const ArtistRow = useMemo(() => {
    return memo(function ArtistRow({
      artist,
      rank,
      isExpanded,
      topTracks,
      onToggle,
      animationDelay,
    }: {
      artist: SpotifyArtist
      rank: number
      isExpanded: boolean
      topTracks: SpotifyTrack[]
      onToggle: () => void
      animationDelay: string
    }) {
      const popularity = artist.popularity ?? 0

      return (
        <div
          className="glass-card rounded-2xl border border-white/10 p-4 space-y-3 animate-fade-up"
          style={{ animationDelay }}
        >
          <button
            type="button"
            onClick={onToggle}
            className="w-full flex items-center gap-4 text-left"
          >
            <RankBadge rank={rank} />
            <div className="h-12 w-12 rounded-xl overflow-hidden bg-white/5 border border-white/10">
              {artist.images?.[0]?.url ? (
                <Image
                  src={artist.images[0].url}
                  alt={artist.name}
                  width={48}
                  height={48}
                  className="h-full w-full object-cover"
                  unoptimized
                />
              ) : null}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{artist.name}</div>
              <div className="text-xs text-muted-foreground truncate">
                {artist.genres?.[0] ? (
                  <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                    {artist.genres[0]}
                  </span>
                ) : (
                  "No genre data"
                )}
              </div>
            </div>
            <div className="text-xs text-muted-foreground text-right">
              <div>{formatFollowers(artist.followers?.total ?? 0)}</div>
              <div className="mt-2 h-1.5 w-28 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${popularity}%` }}
                />
              </div>
            </div>
          </button>

          {isExpanded && topTracks.length > 0 ? (
            <div className="border-t border-white/10 pt-3 grid gap-2 text-sm text-muted-foreground">
              {topTracks.map((track, trackIndex) => (
                <div key={track.id} className="flex items-center gap-3">
                  <span className="text-xs font-mono text-foreground/70">{trackIndex + 1}.</span>
                  <span className="truncate">{track.name}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )
    })
  }, [])

  return (
    <div className="container mx-auto px-6 py-12 space-y-8">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Artists</p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold mt-2">Top artists</h1>
        <p className="text-muted-foreground mt-3 max-w-xl">
          The voices and bands that define your current rotation.
        </p>
      </div>

      <div className="glass-panel rounded-2xl border border-white/10 p-4">
        <Input
          placeholder="Search artists"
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
            {visibleArtists.length === 0 ? (
              <EmptyState title="No matches" description="Try searching for another artist." />
            ) : (
              visibleArtists.map((artist, index) => {
                const rank = index + 1
                const isExpanded = expandedId === artist.id
                const topTracks = tracks
                  .filter((track) => track.artists?.some((trackArtist) => trackArtist.id === artist.id))
                  .slice(0, 3)

                return (
                  <ArtistRow
                    key={artist.id}
                    artist={artist}
                    rank={rank}
                    isExpanded={isExpanded}
                    topTracks={topTracks}
                    onToggle={() => setExpandedId(isExpanded ? null : artist.id)}
                    animationDelay={`${index * 30}ms`}
                  />
                )
              })
            )}
          </div>
        )}
      </ErrorBoundary>

      {visibleCount < filteredArtists.length ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => setVisibleCount((count) => count + 15)}
          >
            Show more ({numberFormatter.format(filteredArtists.length - visibleArtists.length)} remaining)
          </Button>
        </div>
      ) : null}
    </div>
  )
}
