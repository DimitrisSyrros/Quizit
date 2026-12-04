import { Rng } from './rng'

export interface DrawResult {
  drawn: string[]
  /** Updated seen list for the category's current cycle. */
  seen: string[]
}

/**
 * Shuffle-bag draw: pick `n` ids from those not yet seen. When fewer than `n`
 * remain, take them all, start a new cycle with the rest of the category
 * (minus those just taken) and draw the remainder from it.
 */
export function drawFromBag(all: readonly string[], seen: readonly string[], n: number, rng: Rng): DrawResult {
  const seenSet = new Set(seen)
  const bag = all.filter((id) => !seenSet.has(id))
  if (bag.length >= n) {
    const drawn = rng.sample(bag, n)
    return { drawn, seen: [...seen, ...drawn] }
  }
  const leftover = new Set(bag)
  const refill = all.filter((id) => !leftover.has(id))
  const extra = rng.sample(refill, Math.min(n - bag.length, refill.length))
  const drawn = rng.shuffle([...bag, ...extra])
  return { drawn, seen: extra }
}
