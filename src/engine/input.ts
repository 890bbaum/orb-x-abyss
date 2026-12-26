import { FIELD, clamp } from './config'
export interface Control {
  move: number
  aimX: number
  aimY: number
  angle: number
  pointer: boolean
  fire: boolean
  auto: boolean
}
export function controls(auto = true): Control {
  return { move: 0, aimX: 300, aimY: 0, angle: 0, pointer: false, fire: false, auto }
}
export const aimAt = (x: number, tx: number, ty: number) =>
  clamp(Math.atan2(tx - x, Math.max(28, FIELD.launch - ty)), -1.23, 1.23)
export class Input {
  keys = new Set<string>()
  held = false
  private tap = false
  state = controls()
  constructor(
    canvas: HTMLCanvasElement,
    private playing: () => boolean,
    action: (a: string) => void,
  ) {
    const aim = (e: PointerEvent) => {
      if (!this.playing()) return
      const box = canvas.getBoundingClientRect()
      this.state.pointer = true
      this.state.aimX = ((e.clientX - box.left) * FIELD.w) / box.width
      this.state.aimY = ((e.clientY - box.top) * FIELD.h) / box.height
    }
    canvas.onpointermove = aim
    canvas.onpointerdown = (e) => {
      if (e.button === 0 && this.playing()) {
        canvas.setPointerCapture(e.pointerId)
        aim(e)
        this.held = true
        this.tap = true
      }
    }
    canvas.onlostpointercapture =
      canvas.onpointerup =
      canvas.onpointercancel =
        () => {
          this.held = false
        }
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (this.playing() && ['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
      if (!e.repeat) {
        const name = (
          {
            Escape: 'back',
            KeyP: 'pause',
            KeyF: 'auto',
            KeyI: 'inventory',
            Backquote: 'debug',
          } as Record<string, string>
        )[e.code]
        if (name) action(name)
        if (this.playing()) {
          this.keys.add(e.code)
          if (e.code === 'Space') this.tap = true
        }
      }
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    for (const el of document.querySelectorAll<HTMLElement>('[data-key]')) {
      const key = el.dataset.key!
      el.onpointerdown = (e) => {
        el.setPointerCapture(e.pointerId)
        this.keys.add(key)
      }
      el.onlostpointercapture = el.onpointercancel = el.onpointerup = () => this.keys.delete(key)
    }
  }
  reset() {
    this.tap = false
    this.keys.clear()
    this.held = false
    this.state.fire = false
    this.state.move = 0
  }
  poll(dt: number) {
    const k = this.keys,
      s = this.state
    s.move = Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft'))
    const turn = Number(k.has('KeyE')) - Number(k.has('KeyQ'))
    if (turn) {
      s.pointer = false
      s.angle = clamp(s.angle + turn * dt * 1.95, -1.23, 1.23)
    }
    if (k.has('KeyW')) {
      s.pointer = false
      s.angle = 0
    }
    s.fire = this.tap || this.held || k.has('Space')
    this.tap = false
    return s
  }
}
