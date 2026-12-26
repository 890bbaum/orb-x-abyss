import { FIELD, clamp } from '../engine/config'
import { balance } from '../progression/balance'
import type { Player } from './player'
export function direction(p: Player, offset: number, radius: number) {
  const width = p.pattern === 'focus' ? 5 : 9
  return {
    x: clamp(p.x + offset * width, FIELD.left + radius, FIELD.right - radius),
    angle: clamp(p.angle + offset * balance.pattern[p.pattern], -1.42, 1.42),
  }
}
