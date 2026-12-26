import type { ShotSpec } from './physics'
import type { Player } from './player'
import { balance, weighted, roll, type RNG } from '../progression/balance'
export type Effect =
  | 'venom'
  | 'drain'
  | 'gravity'
  | 'drench'
  | 'gust'
  | 'blast'
  | 'split'
  | 'pierce'
  | 'radiance'
  | 'bind'
  | 'rebound'
  | 'harvest'
  | 'freeze'
  | 'surge'
  | 'copy'
  | 'ricochet'
  | 'ignite'
  | 'chill'
  | 'chain'
  | 'crush'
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
    description: 'Halves advance for 2.5 s. Three hits freeze. The King resists control.',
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
  poison: {
    name: 'Poison',
    element: 'poison',
    effect: 'venom',
    color: '#92f65d',
    dark: '#22893d',
    factor: 0.72,
    speed: 502,
    radius: 8,
    bounces: 6,
    knock: 4,
    description: 'Stacks five doses of poison. Each ticks for 18% damage every half second.',
  },
  blood: {
    name: 'Blood',
    element: 'blood',
    effect: 'drain',
    color: '#fc5365',
    dark: '#890735',
    factor: 1.03,
    speed: 526,
    radius: 9,
    bounces: 5,
    knock: 7,
    description: 'Recover 1–3 HP on contact, with a shared 2.4 s cooldown.',
  },
  void: {
    name: 'Void',
    element: 'void',
    effect: 'gravity',
    color: '#8c76ff',
    dark: '#241253',
    factor: 0.9,
    speed: 473,
    radius: 10,
    bounces: 5,
    knock: 4,
    description: 'Pull nearby enemies to the impact point and expose them to 12% more damage.',
  },
  water: {
    name: 'Water',
    element: 'water',
    effect: 'drench',
    color: '#51caff',
    dark: '#144ab5',
    factor: 0.97,
    speed: 578,
    radius: 8,
    bounces: 6,
    knock: 8,
    description: 'Drench for 4 s. Wet foes take stronger knockback and 8% more damage.',
  },
  wind: {
    name: 'Wind',
    element: 'wind',
    effect: 'gust',
    color: '#8dffe0',
    dark: '#189c94',
    factor: 0.87,
    speed: 862,
    radius: 6,
    bounces: 7,
    knock: 23,
    description: 'Fast gusts sweep struck foes sideways as well as back.',
  },
  bomb: {
    name: 'Bomb',
    element: 'bomb',
    effect: 'blast',
    color: '#ff875b',
    dark: '#832e30',
    factor: 1.15,
    speed: 430,
    radius: 11,
    bounces: 3,
    knock: 13,
    description: 'Explode in a 100-unit circle for 65% splash damage.',
  },
  crystal: {
    name: 'Crystal',
    element: 'crystal',
    effect: 'split',
    color: '#ffb4fb',
    dark: '#a449bf',
    factor: 0.86,
    speed: 565,
    radius: 8,
    bounces: 5,
    knock: 5,
    description: 'Release three short-lived shards on first contact. Shards cannot split.',
  },
  shadow: {
    name: 'Shadow',
    element: 'shadow',
    effect: 'pierce',
    color: '#b59ce5',
    dark: '#35274e',
    factor: 1.02,
    speed: 625,
    radius: 7,
    bounces: 5,
    knock: 3,
    description: 'Pierce two bodies before ricocheting. Mark each for extra critical chance.',
  },
  light: {
    name: 'Light',
    element: 'light',
    effect: 'radiance',
    color: '#fff4ba',
    dark: '#c18c31',
    factor: 0.98,
    speed: 665,
    radius: 7,
    bounces: 6,
    knock: 6,
    description: 'Gain 14 percentage points of crit and 70 points of critical damage.',
  },
  nature: {
    name: 'Nature',
    element: 'nature',
    effect: 'bind',
    color: '#68e18f',
    dark: '#247153',
    factor: 0.88,
    speed: 518,
    radius: 9,
    bounces: 5,
    knock: 5,
    description: 'Root enemies in place. Guardians break free early.',
  },
  metal: {
    name: 'Metal',
    element: 'metal',
    effect: 'rebound',
    color: '#c0d8f6',
    dark: '#555d7a',
    factor: 1.15,
    speed: 590,
    radius: 9,
    bounces: 12,
    knock: 10,
    description: 'Gain 8% impact damage on each rebound, up to 48%.',
  },
  soul: {
    name: 'Soul',
    element: 'soul',
    effect: 'harvest',
    color: '#84faff',
    dark: '#325093',
    factor: 1,
    speed: 560,
    radius: 8,
    bounces: 7,
    knock: 7,
    description: 'Kills empower this individual orb by 12% for 8 s, up to five stacks.',
  },
  frost: {
    name: 'Frost',
    element: 'frost',
    effect: 'freeze',
    color: '#acf7ff',
    dark: '#4471c2',
    factor: 0.92,
    speed: 635,
    radius: 7,
    bounces: 6,
    knock: 6,
    description: 'Two hits in 4 s freeze ordinary foes. Builds slow before the freeze.',
  },
  plasma: {
    name: 'Plasma',
    element: 'plasma',
    effect: 'surge',
    color: '#ff6aca',
    dark: '#ad205f',
    factor: 0.78,
    speed: 660,
    radius: 8,
    bounces: 5,
    knock: 7,
    description: 'Leaves a charge that ticks every quarter second for 1.5 s.',
  },
  echo: {
    name: 'Echo',
    element: 'echo',
    effect: 'copy',
    color: '#84b1ff',
    dark: '#5b49b6',
    factor: 0.94,
    speed: 550,
    radius: 8,
    bounces: 6,
    knock: 7,
    description: 'A 35% chance on first impact to launch one 55% power copy.',
  },
} satisfies Record<string, OrbDefinition>
export type OrbId = keyof typeof orbs
export const orbIds = Object.keys(orbs) as OrbId[]
export const affixes = {
  Powerful: '15% more damage',
  Swift: '20% more speed',
  Bouncing: '2 extra rebounds',
  Precise: '+8 pp critical chance',
  Giant: '25% larger radius',
  Persistent: '3 s longer lifetime',
  Forceful: '50% more knockback',
  Keen: '+35 pp critical damage',
}
export type Modifier = keyof typeof affixes
export interface OrbInstance {
  id: number
  kind: OrbId
  level: number
  quality: number
  rarity: number
  stage: number
  mutations: string[]
  parents: number[]
  tags: string[]
  sockets: string[]
  modifiers: Modifier[]
}
export function qualityRoll(r: RNG) {
  const [lo, hi] =
    balance.quality[
      weighted(
        r,
        balance.quality.map((q) => q[2]),
      )
    ]
  return lo + Math.floor(r() * (hi - lo + 1))
}
export function qualityName(q: number) {
  return q === 100
    ? 'Perfect'
    : q >= 90
      ? 'Exceptional'
      : q >= 70
        ? 'High'
        : q >= 40
          ? 'Standard'
          : 'Low'
}
export function makeOrb(kind: OrbId, id = 1): OrbInstance {
  return {
    id,
    kind,
    level: 1,
    quality: 50,
    rarity: 0,
    stage: 0,
    mutations: [],
    parents: [],
    tags: [orbs[kind].element],
    sockets: [],
    modifiers: [],
  }
}
export function generateOrb(
  kind: OrbId,
  id: number,
  r: RNG,
  luck = 0,
  tier?: number,
  quality?: number,
) {
  const o = makeOrb(kind, id)
  o.rarity = tier ?? roll(r, luck)
  o.quality = quality ?? qualityRoll(r)
  const pool = Object.keys(affixes) as Modifier[]
  while (o.modifiers.length < balance.mods[o.rarity])
    o.modifiers.push(pool.splice(Math.floor(r() * pool.length), 1)[0])
  return o
}
export const evolutionReady = (o: OrbInstance) => o.level === 5 && o.stage === 0
export function spec(item: OrbId | OrbInstance, p: Player): ShotSpec {
  const o = typeof item === 'string' ? makeOrb(item) : item,
    c = orbs[o.kind],
    has = (key: Modifier) => o.modifiers.includes(key)
  const power = balance.orbPower[o.rarity],
    q = 0.8 + 0.004 * o.quality,
    scale = balance.levels[o.level - 1]
  const support = ['blood', 'ice', 'frost', 'nature', 'void', 'water'].includes(o.kind)
  const force = (support ? 1 + (power - 1) * 0.52 : power) * scale * q
  const rage = p.hero === 'berserker' && p.hp / p.maxHP < 0.4 ? 1.38 : 1
  return {
    kind: o.kind,
    source: o.id,
    damage: Math.max(1, Math.round(p.damage * c.factor * force * (has('Powerful') ? 1.15 : 1) * rage)),
    speed: c.speed * p.bonusSpeed * (0.95 + 0.001 * o.quality) * (has('Swift') ? 1.2 : 1),
    radius: c.radius * (has('Giant') ? 1.25 : 1),
    bounces: c.bounces + p.bonusBounce + (has('Bouncing') ? 2 : 0),
    life: has('Persistent') ? 11 : 8,
    crit: Math.min(0.9, p.crit + (has('Precise') ? 0.08 : 0) + (o.kind === 'light' ? 0.14 : 0)),
    critical: p.critPower + (has('Keen') ? 0.35 : 0) + (o.kind === 'light' ? 0.7 : 0),
    potency: (1 + (power - 1) * 0.45) * Math.sqrt(q * scale),
    pierce: o.kind === 'shadow' ? 2 : 0,
    knock: c.knock * p.push * (has('Forceful') ? 1.5 : 1),
    effect: c.effect,
    element: c.element,
    owner: 'keeper',
    child: false,
  }
}
