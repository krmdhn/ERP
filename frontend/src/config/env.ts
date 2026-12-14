/**
 * Typed environment variable parsing.
 *
 * Rules (PRD section 10 / 2.2):
 * - No secrets ever live in frontend env files.
 * - VITE_API_BASE_URL is the only expected backend endpoint configuration.
 * - VITE_USE_MOCK must be explicitly opted in; it is never on by default,
 *   and is forced off in production builds.
 */

interface AppEnv {
  /** Base URL of the Laravel REST API, or empty string when not configured. */
  readonly apiBaseUrl: string
  /**
   * Explicit mock-mode opt-in flag. Defaults to false; always false in
   * production builds (no silent mock fallback, PRD section 9.2).
   */
  readonly useMock: boolean
}

function readEnv(): AppEnv {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim()

  const rawMock = (import.meta.env.VITE_USE_MOCK ?? '').trim().toLowerCase()
  const mockOptIn = rawMock === '1' || rawMock === 'true' || rawMock === 'yes'
  const useMock = mockOptIn && !import.meta.env.PROD

  return { apiBaseUrl, useMock } as const satisfies AppEnv
}

export const env: AppEnv = readEnv()
