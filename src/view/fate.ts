import {
  type Card,
  categories,
  tools,
  resources,
  explanations,
  type Resource,
  valid,
} from '../progression/cards'
import { tiers, colors, balance, probabilities } from '../progression/balance'
import { rules, format } from '../progression/growth'
import { orbs, spec } from '../combat/orbs'
import type { Run } from '../engine/run'
import { button, orbRead, orbLine, panel } from './interface'
import { icon, jewel } from './art'
const back = `<svg viewBox="0 0 120 174" class="engraving" fill="none" stroke="currentColor">
 <path d="M5 5H115V169H5Z M5 17 17 5 5 5ZM103 5 115 17V5ZM5 157 17 169H5ZM115 157 103 169H115Z"/>
 <path opacity=".5" d="M60 14 112 87 60 160 8 87ZM60 32 102 87 60 142 18 87Z"/>
 <circle cx="60" cy="87" r="37" stroke-dasharray="2 4"/><circle cx="60" cy="87" r="30"/>
 <path d="M60 26 65 73 83 64 74 82 109 87 74 92 83 110 65 101 60 148 55 101 37 110 46 92 11 87 46 82 37 64 55 73Z" fill="#141533"/>
 <path d="M60 59 72 87 60 115 48 87Z" fill="#17475d"/><path d="M60 72 66 87 60 102 54 87Z" fill="#87f8ec"/>
 <path d="M60 10l3 5-3 5-3-5zm0 144 3 5-3 5-3-5z" fill="#ffda91"/></svg>`
const signs = {
  orb: 'book',
  upgrade: 'plus',
  stat: 'stats',
  slot: 'plus',
  utility: 'heart',
  special: 'rate',
  jackpot: 'bounce',
}
function showCard(c: Card, r: Run, i: number, tool?: Resource, flip = 0) {
  const l = r.level,
    o = c.orb,
    revealed = l.revealed.has(c.id),
    claimed = l.taken.has(c.id),
    vision = l.seen.has(c.id)
  const frame = c.jackpot ? 5 : c.rarity
  const style = `style="--tone:${colors[frame]}"`
  if (claimed) return `<div class="tarot kept" ${style}>${icon('lock')}<small>Kept</small></div>`
  if (!revealed) {
    const action = (tool === 'vision' ? 'vision-' : 'flip-') + c.id
    const disabled = tool === 'banish' || l.flips === 0 || (tool === 'vision' && vision)
    return button(
      action,
      back +
        `<span class="roman">${vision ? categories[c.type] : ['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</span>`,
      'tarot reverse',
      `aria-label="${tool === 'vision' ? 'Inspect' : 'Reveal'} card ${i + 1}" ${disabled ? 'disabled' : ''}`,
    )
  }
  const useful = valid(c, r.player, r.bag),
    verb =
      tool === 'banish'
        ? 'Banish'
        : !useful
          ? '+100 gold'
          : o && (r.bag.free < 0 || r.bag.matches(o).length)
            ? 'Choose slot'
            : 'Keep'
  const info = o
    ? `<span class="orbline">${o.quality === 100 ? 'Perfect · ' : ''}${orbLine(o)}</span><strong>${spec(o, r.player).damage} DMG ${c.value ? '· +' + c.value + ' gold' : ''}</strong>`
    : ''
  const art = o
    ? jewel(o.kind)
    : c.target
      ? jewel(r.bag.equipped.find((t) => t.id === c.target)?.kind ?? 'arcane')
      : icon(signs[c.type])
  return `<article class="tarot face ${c.jackpot ? 'jackpot' : ''} ${c.id === flip ? 'flipping' : ''}" ${style}><small>${c.jackpot ? 'Jackpot' : tiers[frame] + ' · ' + categories[c.type]}</small>${art}<h3>${c.title}</h3>${info}
 <p>${useful ? c.description : 'Target changed. Trade this card for gold.'}</p>
 ${o?.modifiers.length ? `<span class="affix">${o.modifiers.join(' · ')}</span>` : ''}
 ${button((tool === 'banish' ? 'ban-' : 'take-') + c.id, verb, 'claim', tool === 'vision' ? 'disabled' : '')}</article>`
}
export function fate(r: Run, tool?: Resource, flip = 0, entry = false) {
  const l = r.level,
    g = l.growth!,
    color = colors[g.rarity]
  const statList = g.changes
    .map(
      ({ key, before, after }, i) =>
        `<span style="--n:${i}">${rules[key].title} <i>${format(key, before)}</i> → <b>${format(key, after)}</b></span>`,
    )
    .join('')
  const hint =
    tool === 'vision'
      ? 'Choose a hidden card to preview its category.'
      : tool === 'banish'
        ? 'Choose a revealed reward to exclude for this run.'
        : l.picks === 2
          ? 'Keep two revealed rewards.'
          : 'Keep a revealed reward at any time.'
  const header = `<span style="color:${color}">${tiers[g.rarity]} growth</span> · Level ${l.level}${l.pending ? ' · ' + l.pending + ' queued' : ''}${l.milestone ? ' · Slot ' + r.bag.unlocked + ' unlocked' : ''}`
  panel(
    'Choose your fate',
    header,
    `<div class="gains">${statList}</div>
 <div class="fortuneBar"><span>${l.flips} reveals · ${l.picks} pick${l.picks > 1 ? 's' : ''} left</span><span>${r.bag.equipped.length}/${r.bag.unlocked} orbs · ${Math.floor(r.player.gold)} gold</span></div>
 <div class="hand" style="--count:${l.hand.length}">${l.hand.map((c, i) => showCard(c, r, i, tool, flip)).join('')}</div>
 <p class="tip">${hint} ${tool ? button('canceltool', 'Cancel') : ''}</p>
 <div class="fortuneTools">${resources.map((k) => button('tool-' + k, tools[k] + ` <b>${k === 'reroll' && !l.charges[k] ? balance.rerollCost + 'g' : l.charges[k]}</b>`, tool === k ? 'chosen' : '', `title="${explanations[k]}" ${l.can(k) ? '' : 'disabled'}`)).join('')}</div>
 <div class="strip">${r.bag.equipped.map((o) => jewel(o.kind)).join('')} <span>${r.player.luck} Luck</span>${button('odds', 'Odds & rules')}</div>`,
    'fortune ' + (entry ? 'arrival ' : '') + (g.rarity >= 4 ? 'great' : ''),
    false,
  )
}

