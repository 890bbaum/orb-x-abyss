import { clock } from '../engine/config'
import { characters, type Hero } from '../combat/characters'
import { orbs, orbIds, spec, type OrbId } from '../combat/orbs'
import { tiers, colors } from '../progression/balance'
import { heroes } from '../combat/characters'
import { qualityName, affixes, makeOrb, type OrbInstance } from '../combat/orbs'
import { statKeys, rules, format } from '../progression/growth'
import type { Save, Settings } from '../progression/save'
import type { Run } from '../engine/run'
import { icon, logo, jewel, urls } from './art'
export const byId = (id: string) => document.getElementById(id)!
export const button = (id: string, title: string, cls = '', attrs = '') =>
  `<button class="${cls}" data-action="${id}" ${attrs}>${title}</button>`
const control = (id: string, glyph: string, label: string) =>
  button(id, icon(glyph), 'control', `title="${label}" aria-label="${label}"`)
const bar = (id: string) => `<div class="bar ${id}"><div id="${id}"></div></div>`
const stat = (key: string, value: string | number) =>
  `<div class="stat"><span>${key}</span><b>${value}</b></div>`
const big = (a: string, t: string) => button(a, t, 'mainbutton')
const grid = (pairs: (string | number)[][]) =>
  `<div class="metrics">${pairs.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`
