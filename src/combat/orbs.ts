import type { ShotSpec } from './physics'
import type { Player } from './player'
export type Effect = 'ricochet' | 'ignite' | 'chill' | 'chain' | 'crush'
export interface OrbDefinition {
  name: string
  effect: Effect
  element: string
  color: string
  dark: string
  factor: number
  speed: number
  radius: number
  bounces: number
  knock: number
  description: string
}
export const orbs = {
  arcane: {
    name: 'Arcane',
    effect: 'ricochet',
    element: 'ether',
    color: '#c699ff',
    dark: '#712ae0',
    factor: 1,
    speed: 540,
    radius: 8,
    bounces: 8,
    knock: 7,
    description: 'A steady cast that keeps its momentum for eight rebounds.',
  },
  fire: {
    name: 'Fire',
    effect: 'ignite',
    element: 'flame',
    color: '#ff9752',
    dark: '#ce2d12',
    factor: 0.95,
    speed: 510,
    radius: 8,
    bounces: 5,
    knock: 6,
    description: 'Ignites foes for 2 seconds. Burning deals 25% of impact damage every half second.',
  },
  ice: {
    name: 'Ice',
    effect: 'chill',
    element: 'frost',
    color: '#73efff',
    dark: '#1777d9',
    factor: 0.88,
    speed: 550,
    radius: 8,
    bounces: 6,
    knock: 8,
    description: 'Halves enemy advance for 2.5 seconds. The King resists frost.',
  },
  lightning: {
    name: 'Lightning',
    effect: 'chain',
    element: 'storm',
    color: '#ffea82',
    dark: '#ca790a',
    factor: 0.85,
    speed: 745,
    radius: 7,
    bounces: 5,
    knock: 4,
    description: 'Arcs to a second foe within 164 units for 75% damage.',
  },
  stone: {
    name: 'Stone',
    effect: 'crush',
    element: 'earth',
    color: '#e4c4a4',
    dark: '#8a5d46',
    factor: 1.55,
    speed: 410,
    radius: 12,
    bounces: 4,
    knock: 30,
    description: 'Heavy impact with powerful knockback. Guardians resist 80% of the push.',
  },
} satisfies Record<string, OrbDefinition>
export type OrbId = keyof typeof orbs
export const orbIds = Object.keys(orbs) as OrbId[]
export interface OrbInstance {
  kind: OrbId
  level: number
  quality: number
  rarity: string
  stage: number
  mutations: string[]
  parents: string[]
  tags: string[]
  sockets: string[]
  modifiers: string[]
}
export function makeOrb(kind: OrbId): OrbInstance {
  return {
    kind,
    level: 1,
    quality: 1,
    rarity: 'common',
    stage: 0,
    mutations: [],
    parents: [],
    tags: [orbs[kind].element],
    sockets: [],
    modifiers: [],
  }
}
export function spec(kind: OrbId, hero: Player): ShotSpec {
  const c = orbs[kind]
  return {
    kind,
    damage: Math.round(hero.damage * c.factor),
    speed: c.speed * hero.bonusSpeed,
    radius: c.radius,
    bounces: c.bounces + hero.bonusBounce,
    life: 8,
    crit: hero.crit,
    pierce: 0,
    knock: c.knock,
    effect: c.effect,
    element: c.element,
    owner: 'keeper',
  }
}
