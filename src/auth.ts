import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import { workspaceIdFor } from "@/models/account-binding";
declare module "next-auth" {
  interface Session {
    verifiedEmail?: string;
  }
}
const googleId = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
export const isConfigured = Boolean(process.env.AUTH_SECRET && googleId && googleSecret);
export function configurationStatus() { return { secret: Boolean(process.env.AUTH_SECRET), googleId: Boolean(googleId), googleSecret: Boolean(googleSecret), database: Boolean(process.env.MONGODB_URI) }; }
export const authConfig: NextAuthConfig = {
  providers: [Google({ clientId: googleId, clientSecret: googleSecret })], session: { strategy: "jwt" },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    jwt({ token, account, profile }) {
      if (account) {
        token.sub = account.providerAccountId;
        token.verifiedEmail = profile?.email_verified === true && typeof profile.email === "string" ? profile.email.toLowerCase() : "";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      if (typeof token.verifiedEmail === "string") session.verifiedEmail = token.verifiedEmail;
      return session;
    },
  },
};
const nextAuth = NextAuth(authConfig);
export const { signIn, signOut } = nextAuth;
export const googleAuth = nextAuth.auth;
export async function auth() {
  const session = await googleAuth();
  if (session?.user?.id && process.env.MONGODB_URI) session.user.id = await workspaceIdFor(session.user.id);
  return session;
}
