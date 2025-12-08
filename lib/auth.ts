import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import LinkedInProvider from "next-auth/providers/linkedin";
import {
  getOrCreateUserByEmail,
  updateUserLastLogin,
} from "@/lib/db/users";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    LinkedInProvider({
      clientId: process.env.LINKEDIN_CLIENT_ID!,
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.email) {
        session.user.email = token.email as string;
        const dbUser = await getOrCreateUserByEmail(session.user.email);
        (session as any).dbUser = {
          id: dbUser.id,
          plan: dbUser.plan,
          unlimited_active: dbUser.unlimited_active,
          pro_lifetime: dbUser.pro_lifetime,
        };
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user.email) return;
      const dbUser = await getOrCreateUserByEmail(user.email);
      await updateUserLastLogin(dbUser.id);
    },
  },
};

export const auth = () => getServerSession(authOptions);
