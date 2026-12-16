import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { VERSION } from '../dist/version.js'
import { FULL, startSite } from './fixture.mjs'

const CLI = fileURLToPath(new URL('../dist/cli.js', import.meta.url))
const ENV = { PATH: process.env.PATH, LLMS_DOCS_ALLOW_PRIVATE_HOSTS: 'true', LLMS_DOCS_LOG_LEVEL: 'info' }
const TOOLS = [
  'discover_documentation_urls', 'extract_documentation', 'fetch_llms_txt', 'get_agent_guide', 'get_document_section',
  'get_full_documentation', 'list_documentation_links', 'list_extracted_documents', 'read_documentation_page',
  'search_documentation', 'verify_llms_txt',
]

let site
before(async () => {
  site = await startSite()
})
after(() => site.close())

/** Starts the HTTP server on a free port and waits for its log line. */
async function startHttp(env = {}, args = []) {
  const child = spawn(process.execPath, [CLI, '--http', '--port', '0', ...args], { env: { ...ENV, ...env } })
  let log = ''
  await new Promise((resolve, reject) => {
    child.stderr.on('data', (chunk) => {
      log += chunk
      if (log.includes('"listening"')) resolve()
    })
    child.once('exit', () => reject(new Error(`server exited: ${log}`)))
  })
  const { port } = JSON.parse(log.split('\n').find((line) => line.includes('"listening"'))).address
  return {
    url: `http://127.0.0.1:${port}`,
    async stop() {
      const exited = once(child, 'exit')
      child.kill('SIGTERM')
      return (await exited)[0]
    },
  }
}

function contract(name, connect) {
  describe(name, () => {
    let client
    let stop
    const call = (tool, args) => client.callTool({ name: tool, arguments: { url: site.url, ...args } })
    const textOf = (result) => result.content[0].text
    before(async () => {
      ;({ client, stop } = await connect())
    })
    after(() => stop())

    test('identifies itself and lists documented, read-only tools', async () => {
      assert.equal(client.getServerVersion().version, VERSION)
      assert.match(client.getInstructions(), /third parties/)
      const { tools } = await client.listTools()
      assert.deepEqual(tools.map((tool) => tool.name).sort(), TOOLS)
      for (const tool of tools) {
        assert.ok(tool.title && tool.description, tool.name)
        assert.equal(tool.annotations.readOnlyHint, true)
        for (const [key, schema] of Object.entries(tool.inputSchema.properties)) {
          assert.ok(schema.description, `${tool.name}.${key} has no description`)
        }
      }
    })

    test('search works without extracting first', async () => {
      const result = await call('search_documentation', { query: 'verify webhook signature' })
      assert.equal(result.structuredContent.results[0].filename, 'webhooks.md')
      assert.deepEqual(JSON.parse(textOf(result)), result.structuredContent)
    })

    test('extract returns an outline, and the second call is cached', async () => {
      await call('extract_documentation')
      const before = site.requests.length
      const { structuredContent: outline } = await call('extract_documentation')
      assert.equal(outline.cached, true)
      assert.equal(site.requests.length, before)
      assert.equal(outline.title, 'Acme Docs')
      assert.equal(outline.variant, 'full')
      assert.equal(outline.totalSections, 8)
      const fresh = await call('extract_documentation', { refresh: true })
      assert.equal(fresh.structuredContent.cached, false)
      assert.ok(site.requests.length > before)
    })

    test('listing pages and filters by level', async () => {
      const first = (await call('list_extracted_documents', { max_level: 2, limit: 2 })).structuredContent
      assert.equal(first.total, 6)
      assert.equal(first.nextOffset, 2)
      const last = (await call('list_extracted_documents', { max_level: 2, limit: 10, offset: 2 })).structuredContent
      assert.equal(last.sections.length, 4)
      assert.equal(last.nextOffset, undefined)
    })

    test('sections come with their subsections unless told otherwise', async () => {
      assert.match(textOf(await call('get_document_section', { filename: 'webhooks.md' })), /signature[\s\S]*three days/)
      const own = textOf(await call('get_document_section', { filename: 'webhooks', include_subsections: false }))
      assert.doesNotMatch(own, /three days/)
    })

    test('an unknown section is an error that names the closest ones', async () => {
      const result = await call('get_document_section', { filename: 'webhook-setup.md' })
      assert.equal(result.isError, true)
      assert.match(textOf(result), /Closest: [^.]*webhooks[^ ]*\.md/)
    })

    test('long text comes in pages that join back together', async () => {
      let offset = 0
      let text = ''
      for (;;) {
        const result = await call('fetch_llms_txt', { max_tokens: 100, offset })
        text += result.content[0].text
        const next = /offset (\d+) for more/.exec(result.content[1].text)
        if (!next) break
        offset = Number(next[1])
      }
      assert.equal(text, FULL)
      const past = await call('fetch_llms_txt', { offset: 99999 })
      assert.equal(past.isError, true)
    })

    test('full documentation, guide, links and linked pages', async () => {
      assert.match(textOf(await call('get_full_documentation')), /Intro text before any heading/)
      assert.match(textOf(await call('get_agent_guide')), /`getting-started\.md`/)
      const links = (await call('list_documentation_links', { query: 'quick' })).structuredContent
      assert.equal(links.total, 1)
      const linked = await client.callTool({ name: 'read_documentation_page', arguments: { url: links.links[0].url } })
      assert.match(textOf(linked), /Run it\./)
    })

    test('an HTML page with status 200 is not an llms.txt', async () => {
      const result = await client.callTool({ name: 'verify_llms_txt', arguments: { url: `${site.url}/soft404` } })
      const { checked, available, recommended } = result.structuredContent
      assert.equal(available, true)
      assert.equal(checked[0].available, false)
      assert.match(checked[0].reason, /HTML/)
      assert.equal(recommended, `${site.url}/llms-full.txt`)
      const raw = await client.callTool({ name: 'fetch_llms_txt', arguments: { url: `${site.url}/soft404` } })
      assert.match(raw.content[0].text, /Nested index/)
    })

    test('discover reports what it found', async () => {
      const { structuredContent: found } = await call('discover_documentation_urls')
      assert.deepEqual(found.found, [`${site.url}/llms-full.txt`, `${site.url}/llms.txt`])
    })

    test('bad input and dead hosts are readable errors', async () => {
      assert.equal((await client.callTool({ name: 'verify_llms_txt', arguments: {} })).isError, true)
      const dead = await client.callTool({ name: 'extract_documentation', arguments: { url: 'http://127.0.0.1:1' } })
      assert.equal(dead.isError, true)
      assert.match(textOf(dead), /ECONNREFUSED/)
    })

    test('resources: listing, every listed URI, and version 1 style URIs', async () => {
      await call('extract_documentation')
      const { resources } = await client.listResources()
      assert.equal(resources.length, 8)
      for (const resource of resources) {
        const { contents } = await client.readResource({ uri: resource.uri })
        assert.ok(contents[0].text.length > 0, resource.uri)
      }
      await assert.rejects(client.readResource({ uri: `${resources[0].uri.replace(/full$/, 'nope.md')}` }), /No section/)
    })

    test('prompts', async () => {
      const { prompts } = await client.listPrompts()
      assert.equal(prompts.length, 3)
      const prompt = await client.getPrompt({ name: 'find_api_reference', arguments: { url: 'acme.test', topic: 'refunds' } })
      assert.match(prompt.messages[0].content.text, /acme\.test[\s\S]*refunds/)
    })
  })
}

