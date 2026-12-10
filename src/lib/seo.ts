import type { Metadata } from 'next'

export const SITE_URL = 'https://llm.energy'
export const SITE_NAME = 'llm.energy'
export const OG_IMAGE_PATH = '/og.png'
export const REPO_URL = 'https://github.com/nirholas/extract-llms-docs'

export const SITE_DESCRIPTION =
  'llm.energy is a free web app, REST API and MCP server that finds a documentation site\'s llms.txt, llms-full.txt or install.md and turns it into agent-ready markdown, JSON, YAML or ZIP files for Claude, ChatGPT, Cursor and other AI assistants.'

const OG_IMAGE = {
  url: OG_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: 'llm.energy: extract documentation for AI agents',
}

/** Metadata for one indexable page: title, description, canonical, Open Graph and Twitter card. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE_PATH],
    },
  }
}
