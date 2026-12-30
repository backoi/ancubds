export function makeRng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    float: (min: number, max: number, digits = 1) => {
      const v = next() * (max - min) + min
      const p = 10 ** digits
      return Math.round(v * p) / p
    },
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    sample: <T>(arr: readonly T[], n: number): T[] => {
      const copy = [...arr]
      const out: T[] = []
      for (let i = 0; i < n && copy.length; i++) {
        out.push(...copy.splice(Math.floor(next() * copy.length), 1))
      }
      return out
    },
    chance: (p: number) => next() < p,
  }
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}
