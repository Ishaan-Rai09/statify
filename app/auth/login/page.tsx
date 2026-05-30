"use client"

import { useEffect, useState } from "react"
import { signIn } from "next-auth/react"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Navigation } from "@/components/navigation"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [returnUrl, setReturnUrl] = useState<string | null>(null)
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()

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

  const handleLogin = async () => {
    await signIn("spotify", { callbackUrl: returnUrl || "/" })
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4">
        <div className="w-full max-w-md space-y-8 text-center">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Welcome back</h1>
            <p className="mt-2 text-muted-foreground">Sign in with Spotify to continue</p>
          </div>

          <Button onClick={handleLogin} className="w-full">
            Continue with Spotify
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Need an account?{" "}
            <Link
              href={returnUrl ? `/auth/signup?returnUrl=${encodeURIComponent(returnUrl)}` : "/auth/signup"}
              className="text-primary hover:underline"
            >
              Connect Spotify
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
