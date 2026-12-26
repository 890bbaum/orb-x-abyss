import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  headless: true,
})
const url = pathToFileURL('dist/ORB-x-ABYSS-0.2.html').href + '?telemetry=1'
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
const settings = () => page.evaluate(() => JSON.parse(localStorage.getItem('orb-x-abyss:fortune:2')))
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
  await click('inspect-arcane')
  await click('practice')
  for (const [i, id] of ['fire', 'ice', 'lightning', 'stone'].entries()) {
    await click('slot-' + (1 + (i % 2)))
    await click('sample-' + id)
    await click('equip')
    if (i > 1) await click('install')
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
    window.nativeFrame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => pending.push(f)
    window.tick = (count = 1, elapsed = 100) => {
      while (count--) {
        const a = pending
        pending = []
        t += elapsed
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

  await enter('#panel [data-action=home]')
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const hero of (process.env.HEROES || 'keeper,gambler,berserker').split(',')) {
    await enter('#links [data-action=hero]')
    await enter('[data-action=select-' + hero + ']')
    await screen('heroes-' + hero)
    await page.evaluate((seed) => {
      const field = document.querySelector('#seed')
      field.value = seed
      field.dispatchEvent(new Event('input', { bubbles: true }))
      document.querySelector('#panel [data-action=start]').click()
      if (!JSON.parse(localStorage.getItem('orb-x-abyss:fortune:2')).settings.automatic)
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))
    }, process.env.SEED || '1')
    await page.waitForTimeout(540)
    assert.equal((await state()).hero, hero)
    await page.evaluate(() => {
      const field = document.querySelector('#field'),
        box = field.getBoundingClientRect()
      window.pilot = {
        waves: [],
        types: [],
        bossPhases: [],
        attacks: [],
        blessings: [],
        peak: 0,
        levels: 0,
        step: 0,
      }
      const pilot = window.pilot,
        remember = (a, v) => {
          if (!a.includes(v)) a.push(v)
        }
      const action = (name) => {
        const el = document.querySelector('#panel [data-action="' + name + '"]')
        if (!el) throw Error('Missing ' + name)
        el.click()
      }
      window.drive = () => {
        for (let i = 0; i < 60; i++) {
          const st = window.courtSnapshot
          if (st.scene === 'result') return st.phase
          if (st.scene === 'reward') {
            if (st.level === 2 && !pilot.levels) {
              pilot.levels++
              return 'hidden'
            }
            for (const c of st.hand.slice(0, 3)) if (!c.type) action('flip-' + c.id)
            if (st.level === 2 && pilot.levels === 1) {
              pilot.levels++
              return 'revealed'
            }
            const pool = window.courtSnapshot.hand.filter((c) => c.type)
            const score = (c) =>
              (c.type === 'jackpot' ? 500 : 0) +
              (c.type === 'orb' && st.orbs.filter(Boolean).length < st.slots ? 100 : 0) +
              (c.type === 'upgrade' ? 55 : 0) +
              (c.type === 'stat' ? 40 : 0) +
              c.rarity * 4
            const c = pool.sort((a, b) => score(b) - score(a))[0]
            pilot.blessings.push(c.key)
            action('take-' + c.id)
            const extra = document.querySelector(
              '#panel [data-action=addorb],#panel [data-action^="merge-"],#panel [data-action=salvage]',
            )
            if (extra) extra.click()
          }
          remember(pilot.waves, st.wave)
          pilot.peak = Math.max(pilot.peak, st.shots)
          for (const e of st.enemies) {
            remember(pilot.types, e.kind)
            if (e.kind === 'king') {
              remember(pilot.bossPhases, e.phase)
              if (e.wind > 0) remember(pilot.attacks, st.attack)
            }
          }
          const target = st.enemies.sort((a, b) => b.y - a.y)[0]
          if (target)
            field.dispatchEvent(
              new PointerEvent('pointermove', {
                clientX: box.left + box.width * (target.x / 600),
                clientY: box.top + box.height * (target.y / 800),
              }),
            )
          let goal = 300 + 185 * Math.sin(st.t * 0.86)
          if (st.attack === 'rift' && st.enemies.some((e) => e.kind === 'king' && e.wind > 0)) {
            const opts = [80, 170, 260, 350, 440, 520].filter((x) =>
              st.markers.every((t) => Math.abs(t - x) > 75),
            )
            goal = opts.sort((a, b) => Math.abs(a - st.x) - Math.abs(b - st.x))[0] ?? goal
          }
          for (const code of ['KeyD', 'KeyA']) {
            const pressed = code === 'KeyD' ? goal > st.x + 6 : goal < st.x - 6
            window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }))
          }
          window.tick()
          pilot.step++
        }
        return ''
      }
    })
    if (hero === 'keeper') {
      const first = await page.evaluate(() => {
        let state = ''
        for (let i = 0; i < 40 && !state; i++) state = window.drive()
        return state
      })
      assert.equal(first, 'hidden')
      await page.setViewportSize({ width: 390, height: 844 })
      await screen('mobile-fate')
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector('#panel').scrollWidth <=
            document.querySelector('#panel').clientWidth + 2,
        ),
      )
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.evaluate(() => {
        const ui = (key) => {
          const btn = document.querySelector('#panel [data-action="' + key + '"]')
          if (!btn || btn.disabled) throw Error('Unavailable ' + key)
          btn.click()
        }
        const snap = () => window.courtSnapshot
        const old = snap().hand[0].id
        ui('tool-extra')
        ui('tool-reveal')
        ui('tool-reroll')
        const cards = snap().hand
        if (cards.length !== 6 || cards[0].id === old) throw Error('Reroll failed')
        ui('tool-vision')
        ui('vision-' + cards[0].id)
        if (!document.querySelectorAll('.reverse').length) throw Error('Vision exposed hand')
        ui('flip-' + cards[0].id)
        ui('tool-banish')
        ui('ban-' + cards[0].id)
        if (snap().hand[0].id === cards[0].id) throw Error('Banish failed')
        for (const c of snap().hand.slice(0, 4)) ui('flip-' + c.id)
        if (document.querySelectorAll('.face').length !== 4) throw Error('Extra reveal failed')
        ui('odds')
        ui('canceltool')
        ui('tool-double')
        for (const c of snap().hand.slice(0, 2)) {
          ui('take-' + c.id)
          document.querySelector('#panel [data-action=salvage]')?.click()
        }
        if (snap().scene !== 'game') throw Error('Double pick failed')
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
        ui('restart')
        ui('again')
        Object.assign(window.pilot, {
          waves: [],
          types: [],
          bossPhases: [],
          attacks: [],
          blessings: [],
          peak: 0,
          levels: 0,
          step: 0,
        })
      })
      console.log(
        'Mobile hand, extra card, reveal, reroll, Vision, Banish, odds and Double Pick passed',
      )
    }
    let last = 0,
      measured = false
    for (let n = 0; n < 240; n++) {
      const finished = await page.evaluate(() => window.drive())
      const current = await state()
      if (finished === 'hidden' || finished === 'revealed') {
        await screen(finished + '-' + hero)
        continue
      }
      if (
        process.env.DENSE &&
        !measured &&
        current.scene === 'game' &&
        current.wave === 9 &&
        current.shots >= 75
      ) {
        measured = true
        const metrics = await page.evaluate(
          () =>
            new Promise((resolve) => {
              const times = []
              let start = 0,
                last = 0,
                peak = 0,
                total = 0
              function sample(now) {
                if (!start) start = now
                if (last) {
                  times.push(now - last)
                  window.tick(1, now - last)
                  const s = window.courtSnapshot
                  total += s.shots
                  peak = Math.max(s.shots, peak)
                  if (now - start >= 6000 || s.scene !== 'game') {
                    times.sort((a, b) => a - b)
                    resolve({
                      frames: times.length,
                      ms: now - start,
                      fps: (1000 * times.length) / (now - start),
                      p95: times[Math.floor(times.length * 0.95)],
                      meanShots: total / times.length,
                      peak,
                    })
                    return
                  }
                }
                last = now
                window.nativeFrame(sample)
              }
              window.nativeFrame(sample)
            }),
        )
        console.log('Dense RAF', JSON.stringify(metrics))
      }
      if (current.wave !== last) {
        last = current.wave
        console.log(
          hero,
          'wave',
          last,
          Math.round(current.t),
          current.level,
          current.hp.toFixed(1),
          current.slots,
        )
        if ([5, 9, 10].includes(last)) await screen('wave' + last + '-' + hero)
      }
      if (finished) break
    }
    end = await state()
    const pilot = await page.evaluate(() => window.pilot)
    console.log(
      JSON.stringify({
        hero,
        pilot,
        result: end.phase,
        time: end.t,
        hp: end.hp,
        level: end.level,
        slots: end.slots,
        stats: end.stats,
      }),
    )
    assert.equal(pilot.waves.length, 10)
    assert.equal(pilot.types.length, 5)
    assert.deepEqual(pilot.bossPhases, [1, 2])
    assert.ok(end.level > 15 && end.stats.hits > 100 && end.stats.crits > 0)
    assert.equal(end.phase, 'victory')
    await screen('victory-' + hero)
    await enter('#panel [data-action=home]')
  }
  await enter('#links [data-action=stats]')
  const save = await settings()
  assert.equal(save.runs, 1 + (process.env.HEROES || 'keeper,gambler,berserker').split(',').length)
  assert.equal(save.wins, save.runs - 1)
  assert.ok(save.collection.arcane.count > 0)
  assert.deepEqual(errors, [])
  console.log('Production browser QA passed')
} finally {
  await browser.close()
}
