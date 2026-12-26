export const characters = {
  keeper: {
    name: 'The Orbkeeper',
    bio: 'Last sentinel of the eclipse court. Catch returning orbs to split your next volley into three streams.',
    hp: 100,
    damage: 10,
    movement: 220,
    rate: 1.5,
    crit: 0.05,
    criticalPower: 1.5,
    slots: 3,
    maxSlots: 10,
    start: 'arcane' as const,
  },
}
export type Hero = keyof typeof characters
