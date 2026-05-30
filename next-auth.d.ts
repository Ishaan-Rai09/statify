import type { DefaultSession, DefaultUser } from "next-auth"

declare module "next-auth" {
  interface Session extends DefaultSession {
    access_token?: string
  }

  interface User extends DefaultUser {
    id?: string
  }
}
