import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import type { EmailConfig, Provider } from 'next-auth/providers';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { isDatabaseConfigured, prisma } from '@/lib/db/prisma';
import { getGameRepository } from '@/lib/server/gameRepository';

export function isDevAuthEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.CODEKUB_DEV_AUTH === 'true';
}

export function isGoogleAuthEnabled(): boolean {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export function isMagicLinkEnabled(): boolean {
  return isDatabaseConfigured();
}

function buildMagicLinkProvider(): EmailConfig {
  return {
    id: 'email',
    name: 'Email Magic Link',
    type: 'email',
    from: process.env.EMAIL_FROM ?? 'CodeKub <noreply@codekub.app>',
    maxAge: 15 * 60, // 15 minutes
    async sendVerificationRequest({ identifier, url }) {
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM ?? 'CodeKub <noreply@codekub.app>',
            to: identifier,
            subject: 'ลิงก์เข้าสู่ระบบ CodeKub ของคุณ',
            html: `<p>สวัสดีครับ! กดปุ่มด้านล่างเพื่อเข้าสู่ระบบ CodeKub (ใช้ได้ภายใน 15 นาที):</p><p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#6C5CE7;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold;">เข้าสู่ระบบ CodeKub</a></p>`,
          }),
        });
        if (!res.ok) {
          throw new Error(`Resend API error: ${res.status}`);
        }
        return;
      }

      // Local dev fallback: log clickable Magic Link in server terminal (never exposes secrets)
      console.info(`[CodeKub Magic Link] สำหรับ ${identifier} → ${url}`);
    },
  };
}

function buildProviders(): Provider[] {
  const providers: Provider[] = [];

  if (isGoogleAuthEnabled()) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET,
      }),
    );
  }

  if (isMagicLinkEnabled()) {
    providers.push(buildMagicLinkProvider());
  }

  if (isDevAuthEnabled()) {
    providers.push(
      Credentials({
        id: 'dev-login',
        name: 'Dev Quick Login',
        credentials: {
          email: { label: 'Email', type: 'email' },
          displayName: { label: 'Display Name', type: 'text' },
        },
        async authorize(credentials) {
          if (!isDevAuthEnabled()) return null;
          const rawEmail = typeof credentials?.email === 'string' ? credentials.email : '';
          const email = rawEmail.trim().toLowerCase() || 'learner@codekub.dev';
          if (!email.includes('@')) return null;

          const displayName =
            typeof credentials?.displayName === 'string' ? credentials.displayName.trim() : '';

          const repo = getGameRepository();
          const user = await repo.ensureUserByEmail(email, displayName || undefined);
          return {
            id: user.id,
            email: user.email,
            name: user.displayName,
          };
        },
      }),
    );
  }

  return providers;
}

const resolvedSecret =
  process.env.AUTH_SECRET ??
  process.env.NEXTAUTH_SECRET ??
  (process.env.NODE_ENV !== 'production' || process.env.CODEKUB_DEV_AUTH === 'true'
    ? 'codekub-local-dev-only-secret-change-in-production'
    : undefined);

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: resolvedSecret,
  trustHost: true,
  adapter: isDatabaseConfigured() ? PrismaAdapter(prisma) : undefined,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  providers: buildProviders(),
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});

export async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
