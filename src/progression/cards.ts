import { type OrbInstance, orbIds, orbs, generateOrb } from '../combat/orbs'
import type { Player } from '../combat/player'
import type { Inventory } from './inventory'
import { amountText, eligible, rules, statKeys, type Stat } from './growth'
import { balance, pick, roll, weighted, type Streams } from './balance'

export type Resource = keyof typeof balance.resources
export const resources = Object.keys(balance.resources) as Resource[]
export const tools: Record<Resource, string> = {
  reroll: 'Reroll',
  reveal: 'Extra reveal',
  extra: 'Extra card',
  double: 'Double pick',
  vision: 'Vision',
  banish: 'Banish',
}
export const explanations: Record<Resource, string> = {
  reroll: 'Replace every card before your first pick. You keep the reveal allowance.',
  reveal: 'Reveal one more card this round.',
  extra: 'Deal one additional hidden card.',
  double: 'Keep two cards from this hand.',
  vision: 'Preview the category of one hidden card.',
  banish: 'Replace a revealed card and exclude this reward for the run.',
}
export const jackpots = {
  royal: 'Royal Fortune',
  perfect: 'Perfect Creation',
  infinity: 'Infinity',
  golden: 'Golden Opportunity',
  destiny: 'Double Destiny',
  awakening: 'Mythic Awakening',
}
export type Jackpot = keyof typeof jackpots
export type Category = 'orb' | 'upgrade' | 'stat' | 'slot' | 'utility' | 'special' | 'jackpot'
export const categories: Record<Category, string> = {
  orb: 'New orb',
  upgrade: 'Orb upgrade',
  stat: 'Attribute',
  slot: 'Orb slot',
  utility: 'Utility',
  special: 'Special',
  jackpot: 'Jackpot',
}
export interface Card {
  id: number
  type: Category
  rarity: number
  key: string
  title: string
  description: string
  value: number
  orb?: OrbInstance
  target?: number
  stat?: Stat
  resource?: Resource
  jackpot?: Jackpot
}
export function generate(
  id: number,
  p: Player,
  bag: Inventory,
  r: Streams,
  banned: Set<string>,
  first = false,
): Card {
  const rng = r.cards,
    tier = roll(rng, p.luck)
  const open = bag.unlocked < bag.slots.length
  const candidates = bag.equipped.filter((o) => o.level < 5 && !banned.has('upgrade-' + o.kind))
  const kinds = orbIds.filter((k) => !banned.has('orb-' + k))
  const stats = statKeys.filter((k) => eligible(p, k) && !banned.has('stat-' + k))
  const can = (k: string) => !banned.has(k)
  const jackpotsAvailable = (Object.keys(jackpots) as Jackpot[]).filter(
    (j) =>
      can('jackpot-' + j) &&
      (j !== 'royal' || bag.equipped.some((o) => o.level < 5)) &&
      (j !== 'golden' || open) &&
      (j !== 'infinity' || eligible(p, 'bonusBounce')) &&
      (!['perfect', 'awakening'].includes(j) || kinds.length > 0),
  )
  const make = (
    type: Category,
    key: string,
    title: string,
    description: string,
    value = 1,
    extra: Partial<Card> = {},
  ): Card => ({ id, type, key, title, description, value, rarity: tier, ...extra })
  function newOrb(j?: Jackpot) {
    const kind = pick(rng, kinds),
      o = generateOrb(
        kind,
        id,
        r.orbs,
        p.luck,
        j === 'awakening' ? 5 : undefined,
        j === 'perfect' ? 100 : undefined,
      )
    // Card rarity gives gold independently of the orb roll.
    const bonus = tier * 12
    return make(
      j ? 'jackpot' : 'orb',
      j ? 'jackpot-' + j : 'orb-' + kind,
      j ? jackpots[j] : orbs[kind].name + ' Orb',
      orbs[kind].description,
      bonus,
      { orb: o, jackpot: j },
    )
  }
  if (jackpotsAvailable.length && rng() < balance.jackpot) {
    const j = pick(rng, jackpotsAvailable)
    if (j === 'perfect' || j === 'awakening') return newOrb(j)
    const text = {
      royal: 'All equipped orbs gain one level.',
      infinity: 'Add up to 3 permanent rebounds.',
      golden: 'Unlock a slot and receive 350 gold.',
      destiny: 'Gain 2 Double Pick charges.',
    }
    return make('jackpot', 'jackpot-' + j, jackpots[j], text[j], 1, { jackpot: j })
  }
  const utility = ['gold', ...(p.hp < p.maxHP ? ['heal'] : []), ...resources].filter((k) =>
    can('utility-' + k),
  )
  const choices: Category[] = ['orb', 'upgrade', 'stat', 'slot', 'utility', 'special']
  const weights = [
    kinds.length ? (bag.free >= 0 ? 40 : 17) : 0,
    candidates.length ? 21 : 0,
    stats.length ? 21 : 0,
    open && can('slot') ? 5 : 0,
    utility.length ? 11 : 0,
    can('special') ? 4 : 0,
  ]
  const type = first && kinds.length ? 'orb' : choices[weighted(rng, weights)]
  switch (type) {
    case 'orb':
      return newOrb()
    case 'upgrade': {
      const o = pick(rng, candidates),
        n = Math.min(5 - o.level, 1 + Math.floor(tier / 2))
      return make(
        type,
        'upgrade-' + o.kind,
        orbs[o.kind].name + ' +' + n,
        'Slot ' + (bag.slots.indexOf(o) + 1) + ' · Lv ' + o.level + ' → ' + (o.level + n),
        n,
        { target: o.id },
      )
    }
    case 'stat': {
      const k = pick(rng, stats),
        rule = rules[k]
      let n = ((rule.min + rule.max) / 2) * (1.4 + tier * 0.45)
      if (rule.mode === 'flat' && k !== 'regen') n = Math.max(1, Math.round(n))
      if (k === 'multishot') n = 1
      return make(type, 'stat-' + k, rule.title, amountText(k, n) + ' for this run', n, { stat: k })
    }
    case 'slot':
      return make(
        type,
        'slot',
        'Open socket',
        'Unlock one slot' + (tier ? ' and gain ' + tier * 20 + ' gold.' : '.'),
        tier * 20,
      )
    case 'utility': {
      const what = pick(rng, utility)
      if (what === 'heal')
        return make(
          type,
          'utility-heal',
          'Moonwell',
          'Restore up to ' + (25 + 12 * tier) + ' HP.',
          25 + 12 * tier,
        )
      if (what === 'gold')
        return make(
          type,
          'utility-gold',
          'Sunken cache',
          'Gain ' + (100 + tier * 40) + ' gold for rerolls.',
          100 + tier * 40,
        )
      const resource = what as Resource,
        n = 1 + Math.floor(tier / 3)
      return make(
        type,
        'utility-' + what,
        tools[resource],
        'Gain ' + n + ' charge' + (n > 1 ? 's' : '') + '. ' + explanations[resource],
        n,
        { resource },
      )
    }
    default:
      return make(
        'special',
        'special',
        'Second wind',
        'Fill Echo and heal ' + (15 + tier * 5) + ' HP. Gain one Vision.',
        15 + tier * 5,
      )
  }
}
export function valid(c: Card, p: Player, bag: Inventory) {
  if (c.type === 'slot' || c.jackpot === 'golden') return bag.unlocked < 10
  if (c.target !== undefined) return bag.equipped.some((o) => o.id === c.target && o.level < 5)
  if (c.stat) return eligible(p, c.stat)
  if (c.key === 'utility-heal') return p.hp < p.maxHP
  if (c.jackpot === 'royal') return bag.equipped.some((o) => o.level < 5)
  if (c.jackpot === 'infinity') return eligible(p, 'bonusBounce')
  return true
}
