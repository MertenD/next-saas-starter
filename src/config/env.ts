import { z } from "zod"
import { logLevelSchema } from "@/config/model/log-level"
import { PLAN_IDS } from "@/config/plans"
import { logger } from "@/lib/logging/logger"

/**
 * Runtime-validated environment variables. Import `env` from this module
 * instead of reading `process.env` directly anywhere else in the codebase -
 * that gets you parsing (e.g. `AI_MODEL` defaults, `POLAR_SERVER` enum
 * validation) and a single fail-fast startup error listing every missing/
 * invalid variable, instead of scattered runtime `undefined` bugs. See
 * `docs/environment-variables.md` for what each variable does and which
 * ones are optional.
 */
const envSchema = z
  .object({
    // Database
    DATABASE_URL: z.string().min(1),

    // Better Auth
    BETTER_AUTH_SECRET: z.string().min(1),
    BETTER_AUTH_URL: z.string().min(1),

    // OAuth (optional - remove unused providers from src/lib/auth.ts)
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GITHUB_CLIENT_ID: z.string().optional(),
    GITHUB_CLIENT_SECRET: z.string().optional(),

    // Inngest
    INNGEST_APP_ID: z.string().min(1),
    // Required in production (checked below): the self-hosted Inngest server and
    // this app share them to sign events and function calls. Generate each with
    // `openssl rand -hex 32`. Unused in development (Inngest dev mode).
    INNGEST_EVENT_KEY: z.string().optional(),
    INNGEST_SIGNING_KEY: z.string().optional(),

    // Logging (optional, allowed values and defaults: src/config/model/log-level.ts)
    LOG_LEVEL: logLevelSchema,

    // Comma-separated emails that become owner once their address is verified
    OWNER_EMAILS: z.string().optional(),

    // AI (optional)
    OPENROUTER_API_KEY: z.string().optional(),
    AI_MODEL: z.string().default("google/gemini-2.5-flash"),

    // Redis
    REDIS_URL: z.string().default("redis://localhost:6379"),

    // Polar (optional - leave all four unset to disable payments and mock premium access locally)
    POLAR_ACCESS_TOKEN: z.string().optional(),
    POLAR_SUCCESS_URL: z.string().optional(),
    POLAR_PRODUCT_ID: z.string().optional(),
    POLAR_SERVER: z.enum(["sandbox", "production"]).optional(),

    // Plan every user has while Polar is not configured (ignored otherwise).
    // "free" lets you try the premium gating without a Polar account
    BILLING_MOCK_PLAN: z
      .preprocess((value) => value || undefined, z.enum(PLAN_IDS).optional())
      .transform((value) => value ?? "pro"),

    // Resend (optional - leave unset to log emails to the console instead of sending them)
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),

    // Support (optional): shown to users where something went wrong. Without it
    // they are pointed to the imprint
    SUPPORT_EMAIL: z.preprocess(
      (value) => value || undefined,
      z.email().optional(),
    ),
  })
  .superRefine((value, ctx) => {
    // The Docker build runs with placeholder values and no real secrets
    if (process.env.NODE_ENV !== "production") return
    if (process.env.SKIP_ENV_VALIDATION === "1") return

    for (const key of ["INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"] as const) {
      if (!/^([0-9a-fA-F]{2})+$/.test(value[key] ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message:
            "required in production as an even-length hex string (openssl rand -hex 32)",
        })
      }
    }
  })

// Set SKIP_ENV_VALIDATION=1 to bypass validation (e.g. during docker build)
const parsed =
  process.env.SKIP_ENV_VALIDATION === "1"
    ? envSchema.parse({
        DATABASE_URL: "postgresql://skip:skip@skip:5432/skip",
        BETTER_AUTH_SECRET: "skip",
        BETTER_AUTH_URL: "http://skip",
        INNGEST_APP_ID: "skip",
      })
    : (() => {
        const result = envSchema.safeParse(process.env)
        if (!result.success) {
          // Variable names and validation messages only, never their values
          logger.fatal(
            { invalid: result.error.flatten().fieldErrors },
            "Invalid environment variables",
          )
          throw new Error(
            "Invalid environment variables - check the log output above.",
          )
        }
        return result.data
      })()

export const env = parsed
