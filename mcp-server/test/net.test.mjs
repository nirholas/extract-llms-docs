import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { loadConfig } from '../dist/config.js'
import { assertUrlAllowed, isPrivateAddress, safeFetch } from '../dist/net.js'
import { startSite } from './fixture.mjs'

const strict = loadConfig({})
const local = loadConfig({ LLMS_DOCS_ALLOW_PRIVATE_HOSTS: 'true', LLMS_DOCS_TIMEOUT_MS: '500', LLMS_DOCS_MAX_BYTES: '100000' })
let site
before(async () => {
  site = await startSite()
})
after(() => site.close())

test('private, reserved and embedded addresses are recognized', () => {
  for (const address of [
    '127.0.0.1', '10.1.2.3', '172.31.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '255.255.255.255',
    '::1', '::', 'fe80::1', 'fe80::1%eth0', 'fd00::1', '::ffff:127.0.0.1', '::ffff:a00:1', '64:ff9b::7f00:1', '2002:7f00:1::', 'not-an-ip',
  ]) {
    assert.equal(isPrivateAddress(address), true, address)
  }
  for (const address of ['1.1.1.1', '172.32.0.1', '2606:4700:4700::1111', '::ffff:1.1.1.1', '64:ff9b::101:101']) {
    assert.equal(isPrivateAddress(address), false, address)
  }
})

test('refuses internal targets however they are written', async () => {
  for (const target of [
    'http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://017700000001/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/',
    'http://169.254.169.254/latest/meta-data/', 'http://localhost/',
  ]) {
    await assert.rejects(safeFetch(target, strict), /private or reserved/, target)
  }
  await assert.rejects(safeFetch('http://127.0.0.1:1/', strict), /private or reserved/)
  assert.equal(site.requests.length, 0)
})

test('refuses other schemes, credentials and hosts off the allowlist', () => {
  assert.throws(() => assertUrlAllowed(new URL('ftp://example.com/'), strict), /Only http/)
  assert.throws(() => assertUrlAllowed(new URL('https://u:p@example.com/'), strict), /credentials/)
  const limited = { allowPrivateHosts: false, allowedHosts: ['stripe.com'] }
  assertUrlAllowed(new URL('https://docs.stripe.com/'), limited)
  assert.throws(() => assertUrlAllowed(new URL('https://notstripe.com/'), limited), /allowed hosts/)
  assert.throws(() => assertUrlAllowed(new URL('https://stripe.com.evil.test/'), limited), /allowed hosts/)
})

test('redirects are checked and limited', async () => {
  await assert.rejects(safeFetch(`${site.url}/to-file.txt`, local), /Only http/)
  await assert.rejects(safeFetch(`${site.url}/loop.txt`, local), /redirected more than/)
})

test('the size limit counts decompressed bytes', async () => {
  await assert.rejects(safeFetch(`${site.url}/bomb.txt`, local), /larger than/)
})

test('slow and broken responses fail instead of hanging', async () => {
  await assert.rejects(safeFetch(`${site.url}/hang.txt`, local), /did not answer within 500 ms/)
  await assert.rejects(safeFetch(`${site.url}/cut.txt`, local), /closed the connection early|ECONNRESET/)
  await assert.rejects(safeFetch(`${site.url}/hang.txt`, local, { signal: AbortSignal.timeout(50) }), /cancelled/)
})

test('peeking stops early and reports the declared size', async () => {
  const response = await safeFetch(`${site.url}/llms.txt`, local, { peekBytes: 10 })
  assert.equal(response.body.length, 10)
  assert.equal(response.complete, false)
  assert.ok(response.size > 10)
})
