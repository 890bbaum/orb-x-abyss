import { FIELD, clamp } from '../engine/config'
import { Enemy } from './enemies'
export type Attack = 'fan' | 'summon' | 'rift'
const cycles: Attack[][] = [
  ['fan', 'rift', 'fan', 'summon'],
  ['rift', 'fan', 'summon', 'fan', 'rift', 'fan'],
]
export interface ThroneActions {
  fan: (e: Enemy, angle: number, speed: number, damage: number) => void
  add: (x: number, y: number) => void
  strike: (x: number) => void
  cue: (transition: boolean) => void
}
export class Throne {
  attack: Attack = 'fan'
  targets: number[] = []
  span = 1
  update(e: Enemy, dt: number, px: number, actions: ThroneActions) {
    if (e.phase === 1 && e.hp <= e.maxHP / 2) {
      e.phase = 2
      e.pattern = 0
      e.wind = 0
      e.next = 1.3
      this.targets = []
      actions.cue(true)
    }
    const enraged = e.phase === 2
    if (!e.wind) {
      const t = e.age
      e.y = 91 + Math.min(1, t / 1.65) * 79 + Math.sin(t * 1.4) * 12
      const desired = 300 + Math.sin(t * (enraged ? 0.93 : 0.61)) * (enraged ? 161 : 127)
      e.x += clamp(desired - e.x, -dt * 125, dt * 125)
      e.next -= dt
      if (e.next > 0) return
      const cycle = cycles[e.phase - 1]
      this.attack = cycle[e.pattern++ % cycle.length]
      this.span = e.wind = enraged ? 0.98 : 1.28
      this.targets = []
      switch (this.attack) {
        case 'fan': {
          e.aim = Math.atan2(px - e.x, FIELD.playerY - e.y)
          const half = enraged ? 3 : 2
          for (let i = -half; i <= half; i++) this.targets.push(e.aim + i * (enraged ? 0.19 : 0.24))
          break
        }
        case 'rift':
          this.targets.push(px)
          if (enraged) this.targets.push(px > 300 ? px - 175 : px + 175)
          break
        case 'summon':
          this.targets = enraged ? [104, 235, 365, 496] : [128, 300, 472]
      }
      actions.cue(false)
      return
    }
    e.wind = Math.max(0, e.wind - dt)
    if (e.wind > 0) return
    for (const n of this.targets) {
      if (this.attack === 'fan') actions.fan(e, n, enraged ? 275 : 215, 12)
      else if (this.attack === 'rift') actions.strike(n)
      else actions.add(n, 265)
    }
    e.next = enraged ? 1.12 : 1.76
  }
}
