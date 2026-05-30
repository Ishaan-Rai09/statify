import { NextResponse } from "next/server"

export async function POST(request: Request) {
  return NextResponse.json(
    { error: "Sign out handled by NextAuth client." },
    { status: 501 }
  )
}
