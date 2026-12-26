import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
const code = await build({
  stdin: {
    contents: `export {Projectiles} from './src/combat/physics';export {spec} from './src/combat/orbs';export {Player} from './src/combat/player';export {random} from './src/engine/config'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const { Projectiles, spec, Player, random } = await import(
  'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
)
const percentile = (a, p) => a.sort((x, y) => x - y)[Math.floor(p * a.length)]
for (const count of [64, 256, 512]) {
  const rng = random(33),
    pool = new Projectiles(),
    ball = spec('arcane', new Player())
  const targets = Array.from({ length: 60 }, (_, id) => ({
    id,
    x: 68 + (id % 10) * 51,
    y: 86 + Math.floor(id / 10) * 73,
    radius: 18,
    hp: 100,
  }))
  let hits = 0
  const hooks = {
    wall() {},
    returned() {},
    impact() {
      hits++
    },
  }
  const times = []
  for (let i = 0; i < 2100; i++) {
    const start = performance.now()
    for (let j = 0; j < 2; j++) {
      while (pool.active.length < count) pool.fire(ball, 70 + rng() * 460, 670, rng() * 2.2 - 1.1)
      pool.step(1 / 120, targets, hooks)
    }
    if (i >= 300) times.push(performance.now() - start)
  }
  console.log({
    orbs: count,
    enemies: 60,
    stepsPerSample: 2,
    samples: times.length,
    hitsIncludingWarmup: hits,
    medianMs: percentile(times, 0.5),
    p95Ms: percentile(times, 0.95),
  })
}
if (process.env.PHYSICS_ONLY) process.exit(0)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await page.goto(pathToFileURL('dist/ORB-x-ABYSS-0.2.html').href + '?telemetry=1')
  await page.click('#links [data-action=book]')
  await page.click('[data-action=practice]')
  await page.click('[data-action=sample-fire]')
  await page.click('[data-action=equip]')
  await page.click('#panel [data-action=slot-2]')
  await page.click('[data-action=sample-ice]')
  await page.click('[data-action=equip]')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1250)
  const data = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = 0,
          start = 0,
          peak = 0
        const frames = []
        function frame(t) {
          if (!start) start = t
          if (last) frames.push(t - last)
          last = t
          if (frames.length % 10 === 0) peak = Math.max(peak, window.courtSnapshot.shots)
          if (t - start >= 7000)
            resolve({ frames, elapsed: t - start, peak, scene: window.courtSnapshot.scene })
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }),
  )
  console.log({
    browser: browser.version(),
    frames: data.frames.length,
    scene: data.scene,
    ms: data.elapsed,
    peakOrbs: data.peak,
    FPS: (data.frames.length * 1000) / data.elapsed,
    medianMs: percentile(data.frames, 0.5),
    p95Ms: percentile(data.frames, 0.95),
  })
} finally {
  await browser.close()
}
