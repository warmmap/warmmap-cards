import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
const googleId = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
export const isConfigured = Boolean(process.env.AUTH_SECRET && googleId && googleSecret);
export function configurationStatus() { return { secret: Boolean(process.env.AUTH_SECRET), googleId: Boolean(googleId), googleSecret: Boolean(googleSecret), database: Boolean(process.env.MONGODB_URI) }; }
export const authConfig: NextAuthConfig = {
  providers: [Google({ clientId: googleId, clientSecret: googleSecret })], session: { strategy: "jwt" },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: { jwt({ token, account }) { if (account) token.sub = account.providerAccountId; return token; }, session({ session, token }) { if (session.user && token.sub) session.user.id = token.sub; return session; } },
};
export const { auth, signIn, signOut } = NextAuth(authConfig);