function slots(run: Run, selected = -1) {
  return run.bag.slots
    .map((o, i) => {
      const locked = i >= run.bag.unlocked
      const label = locked
        ? 'Locked slot'
        : o
          ? orbs[o.kind].name + ' · ' + tiers[o.rarity] + ' · Q' + o.quality + ' · Lv ' + o.level
          : 'Empty slot'
      return button(
        'slot-' + i,
        locked
          ? icon('lock')
          : o
            ? jewel(o.kind) + `<em>${o.level === 5 ? 'MAX' : o.level}</em>`
            : icon('plus'),
        'slot ' + (selected === i ? 'chosen' : ''),
        `${locked ? 'disabled' : ''} style="--tier:${o ? colors[o.rarity] : ''}" title="${label}" aria-label="Slot ${i + 1}, ${label}"`,
      )
    })
    .join('')
}
export function home() {
  byId('logo').innerHTML = logo
  byId('links').innerHTML = [
    ['start', 'Start Run'],
    ['hero', 'Character Selection'],
    ['book', 'Orb Compendium'],
    ['stats', 'Statistics'],
    ['settings', 'Settings'],
  ]
    .map(([id, title]) =>
      button(id, icon(id) + `<span>${title}</span><i></i>`, id === 'start' ? 'start' : 'entry'),
    )
    .join('')
  byId('stars').innerHTML = Array.from(
    { length: 58 },
    (_, i) =>
      `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:-${Math.random() * 9}s;animation-duration:${5 + Math.random() * 6}s;color:${i % 4 ? '#90fafc' : '#ffc86b'}"></i>`,
  ).join('')
}
export function utilities(muted: boolean) {
  byId('utilities').innerHTML =
    control('help', 'help', 'How to play') +
    control('mute', muted ? 'mute' : 'sound', muted ? 'Enable audio' : 'Mute audio') +
    (document.fullscreenEnabled ? control('full', 'full', 'Toggle fullscreen') : '')
}
export function hud() {
  byId('left').innerHTML =
    `<div class="profile"><div class="portrait"><img src="${urls.keeper}" alt=""></div><small id="mode">Sentinel</small><h2 id="heroName"></h2></div>
 <div class="vitals"><div class="label"><span>Health</span><b id="hpValue"></b></div>${bar('hp')}<div class="label"><span id="level"></span><b id="xpValue"></b></div>${bar('xp')}</div>
 <div class="attributes">${stat('Base damage', '<span id="dmg"></span>') + stat('Attack rate', '<span id="rate"></span>') + stat('Critical chance', '<span id="crit"></span>')}</div>
 <div class="echo">${button('details', 'Attributes · Gold', 'toggle', 'id="gold"')}<small>Echo volley</small><div id="charge"></div><p>Catch 3 returning orbs to split your next volley.</p></div>`
  byId('right').innerHTML =
    `<section class="waveblock"><small id="zone">Eclipse Court</small><h2 id="wave"></h2><div class="counter"><span>${icon('clock')} <b id="time"></b></span><span title="Living enemies">${icon('skull')} <b id="mobs"></b></span></div></section>
 <div class="rack"><div class="label"><span>Orb inventory</span><kbd>I</kbd></div><div class="slots" id="rack"></div><p id="equipped"></p></div>
 <div class="keys">${button('pattern', 'Spread', 'toggle', 'id=pattern')}${stat('Move', '<kbd>A</kbd> <kbd>D</kbd>') + stat('Aim', 'Mouse') + stat('Fire', 'Hold click')}</div>
 <div class="actions">${button('auto', 'Auto fire', 'toggle', 'id="autofire"') + button('pause', icon('pause') + ' Pause', 'toggle')}</div>`
}
const put = (id: string, value: string | number) => {
  const el = byId(id)
  if (el.textContent !== String(value)) el.textContent = String(value)
}
const fill = (id: string, f: number) => (byId(id).style.transform = 'scaleX(' + Math.min(1, f) + ')')
export function refreshBag(run: Run) {
  byId('rack').innerHTML = slots(run)
  put('equipped', run.bag.equipped.length + ' / ' + run.bag.unlocked + ' equipped')
  put('heroName', characters[run.player.hero].name)
  document.querySelector<HTMLImageElement>('.portrait img')!.src = urls[run.player.hero]
  put('mode', run.practice ? 'Practice' : 'Sentinel')
}
export function updateHud(run: Run, auto: boolean) {
  const { player: p, director: w, level: l, king: k } = run
  put('hpValue', Math.ceil(p.hp) + ' / ' + p.maxHP)
  put('xpValue', Math.floor(l.xp) + ' / ' + l.need + ' XP')
  put('level', 'Level ' + l.level)
  fill('hp', p.hp / p.maxHP)
  fill('xp', l.xp / l.need)
  put('dmg', +p.damage.toFixed(2))
  put('gold', 'Attributes · ' + Math.floor(p.gold) + ' gold')
  put('pattern', 'Pattern · ' + (p.pattern === 'spread' ? 'Spread' : 'Focus'))
  put('rate', p.rate.toFixed(2) + '/s')
  put('crit', Math.round(p.crit * 100) + '%')
  put('wave', 'Wave ' + String(w.wave).padStart(2, '0') + ' / 10')
  put('mobs', run.enemies.length)
  put('time', clock(run.time))
  put('autofire', '[F]  Auto fire  ' + (auto ? 'ON' : 'OFF'))
  put('touchAuto', auto ? 'Auto ✓' : 'Manual')
  put('touchBag', 'Orbs · ' + Math.round(p.damage) + ' DMG')
  byId('autofire').classList.toggle('on', auto)
  put('charge', [0, 1, 2].map((n) => (n < p.charge ? '◆' : '◇')).join(' '))
  put('combo', run.combo >= 4 ? '×' + run.combo + ' COMBO' : '')
  const boss = byId('boss')
  boss.hidden = !k || k.hp <= 0
  if (k) {
    if (!boss.firstChild) boss.innerHTML = '<small id="bossPhase"></small>' + bar('king')
    fill('king', k.hp / k.maxHP)
    put('bossPhase', 'The Abyss King  ·  ' + (k.phase === 1 ? 'I' : 'II') + '  ·  ' + k.hp + ' HP')
  }
}
export function closePanel() {
  byId('modal').hidden = true
  byId('panel').replaceChildren()
}
export function panel(heading: string, eyebrow: string, body: string, cls = '', dismiss = true) {
  byId('modal').hidden = false
  const box = byId('panel')
  box.className = cls
  box.innerHTML = `${dismiss ? control('back', 'back', 'Close') : ''}<header><small>${eyebrow}</small><h1 id="modalHeading">${heading}</h1></header>${body}`
  box.scrollTop = 0
}
export function pause() {
  panel(
    'Paused',
    'Eclipse Court',
    `<div class="stack">${big('back', 'Resume') + button('inventory', 'Orb Inventory') + button('details', 'Attributes & pattern') + button('help', 'How to Play') + button('settings', 'Settings') + button('restart', 'Restart Run') + button('leave', 'Main Menu')}</div>`,
    'narrow',
  )
}
export function confirm(action: string) {
  panel(
    action === 'restart' ? 'Restart run?' : 'Leave the court?',
    'Run in progress',
    `<p>You will lose this run and its upgrades. Only completed runs count toward your records.</p><div class="row">${button('back', 'Cancel', 'secondary') + big(action === 'restart' ? 'again' : 'home', 'Confirm')}</div>`,
    'narrow',
  )
}
export function help() {
  panel(
    'How to Play',
    'Defend the Eclipse Court',
    `<p>Destroy each formation before it reaches the lower wall. Dodge arrows and red markings. Defeat the Abyss King in wave 10.</p>
 ${stat('Move', 'A / D or ← / →') + stat('Aim', 'Mouse or Q / E') + stat('Aim straight', 'W') + stat('Fire', 'Hold click or Space') + stat('Automatic fire', 'F') + stat('Orb inventory', 'I') + stat('Pause', 'Esc or P')}
 <p>Line up with 3 returning orbs at the cyan rail to trigger an echo volley. XP flies to you automatically. Reveal three of five cards, then keep one. Use gold for extra rerolls. Open Attributes to change your volley pattern.</p><p>On touchscreens, hold the arrows to move and drag across the field to aim.</p>${big('back', 'Got it')}`,
  )
}
export function settings(s: Settings) {
  const slider = (key: keyof Settings, name: string) =>
    `<label>${name}<input type="range" min="0" max="100" data-setting="${key}" value="${s[key]}"><b>${s[key]}%</b></label>`
  const check = (key: keyof Settings, name: string) =>
    `<label>${name}<input type="checkbox" data-setting="${key}" ${s[key] ? 'checked' : ''}></label>`
  panel(
    'Settings',
    'Audio & gameplay',
    slider('music', 'Music') +
      slider('sfx', 'Sound effects') +
      check('muted', 'Mute all') +
      slider('shake', 'Screen shake') +
      slider('particles', 'Particles') +
      check('numbers', 'Damage numbers') +
      check('automatic', 'Automatic fire') +
      check('reduced', 'Reduced motion') +
      check('fast', 'Skip reward animations') +
      check('diagnostics', 'Performance display') +
      big('back', 'Done'),
  )
}
export function statistics(save: Save) {
  const d = save.data
  panel(
    'Statistics',
    'Local records',
    grid([
      ['Runs', d.runs],
      ['Best damage', d.bestDamage],
      ['Top quality', d.bestQuality],
      ['Cards known', d.cards.length],
      ['Rarities', d.rarities.length + '/6'],
      ['Victories', d.wins],
      ['Best wave cleared', d.bestWave],
      ['Best level', d.bestLevel],
      ['Enemies slain', d.kills],
      ['Damage dealt', d.damage.toLocaleString()],
      ['Highest combo', '×' + d.bestCombo],
      ['Fastest win', d.fastest ? clock(d.fastest) : '—'],
    ]) +
      `<p>${save.local ? 'Finished runs on this device. Practice runs are excluded.' : 'Storage unavailable. Records last only until you close this page.'}</p>` +
      big('back', 'Return'),
    'wide',
  )
}

