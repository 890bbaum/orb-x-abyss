import type { Player } from '../combat/player'
import { orbIds, orbs, type OrbId } from '../combat/orbs'
import type { Inventory } from './inventory'
export const upgrades = {
  damage: { title: 'Amplify', text: '+3 base damage', apply: (p: Player) => (p.damage += 3) },
  rate: {
    title: 'Quickcast',
    text: '+0.32 volleys per second',
    apply: (p: Player) => (p.rate += 0.32),
  },
  hp: {
    title: 'Vitality',
    text: '+20 max HP and heal 40 HP',
    apply: (p: Player) => {
      p.maxHP += 20
      p.hp = Math.min(p.maxHP, p.hp + 40)
    },
  },
  speed: {
    title: 'Velocity',
    text: '+18% base orb speed and +1 damage',
    apply: (p: Player) => {
      p.bonusSpeed += 0.18
      p.damage++
    },
  },
  bounce: {
    title: 'Echo',
    text: '+2 rebounds and +5% crit chance',
    apply: (p: Player) => {
      p.bonusBounce += 2
      p.crit = Math.min(0.85, p.crit + 0.05)
    },
  },
}
export type Reward = keyof typeof upgrades | OrbId
export function describe(r: Reward, bag: Inventory) {
  return r in upgrades
    ? upgrades[r as keyof typeof upgrades]
    : {
        title: orbs[r as OrbId].name + ' Orb',
        text:
          (bag.slots.slice(0, bag.unlocked).includes(null)
            ? 'Equip immediately. '
            : 'Unlock for swapping. ') + orbs[r as OrbId].description,
      }
}
export class Level {
  xp = 0
  level = 1
  choices: Reward[] = []
  get need() {
    return Math.round(32 + 13 * (this.level - 1) + 1.85 * (this.level - 1) ** 2)
  }
  check(bag: Inventory, random: () => number) {
    if (this.xp < this.need || this.choices.length) return false
    this.xp -= this.need
    this.level++
    const options = Object.keys(upgrades) as Reward[]
    const fresh = orbIds.filter((id) => !bag.available.includes(id))
    if (fresh.length) this.choices.push(fresh[Math.floor(random() * fresh.length)])
    while (this.choices.length < 3)
      this.choices.push(options.splice(Math.floor(random() * options.length), 1)[0])
    return true
  }
  choose(choice: Reward, p: Player, bag: Inventory) {
    if (!this.choices.includes(choice)) return false
    if (choice in upgrades) upgrades[choice as keyof typeof upgrades].apply(p)
    else bag.unlock(choice as OrbId)
    this.choices = []
    return true
  }
}
