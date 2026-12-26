import { build } from 'esbuild'
import { performance } from 'node:perf_hooks'
const code = await build({
  stdin: {
    contents: `export {Run} from './src/engine/run';export {controls} from './src/engine/input';export * from './src/progression/balance';export {generate} from './src/progression/cards';export {generateOrb} from './src/combat/orbs'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const { Run, controls, streams, roll, probabilities, generate, generateOrb, balance, tiers } =
  await import(
    'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
  )
const freq = () => Array(6).fill(0)
if (!process.env.RUN_ONLY) {
  const r = new Run(),
    rng = streams(777)
  const quality = [0, 0, 0, 0, 0],
    orb = freq(),
    card = freq(),
    growth = freq(),
    lucky = freq(),
    pity = freq()
  let jackpot = 0
  for (let i = 0; i < 100000; i++) {
    const c = generate(i + 2, r.player, r.bag, rng, new Set())
    card[c.rarity]++
    if (c.jackpot) jackpot++
    const o = generateOrb('fire', i + 1, rng.orbs)
    orb[o.rarity]++
    quality[balance.quality.findIndex(([l, h]) => o.quality >= l && o.quality <= h)]++
    growth[roll(rng.growth)]++
    lucky[roll(rng.growth, 50)]++
    pity[roll(rng.growth, 0, 10)]++
  }
  console.log(JSON.stringify({ quality, card, orb, growth, lucky, pity, jackpot }))
}
function simulate(seed, hero, mode) {
  const r = new Run(undefined, seed, false, hero),
    input = controls(),
    start = performance.now()
  let peak = 0,
    maxEnemies = 0,
    first = 0,
    boss = 0,
    goal = 300,
    high = 0,
    top = 0
  const found = new Set()
  for (let i = 0; i < 120 * 1400 && r.phase !== 'victory' && r.phase !== 'defeat'; i++) {
    if (r.phase === 'reward') {
      if (!first) first = Math.round(r.time)
      const l = r.level
      const cards = l.hand.slice(0, 3)
      cards.forEach((c) => l.reveal(c.id))
      const allowed = cards.filter(
        (c) => mode !== 'low' || (c.rarity < 4 && (c.orb?.rarity ?? 0) < 4 && !c.jackpot),
      )
      const pool = allowed.length ? allowed : cards
      const rank = (c) =>
        (c.jackpot ? 500 : 0) +
        (c.orb && r.bag.free >= 0 ? 100 : 0) +
        (c.type === 'upgrade' ? 55 : 0) +
        (c.stat ? 40 : 0) +
        (c.rarity + (c.orb?.rarity || 0)) * (mode === 'low' ? -2 : 4)
      const c = pool.sort((a, b) => rank(b) - rank(a))[0]
      if (c.rarity >= 4 || c.orb?.rarity >= 4 || c.jackpot) high++
      if (c.orb) found.add(c.orb.kind)
      if (!r.choose(c.id)) {
        const index = r.bag.slots.findIndex((o) => o && o.kind === c.orb?.kind && o.level < 5)
        if (
          !r.choose(
            c.id,
            r.bag.free >= 0
              ? { mode: 'equip', index: r.bag.free }
              : index >= 0
                ? { mode: 'upgrade', index }
                : { mode: 'cash' },
          )
        )
          throw Error('Blocked choice')
      }
    }
    if (i % 12 === 0) {
      const target = r.enemies.slice().sort((a, b) => b.y - a.y)[0]
      if (target) {
        input.aimX = target.x
        input.aimY = target.y
      }
      goal = 300 + 185 * Math.sin(r.time * 0.86)
      if (r.king && !boss) boss = Math.round(r.time)
      if (r.king?.wind > 0 && r.throne.attack === 'rift') {
        const options = [80, 170, 260, 350, 440, 520].filter((x) =>
          r.throne.targets.every((t) => Math.abs(t - x) > 75),
        )
        goal = options.sort((a, b) => Math.abs(a - r.player.x) - Math.abs(b - r.player.x))[0] ?? goal
      }
      input.move = Math.abs(goal - r.player.x) < 6 ? 0 : Math.sign(goal - r.player.x)
      input.pointer = true
      peak = Math.max(peak, r.shots.active.length)
      maxEnemies = Math.max(maxEnemies, r.enemies.length)
    }
    r.step(input)
  }
  console.log(
    JSON.stringify({
      seed,
      hero,
      mode,
      result: r.phase,
      seconds: Math.round(r.time),
      bossSeconds: boss ? Math.round(r.time) - boss : 0,
      first,
      level: r.level.level,
      slots: r.bag.unlocked,
      held: r.bag.equipped.length,
      kinds: found.size,
      high,
      tiers: r.level.levelsByTier,
      hp: Math.round(r.player.hp),
      received: Math.round(r.stats.received),
      kills: r.stats.kills,
      peak,
      maxEnemies,
      ms: Math.round(performance.now() - start),
    }),
  )
}
if (process.env.SCENARIO === 'scarce') {
  balance.rarity = [78, 19, 3, 0, 0, 0]
  balance.jackpot = 0
}
if (process.env.SCENARIO === 'rich') {
  balance.rarity = [9, 14, 22, 22, 23, 10]
  balance.jackpot = 0.035
}
const seeds = (process.env.SEEDS || '1,2,3,7,9,23').split(',').map(Number)
for (const seed of seeds)
  for (const hero of ['keeper', 'gambler', 'berserker'])
    simulate(seed, hero, seed % 2 === 0 ? 'low' : 'normal')
