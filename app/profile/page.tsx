import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { redirect } from "next/navigation"
import { ProfileClient } from "./profile-client"

export const dynamic = "force-dynamic"

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)
  const user = session?.user

  if (!user) {
    redirect("/auth/login")
  }

  return (
    <ProfileClient
      user={{
        id: user.email ?? "",
        email: user.email ?? "",
      }}
    />
  )
}
