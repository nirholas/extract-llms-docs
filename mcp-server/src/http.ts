import { createHash, timingSafeEqual } from 'node:crypto'
import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { ConfigError, type Config, type HttpConfig } from './config.js'
import type { DocsService } from './docs.js'
import type { Logger } from './logger.js'
import { createServer } from './server.js'
import { VERSION } from './version.js'

const MAX_REQUEST_BYTES = 1024 * 1024
const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost'])

function send(response: ServerResponse, status: number, message: string, headers: Record<string, string> = {}): void {
  response.writeHead(status, { 'content-type': 'application/json', ...headers })
  response.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message }, id: null }))
}

function tokenMatches(header: string | undefined, token: string): boolean {
  const given = /^Bearer +(.+)$/i.exec(header ?? '')?.[1]
  if (!given) return false
  // Hash both sides so the comparison takes the same time whatever the lengths are.
  const digest = (text: string) => createHash('sha256').update(text).digest()
  return timingSafeEqual(digest(given), digest(token))
}

function hostnameOf(header: string | undefined): string | undefined {
  try {
    return new URL(`http://${header}`).hostname.replace(/^\[|\]$/g, '')
  } catch {
    return undefined
  }
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_REQUEST_BYTES) throw new RangeError('Request body is too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/**
 * Streamable HTTP on /mcp and a health check on /healthz. Stateless: every request gets its own
 * protocol session, all of them share one documentation cache, and replicas need no affinity.
 */
export async function startHttp(config: Config, options: HttpConfig, docs: DocsService, log: Logger): Promise<Server> {
  const exposed = !LOOPBACK.has(options.host)
  if (exposed && !options.token) {
    throw new ConfigError(`Set LLMS_DOCS_HTTP_TOKEN before listening on ${options.host}. Only loopback may run without a token.`)
  }
  const hosts = new Set([...LOOPBACK, options.host, ...options.publicHosts])
  // A wildcard bind is reached under names this process cannot know; there the token is the check.
  const anyHost = options.publicHosts.length === 0 && (options.host === '0.0.0.0' || options.host === '::')

  const httpServer = createHttpServer(async (request, response) => {
    const path = (request.url ?? '/').split('?')[0]
    try {
      if (path === '/healthz') {
        response.writeHead(200, { 'content-type': 'application/json' })
        return void response.end(JSON.stringify({ status: 'ok', version: VERSION }))
      }
      if (path !== '/mcp') return send(response, 404, 'Not found. The MCP endpoint is /mcp')

      // Host and Origin checks stop a web page in the user's browser from reaching a local server.
      if (!anyHost && !hosts.has(hostnameOf(request.headers.host) ?? '')) return send(response, 403, 'Host not allowed')
      const origin = request.headers.origin
      if (origin && !options.allowedOrigins.includes(origin.toLowerCase())) return send(response, 403, 'Origin not allowed')
      if (origin) {
        response.setHeader('access-control-allow-origin', origin)
        response.setHeader('vary', 'Origin')
        response.setHeader('access-control-expose-headers', 'mcp-protocol-version')
      }
      if (request.method === 'OPTIONS' && origin) {
        response.writeHead(204, {
          'access-control-allow-methods': 'POST',
          'access-control-allow-headers': 'authorization, content-type, accept, mcp-protocol-version, mcp-session-id',
          'access-control-max-age': '600',
        })
        return void response.end()
      }
      if (options.token && !tokenMatches(request.headers.authorization, options.token)) {
        return send(response, 401, 'A valid bearer token is required', { 'www-authenticate': 'Bearer' })
      }
      if (request.method !== 'POST') return send(response, 405, 'This server is stateless: use POST', { allow: 'POST' })

      let body: unknown
      try {
        body = await readJson(request)
      } catch (error) {
        if (error instanceof RangeError) return send(response, 413, error.message, { connection: 'close' })
        return send(response, 400, 'Request body is not valid JSON')
      }

      const server = createServer(config, docs, log)
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
      response.on('close', () => void server.close())
      await server.connect(transport)
      await transport.handleRequest(request, response, body)
    } catch (error) {
      log.error('http_request', { path, error: (error as Error).message })
      if (!response.headersSent) send(response, 500, 'Internal server error')
      else response.end()
    }
  })
  httpServer.requestTimeout = 30_000

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject)
    httpServer.listen(options.port, options.host, () => {
      httpServer.off('error', reject)
      resolve()
    })
  })
  log.info('listening', { transport: 'http', address: httpServer.address(), authentication: Boolean(options.token) })
  return httpServer
}
