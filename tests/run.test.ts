import { describe, it, expect } from 'vitest'
import { Run } from '../src/engine/run'
import { controls, aimAt } from '../src/engine/input'
import { damage, impactPower, records } from '../src/combat/damage'
import { spec, type OrbId } from '../src/combat/orbs'
import { Enemy } from '../src/combat/enemies'
import { Inventory } from '../src/progression/inventory'
import { restore, defaults } from '../src/progression/save'
import { makeOrb } from '../src/combat/orbs'

const step = (r: Run, n = 1) => {
  const s = controls(false)
  for (let i = 0; i < n; i++) r.step(s)
}
function impact(kind: OrbId) {
  const r = new Run()
  r.director.next = 150
  const a = r.spawn('guardian', 300, 420)!,
    b = r.spawn('imp', 360, 420)!
  r.shots.fire({ ...spec(kind, r.player), crit: 0 }, 300, 455, 0)
  step(r, 1)
  return { r, a, b }
}
describe('orb effects and progress', () => {
  it('distinguishes critical hits and counts only actual health removed', () => {
    expect(impactPower(10, 0.05, 1.5, 0.049)).toEqual({ amount: 15, crit: true })
    expect(impactPower(10, 0.05, 1.5, 0.05).crit).toBe(false)
    const stats = records(),
      e = new Enemy(1, 'imp', 200, 200, 1)
    expect(damage(e, 100, 'arcane', stats)).toBe(17)
    expect(damage(e, 20, 'fire', stats)).toBe(0)
    expect(stats.kills).toBe(1)
  })
  it('fire ticks expire', () => {
    const { a, r } = impact('fire')
    const hp = a.hp
    step(r, 260)
    expect(a.burn).toBeLessThanOrEqual(0)
    expect(a.hp).toBeLessThan(hp)
  })
  it('ice halves forward travel', () => {
    const { a, r } = impact('ice')
    a.knock = 0
    const y = a.y
    step(r, 120)
    expect(a.y - y).toBeCloseTo(a.speed * 0.5)
  })
  it('lightning chains and stone pushes harder than arcane', () => {
    const { b, r } = impact('lightning')
    expect(b.hp).toBeLessThan(b.maxHP)
    expect(r.stats.hits).toBe(1)
    const stone = impact('stone'),
      normal = impact('arcane')
    expect(stone.a.knock).toBeGreaterThan(normal.a.knock)
    expect(stone.a.hp).toBeLessThan(normal.a.hp)
  })
  it('protects slot locks and preserves uniqueness during swaps', () => {
    const inv = new Inventory()
    expect(inv.slots).toHaveLength(10)
    expect(inv.insert(makeOrb('fire', 1), 1)).toBe(false)
    inv.insert(makeOrb('fire', 2), 1)
    expect(inv.move(1, 3)).toBe(false)
    expect(inv.move(1, 0)).toBe(true)
    expect(inv.slots[1]?.kind).toBe('arcane')
    expect(inv.slots[0]?.kind).toBe('fire')
  })
  it('fires equipped orbs in one volley and consumes charged echo', () => {
    const r = new Run()
    r.bag.insert(makeOrb('stone', 2), 1)
    r.bag.insert(makeOrb('fire', 3), 2)
    r.player.charge = 3
    r.step(controls())
    expect(r.shots.active.length).toBe(9)
    expect(r.player.charge).toBe(0)
  })
  it('attracts XP, freezes time at a level, and validates choices', () => {
    const r = new Run()
    r.pickups.drop(74, 70, r.level.need + 3)
    step(r, 350)
    expect(r.phase).toBe('reward')
    expect(r.level.level).toBe(2)
    const time = r.time
    step(r, 35)
    expect(r.time).toBe(time)
    const c = r.level.hand.find((c) => c.orb)!
    expect(r.choose(c.id)).toBe(false)
    r.level.reveal(c.id)
    expect(r.choose(c.id, { mode: 'equip', index: 1 })).toBe(true)
    expect(r.level.xp).toBe(3)
    expect(r.bag.slots[1]).toBeTruthy()
  })
  it('clamps movement and keyboard and pointer aim', () => {
    const r = new Run(),
      s = controls(false)
    s.move = -1
    for (let i = 0; i < 300; i++) r.step(s)
    expect(r.player.x).toBe(60)
    expect(aimAt(200, 0, 720)).toBe(-1.23)
  })
  it('ignores malformed and out-of-range stored settings', () => {
    expect(restore('broken').settings).toEqual(defaults)
    const d = restore('{"runs":-1,"settings":{"numbers":false,"sfx":104}}')
    expect(d.runs).toBe(0)
    expect(d.settings.sfx).toBe(defaults.sfx)
    expect(d.settings.numbers).toBe(false)
  })
})
describe('complete runs', () => {
  it('reaches defeat and then stops advancing', () => {
    const r = new Run()
    step(r, 17000)
    expect(r.phase).toBe('defeat')
    expect(r.player.hp).toBe(0)
    const time = r.time
    step(r, 120)
    expect(r.time).toBe(time)
  })
  it('can win ten waves, including a two-phase King, without editing game state', () => {
    const r = new Run(undefined, 1),
      s = controls()
    const phases = new Set<number>(),
      types = new Set<string>(),
      attacks = new Set<string>()
    let goal = 300
    for (let i = 1; i < 120 * 1400 && r.phase !== 'victory' && r.phase !== 'defeat'; i++) {
      if (r.phase === 'reward') {
        const cards = r.level.hand.slice(0, 3)
        cards.forEach((c) => r.level.reveal(c.id))
        const c =
          (r.bag.free >= 0 ? cards.find((c) => c.orb) : undefined) ??
          cards.find((c) => c.type === 'upgrade') ??
          cards.find((c) => c.stat) ??
          cards[0]
        if (!r.choose(c.id))
          r.choose(c.id, r.bag.free < 0 ? { mode: 'cash' } : { mode: 'equip', index: r.bag.free })
      }
      if (i % 25 === 0) {
        const target = r.enemies.slice().sort((a, b) => b.y - a.y)[0]
        if (target) {
          s.aimX = target.x + 8 * Math.cos(i * 0.77)
          s.aimY = target.y
        }
        goal = 300 + 185 * Math.sin(r.time * 0.86)
        if (r.king) {
          phases.add(r.king.phase)
          if (r.king.wind > 0) attacks.add(r.throne.attack)
        }
        for (const e of r.enemies) types.add(e.kind)
      }
      s.move = Math.abs(goal - r.player.x) < 3 ? 0 : Math.sign(goal - r.player.x)
      s.pointer = true
      r.step(s)
    }
    expect([...phases]).toEqual([1, 2])
    expect(types.size).toBe(5)
    expect(attacks.size).toBe(3)
    expect(r.phase).toBe('victory')
    expect(r.director.complete).toBe(10)
    expect(r.time).toBeGreaterThan(880)
    expect(r.time).toBeLessThan(1250)
    expect(Object.values(r.stats.byOrb).reduce((a, b) => a + b, 0)).toBe(r.stats.damage)
  })
})
it('sends an enemy volley only after a visible wind-up', () => {
  const r = new Run()
  r.director.next = 150
  const ranger = r.spawn('ranger', 300, 170)!
  ranger.next = 0
  step(r, 1)
  expect(ranger.wind).toBeGreaterThan(1)
  step(r, 85)
  expect(r.arrows.active.length).toBe(0)
  step(r, 45)
  expect(r.arrows.active.length).toBe(1)
  step(r, 310)
  expect(r.player.hp).toBe(91)
})
it('grants Echo only when the return crosses the catch lane', () => {
  const r = new Run()
  r.director.next = 150
  for (const x of [70, 275, 300, 322]) r.shots.fire(spec('arcane', r.player), x, 754, Math.PI)
  step(r, 1)
  expect(r.player.charge).toBe(3)
  expect(r.stats.catches).toBe(3)
})
