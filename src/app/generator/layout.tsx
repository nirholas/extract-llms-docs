import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata(
  '/generator',
  'llms.txt generator | llm.energy',
  'Write your own llms.txt file in a visual editor with live preview. Add sections and links, then copy or download the file in the llmstxt.org format.'
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
