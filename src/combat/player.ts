import { characters, type Hero } from './characters'
import { FIELD, clamp } from '../engine/config'
import { aimAt, type Control } from '../engine/input'
export class Player {
  x = 300
  y = FIELD.playerY
  id = 0
  radius = 17
  angle = 0
  cooldown = 0
  invulnerable = 0
  stride = 0
  moving = 0
  cast = 0
  charge = 0
  luck = 0
  xpGain = 1
  goldGain = 1
  radiusBonus = 125
  push = 1
  multishot = 0
  armor = 0
  regen = 0
  gold = 0
  bloodReady = 0
  pattern: 'spread' | 'focus' = 'spread'
  hp: number
  maxHP: number
  damage: number
  rate: number
  movement: number
  crit: number
  critPower: number
  bonusSpeed = 1
  bonusBounce = 0
  constructor(public hero: Hero = 'keeper') {
    const c = characters[hero]
    this.maxHP = this.hp = c.hp
    this.damage = c.damage
    this.rate = c.rate
    this.movement = c.movement
    this.luck = c.luck
    this.crit = c.crit
    this.critPower = c.criticalPower
  }
  update(dt: number, s: Control) {
    this.x = clamp(this.x + s.move * dt * this.movement, FIELD.left + 24, FIELD.right - 24)
    if (this.hp > 0) this.hp = Math.min(this.maxHP, this.hp + this.regen * dt)
    this.bloodReady = Math.max(0, this.bloodReady - dt)
    if (s.pointer) s.angle = aimAt(this.x, s.aimX, s.aimY)
    this.angle = s.angle
    this.moving = s.move
    this.stride += dt * Math.abs(s.move) * 15
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    this.cast = Math.max(0, this.cast - dt)
    this.cooldown = Math.max(0, this.cooldown - dt - 1e-12)
    if (this.cooldown === 0 && (s.auto || s.fire)) {
      this.cooldown = 1 / this.rate
      this.cast = 0.14
      return true
    }
    return false
  }
}
