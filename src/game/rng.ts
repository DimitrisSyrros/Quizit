/**
 * mulberry32 seeded PRNG, expressed as a pure step function so the
 * generator state can live in plain-JSON game state.
 */
export function rngStep(state: number): [value: number, next: number] {
  const next = (state + 0x6d2b79f5) | 0
  let t = next
  t = Math.imul(t ^ (t >>> 15), 1 | t)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}

export function seedRng(seed: number): number {
  return seed | 0
}

/** Small mutable wrapper for use inside a single pure function call. */
export class Rng {
  state: number
  constructor(state: number) {
    this.state = state
  }
  next(): number {
    const [v, s] = rngStep(this.state)
    this.state = s
    return v
  }
  int(n: number): number {
    return Math.floor(this.next() * n)
  }
  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }
  shuffle<T>(items: readonly T[]): T[] {
    const a = items.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  sample<T>(items: readonly T[], n: number): T[] {
    return this.shuffle(items).slice(0, n)
  }
}
