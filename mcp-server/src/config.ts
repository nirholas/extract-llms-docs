export type LogLevel = 'silent' | 'error' | 'info' | 'debug'

export interface Config {
  /** Time allowed for one outbound request, redirects included. */
  timeoutMs: number
  /** Largest decompressed response body accepted. */
  maxBytes: number
  cacheTtlMs: number
  cacheMaxEntries: number
  /** Cache ceiling, in characters of source text. */
  cacheMaxChars: number
  /** Default size of one tool response, in estimated tokens. */
  maxTokens: number
  /** Skip the private-address check. For intranet docs and tests only. */
  allowPrivateHosts: boolean
  /** When non-empty, only these hosts and their subdomains may be requested. */
  allowedHosts: string[]
  logLevel: LogLevel
}

export interface HttpConfig {
  host: string
  port: number
  token?: string
  allowedOrigins: string[]
  /** Accepted Host header names, in addition to loopback names and the bind address. */
  publicHosts: string[]
}

export class ConfigError extends Error {}

type Env = Record<string, string | undefined>

const PREFIX = 'LLMS_DOCS_'

function integer(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[PREFIX + name]?.trim()
  if (!raw) return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new ConfigError(`${PREFIX}${name} must be a whole number from ${min} to ${max}, got "${raw}"`)
  }
  return value
}

function flag(env: Env, name: string): boolean {
  const raw = env[PREFIX + name]?.trim().toLowerCase()
  if (!raw || raw === '0' || raw === 'false') return false
  if (raw === '1' || raw === 'true') return true
  throw new ConfigError(`${PREFIX}${name} must be true or false, got "${raw}"`)
}

function list(env: Env, name: string): string[] {
  return (env[PREFIX + name] ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
}

function logLevel(env: Env): LogLevel {
  const raw = env[`${PREFIX}LOG_LEVEL`]?.trim().toLowerCase()
  if (!raw) return 'info'
  if (raw === 'silent' || raw === 'error' || raw === 'info' || raw === 'debug') return raw
  throw new ConfigError(`${PREFIX}LOG_LEVEL must be silent, error, info or debug, got "${raw}"`)
}

export function loadConfig(env: Env = process.env): Config {
  return {
    timeoutMs: integer(env, 'TIMEOUT_MS', 15_000, 100, 300_000),
    maxBytes: integer(env, 'MAX_BYTES', 25 * 1024 * 1024, 1024, 500 * 1024 * 1024),
    cacheTtlMs: integer(env, 'CACHE_TTL_SECONDS', 900, 0, 86_400) * 1000,
    cacheMaxEntries: integer(env, 'CACHE_MAX_ENTRIES', 50, 1, 10_000),
    cacheMaxChars: 100_000_000,
    maxTokens: integer(env, 'MAX_TOKENS', 10_000, 100, 1_000_000),
    allowPrivateHosts: flag(env, 'ALLOW_PRIVATE_HOSTS'),
    allowedHosts: list(env, 'ALLOWED_HOSTS'),
    logLevel: logLevel(env),
  }
}

export function loadHttpConfig(env: Env = process.env): HttpConfig {
  return {
    host: env[`${PREFIX}HTTP_HOST`]?.trim() || '127.0.0.1',
    port: integer(env, 'HTTP_PORT', 3333, 0, 65_535),
    token: env[`${PREFIX}HTTP_TOKEN`]?.trim() || undefined,
    allowedOrigins: list(env, 'HTTP_ALLOWED_ORIGINS'),
    publicHosts: list(env, 'HTTP_PUBLIC_HOSTS'),
  }
}
