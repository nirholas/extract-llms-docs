#!/usr/bin/env node
// Extract a site's llms.txt documentation through the llm.energy REST API and
// save it as a folder of markdown files an AI agent can read.
//
// Usage:
//   node examples/extract-docs.mjs <site> [--out <dir>] [--base <api-base-url>]
//
// Examples:
//   node examples/extract-docs.mjs docs.stripe.com
//   node examples/extract-docs.mjs docs.stripe.com --base http://localhost:3001 --out ./stripe-docs
//
// Requires Node.js 18 or newer (global fetch). No dependencies.

import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export function parseArgs(argv) {
  const args = { site: null, out: null, base: 'https://llm.energy' }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--out') args.out = argv[++i]
    else if (arg === '--base') args.base = argv[++i]
    else if (!arg.startsWith('--') && !args.site) args.site = arg
    else throw new Error(`Unknown argument: ${arg}`)
  }
  if (!args.site) {
    throw new Error('Usage: node examples/extract-docs.mjs <site> [--out <dir>] [--base <api-base-url>]')
  }
  args.base = args.base.replace(/\/+$/, '')
  args.out ??= `./${args.site.replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]+/gi, '-')}-docs`
  return args
}

async function api(base, path, init) {
  const response = await fetch(`${base}${path}`, init)
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.error ?? `${path} failed with HTTP ${response.status}`)
  }
  return data
}

async function main() {
  const { site, out, base } = parseArgs(process.argv.slice(2))

  const check = await api(base, `/api/validate?url=${encodeURIComponent(site)}`)
  if (!check.exists) {
    throw new Error(`${site} does not publish llms.txt or llms-full.txt`)
  }
  console.log(`Found ${check.type} llms.txt at ${check.url}`)

  const result = await api(base, '/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: site }),
  })

  await mkdir(out, { recursive: true })
  const files = [result.agentGuide, result.fullDocument, ...result.documents]
  for (const file of files) {
    await writeFile(join(out, basename(file.filename)), file.content)
  }

  console.log(`Source: ${result.sourceUrl}`)
  console.log(`Wrote ${files.length} files (${result.stats.totalTokens} tokens) to ${out}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
