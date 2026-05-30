"use client"

import { Button } from "@/components/ui/button"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

const navLinks = [
  { label: "Overview", href: "/" },
  { label: "Tracks", href: "/tracks" },
  { label: "Artists", href: "/artists" },
  { label: "Insights", href: "/insights" },
  { label: "My Card", href: "/card" },
]

interface ProfileResponse {
  displayName: string
  id: string
  imageUrl: string | null
}

export function Navigation() {
  const pathname = usePathname()
  const { user, isLoading } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false)

  useEffect(() => {
    let isMounted = true

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/spotify/profile")
        if (!response.ok) return
        const data = (await response.json()) as ProfileResponse
        if (isMounted) {
          setProfile(data)
        }
      } catch (error) {
        console.error("Failed to load profile", error)
      }
    }

    if (user) {
      loadProfile()
    }

    return () => {
      isMounted = false
    }
  }, [user])

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/signout", { method: "POST" })
    } catch (error) {
      console.error("Sign out failed", error)
    }

    window.location.href = "/"
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="font-display text-2xl text-primary">statify</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-sm font-medium transition-colors",
                  pathname === link.href
                    ? "text-primary"
                    : "text-foreground/70 hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-4">
            {!isLoading && user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAvatarMenuOpen((open) => !open)}
                  className="h-10 w-10 rounded-full border border-white/10 overflow-hidden"
                >
                  {profile?.imageUrl ? (
                    <img
                      src={profile.imageUrl}
                      alt={profile.displayName}
                      className="h-full w-full object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="h-full w-full bg-white/5" />
                  )}
                </button>
                {avatarMenuOpen ? (
                  <div className="absolute right-0 mt-3 w-40 rounded-xl border border-white/10 bg-black/90 p-2 text-sm shadow-lg">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/10"
                    >
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Button size="sm" asChild>
                <Link href="/auth/login">Sign In</Link>
              </Button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="md:hidden"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-border/50 bg-background/95 px-6 py-6 space-y-4">
          <div className="space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "block text-sm font-medium",
                  pathname === link.href ? "text-primary" : "text-foreground/80"
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
          {!isLoading && user ? (
            <Button variant="outline" onClick={handleSignOut} className="w-full">
              Sign out
            </Button>
          ) : (
            <Button asChild className="w-full">
              <Link href="/auth/login">Sign In</Link>
            </Button>
          )}
        </div>
      ) : null}
    </nav>
  )
}
