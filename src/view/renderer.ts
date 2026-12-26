import { direction } from '../combat/patterns'
import { effects } from '../combat/status'
import { spec } from '../combat/orbs'
import { FIELD, clamp } from '../engine/config'
import type { Run } from '../engine/run'
import { firstContact, contact, reflect } from '../combat/collision'
import { enemies, type Enemy } from '../combat/enemies'
import { orbs, orbIds, type OrbId } from '../combat/orbs'
import { images, jewel, type Sprite } from './art'
import type { Effects } from './effects'
const TAU = Math.PI * 2
type Ctx = CanvasRenderingContext2D
function texture(size: number) {
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = size
  return cvs.getContext('2d')!
}
function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
function ring(c: Ctx, x: number, y: number, r: number, color: string, width = 1.5) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.stroke()
}
function ray(c: Ctx, x: number, y: number, tx: number, ty: number, col: string, width: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(tx, ty)
  c.strokeStyle = col
  c.lineWidth = width
  c.stroke()
}
export class Renderer {
  private ctx: Ctx
  private previewLocks = new Map<number, number>()
  private balls = {} as Record<OrbId, HTMLImageElement>
  private cache = new Map<string, HTMLCanvasElement>()
  private halos = new Map<string, HTMLCanvasElement>()
  constructor(
    private canvas: HTMLCanvasElement,
    private fx: Effects,
  ) {
    this.ctx = canvas.getContext('2d')!
  }
  async load() {
    await Promise.all(
      orbIds.map(async (id) => {
        const icon = new Image()
        const svg = jewel(id).replace(
          '<svg ',
          '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ',
        )
        icon.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await icon.decode()
        this.balls[id] = icon
      }),
    )
  }
  resize() {
    const width = clamp(
      Math.round((this.canvas.clientWidth * Math.min(devicePixelRatio, 2)) / 3) * 3,
      600,
      1200,
    )
    if (this.canvas.width !== width) {
      this.canvas.width = width
      this.canvas.height = (width * 4) / 3
    }
  }
  private halo(x: number, y: number, r: number, col: string, alpha = 0.5) {
    let img = this.halos.get(col)
    if (!img) {
      const t = texture(96),
        g = t.createRadialGradient(48, 48, 0, 48, 48, 48)
      g.addColorStop(0, col)
      g.addColorStop(0.4, col + '71')
      g.addColorStop(1, col + '00')
      t.fillStyle = g
      t.fillRect(0, 0, 96, 96)
      img = t.canvas
      this.halos.set(col, img)
    }
    const c = this.ctx
    c.globalAlpha = alpha
    c.drawImage(img, x - r, y - r, 2 * r, 2 * r)
    c.globalAlpha = 1
  }
  private sprite(id: Sprite, x: number, y: number, h: number, flash: number, alpha = 1, tilt = 0) {
    const c = this.ctx,
      im = images[id],
      w = (h * im.width) / im.height
    const key = id + ':' + Math.round(h)
    let img = this.cache.get(key)
    if (!img) {
      const t = texture(Math.ceil(Math.max(w, h) * 2))
      t.drawImage(im, 0, 0, w * 2, h * 2)
      img = t.canvas
      this.cache.set(key, img)
      const white = texture(img.width)
      white.drawImage(img, 0, 0)
      white.globalCompositeOperation = 'source-in'
      white.fillStyle = 'white'
      white.fillRect(0, 0, img.width, img.height)
      this.cache.set(key + 'w', white.canvas)
    }
    c.save()
    c.translate(x, y)
    c.rotate(tilt)
    c.globalAlpha = alpha
    c.drawImage(img, -w / 2, -h / 2, img.width / 2, img.height / 2)
    if (flash > 0) {
      c.globalAlpha = flash * alpha
      c.drawImage(this.cache.get(key + 'w')!, -w / 2, -h / 2, img.width / 2, img.height / 2)
    }
    c.restore()
  }
  private aim(run: Run) {
    const p = run.player,
      c = this.ctx
    const equipped = run.bag.slots.filter((o) => !!o),
      center = Math.floor(equipped.length / 2),
      offset = center - (equipped.length - 1) / 2
    const shot = spec(equipped[center]!, p),
      r = shot.radius
    const { x, angle } = direction(p, offset, r)
    let pierce = shot.pierce
    const ignored = this.previewLocks
    ignored.clear()
    const path = { x, y: FIELD.launch, vx: Math.sin(angle), vy: -Math.cos(angle) }
    const h = contact()
    let remaining = 720
    c.setLineDash([2, 10])
    c.lineCap = 'round'
    for (let i = 0; i < 3 && remaining > 0; i++) {
      const hit = firstContact(path, path.vx, path.vy, r, remaining, run.enemies, ignored, h)
      const t = hit ? h.t : remaining,
        tx = path.x + t * path.vx,
        ty = path.y + t * path.vy
      ray(c, path.x, path.y, tx, ty, i === 0 ? '#99faffab' : '#b8e4ff63', i === 0 ? 2.2 : 1.55)
      if (!hit || h.exit) break
      path.x = tx
      path.y = ty
      remaining -= t
      if (h.body && pierce > 0) {
        ignored.set(h.body.id, 1)
        pierce--
      } else {
        ignored.clear()
        reflect(path, h)
      }
      disc(c, tx, ty, 3, '#e1fff6')
    }
    c.setLineDash([])
    c.lineCap = 'butt'
  }
  private drawEnemy(e: Enemy, run: Run) {
    const c = this.ctx,
      info = enemies[e.kind],
      boss = e.kind === 'king'
    const h = info.height * e.size,
      x = e.x,
      y =
        e.y +
        Math.sin(e.age * 5 + e.id) * (e.kind === 'eye' ? 3 : 1.6) +
        Math.sin(e.age * 12) * e.flash * 17
    const opacity =
      clamp(e.age * (boss ? 1.15 : 6), 0.14, 1) * (1 - clamp(run.collapseTime * 1.35, 0, 1))
    c.fillStyle = '#030416ad'
    c.beginPath()
    c.ellipse(x, e.y + h * 0.47, h * 0.36, h * 0.105, 0, 0, TAU)
    c.fill()
    if (e.slow > 0) this.halo(x, y, h, '#4df5ff', 0.6)
    if (e.burn > 0) this.halo(x, y + h / 4, h * 0.67, '#ff710f', 0.82)
    if (e.elite || boss) {
      this.halo(x, y, h * 0.9, e.elite ? '#ffc03a' : '#ae39ff', 0.48)
      if (e.elite) ring(c, x, y, e.radius + 10, '#ffc14b9e')
      if (boss && e.age < 1.6) ring(c, x, y, 56 + e.age * 33, '#da9cff')
    }
    this.sprite(
      e.kind,
      x,
      y - (e.wind > 0 ? 4 : 0),
      h,
      e.flash * (boss ? 4 : 8),
      opacity,
      Math.sin(e.age * 6) * 0.023,
    )
    if (e.status.active.length) {
      let j = 0
      for (const status of e.status.active) {
        const col = effects[status.key].color
        if (status.key === 'freeze' || status.key === 'root') ring(c, x, y, e.radius + 3, col, 2)
        if (j < 7) disc(c, x - 12 + 5 * j++, y + h * 0.48, 2.4, col)
      }
    }
    if (e.wind > 0) this.halo(x, y - 4, 38, '#ff5448', 0.5 + 0.25 * Math.sin(e.age * 27))
    if (!boss && (e.hp < e.maxHP || e.elite)) {
      const w = e.radius * 1.8
      c.fillStyle = '#050716'
      c.fillRect(x - w / 2 - 1, y - h * 0.53 - 5, w + 2, 5)
      c.fillStyle = e.elite ? '#ffcd55' : e.slow > 0 ? '#67efff' : '#fc526c'
      c.fillRect(x - w / 2, y - h * 0.53 - 4, (w * e.hp) / e.maxHP, 3)
    }
  }
  private warnings(run: Run) {
    const c = this.ctx
    for (const e of run.enemies) {
      if (!e.wind || run.phase === 'collapse') continue
      const boss = e.kind === 'king',
        th = run.throne
      if (!boss || th.attack === 'fan') {
        c.setLineDash([10, 7])
        for (const angle of boss ? th.targets : [e.aim])
          ray(c, e.x, e.y, e.x + Math.sin(angle) * 930, e.y + Math.cos(angle) * 930, '#ff7258bb', 2)
        c.setLineDash([])
      } else
        for (const x of th.targets) {
          const rift = th.attack === 'rift',
            y = rift ? FIELD.playerY : 265,
            r = rift ? 58 : 25,
            col = rift ? '#ff4566' : '#be80ff'
          disc(c, x, y, r, col + '43')
          ring(c, x, y, r, col, 2)
          ring(c, x, y, r * (1 - e.wind / th.span), col, 3)
          if (rift) {
            c.fillStyle = '#ff446622'
            c.fillRect(x - r, 45, 2 * r, 703)
          }
        }
    }
  }
  draw(run: Run, dt: number) {
    const c = this.ctx,
      t = run.time,
      p = run.player,
      s = this.canvas.width / FIELD.w
    c.setTransform(s, 0, 0, s, 0, 0)
    c.clearRect(0, 0, 600, 800)
    c.save()
    const force = this.fx.force
    if (force > 0.05)
      c.translate((run.rng.visual() * 2 - 1) * force, (run.rng.visual() * 2 - 1) * force)
    for (const x of [18, 582]) {
      for (const y of [210, 547])
        this.halo(x, y, 56 + 5 * Math.sin(t * 9 + y), '#ff8324', 0.45 + 0.08 * Math.sin(t * 16 + x + y))
      for (const y of [121, 445, 662]) this.halo(x, y, 33, '#18e7cf', 0.26 + 0.09 * Math.sin(t * 4 + y))
    }
    c.beginPath()
    c.rect(36, 37, 528, 727)
    c.clip()
    this.aim(run)
    const dense = run.shots.active.length > 75
    if (!dense) for (const e of run.enemies) this.drawEnemy(e, run)
    if (run.phase === 'collapse' && run.king) {
      const k = run.king
      this.halo(
        k.x,
        k.y,
        140 + run.collapseTime * 130,
        '#ff9bfb',
        Math.max(0, 0.82 - run.collapseTime * 0.42),
      )
      ring(c, k.x, k.y, run.collapseTime * 365, '#fff5b1', 4)
    }
    for (const shard of run.pickups.active) {
      this.halo(shard.x, shard.y, 19, '#32ffc5', 0.7)
      c.save()
      c.translate(shard.x, shard.y)
      c.rotate(0.785)
      c.fillStyle = '#61ffdd'
      c.fillRect(-4, -4, 8, 8)
      c.fillStyle = '#fff'
      c.fillRect(-3, -3, 3, 3)
      c.restore()
    }
    for (const a of run.shots.active) {
      const orb = orbs[a.kind],
        r = a.radius
      c.fillStyle = orb.color
      for (let j = dense ? 6 : 0; j < 12; j += 2) {
        const i = (a.cursor + 2 * j) % 24
        c.globalAlpha = (0.07 + j * 0.044) * (dense ? 0.55 : 1)
        const size = r * (0.37 + j * 0.09)
        c.fillRect(a.trail[i] - size / 2, a.trail[i + 1] - size / 2, size, size)
      }
      c.globalAlpha = 1
      this.halo(a.x, a.y, r * 2.9, orb.color, dense ? 0.3 : 0.64)
      c.drawImage(this.balls[a.kind], a.x - r, a.y - r, r * 2, r * 2)
    }
    if (dense) for (const e of run.enemies) this.drawEnemy(e, run)
    this.warnings(run)
    for (const a of run.arrows.active) {
      const col = a.dark ? '#ff2869' : '#ff6633'
      this.halo(a.x, a.y, 28, col, 0.82)
      ray(c, a.x, a.y, a.x - a.vx * 0.085, a.y - a.vy * 0.085, col, 6)
      disc(c, a.x, a.y, 8, col)
      ring(c, a.x, a.y, 8, '#ffdd9b')
      disc(c, a.x, a.y, 3, '#fff7c3')
    }
    this.halo(p.x, p.y, 60, '#3bcfff', 0.24)
    const pos = p.y + Math.sin(t * 4) * 1.5 + Math.abs(Math.sin(p.stride)) * 2 + p.cast * 18
    this.sprite(
      p.hero,
      p.x,
      pos,
      61,
      p.invulnerable > 0.91 ? 0.78 : 0,
      p.invulnerable ? 0.78 + Math.cos(25 * t) * 0.2 : 1,
      p.moving * 0.048,
    )
    if (p.invulnerable) ring(c, p.x, pos, 36, '#ff7b99bb')
    if (p.cast) this.halo(p.x, FIELD.launch, 35, '#b9edff', p.cast * 4)
    ray(c, p.x - 38, 758, p.x + 38, 758, '#58eddf', 3)
    for (let i = 0; i < 3; i++) {
      disc(c, p.x + 12 * (i - 1), 748, 4, i < p.charge ? '#70fff4' : '#090c1d')
      ring(c, p.x + 12 * (i - 1), 748, 4, '#67c9de', 1)
    }
    this.fx.draw(c, dt)
    c.restore()
  }
}
