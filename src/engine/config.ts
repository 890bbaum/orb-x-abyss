export const FIELD = {
  w: 600,
  h: 800,
  left: 36,
  right: 564,
  top: 37,
  floor: 764,
  playerY: 707,
  launch: 678,
  breach: 743,
}
export const STEP = 1 / 120
export const LIMIT = { shots: 512, mobs: 72, particles: 480, texts: 70, maxFrame: 0.12 }
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export interface Point {
  x: number
  y: number
}
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export const clock = (secs: number) =>
  [Math.floor(secs / 60), Math.floor(secs % 60)].map((n) => String(n).padStart(2, '0')).join(':')
export class FixedClock {
  private debt = 0
  tick(dt: number, update: () => void) {
    this.debt += clamp(dt, 0, LIMIT.maxFrame)
    while (this.debt + 1e-10 >= STEP) {
      this.debt -= STEP
      update()
    }
  }
  clear() {
    this.debt = 0
  }
}
