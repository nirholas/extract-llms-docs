import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(__dirname, '../..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

describe('site links', () => {
  it('every GitHub link in the UI points at this repository', () => {
    const files = walk(path.join(root, 'src/components')).filter((f) => f.endsWith('.tsx'))
    const wrong: string[] = []
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(/github\.com\/nirholas\/([A-Za-z0-9._-]+)/g)) {
        if (match[1] !== 'extract-llms-docs') wrong.push(`${path.relative(root, file)}: ${match[0]}`)
      }
    }
    expect(wrong).toEqual([])
  })
})

describe('crawler files', () => {
  it('robots.ts allows search and AI crawlers and names the sitemap', async () => {
    const robots = (await import('@/app/robots')).default()
    const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules]
    const agents = rules.flatMap((r) => (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]))
    for (const bot of [
      'GPTBot',
      'OAI-SearchBot',
      'ChatGPT-User',
      'ClaudeBot',
      'Claude-SearchBot',
      'Claude-User',
      'PerplexityBot',
      'Perplexity-User',
      'Google-Extended',
      'Applebot-Extended',
      'CCBot',
    ]) {
      expect(agents).toContain(bot)
    }
    expect(JSON.stringify(rules)).not.toMatch(/"disallow":"\/"/)
    expect(robots.sitemap).toBe('https://llm.energy/sitemap.xml')
  })

  it('sitemap.ts lists only absolute llm.energy page URLs', async () => {
    const entries = (await import('@/app/sitemap')).default()
    expect(entries.length).toBeGreaterThanOrEqual(5)
    for (const entry of entries) expect(entry.url).toMatch(/^https:\/\/llm\.energy(\/|$)/)
    const urls = entries.map((e) => e.url)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toContain('https://llm.energy')
  })

  it('serves llms-full.txt and security.txt from public/', () => {
    const full = readFileSync(path.join(root, 'public/llms-full.txt'), 'utf8')
    expect(full.startsWith('# llm.energy')).toBe(true)
    const sec = readFileSync(path.join(root, 'public/.well-known/security.txt'), 'utf8')
    expect(sec).toMatch(/^Contact: https:\/\/github\.com\/nirholas\/extract-llms-docs\/security\/advisories\/new$/m)
    const expires = sec.match(/^Expires: (.+)$/m)?.[1]
    expect(expires).toBeTruthy()
    const ms = new Date(expires as string).getTime() - Date.now()
    expect(ms).toBeGreaterThan(0)
    expect(ms).toBeLessThan(366 * 24 * 3600 * 1000)
  })

  it('public/llms.txt names this repository and the real license', () => {
    const text = readFileSync(path.join(root, 'public/llms.txt'), 'utf8')
    expect(text).toContain('https://github.com/nirholas/extract-llms-docs')
    expect(text).not.toContain('lyra-tool-discovery')
    expect(text).not.toMatch(/^MIT$/m)
  })
})

describe('page metadata', () => {
  it('root layout declares canonical, Open Graph, Twitter and metadataBase', async () => {
    const { metadata } = await import('@/app/layout')
    expect(String(metadata.metadataBase)).toBe('https://llm.energy/')
    expect(metadata.alternates?.canonical).toBe('/')
    expect(metadata.openGraph).toBeTruthy()
    expect((metadata.twitter as { card?: string }).card).toBe('summary_large_image')
  })

  it.each(['batch', 'directory', 'generator', 'install-generator'])(
    '/%s has its own title, description and canonical',
    async (route) => {
      const mod = await import(`@/app/${route}/layout`)
      const meta = mod.metadata
      expect(typeof meta.title).toBe('string')
      expect(String(meta.description).length).toBeGreaterThan(50)
      expect(meta.alternates?.canonical).toBe(`/${route}`)
      expect(meta.openGraph.images[0].url).toBe('/og.png')
      expect(meta.twitter.card).toBe('summary_large_image')
    }
  )

  it('/extract (a result page that needs ?url=) is noindex', async () => {
    const { metadata } = await import('@/app/extract/layout')
    expect(metadata.robots).toMatchObject({ index: false })
  })
})