export function character(hero: Hero, seed = '') {
  const c = characters[hero]
  panel(
    'Choose your hero',
    'Eclipse Court  /  I',
    `<div class="heroes">${heroes
      .map((h) =>
        button(
          'select-' + h,
          `<img src="${urls[h]}" alt=""><h3>${characters[h].name}</h3><small>${characters[h].trait}</small>`,
          h === hero ? 'chosen' : '',
        ),
      )
      .join('')}</div>
  <div class="starter">${jewel(c.start)} <b>${orbs[c.start].name} Orb</b><span>${c.bio}</span></div>
  ${grid([
    ['Health', c.hp],
    ['Damage', c.damage],
    ['Volleys / s', c.rate],
    ['Luck', c.luck],
  ])}
  <label>Run seed <input id="seed" inputmode="numeric" maxlength="10" value="${seed}" placeholder="Random"></label>
  <p>${c.movement} speed · ${c.crit * 100}% crit · 150% crit damage · 3 / 10 slots</p>${big('start', 'Start Run')}`,
    'wide',
  )
}
export const orbLine = (o: OrbInstance) =>
  `<span style="color:${colors[o.rarity]}">${tiers[o.rarity]}</span> · Q${o.quality} · ${o.level === 5 ? 'MAX' : 'Lv ' + o.level}`
