import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata(
  '/directory',
  'Directory of sites with llms.txt | llm.energy',
  'Browse documentation sites that publish llms.txt, with live checks for whether each file is online, plus a form to suggest more. Extract any listed site in one click.'
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
