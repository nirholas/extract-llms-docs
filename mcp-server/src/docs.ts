import { LruCache } from './cache.js'
import type { Config } from './config.js'
import { DocsError, UnreachableError } from './errors.js'
import { buildAgentGuide, buildFullDocument } from './generator.js'
import type { Logger } from './logger.js'
import { assertUrlAllowed, looksLikeHtml, safeFetch, type FetchResult } from './net.js'
import { parseSections } from './parser.js'
import type { Extraction, Variant } from './types.js'

const PEEK_BYTES = 4096
const PROBE_CONCURRENCY = 6

/** Accepts `docs.stripe.com`, `stripe.com/docs` or a full URL. */
export function parseSiteUrl(input: string): URL {
  const text = input.trim()
  if (!text) throw new DocsError('A URL or domain is required')
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    throw new DocsError(`"${input}" is not a valid URL or domain`)
  }
  url.hash = ''
  url.search = ''
  return url
}

/** Cache key and resource name: the host, plus the path when there is one. */
export function siteKey(url: URL): string {
  const path = url.pathname.replace(/\/+$/, '')
  return `${url.protocol === 'http:' ? 'http://' : ''}${url.host}${path}`
}

export interface Candidate {
  url: string
  variant: Variant
}

/**
 * Where a site's file may live, best first. A direct link to a text or markdown file is tried
 * as given. Then each directory on the path, deepest first, down to the root.
 */
export function candidatesFor(site: URL, prefer: Variant = 'full'): Candidate[] {
  const candidates: Candidate[] = []
  const segments = site.pathname.split('/').filter(Boolean)
  const last = segments.at(-1)
  if (last && /\.(?:txt|md|mdx)$/i.test(last)) {
    candidates.push({ url: `${site.origin}/${segments.join('/')}`, variant: /full/i.test(last) ? 'full' : 'index' })
    segments.pop()
  }
  const names: Variant[] = prefer === 'full' ? ['full', 'index'] : ['index', 'full']
  for (let depth = Math.min(segments.length, 3); depth >= 0; depth--) {
    const base = [site.origin, ...segments.slice(0, depth)].join('/')
    for (const variant of names) {
      candidates.push({ url: `${base}/${variant === 'full' ? 'llms-full.txt' : 'llms.txt'}`, variant })
    }
  }
  return [...new Map(candidates.map((candidate) => [candidate.url, candidate])).values()]
}

export interface Probe extends Candidate {
  available: boolean
  status: number | null
  /** Size in bytes, when the server says. */
  size: number | null
  reason?: string
}

async function mapLimit<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await work(items[index]!)
      }
    }),
  )
  return results
}

function rejectionReason(response: FetchResult): string | undefined {
  if (response.status < 200 || response.status >= 300) return `HTTP ${response.status}`
  if (!response.body.trim()) return 'empty file'
  if (looksLikeHtml(response.body)) return 'an HTML page, not a text file'
  return undefined
}

export class DocsService {
  readonly #config: Config
  readonly #log: Logger
  readonly #cache: LruCache<Extraction>
  readonly #pending = new Map<string, Promise<Extraction>>()

