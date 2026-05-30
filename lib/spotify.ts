export class SpotifyError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = "SpotifyError"
    this.status = status
    this.details = details
  }
}

export async function spotifyFetch(endpoint: string, token: string) {
  const response = await fetch(`https://api.spotify.com/v1/${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    let details: unknown = null
    try {
      details = await response.json()
    } catch {
      details = await response.text()
    }

    throw new SpotifyError("Spotify request failed", response.status, details)
  }

  return response.json()
}