export function orbRead(o: OrbInstance, r: Run, compare?: OrbInstance) {
  const s = spec(o, r.player),
    def = orbs[o.kind],
    ref = compare ? spec(compare, r.player) : undefined
  const show = (v: number, old?: number) =>
    Math.round(v) +
    (old === undefined
      ? ''
      : ` <i class="delta">${v >= old ? '+' : ''}${Math.round(v) - Math.round(old)}</i>`)
  return `<div class="detail">${jewel(o.kind)}<div><h2 style="color:${def.color}">${def.name} Orb</h2>${orbLine(o)} · ${qualityName(o.quality)}<p>${def.description}</p></div></div>
 ${grid([
   ['Damage', show(s.damage, ref?.damage)],
   ['Speed', show(s.speed, ref?.speed)],
   ['Bounces', show(s.bounces, ref?.bounces)],
   ['Crit', show(100 * s.crit, ref ? ref.crit * 100 : undefined) + '%'],
 ])}
 <div class="chips">${o.modifiers.map((k) => `<span title="${affixes[k]}">${k}</span>`).join('')}</div>
 <details><summary>Properties · ${(r.stats.byInstance[o.id] || 0).toLocaleString()} damage dealt</summary>
 ${stat('Element', def.element) + stat('Size / Lifetime', s.radius + ' / ' + s.life + ' s') + stat('Knockback', +s.knock.toFixed(2)) + stat('Effect power', s.potency.toFixed(2) + '×') + o.modifiers.map((k) => stat(k, affixes[k])).join('') + stat('Instance', o.id)}</details>`
}
export function details(run: Run) {
  const p = run.player
  panel(
    'Attributes',
    characters[p.hero].name + ' · ' + Math.floor(p.gold) + ' gold',
    `<div class="attribs">${statKeys.map((k) => stat(rules[k].title, format(k, p[k]))).join('')}</div>
 <p>Spread covers more enemies. Focus tightens your volley against single targets.</p>
 ${button('pattern', 'Pattern · ' + p.pattern, 'secondary')} ${big('back', 'Done')}<p>Seed ${run.seed}</p>`,
    'wide',
  )
}
export function inventory(
  r: Run,
  index: number,
  moving = false,
  compare = -1,
  remove = false,
  sample?: OrbId,
  confirm = false,
) {
  const b = r.bag,
    o = b.slots[index],
    other = b.slots[compare]
  const title = moving ? 'Select destination' : compare === -2 ? 'Compare with a slot' : 'Orb Inventory'
  const preview = sample ? makeOrb(sample, -9999) : other || o
  panel(
    title,
    `Slot ${index + 1}  /  ${b.unlocked} open`,
    `<div class="slots large">${slots(r, index)}</div>
 ${preview ? orbRead(preview, r, other || sample ? (o ?? undefined) : undefined) : '<p>Empty slot. Claim an orb card or move an equipped orb here.</p>'}
 ${other && o ? '<p>Difference from ' + orbs[o.kind].name + ' in slot ' + (index + 1) + '</p>' : ''}
 ${
   remove || confirm
     ? `<p>Destroy ${o ? orbs[o.kind].name : ''} in slot ${index + 1}? This cannot be undone.</p>${button('cancel', 'Cancel', 'secondary')} ${big(remove ? 'discard' : 'install', 'Confirm')}`
     : moving || compare < -1
       ? button('cancel', 'Cancel', 'secondary')
       : `<div class="toolrow">${o ? button('move', 'Move / swap') + button('compare', 'Compare') + button('remove', 'Discard', '', b.equipped.length < 2 ? 'disabled' : '') : ''}${button('back', 'Done')}</div>`
 }
 ${r.practice && !remove && !confirm ? `<small>Practice · Try an orb</small><div class="catalog">${orbIds.map((k) => button('sample-' + k, jewel(k), sample === k ? 'chosen' : '', 'title="' + orbs[k].name + '"')).join('')}</div>${sample ? big('equip', o ? 'Replace orb' : 'Equip orb') : ''}` : ''}`,
    'wide bag',
  )
}
export function book(s: Save, id?: OrbId) {
  const d = s.data.collection,
    known = orbIds.filter((k) => d[k].count)
  const k = id || known[0],
    entry = k && d[k],
    def = k && orbs[k]
  panel(
    'Orb Compendium',
    known.length + ' / ' + orbIds.length + ' discovered',
    `<div class="catalog library">${orbIds.map((o) => button('inspect-' + o, (d[o].count ? jewel(o) : '<span class="unknown">?</span>') + (d[o].count ? orbs[o].name : 'Unknown'), o === k ? 'chosen' : '', d[o].count ? '' : 'disabled')).join('')}</div>
 ${
   entry?.count
     ? `<div class="detail">${jewel(k)}<div><h2 style="color:${def.color}">${def.name} Orb</h2><p>${def.description}</p>${entry.rarities.map((t) => `<span style="color:${colors[t]}">${tiers[t]}</span>`).join(' · ')}</div></div>
 ${grid([
   ['Collected', entry.count],
   ['Best quality', entry.quality],
   ['Highest level', entry.level],
   ['Damage', entry.damage.toLocaleString()],
 ])}
 <p>${entry.modifiers.join(' · ') || 'No modifiers found yet'}</p>`
     : '<p>Collect orbs in a normal run to uncover their records.</p>'
 }
 ${big('practice', 'Practice with all orbs')}<p>Practice excludes records and discoveries.</p>`,
    'wide',
  )
}
export function result(run: Run, local: boolean) {
  const s = run.stats,
    ids = orbIds
      .filter((k) => s.byOrb[k] || run.bag.acquired.some((o) => o.kind === k))
      .sort((a, b) => s.byOrb[b] - s.byOrb[a])
  panel(
    run.phase === 'victory' ? 'Victory' : 'Defeat',
    (run.practice ? 'Practice · ' : '') + characters[run.player.hero].name + '  /  Seed ' + run.seed,
    grid([
      ['Run time', clock(run.time)],
      ['Level', run.level.level],
      ['Waves cleared', run.director.complete + '/10'],
      ['Slain', s.kills],
      ['Damage dealt', s.damage.toLocaleString()],
      ['Received', Math.round(s.received)],
      ['Critical hits', s.crits],
      ['Orb hits', s.hits],
    ]) +
      `<div class="summary"><small>Orb damage</small><small>Best combo ×${s.combo}</small></div><div class="ledger">${ids.map((k) => `<div class="contribution">${jewel(k)}<span>${orbs[k].name}</span><div><i style="width:${(100 * s.byOrb[k]) / Math.max(1, s.damage)}%;background:${orbs[k].color}"></i></div><b>${s.byOrb[k].toLocaleString()}</b></div>`).join('')}</div>
 ${!local ? '<p>Local storage unavailable.</p>' : ''}<div class="row">${button('home', 'Main Menu', 'secondary') + big('again', 'Start Another Run')}</div>`,
    'wide',
    false,
  )
}
