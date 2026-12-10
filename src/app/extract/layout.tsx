import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Extraction result | llm.energy',
  description:
    'Extracted llms.txt documentation for a single site: split markdown sections, the full document and an agent guide. Results depend on the url query parameter.',
  robots: { index: false, follow: true },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
