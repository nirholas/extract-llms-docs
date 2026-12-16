import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { pipeline } from 'node:stream'
import zlib from 'node:zlib'
import type { Config } from './config.js'
import { DocsError, UnreachableError } from './errors.js'
import { USER_AGENT } from './version.js'

const MAX_REDIRECTS = 5

const blocked = new net.BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8], // this network
  ['10.0.0.0', 8],
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // link-local, cloud metadata
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24], // documentation
  ['192.168.0.0', 16],
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved, broadcast
] as const) {
  blocked.addSubnet(address, prefix, 'ipv4')
}
for (const [address, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b:1::', 48], // local-use NAT64
  ['100::', 64], // discard
  ['2001:db8::', 32], // documentation
  ['2002::', 16], // 6to4, can embed a private IPv4 address
  ['fc00::', 7], // unique local
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
] as const) {
  blocked.addSubnet(address, prefix, 'ipv6')
}

/** The IPv4 address inside a 64:ff9b::/96 (NAT64) address, or undefined. */
function nat64Target(address: string): string | undefined {
  const groups = new URL(`http://[${address}]`).hostname.slice(1, -1)
  const match = /^64:ff9b::(?:([0-9a-f]{1,4}):)?([0-9a-f]{1,4})$/.exec(groups)
  if (!match) return undefined
  const high = parseInt(match[1] ?? '0', 16)
  const low = parseInt(match[2]!, 16)
  return [high >> 8, high & 255, low >> 8, low & 255].join('.')
}

/** True for loopback, private, link-local, reserved and multicast addresses. */
export function isPrivateAddress(address: string): boolean {
  const family = net.isIP(address)
  if (family === 4) return blocked.check(address, 'ipv4')
  if (family === 6) {
    const bare = address.split('%')[0]!
    if (blocked.check(bare, 'ipv6')) return true
    const embedded = nat64Target(bare)
    return embedded !== undefined && blocked.check(embedded, 'ipv4')
  }
  return true
}

function hostAllowed(hostname: string, allowedHosts: string[]): boolean {
  return allowedHosts.length === 0 || allowedHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))
}

/** Throws unless the URL may be requested. Runs on the first URL and on every redirect. */
export function assertUrlAllowed(url: URL, config: Pick<Config, 'allowPrivateHosts' | 'allowedHosts'>): void {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new DocsError(`Only http and https URLs are supported, got ${url.protocol}//`)
  }
  if (url.username || url.password) {
    throw new DocsError('URLs with embedded credentials are not supported')
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!hostAllowed(hostname, config.allowedHosts)) {
    throw new DocsError(`${hostname} is not in this server's list of allowed hosts`)
  }
  if (!config.allowPrivateHosts && net.isIP(hostname) && isPrivateAddress(hostname)) {
    throw new DocsError(`${hostname} is a private or reserved address`)
  }
}

/**
 * DNS lookup that rejects names resolving to private addresses. It runs inside the
 * connection itself, so the address that is checked is the address that is used and a
 * second DNS answer cannot redirect the request (DNS rebinding).
 */
const publicLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '', 0)
    const first = addresses[0]
    if (!first || addresses.some((entry) => isPrivateAddress(entry.address))) {
      return callback(new DocsError(`${hostname} resolves to a private or reserved address`), '', 0)
    }
    if (options.all) return callback(null, addresses)
    callback(null, first.address, first.family)
  })
}

export interface FetchResult {
  url: string
  status: number
  contentType: string
  body: string
  /** False when peekBytes stopped the read early. */
  complete: boolean
  /** Uncompressed size in bytes, when known. */
  size?: number
}

export interface FetchOptions {
  /** Stop reading after this many bytes. Used for cheap existence checks. */
  peekBytes?: number
  signal?: AbortSignal
}

type Hop = { redirect: string } | { result: FetchResult }

