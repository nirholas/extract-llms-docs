import { ImageResponse } from 'next/og'

export const dynamic = 'force-static'

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          background: '#0a0a0a',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 40, color: '#a3a3a3' }}>llm.energy</div>
        <div style={{ display: 'flex', fontSize: 88, fontWeight: 700, marginTop: 24, lineHeight: 1.05 }}>
          Extract documentation for AI agents
        </div>
        <div style={{ display: 'flex', fontSize: 36, color: '#a3a3a3', marginTop: 36 }}>
          llms.txt and install.md to markdown, JSON, YAML or ZIP
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
