"use client"

import { useEffect, useState } from "react"
import { signIn } from "next-auth/react"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Navigation } from "@/components/navigation"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function SignUpPage() {
  const router = useRouter()
  const [returnUrl, setReturnUrl] = useState<string | null>(null)
  const { user, isLoading: authLoading } = useAuth()

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      setReturnUrl(params.get("returnUrl"))
    }
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      router.push(returnUrl || "/")
    }
  }, [user, authLoading, returnUrl, router])

  const handleSignUp = async () => {
    await signIn("spotify", { callbackUrl: returnUrl || "/" })
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4">
        <div className="w-full max-w-md space-y-8 text-center">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-foreground">Connect Spotify</h1>
            <p className="mt-2 text-muted-foreground">Create your statify profile in one click</p>
          </div>

          <Button onClick={handleSignUp} className="w-full">
            Continue with Spotify
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already connected?{" "}
            <Link
              href={returnUrl ? `/auth/login?returnUrl=${encodeURIComponent(returnUrl)}` : "/auth/login"}
              className="text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