export function resolve(r: Run, c: Card, replace = -1) {
  const o = c.orb!,
    b = r.bag,
    target = b.slots[replace]
  const choices = b.slots
    .slice(0, b.unlocked)
    .map((a, i) =>
      a
        ? `<div class="swapline">${jewel(a.kind)}<div>${i + 1} · ${orbs[a.kind].name}<br>${orbLine(a)} · ${spec(a, r.player).damage} DMG</div>
 ${a.kind === o.kind && a.level < 5 ? button('merge-' + i, 'Level +1', 'claim') : ''}${button('replace-' + i, 'Replace', 'claim')}</div>`
        : '',
    )
    .join('')
  panel(
    target ? 'Confirm replacement' : 'Claim ' + orbs[o.kind].name,
    'New orb · ' + tiers[o.rarity],
    orbRead(o, r, target || undefined) +
      (target
        ? `<p>Destroy ${orbs[target.kind].name} in slot ${replace + 1}? Differences above compare the new orb to this one.</p>${button('reconsider', 'Cancel', 'secondary')} ${button('accept', 'Replace permanently', 'mainbutton')}`
        : `<div class="swaplist">${choices}</div><p>Level +1 consumes the new orb and preserves the equipped orb’s quality.</p><div class="toolrow">${button('canceltool', 'Back')}${b.free >= 0 ? button('addorb', 'Equip separately') : ''}${button('salvage', 'Decline · +' + (60 + 30 * o.rarity + c.value) + ' gold')}</div>`),
    'wide',
    false,
  )
}
export function odds(r: Run) {
  const growth = probabilities(r.player.luck, r.level.dry),
    normal = probabilities(r.player.luck)
  panel(
    'Odds & rules',
    'Fate and Fortune',
    `<p>Reveal three of five. Keep one early or compare your reveals. Each new hand is rolled in advance.</p>
 <div class="odds"><b>Tier</b><b>Next growth</b><b>Card / orb</b>${tiers.map((t, i) => `<span style="color:${colors[i]}">${t}</span><span>${(growth[i] * 100).toFixed(2)}%</span><span>${(normal[i] * 100).toFixed(2)}%</span>`).join('')}</div>
 <p>Jackpot per card · ${(100 * balance.jackpot).toFixed(2)}%. Orb quality rolls independently. A higher card tier adds gold to new orbs. A plus sign adds a flat amount. “×” multiplies the current value. “pp” adds percentage points.</p>
 ${resources.map((k) => `<p><b>${tools[k]}</b> · ${explanations[k]}</p>`).join('')}<p>After tokens, rerolls cost ${balance.rerollCost} gold. Up to ${balance.maxReplacements} rerolls per level.</p>${button('canceltool', 'Return to cards', 'mainbutton')}`,
    'wide',
    false,
  )
}
