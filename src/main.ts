import './view/theme.css'
import { FixedClock, STEP } from './engine/config'
import { controls, Input } from './engine/input'
import { Run } from './engine/run'
import { Save } from './progression/save'
import type { OrbId } from './combat/orbs'
import type { Resolution } from './progression/level'
import type { Resource } from './progression/cards'
import { fate, resolve, odds } from './view/fate'
import type { Hero } from './combat/characters'
import { preload } from './view/art'
import { Mixer } from './view/audio'
import { Effects } from './view/effects'
import { Renderer } from './view/renderer'
import * as ui from './view/interface'
const el = ui.byId
const save = new Save(),
  prefs = save.data.settings,
  mixer = new Mixer(prefs)
const fx = new Effects(prefs, mixer.play, el('announcement'))
const field = el('field') as HTMLCanvasElement
const renderer = new Renderer(field, fx)
const timer = new FixedClock()
type Scene =
  | 'home'
  | 'game'
  | 'reward'
  | 'result'
  | 'inventory'
  | 'hero'
  | 'details'
  | 'settings'
  | 'stats'
  | 'book'
  | 'pause'
  | 'restart'
  | 'leave'
  | 'help'
let scene: Scene = 'home',
  previous: Scene = 'home',
  run: Run | undefined,
  slot = 0,
  selected: OrbId | undefined,
  hero: Hero = save.data.hero,
  seed = '',
  moving = false,
  compare = -1,
  remove = false,
  confirm = false,
  tool: Resource | undefined,
  claim = 0,
  replace = -1
let last = 0,
  hudAge = 0,
  frames = 0,
  sample = 0
