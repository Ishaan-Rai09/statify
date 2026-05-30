import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { ArtistsClient } from "@/app/(dashboard)/artists/artists-client"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch } from "@/lib/spotify"
import type { SpotifyArtist, SpotifyTrack, TimeRange } from "@/lib/types"

const defaultRange: TimeRange = "medium_term"

export const metadata: Metadata = {
  title: "Top Artists | statify",
  description: "Your top artists and their listener insights.",
}

export const revalidate = 3600

export default async function ArtistsPage() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    redirect("/login")
  }

  const [artistsData, tracksData] = await Promise.all([
    spotifyFetch(`me/top/artists?limit=50&time_range=${defaultRange}`, accessToken),
    spotifyFetch(`me/top/tracks?limit=50&time_range=${defaultRange}`, accessToken),
  ])

  const artists = (artistsData.items ?? []) as SpotifyArtist[]
  const tracks = (tracksData.items ?? []) as SpotifyTrack[]

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <ArtistsClient artists={artists} tracks={tracks} />
    </div>
  )
}
