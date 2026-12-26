import { describe, it, expect, vi, afterEach } from 'vitest'
import { Run } from '../src/engine/run'
import { balance, probabilities, roll, streams, xpCost } from '../src/progression/balance'
import { grow, statKeys, rules, improve } from '../src/progression/growth'
import { generate, valid, type Card, type Jackpot } from '../src/progression/cards'
import { Player } from '../src/combat/player'
import { Inventory } from '../src/progression/inventory'
import {
  affixes,
  generateOrb,
  makeOrb,
  qualityRoll,
  spec,
  evolutionReady,
  orbIds,
} from '../src/combat/orbs'
import { LEGACY, KEY, Save, restore } from '../src/progression/save'
import { effects } from '../src/combat/status'
import { STEP } from '../src/engine/config'
import { controls } from '../src/engine/input'
import { Enemy } from '../src/combat/enemies'
const deal = (seed = 1) => {
  const r = new Run(undefined, seed)
  r.level.grant(r.level.need)
  r.phase = 'reward'
  return r
}
function force(c: Partial<Card>) {
  const r = deal(),
    l = r.level
  l.hand[0] = {
    id: 300,
    type: 'orb',
    rarity: 0,
    key: 'orb-fire',
    title: 'Fire',
    description: '',
    value: 0,
    ...c,
  }
  l.reveal(300)
  return r
}
describe('Fortune streams', () => {
  it('decouples visuals, spawn, combat and rewards', () => {
    const a = streams(101),
      b = streams(101)
    for (let i = 0; i < 100; i++) {
      a.visual()
      a.spawn()
      a.combat()
    }
    expect(a.growth()).toBe(b.growth())
    expect(a.orbs()).toBe(b.orbs())
    expect(a.cards()).toBe(b.cards())
    expect(a.combat()).not.toBe(b.combat())
  })
  it('normalizes all odds and bounds luck', () => {
    for (const luck of [-5, 0, 1, 55, 1e15, Infinity, NaN])
      for (const streak of [0, 5, 50]) {
        const p = probabilities(luck, streak)
        expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
        expect(p.every((n) => n > 0)).toBe(true)
        expect(p[5]).toBeLessThan(0.03)
      }
    expect(probabilities(40)[5]).toBeGreaterThan(probabilities(1)[5])
    expect(probabilities(100)[5] - probabilities(50)[5]).toBeLessThan(
      probabilities(50)[5] - probabilities(0)[5],
    )
  })
  it('increases Rare+ odds after the dry threshold', () => {
    expect(probabilities(0, 3)).toEqual(probabilities())
    expect(probabilities(0, 4)[0]).toBeLessThan(probabilities()[0])
    expect(probabilities(0, 9)[0]).toBeLessThan(probabilities(0, 4)[0])
    expect(grow(new Player(), () => 0.99, 10).dry).toBe(0)
  })
  it('grants growth before revealing any reward, with a combat floor', () => {
    const covered = new Set()
    for (let i = 0; i < 300; i++) {
      const r = deal(i),
        g = r.level.growth!
      expect(g.changes.length).toBeGreaterThanOrEqual(3)
      expect(g.changes.every((c) => c.after > c.before)).toBe(true)
      expect(['damage', 'rate', 'crit', 'critPower']).toContain(g.changes[0].key)
      g.changes.forEach((c) => covered.add(c.key))
    }
    expect(covered.size).toBe(16)
  })
  it('uses independent flat, relative and percentage point caps', () => {
    const p = new Player()
    improve(p, 'damage', 2)
    improve(p, 'crit', 1)
    improve(p, 'maxHP', 6)
    expect(p.damage).toBeCloseTo(10.2)
    expect(p.crit).toBeCloseTo(0.06)
    expect(p.hp).toBe(106)
    for (const k of statKeys) {
      improve(p, k, 1e8)
      expect(p[k]).toBeLessThanOrEqual(rules[k].cap)
    }
  })
  it('has a six-tier sample near the declared rates', () => {
    const random = streams(7).growth,
      c = Array(6).fill(0)
    for (let i = 0; i < 50000; i++) c[roll(random)]++
    c.forEach((v, i) => expect(Math.abs(v / 50000 - probabilities()[i])).toBeLessThan(0.008))
  })
})
describe('Hidden rewards', () => {
  it('pre-rolls five, reveals three, never rerolls on inspection and keeps one', () => {
    const r = deal(),
      l = r.level,
      snapshot = structuredClone(l.hand)
    expect(l.hand).toHaveLength(5)
    expect(l.hand).toEqual(deal().level.hand)
    expect(r.choose(l.hand[0].id)).toBe(false)
    for (const [i, c] of l.hand.entries()) expect(l.reveal(c.id)).toBe(i < 3)
    expect(l.hand).toEqual(snapshot)
    const id = l.hand[0].id
    expect(r.choose(id, { mode: 'equip', index: 1 })).toBe(true)
    expect(r.choose(id)).toBe(false)
  })
  it('honors Banish, Vision, an extra card and a fourth reveal', () => {
    const l = deal().level,
      first = l.hand[0]
    expect(l.use('vision', first.id)).toBe(true)
    expect(l.flips).toBe(3)
    expect(l.use('vision', first.id)).toBe(false)
    l.reveal(first.id)
    expect(l.use('banish', first.id)).toBe(true)
    expect(l.hand[0].key).not.toBe(first.key)
    expect(l.flips).toBe(3)
    expect(l.use('extra')).toBe(true)
    expect(l.hand).toHaveLength(6)
    l.use('reveal')
    expect(l.flips).toBe(4)
    l.use('reroll')
    expect(l.hand.every((c) => c.key !== first.key)).toBe(true)
  })
  it('limits rerolls even with a large purse and rejects stale choices', () => {
    const r = deal(),
      l = r.level,
      id = l.hand[0].id
    l.reveal(id)
    r.player.gold = 10000
    for (let i = 0; i < 3; i++) expect(l.use('reroll')).toBe(true)
    expect(r.player.gold).toBe(10000 - balance.rerollCost)
    expect(l.use('reroll')).toBe(false)
    expect(l.reveal(id)).toBe(false)
  })
  it('honors double pick with a second reveal after an early choice', () => {
    const r = deal(),
      l = r.level
    const [a, b] = l.hand
    expect(l.use('double')).toBe(true)
    l.reveal(a.id)
    expect(r.choose(a.id, { mode: 'equip', index: 1 })).toBe(true)
    expect(l.use('reroll')).toBe(false)
    expect(r.choose(a.id)).toBe(false)
    expect(l.reveal(b.id)).toBe(true)
    expect(r.choose(b.id, { mode: 'equip', index: 2 })).toBe(true)
    expect(r.phase).toBe('battle')
  })
  it('queues four levels without losing XP or carrying picks across hands', () => {
    const r = new Run(),
      l = r.level
    l.grant([1, 2, 3, 4].map(xpCost).reduce((a, b) => a + b) + 9)
    expect(l.pending).toBe(3)
    for (let i = 0; i < 4; i++) {
      const c = l.hand.find((c) => c.orb)!
      expect(c.orb).toBeDefined()
      l.reveal(c.id)
      expect(l.choose(c.id, { mode: 'cash' })).toBe(true)
      expect(l.choose(c.id)).toBe(false)
    }
    expect(l.xp).toBe(9)
    expect(l.level).toBe(5)
    expect(l.active).toBe(false)
    expect(r.bag.unlocked).toBe(4)
  })
  it('accounts for a slot reward before a guaranteed milestone', () => {
    const r = force({ type: 'slot', key: 'slot', value: 0 })
    expect(r.choose(300)).toBe(true)
    expect(r.bag.unlocked).toBe(4)
    r.level.grant(xpCost(2) + xpCost(3))
    const c = r.level.hand.find((c) => c.orb)!
    r.level.reveal(c.id)
    r.level.choose(c.id, { mode: 'cash' })
    expect(r.level.level).toBe(4)
    expect(r.bag.unlocked).toBe(5)
  })
  it('keeps generating offers after all eligible utilities are banished', () => {
    const r = new Run()
    const blocked = new Set(['gold', ...Object.keys(balance.resources)].map((k) => 'utility-' + k))
    for (let i = 0; i < 1000; i++)
      expect(generate(i + 2, r.player, r.bag, r.rng, blocked).type).not.toBe('utility')
  })
  it('excludes capped upgrades, slots and full-health healing', () => {
    const r = deal()
    r.bag.unlocked = 10
    r.bag.slots[0]!.level = 5
    let invalid = 0
    for (let i = 0; i < 5000; i++) {
      const c = generate(i + 5, r.player, r.bag, r.rng, new Set())
      if (
        ['slot', 'upgrade'].includes(c.type) ||
        c.key === 'utility-heal' ||
        !valid(c, r.player, r.bag)
      )
        invalid++
    }
    expect(invalid).toBe(0)
  })
  it('resolves jackpot effects once and never exceeds caps', () => {
    for (const j of ['royal', 'infinity', 'golden', 'destiny'] as Jackpot[]) {
      const r = force({ type: 'jackpot', jackpot: j })
      expect(r.choose(300)).toBe(true)
      expect(r.choose(300)).toBe(false)
      if (j === 'royal') expect(r.bag.slots[0]?.level).toBe(2)
      if (j === 'infinity') expect(r.player.bonusBounce).toBe(3)
      if (j === 'golden') expect(r.player.gold).toBe(350)
      if (j === 'destiny') expect(r.level.charges.double).toBe(3)
    }
  })
})
describe('Orb identity and progression', () => {
  it('keeps individual quality and distinct modifier budgets', () => {
    const rng = streams(9).orbs
    for (let i = 0; i < 100; i++) {
      const a = generateOrb('fire', i, rng)
      expect(a.quality).toBeGreaterThanOrEqual(0)
      expect(a.quality).toBeLessThanOrEqual(100)
      expect(new Set(a.modifiers).size).toBe(balance.mods[a.rarity])
    }
    expect(qualityRoll(() => 0.999)).toBe(100)
    const p = new Player()
    expect(spec(generateOrb('fire', 1, rng, 0, 0, 100), p).damage).toBeGreaterThan(
      spec({ ...makeOrb('fire'), quality: 0, rarity: 1 }, p).damage,
    )
    for (const mod of Object.keys(affixes) as (keyof typeof affixes)[])
      expect(spec({ ...makeOrb('arcane'), modifiers: [mod] }, p)).not.toEqual(spec('arcane', p))
  })
  it('lets duplicate cards upgrade a match or equip separately', () => {
    for (const separate of [true, false]) {
      const r = force({ orb: makeOrb('arcane', 300) }),
        old = r.bag.slots[0]!
      expect(r.choose(300)).toBe(false)
      expect(
        r.choose(300, separate ? { mode: 'equip', index: 1 } : { mode: 'upgrade', index: 0 }),
      ).toBe(true)
      expect(old.level).toBe(separate ? 1 : 2)
      expect(r.bag.equipped.length).toBe(separate ? 2 : 1)
    }
  })
  it('requires confirmation, supports cash and protects the last orb', () => {
    const r = force({ orb: makeOrb('fire', 300) }),
      b = r.bag
    expect(b.discard(0, true)).toBe(false)
    b.insert(makeOrb('wind', 50), 1)
    b.insert(makeOrb('ice', 51), 2)
    expect(r.choose(300, { mode: 'replace', index: 1 })).toBe(false)
    expect(r.choose(300, { mode: 'replace', index: 1, confirm: true })).toBe(true)
    expect(b.slots[1]?.kind).toBe('fire')
    expect(b.discard(1)).toBe(false)
    const other = force({ orb: makeOrb('fire', 300) })
    other.choose(300, { mode: 'cash' })
    expect(other.player.gold).toBe(60)
  })
  it('unlocks ten slots and preserves an orb through swapping and MAX', () => {
    const b = new Inventory(),
      o = b.slots[0]!
    for (let i = 0; i < 20; i++) b.open()
    expect(b.unlocked).toBe(10)
    expect(b.move(0, 9)).toBe(true)
    expect(b.slots[9]).toBe(o)
    const s = spec(o, new Player())
    b.upgrade(o, 10)
    expect(spec(o, new Player()).damage).toBeGreaterThan(s.damage)
    expect(evolutionReady(o)).toBe(true)
    expect(b.upgrade(o, 1)).toBe(false)
  })
})
describe('Combat and status safety', () => {
  it('caps poison stacks and attributes ticks to their original source', () => {
    const e = new Enemy(1, 'imp', 200, 200, 1)
    for (let i = 0; i < 8; i++) e.status.add('poison', 'poison', 123, 10)
    expect(e.status.active.length).toBe(5)
    const tick = vi.fn()
    for (let i = 0; i < 370; i++) e.status.step(STEP, e, tick)
    expect(tick).toHaveBeenCalledTimes(30)
    expect(tick.mock.calls[0][3]).toBe(123)
    expect(e.status.active).toHaveLength(0)
  })
  it('freezes normal enemies and protects the boss from roots and freeze', () => {
    for (const kind of ['imp', 'king'] as const) {
      const e = new Enemy(1, kind, 200, 200, 1)
      for (let i = 0; i < 2; i++) e.status.chill('frost', 1, 2, 1)
      expect(e.status.has('freeze')).toBe(kind === 'imp')
      expect(e.status.add('root', 'nature', 2)).toBe(kind === 'imp')
    }
  })
  it('exercises every archetype and attributes projectile damage', () => {
    for (const k of orbIds) {
      const r = new Run()
      r.director.next = 100
      const a = r.spawn('guardian', 300, 420)!,
        b = r.spawn('imp', 360, 420)!
      r.shots.fire(spec(makeOrb(k, 77), r.player), 300, 451, 0)
      for (let i = 0; i < 4; i++) r.step(controls(false))
      expect(r.stats.byInstance[77], k).toBeGreaterThan(0)
      expect(r.stats.byInstance[77]).toBe(r.stats.byOrb[k])
      if (k === 'crystal') expect(r.shots.active.length).toBe(4)
      if (k === 'bomb') expect(b.hp).toBeLessThan(b.maxHP)
      if (k === 'shadow') expect(r.shots.active[0].vy).toBeLessThan(0)
      if (k === 'void') expect(b.x).toBeLessThan(360)
      if (k === 'water') expect(a.status.has('wet')).toBe(true)
    }
  })
  it('limits child generation and prevents recursive shards', () => {
    const r = new Run()
    r.director.next = 100
    const e = r.spawn('guardian', 300, 420)!
    e.maxHP = e.hp = 1e6
    for (let i = 0; i < 120; i++) r.shots.fire(spec('crystal', r.player), 300, 452, 0)
    r.step(controls(false))
    expect(r.shots.active.filter((p) => p.child)).toHaveLength(balance.maxChildren)
    for (let i = 0; i < 300; i++) r.step(controls(false))
    expect(r.shots.active.some((p) => p.child)).toBe(false)
  })
})
describe('Persistence', () => {
  afterEach(() => vi.unstubAllGlobals())
  function mock(data: Record<string, string>) {
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data[k] ?? null,
      setItem: (k: string, v: string) => (data[k] = v),
    })
    return data
  }
  it('migrates valid 0.1 fields without altering the source and persists discoveries once', () => {
    const legacy = JSON.stringify({ settings: { automatic: false }, runs: 7, wins: 2, damage: 1200 }),
      store = mock({ [LEGACY]: legacy })
    const s = new Save(),
      r = new Run()
    s.discover(r)
    s.discover(r)
    r.phase = 'defeat'
    s.record(r)
    s.record(r)
    const next = restore(store[KEY])
    expect(store[LEGACY]).toBe(legacy)
    expect(next.runs).toBe(8)
    expect(next.settings.automatic).toBe(false)
    expect(next.collection.arcane.count).toBe(1)
    expect(next.version).toBe(2)
  })
  it('backs up invalid data and leaves a future version untouched', () => {
    const storage = mock({ [KEY]: '{bad', [LEGACY]: '{"runs":8}' })
    const s = new Save()
    s.persist()
    expect(s.data.runs).toBe(8)
    expect(Object.values(storage)).toContain('{bad')
    storage[KEY] = '{"version":3}'
    new Save().persist()
    expect(storage[KEY]).toBe('{"version":3}')
  })
  it('excludes practice', () => {
    mock({})
    const s = new Save(),
      r = new Run(undefined, 2, true)
    r.phase = 'victory'
    s.discover(r)
    s.record(r)
    expect(s.data.runs).toBe(0)
    expect(s.data.collection.arcane.count).toBe(0)
  })
})
