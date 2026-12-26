import type { Run } from '../engine/run'
import { heroes, type Hero } from '../combat/characters'
import { affixes, orbIds, type OrbId, type Modifier } from '../combat/orbs'
export const defaults = {
  music: 32,
  sfx: 54,
  shake: 55,
  particles: 80,
  numbers: true,
  automatic: true,
  diagnostics: false,
  muted: false,
  reduced: false,
  fast: false,
}
export type Settings = typeof defaults
const totals = {
  runs: 0,
  wins: 0,
  kills: 0,
  bestWave: 0,
  bestLevel: 0,
  bestCombo: 0,
  damage: 0,
  fastest: 0,
  bestDamage: 0,
  bestQuality: 0,
}
export const LEGACY = 'orb-x-abyss:foundation:1',
  KEY = 'orb-x-abyss:fortune:2'
const entry = () => ({
  count: 0,
  damage: 0,
  quality: 0,
  level: 0,
  rarities: [] as number[],
  modifiers: [] as Modifier[],
})
export function fresh() {
  return {
    version: 2,
    settings: { ...defaults },
    ...totals,
    hero: 'keeper' as Hero,
    unlocked: [...heroes],
    cards: [] as string[],
    rarities: [] as number[],
    collection: Object.fromEntries(orbIds.map((k) => [k, entry()])) as Record<
      OrbId,
      ReturnType<typeof entry>
    >,
  }
}
const nat = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0)
const tiers = (v: unknown) =>
  Array.isArray(v) ? [...new Set<number>(v.filter((n) => Number.isInteger(n) && n >= 0 && n <= 5))] : []
export function restore(raw: string | null) {
  const save = fresh()
  try {
    const d = JSON.parse(raw || '{}')
    if (!d || typeof d !== 'object') return save
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) save[key] = nat(d[key])
    for (const key of Object.keys(defaults) as (keyof Settings)[]) {
      const val = d.settings?.[key]
      if (
        typeof val === typeof defaults[key] &&
        (typeof val === 'boolean' || (Number.isFinite(val) && val >= 0 && val <= 100))
      )
        Object.assign(save.settings, { [key]: val })
    }
    if (heroes.includes(d.hero)) save.hero = d.hero
    if (Array.isArray(d.cards))
      save.cards = d.cards.filter((k: unknown) => typeof k === 'string' && /^[a-zA-Z-]{1,60}$/.test(k))
    save.rarities = tiers(d.rarities)
    for (const k of orbIds) {
      const src = d.collection?.[k],
        v = save.collection[k]
      if (!src) continue
      for (const n of ['count', 'quality', 'damage', 'level'] as const) v[n] = nat(src[n])
      v.rarities = tiers(src.rarities)
      if (Array.isArray(src.modifiers))
        v.modifiers = src.modifiers.filter(
          (m: unknown) => typeof m === 'string' && Object.hasOwn(affixes, m),
        )
    }
  } catch {}
  return save
}
function add<T>(arr: T[], v: T) {
  if (!arr.includes(v)) arr.push(v)
}
export class Save {
  data = fresh()
  local = true
  protected = false
  private journal = new WeakMap<
    Run,
    { count: number; damage: Partial<Record<OrbId, number>>; recorded: boolean }
  >()
  constructor() {
    try {
      const current = localStorage.getItem(KEY),
        legacy = localStorage.getItem(LEGACY)
      if (current !== null) {
        try {
          const parsed = JSON.parse(current)
          if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw Error('invalid')
          if (parsed.version !== 2) {
            this.protected = true
            this.local = false
          }
          this.data = restore(current)
        } catch {
          localStorage.setItem(KEY + ':backup:' + Date.now(), current)
          this.data = restore(legacy)
        }
      } else this.data = restore(legacy)
    } catch {
      this.protected = true
      this.local = false
    }
  }
  persist() {
    if (this.protected) return
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data))
      this.local = true
    } catch {
      this.local = false
    }
  }
  discover(run: Run) {
    if (run.practice) return
    const d = this.data,
      j = this.journal.get(run) ?? {
        count: 0,
        damage: {} as Partial<Record<OrbId, number>>,
        recorded: false,
      }
    this.journal.set(run, j)
    for (const [index, o] of run.bag.acquired.entries()) {
      const v = d.collection[o.kind]
      if (index >= j.count) v.count++
      v.level = Math.max(v.level, o.level)
      v.quality = Math.max(v.quality, o.quality)
      d.bestQuality = Math.max(d.bestQuality, v.quality)
      add(v.rarities, o.rarity)
      add(d.rarities, o.rarity)
      for (const mod of o.modifiers) add(v.modifiers, mod)
    }
    j.count = run.bag.acquired.length
    for (const k of orbIds) {
      d.collection[k].damage += run.stats.byOrb[k] - (j.damage[k] ?? 0)
      j.damage[k] = run.stats.byOrb[k]
    }
    for (const key of run.level.discovered) add(d.cards, key)
    this.persist()
  }
  record(run: Run) {
    if (run.practice || !['victory', 'defeat'].includes(run.phase) || this.journal.get(run)?.recorded)
      return
    this.discover(run)
    this.journal.get(run)!.recorded = true
    const d = this.data
    d.runs++
    d.kills += run.stats.kills
    d.damage += run.stats.damage
    d.bestDamage = Math.max(d.bestDamage, run.stats.damage)
    d.bestCombo = Math.max(d.bestCombo, run.stats.combo)
    d.bestLevel = Math.max(d.bestLevel, run.level.level)
    d.bestWave = Math.max(d.bestWave, run.director.complete)
    if (run.phase === 'victory') {
      d.wins++
      d.fastest = Math.min(d.fastest || Infinity, run.time)
    }
    this.persist()
  }
}
