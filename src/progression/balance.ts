import { random, clamp } from '../engine/config'
export type RNG = () => number
export function streams(seed: number) {
  // Hash the stream index into the seed before creating independent deterministic generators.
  function at(index: number) {
    let s = (seed ^ Math.imul(index, 0x9e3779b9)) >>> 0
    s = Math.imul(s ^ (s >>> 16), 0x7feb352d)
    s = Math.imul(s ^ (s >>> 15), 0x846ca68b)
    return random((s ^ (s >>> 16)) >>> 0)
  }
  return { combat: at(1), spawn: at(2), growth: at(3), cards: at(4), orbs: at(5), visual: at(6) }
}
export type Streams = ReturnType<typeof streams>
export const tiers = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'] as const
export const colors = ['#c3cadb', '#74efab', '#76bdff', '#cd92ff', '#ffd06a', '#ff5276']
export const balance = {
  rarity: [45, 27, 16, 8, 3.5, 0.5],
  budget: [1, 1.25, 1.6, 2.1, 3, 5],
  pityAfter: 4,
  orbPower: [1, 1.15, 1.35, 1.65, 2.1, 2.75],
  levels: [1, 1.2, 1.45, 1.75, 2.15],
  mods: [0, 1, 1, 2, 2, 3],
  quality: [
    [0, 39, 23],
    [40, 69, 46],
    [70, 89, 24],
    [90, 99, 6.5],
    [100, 100, 0.5],
  ],
  slots: [4, 8, 12, 16, 20, 24, 28],
  xp: { base: 26, linear: 7, quadratic: 0.22 },
  hpCurve: [1, 1.42, 2.2, 3.15, 4.4, 6.2, 8.5, 11, 14, 14],
  packs: [17, 19, 21, 22, 23, 24, 25, 26, 27, 1],
  bossHP: 43500,
  jackpot: 0.0035,
  hand: 5,
  reveals: 3,
  maxReplacements: 3,
  rerollCost: 125,
  resources: { reroll: 2, reveal: 1, extra: 1, double: 1, vision: 2, banish: 1 },
  pattern: { spread: 0.052, focus: 0.013 },
  maxChildren: 12,
}
export function probabilities(luck = 0, streak = 0) {
  const l = Number.isFinite(luck) ? Math.max(0, luck) : 0
  const boost = l / (l + 32) + clamp((streak - balance.pityAfter + 1) * 0.18, 0, 1.45)
  const w = balance.rarity.map((v, i) => v * (1 + boost * [0, 0.18, 1.35, 1.75, 2.05, 2.2][i]))
  const total = w.reduce((a, b) => a + b, 0)
  return w.map((v) => v / total)
}
export function weighted(rng: RNG, w: number[]) {
  let n = rng() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < w.length; i++) if ((n -= w[i]) < 0) return i
  return w.length - 1
}
export function roll(rng: RNG, luck = 0, streak = 0) {
  return weighted(rng, probabilities(luck, streak))
}
export function pick<T>(rng: RNG, pool: readonly T[]): T {
  return pool[Math.floor(rng() * pool.length)]
}
export function xpCost(level: number) {
  const x = balance.xp,
    n = level - 1
  return Math.round(x.base + x.linear * n + x.quadratic * n * n)
}
