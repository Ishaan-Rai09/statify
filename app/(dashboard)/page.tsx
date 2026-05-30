import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { DashboardClient } from "@/app/(dashboard)/dashboard-client"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch } from "@/lib/spotify"
import type { SpotifyArtist, SpotifyTrack, TimeRange } from "@/lib/types"

interface GenreCount {
  name: string
  count: number
}

export const metadata: Metadata = {
  title: "Overview | statify",
  description: "Your Spotify listening overview and highlights.",
}

export const revalidate = 3600

const defaultRange: TimeRange = "medium_term"

function buildTopGenres(artists: SpotifyArtist[]) {
  const genreCounts = new Map<string, number>()

  for (const artist of artists) {
    for (const genre of artist.genres ?? []) {
      genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1)
    }
  }

  return Array.from(genreCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    redirect("/login")
  }

  const [tracksData, artistsData] = await Promise.all([
    spotifyFetch(`me/top/tracks?limit=50&time_range=${defaultRange}`, accessToken),
    spotifyFetch(`me/top/artists?limit=50&time_range=${defaultRange}`, accessToken),
  ])

  const tracks = (tracksData.items ?? []) as SpotifyTrack[]
  const artists = (artistsData.items ?? []) as SpotifyArtist[]
  const topGenres: GenreCount[] = buildTopGenres(artists)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <DashboardClient
        initialTracks={tracks}
        initialArtists={artists}
        initialGenres={topGenres}
        initialTimeRange={defaultRange}
      />
    </div>
  )
}
