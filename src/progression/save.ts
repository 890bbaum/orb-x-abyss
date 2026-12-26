import type { Run } from '../engine/run'
export const defaults = {
  music: 32,
  sfx: 54,
  shake: 55,
  particles: 80,
  numbers: true,
  automatic: true,
  diagnostics: false,
  muted: false,
}
export type Settings = typeof defaults
export function fresh() {
  return {
    settings: { ...defaults },
    runs: 0,
    wins: 0,
    kills: 0,
    bestWave: 0,
    bestLevel: 0,
    bestCombo: 0,
    damage: 0,
    fastest: 0,
  }
}
export const KEY = 'orb-x-abyss:foundation:1'
export function restore(raw: string | null) {
  const save = fresh()
  try {
    const parsed = JSON.parse(raw || '{}')
    for (const key of Object.keys(save) as (keyof typeof save)[]) {
      if (key !== 'settings' && Number.isFinite(parsed[key]) && parsed[key] >= 0)
        save[key] = parsed[key]
    }
    for (const key of Object.keys(defaults) as (keyof Settings)[]) {
      const val = parsed.settings?.[key]
      if (
        typeof val === typeof defaults[key] &&
        (typeof val === 'boolean' || (Number.isFinite(val) && val >= 0 && val <= 100))
      )
        Object.assign(save.settings, { [key]: val })
    }
  } catch {}
  return save
}
export class Save {
  data = fresh()
  local = true
  constructor() {
    try {
      this.data = restore(localStorage.getItem(KEY))
    } catch {
      this.local = false
    }
  }
  persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data))
      this.local = true
    } catch {
      this.local = false
    }
  }
  record(run: Run) {
    if (run.practice || !['victory', 'defeat'].includes(run.phase)) return
    const d = this.data
    d.runs++
    d.kills += run.stats.kills
    d.damage += run.stats.damage
    d.bestCombo = Math.max(d.bestCombo, run.stats.combo)
    d.bestLevel = Math.max(d.bestLevel, run.level.level)
    d.bestWave = Math.max(d.bestWave, run.director.complete)
    if (run.phase === 'victory') {
      d.wins++
      d.fastest = Math.min(d.fastest || Infinity, run.time)
    }
    this.persist()
  }
}
