import { FIELD, clamp, type Point } from '../engine/config'
export interface Body extends Point {
  radius: number
  id: number
  hp: number
}
export interface Contact {
  t: number
  nx: number
  ny: number
  body: Body | null
  exit: boolean
}
export const contact = (): Contact => ({ t: Infinity, nx: 0, ny: 0, body: null, exit: false })
// p(t) = p0 + velocity * t. Test the first entering root on the expanded target.
export function sweepCircle(p: Point, vx: number, vy: number, radius: number, b: Body) {
  const x = p.x - b.x,
    y = p.y - b.y,
    R = b.radius + radius
  const proj = x * vx + y * vy
  if (proj >= 0) return Infinity
  const c = x * x + y * y - R * R
  if (c <= 0) return 0
  const a = vx * vx + vy * vy,
    disc = proj * proj - a * c
  return disc <= 0 ? Infinity : c / (-proj + Math.sqrt(disc))
}
export function firstContact(
  p: Point,
  vx: number,
  vy: number,
  r: number,
  time: number,
  targets: readonly Body[],
  locks: ReadonlyMap<number, number> | null,
  out: Contact,
) {
  const tx = vx === 0 ? Infinity : ((vx > 0 ? FIELD.right - r : FIELD.left + r) - p.x) / vx
  const ty = vy === 0 ? Infinity : ((vy > 0 ? FIELD.floor - r : FIELD.top + r) - p.y) / vy
  out.t = Math.min(tx, ty)
  out.body = null
  out.exit = ty <= tx && vy > 0
  out.nx = tx <= ty ? -Math.sign(vx) : 0
  out.ny = ty <= tx ? -Math.sign(vy) : 0
  const dx = vx * time,
    dy = vy * time,
    loX = p.x + Math.min(dx, 0) - r,
    hiX = p.x + Math.max(dx, 0) + r,
    loY = p.y + Math.min(dy, 0) - r,
    hiY = p.y + Math.max(dy, 0) + r
  for (let i = 0; i < targets.length; i++) {
    const b = targets[i],
      s = b.radius
    if (
      b.hp <= 0 ||
      b.x + s < loX ||
      b.x - s > hiX ||
      b.y + s < loY ||
      b.y - s > hiY ||
      locks?.has(b.id)
    )
      continue
    const t = sweepCircle(p, vx, vy, r, b)
    if (t > time || t >= out.t) continue
    const x = p.x + vx * t - b.x,
      y = p.y + vy * t - b.y,
      len = Math.hypot(x, y) || 1
    out.t = t
    out.body = b
    out.exit = false
    out.nx = x / len
    out.ny = y / len
  }
  out.t = Math.max(0, out.t)
  return out.t <= time
}
export function confine(p: Point, r: number) {
  p.x = clamp(p.x, FIELD.left + r, FIELD.right - r)
  p.y = clamp(p.y, FIELD.top + r, FIELD.floor - r)
}
export function reflect(v: { vx: number; vy: number }, hit: Contact) {
  if (hit.body) {
    const dot = 2 * (v.vx * hit.nx + v.vy * hit.ny)
    v.vx -= dot * hit.nx
    v.vy -= dot * hit.ny
  } else {
    if (hit.nx) v.vx *= -1
    if (hit.ny) v.vy *= -1
  }
}
