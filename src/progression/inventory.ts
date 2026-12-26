import { makeOrb, orbIds, type OrbInstance, type OrbId } from '../combat/orbs'
import { characters, type Hero } from '../combat/characters'
export class Inventory {
  slots: (OrbInstance | null)[]
  available: OrbId[]
  unlocked: number
  constructor(hero: Hero = 'keeper', practice = false) {
    const c = characters[hero]
    this.slots = Array(c.maxSlots).fill(null)
    this.unlocked = c.slots
    this.available = practice ? [...orbIds] : [c.start]
    this.equip(c.start, 0)
  }
  equip(kind: OrbId, index: number) {
    if (
      !this.available.includes(kind) ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.unlocked
    )
      return false
    const current = this.slots.findIndex((o) => o?.kind === kind)
    if (current >= 0) {
      const temp = this.slots[current]
      this.slots[current] = this.slots[index]
      this.slots[index] = temp
    } else this.slots[index] = makeOrb(kind)
    return true
  }
  unlock(kind: OrbId) {
    if (!this.available.includes(kind)) this.available.push(kind)
    const free = this.slots.indexOf(null)
    if (free >= 0 && free < this.unlocked) this.equip(kind, free)
  }
}
