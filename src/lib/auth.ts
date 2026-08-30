import { betterAuth } from "better-auth";
import { passkey } from "@better-auth/passkey";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { Pool } from "pg";
import { siteName } from "@/lib/site-brand";

const databaseUrl = process.env.DATABASE_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const authUrl = process.env.BETTER_AUTH_URL;
if (!databaseUrl || !authSecret || !authUrl) throw new Error("BETTER_AUTH_URL, BETTER_AUTH_SECRET and DATABASE_URL are required");
const trustedOrigins = [authUrl, ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [])];
const passkeyOrigins = process.env.PASSKEY_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? trustedOrigins;
const passkeyRpId = process.env.PASSKEY_RP_ID || new URL(authUrl).hostname;

const globalForAuth = globalThis as unknown as { webofmeAuthPool?: Pool };
const pool = globalForAuth.webofmeAuthPool ?? new Pool({ connectionString: databaseUrl, max: 10 });
if (process.env.NODE_ENV !== "production") globalForAuth.webofmeAuthPool = pool;

export const auth = betterAuth({
  database: pool,
  baseURL: authUrl,
  secret: authSecret,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    disableSignUp: process.env.ALLOW_INITIAL_SIGNUP !== "true",
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: { "/sign-in/email": { window: 60, max: 5 } },
  },
  plugins: [passkey({ rpID: passkeyRpId, rpName: siteName, origin: passkeyOrigins }), twoFactor({ issuer: siteName, totpOptions: { digits: 6, period: 30 }, backupCodeOptions: { amount: 10, length: 10 }, accountLockout: { enabled: true, maxFailedAttempts: 8, durationSeconds: 900 } }), nextCookies()],
});
