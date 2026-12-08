import { describe, it, expect } from 'vitest'
import { parseArgs } from '../../examples/extract-docs.mjs'

describe('examples/extract-docs.mjs parseArgs', () => {
  it('defaults to the hosted API and a folder named after the site', () => {
    expect(parseArgs(['docs.stripe.com'])).toEqual({
      site: 'docs.stripe.com',
      out: './docs.stripe.com-docs',
      base: 'https://llm.energy',
    })
  })

  it('accepts --base and --out and trims trailing slashes on the base URL', () => {
    expect(parseArgs(['docs.stripe.com', '--base', 'http://localhost:3001/', '--out', './out'])).toEqual({
      site: 'docs.stripe.com',
      out: './out',
      base: 'http://localhost:3001',
    })
  })

  it('derives a safe folder name from a full URL', () => {
    expect(parseArgs(['https://docs.example.com/guide']).out).toBe('./docs.example.com-guide-docs')
  })

  it('rejects a missing site and unknown flags', () => {
    expect(() => parseArgs([])).toThrow(/Usage/)
    expect(() => parseArgs(['docs.stripe.com', '--nope'])).toThrow(/Unknown argument/)
  })
})
