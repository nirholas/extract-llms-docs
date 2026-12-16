import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LruCache } from '../dist/cache.js'
import { loadConfig, loadHttpConfig } from '../dist/config.js'
import { candidatesFor, parseSiteUrl, siteKey } from '../dist/docs.js'
import { looksLikeHtml } from '../dist/net.js'
import { parseLinks, parseSections, slugify, withSubsections } from '../dist/parser.js'
import { searchSections } from '../dist/search.js'
import { page } from '../dist/server.js'
import { FULL, INDEX } from './fixture.mjs'

test('headings inside code fences do not split sections', () => {
  const sections = parseSections(FULL)
  assert.deepEqual(
    sections.map((s) => s.filename),
    ['overview.md', 'acme-docs.md', 'getting-started.md', 'requirements.md', 'webhooks.md', 'retries.md', '快速开始.md', 'webhooks-1.md'],
  )
  assert.match(sections[2].content, /# install the CLI\nnpm install acme\n## not a heading either/)
})

test('no source text is lost when splitting', () => {
  const squash = (text) => text.replace(/\s+/g, '')
  assert.equal(squash(parseSections(FULL).map((s) => s.content).join('')), squash(FULL))
})

test('fences: longer closers, tildes, and an unclosed fence', () => {
  assert.equal(parseSections('# A\n~~~\n# x\n```\n~~~~\n# B').length, 2)
  assert.equal(parseSections('# A\n````\n```\n# x\n````\n# B').length, 2)
  assert.equal(parseSections('# A\n```\n# x').length, 1)
})

test('handles CRLF, a byte order mark, closing hashes and links in titles', () => {
  const sections = parseSections('﻿# One ##\r\ntext\r\n## [Two](https://x.y) `code`\r\n')
  assert.deepEqual(sections.map((s) => s.title), ['One', 'Two code'])
  assert.deepEqual(parseSections('  \n'), [])
})

test('subsections follow their parent', () => {
  const sections = parseSections(FULL)
  assert.deepEqual(withSubsections(sections, 4).map((s) => s.title), ['Webhooks', 'Retries'])
})

test('slugify', () => {
  assert.equal(slugify('  API Reference (v2) '), 'api-reference-v2')
  assert.equal(slugify('!!!'), '')
})

test('links resolve against the index and skip non-http targets', () => {
  assert.deepEqual(parseLinks(INDEX, 'https://acme.test/llms.txt'), [
    { title: 'Quickstart', url: 'https://acme.test/docs/quickstart', description: 'Start here' },
    { title: 'API', url: 'https://api.example.com/reference.md', description: 'Reference' },
  ])
})

test('search ranks headings first and matches prefixes', () => {
  const sections = parseSections(FULL)
  assert.equal(searchSections(sections, 'webhook signature', 5).hits[0].section.filename, 'webhooks.md')
  assert.equal(searchSections(sections, 'retries', 5).hits[0].section.filename, 'retries.md')
  assert.equal(searchSections(sections, '快速开始', 5).hits[0].section.filename, '快速开始.md')
  assert.deepEqual(searchSections(sections, 'zzzz', 5), { hits: [], total: 0 })
  assert.deepEqual(searchSections(sections, '!!', 5), { hits: [], total: 0 })
  assert.deepEqual(searchSections([], 'x', 5), { hits: [], total: 0 })
})

test('site URLs and cache keys', () => {
  assert.equal(siteKey(parseSiteUrl('Docs.Example.com/')), 'docs.example.com')
  assert.equal(siteKey(parseSiteUrl('https://example.com/docs/?a=1#b')), 'example.com/docs')
  assert.equal(siteKey(parseSiteUrl('http://example.com')), 'http://example.com')
  assert.throws(() => parseSiteUrl(' '), /required/)
  assert.throws(() => parseSiteUrl('http://'), /not a valid/)
})

test('candidates go from the deepest path to the root', () => {
  assert.deepEqual(candidatesFor(new URL('https://e.com/docs')).map((c) => c.url), [
    'https://e.com/docs/llms-full.txt',
    'https://e.com/docs/llms.txt',
    'https://e.com/llms-full.txt',
    'https://e.com/llms.txt',
  ])
  assert.equal(candidatesFor(new URL('https://e.com/ai/llms.txt'))[0].url, 'https://e.com/ai/llms.txt')
  assert.equal(candidatesFor(new URL('https://e.com'), 'index')[0].url, 'https://e.com/llms.txt')
})

test('paging covers the text exactly once', () => {
  const text = Array.from({ length: 400 }, (_, i) => `line ${i} 😀`).join('\n')
  let at = 0
  let out = ''
  for (;;) {
    const { text: slice, nextOffset } = page(text, at, 100)
    out += slice
    if (nextOffset === undefined) break
    assert.ok(nextOffset > at)
    at = nextOffset
  }
  assert.equal(out, text)
  assert.ok(page('😀'.repeat(1000), 1, 100).text.isWellFormed() === false) // caller chose a bad start
  assert.ok(page('😀'.repeat(1000), 0, 100).text.isWellFormed())
})

test('cache: expiry, recency and both limits', () => {
  let now = 0
  const cache = new LruCache({ ttlMs: 10, maxEntries: 2, maxWeight: 10, weigh: (v) => v.length, now: () => now })
  cache.set('a', 'aa')
  cache.set('b', 'bb')
  cache.get('a')
  cache.set('c', 'cc')
  assert.equal(cache.get('b'), undefined)
  assert.equal(cache.get('a'), 'aa')
  cache.set('d', 'ddddddddd')
  assert.deepEqual(cache.values(), ['ddddddddd'])
  cache.set('e', 'x'.repeat(11))
  assert.equal(cache.get('e'), undefined)
  now = 10
  assert.equal(cache.get('d'), undefined)
})

test('HTML detection', () => {
  assert.ok(looksLikeHtml('  <!doctype html><html>'))
  assert.ok(looksLikeHtml('<!-- x --><HTML lang="en">'))
  assert.ok(!looksLikeHtml('# Docs about <html> tags'))
})

test('configuration is validated', () => {
  assert.equal(loadConfig({}).timeoutMs, 15000)
  assert.deepEqual(loadConfig({ LLMS_DOCS_ALLOWED_HOSTS: 'Stripe.com, docs.x.com' }).allowedHosts, ['stripe.com', 'docs.x.com'])
  assert.throws(() => loadConfig({ LLMS_DOCS_TIMEOUT_MS: 'soon' }), /LLMS_DOCS_TIMEOUT_MS/)
  assert.throws(() => loadConfig({ LLMS_DOCS_ALLOW_PRIVATE_HOSTS: 'maybe' }), /true or false/)
  assert.throws(() => loadConfig({ LLMS_DOCS_LOG_LEVEL: 'loud' }), /LOG_LEVEL/)
  assert.throws(() => loadHttpConfig({ LLMS_DOCS_HTTP_PORT: '70000' }), /HTTP_PORT/)
})
