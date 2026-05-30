import type { Metadata } from "next"
import { Navigation } from "@/components/navigation"
import { CardClient } from "@/app/(dashboard)/card/card-client"

export const metadata: Metadata = {
  title: "My Music DNA | statify",
  description: "Share your Spotify personality card.",
}

export const revalidate = 3600

export default function ShareCardPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <CardClient />
    </div>
  )
}
