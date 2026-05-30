export type TimeRange = "short_term" | "medium_term" | "long_term"

export interface SpotifyArtist {
  id: string
  name: string
  uri: string
  images: Array<{
    url: string
    height: number | null
    width: number | null
  }>
  genres: string[]
  popularity: number
  followers: {
    total: number
  }
}

export interface SpotifyTrack {
  id: string
  name: string
  uri: string
  duration_ms: number
  popularity: number
  preview_url: string | null
  album: {
    id: string
    name: string
    images: Array<{
      url: string
      height: number | null
      width: number | null
    }>
  }
  artists: Array<{
    id: string
    name: string
  }>
}

export interface SpotifyAudioFeatures {
  id: string
  tempo: number
  energy: number
  danceability: number
  valence: number
  acousticness: number
  instrumentalness: number
  liveness: number
  speechiness: number
  loudness: number
  key: number
  mode: number
  time_signature: number
}
