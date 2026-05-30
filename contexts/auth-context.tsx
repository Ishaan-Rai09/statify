"use client"

import type { ReactNode } from "react"
import { createContext, useContext } from "react"
import { SessionProvider, signOut as nextAuthSignOut, useSession } from "next-auth/react"

export type AuthUser = {
  name?: string | null
  email?: string | null
  image?: string | null
}

type AuthContextType = {
  user: AuthUser | null
  isLoading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  signOut: async () => {},
})

function AuthContextProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()

  const signOut = async () => {
    await nextAuthSignOut({ callbackUrl: "/auth/login" })
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        isLoading: status === "loading",
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SessionProvider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
