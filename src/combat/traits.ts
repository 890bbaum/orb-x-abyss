import type { Enemy } from './enemies'
import type { Shot } from './physics'
import type { Run } from '../engine/run'
import { distance, FIELD, clamp } from '../engine/config'
import { balance } from '../progression/balance'
import { enemies } from './enemies'
import { orbs } from './orbs'
// Secondary hits only call deal. A child projectile has no child-spawning permission.
export function trait(run: Run, p: Shot, e: Enemy, amount: number) {
  const potency = p.potency,
    source = p.source,
    status = e.status,
    player = run.player
  const apply = (key: Parameters<typeof status.add>[0], base = 1) => {
    if (e.hp > 0) status.add(key, p.kind, source, base, potency)
  }
  const push = 1 - enemies[e.kind].resist
  if (e.hp > 0) e.knock = Math.min(340, e.knock + p.knock * 9 * push * (status.has('wet') ? 1.4 : 1))
  switch (p.effect) {
    case 'ignite':
      apply('burn', amount)
      break
    case 'venom':
      apply('poison', amount)
      break
    case 'surge':
      apply('plasma', amount)
      break
    case 'chill':
    case 'freeze':
      if (e.hp > 0) status.chill(p.kind, source, p.effect === 'chill' ? 3 : 2, potency)
      break
    case 'drench':
      apply('wet')
      break
    case 'bind':
      apply('root')
      break
    case 'pierce':
      apply('mark')
      break
    case 'drain':
      if (player.bloodReady <= 0 && player.hp < player.maxHP) {
        const n = Math.min(3, Math.max(1, Math.round(potency)))
        player.hp = Math.min(player.maxHP, player.hp + n)
        player.bloodReady = 2.4
        run.fx.text(player.x, player.y - 32, '+' + n, '#71ffbd')
      }
      break
    case 'gust':
      e.x = clamp(
        e.x + Math.sign(p.vx || e.x - 300) * 33 * push,
        FIELD.left + e.radius,
        FIELD.right - e.radius,
      )
      break
    case 'gravity':
    case 'blast':
    case 'chain': {
      let nearest: Enemy | undefined,
        shortest = 164
      const blast = p.effect === 'blast',
        gravity = p.effect === 'gravity'
      if (gravity) apply('vulnerability')
      if (blast || gravity) run.fx.burst(e.x, e.y, orbs[p.kind].color, 22)
      for (const other of run.enemies) {
        if (other === e || other.hp <= 0) continue
        const d = distance(other, e)
        if (blast && d <= 100) run.deal(other, amount * 0.65, p.kind, false, source)
        else if (gravity && d <= 155 && other.kind !== 'king') {
          const f = Math.min(0.48, 0.27 * potency) * (1 - enemies[other.kind].resist)
          other.x = clamp(
            other.x + (e.x - other.x) * f,
            FIELD.left + other.radius,
            FIELD.right - other.radius,
          )
          other.y = Math.max(FIELD.top + other.radius, other.y + (e.y - other.y) * f)
          other.status.add('vulnerability', p.kind, source, 1, potency)
        } else if (d <= shortest) {
          nearest = other
          shortest = d
        }
      }
      if (p.effect === 'chain' && nearest) {
        run.fx.bolt(e.x, e.y, nearest.x, nearest.y, '#fff688')
        run.deal(nearest, amount * 0.75, p.kind, false, source)
      }
      break
    }
    case 'split':
    case 'copy': {
      if (p.child || p.impacts !== 1) return
      const shard = p.effect === 'split'
      if (!shard && run.rng.combat() >= 0.35) return
      for (const turn of shard ? [-0.82, 0, 0.82] : [0.24]) {
        if (run.children >= balance.maxChildren || run.shots.active.length >= 400) break
        const child = run.shots.fire(
          {
            ...pSpec(p),
            radius: shard ? 4 : p.radius * 0.78,
            damage: Math.ceil(p.damage * (shard ? 0.38 : 0.55)),
            life: shard ? 1.4 : 4,
            bounces: shard ? 1 : 3,
            child: true,
          },
          p.x,
          p.y,
          Math.atan2(p.vx, -p.vy) + turn,
        )
        if (child) {
          run.children++
          child.locks.set(e.id, 0.06)
        }
      }
      break
    }
  }
}
// Copy only the specification. Pool-owned trail buffers and contact locks must stay private.
function pSpec(p: Shot) {
  const { kind, source, critical, potency, speed, crit, pierce, knock, effect, element, owner } = p
  return { kind, source, critical, potency, speed, crit, pierce, knock, effect, element, owner }
}
