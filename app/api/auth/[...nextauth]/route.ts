import NextAuth, { type NextAuthOptions } from "next-auth"
import SpotifyProvider from "next-auth/providers/spotify"

const scopes = [
  "user-top-read",
  "user-read-recently-played",
  "user-read-playback-state",
  "user-library-read",
  "user-read-private",
  "user-read-email",
].join(" ")

function getSpotifyAuthHeader(clientId: string, clientSecret: string) {
  const credentials = `${clientId}:${clientSecret}`
  return `Basic ${Buffer.from(credentials).toString("base64")}`
}

async function refreshAccessToken(token: Record<string, unknown>) {
  const clientId = process.env.SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error("Missing Spotify client credentials")
  }

  const refreshToken = token.refresh_token as string | undefined
  if (!refreshToken) {
    return { ...token, error: "RefreshTokenMissing" }
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: getSpotifyAuthHeader(clientId, clientSecret),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  })

  const refreshed = (await response.json()) as {
    access_token?: string
    expires_in?: number
    refresh_token?: string
    error?: string
  }

  if (!response.ok || !refreshed.access_token || !refreshed.expires_in) {
    return {
      ...token,
      error: refreshed.error ?? "RefreshAccessTokenError",
    }
  }

  return {
    ...token,
    access_token: refreshed.access_token,
    expires_at: Math.floor(Date.now() / 1000) + refreshed.expires_in,
    refresh_token: refreshed.refresh_token ?? refreshToken,
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    SpotifyProvider({
      clientId: process.env.SPOTIFY_CLIENT_ID ?? "",
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET ?? "",
      authorization: {
        params: {
          scope: scopes,
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.access_token = account.access_token
        token.refresh_token = account.refresh_token
        token.expires_at = account.expires_at
        return token
      }

      const expiresAt = token.expires_at as number | undefined
      if (expiresAt && Date.now() < expiresAt * 1000 - 30_000) {
        return token
      }

      return refreshAccessToken(token)
    },
    async session({ session, token }) {
      return {
        ...session,
        access_token: token.access_token,
      }
    },
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }
