import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata(
  '/batch',
  'Batch llms.txt extraction | llm.energy',
  'Extract llms.txt documentation from up to 50 sites in one run. llm.energy checks each site, splits the files into markdown sections and bundles the results for AI agents.'
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
