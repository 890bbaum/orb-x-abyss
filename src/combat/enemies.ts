import { FIELD, clamp } from '../engine/config'
import type { Body } from './collision'
import { Statuses } from './status'
import { balance } from '../progression/balance'
export const enemies = {
  imp: {
    name: 'Abyss Imp',
    hp: 17,
    speed: 22,
    contact: 8,
    xp: 5,
    radius: 20,
    height: 48,
    resist: 0,
    color: '#cb79ff',
  },
  eye: {
    name: 'Crimson Watcher',
    hp: 15,
    speed: 49,
    contact: 7,
    xp: 5,
    radius: 18,
    height: 33,
    resist: 0,
    color: '#ff395e',
  },
  ranger: {
    name: 'Bone Ranger',
    hp: 43,
    speed: 24,
    contact: 10,
    xp: 9,
    radius: 21,
    height: 52,
    resist: 0.15,
    color: '#ffaa44',
  },
  guardian: {
    name: 'Iron Guardian',
    hp: 90,
    speed: 16,
    contact: 13,
    xp: 13,
    radius: 26,
    height: 64,
    resist: 0.8,
    color: '#79baff',
  },
  king: {
    name: 'The Abyss King',
    hp: balance.bossHP,
    speed: 0,
    contact: 18,
    xp: 0,
    radius: 52,
    height: 126,
    resist: 1,
    color: '#f471ff',
  },
}
export type EnemyId = keyof typeof enemies
export class Enemy implements Body {
  age = 0
  flash = 0
  wind = 0
  status: Statuses
  get slow() {
    return this.status.get('slow')
  }
  get burn() {
    return this.status.get('burn')
  }
  knock = 0
  aim = 0
  phase = 1
  pattern = 0
  next: number
  maxHP: number
  hp: number
  radius: number
  speed: number
  y: number
  size: number
  constructor(
    public id: number,
    public kind: EnemyId,
    public x: number,
    y: number,
    wave: number,
    public elite = false,
  ) {
    this.status = new Statuses(kind)
    const c = enemies[kind],
      boss = kind === 'king'
    this.size = elite ? 1.31 : 1
    this.radius = c.radius * this.size
    this.hp = this.maxHP = boss
      ? c.hp
      : Math.round(c.hp * balance.hpCurve[wave - 1] * (elite ? 3.7 : 1))
    this.speed = c.speed * (1 + 0.045 * (wave - 1))
    this.next = boss ? 3.5 : 0.72 + (id % 4) * 0.24
    this.y = Math.max(y, FIELD.top + this.radius)
    this.x = clamp(x, FIELD.left + this.radius, FIELD.right - this.radius)
  }
}
export interface EnemyActions {
  wound: (amount: number) => void
  arrow: (enemy: Enemy, angle: number, speed: number, damage: number) => void
  warn: (e: Enemy) => void
  tick: Parameters<Statuses['step']>[2]
  boss: (e: Enemy, dt: number) => void
}
export function march(e: Enemy, dt: number, px: number, actions: EnemyActions) {
  if (e.hp <= 0) return
  e.age += dt
  e.flash = Math.max(e.flash - dt, 0)
  if (e.status.active.length) e.status.step(dt, e, actions.tick)
  if (e.hp <= 0 || e.status.has('freeze')) return
  if (e.kind === 'king') {
    actions.boss(e, dt)
    return
  }
  const rooted = e.status.has('root')
  const move = rooted ? 0 : e.speed * dt * (1 - e.slow)
  let advance = move
  if (!rooted && e.kind === 'eye') {
    e.x += Math.cos(e.age * 2.7 + e.id) * dt * 86 + clamp(px - e.x, -100, 100) * 0.18 * dt
    advance *= 1 + 0.26 * Math.sin(e.age * 3)
  }
  const ranged = e.kind === 'ranger' || e.elite
  if (ranged && e.y > 81 && e.y < 570) {
    e.next -= dt
    if (e.wind > 0) {
      advance = 0
      e.wind = Math.max(0, e.wind - dt)
      if (!e.wind) {
        actions.arrow(e, e.aim, 232, 9)
        if (e.elite) for (const d of [-0.22, 0.22]) actions.arrow(e, e.aim + d, 215, 8)
        e.next = e.elite ? 3.4 : 4.65
      }
    } else if (e.next <= 0) {
      e.wind = 1.05
      e.aim = Math.atan2(px - e.x, FIELD.playerY - e.y)
      actions.warn(e)
    }
  }
  if (e.y >= 570) e.wind = 0
  if (!rooted && e.y > 540) e.x += clamp(px - e.x, -65, 65) * dt * 0.48
  e.x = clamp(e.x, FIELD.left + e.radius, FIELD.right - e.radius)
  e.y = Math.max(FIELD.top + e.radius, e.y + advance - e.knock * dt)
  e.knock *= Math.exp(-dt * 9)
  if (
    e.y + e.radius >= FIELD.breach ||
    (e.x - px) ** 2 + (e.y - FIELD.playerY) ** 2 < (e.radius + 17) ** 2
  ) {
    actions.wound(enemies[e.kind].contact * (e.elite ? 2 : 1))
    e.hp = 0
  }
}
