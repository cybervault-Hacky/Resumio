import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { after } from "next/server";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { isEmailConfigured, passwordResetEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { allowedHosts } from "@/lib/hosts";
import { enforceRateLimit } from "@/lib/rate-limit";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

function cleanName(name: string): string {
  const trimmed = name.replace(/\s+/g, " ").trim();
  if (!trimmed || trimmed.length > 100) {
    throw new APIError("BAD_REQUEST", { message: "Enter a name of up to 100 characters." });
  }
  return trimmed;
}

export const auth = betterAuth({
  appName: "Resumio",
  baseURL: { allowedHosts, fallback: env.appUrl, protocol: "auto" },
  secret: env.authSecret,
  telemetry: { enabled: false },
  logger: { level: "error" },

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
      rateLimit: schema.authRateLimits,
    },
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * MINUTE,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: isEmailConfigured
      ? async ({ user, url }) => {
          try {
            await sendEmail({ to: user.email, ...passwordResetEmail(user.name, url) });
          } catch (error) {
            console.error("[auth] password reset email failed:", (error as Error).message);
          }
        }
      : undefined,
  },

  session: { expiresIn: 14 * DAY, updateAge: DAY },
  verification: { storeIdentifier: "hashed" },

  rateLimit: {
    enabled: env.isProduction,
    storage: "database",
    window: MINUTE,
    max: 120,
    customRules: {
      "/sign-in/email": { window: 5 * MINUTE, max: 15 },
      "/sign-up/email": { window: 60 * MINUTE, max: 20 },
      "/request-password-reset": { window: 15 * MINUTE, max: 5 },
      "/reset-password": { window: 15 * MINUTE, max: 10 },
      "/change-password": { window: 15 * MINUTE, max: 10 },
      "/get-session": false,
    },
  },

  // Endpoints the site does not use.
  disabledPaths: [
    "/sign-in/social",
    "/link-social",
    "/unlink-account",
    "/change-email",
    "/delete-user",
    "/update-session",
  ],

  databaseHooks: {
    user: {
      create: { before: async (user) => ({ data: { ...user, name: cleanName(user.name), image: null } }) },
      update: {
        before: async (user) => ({
          data: { ...user, ...(user.name === undefined ? {} : { name: cleanName(user.name) }), image: null },
        }),
      },
    },
  },

  hooks: {
    // The built-in limiter counts per address. This one stops guessing spread over many.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email" || !env.isProduction) return;
      const email = String(ctx.body?.email ?? "")
        .toLowerCase()
        .slice(0, 254);
      try {
        await enforceRateLimit(`login:${email}`, { limit: 20, windowSeconds: 15 * MINUTE });
      } catch (error) {
        if (error instanceof ApiError) {
          throw new APIError("TOO_MANY_REQUESTS", { message: error.message });
        }
        throw error;
      }
    }),
  },

  advanced: {
    database: { generateId: "uuid" },
    cookiePrefix: "resumio",
    useSecureCookies: env.isProduction && env.appUrl.startsWith("https://"),
    ipAddress: { ipAddressHeaders: [env.clientIpHeader] },
    trustedProxyHeaders: true,
    // Sends emails after the response, so timing does not reveal whether an account exists.
    backgroundTasks: { handler: (task) => after(() => task) },
    ...(env.isEmbeddedDevPreview
      ? { defaultCookieAttributes: { sameSite: "none", secure: true, partitioned: true } }
      : {}),
  },
});

export type SessionUser = typeof auth.$Infer.Session.user;
