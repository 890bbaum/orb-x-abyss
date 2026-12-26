import { Pool } from '../engine/pool'
import { LIMIT, clamp } from '../engine/config'
import type { Feedback, Sound } from '../engine/events'
import type { Settings } from '../progression/save'
interface Speck {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  t: number
}
interface Label {
  x: number
  y: number
  value: string
  color: string
  loud: boolean
  t: number
}
interface Bolt {
  x: number
  y: number
  tx: number
  ty: number
  color: string
  t: number
}
export class Effects implements Feedback {
  private bits = new Pool<Speck>(LIMIT.particles, () => ({}) as Speck)
  private labels = new Pool<Label>(LIMIT.texts, () => ({}) as Label)
  private lines = new Pool<Bolt>(22, () => ({}) as Bolt)
  rng = Math.random
  private remaining = 0
  force = 0
  constructor(
    private prefs: Settings,
    public sound: (cue: Sound) => void,
    private notice: HTMLElement,
  ) {}
  reset() {
    this.bits.clear()
    this.labels.clear()
    this.lines.clear()
    this.force = 0
    this.notice.hidden = true
  }
  banner(title: string, sub: string) {
    this.notice.innerHTML = '<small>' + sub + '</small><h2>' + title + '</h2>'
    this.notice.hidden = false
    this.notice.style.animation = 'none'
    void this.notice.offsetWidth
    this.notice.style.animation = ''
    this.remaining = 1.75
  }
  burst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < Math.round((count * this.prefs.particles) / 100); i++) {
      const b = this.bits.take()
      if (!b) break
      const angle = this.rng() * Math.PI * 2,
        speed = 30 + this.rng() * (count < 10 ? 110 : 220)
      b.x = x
      b.y = y
      b.color = color
      b.vx = Math.cos(angle) * speed
      b.vy = Math.sin(angle) * speed
      b.size = 1 + this.rng() * 3
      b.t = 0.14 + this.rng() * 0.32
    }
  }
  text(x: number, y: number, value: string, color: string, loud = false) {
    if (!this.prefs.numbers && value !== 'ECHO') return
    // Separate damage from near-simultaneous impacts, especially at the crown.
    let tx = clamp(x + this.rng() * 14 - 7, 50, 550)
    for (let i = 0; i < 5; i++) {
      let overlaps = false
      for (const other of this.labels.active) {
        if (
          Math.abs(tx - other.x) < (other.loud || loud ? 46 : 28) &&
          Math.abs(Math.max(y, 70) - other.y) < 19
        ) {
          overlaps = true
          break
        }
      }
      if (!overlaps) break
      tx = clamp(x + (i % 2 === 0 ? 1 : -1) * Math.ceil((i + 1) / 2) * 33, 45, 555)
    }
    const label = this.labels.take()
    if (label)
      Object.assign(label, { x: tx, y: Math.max(y, 70), value, color, loud, t: loud ? 0.8 : 0.52 })
  }
  bolt(x: number, y: number, tx: number, ty: number, color: string) {
    const bolt = this.lines.take()
    if (bolt) Object.assign(bolt, { x, y, tx, ty, color, t: 0.22 })
  }
  shake(strength: number) {
    this.force = this.prefs.reduced ? 0 : Math.max(this.force, (strength * this.prefs.shake) / 100)
  }
  draw(c: CanvasRenderingContext2D, dt: number) {
    this.force = Math.max(0, this.force - dt * 18)
    this.remaining -= dt
    if (this.remaining <= 0 && !this.notice.hidden) this.notice.hidden = true
    for (let i = this.bits.active.length - 1; i >= 0; i--) {
      const b = this.bits.active[i]
      b.t -= dt
      if (b.t <= 0) {
        this.bits.release(i)
        continue
      }
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vy += dt * 175
      c.fillStyle = b.color
      c.globalAlpha = Math.min(1, b.t * 5)
      c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size)
    }
    for (let i = this.lines.active.length - 1; i >= 0; i--) {
      const b = this.lines.active[i]
      b.t -= dt
      if (b.t <= 0) {
        this.lines.release(i)
        continue
      }
      c.beginPath()
      c.moveTo(b.x, b.y)
      for (let j = 1; j < 10; j++)
        c.lineTo(
          b.x + ((b.tx - b.x) * j) / 10 + this.rng() * 14 - 7,
          b.y + ((b.ty - b.y) * j) / 10 + this.rng() * 14 - 7,
        )
      c.lineTo(b.tx, b.ty)
      c.globalAlpha = b.t * 3
      c.lineWidth = 9
      c.strokeStyle = b.color
      c.stroke()
      c.strokeStyle = 'white'
      c.lineWidth = 2
      c.stroke()
    }
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 4
    c.strokeStyle = '#09071b'
    for (let i = this.labels.active.length - 1; i >= 0; i--) {
      const b = this.labels.active[i]
      b.t -= dt
      if (b.t <= 0) {
        this.labels.release(i)
        continue
      }
      b.y -= dt * 65
      c.globalAlpha = Math.min(1, b.t * 5)
      c.font = b.loud ? 'bold 25px Barlow,sans-serif' : 'bold 17px Barlow,sans-serif'
      c.fillStyle = b.color
      c.strokeText(b.value, b.x, b.y)
      c.fillText(b.value, b.x, b.y)
    }
    c.globalAlpha = 1
  }
}
