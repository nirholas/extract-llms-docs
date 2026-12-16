import type { Section } from './types.js'

export interface SearchHit {
  section: Section
  score: number
  snippet: string
}

const SNIPPET_LENGTH = 320

function terms(text: string): string[] {
  return text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}_]+/gu) ?? []
}

function snippet(content: string, query: string[]): string {
  const lower = content.toLowerCase()
  const positions = query.map((term) => lower.indexOf(term)).filter((at) => at >= 0)
  const start = Math.max(0, (positions.length ? Math.min(...positions) : 0) - 80)
  const text = content.slice(start, start + SNIPPET_LENGTH).replace(/\s+/g, ' ').trim()
  return `${start > 0 ? '…' : ''}${text}${start + SNIPPET_LENGTH < content.length ? '…' : ''}`
}

interface Index {
  documents: { section: Section; counts: Map<string, number>; length: number }[]
  average: number
}

/** One index per extraction. It is freed together with the sections it describes. */
const indexes = new WeakMap<Section[], Index>()

function indexOf(sections: Section[]): Index {
  const existing = indexes.get(sections)
  if (existing) return existing
  const documents = sections.map((section) => {
    const counts = new Map<string, number>()
    const body = terms(section.content)
    for (const term of body) counts.set(term, (counts.get(term) ?? 0) + 1)
    for (const term of terms(section.title)) counts.set(term, (counts.get(term) ?? 0) + 4)
    return { section, counts, length: body.length }
  })
  const average = documents.reduce((sum, doc) => sum + doc.length, 0) / (documents.length || 1) || 1
  const index = { documents, average }
  indexes.set(sections, index)
  return index
}

/** BM25 ranking over sections. A term in the heading counts five times. */
export function searchSections(sections: Section[], query: string, limit: number): { hits: SearchHit[]; total: number } {
  const wanted = [...new Set(terms(query))]
  if (wanted.length === 0) return { hits: [], total: 0 }
  const { documents, average } = indexOf(sections)

  const scores = new Array<number>(documents.length).fill(0)
  for (const term of wanted) {
    const frequency = documents.map((doc) => {
      const exact = doc.counts.get(term) ?? 0
      if (exact > 0 || term.length < 4) return exact
      // No exact match: let "webhook" find "webhooks", at half weight.
      let partial = 0
      for (const [word, count] of doc.counts) if (word.startsWith(term)) partial += count / 2
      return partial
    })
    const matching = frequency.filter((value) => value > 0).length
    if (matching === 0) continue
    const idf = Math.log(1 + (documents.length - matching + 0.5) / (matching + 0.5))
    documents.forEach((doc, index) => {
      const tf = frequency[index]!
      scores[index]! += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * doc.length) / average))
    })
  }

  const ranked = documents
    .map((doc, index) => ({ section: doc.section, score: scores[index]! }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
  return {
    total: ranked.length,
    hits: ranked.slice(0, limit).map((hit) => ({
      section: hit.section,
      score: Math.round(hit.score * 100) / 100,
      snippet: snippet(hit.section.content, wanted),
    })),
  }
}
