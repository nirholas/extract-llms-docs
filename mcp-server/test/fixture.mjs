import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'

export const FULL = `Intro text before any heading.

# Acme Docs

> Everything about Acme.

## Getting Started

Install it:

\`\`\`bash
# install the CLI
npm install acme
## not a heading either
\`\`\`

### Requirements

Node 22.

## Webhooks

Verify the signature of every webhook with your signing secret.

### Retries

Failed deliveries are retried for three days.

## 快速开始

中文内容。

## Webhooks

A second section with the same title.
`

export const INDEX = `# Acme

## Docs

- [Quickstart](/docs/quickstart): Start here
- [API](https://api.example.com/reference.md): Reference
- [Bad](javascript:alert(1)): Not a page
`

/** Local documentation site. Returns its host:port, a request log and a close function. */
export async function startSite() {
  const requests = []
  const text = (res, body, headers = {}) => {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', ...headers })
    res.end(body)
  }
  const routes = {
    '/llms-full.txt': (res) => text(res, gzipSync(FULL), { 'content-encoding': 'gzip' }),
    '/llms.txt': (res) => text(res, INDEX, { 'content-length': Buffer.byteLength(INDEX) }),
    '/soft404/llms-full.txt': (res) => {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end('<!DOCTYPE html><html><body># Not found</body></html>')
    },
    '/soft404/llms.txt': (res) => text(res, '# Nested\n\nNested index.'),
    '/docs/quickstart': (res) => {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end('<html><body>Quickstart</body></html>')
    },
    '/docs/quickstart.md': (res) => text(res, '# Quickstart\n\nRun it.'),
    '/bomb.txt': (res) => text(res, gzipSync(Buffer.alloc(5_000_000, 97)), { 'content-encoding': 'gzip' }),
    '/loop.txt': (res) => res.writeHead(302, { location: '/loop.txt' }).end(),
    '/to-file.txt': (res) => res.writeHead(302, { location: 'file:///etc/passwd' }).end(),
    '/hang.txt': () => {},
    '/cut.txt': (res) => {
      res.writeHead(200, { 'content-type': 'text/plain', 'content-length': 1000 })
      res.write('partial')
      setTimeout(() => res.destroy(), 20)
    },
  }
  const server = createServer((req, res) => {
    requests.push(req.url)
    const route = routes[req.url]
    if (route) route(res)
    else res.writeHead(404).end('missing')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const host = `127.0.0.1:${server.address().port}`
  return {
    host,
    url: `http://${host}`,
    requests,
    close: () => {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}
