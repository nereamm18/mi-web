import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getSessionCookie } from 'better-auth/cookies';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { headers } from 'next/headers';

import { text } from '@/app/(accounts)/text';
import { db } from '@/db';
import * as schema from '@/db/schema.auth';
import { answersChallenge } from '@/lib/captcha';
import { claimFirstUser, resolveFirstUser } from '@/lib/first-user';
import { countFailures, refuse } from '@/lib/login-guard';
import { isPreviewSurface, requestOrigin } from '@/lib/request-origin';
import { site } from '@/lib/site';

const list = (value: string | undefined) => value?.split(',').filter(Boolean) ?? [];

export function googleClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export const FRAME_HEADER = 'x-totalum-frame';
const FRAME_COOKIE = /(?:^|;\s*)__Host-tlm_frame=1(?:;|$)/;

function createAuth(origin: string, framed: boolean) {
  const https = origin.startsWith('https://');
  const preview = isPreviewSurface();
  const crossSite = https && (preview || framed);
  const google = googleClient();
  return betterAuth({
    baseURL: origin,
    basePath: '/api/auth',
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'sqlite', schema, usePlural: true }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      requireEmailVerification: site.verifyEmail,
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignUp: site.verifyEmail,
      sendOnSignIn: site.verifyEmail,
    },
    user: { deleteUser: { enabled: true } },
    databaseHooks: {
      account: { create: { after: claimFirstUser } },
      user: { delete: { after: claimFirstUser } },
    },
    socialProviders: { ...(google && { google: { ...google, prompt: 'select_account' as const } }) },
    trustedOrigins: [
      origin,
      ...list(process.env.TOTALUM_PUBLIC_HOSTS).map((host) => `https://${host}`),
      ...list(process.env.TOTALUM_ALLOWED_ORIGINS),
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      enabled: !preview,
      storage: 'database',
      window: 10,
      max: 20,
      customRules: {
        '/sign-in/email': { window: 10, max: 5 },
        '/sign-up/email': async (request) =>
          (await answersChallenge(request, new URL(origin).host)) ? false : { window: 60, max: 10 },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['x-forwarded-for', 'cf-connecting-ip'] },
      cookiePrefix: `${https ? '__Host-' : ''}hw_${process.env.TOTALUM_PROJECT_ID ?? 'app'}`,
      useSecureCookies: false,
      defaultCookieAttributes: crossSite
        ? { sameSite: 'none', secure: true, partitioned: true, httpOnly: true, path: '/' }
        : { sameSite: 'lax', secure: https, httpOnly: true, path: '/' },
    },
    hooks: preview ? {} : { before: refuse, after: countFailures },
    plugins: [
      emailOTP({
        otpLength: 8,
        expiresIn: 600,
        allowedAttempts: 5,
        storeOTP: 'hashed',
        overrideDefaultEmailVerification: true,
        sendVerificationOTP: async ({ email, otp, type }) => {
          const apiKey = process.env.RESEND_API_KEY;
          const from = process.env.EMAIL_FROM ?? `${site.name} <onboarding@resend.dev>`;

          if (!apiKey) {
            console.log(`[auth] Falta RESEND_API_KEY. Código ${type} para ${email}: ${otp}`);
            return;
          }

          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from,
              to: [email],
              subject: type === 'forget-password' ? text.email.resetSubject : text.email.verifySubject,
              html: text.email.body(otp),
            }),
          }).catch((err: unknown) => {
            console.error('account code e-mail failed', err);
          });
        },
      }),
      nextCookies(),
    ],
  });
}

const cache = new Map<string, ReturnType<typeof createAuth>>();

export function getAuth(req: Request) {
  const origin = requestOrigin(req);
  const framed =
    req.headers.get(FRAME_HEADER) === 'cross-site' || FRAME_COOKIE.test(req.headers.get('cookie') ?? '');
  const key = framed ? `${origin} framed` : origin;
  let auth = cache.get(key);
  if (!auth) cache.set(key, (auth = createAuth(origin, framed)));
  return auth;
}

export async function currentSession({ admin = true }: { admin?: boolean } = {}) {
  const h = await headers();
  const url =
    h.get('x-opennext-initial-url') ??
    `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host') ?? 'localhost'}/`;
  const req = new Request(url, { headers: h });
  const auth = getAuth(req);
  const session = auth.api.getSession({ headers: h });
  return admin && getSessionCookie(h, { cookiePrefix: auth.options.advanced.cookiePrefix })
    ? resolveFirstUser(session)
    : session;
}
