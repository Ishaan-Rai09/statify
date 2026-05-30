"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import html2canvas from "html2canvas"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import type { SpotifyAudioFeatures, SpotifyArtist, SpotifyTrack } from "@/lib/types"
import { SkeletonCard } from "@/components/skeleton-card"
import { ErrorBoundary } from "@/components/error-boundary"
import { EmptyState } from "@/components/empty-state"

interface ProfileResponse {
  displayName: string
  id: string
  imageUrl: string | null
}

interface TopArtistsResponse {
  artists: SpotifyArtist[]
}

interface TopTracksResponse {
  tracks: SpotifyTrack[]
}

interface AudioFeaturesResponse {
  audioFeatures: SpotifyAudioFeatures[]
}

const metricLabels = [
  { key: "valence", label: "Valence" },
  { key: "energy", label: "Energy" },
  { key: "danceability", label: "Dance" },
  { key: "acousticness", label: "Acoustic" },
] as const

function getMoodLabel(energy: number, valence: number) {
  const highEnergy = energy >= 0.6
  const highValence = valence >= 0.6

  if (highEnergy && highValence) return "Euphoric"
  if (highEnergy && !highValence) return "Intense"
  if (!highEnergy && highValence) return "Mellow"
  return "Brooding"
}

export function CardClient() {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(0.75)
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [artists, setArtists] = useState<SpotifyArtist[]>([])
  const [tracks, setTracks] = useState<SpotifyTrack[]>([])
  const [audioMetrics, setAudioMetrics] = useState({
    valence: 0,
    energy: 0,
    danceability: 0,
    acousticness: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const resize = () => {
      const container = containerRef.current
      if (!container) return

      const available = container.clientWidth
      const nextScale = Math.min(1, available / 1080)
      setScale(nextScale)
    }

    resize()
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [])

  useEffect(() => {
    let isMounted = true

    const loadData = async () => {
      try {
        const [profileResponse, artistsResponse, tracksResponse] = await Promise.all([
          fetch("/api/spotify/profile"),
          fetch("/api/spotify/top-artists?time_range=medium_term"),
          fetch("/api/spotify/top-tracks?time_range=medium_term"),
        ])

        const profileData = (await profileResponse.json()) as ProfileResponse
        const artistsData = (await artistsResponse.json()) as TopArtistsResponse
        const tracksData = (await tracksResponse.json()) as TopTracksResponse

        const topTracks = (tracksData.tracks ?? []).slice(0, 20)
        const ids = topTracks.map((track) => track.id).filter(Boolean)

        let metrics = { valence: 0, energy: 0, danceability: 0, acousticness: 0 }

        if (ids.length > 0) {
          const audioResponse = await fetch(`/api/spotify/audio-features?ids=${ids.join(",")}`)
          const audioData = (await audioResponse.json()) as AudioFeaturesResponse
          const features = audioData.audioFeatures ?? []

          if (features.length > 0) {
            const totals = features.reduce(
              (acc, feature) => {
                acc.valence += feature.valence ?? 0
                acc.energy += feature.energy ?? 0
                acc.danceability += feature.danceability ?? 0
                acc.acousticness += feature.acousticness ?? 0
                return acc
              },
              { valence: 0, energy: 0, danceability: 0, acousticness: 0 }
            )

            const count = features.length
            metrics = {
              valence: totals.valence / count,
              energy: totals.energy / count,
              danceability: totals.danceability / count,
              acousticness: totals.acousticness / count,
            }
          }
        }

        if (isMounted) {
          setProfile(profileData)
          setArtists(artistsData.artists ?? [])
          setTracks(topTracks)
          setAudioMetrics(metrics)
        }
      } catch (error) {
        console.error("Failed to load share card data", error)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadData()

    return () => {
      isMounted = false
    }
  }, [])

  const personality = useMemo(() => {
    const base = getMoodLabel(audioMetrics.energy, audioMetrics.valence).toUpperCase()
    const dancer = audioMetrics.danceability >= 0.65 ? "DANCER" : ""
    return `${base}${dancer ? ` ${dancer}` : ""}`
  }, [audioMetrics])

  const handleExport = async () => {
    const card = cardRef.current
    if (!card) return

    try {
      const canvas = await html2canvas(card, { scale: 2, useCORS: true })
      const link = document.createElement("a")
      link.download = "my-spotify-dna.png"
      link.href = canvas.toDataURL("image/png")
      link.click()
      toast.success("Copied!")
    } catch (error) {
      console.error("Failed to export card", error)
      toast.error("Export failed. Try again.")
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Link copied")
    } catch (error) {
      console.error("Failed to copy link", error)
      toast.error("Copy failed")
    }
  }

  const topArtists = artists.slice(0, 5)
  const topTracks = tracks.slice(0, 3)
  const hasListeningData = artists.length > 0 || tracks.length > 0

  return (
    <div className="container mx-auto px-6 py-12 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Share Card</p>
          <h1 className="text-4xl sm:text-5xl font-display font-semibold mt-2">My Music DNA</h1>
          <p className="text-muted-foreground mt-3">
            Export your personality card for socials.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleCopyLink}>Copy link</Button>
          <Button onClick={handleExport} disabled={isLoading || !hasListeningData}>Export PNG</Button>
        </div>
      </div>

      <ErrorBoundary>
        {isLoading ? (
          <SkeletonCard className="mx-auto h-[520px] w-full max-w-3xl" />
        ) : !hasListeningData ? (
          <EmptyState />
        ) : (
          <div ref={containerRef} className="w-full flex justify-center">
            <div
              ref={cardRef}
              id="share-card"
              className="relative overflow-hidden rounded-[32px] border border-white/10"
              style={{
                width: 1080,
                height: 1080,
                transform: `scale(${scale})`,
                transformOrigin: "top center",
                background: "radial-gradient(circle at 10% 10%, rgba(29,185,84,0.16), transparent 40%), radial-gradient(circle at 80% 20%, rgba(29,185,84,0.12), transparent 45%), linear-gradient(135deg, #0a0a0a 0%, #0f1f15 100%)",
              }}
            >
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    "url(data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.2'/%3E%3C/svg%3E)",
                }}
              />

              <div className="absolute inset-0 pointer-events-none">
                {[...Array(8)].map((_, index) => (
                  <span
                    key={index}
                    className="absolute text-white/5 text-6xl"
                    style={{
                      top: `${10 + index * 12}%`,
                      left: `${(index * 13) % 90}%`,
                      transform: `rotate(${index * 18}deg)`
                    }}
                  >
                    ♪
                  </span>
                ))}
              </div>

              <div className="relative z-10 flex h-full flex-col justify-between p-16">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center">
                      <span className="text-primary text-2xl">●</span>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Spotify</p>
                      <p className="text-lg font-semibold">My Music DNA</p>
                    </div>
                  </div>
                  <div className="h-24 w-24 rounded-full border-2 border-primary/40 bg-primary/10 flex items-center justify-center shadow-[0_0_30px_rgba(29,185,84,0.35)]">
                    {profile?.imageUrl ? (
                      <img
                        src={profile.imageUrl}
                        alt={profile.displayName}
                        className="h-full w-full rounded-full object-cover"
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <span className="text-2xl">🎧</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="inline-flex rounded-full border border-primary/40 bg-primary/10 px-6 py-3 text-primary text-xs uppercase tracking-[0.4em]">
                    Music Personality
                  </div>
                  <h2 className="mt-4 font-display text-[64px] leading-none text-white">
                    {personality || "EUPHORIC DANCER"}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-10">
                  <div>
                    <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Top Artists</p>
                    <div className="mt-4 flex items-start gap-5">
                      {topArtists.map((artist) => (
                        <div key={artist.id} className="flex flex-col items-center gap-2">
                          <div className="h-20 w-20 rounded-full border border-white/15 overflow-hidden">
                            {artist.images?.[0]?.url ? (
                              <img
                                src={artist.images[0].url}
                                alt={artist.name}
                                className="h-full w-full object-cover"
                                crossOrigin="anonymous"
                              />
                            ) : null}
                          </div>
                          <span className="text-xs text-center text-foreground/80 max-w-[90px] truncate">
                            {artist.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Top Tracks</p>
                    <div className="mt-4 space-y-3">
                      {topTracks.map((track, index) => (
                        <div key={track.id} className="flex items-center gap-3">
                          <span className="text-sm font-mono text-primary">#{index + 1}</span>
                          <div className="h-12 w-12 rounded-lg overflow-hidden border border-white/10">
                            {track.album?.images?.[0]?.url ? (
                              <img
                                src={track.album.images[0].url}
                                alt={track.name}
                                className="h-full w-full object-cover"
                                crossOrigin="anonymous"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">{track.name}</div>
                            <div className="text-xs text-muted-foreground truncate">
                              {track.artists?.map((artist) => artist.name).join(", ")}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex-1 grid grid-cols-2 gap-4">
                    {metricLabels.map((metric) => {
                      const value = audioMetrics[metric.key]
                      return (
                        <div key={metric.key}>
                          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                            <span>{metric.label}</span>
                            <span>{Math.round(value * 100)}%</span>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.round(value * 100)}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="text-right ml-8">
                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">@{profile?.id ?? "you"}</p>
                    <p className="text-lg font-semibold text-white">{profile?.displayName ?? "Spotify Listener"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </ErrorBoundary>
    </div>
  )
}
