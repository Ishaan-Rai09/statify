import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch, SpotifyError } from "@/lib/spotify"
import type { SpotifyArtist, TimeRange } from "@/lib/types"

interface GenreCount {
  name: string
  count: number
}

interface TopArtistsResponse {
  artists: SpotifyArtist[]
  timeRange: TimeRange
  topGenres: GenreCount[]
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
      `me/top/artists?limit=50&time_range=${timeRange}`,
      accessToken
    )

    const artists: SpotifyArtist[] = data.items ?? []
    const genreCounts = new Map<string, number>()

    for (const artist of artists) {
      for (const genre of artist.genres ?? []) {
        genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1)
      }
    }

    const topGenres: GenreCount[] = Array.from(genreCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const response: TopArtistsResponse = {
      artists,
      timeRange,
      topGenres,
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof SpotifyError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status })
    }

    return NextResponse.json({ error: "Failed to load top artists" }, { status: 500 })
  }
}
