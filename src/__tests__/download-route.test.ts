import { describe, it, expect, vi, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from '@/app/api/download/route'

const LLMS_TXT = '# Example Docs\n\n> A tiny site.\n\n## Guides\n\n- [Start](https://example.test/start.md): Begin here\n'

function stubSiteWithLlmsTxt() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.endsWith('/llms.txt')) {
        return new Response(LLMS_TXT, { status: 200 })
      }
      return new Response('not found', { status: 404 })
    })
  )
}

function getRequest(query: string) {
  return new NextRequest(`http://localhost:3001/api/download?${query}`)
}

function postRequest(body: Record<string, unknown>) {
  return new NextRequest('http://localhost:3001/api/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('/api/download format handling', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each(['markdown', 'json', 'yaml'])('serves %s with a matching content type', async (format) => {
    stubSiteWithLlmsTxt()
    const res = await GET(getRequest(`url=example.test&format=${format}`))

    expect(res.status).toBe(200)
    expect(res.headers.get('X-Export-Format')).toBe(format)
    const body = await res.text()
    expect(body).toContain('Example Docs')
  })

  it('defaults to markdown when no format is given', async () => {
    stubSiteWithLlmsTxt()
    const res = await GET(getRequest('url=example.test'))

    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Disposition')).toContain('docs.md')
  })

  it('rejects zip on GET instead of returning markdown labelled as zip', async () => {
    stubSiteWithLlmsTxt()
    const res = await GET(getRequest('url=example.test&format=zip'))

    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toContain('markdown')
    expect(data.error).toContain('json')
    expect(data.error).toContain('yaml')
  })

  it('rejects unknown formats on POST', async () => {
    stubSiteWithLlmsTxt()
    const res = await POST(postRequest({ url: 'example.test', format: 'zip' }))

    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toContain('zip')
  })
})
