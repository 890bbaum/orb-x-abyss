import { LIMIT, type Point } from '../engine/config'
import { Pool } from '../engine/pool'
import { type Body, contact, confine, firstContact, reflect } from './collision'
import type { OrbId, Effect } from './orbs'
export interface ShotSpec {
  source: number
  critical: number
  potency: number
  child: boolean
  kind: OrbId
  damage: number
  speed: number
  radius: number
  bounces: number
  life: number
  crit: number
  pierce: number
  knock: number
  effect: Effect
  element: string
  owner: 'keeper' | 'abyss'
}
export interface Shot extends Point, ShotSpec {
  vx: number
  vy: number
  locks: Map<number, number>
  trail: Float32Array
  cursor: number
  impacts: number
  rebounds: number
}
export interface PhysicsHooks {
  impact: (p: Shot, b: Body) => void
  wall: (p: Shot) => void
  returned: (p: Shot) => void
}
export class Projectiles extends Pool<Shot> {
  private hit = contact()
  constructor() {
    super(LIMIT.shots, () => ({ locks: new Map(), trail: new Float32Array(24) }) as Shot)
  }
  fire(spec: ShotSpec, x: number, y: number, angle: number) {
    if (
      !Number.isFinite(x + y + angle + spec.speed + spec.life + spec.radius) ||
      spec.speed <= 0 ||
      spec.radius <= 0 ||
      spec.radius > 100 ||
      spec.life <= 0
    )
      return
    const p = this.take()
    if (!p) return
    Object.assign(p, spec)
    p.x = x
    p.y = y
    p.vx = spec.speed * Math.sin(angle)
    p.vy = -spec.speed * Math.cos(angle)
    confine(p, p.radius)
    p.locks.clear()
    p.cursor = 0
    p.impacts = 0
    p.rebounds = 0
    for (let i = 0; i < p.trail.length; i += 2) {
      p.trail[i] = p.x
      p.trail[i + 1] = p.y
    }
    return p
  }
  step(dt: number, targets: readonly Body[], hooks: PhysicsHooks) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]
      if (!this.advance(p, dt, targets, hooks)) this.release(i)
    }
  }
  private advance(p: Shot, dt: number, targets: readonly Body[], hooks: PhysicsHooks) {
    if (!Number.isFinite(p.x + p.y + p.vx + p.vy + p.life)) return false
    p.trail[p.cursor] = p.x
    p.trail[p.cursor + 1] = p.y
    p.cursor = (p.cursor + 2) % p.trail.length
    if (p.locks.size)
      for (const [id, ttl] of p.locks) {
        if (ttl > dt) {
          p.locks.set(id, ttl - dt)
          continue
        }
        const b = targets.find((b) => b.id === id)
        if (!b || b.hp <= 0 || (p.x - b.x) ** 2 + (p.y - b.y) ** 2 > (p.radius + b.radius + 0.2) ** 2)
          p.locks.delete(id)
      }
    let time = Math.min(p.life, dt)
    p.life -= dt
    const h = this.hit
    // Resolve multiple contacts in one tick. Retire a degenerate contact storm.
    for (let n = 0; time > 1e-9; n++) {
      if (n === 12) return false
      const found = firstContact(p, p.vx, p.vy, p.radius, time, targets, p.locks, h)
      const t = found ? h.t : time
      p.x += t * p.vx
      p.y += t * p.vy
      time -= t
      if (!found) break
      if (h.exit) {
        hooks.returned(p)
        return false
      }
      if (h.body) {
        p.locks.set(h.body.id, 0.02)
        p.impacts++
        hooks.impact(p, h.body)
        if (p.pierce > 0) {
          p.pierce--
          continue
        }
      } else hooks.wall(p)
      if (p.bounces-- <= 0) return false
      p.rebounds++
      reflect(p, h)
      p.x += 0.025 * h.nx
      p.y += 0.025 * h.ny
      confine(p, p.radius)
    }
    return p.life > 0
  }
}
