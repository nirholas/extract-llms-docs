import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata(
  '/install-generator',
  'install.md generator | llm.energy',
  'Generate an install.md (LLM-executable installation instructions) from a GitHub repository or a documentation URL, or build one by hand with a guided wizard.'
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
