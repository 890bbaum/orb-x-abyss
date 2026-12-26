import { orbIds, type OrbId } from './orbs'
import type { Enemy } from './enemies'
export function records() {
  return {
    kills: 0,
    damage: 0,
    received: 0,
    crits: 0,
    hits: 0,
    combo: 0,
    catches: 0,
    byOrb: Object.fromEntries(orbIds.map((k) => [k, 0])) as Record<OrbId, number>,
    byInstance: {} as Record<number, number>,
  }
}
export type Records = ReturnType<typeof records>
export function damage(target: Enemy, amount: number, kind: OrbId, stats: Records, crit = false) {
  if (target.hp <= 0) return 0
  const actual = Math.min(target.hp, Math.max(1, Math.round(amount)))
  target.hp -= actual
  target.flash = 0.095
  stats.damage += actual
  stats.byOrb[kind] += actual
  if (crit) stats.crits++
  if (target.hp === 0) stats.kills++
  return actual
}
export function impactPower(base: number, chance: number, multiplier: number, roll: number) {
  const crit = roll < chance
  return { crit, amount: Math.round(base * (crit ? multiplier : 1)) }
}