function requestOnce(url: URL, config: Config, options: FetchOptions, signal: AbortSignal): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    const request = client.get(
      url,
      {
        signal,
        lookup: config.allowPrivateHosts ? undefined : publicLookup,
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/markdown, text/plain;q=0.9, */*;q=0.1',
          'accept-encoding': 'gzip, deflate, br',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0
        const location = response.headers.location
        if (status >= 300 && status < 400 && location) {
          response.destroy()
          return resolve({ redirect: location })
        }

        const contentType = response.headers['content-type'] ?? ''
        const encoding = (response.headers['content-encoding'] ?? 'identity').trim().toLowerCase()
        const declared = encoding === 'identity' ? Number(response.headers['content-length']) : NaN
        const finish = (body: Buffer, complete: boolean) =>
          resolve({
            result: {
              url: url.href,
              status,
              contentType,
              body: new TextDecoder().decode(body),
              complete,
              size: complete ? body.length : Number.isFinite(declared) ? declared : undefined,
            },
          })

        if (status < 200 || status >= 300) {
          response.destroy()
          return finish(Buffer.alloc(0), false)
        }

        let stream: NodeJS.ReadableStream = response
        const fail = (error: Error | null | undefined) => {
          if (error) reject(error)
        }
        if (encoding === 'gzip' || encoding === 'x-gzip' || encoding === 'deflate') {
          stream = pipeline(response, zlib.createUnzip(), fail)
        } else if (encoding === 'br') {
          stream = pipeline(response, zlib.createBrotliDecompress(), fail)
        } else if (encoding !== 'identity') {
          response.destroy()
          return reject(new DocsError(`${url.href} uses an unsupported content encoding (${encoding})`))
        }

        const chunks: Buffer[] = []
        let received = 0
        stream.on('data', (chunk: Buffer) => {
          chunks.push(chunk)
          received += chunk.length
          if (options.peekBytes !== undefined && received >= options.peekBytes) {
            finish(Buffer.concat(chunks).subarray(0, options.peekBytes), false)
            response.destroy()
          } else if (received > config.maxBytes) {
            // The limit counts decompressed bytes, so a small compressed body cannot expand past it.
            reject(new DocsError(`${url.href} is larger than the ${config.maxBytes} byte limit`))
            response.destroy()
          }
        })
        stream.on('end', () => finish(Buffer.concat(chunks), true))
        stream.on('error', reject)
        // A connection dropped mid-body emits no 'end'; without this the call would hang until the timeout.
        response.on('aborted', () => reject(new DocsError(`${url.href} closed the connection early`)))
      },
    )
    request.on('error', reject)
  })
}

/** GET with redirect, size, time and address limits. Resolves for any HTTP status. */
export async function safeFetch(target: string | URL, config: Config, options: FetchOptions = {}): Promise<FetchResult> {
  const timeout = AbortSignal.timeout(config.timeoutMs)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  let url = new URL(target)
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      assertUrlAllowed(url, config)
      const outcome = await requestOnce(url, config, options, signal)
      if ('result' in outcome) return outcome.result
      const next = new URL(outcome.redirect, url)
      if (url.protocol === 'https:' && next.protocol === 'http:') {
        throw new DocsError(`${url.href} redirects from https to http, which is not followed`)
      }
      url = next
    }
    throw new DocsError(`${target} redirected more than ${MAX_REDIRECTS} times`)
  } catch (error) {
    if (error instanceof DocsError) throw error
    if (timeout.aborted) throw new UnreachableError(`${url.host} did not answer within ${config.timeoutMs} ms`)
    if (options.signal?.aborted) throw new DocsError('The request was cancelled')
    const code = (error as NodeJS.ErrnoException).code
    throw new UnreachableError(`Could not fetch ${url.href}: ${code ?? (error as Error).message}`)
  }
}

/** Sites often answer unknown paths with an HTML page and status 200. That is not an llms.txt. */
export function looksLikeHtml(body: string): boolean {
  return /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:!doctype|html|head|body)\b/i.test(body.slice(0, 4096))
}