  constructor(config: Config, log: Logger) {
    this.#config = config
    this.#log = log
    this.#cache = new LruCache({
      ttlMs: config.cacheTtlMs,
      maxEntries: config.cacheMaxEntries,
      maxWeight: config.cacheMaxChars,
      weigh: (entry) => entry.raw.length,
    })
  }

  cached(): Extraction[] {
    return this.#cache.values()
  }

  /** Checks candidates without downloading whole files. */
  async probe(candidates: Candidate[], signal?: AbortSignal): Promise<Probe[]> {
    return mapLimit(candidates, PROBE_CONCURRENCY, async (candidate) => {
      try {
        const response = await safeFetch(candidate.url, this.#config, { peekBytes: PEEK_BYTES, signal })
        const reason = rejectionReason(response)
        return {
          ...candidate,
          url: reason ? candidate.url : response.url,
          available: !reason,
          status: response.status,
          size: reason ? null : (response.size ?? null),
          reason,
        }
      } catch (error) {
        return { ...candidate, available: false, status: null, size: null, reason: (error as Error).message }
      }
    })
  }

  /** The best llms file for a site. */
  async fetchRaw(
    input: string,
    prefer: Variant = 'full',
    signal?: AbortSignal,
  ): Promise<{ raw: string; sourceUrl: string; variant: Variant }> {
    const site = parseSiteUrl(input)
    assertUrlAllowed(site, this.#config)
    const tried: string[] = []
    for (const candidate of candidatesFor(site, prefer)) {
      try {
        const response = await safeFetch(candidate.url, this.#config, { signal })
        const reason = rejectionReason(response)
        if (!reason) return { raw: response.body, sourceUrl: response.url, variant: candidate.variant }
        tried.push(`${candidate.url} (${reason})`)
      } catch (error) {
        if (signal?.aborted) throw error
        tried.push(`${candidate.url} (${(error as Error).message})`)
        if (error instanceof UnreachableError) break
      }
    }
    throw new DocsError(
      `No llms.txt or llms-full.txt found for ${siteKey(site)}. Tried: ${tried.join('; ')}. ` +
        'Call discover_documentation_urls to look at other hosts and paths.',
    )
  }

  /** Extracts a site, or returns the cached extraction. Calls for the same site share one download. */
  async extract(input: string, options: { refresh?: boolean } = {}): Promise<{ extraction: Extraction; cached: boolean }> {
    const key = siteKey(parseSiteUrl(input))
    if (!options.refresh) {
      const hit = this.#cache.get(key)
      if (hit) return { extraction: hit, cached: true }
    }
    let pending = this.#pending.get(key)
    if (!pending) {
      pending = this.#load(input, key).finally(() => this.#pending.delete(key))
      this.#pending.set(key, pending)
    }
    return { extraction: await pending, cached: false }
  }

  async #load(input: string, site: string): Promise<Extraction> {
    const started = performance.now()
    const { raw, sourceUrl, variant } = await this.fetchRaw(input)
    const sections = parseSections(raw)
    const title = sections.find((section) => section.level === 1 && section.title !== 'Overview')?.title ?? site
    const extractedAt = new Date().toISOString()
    const extraction: Extraction = {
      site,
      sourceUrl,
      variant,
      title,
      raw,
      sections,
      fullDocument: buildFullDocument(title, sourceUrl, raw),
      agentGuide: buildAgentGuide(title, sourceUrl, sections, extractedAt),
      extractedAt,
    }
    this.#cache.set(site, extraction)
    this.#log.info('extracted', {
      site,
      sourceUrl,
      sections: sections.length,
      characters: raw.length,
      ms: Math.round(performance.now() - started),
    })
    return extraction
  }

  /** Looks for llms files on the host, its usual documentation subdomains and paths, and its parent domain. */
  async discover(input: string, signal?: AbortSignal): Promise<{ domain: string; checked: Probe[] }> {
    const site = parseSiteUrl(input)
    assertUrlAllowed(site, this.#config)
    const host = site.hostname.replace(/^www\./, '')
    const port = site.port ? `:${site.port}` : ''
    const origins = [site.origin]
    const isName = /[a-z]/i.test(host) && host.includes('.')
    if (isName) {
      const labels = host.split('.')
      if (/^(?:docs|developers?|api|platform|help|support)$/.test(labels[0]!) && labels.length > 2) {
        origins.push(`${site.protocol}//${labels.slice(1).join('.')}${port}`)
      } else {
        for (const prefix of ['docs', 'developers', 'developer', 'api', 'platform']) {
          origins.push(`${site.protocol}//${prefix}.${host}${port}`)
        }
      }
    }
    const candidates = [
      ...candidatesFor(site),
      ...['docs', 'api', '.well-known'].map((path) => ({ url: `${site.origin}/${path}/llms.txt`, variant: 'index' as const })),
      ...origins.slice(1).flatMap((origin) => candidatesFor(new URL(origin))),
    ]
    const unique = [...new Map(candidates.map((candidate) => [candidate.url, candidate])).values()]
    return { domain: site.hostname, checked: await this.probe(unique, signal) }
  }

  /** One documentation page as markdown or text. Tries the page's `.md` twin when the page itself is HTML. */
  async readPage(input: string, signal?: AbortSignal): Promise<{ content: string; sourceUrl: string }> {
    const url = parseSiteUrl(input)
    assertUrlAllowed(url, this.#config)
    const targets = [url.href]
    if (!/\.(?:md|mdx|txt)$/i.test(url.pathname)) {
      const path = url.pathname.replace(/\/+$/, '').replace(/\.html?$/i, '')
      targets.push(`${url.origin}${path || '/index'}.md`)
      if (path) targets.push(`${url.origin}${path}/index.md`)
    }
    const tried: string[] = []
    for (const target of targets) {
      try {
        const response = await safeFetch(target, this.#config, { signal })
        const isText = !response.contentType || /^(?:text\/|application\/(?:json|yaml|x-yaml|markdown|octet-stream))/i.test(response.contentType)
        const reason = rejectionReason(response) ?? (isText ? undefined : response.contentType)
        if (!reason) return { content: response.body, sourceUrl: response.url }
        tried.push(`${target} (${reason})`)
      } catch (error) {
        if (signal?.aborted) throw error
        tried.push(`${target} (${(error as Error).message})`)
      }
    }
    throw new DocsError(`No markdown or text version of this page was found. Tried: ${tried.join('; ')}`)
  }
}
