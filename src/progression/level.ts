import type { Player } from '../combat/player'
import type { Inventory } from './inventory'
import { balance, xpCost, type Streams } from './balance'
import { grow, improve } from './growth'
import { generate, valid, type Card, type Resource } from './cards'
import type { OrbInstance } from '../combat/orbs'
export interface Resolution {
  mode: 'equip' | 'replace' | 'upgrade' | 'cash'
  index?: number
  confirm?: boolean
}
export class Level {
  xp = 0
  level = 1
  pending = 0
  dry = 0
  serial = 1
  growth?: ReturnType<typeof grow>
  milestone = false
  hand: Card[] = []
  revealed = new Set<number>()
  seen = new Set<number>()
  taken = new Set<number>()
  banned = new Set<string>()
  discovered = new Set<string>()
  charges = { ...balance.resources }
  revealLimit = balance.reveals
  pickLimit = 1
  rerolls = 0
  levelsByTier = Array(6).fill(0) as number[]
  last = ''
  flash = ''
  perfect = false
  constructor(
    public player: Player,
    public bag: Inventory,
    private r: Streams,
  ) {
    if (player.hero === 'gambler') this.charges.reveal++
  }
  get need() {
    return xpCost(this.level + this.pending)
  }
  get flips() {
    return Math.min(this.revealLimit - this.revealed.size, this.hand.length - this.revealed.size)
  }
  get picks() {
    return this.pickLimit - this.taken.size
  }
  get active() {
    return this.hand.length > 0
  }
  grant(xp: number) {
    if (!Number.isFinite(xp) || xp <= 0) return
    this.xp += xp
    while (this.xp >= this.need) {
      this.xp -= this.need
      this.pending++
    }
    if (!this.active && this.pending) this.next()
  }
  private next() {
    this.level++
    this.pending--
    this.growth = grow(this.player, this.r.growth, this.dry)
    this.dry = this.growth.dry
    this.levelsByTier[this.growth.rarity]++
    this.milestone = balance.slots.includes(this.level) && this.bag.open()
    this.pickLimit = 1
    this.revealLimit = balance.reveals
    this.rerolls = 0
    this.taken.clear()
    this.deal(balance.hand)
  }
  private card(first = false) {
    return generate(++this.serial, this.player, this.bag, this.r, this.banned, first)
  }
  private deal(n: number) {
    this.revealed.clear()
    this.seen.clear()
    this.hand = Array.from({ length: n }, (_, i) => this.card(i === 0 && this.bag.free >= 0))
    // Shuffle the guaranteed orb so its position stays hidden.
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(this.r.cards() * (i + 1))
      ;[this.hand[i], this.hand[j]] = [this.hand[j], this.hand[i]]
    }
  }
  find(id: number) {
    return this.hand.find((c) => c.id === id)
  }
  reveal(id: number) {
    const c = this.find(id)
    if (!c || this.revealed.has(id) || this.flips <= 0) return false
    this.revealed.add(id)
    this.discovered.add(c.key)
    return true
  }
  can(k: Resource) {
    if (
      !this.active ||
      (!this.charges[k] && !(k === 'reroll' && this.player.gold >= balance.rerollCost))
    )
      return false
    switch (k) {
      case 'reroll':
        return !this.taken.size && this.rerolls < balance.maxReplacements
      case 'reveal':
        return this.revealLimit < this.hand.length
      case 'extra':
        return this.hand.length < balance.hand + 1
      case 'double':
        return this.pickLimit === 1
      case 'vision':
        return this.flips > 0 && this.hand.some((c) => !this.revealed.has(c.id) && !this.seen.has(c.id))
      case 'banish':
        return this.revealed.size > this.taken.size && this.banned.size < 8
    }
  }
  use(k: Resource, id = 0) {
    if (!this.can(k)) return false
    const c = this.find(id)
    switch (k) {
      case 'reroll':
        this.rerolls++
        this.deal(this.hand.length)
        break
      case 'extra':
        this.hand.push(this.card())
        break
      case 'double':
        this.pickLimit++
        break
      case 'reveal':
        this.revealLimit++
        break
      case 'vision':
        if (!c || this.seen.has(id) || this.revealed.has(id)) return false
        this.seen.add(id)
        break
      case 'banish':
        if (!c || this.taken.has(id) || !this.revealed.has(id)) return false
        this.banned.add(c.key)
        this.hand[this.hand.indexOf(c)] = this.card()
        this.revealed.delete(id)
        break
    }
    if (k === 'reroll' && !this.charges.reroll) this.player.gold -= balance.rerollCost
    else this.charges[k]--
    return true
  }
  private receive(o: OrbInstance, res?: Resolution) {
    const b = this.bag
    if (!res) {
      if (b.free < 0 || b.matches(o).length) return false
      return b.insert(o, b.free)
    }
    if (res.mode === 'cash') {
      this.player.gold += 60 + 30 * o.rarity
      return true
    }
    const i = res.index ?? -1
    if (res.mode === 'upgrade') {
      const target = b.slots[i]
      if (!target || target.kind !== o.kind || target.level >= 5) return false
      return b.upgrade(target, 1)
    }
    if (res.mode === 'replace') return !!res.confirm && !!b.slots[i] && b.insert(o, i, true)
    return res.mode === 'equip' && b.insert(o, i)
  }
  choose(id: number, res?: Resolution) {
    const c = this.find(id),
      b = this.bag,
      p = this.player
    if (!c || this.picks < 1 || this.taken.has(id) || !this.revealed.has(id)) return false
    this.flash = ''
    this.perfect = false
    if (!valid(c, p, b)) {
      // A previous double pick may have filled the last slot or maxed a target.
      p.gold += 100
      this.last = 'Converted · +100 gold'
    } else {
      this.last = c.title
      if (c.orb) {
        if (!this.receive(c.orb, res)) return false
        this.flash = res?.mode === 'upgrade' ? 'upgrade' : res?.mode === 'cash' ? 'cash' : 'acquire'
        this.perfect = this.flash === 'acquire' && c.orb.quality === 100
        if (this.flash === 'cash')
          this.last = 'Salvaged · +' + (60 + 30 * c.orb.rarity + c.value) + ' gold'
        p.gold += c.value
      } else if (c.target !== undefined) {
        b.upgrade(b.equipped.find((o) => o.id === c.target)!, c.value)
        this.flash = 'upgrade'
      } else if (c.stat) improve(p, c.stat, c.value)
      else if (c.resource) this.charges[c.resource] += c.value
      else if (c.type === 'slot' || c.jackpot === 'golden') {
        b.open()
        p.gold += c.jackpot ? 350 : c.value
        this.flash = 'slot'
      } else if (c.jackpot === 'royal') {
        for (const o of b.equipped) b.upgrade(o, 1)
        this.flash = 'upgrade'
      } else if (c.jackpot === 'infinity') improve(p, 'bonusBounce', 3)
      else if (c.jackpot === 'destiny') this.charges.double += 2
      else if (c.key === 'utility-gold') p.gold += c.value
      else {
        p.hp = Math.min(p.maxHP, p.hp + c.value)
        if (c.type === 'special') {
          p.charge = 3
          this.charges.vision++
        }
      }
    }
    this.taken.add(id)
    if (!this.picks) {
      this.hand = []
      if (this.pending) this.next()
    }
    return true
  }
}
