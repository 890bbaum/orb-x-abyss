import { FIELD, STEP, LIMIT, clamp, distance, random, type Point } from './config'
import type { Control } from './input'
import { silent, type Feedback } from './events'
import { Pool } from './pool'
import { Player } from '../combat/player'
import type { Hero } from '../combat/characters'
import { Enemy, enemies, march, type EnemyId, type EnemyActions } from '../combat/enemies'
import { Throne, type ThroneActions } from '../combat/boss'
import { Projectiles, type PhysicsHooks, type Shot } from '../combat/physics'
import { sweepCircle } from '../combat/collision'
import { damage, impactPower, records } from '../combat/damage'
import { orbs, spec, type OrbId } from '../combat/orbs'
import { Director } from '../progression/waves'
import { Pickups } from '../progression/pickups'
import { streams, type Streams } from '../progression/balance'
import { direction } from '../combat/patterns'
import { trait } from '../combat/traits'
import { Level, type Resolution } from '../progression/level'
import { Inventory } from '../progression/inventory'

export type Phase = 'battle' | 'reward' | 'collapse' | 'victory' | 'defeat'
interface Arrow extends Point {
  vx: number
  vy: number
  damage: number
  dark: boolean
}
export class Run {
  phase: Phase = 'battle'
  player: Player
  bag: Inventory
  level: Level
  children = 0
  souls = new Map<number, { count: number; until: number }>()
  director = new Director()
  stats = records()
  shots = new Projectiles()
  enemies: Enemy[] = []
  pickups = new Pickups()
  arrows = new Pool<Arrow>(96, () => ({}) as Arrow)
  throne = new Throne()
  king?: Enemy
  time = 0
  combo = 0
  streak = 0
  freeze = 0
  hitPauseReady = 0
  collapseTime = 0
  serial = 0
  rng: Streams
  constructor(
    public fx: Feedback = silent,
    public seed = 1,
    public practice = false,
    hero: Hero = 'keeper',
  ) {
    this.player = new Player(hero)
    this.rng = streams(seed)
    this.bag = new Inventory(hero, practice, this.rng.orbs)
    this.level = new Level(this.player, this.bag, this.rng)
  }
  spawn = (kind: EnemyId, x: number, y: number, elite = false) => {
    if (this.enemies.length >= LIMIT.mobs) return
    const e = new Enemy(++this.serial, kind, x, y, this.director.wave, elite)
    this.enemies.push(e)
    if (kind === 'king') this.king = e
    if (elite) this.fx.banner('Iron Champion', 'ELITE  /  SHATTER ITS GUARD')
    return e
  }
  private cast() {
    const p = this.player,
      slots = this.bag.slots
    const n = slots.reduce((count, o) => count + Number(!!o), 0)
    const echo = p.charge >= 3
    let index = 0
    for (const orb of slots)
      if (orb) {
        const s = spec(orb, p),
          offset = index++ - (n - 1) / 2
        const { x, angle } = direction(p, offset, s.radius)
        const soul = this.souls.get(orb.id)
        if (soul && soul.until > this.time) s.damage = Math.round(s.damage * (1 + soul.count * 0.12))
        this.shots.fire(s, x, FIELD.launch, angle)
        if (echo) {
          const bonus = {
            ...s,
            damage: Math.ceil(s.damage * (p.hero === 'keeper' ? 0.52 : 0.38)),
            child: true,
          }
          for (const a of [-0.21, 0.21])
            this.shots.fire(bonus, x, FIELD.launch, clamp(angle + a, -1.43, 1.43))
        }
        if (p.multishot > 0) {
          const bonus = { ...s, damage: Math.ceil(s.damage * 0.48), child: true }
          for (let i = 0; i < p.multishot; i++)
            this.shots.fire(bonus, x, FIELD.launch, clamp(angle + [0.11, -0.11, 0.29][i], -1.43, 1.43))
        }
      }
    if (echo) {
      p.charge = 0
      this.fx.text(p.x, 638, 'ECHO', '#66fff4', true)
      this.fx.burst(p.x, FIELD.launch, '#59e8ff', 17)
    }
    this.fx.sound('fire')
  }
  private wound = (amount: number) => {
    const p = this.player
    if (p.invulnerable > 0 || p.hp <= 0 || this.phase !== 'battle') return
    amount = Math.max(1, Math.round((amount * 100) / (100 + p.armor * 3)))
    this.stats.received += Math.min(p.hp, amount)
    p.hp = Math.max(0, p.hp - amount)
    p.invulnerable = 1
    this.combo = 0
    this.fx.sound('hurt')
    this.fx.shake(5)
    this.fx.burst(p.x, p.y, '#ff4964', 18)
    this.fx.text(p.x, p.y - 43, '−' + amount, '#ff7889', true)
    if (!p.hp) {
      this.phase = 'defeat'
      this.fx.sound('defeat')
    }
  }
  deal(e: Enemy, amount: number, kind: OrbId, crit = false, source = 0) {
    if (e.hp <= 0 || this.phase !== 'battle') return
    const color = orbs[kind].color
    const actual = damage(
      e,
      amount * (1 + e.status.get('wet') + e.status.get('vulnerability')),
      kind,
      this.stats,
      crit,
    )
    this.stats.byInstance[source] = (this.stats.byInstance[source] ?? 0) + actual
    this.fx.text(e.x, e.y - e.radius, (crit ? '✦ ' : '') + actual, crit ? '#ffde73' : color, crit)
    if (e.hp > 0) return
    if (kind === 'soul') {
      const old = this.souls.get(source)
      this.souls.set(source, {
        count: Math.min(5, 1 + (old && old.until > this.time ? old.count : 0)),
        until: this.time + 8,
      })
    }
    const c = enemies[e.kind]
    this.fx.burst(e.x, e.y, c.color, e.elite ? 40 : 18)
    this.fx.sound('kill')
    if (e.kind === 'king') {
      this.director.complete = 10
      this.phase = 'collapse'
      this.arrows.clear()
      this.fx.shake(9)
      this.fx.sound('boss')
      this.fx.burst(e.x, e.y, '#ffd56e', 85)
    } else {
      this.player.gold += (e.elite ? 25 : 1) * this.player.goldGain
      this.pickups.drop(e.x, e.y, c.xp * (e.elite ? 4 : 1))
    }
  }
  private impact(p: Shot, e: Enemy) {
    if (this.phase !== 'battle') return
    const { amount, crit } = impactPower(
      p.damage * (p.kind === 'metal' ? 1 + Math.min(0.48, 0.08 * p.rebounds) : 1),
      Math.min(0.98, p.crit + e.status.get('mark')),
      p.critical,
      this.rng.combat(),
    )
    this.streak = 1.8
    this.stats.combo = Math.max(this.stats.combo, ++this.combo)
    this.stats.hits++
    this.deal(e, amount, p.kind, crit, p.source)
    this.fx.sound(crit ? 'crit' : 'hit')
    if (crit || p.effect === 'crush') {
      this.fx.shake(crit ? 2 : 1.1)
      if (this.time >= this.hitPauseReady) {
        this.freeze = crit ? 0.012 : 0.006
        this.hitPauseReady = this.time + 0.28
      }
    }
    this.fx.burst(p.x, p.y, orbs[p.kind].color, crit ? 14 : 7)
    trait(this, p, e, amount)
  }
  private hooks: PhysicsHooks = {
    impact: (p, e) => this.impact(p, e as Enemy),
    wall: (p) => this.fx.burst(p.x, p.y, orbs[p.kind].color, 3),
    returned: (p) => {
      if (p.child) return
      const h = this.player
      if (Math.abs(p.x - h.x) > 38) return
      h.charge = Math.min(3, h.charge + 1)
      this.stats.catches++
      this.fx.burst(p.x, FIELD.floor - 14, '#5affea', 7)
      this.fx.sound('catch')
    },
  }
  private shoot = (e: Enemy, angle: number, speed: number, amount: number) => {
    const a = this.arrows.take()
    if (!a) return
    Object.assign(a, {
      x: e.x,
      y: e.y,
      vx: Math.sin(angle) * speed,
      vy: Math.cos(angle) * speed,
      damage: amount,
      dark: e.kind === 'king',
    })
    this.fx.sound(a.dark ? 'boss' : 'warn')
  }
  private bossActions: ThroneActions = {
    fan: this.shoot,
    add: (x, y) => {
      this.spawn('imp', x, y)
      this.fx.burst(x, y, '#b67bff', 15)
    },
    strike: (x) => {
      this.fx.bolt(x, 50, x, 755, '#ff497d')
      this.fx.burst(x, FIELD.playerY, '#ff497d', 36)
      this.fx.shake(3)
      this.fx.sound('boss')
      if (Math.abs(x - this.player.x) < 58) this.wound(16)
    },
    cue: (transition) => {
      this.fx.sound('boss')
      if (transition) {
        this.fx.banner('Crown Unbound', 'PHASE II')
        this.fx.shake(4)
      }
    },
  }
  private enemyActions: EnemyActions = {
    wound: this.wound,
    arrow: this.shoot,
    warn: () => this.fx.sound('warn'),
    tick: (e, amount, k, id) => {
      this.deal(e, amount, k, false, id)
      this.fx.burst(e.x, e.y, orbs[k].color, 3)
    },
    boss: (e, dt) => this.throne.update(e, dt, this.player.x, this.bossActions),
  }
  choose(id: number, res?: Resolution) {
    if (this.phase !== 'reward') return false
    const level = this.level.level
    if (!this.level.choose(id, res)) return false
    this.fx.sound(
      this.level.perfect
        ? 'perfect'
        : this.level.flash === 'upgrade'
          ? 'upgrade'
          : this.level.flash === 'slot'
            ? 'unlock'
            : 'acquire',
    )
    if (!this.level.active) {
      this.phase = 'battle'
      this.fx.text(
        this.player.x,
        630,
        this.level.perfect ? 'PERFECT' : this.level.last,
        '#ffde84',
        true,
      )
      this.fx.burst(this.player.x, 668, this.level.perfect ? '#ffe066' : '#9bffec', 19)
    } else if (level !== this.level.level) this.levelSound()
    return true
  }
  levelSound() {
    const t = this.level.growth!.rarity
    this.fx.sound(
      t === 5 ? 'mythic' : t === 4 ? 'legendary' : this.level.milestone ? 'unlock' : 'level',
    )
  }
  private advanceArrows() {
    const a = this.arrows
    for (let i = a.active.length - 1; i >= 0; i--) {
      const p = a.active[i]
      if (sweepCircle(p, p.vx, p.vy, 7, this.player) <= STEP) {
        this.wound(p.damage)
        a.release(i)
        continue
      }
      p.x += p.vx * STEP
      p.y += p.vy * STEP
      if (p.x < FIELD.left || p.x > FIELD.right || p.y >= FIELD.floor || p.y <= FIELD.top) a.release(i)
    }
  }
  step(input: Control) {
    if (this.phase === 'collapse') {
      this.collapseTime += STEP
      const k = this.king!
      if (Math.floor(this.collapseTime * 120) % 10 === 0)
        this.fx.burst(k.x + Math.sin(this.collapseTime * 17) * 43, k.y, '#f596ff', 24)
      if (this.collapseTime >= 1.8) {
        this.phase = 'victory'
        this.fx.sound('victory')
      }
      return
    }
    if (this.phase !== 'battle') return
    this.time += STEP
    if (this.freeze > 0) {
      this.freeze -= STEP
      return
    }
    this.streak -= STEP
    if (this.streak <= 0) this.combo = 0
    const w = this.director,
      p = this.player
    const event = w.update(STEP, this.enemies.length, this.spawn, this.rng.spawn)
    if (event === 'start') {
      this.fx.banner(w.data.name, 'WAVE ' + String(w.wave).padStart(2, '0') + '  /  10')
      this.fx.sound(w.wave === 10 ? 'boss' : 'wave')
    }
    if (event === 'clear') {
      const heal = Math.min(p.maxHP - p.hp, w.wave === 9 ? 45 : 10)
      p.hp += heal
      this.arrows.clear()
      this.fx.banner('Wave cleared', heal ? 'RESTORED ' + Math.ceil(heal) + ' HP' : 'THE COURT HOLDS')
    }
    if (p.update(STEP, input)) {
      if (w.intermission) {
        p.cooldown = 0
        p.cast = 0
      } else this.cast()
    }
    for (const e of this.enemies) {
      march(e, STEP, p.x, this.enemyActions)
      if (this.phase !== 'battle') return
    }
    this.advanceArrows()
    if (this.phase !== 'battle') return
    this.children = 0
    this.shots.step(STEP, this.enemies, this.hooks)
    if (this.phase !== 'battle') return
    for (let i = this.enemies.length - 1; i >= 0; i--)
      if (this.enemies[i].hp <= 0) this.enemies.splice(i, 1)
    const xp = this.pickups.step(STEP, p)
    if (xp) {
      this.level.grant(xp * p.xpGain)
      this.fx.burst(p.x, p.y, '#59ffe2', 9)
      this.fx.sound('xp')
    }
    if (this.level.active) {
      this.phase = 'reward'
      this.levelSound()
    }
  }
}
