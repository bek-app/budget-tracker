import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";

// Lightweight config for Edge Runtime (no Prisma/Node.js modules)
export const authConfig: NextAuthConfig = {
  providers: [Credentials({})],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id as string;
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;
      const isAuthPage = pathname === "/login" || pathname === "/register";
      const isApiAuth = pathname.startsWith("/api/auth") || pathname === "/api/register";

      if (isApiAuth) return true;
      if (isAuthPage) return isLoggedIn ? Response.redirect(new URL("/", nextUrl)) : true;
      return isLoggedIn;
    },
  },
};