contract('stdio', async () => {
  const client = new Client({ name: 'test', version: '1' })
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [CLI], env: ENV, stderr: 'ignore' }))
  return { client, stop: () => client.close() }
})

contract('streamable http', async () => {
  const server = await startHttp({ LLMS_DOCS_HTTP_TOKEN: 'secret' })
  const client = new Client({ name: 'test', version: '1' })
  const transport = new StreamableHTTPClientTransport(new URL(`${server.url}/mcp`), {
    requestInit: { headers: { authorization: 'Bearer secret' } },
  })
  await client.connect(transport)
  return {
    client,
    stop: async () => {
      await client.close()
      assert.equal(await server.stop(), 0)
    },
  }
})

describe('http access control', () => {
  let server
  const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
  // Connection: close, so a half-read response cannot delay the shutdown at the end.
  const post = (headers = {}, body = ping) =>
    fetch(`${server.url}/mcp`, {
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: 'Bearer secret',
        connection: 'close',
        ...headers,
      },
    })
  before(async () => {
    server = await startHttp({ LLMS_DOCS_HTTP_TOKEN: 'secret', LLMS_DOCS_HTTP_ALLOWED_ORIGINS: 'https://app.test' })
  })
  after(() => server.stop())

  test('health check needs no token', async () => {
    assert.deepEqual(await (await fetch(`${server.url}/healthz`)).json(), { status: 'ok', version: VERSION })
  })
  test('token, origin, method, size and syntax', async () => {
    assert.equal((await post()).status, 200)
    assert.equal((await post({ authorization: 'Bearer wrong' })).status, 401)
    assert.equal((await post({ authorization: '' })).status, 401)
    assert.equal((await post({ origin: 'https://evil.test' })).status, 403)
    const allowed = await post({ origin: 'https://app.test' })
    assert.equal(allowed.status, 200)
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://app.test')
    assert.equal((await fetch(`${server.url}/mcp`, { headers: { authorization: 'Bearer secret' } })).status, 405)
    assert.equal((await fetch(`${server.url}/other`)).status, 404)
    assert.equal((await post({}, '{')).status, 400)
    assert.equal((await post({}, 'x'.repeat(1024 * 1024 + 1))).status, 413)
  })
  test('a foreign Host header is refused', async () => {
    const { request } = await import('node:http')
    const status = await new Promise((resolve, reject) => {
      const req = request(`${server.url}/mcp`, { method: 'POST', headers: { host: 'evil.test' } }, (res) => resolve(res.statusCode))
      req.on('error', reject)
      req.end(ping)
    })
    assert.equal(status, 403)
  })
})

describe('command line', () => {
  const run = (args, env = {}, input = '') =>
    spawnSync(process.execPath, [CLI, ...args], { env: { ...ENV, ...env }, input, encoding: 'utf8', timeout: 20000 })

  test('version, help and usage errors', () => {
    assert.equal(run(['--version']).stdout.trim(), VERSION)
    assert.match(run(['--help']).stdout, /LLMS_DOCS_HTTP_TOKEN/)
    assert.equal(run(['--nope']).status, 2)
    assert.equal(run([], { LLMS_DOCS_TIMEOUT_MS: 'x' }).status, 2)
  })
  test('refuses to listen off loopback without a token', () => {
    const result = run(['--http', '--host', '0.0.0.0', '--port', '0'])
    assert.equal(result.status, 2)
    assert.match(result.stderr, /LLMS_DOCS_HTTP_TOKEN/)
  })
  test('stdout carries only protocol messages, and the process ends with its input', () => {
    const input = `${JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } },
    })}\n`
    const result = run([], {}, input)
    assert.equal(result.status, 0)
    const lines = result.stdout.trim().split('\n')
    assert.equal(lines.length, 1)
    assert.equal(JSON.parse(lines[0]).result.serverInfo.version, VERSION)
  })
})
