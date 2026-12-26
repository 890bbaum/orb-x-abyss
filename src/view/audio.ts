import music from '../../assets/nightfall.mp3'
import type { Sound } from '../engine/events'
import type { Settings } from '../progression/save'
// Synthesized one-shot cues. Values are start Hz, end Hz, decay and gain.
const sounds: Record<Sound, [number, number, number, number, OscillatorType]> = {
  flip: [260, 760, 0.17, 0.15, 'triangle'],
  rare: [780, 1490, 0.32, 0.13, 'sine'],
  legendary: [210, 1520, 0.85, 0.23, 'triangle'],
  mythic: [90, 1780, 1.2, 0.24, 'triangle'],
  jackpot: [1800, 410, 1.07, 0.22, 'sine'],
  perfect: [1080, 2210, 0.56, 0.14, 'sine'],
  upgrade: [320, 1110, 0.42, 0.16, 'triangle'],
  acquire: [480, 990, 0.26, 0.15, 'sine'],
  unlock: [230, 920, 0.47, 0.21, 'triangle'],
  hover: [540, 680, 0.06, 0.05, 'sine'],
  menu: [410, 820, 0.15, 0.13, 'sine'],
  fire: [540, 133, 0.13, 0.115, 'triangle'],
  hit: [225, 56, 0.095, 0.2, 'triangle'],
  crit: [1420, 460, 0.19, 0.14, 'sine'],
  kill: [178, 38, 0.22, 0.21, 'triangle'],
  xp: [925, 1380, 0.105, 0.06, 'sine'],
  level: [425, 1275, 0.58, 0.2, 'sine'],
  boss: [122, 34, 0.69, 0.22, 'sawtooth'],
  victory: [310, 1240, 1.45, 0.19, 'triangle'],
  defeat: [245, 42, 1.45, 0.24, 'triangle'],
  hurt: [140, 41, 0.25, 0.19, 'square'],
  catch: [650, 875, 0.14, 0.08, 'sine'],
  wave: [188, 376, 0.64, 0.19, 'sine'],
  warn: [760, 525, 0.24, 0.085, 'triangle'],
}
export class Mixer {
  private ctx?: AudioContext
  private output?: GainNode
  private last = new Map<Sound, number>()
  private track = new Audio(music)
  constructor(private settings: Settings) {
    this.track.loop = true
    this.mix()
  }
  mix() {
    const s = this.settings
    this.track.volume = s.muted ? 0 : (s.music / 100) * 0.56
    if (this.output) this.output.gain.value = s.muted ? 0 : s.sfx / 100
  }
  unlock() {
    if (!this.ctx && window.AudioContext) {
      this.ctx = new AudioContext()
      this.output = this.ctx.createGain()
      this.output.connect(this.ctx.destination)
      this.mix()
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {})
    if (this.track.paused && !document.hidden) void this.track.play().catch(() => {})
  }
  hide() {
    this.track.pause()
  }
  play = (id: Sound) => {
    const ctx = this.ctx
    if (!ctx || !this.output || this.settings.muted || !this.settings.sfx || ctx.state !== 'running')
      return
    const t = ctx.currentTime
    if (t - (this.last.get(id) ?? -1) < (id === 'boss' ? 0.35 : 0.046)) return
    this.last.set(id, t)
    const [a, b, d, v, wave] = sounds[id]
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(a, t)
    osc.frequency.exponentialRampToValueAtTime(b, t + d)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(v, t + 0.007)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
    osc.connect(gain)
    gain.connect(this.output)
    osc.start(t)
    osc.stop(t + d + 0.02)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
  }
}
