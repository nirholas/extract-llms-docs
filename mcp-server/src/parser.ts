import type { Section } from './types.js'

/** Rough size: about four characters per token in English text. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

/** Filename-safe form of a heading. Keeps letters and digits of every script. */
export function slugify(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Heading text without link targets, emphasis marks or a closing `##`. */
function cleanTitle(text: string): string {
  return text
    .replace(/\s+#+\s*$/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .trim()
}

/**
 * Splits markdown at its headings. Lines inside fenced code blocks are never headings,
 * so shell comments such as `# install` stay in their example. Text before the first
 * heading becomes a section called Overview.
 */
export function parseSections(markdown: string): Section[] {
  const lines = markdown.replace(/^﻿/, '').split(/\r\n|\n|\r/)
  const sections: Section[] = []
  const used = new Set<string>()
  let title = 'Overview'
  let level = 1
  let buffer: string[] = []
  let fence: { mark: string; length: number } | undefined

  const flush = () => {
    const content = buffer.join('\n').trim()
    buffer = []
    if (!content) return
    const base = slugify(title) || 'section'
    let filename = `${base}.md`
    for (let n = 1; used.has(filename); n++) filename = `${base}-${n}.md`
    used.add(filename)
    sections.push({ filename, title, level, content, tokens: estimateTokens(content) })
  }

  for (const line of lines) {
    const fenceLine = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      const closes =
        fenceLine && fenceLine[1]![0] === fence.mark && fenceLine[1]!.length >= fence.length && !fenceLine[2]!.trim()
      if (closes) fence = undefined
      buffer.push(line)
      continue
    }
    if (fenceLine && !(fenceLine[1]![0] === '`' && fenceLine[2]!.includes('`'))) {
      fence = { mark: fenceLine[1]![0]!, length: fenceLine[1]!.length }
      buffer.push(line)
      continue
    }
    const heading = /^ {0,3}(#{1,6})[ \t]+(.*\S)\s*$/.exec(line)
    if (heading) {
      flush()
      level = heading[1]!.length
      title = cleanTitle(heading[2]!) || 'Section'
    }
    buffer.push(line)
  }
  flush()
  return sections
}

/** The section at `index` plus everything nested under it. */
export function withSubsections(sections: Section[], index: number): Section[] {
  const root = sections[index]
  if (!root) return []
  let end = index + 1
  while (end < sections.length && sections[end]!.level > root.level) end++
  return sections.slice(index, end)
}

export interface DocLink {
  title: string
  url: string
  description?: string
}

/** Links listed in an llms.txt index (`- [Title](url): description`). Http and https only. */
export function parseLinks(markdown: string, baseUrl: string): DocLink[] {
  const links: DocLink[] = []
  const seen = new Set<string>()
  for (const match of markdown.matchAll(/^\s*[-*+]\s+\[([^\]]+)\]\(([^)\s]+)[^)]*\)(?:\s*[:–-]\s*(.+))?/gm)) {
    let url: URL
    try {
      url = new URL(match[2]!, baseUrl)
    } catch {
      continue
    }
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || seen.has(url.href)) continue
    seen.add(url.href)
    links.push({ title: match[1]!.trim(), url: url.href, description: match[3]?.trim() || undefined })
  }
  return links
}
