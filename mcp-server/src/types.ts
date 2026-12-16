export interface Section {
  /** Stable name within one extraction, for example `getting-started.md`. */
  filename: string
  title: string
  /** Heading level, 1 to 6. */
  level: number
  /** The heading and the text up to the next heading of any level. */
  content: string
  tokens: number
}

export interface GeneratedDocument {
  filename: string
  title: string
  content: string
  tokens: number
}

export type Variant = 'full' | 'index'

export interface Extraction {
  /** Cache key for the requested site, such as `docs.stripe.com` or `example.com/docs`. */
  site: string
  sourceUrl: string
  /** `full` for llms-full.txt, `index` for llms.txt. */
  variant: Variant
  title: string
  raw: string
  sections: Section[]
  fullDocument: GeneratedDocument
  agentGuide: GeneratedDocument
  extractedAt: string
}
