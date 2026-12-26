import type { Point } from '../engine/config'
import { Pool } from '../engine/pool'
interface Shard extends Point {
  value: number
  age: number
  vx: number
  vy: number
}
export class Pickups extends Pool<Shard> {
  constructor() {
    super(160, () => ({}) as Shard)
  }
  drop(x: number, y: number, value: number) {
    const s = this.take()
    if (s) Object.assign(s, { x, y, value, age: 0, vx: Math.sin(x) * 45, vy: -52 })
    else this.active[0].value += value
  }
  step(dt: number, player: Point & { radiusBonus?: number }) {
    let gained = 0
    for (let i = this.active.length - 1; i >= 0; i--) {
      const s = this.active[i]
      s.age += dt
      const x = player.x - s.x,
        y = player.y - s.y,
        len = Math.hypot(x, y)
      if (len <= 24 || s.age > 3) {
        gained += s.value
        this.release(i)
        continue
      }
      if (s.age > 0.36 || len < (player.radiusBonus ?? 125)) {
        const speed = Math.min(1100, 300 + s.age * 510)
        s.vx = (x / len) * speed
        s.vy = (y / len) * speed
      } else s.vy += dt * 240
      s.x += s.vx * dt
      s.y += s.vy * dt
    }
    return gained
  }
}