const playing = () => scene === 'game' && run?.phase === 'battle'
const input = new Input(field, playing, action)
function setScene(next: Scene) {
  scene = next
  timer.clear()
  input.reset()
  el('menu').inert = scene !== 'home'
  el('game').inert = scene !== 'game'
  if (next === 'game' || next === 'home') ui.closePanel()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function launch(practice = false) {
  if (run) save.discover(run)
  moving = false
  compare = -1
  remove = false
  confirm = false
  replace = -1
  selected = undefined
  run = new Run(
    fx,
    seed === '' ? Math.floor(Math.random() * 4294967296) : Number(seed) >>> 0,
    practice,
    hero,
  )
  fx.rng = run.rng.visual
  save.discover(run)
  claim = 0
  tool = undefined
  fx.reset()
  input.state = controls(prefs.automatic)
  el('menu').hidden = true
  el('game').hidden = false
  setScene('game')
  ui.refreshBag(run)
  ui.updateHud(run, prefs.automatic)
  renderer.resize()
  renderer.draw(run, 0)
  if (practice) inventory(1)
}
function inventory(i: number) {
  if (!run || i >= run.bag.unlocked) return
  if (scene !== 'inventory') {
    moving = false
    compare = -1
    previous = scene
    setScene('inventory')
  }
  if (moving) {
    run.bag.move(slot, i)
    moving = false
  }
  if (compare === -2 && run.bag.slots[i] && slot !== i) {
    compare = i
    redraw()
    return
  }
  slot = i
  selected = undefined
  compare = -1
  remove = false
  confirm = false
  moving = false
  redraw()
}
function redraw() {
  if (run) ui.inventory(run, slot, moving, compare, remove, selected, confirm)
}
function resultOfChoice(id: number, res?: Resolution) {
  if (!run || !run.choose(id, res)) return false
  claim = 0
  replace = -1
  tool = undefined
  save.discover(run)
  ui.refreshBag(run)
  ui.updateHud(run, prefs.automatic)
  if (run.phase === 'reward') fate(run, undefined, 0, !run.level.taken.size)
  else setScene('game')
  return true
}
function decision(key: string, param: string) {
  if (!run) return
  const l = run.level,
    n = Number(param)
  if (key === 'odds') {
    odds(run)
    return
  }
  if (key === 'canceltool') {
    claim = 0
    replace = -1
    tool = undefined
  }
  if (key === 'flip' && l.reveal(n)) {
    const c = l.find(n)!
    mixer.play(
      c.jackpot
        ? 'jackpot'
        : c.rarity === 5
          ? 'mythic'
          : c.rarity === 4
            ? 'legendary'
            : c.rarity >= 2
              ? 'rare'
              : 'flip',
    )
    save.discover(run)
    fate(run, tool, n)
    return
  }
  if (key === 'tool') {
    const k = param as Resource
    if (k === 'banish' || k === 'vision') tool = tool === k ? undefined : k
    else {
      l.use(k)
      tool = undefined
    }
  }
  if (key === 'vision' || key === 'ban') {
    l.use(key === 'ban' ? 'banish' : 'vision', n)
    tool = undefined
  }
  if (key === 'take') {
    if (resultOfChoice(n)) return
    if (l.revealed.has(n) && !l.taken.has(n) && l.find(n)?.orb) {
      claim = n
      replace = -1
    }
  }
  if (claim && l.find(claim)) {
    if (key === 'replace') replace = n
    if (key === 'reconsider') replace = -1
    if (key === 'addorb' && resultOfChoice(claim, { mode: 'equip', index: run.bag.free })) return
    if (key === 'merge' && resultOfChoice(claim, { mode: 'upgrade', index: n })) return
    if (key === 'accept' && resultOfChoice(claim, { mode: 'replace', index: replace, confirm: true }))
      return
    if (key === 'salvage' && resultOfChoice(claim, { mode: 'cash' })) return
    resolve(run, l.find(claim)!, replace)
    return
  }
  fate(run, tool)
}
function goBack() {
  if (scene === 'reward') {
    decision('canceltool', '')
    return
  }
  if (scene === 'home' || scene === 'result') return
  if (scene === 'game') {
    if (playing()) {
      setScene('pause')
      ui.pause()
    }
    return
  }
  if (scene === 'pause') {
    setScene('game')
    return
  }
  if (scene === 'inventory' && run) ui.refreshBag(run)
  if (scene === 'restart' || scene === 'leave' || previous === 'pause') {
    setScene('pause')
    ui.pause()
    return
  }
  setScene(run ? 'game' : 'home')
}
function apply() {
  document.body.classList.toggle('lowmotion', prefs.reduced)
  document.body.classList.toggle('fast', prefs.fast)
  save.persist()
  mixer.mix()
  input.state.auto = prefs.automatic
  ui.utilities(prefs.muted)
  if (run) ui.updateHud(run, prefs.automatic)
}
function action(id: string) {
  if (id === 'back') {
    goBack()
    return
  }
  if (id === 'pause') {
    if (scene === 'pause' || playing()) goBack()
    return
  }
  if (id === 'inventory') {
    if (scene === 'inventory') goBack()
    else if (playing() || scene === 'pause') inventory(0)
    return
  }
  if (id === 'debug' || (id === 'auto' && playing())) {
    if (id === 'debug') prefs.diagnostics = !prefs.diagnostics
    else prefs.automatic = !prefs.automatic
    apply()
    return
  }
  const [key, param] = id.split('-')
  if (scene === 'reward') {
    decision(key, param)
    return
  }
  switch (key) {
    case 'home':
      if (run) save.discover(run)
      run = undefined
      fx.reset()
      el('menu').hidden = false
      el('game').hidden = true
      setScene('home')
      break
    case 'start':
      launch()
      break
    case 'again':
      launch(run?.practice)
      break
    case 'practice':
      launch(true)
      break
    case 'select':
      hero = param as Hero
      save.data.hero = hero
      save.persist()
      ui.character(hero, seed)
      break
    case 'details':
      if (run) {
        previous = scene
        setScene('details')
        ui.details(run)
      }
      break
    case 'pattern':
      if (run) {
        run.player.pattern = run.player.pattern === 'spread' ? 'focus' : 'spread'
        if (scene === 'details') ui.details(run)
      }
      break
    case 'hero':
      previous = 'home'
      setScene(key)
      ui.character(hero, seed)
      break
    case 'stats':
      previous = 'home'
      setScene(key)
      ui.statistics(save)
      break
    case 'settings':
      previous = scene
      setScene(key)
      ui.settings(prefs)
      break
    case 'help':
      previous = scene
      setScene(key)
      ui.help()
      break
    case 'book':
      previous = 'home'
      setScene(key)
      ui.book(save)
      break
    case 'slot':
      inventory(Number(param))
      break
    case 'inspect':
      ui.book(save, param as OrbId)
      break
    case 'move':
      moving = true
      compare = -1
      selected = undefined
      redraw()
      break
    case 'compare':
      compare = -2
      selected = undefined
      redraw()
      break
    case 'remove':
      remove = true
      redraw()
      break
    case 'discard':
      run?.bag.discard(slot, true)
      inventory(slot)
      break
    case 'sample':
      selected = param as OrbId
      confirm = false
      compare = -1
      redraw()
      break
    case 'cancel':
      moving = false
      compare = -1
      inventory(slot)
      break
    case 'equip':
      if (run?.bag.slots[slot]) {
        confirm = true
        redraw()
        break
      }
    case 'install':
      if (run && selected) {
        run.bag.sample(selected, slot, confirm)
        inventory(slot)
      }
      break
    case 'restart':
    case 'leave':
      setScene(key)
      ui.confirm(key)
      break
    case 'mute':
      prefs.muted = !prefs.muted
      apply()
      break
    case 'full':
      if (document.fullscreenElement) void document.exitFullscreen()
      else void document.documentElement.requestFullscreen().catch(() => {})
      break
  }
}
function resize() {
  if (run) {
    renderer.resize()
    renderer.draw(run, 0)
  }
}
function frame(now: number) {
  const elapsed = last ? (now - last) / 1000 : 0
  last = now
  if (run && scene === 'game') {
    timer.tick(elapsed, () => run!.step(input.poll(STEP)))
    renderer.draw(run, Math.min(elapsed, 0.1))
    hudAge += elapsed
    if (hudAge > 0.08 || run.phase !== 'battle') {
      hudAge = 0
      ui.updateHud(run, prefs.automatic)
    }
    frames++
    sample += elapsed
    const d = el('diagnostics')
    if (d.hidden === prefs.diagnostics) d.hidden = !prefs.diagnostics
    if (sample >= 0.5) {
      if (prefs.diagnostics)
        d.textContent = `${Math.round(frames / sample)} FPS  ·  ${run.enemies.length} foes  ·  ${run.shots.active.length} orbs  ·  ${run.arrows.active.length} hostile  ·  ${run.pickups.active.length} XP`
      frames = 0
      sample = 0
    }
    if (run.phase === 'reward') {
      setScene('reward')
      tool = undefined
      claim = 0
      save.discover(run)
      fate(run, undefined, 0, true)
    } else if (run.phase === 'victory' || run.phase === 'defeat') {
      save.record(run)
      setScene('result')
      ui.result(run, save.local)
    }
  }
  requestAnimationFrame(frame)
}
async function boot() {
  document.body.classList.toggle('lowmotion', prefs.reduced)
  document.body.classList.toggle('fast', prefs.fast)
  ui.home()
  ui.hud()
  ui.utilities(prefs.muted)
  await Promise.all([preload(), renderer.load(), document.fonts.ready])
  el('loading').hidden = true
  setScene('home')
  document.addEventListener('pointerdown', () => mixer.unlock())
  document.addEventListener('keydown', (e) => {
    mixer.unlock()
    if (
      scene === 'reward' &&
      run &&
      !e.repeat &&
      !claim &&
      /^[1-6]$/.test(e.key) &&
      el('panel').classList.contains('fortune')
    ) {
      const c = run.level.hand[Number(e.key) - 1]
      if (c && !run.level.revealed.has(c.id)) action('flip-' + c.id)
    }
  })
  document.addEventListener('pointerover', (e) => {
    if ((e.target as Element).closest('button:not(:disabled)') && e.pointerType === 'mouse')
      mixer.play('hover')
  })
  document.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('[data-action]')
    if (button && !button.disabled) {
      mixer.play('menu')
      action(button.dataset.action!)
    }
  })
  document.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement
    if (target.id === 'seed') {
      seed = target.value.replace(/[^0-9]/g, '').slice(0, 10)
      target.value = seed
      return
    }
    const name = target.dataset.setting
    if (!name) return
    const value = target.type === 'checkbox' ? target.checked : Number(target.value)
    Object.assign(prefs, { [name]: value })
    if (target.type === 'range') target.nextElementSibling!.textContent = value + '%'
    apply()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      mixer.hide()
      input.reset()
      if (playing()) goBack()
    } else if (scene === 'home') mixer.unlock()
  })
  window.addEventListener('blur', () => {
    input.reset()
    if (playing()) goBack()
  })
  window.addEventListener('resize', resize)
  requestAnimationFrame(frame)
}
// Explicitly opt in to a detached, read-only snapshot for automated browser QA.
if (location.search.includes('telemetry=1'))
  Object.defineProperty(window, 'courtSnapshot', {
    get() {
      const r = run
      return {
        scene,
        seed: r?.seed,
        hero: r?.player.hero,
        slots: r?.bag.unlocked,
        hand: r?.level.hand.map((c) =>
          r.level.revealed.has(c.id)
            ? { id: c.id, type: c.type, rarity: c.rarity, key: c.key }
            : { id: c.id },
        ),
        phase: r?.phase,
        t: r?.time,
        level: r?.level.level,
        wave: r?.director.wave,
        hp: r?.player.hp,
        x: r?.player.x,
        angle: r?.player.angle,
        shots: r?.shots.active.length,
        stats: r ? structuredClone(r.stats) : null,
        orbs: r?.bag.slots.map((o) => o?.kind),
        enemies: r?.enemies.map(({ kind, x, y, hp, phase, elite, wind }) => ({
          kind,
          x,
          y,
          hp,
          phase,
          elite,
          wind,
        })),
        attack: r?.throne.attack,
        markers: r?.throne.targets.slice(),
      }
    },
  })
boot().catch((err) => {
  el('loading').textContent = 'The court could not load. Reopen this file in a current browser.'
  console.error(err)
})
