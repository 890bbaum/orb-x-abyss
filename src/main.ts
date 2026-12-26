import './view/theme.css'
import { FixedClock, STEP } from './engine/config'
import { controls, Input } from './engine/input'
import { Run } from './engine/run'
import { Save } from './progression/save'
import type { OrbId } from './combat/orbs'
import type { Reward } from './progression/level'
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
  selected: OrbId = 'arcane'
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
  run = new Run(fx, Math.floor(Math.random() * 4294967296), practice)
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
    previous = scene
    setScene('inventory')
  }
  slot = i
  selected =
    run.bag.slots[i]?.kind ??
    run.bag.available.find((k) => !run!.bag.slots.some((o) => o?.kind === k)) ??
    run.bag.available[0]
  ui.orbPanel(selected, run, slot)
}
function goBack() {
  if (scene === 'home' || scene === 'reward' || scene === 'result') return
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
  switch (key) {
    case 'home':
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
    case 'hero':
      previous = 'home'
      setScene(key)
      ui.character('keeper')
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
      ui.orbPanel('arcane')
      break
    case 'slot':
      inventory(Number(param))
      break
    case 'inspect':
      selected = param as OrbId
      ui.orbPanel(selected, run, slot)
      break
    case 'equip':
      if (run?.bag.equip(selected, slot)) {
        ui.refreshBag(run)
        ui.orbPanel(selected, run, slot)
      }
      break
    case 'restart':
    case 'leave':
      setScene(key)
      ui.confirm(key)
      break
    case 'reward':
      if (scene === 'reward' && run?.choose(param as Reward)) {
        ui.refreshBag(run)
        ui.updateHud(run, prefs.automatic)
        setScene('game')
      }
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
      ui.rewards(run)
    } else if (run.phase === 'victory' || run.phase === 'defeat') {
      save.record(run)
      setScene('result')
      ui.result(run, save.local)
    }
  }
  requestAnimationFrame(frame)
}
async function boot() {
  ui.home()
  ui.hud()
  ui.utilities(prefs.muted)
  await Promise.all([preload(), renderer.load(), document.fonts.ready])
  el('loading').hidden = true
  setScene('home')
  document.addEventListener('pointerdown', () => mixer.unlock())
  document.addEventListener('keydown', (e) => {
    mixer.unlock()
    if (scene === 'reward' && run && !e.repeat && /^[123]$/.test(e.key))
      action('reward-' + run.level.choices[Number(e.key) - 1])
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
      }
    },
  })
boot().catch((err) => {
  el('loading').textContent = 'The court could not load. Reopen this file in a current browser.'
  console.error(err)
})
