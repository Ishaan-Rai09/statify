import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch, SpotifyError } from "@/lib/spotify"

interface RecentTracksResponse {
  items: unknown[]
}

export async function GET() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const data = await spotifyFetch(
      "me/player/recently-played?limit=50",
      accessToken
    )

    const response: RecentTracksResponse = {
      items: data.items ?? [],
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof SpotifyError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status })
    }

    return NextResponse.json({ error: "Failed to load recent tracks" }, { status: 500 })
  }
}
