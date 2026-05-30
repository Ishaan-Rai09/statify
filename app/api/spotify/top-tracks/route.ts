import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch, SpotifyError } from "@/lib/spotify"
import type { SpotifyTrack, TimeRange } from "@/lib/types"

interface TopTracksResponse {
  tracks: SpotifyTrack[]
  timeRange: TimeRange
}

function normalizeTimeRange(value: string | null): TimeRange {
  if (value === "short_term" || value === "long_term") {
    return value
  }

  return "medium_term"
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const timeRange = normalizeTimeRange(searchParams.get("time_range"))

  try {
    const data = await spotifyFetch(
      `me/top/tracks?limit=50&time_range=${timeRange}`,
      accessToken
    )

    const response: TopTracksResponse = {
      tracks: data.items ?? [],
      timeRange,
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof SpotifyError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status })
    }

    return NextResponse.json({ error: "Failed to load top tracks" }, { status: 500 })
  }
}
