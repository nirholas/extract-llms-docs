/**
 * Size limits for documentation downloaded from other sites.
 *
 * A few sites publish llms-full.txt files of 70 MB or more. A response holds several
 * copies of the text, so a file that size exhausts the 128 MB a Cloudflare Worker gets.
 */

/** Most documentation text one request may load, in bytes. */
export const MAX_DOCS_BYTES = 10 * 1024 * 1024

export interface ByteBudget {
  remaining: number
}

export function createByteBudget(bytes: number = MAX_DOCS_BYTES): ByteBudget {
  return { remaining: bytes }
}

/**
 * Read a response as text, charging its size to the budget.
 * Returns null, stops the download and refunds the budget if the body does not fit.
 */
export async function readTextWithin(response: Response, budget: ByteBudget): Promise<string | null> {
  const declared = Number(response.headers.get('content-length'))
  if (declared > budget.remaining) {
    await response.body?.cancel()
    return null
  }
  if (!response.body) return ''

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let used = 0

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()

      used += value.byteLength
      budget.remaining -= value.byteLength
      if (budget.remaining < 0) {
        budget.remaining += used
        await reader.cancel()
        return null
      }
      text += decoder.decode(value, { stream: true })
    }
  } catch (error) {
    budget.remaining += used
    throw error
  }
}

/** Error message for a site whose documentation is all over the limit. */
export function docsTooLargeMessage(host: string): string {
  return `The documentation published by ${host} is larger than the ${MAX_DOCS_BYTES / 1024 / 1024} MB limit`
}

/**
 * Read only the start of a response: enough to tell whether it is a documentation file.
 * `complete` is false if the rest of the body was left unread.
 */
export async function readTextStart(
  response: Response,
  maxBytes = 256 * 1024
): Promise<{ text: string; complete: boolean }> {
  if (!response.body) return { text: '', complete: true }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let used = 0

  while (used < maxBytes) {
    const { done, value } = await reader.read()
    if (done) return { text: text + decoder.decode(), complete: true }
    used += value.byteLength
    text += decoder.decode(value, { stream: true })
  }
  await reader.cancel()
  return { text, complete: false }
}
