"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"

export type Tier = "free" | "pro"

export type Subscription = {
  id: string
  user_id: string
  tier: Tier
  created_at: string
  updated_at: string
}

type SubscriptionContextType = {
  subscription: Subscription | null
  isLoading: boolean
  isPro: boolean
  tier: Tier
  upgradeToPro: () => Promise<void>
  downgradeToFree: () => Promise<void>
  refresh: () => Promise<void>
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  subscription: null,
  isLoading: true,
  isPro: false,
  tier: "free",
  upgradeToPro: async () => {},
  downgradeToFree: async () => {},
  refresh: async () => {},
})

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = async () => {
    setSubscription(null)
    setIsLoading(false)
  }

  const upgradeToPro = async () => {
    setSubscription((current) => (current ? { ...current, tier: "pro" } : current))
  }

  const downgradeToFree = async () => {
    setSubscription((current) => (current ? { ...current, tier: "free" } : current))
  }

  useEffect(() => {
    setIsLoading(false)
  }, [])

  // Compute derived values
  const isPro = subscription?.tier === "pro"
  const tier = subscription?.tier ?? "free"

  return (
    <SubscriptionContext.Provider value={{ subscription, isLoading, isPro, tier, upgradeToPro, downgradeToFree, refresh }}>
      {children}
    </SubscriptionContext.Provider>
  )
}

export function useSubscription() {
  const context = useContext(SubscriptionContext)
  if (!context) {
    throw new Error("useSubscription must be used within a SubscriptionProvider")
  }
  return context
}
