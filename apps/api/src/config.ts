import { z } from "zod";

/**
 * Environment contract for the API. Everything has a safe development default so
 * tests and local runs work out of the box; production is validated to fail fast
 * on missing secrets (see {@link loadConfig}).
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z
    .string()
    .default("postgresql://lexibox:lexibox@localhost:5434/lexibox?schema=public"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  AUTH_SECRET: z.string().min(16).default("dev-only-insecure-secret-change-me"),
  MERRIAM_WEBSTER_API_KEY: z.string().optional(),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid environment configuration:\n${parsed.error.toString()}`);
  }
  const config = parsed.data;

  if (config.NODE_ENV === "production") {
    if (!env.AUTH_SECRET) throw new Error("AUTH_SECRET must be set in production");
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL must be set in production");
    if (!config.MERRIAM_WEBSTER_API_KEY) {
      throw new Error("MERRIAM_WEBSTER_API_KEY must be set in production");
    }
  }

  return config;
}
