import "dotenv/config";
import { z } from "zod";

/**
 * Environment variables are validated once at boot. A missing DATABASE_URL
 * should crash immediately with a readable message — not surface as a cryptic
 * error on the first request.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.url("DATABASE_URL must be a valid postgres:// URL"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  // Short-lived access token; the refresh token silently renews it.
  JWT_EXPIRES_IN: z.string().default("10m"),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).default(7),
  CLIENT_ORIGIN: z.string().default("http://localhost:3000"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`   ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const env = parsed.data;

const config = {
  app: {
    env: env.NODE_ENV,
    port: env.PORT,
    // Comma-separated in the env var so local dev + the deployed client can
    // both be allowed without another deploy just for CORS.
    clientOrigins: env.CLIENT_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    apiPrefix: "/api/v1",
  },
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: "ph-submissions",
  },
  cookie: {
    accessName: "ph_token",
    refreshName: "ph_refresh",
    accessMaxAgeMs: 10 * 60 * 1000, // 10 min — matches the access JWT expiry
    refreshMaxAgeMs: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    secure: env.COOKIE_SECURE,
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    globalMax: 300,
    submissionMax: 5,
  },
} as const;

export default config;
