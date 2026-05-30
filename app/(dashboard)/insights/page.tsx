import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { InsightsClient } from "@/app/(dashboard)/insights/insights-client"

export default async function InsightsPage() {
  const session = await getServerSession(authOptions)
  const accessToken = session?.access_token as string | undefined

  if (!accessToken) {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <InsightsClient />
    </div>
  )
}

export const metadata: Metadata = {
  title: "Insights | statify",
  description: "Heatmaps, genres, and mood analytics from Spotify.",
}

export const revalidate = 3600
