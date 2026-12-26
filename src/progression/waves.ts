import type { EnemyId } from '../combat/enemies'
// Each string is a formation. The director cycles formations, offsetting lanes each time.
export const waves = [
  { name: 'First Light', packs: 10, period: 4.15, patterns: ['iii', 'ii', 'iii', 'iiii'] },
  { name: 'Outer Wall', packs: 10, period: 4.4, patterns: ['iiii', 'iii', 'iiiii'] },
  { name: 'Blood Wings', packs: 12, period: 4.25, patterns: ['eii', 'iiee', 'iiiei'] },
  { name: 'Crimson Tide', packs: 12, period: 4.4, patterns: ['eieie', 'iiei', 'eeii', 'ieiii'] },
  {
    name: 'Iron Oath',
    packs: 11,
    period: 4.45,
    patterns: ['igii', 'ieiie', 'igie', 'ieiei'],
    eliteAt: 4,
  },
  { name: 'Emberfall', packs: 12, period: 4.55, patterns: ['iiri', 'eige', 'rieii', 'giie'] },
  { name: 'Bone March', packs: 12, period: 4.25, patterns: ['griei', 'eieei', 'iriri', 'igiei'] },
  { name: 'Broken Ranks', packs: 13, period: 4.35, patterns: ['greie', 'eigei', 'riiir', 'eggei'] },
  {
    name: 'Last Bastion',
    packs: 14,
    period: 4.4,
    patterns: ['egirei', 'rgeigr', 'eeiiei', 'gieirg'],
    eliteAt: 6,
  },
  { name: 'The Abyss King', packs: 1, period: 0, patterns: ['k'] },
]
const letters: Record<string, EnemyId> = {
  i: 'imp',
  e: 'eye',
  r: 'ranger',
  g: 'guardian',
  k: 'king',
  G: 'guardian',
}
export class Director {
  wave = 1
  pack = 0
  next = 0.45
  complete = 0
  intermission = false
  get data() {
    return waves[this.wave - 1]
  }
  update(
    dt: number,
    count: number,
    spawn: (k: EnemyId, x: number, y: number, elite: boolean) => void,
    rng: () => number,
  ) {
    this.next -= dt
    if (this.intermission) {
      if (this.next > 0) return
      this.wave++
      this.pack = 0
      this.intermission = false
    }
    const w = this.data
    if (this.pack >= w.packs) {
      if (!count && this.wave < waves.length) {
        this.complete = this.wave
        this.next = 2.4
        this.intermission = true
        return 'clear'
      }
      return
    }
    if (this.next > 0 || count > 55) return
    const seq = this.pack === w.eliteAt ? 'eiGie' : w.patterns[this.pack % w.patterns.length]
    const space = 465 / seq.length
    const offset = (rng() - 0.5) * Math.min(space * 0.82, 105)
    for (let i = 0; i < seq.length; i++) {
      const c = seq[i]
      spawn(
        letters[c],
        c === 'k' ? 300 : 300 + offset + space * (i - (seq.length - 1) / 2),
        c === 'k' ? 91 : 68 + (i % 2) * 27,
        c === 'G',
      )
    }
    this.pack++
    this.next = w.period
    if (this.pack === 1) return 'start'
  }
}
