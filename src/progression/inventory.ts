import { makeOrb, generateOrb, type OrbId, type OrbInstance } from '../combat/orbs'
import { characters, type Hero } from '../combat/characters'
import type { RNG } from './balance'
export class Inventory {
  slots: (OrbInstance | null)[]
  unlocked: number
  private serial = -1
  // Journal of collected objects includes retired orbs for correct discovery accounting.
  acquired: OrbInstance[] = []
  constructor(
    hero: Hero = 'keeper',
    public practice = false,
    rng?: RNG,
  ) {
    const c = characters[hero]
    this.slots = Array(c.maxSlots).fill(null)
    this.unlocked = c.slots
    const starter = rng ? generateOrb(c.start, 1, rng, 0, 0) : makeOrb(c.start)
    starter.quality = Math.max(40, starter.quality)
    this.insert(starter, 0)
  }
  get equipped() {
    return this.slots.filter((o): o is OrbInstance => !!o)
  }
  get free() {
    const i = this.slots.indexOf(null)
    return i >= 0 && i < this.unlocked ? i : -1
  }
  matches(o: OrbInstance) {
    return this.equipped.filter((a) => a.kind === o.kind && a.level < 5)
  }
  open() {
    if (this.unlocked >= this.slots.length) return false
    this.unlocked++
    return true
  }
  valid(i: number) {
    return Number.isInteger(i) && i >= 0 && i < this.unlocked
  }
  insert(o: OrbInstance, i: number, confirmed = false) {
    if (!this.valid(i) || (!confirmed && this.slots[i]) || this.acquired.some((a) => a.id === o.id))
      return false
    this.slots[i] = o
    this.acquired.push(o)
    return true
  }
  move(i: number, j: number) {
    if (i === j || !this.valid(i) || !this.valid(j) || !this.slots[i]) return false
    ;[this.slots[i], this.slots[j]] = [this.slots[j], this.slots[i]]
    return true
  }
  discard(i: number, confirmed = false) {
    if (!this.valid(i) || !this.slots[i] || !confirmed || this.equipped.length < 2) return false
    this.slots[i] = null
    return true
  }
  upgrade(o: OrbInstance, n: number) {
    if (!this.slots.includes(o) || o.level >= 5 || !Number.isInteger(n) || n <= 0) return false
    o.level = Math.min(5, o.level + n)
    return true
  }
  sample(kind: OrbId, i: number, confirmed = false) {
    return this.practice && this.insert(makeOrb(kind, this.serial--), i, confirmed)
  }
}
