import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch, SpotifyError } from "@/lib/spotify"
import type { SpotifyAudioFeatures } from "@/lib/types"

interface AudioFeaturesResponse {
  audioFeatures: SpotifyAudioFeatures[]
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const ids = searchParams.get("ids")?.trim()

  if (!ids) {
    return NextResponse.json({ error: "Missing ids parameter" }, { status: 400 })
  }

  try {
    const data = await spotifyFetch(
      `audio-features?ids=${encodeURIComponent(ids)}`,
      accessToken
    )

    const response: AudioFeaturesResponse = {
      audioFeatures: data.audio_features ?? [],
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof SpotifyError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status })
    }

    return NextResponse.json({ error: "Failed to load audio features" }, { status: 500 })
  }
}
