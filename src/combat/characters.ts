const standard = { slots: 3, maxSlots: 10, movement: 220, crit: 0.05, criticalPower: 1.5, luck: 0 }
export const characters = {
  keeper: {
    ...standard,
    name: 'The Orbkeeper',
    hp: 100,
    damage: 10,
    rate: 1.5,
    start: 'arcane' as const,
    trait: 'Resonance',
    bio: 'Catch three returning orbs to split your next volley. Your side streams hit harder than those of other heroes.',
  },
  gambler: {
    ...standard,
    name: 'The Gambler',
    hp: 92,
    damage: 9,
    rate: 1.46,
    crit: 0.09,
    luck: 18,
    start: 'light' as const,
    trait: 'Loaded dice',
    bio: 'Start with 18 Luck and an extra Reveal charge. Light orbs strike with heightened critical power.',
  },
  berserker: {
    ...standard,
    name: 'The Berserker',
    hp: 78,
    damage: 12,
    rate: 1.78,
    movement: 232,
    start: 'blood' as const,
    trait: 'Blood frenzy',
    bio: 'Below 40% health, deal 38% more projectile damage. Blood orbs restore life when they hit.',
  },
}
export type Hero = keyof typeof characters
export const heroes = Object.keys(characters) as Hero[]
