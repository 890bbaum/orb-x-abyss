import type { OrbId } from './orbs'
import type { Enemy } from './enemies'
type Rule = {
  duration: number
  strength: number
  limit: number
  refresh: 'reset' | 'extend' | 'separate'
  interval: number
  boss: number
  color: string
}
const rule = (
  duration: number,
  strength: number,
  limit: number,
  refresh: Rule['refresh'],
  interval: number,
  boss: number,
  color: string,
): Rule => ({ duration, strength, limit, refresh, interval, boss, color })
export const effects = {
  burn: rule(2, 0.25, 1, 'reset', 0.5, 1, '#ff823e'),
  poison: rule(3, 0.18, 5, 'separate', 0.5, 1, '#93ff62'),
  slow: rule(2.5, 0.5, 1, 'reset', 0, 0, '#85eeff'),
  freeze: rule(0.9, 1, 1, 'reset', 0, 0, '#d7fbff'),
  wet: rule(4, 0.08, 1, 'reset', 0, 0.6, '#448aff'),
  root: rule(1.05, 1, 1, 'reset', 0, 0, '#5aff97'),
  mark: rule(3, 0.12, 1, 'extend', 0, 0.8, '#ce96ff'),
  vulnerability: rule(2.6, 0.12, 1, 'reset', 0, 0.65, '#ef8eff'),
  frost: rule(4, 1, 3, 'separate', 0, 0, '#a4efff'),
  plasma: rule(1.5, 0.16, 1, 'reset', 0.25, 1, '#ff5fd8'),
}
export type Status = keyof typeof effects
interface Stack {
  key: Status
  time: number
  power: number
  tick: number
  source: OrbId
  id: number
}
export class Statuses {
  active: Stack[] = []
  constructor(private kind: Enemy['kind']) {}
  has(key: Status) {
    return this.active.some((s) => s.key === key)
  }
  get(key: Status) {
    return this.active.find((s) => s.key === key)?.power ?? 0
  }
  add(key: Status, source: OrbId, id: number, base = 1, potency = 1) {
    const rule = effects[key],
      boss = this.kind === 'king'
    if (boss && !rule.boss) return false
    const resistance = this.kind === 'guardian' && ['root', 'freeze', 'slow'].includes(key) ? 0.55 : 1
    const duration = rule.duration * resistance * (rule.interval ? 1 : Math.min(1.7, potency))
    const power = rule.strength * base * (boss ? rule.boss : 1)
    let oldest: Stack | undefined,
      count = 0
    for (const s of this.active)
      if (s.key === key) {
        count++
        if (!oldest || s.time < oldest.time) oldest = s
      }
    if (oldest && count >= rule.limit) {
      oldest.time =
        rule.refresh === 'extend' ? Math.min(duration * 2, oldest.time + duration) : duration
      oldest.source = source
      oldest.id = id
      oldest.power = power
    } else this.active.push({ key, source, id, power, time: duration, tick: rule.interval })
    return true
  }
  chill(source: OrbId, id: number, threshold: number, potency: number) {
    this.add('slow', source, id, 1, potency)
    this.add('frost', source, id)
    if (this.active.filter((s) => s.key === 'frost').length >= threshold) {
      this.active = this.active.filter((s) => s.key !== 'frost')
      this.add('freeze', source, id, 1, potency)
    }
  }
  step(dt: number, e: Enemy, tick: (e: Enemy, power: number, kind: OrbId, id: number) => void) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const s = this.active[i],
        step = effects[s.key].interval
      if (step) {
        s.tick -= Math.min(s.time, dt)
        while (s.tick <= 1e-8 && e.hp > 0) {
          s.tick += step
          tick(e, s.power, s.source, s.id)
        }
      }
      s.time -= dt
      if (s.time <= 1e-8) this.active.splice(i, 1)
    }
  }
}
