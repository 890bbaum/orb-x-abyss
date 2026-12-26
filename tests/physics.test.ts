import { it, expect, describe, vi } from 'vitest'
import { FIELD, STEP, FixedClock } from '../src/engine/config'
import { Projectiles, type PhysicsHooks } from '../src/combat/physics'
import { sweepCircle, firstContact, contact, reflect } from '../src/combat/collision'
import { spec } from '../src/combat/orbs'
import { Player } from '../src/combat/player'
const ball = spec('arcane', new Player())
const body = { id: 4, x: 300, y: 430, radius: 14, hp: 100 }
function world() {
  const hooks = { wall: vi.fn(), impact: vi.fn(), returned: vi.fn() } satisfies PhysicsHooks
  return { pool: new Projectiles(), hooks }
}
describe('swept collision', () => {
  it('detects an enemy fully between the two sample endpoints', () => {
    const { pool, hooks } = world(),
      p = pool.fire({ ...ball, speed: 36000 }, 300, 600, 0)!
    pool.step(STEP, [body], hooks)
    expect(hooks.impact).toHaveBeenCalledOnce()
    expect(p.vy).toBeGreaterThan(0)
    expect(p.y).toBeCloseTo(604.025, 3)
  })
  it('rejects a near miss and separating overlap', () => {
    expect(sweepCircle({ x: 323, y: 600 }, 0, -100, 8, body)).toBe(Infinity)
    expect(sweepCircle({ x: 301, y: 430 }, 20, 0, 8, body)).toBe(Infinity)
  })
  it('resolves simultaneous wall axes once at corners', () => {
    const hit = contact(),
      v = { vx: -100, vy: -100 }
    expect(firstContact({ x: 144, y: 145 }, -100, -100, 8, 1, [], null, hit)).toBe(true)
    reflect(v, hit)
    expect(v).toEqual({ vx: 100, vy: 100 })
  })
  it('uses the earliest impact independently of enemy ordering', () => {
    const { pool, hooks } = world(),
      b = { ...body, id: 8, y: 510 }
    pool.fire({ ...ball, speed: 27000 }, 300, 600, 0)
    pool.step(STEP, [body, b], hooks)
    expect(hooks.impact.mock.calls[0][1].id).toBe(8)
  })
  it('keeps a piercing orb from hitting the same overlap each step', () => {
    const { pool, hooks } = world()
    pool.fire({ ...ball, speed: 60, pierce: 1 }, 300, 454, 0)
    for (let i = 0; i < 140; i++) pool.step(STEP, [body], hooks)
    expect(hooks.impact).toHaveBeenCalledOnce()
  })
  it('clamps spawns, rejects invalid input, and retires corrupted objects', () => {
    const { pool, hooks } = world()
    expect(pool.fire(ball, NaN, 0, 0)).toBeUndefined()
    const p = pool.fire(ball, -120, 4, 0)!
    expect(p.x).toBe(FIELD.left + ball.radius)
    p.vy = NaN
    pool.step(STEP, [], hooks)
    expect(pool.active).toHaveLength(0)
  })
  it('retires expired or exhausted shots and resets recycled contact locks', () => {
    const { pool, hooks } = world(),
      p = pool.fire({ ...ball, bounces: 0 }, 300, 454, 0)!
    pool.step(STEP, [body], hooks)
    expect(pool.active).toHaveLength(0)
    const recycled = pool.fire({ ...ball, life: STEP }, 300, 454, 0)!
    expect(recycled).toBe(p)
    expect(recycled.locks.size).toBe(0)
    pool.step(STEP, [body], hooks)
    expect(hooks.impact).toHaveBeenCalledTimes(2)
    expect(pool.active).toHaveLength(0)
  })
  it('emits one return at the bottom instead of reflecting forever', () => {
    const { pool, hooks } = world()
    pool.fire(ball, 310, 755, Math.PI)
    for (let i = 0; i < 50; i++) pool.step(STEP, [], hooks)
    expect(hooks.returned).toHaveBeenCalledOnce()
    expect(pool.active).toHaveLength(0)
  })
  it('caps the pool and keeps arbitrary high-speed bounces finite and bounded', () => {
    const { pool, hooks } = world()
    for (let i = 0; i < 600; i++) pool.fire({ ...ball, speed: 5000 + i * 10 }, 300, 650, i * 0.73)
    expect(pool.active.length).toBe(512)
    let escaped = false
    for (let i = 0; i < 120; i++) {
      pool.step(STEP, [body], hooks)
      if (
        pool.active.some(
          (p) => !(p.x >= 44 - 1e-6 && p.x <= 556 + 1e-6 && p.y >= 45 - 1e-6 && p.y <= 756 + 1e-6),
        )
      )
        escaped = true
    }
    expect(escaped).toBe(false)
  })
  it('keeps the fixed simulation invariant to frame grouping', () => {
    function count(dt: number, n: number) {
      const f = new FixedClock()
      let steps = 0
      for (let i = 0; i < n; i++) f.tick(dt, () => steps++)
      return steps
    }
    expect(count(1 / 30, 30)).toBe(120)
    expect(count(1 / 144, 144)).toBe(120)
    expect(count(4, 1)).toBeLessThan(16)
  })
})
