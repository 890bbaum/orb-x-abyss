import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  headless: true,
})
const url = pathToFileURL('dist/ORB-x-ABYSS-0.1.html').href + '?telemetry=1'
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-180))
})
const screen = async (name) => {
  if (!process.env.SCREENSHOTS) return
  mkdirSync('.playtest', { recursive: true })
  await page.waitForTimeout(330)
  await page.screenshot({ path: '.playtest/' + name + '.png' })
}
const state = () => page.evaluate(() => window.courtSnapshot)
const press = (key) => page.keyboard.press(key)
const click = (key) =>
  page
    .locator('[data-action="' + key + '"]:visible')
    .last()
    .click({ timeout: 5000 })
const open = async () => {
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 6000 })
}
const settings = () => page.evaluate(() => JSON.parse(localStorage.getItem('orb-x-abyss:foundation:1')))
try {
  await open()
  console.log('Browser', browser.version())
  await screen('menu')
  await click('settings')
  await page.locator('[data-setting=automatic]').uncheck()
  await page.locator('[data-setting=music]').fill('18')
  await click('back')
  await open()
  assert.equal((await settings()).settings.automatic, false)
  assert.equal((await settings()).settings.music, 18)
  await click('hero')
  await click('start')
  await page.waitForTimeout(360)
  assert.equal((await state()).shots, 0)
  await page.keyboard.down('d')
  await page.waitForTimeout(330)
  await page.keyboard.up('d')
  assert.ok((await state()).x > 315)
  await page.mouse.move(535, 215)
  await page.mouse.down()
  await page.waitForTimeout(140)
  await page.mouse.up()
  const s = await state()
  assert.ok(s.angle < 0 && s.shots > 0)
  await press('f')
  await press('Escape')
  assert.equal((await state()).scene, 'pause')
  const frozen = (await state()).t
  await page.waitForTimeout(200)
  assert.equal((await state()).t, frozen)
  await click('restart')
  await click('again')
  assert.ok((await state()).t < 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(150)
  let box = await page.locator('#field').boundingBox()
  assert.ok(Math.abs(box.width / box.height - 0.75) < 0.005 && box.x >= 0 && box.y >= 0)
  await screen('portrait')
  await page.setViewportSize({ width: 1440, height: 900 })
  await press('i')
  assert.equal(await page.locator('#panel .slot:disabled').count(), 7)
  await press('i')
  await press('Escape')
  await click('leave')
  await click('home')
  await click('book')
  await click('inspect-ice')
  await click('practice')
  for (const [i, id] of ['fire', 'ice', 'lightning', 'stone'].entries()) {
    await click('slot-' + (1 + (i % 2)))
    await click('inspect-' + id)
    await click('equip')
    assert.equal((await state()).orbs[1 + (i % 2)], id)
  }
  await screen('inventory')
  await press('Escape')
  await page.waitForTimeout(950)
  assert.ok((await state()).shots >= 3)
  await screen('practice')
  console.log('Controls, settings reload, pause, restart, resize, compendium and swaps passed')
  // Drive real production frames at a controlled clock. No entity or score writes.
  await page.addInitScript(() => {
    let pending = [],
      t = 10
    window.requestAnimationFrame = (f) => pending.push(f)
    window.tick = (count = 1) => {
      while (count--) {
        const a = pending
        pending = []
        t += 100
        for (const f of a) f(t)
      }
    }
  })
  await open()
  const enter = async (a) => page.evaluate((a) => document.querySelector(a).click(), a)
  await enter('#links [data-action=start]')
  await page.evaluate(() => {
    for (let i = 0; i < 20; i++) {
      window.tick(4)
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
      document.querySelector('#panel [data-action=restart]').click()
      document.querySelector('#panel [data-action=again]').click()
      const s = window.courtSnapshot
      if (s.t !== 0 || s.shots !== 0 || s.level !== 1 || s.hp !== 100 || s.scene !== 'game')
        throw Error('Restart leaked state')
    }
  })
  console.log('20 repeated restarts passed')
  await page.evaluate(() => {
    const key = (code) => document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }))
    key('KeyF')
    window.tick(1700)
  })
  let end = await state()
  assert.equal(end.phase, 'defeat')
  assert.equal((await settings()).runs, 1)
  await screen('defeat')
  console.log('Defeat at', end.t, 'wave', end.wave)
  await page.waitForTimeout(500) // Let the arena finish its entrance before sampling pointer coordinates.
  await page.evaluate(() => {
    // Fix only the launch seed for reproducibility. Gameplay and rewards use the normal PRNG.
    const saved = Math.random
    Math.random = () => 1 / 4294967296
    document.querySelector('#panel [data-action=again]').click()
    Math.random = saved
  })
  await page.evaluate(() => {
    if (!JSON.parse(localStorage.getItem('orb-x-abyss:foundation:1')).settings.automatic)
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))
    window.pilot = { waves: [], types: [], bossPhases: [], attacks: [], blessings: [], step: 0 }
    const pilot = window.pilot,
      field = document.querySelector('#field')
    const remember = (arr, x) => {
      if (!arr.includes(x)) arr.push(x)
    }
    window.drive = () => {
      for (let i = 0; i < 80; i++) {
        const st = window.courtSnapshot
        if (st.scene === 'result') return st.phase
        if (st.scene === 'reward') {
          const opts = [
            ...(st.hp < 75 ? ['hp'] : []),
            ...(st.orbs.filter(Boolean).length < 3 ? ['lightning', 'fire', 'ice', 'stone'] : []),
            'damage',
            'rate',
            'speed',
            'bounce',
            'hp',
            'lightning',
            'fire',
            'ice',
            'stone',
          ]
          const best = opts.find((o) => document.querySelector('[data-action="reward-' + o + '"]'))
          document.querySelector('[data-action="reward-' + best + '"]').click()
          pilot.blessings.push(best)
        }
        remember(pilot.waves, st.wave)
        for (const e of st.enemies) {
          remember(pilot.types, e.kind)
          if (e.kind === 'king') {
            remember(pilot.bossPhases, e.phase)
            if (e.wind > 0) remember(pilot.attacks, st.attack)
          }
        }
        const target = st.enemies.sort((a, b) => b.y - a.y)[0]
        if (target) {
          const box = field.getBoundingClientRect()
          field.dispatchEvent(
            new PointerEvent('pointermove', {
              clientX: box.left + box.width * (target.x / 600),
              clientY: box.top + box.height * (target.y / 800),
            }),
          )
        }
        const goal = 300 + 185 * Math.sin(st.t * 0.86)
        for (const code of ['KeyD', 'KeyA']) {
          const pressed = code === 'KeyD' ? goal > st.x + 5 : goal < st.x - 5
          window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }))
        }
        window.tick()
        pilot.step++
      }
      return ''
    }
  })
  let captured = new Set()
  for (let n = 0; n < 100; n++) {
    const finished = await page.evaluate(() => window.drive())
    const current = await state()
    if (!captured.has(current.wave)) {
      captured.add(current.wave)
      console.log('Wave', current.wave, Math.round(current.t), 's', current.hp, 'HP')
    }
    if (
      [3, 5, 8, 10].includes(current.wave) &&
      !captured.has('shot' + current.wave) &&
      current.enemies.length
    ) {
      await screen('wave' + current.wave)
      captured.add('shot' + current.wave)
    }
    if (finished) break
  }
  end = await state()
  const pilot = await page.evaluate(() => window.pilot)
  console.log(
    JSON.stringify({
      pilot,
      result: end.phase,
      time: end.t,
      hp: end.hp,
      level: end.level,
      stats: end.stats,
    }),
  )
  assert.equal(end.phase, 'victory')
  assert.equal(pilot.waves.length, 10)
  assert.equal(pilot.types.length, 5)
  assert.deepEqual(pilot.bossPhases, [1, 2])
  assert.equal(pilot.attacks.length, 3)
  assert.ok(end.level > 5 && end.stats.hits > 100 && end.stats.crits > 0)
  assert.equal((await settings()).wins, 1)
  assert.equal((await settings()).runs, 2)
  await screen('victory')
  await enter('#panel [data-action=home]')
  await enter('#links [data-action=stats]')
  assert.ok((await page.locator('#panel').textContent()).includes('Victories1'))
  assert.deepEqual(errors, [])
  console.log('Production browser QA passed')
} finally {
  await browser.close()
}
