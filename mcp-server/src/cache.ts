export interface CacheOptions<V> {
  ttlMs: number
  maxEntries: number
  maxWeight: number
  weigh(value: V): number
  now?(): number
}

interface Entry<V> {
  value: V
  weight: number
  expires: number
}

/** Least-recently-used cache with a time limit, an entry limit and a size limit. */
export class LruCache<V> {
  readonly #entries = new Map<string, Entry<V>>()
  readonly #options: CacheOptions<V>
  readonly #now: () => number
  #weight = 0

  constructor(options: CacheOptions<V>) {
    this.#options = options
    this.#now = options.now ?? Date.now
  }

  get(key: string): V | undefined {
    const entry = this.#entries.get(key)
    if (!entry) return undefined
    if (entry.expires <= this.#now()) {
      this.delete(key)
      return undefined
    }
    this.#entries.delete(key)
    this.#entries.set(key, entry)
    return entry.value
  }

  set(key: string, value: V): void {
    this.delete(key)
    const weight = this.#options.weigh(value)
    if (this.#options.ttlMs <= 0 || weight > this.#options.maxWeight) return
    this.#entries.set(key, { value, weight, expires: this.#now() + this.#options.ttlMs })
    this.#weight += weight
    for (const oldest of this.#entries.keys()) {
      if (this.#entries.size <= this.#options.maxEntries && this.#weight <= this.#options.maxWeight) break
      this.delete(oldest)
    }
  }

  delete(key: string): void {
    const entry = this.#entries.get(key)
    if (!entry) return
    this.#entries.delete(key)
    this.#weight -= entry.weight
  }

  /** Live values, oldest first. Does not change their order. */
  values(): V[] {
    const now = this.#now()
    return [...this.#entries.values()].filter((entry) => entry.expires > now).map((entry) => entry.value)
  }
}
