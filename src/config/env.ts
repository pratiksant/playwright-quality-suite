import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

/**
 * Single source of truth for environment configuration.
 *
 * Why validate env vars with Zod? A missing or malformed variable should fail the run
 * immediately with a clear message, not surface later as a confusing 404 or timeout.
 */
loadDotenv({ quiet: true });

const TARGET_ENVIRONMENTS = ['local', 'staging', 'production'] as const;
type TargetEnvironment = (typeof TARGET_ENVIRONMENTS)[number];

/** Default URL per target. `staging` has no public default and must be given via BASE_URL. */
const DEFAULT_BASE_URLS: Record<TargetEnvironment, string | undefined> = {
  local: 'http://localhost', // restful-booker-platform running via Docker
  staging: undefined,
  production: 'https://automationintesting.online', // public demo instance
};

const EnvSchema = z.object({
  TEST_ENV: z.enum(TARGET_ENVIRONMENTS).default('production'),
  BASE_URL: z.url().optional(),
  ADMIN_USERNAME: z.string().min(1, 'ADMIN_USERNAME is required (see .env.example)'),
  ADMIN_PASSWORD: z.string().min(1, 'ADMIN_PASSWORD is required (see .env.example)'),
});

function buildConfig() {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}`);
  }

  const vars = parsed.data;
  const baseURL = vars.BASE_URL ?? DEFAULT_BASE_URLS[vars.TEST_ENV];
  if (!baseURL) {
    throw new Error(`TEST_ENV="${vars.TEST_ENV}" has no default URL. Set BASE_URL.`);
  }

  const normalisedBaseURL = baseURL.replace(/\/+$/, '');

  return {
    name: vars.TEST_ENV,
    baseURL: normalisedBaseURL,
    apiURL: `${normalisedBaseURL}/api`,
    admin: {
      username: vars.ADMIN_USERNAME,
      password: vars.ADMIN_PASSWORD,
    },
    isCI: Boolean(process.env.CI),
  } as const;
}

export const env = buildConfig();
export type Env = typeof env;
