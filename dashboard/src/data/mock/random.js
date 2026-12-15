// Angka acak dengan seed tetap (mulberry32): data contoh selalu sama setiap kali di-reset.
export function seededRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const pick = (rng, list) => list[Math.floor(rng() * list.length)]
export const between = (rng, min, max) => min + rng() * (max - min)

export const MIN = 60 * 1000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR
