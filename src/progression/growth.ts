import type { Player } from '../combat/player'
import { balance, roll, weighted, type RNG } from './balance'
type Style = 'flat' | 'mult' | 'points'
interface Rule {
  title: string
  mode: Style
  min: number
  max: number
  weight: number
  cap: number
}
const rule = (
  title: string,
  mode: Style,
  min: number,
  max: number,
  weight: number,
  cap: number,
): Rule => ({ title, mode, min, max, weight, cap })
export const rules = {
  maxHP: rule('Max HP', 'flat', 2, 8, 15, 500),
  damage: rule('Damage', 'mult', 1, 5, 21, 48),
  rate: rule('Attack speed', 'mult', 0.5, 3, 15, 4.2),
  movement: rule('Movement', 'mult', 0.5, 2, 6, 365),
  bonusSpeed: rule('Orb speed', 'mult', 1, 4, 9, 1.9),
  crit: rule('Critical chance', 'points', 0.2, 1, 10, 0.65),
  critPower: rule('Critical damage', 'points', 1, 5, 8, 3.5),
  luck: rule('Luck', 'flat', 1, 2, 7, 90),
  xpGain: rule('XP gain', 'points', 1, 3, 6, 1.6),
  goldGain: rule('Gold gain', 'points', 1, 3, 5, 2),
  radiusBonus: rule('Pickup range', 'flat', 10, 35, 4, 430),
  push: rule('Knockback', 'mult', 2, 7, 6, 2),
  bonusBounce: rule('Bounces', 'flat', 1, 1, 2, 6),
  multishot: rule('Multishot', 'flat', 1, 1, 0.65, 3),
  armor: rule('Armor', 'flat', 1, 2, 4, 28),
  regen: rule('HP per second', 'flat', 0.04, 0.12, 3, 0.8),
}
export type Stat = keyof typeof rules
export const statKeys = Object.keys(rules) as Stat[]
export const eligible = (p: Player, k: Stat) => p[k] < rules[k].cap - 1e-6
export const format = (k: Stat, v: number) =>
  rules[k].mode === 'points'
    ? +(v * 100).toFixed(2) + '%'
    : k === 'bonusSpeed' || k === 'push'
      ? +v.toFixed(3) + '×'
      : String(+v.toFixed(2))
export function amountText(k: Stat, n: number) {
  const mode = rules[k].mode
  return mode === 'mult'
    ? '×' + +(1 + n / 100).toFixed(4)
    : '+' + +n.toFixed(2) + (mode === 'points' ? ' pp' : '')
}
export function improve(p: Player, k: Stat, amount: number) {
  const r = rules[k],
    before = p[k]
  const raw =
    r.mode === 'mult' ? before * (1 + amount / 100) : before + amount / (r.mode === 'points' ? 100 : 1)
  let after = Math.min(r.cap, raw)
  if (r.mode === 'flat' && k !== 'regen') after = Math.round(after)
  p[k] = after
  if (k === 'maxHP') p.hp += after - before
  return { key: k, before, after }
}
export type Change = ReturnType<typeof improve>
export function grow(p: Player, rng: RNG, dry: number) {
  const rarity = roll(rng, p.luck, dry),
    budget = 3 * balance.budget[rarity]
  const changes: Change[] = []
  // Spend three to fifteen growth units. Guarantee an offensive roll first.
  const count = Math.ceil(budget)
  for (let i = 0; i < count; i++) {
    let pool = statKeys.filter((k) => eligible(p, k) && !changes.some((c) => c.key === k))
    if (!pool.length) pool = statKeys.filter((k) => eligible(p, k))
    if (!pool.length) break
    const core = pool.filter((k) => ['rate', 'damage', 'crit', 'critPower'].includes(k))
    if (i === 0 && core.length) pool = core
    const k =
        pool[
          weighted(
            rng,
            pool.map((k) => rules[k].weight),
          )
        ],
      r = rules[k]
    const value = r.min + (r.max - r.min) * rng()
    const n = Math.max(r.min, (value * budget) / count)
    const change = improve(p, k, n),
      old = changes.find((c) => c.key === k)
    if (old) old.after = change.after
    else changes.push(change)
  }
  return { rarity, budget, changes, dry: rarity < 2 ? dry + 1 : 0 }
}
