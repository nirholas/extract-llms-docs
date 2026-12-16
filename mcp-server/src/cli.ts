#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { ConfigError, loadConfig, loadHttpConfig } from './config.js'
import { DocsService } from './docs.js'
import { createLogger } from './logger.js'
import { createServer } from './server.js'
import { VERSION } from './version.js'

const HELP = `extract-llms-docs ${VERSION}
MCP server that finds, reads and searches llms.txt documentation.

Usage:
  extract-llms-docs                 serve over stdio (what MCP clients start)
  extract-llms-docs --http          serve Streamable HTTP on http://127.0.0.1:3333/mcp

Options:
  --http             use HTTP instead of stdio
  --host <address>   HTTP bind address (LLMS_DOCS_HTTP_HOST)
  --port <number>    HTTP port (LLMS_DOCS_HTTP_PORT)
  -h, --help         show this help
  -v, --version      show the version

Environment:
  LLMS_DOCS_TIMEOUT_MS            time limit per request (15000)
  LLMS_DOCS_MAX_BYTES             largest file to download (26214400)
  LLMS_DOCS_MAX_TOKENS            default size of one result (10000)
  LLMS_DOCS_CACHE_TTL_SECONDS     how long extractions are kept, 0 to disable (900)
  LLMS_DOCS_CACHE_MAX_ENTRIES     how many extractions are kept (50)
  LLMS_DOCS_ALLOWED_HOSTS         comma-separated hosts that may be requested (any public host)
  LLMS_DOCS_ALLOW_PRIVATE_HOSTS   allow private network addresses (false)
  LLMS_DOCS_LOG_LEVEL             silent, error, info or debug (info)
  LLMS_DOCS_HTTP_TOKEN            bearer token for HTTP, required off loopback
  LLMS_DOCS_HTTP_PUBLIC_HOSTS     comma-separated Host names to accept over HTTP
  LLMS_DOCS_HTTP_ALLOWED_ORIGINS  comma-separated browser origins to accept over HTTP
`

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      http: { type: 'boolean' },
      host: { type: 'string' },
      port: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  })
  if (values.help) return void process.stdout.write(HELP)
  if (values.version) return void process.stdout.write(`${VERSION}\n`)

  const config = loadConfig()
  const log = createLogger(config.logLevel)
  const docs = new DocsService(config, log)
  let close: () => Promise<void>

  if (values.http) {
    // Loaded on demand: stdio clients start the process often and do not need it.
    const { startHttp } = await import('./http.js')
    const http = loadHttpConfig({
      ...process.env,
      ...(values.host ? { LLMS_DOCS_HTTP_HOST: values.host } : {}),
      ...(values.port ? { LLMS_DOCS_HTTP_PORT: values.port } : {}),
    })
    const server = await startHttp(config, http, docs, log)
    close = () =>
      new Promise((resolve) => {
        server.close(() => resolve())
        server.closeIdleConnections()
      })
  } else {
    const server = createServer(config, docs, log)
    await server.connect(new StdioServerTransport())
    log.info('listening', { transport: 'stdio', version: VERSION })
    close = () => server.close()
    // When the client closes stdin, calls in flight finish and the process then ends by itself.
  }

  let stopping = false
  async function shutdown(reason: string): Promise<void> {
    if (stopping) return
    stopping = true
    log.info('stopping', { reason })
    setTimeout(() => process.exit(0), 5000).unref()
    await close()
    process.exit(0)
  }
  process.on('SIGINT', () => void shutdown('SIGINT'))
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

main().catch((error: unknown) => {
  const usage = error instanceof ConfigError || String((error as { code?: string }).code).startsWith('ERR_PARSE_ARGS')
  process.stderr.write(`${usage ? (error as Error).message : ((error as Error).stack ?? String(error))}\n`)
  process.exit(usage ? 2 : 1)
})
