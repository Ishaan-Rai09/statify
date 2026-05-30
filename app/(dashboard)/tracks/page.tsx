import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { TracksClient } from "@/app/(dashboard)/tracks/tracks-client"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch } from "@/lib/spotify"
import type { SpotifyTrack, TimeRange } from "@/lib/types"

const defaultRange: TimeRange = "medium_term"

export const metadata: Metadata = {
  title: "Top Tracks | statify",
  description: "Your top tracks ranked by Spotify.",
}

export const revalidate = 3600

export default async function TracksPage() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    redirect("/login")
  }

  const tracksData = await spotifyFetch(
    `me/top/tracks?limit=50&time_range=${defaultRange}`,
    accessToken
  )

  const tracks = (tracksData.items ?? []) as SpotifyTrack[]

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <TracksClient tracks={tracks} />
    </div>
  )
}
