import { z } from "zod";

/**
 * Server-only env. Importing this from a client component will throw at build time —
 * Next.js inlines `process.env.NEXT_PUBLIC_*` only.
 */
const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 chars"),
  OPENAI_API_KEY: z.string().min(1).optional(),
  API_BASE_URL: z.string().url().optional(),
});

const clientSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().default("Tetraguard"),
  NEXT_PUBLIC_API_URL: z.string().url().optional(),
  NEXT_PUBLIC_USE_MOCK_API: z.enum(["true", "false"]).default("true"),
});

const isServer = typeof window === "undefined";

const parsedClient = clientSchema.parse({
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_USE_MOCK_API: process.env.NEXT_PUBLIC_USE_MOCK_API,
});

const parsedServer = isServer
  ? serverSchema.parse({
      NODE_ENV: process.env.NODE_ENV,
      JWT_SECRET: process.env.JWT_SECRET ?? "dev_secret_replace_me_with_at_least_32_characters_long_value",
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      API_BASE_URL: process.env.API_BASE_URL,
    })
  : ({} as z.infer<typeof serverSchema>);

export const env = {
  ...parsedClient,
  ...parsedServer,
  IS_MOCK: parsedClient.NEXT_PUBLIC_USE_MOCK_API === "true",
};
