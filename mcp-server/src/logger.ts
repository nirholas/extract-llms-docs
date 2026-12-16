import type { LogLevel } from './config.js'

export interface Logger {
  error(event: string, fields?: Record<string, unknown>): void
  info(event: string, fields?: Record<string, unknown>): void
  debug(event: string, fields?: Record<string, unknown>): void
}

const RANK: Record<LogLevel, number> = { silent: 0, error: 1, info: 2, debug: 3 }

/** JSON lines on stderr. Stdout belongs to the stdio transport and must stay clean. */
export function createLogger(level: LogLevel): Logger {
  const write = (at: 'error' | 'info' | 'debug') => (event: string, fields: Record<string, unknown> = {}) => {
    if (RANK[at] > RANK[level]) return
    process.stderr.write(`${JSON.stringify({ time: new Date().toISOString(), level: at, event, ...fields })}\n`)
  }
  return { error: write('error'), info: write('info'), debug: write('debug') }
}
