export type Sound =
  | 'mythic'
  | 'legendary'
  | 'unlock'
  | 'acquire'
  | 'upgrade'
  | 'perfect'
  | 'flip'
  | 'rare'
  | 'jackpot'
  | 'menu'
  | 'hover'
  | 'fire'
  | 'hit'
  | 'crit'
  | 'kill'
  | 'xp'
  | 'level'
  | 'boss'
  | 'victory'
  | 'defeat'
  | 'hurt'
  | 'catch'
  | 'wave'
  | 'warn'
export interface Feedback {
  burst: (x: number, y: number, color: string, count: number) => void
  text: (x: number, y: number, value: string, color: string, loud?: boolean) => void
  bolt: (x: number, y: number, x2: number, y2: number, color: string) => void
  sound: (s: Sound) => void
  shake: (strength: number) => void
  banner: (title: string, subtitle: string) => void
}
const off = () => {}
export const silent: Feedback = {
  burst: off,
  text: off,
  bolt: off,
  sound: off,
  shake: off,
  banner: off,
}
