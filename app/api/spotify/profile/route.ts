import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { spotifyFetch, SpotifyError } from "@/lib/spotify"

interface SpotifyProfileResponse {
  display_name: string
  id: string
  images: Array<{ url: string }>
}

export async function GET() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const profile = (await spotifyFetch("me", accessToken)) as SpotifyProfileResponse

    return NextResponse.json({
      displayName: profile.display_name,
      id: profile.id,
      imageUrl: profile.images?.[0]?.url ?? null,
    })
  } catch (error) {
    if (error instanceof SpotifyError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status })
    }

    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 })
  }
}
