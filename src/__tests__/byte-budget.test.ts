import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { createByteBudget, MAX_DOCS_BYTES, readTextStart, readTextWithin } from '@/lib/byte-budget'
import { clearAllCaches, LRUCache } from '@/lib/cache'
import { POST as extract } from '@/app/api/extract/route'
import { POST as batch } from '@/app/api/batch/route'
import { GET as split } from '@/app/api/split/route'
import { GET as download } from '@/app/api/download/route'

const INDEX = '# Big Docs\n\n> An index of very large documentation.\n\n## Guides\n\n- [Start](https://big.test/start.md): Begin here\n'

/** A site that serves the given files and 404s everything else. */
function stubSite(files: Record<string, () => Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request) => {
      const file = files[String(input)]
      return file ? file() : new Response('not found', { status: 404 })
    })
  )
}

/** A body over the limit that does not announce its size. */
function oversized() {
  const chunk = new TextEncoder().encode('# Page\n\nSome text.\n'.padEnd(1024 * 1024, 'a'))
  let sent = 0
  return new Response(
    new ReadableStream({
      pull(controller) {
        if (sent > MAX_DOCS_BYTES) return controller.close()
        sent += chunk.byteLength
        controller.enqueue(chunk)
      },
    })
  )
}

function post(path: string, body: unknown) {
  return new NextRequest(`http://localhost:3001${path}`, { method: 'POST', body: JSON.stringify(body) })
}

afterEach(() => {
  vi.unstubAllGlobals()
  clearAllCaches()
})

describe('readTextWithin', () => {
  it('reads multi-byte text split across chunks and charges the budget', async () => {
    const bytes = new TextEncoder().encode('docs ✓')
    const body = new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]))
        controller.close()
      },
    })
    const budget = createByteBudget(100)

    expect(await readTextWithin(new Response(body), budget)).toBe('docs ✓')
    expect(budget.remaining).toBe(100 - bytes.byteLength)
  })

  it('accepts a body exactly at the limit', async () => {
    expect(await readTextWithin(new Response('12345'), createByteBudget(5))).toBe('12345')
  })

  it('returns null and refunds the budget when the body does not fit', async () => {
    const budget = createByteBudget(4)
    expect(await readTextWithin(new Response('12345'), budget)).toBeNull()
    expect(budget.remaining).toBe(4)
  })

  it('rejects on the declared size without reading the body', async () => {
    const response = new Response('12345', { headers: { 'content-length': '999' } })
    const budget = createByteBudget(10)
    expect(await readTextWithin(response, budget)).toBeNull()
    expect(budget.remaining).toBe(10)
  })
})

describe('readTextStart', () => {
  it('reads a short body whole', async () => {
    expect(await readTextStart(new Response('# Docs'))).toEqual({ text: '# Docs', complete: true })
  })

  it('stops early on a long body', async () => {
    const { text, complete } = await readTextStart(oversized(), 1024)
    expect(complete).toBe(false)
    expect(text.length).toBeLessThan(MAX_DOCS_BYTES)
  })
})

describe('routes given an oversized llms-full.txt', () => {
  const site = {
    'https://big.test/llms-full.txt': oversized,
    'https://big.test/llms.txt': () => new Response(INDEX),
  }
  const full = ['https://big.test/llms-full.txt']

  it('extract falls back to llms.txt and reports the skipped file', async () => {
    stubSite(site)
    const res = await extract(post('/api/extract', { url: 'big.test' }))
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.sourceUrl).toBe('https://big.test/llms.txt')
    expect(data.skippedSources).toEqual(full)
  })

  it('split falls back to llms.txt and reports the skipped file', async () => {
    stubSite(site)
    const res = await split(new NextRequest('http://localhost:3001/api/split?url=big.test'))
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.sourceUrl).toBe('https://big.test/llms.txt')
    expect(data.skippedSources).toEqual(full)
  })

  it('split falls back to llms.txt when discovery finds the oversized file on another host', async () => {
    stubSite({
      'https://docs.big.test/llms-full.txt': oversized,
      'https://docs.big.test/llms.txt': () => new Response(INDEX),
    })
    const res = await split(new NextRequest('http://localhost:3001/api/split?url=big.test'))
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.sourceUrl).toBe('https://docs.big.test/llms.txt')
    expect(data.skippedSources).toEqual(['https://docs.big.test/llms-full.txt'])
  })

  it('batch falls back to llms.txt and reports the skipped file', async () => {
    stubSite(site)
    const data = await (await batch(post('/api/batch', { urls: ['big.test'] }))).json()

    expect(data.results[0].data.sourceUrl).toBe('https://big.test/llms.txt')
    expect(data.results[0].data.skippedSources).toEqual(full)
  })

  it('download falls back to llms.txt', async () => {
    stubSite(site)
    const res = await download(new NextRequest('http://localhost:3001/api/download?url=big.test'))

    expect(res.status).toBe(200)
    expect(res.headers.get('X-Source-URL')).toBe('https://big.test/llms.txt')
  })

  it('extract answers 413 when nothing on the site fits', async () => {
    stubSite({ ...site, 'https://big.test/llms.txt': oversized })
    const res = await extract(post('/api/extract', { url: 'big.test' }))

    expect(res.status).toBe(413)
    expect((await res.json()).error).toContain('10 MB')
  })
})

describe('LRUCache maxWeight', () => {
  it('evicts the oldest entries to stay under the limit', () => {
    const cache = new LRUCache<string>({ maxWeight: 10 })
    cache.set('a.test', 'a', undefined, 6)
    cache.set('b.test', 'b', undefined, 3)
    cache.set('c.test', 'c', undefined, 5)

    expect(cache.get('a.test')).toBeNull()
    expect(cache.get('b.test')).toBe('b')
    expect(cache.get('c.test')).toBe('c')
  })

  it('does not store a value over the limit, and keeps the others', () => {
    const cache = new LRUCache<string>({ maxWeight: 10 })
    cache.set('a.test', 'a', undefined, 6)
    cache.set('huge.test', 'x', undefined, 11)

    expect(cache.get('huge.test')).toBeNull()
    expect(cache.get('a.test')).toBe('a')
  })
})
