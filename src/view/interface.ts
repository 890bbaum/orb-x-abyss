import { clock } from '../engine/config'
import { characters, type Hero } from '../combat/characters'
import { orbs, orbIds, spec, type OrbId } from '../combat/orbs'
import { describe } from '../progression/level'
import type { Save, Settings } from '../progression/save'
import type { Run } from '../engine/run'
import { icon, logo, jewel, urls } from './art'
export const byId = (id: string) => document.getElementById(id)!
const button = (id: string, title: string, cls = '', attrs = '') =>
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
      const label = locked ? 'Locked slot' : o ? orbs[o.kind].name + ' Orb' : 'Empty slot'
      return button(
        'slot-' + i,
        locked ? icon('lock') : o ? jewel(o.kind) : icon('plus'),
        'slot ' + (selected === i ? 'chosen' : ''),
        `${locked ? 'disabled' : ''} title="${label}" aria-label="Slot ${i + 1}, ${label}"`,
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
    `<div class="profile"><div class="portrait"><img src="${urls.keeper}" alt=""></div><small id="mode">Sentinel</small><h2>The Orbkeeper</h2></div>
 <div class="vitals"><div class="label"><span>Health</span><b id="hpValue"></b></div>${bar('hp')}<div class="label"><span id="level"></span><b id="xpValue"></b></div>${bar('xp')}</div>
 <div class="attributes">${stat('Base damage', '<span id="dmg"></span>') + stat('Attack rate', '<span id="rate"></span>') + stat('Critical chance', '<span id="crit"></span>')}</div>
 <div class="echo"><small>Echo volley</small><div id="charge"></div><p>Catch 3 returning orbs to split your next volley.</p></div>`
  byId('right').innerHTML =
    `<section class="waveblock"><small id="zone">Eclipse Court</small><h2 id="wave"></h2><div class="counter"><span>${icon('clock')} <b id="time"></b></span><span title="Living enemies">${icon('skull')} <b id="mobs"></b></span></div></section>
 <div class="rack"><div class="label"><span>Orb inventory</span><kbd>I</kbd></div><div class="slots" id="rack"></div><p id="equipped"></p></div>
 <div class="keys">${stat('Move', '<kbd>A</kbd> <kbd>D</kbd>') + stat('Aim', 'Mouse') + stat('Fire', 'Hold click')}</div>
 <div class="actions">${button('auto', 'Auto fire', 'toggle', 'id="autofire"') + button('pause', icon('pause') + ' Pause', 'toggle')}</div>`
}
const put = (id: string, value: string | number) => {
  const el = byId(id)
  if (el.textContent !== String(value)) el.textContent = String(value)
}
const fill = (id: string, f: number) => (byId(id).style.transform = 'scaleX(' + Math.min(1, f) + ')')
export function refreshBag(run: Run) {
  byId('rack').innerHTML = slots(run)
  put(
    'equipped',
    run.bag.slots
      .filter((o) => !!o)
      .map((o) => orbs[o!.kind].name)
      .join('  ·  '),
  )
  put('mode', run.practice ? 'Practice' : 'Sentinel')
}
export function updateHud(run: Run, auto: boolean) {
  const { player: p, director: w, level: l, king: k } = run
  put('hpValue', p.hp + ' / ' + p.maxHP)
  put('xpValue', l.xp + ' / ' + l.need + ' XP')
  put('level', 'Level ' + l.level)
  fill('hp', p.hp / p.maxHP)
  fill('xp', l.xp / l.need)
  put('dmg', p.damage)
  put('rate', p.rate.toFixed(2) + '/s')
  put('crit', Math.round(p.crit * 100) + '%')
  put('wave', 'Wave ' + String(w.wave).padStart(2, '0') + ' / 10')
  put('mobs', run.enemies.length)
  put('time', clock(run.time))
  put('autofire', '[F]  Auto fire  ' + (auto ? 'ON' : 'OFF'))
  put('touchAuto', auto ? 'Auto ✓' : 'Manual')
  put('touchBag', 'Orbs · ' + p.damage + ' DMG')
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
export function character(hero: Hero) {
  const c = characters[hero]
  panel(
    'Character Selection',
    'Choose your sentinel',
    `<div class="sheet"><div class="heroArt"><img src="${urls[hero]}" alt="${c.name}"></div><div><h2>${c.name}</h2><p>${c.bio}</p>
 ${stat('Health', c.hp) + stat('Base damage', c.damage) + stat('Movement speed', c.movement) + stat('Attack rate', c.rate + '/s') + stat('Critical chance / power', '5% / 150%') + stat('Orb slots', c.slots + ' / ' + c.maxSlots)}
 <div class="starter">${jewel(c.start)}Starting orb · ${orbs[c.start].name}</div></div></div>${big('start', 'Start Run')}`,
  )
}
export function orbPanel(selected: OrbId, run?: Run, index = 0) {
  const c = orbs[selected],
    s = run ? spec(selected, run.player) : null
  const list = run ? run.bag.available : orbIds
  const held = run?.bag.slots[index]?.kind === selected
  panel(
    run ? 'Orb Inventory' : 'Orb Compendium',
    run ? 'Time suspended  ·  Select a slot' : 'The five disciplines',
    `${run ? '<div class="slots large">' + slots(run, index) + '</div>' : ''}
 <div class="orblist">${list.map((k) => button('inspect-' + k, jewel(k) + orbs[k].name, k === selected ? 'chosen' : '')).join('')}</div>
 <div class="detail">${jewel(selected)}<div><h2 style="color:${c.color}">${c.name} Orb</h2><p>${c.description}</p></div></div>
 ${grid([
   ['Damage', s?.damage ?? Math.round(c.factor * 10)],
   ['Speed', Math.round(s?.speed ?? c.speed)],
   ['Bounces', s?.bounces ?? c.bounces],
   ['Radius', c.radius],
 ])}
 ${run ? `<div class="row">${button('back', 'Done', 'secondary')}${button('equip', held ? 'Equipped · ' + (index + 1) : 'Equip in slot ' + (index + 1), 'mainbutton', held ? 'disabled' : '')}</div><p>All equipped orbs fire together. Selecting an equipped orb swaps its position.</p>` : big('practice', 'Practice with all orbs') + '<p>Practice opens all five orbs in three slots. Practice runs are unranked.</p>'}`,
  )
}
export function rewards(run: Run) {
  panel(
    'Level ' + run.level.level,
    'Choose one blessing',
    `<div class="rewards">${run.level.choices
      .map((key, i) => {
        const r = describe(key, run.bag)
        return button(
          'reward-' + key,
          `<div>${key in orbs ? jewel(key as OrbId) : icon(key)}</div><h3>${r.title}</h3><p>${r.text}</p><small>Choose  ${i + 1}</small>`,
        )
      })
      .join('')}</div>`,
    'wide',
    false,
  )
}
export function pause() {
  panel(
    'Paused',
    'Eclipse Court',
    `<div class="stack">${big('back', 'Resume') + button('inventory', 'Orb Inventory') + button('help', 'How to Play') + button('settings', 'Settings') + button('restart', 'Restart Run') + button('leave', 'Main Menu')}</div>`,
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
 <p>Line up with 3 returning orbs at the cyan rail to trigger an echo volley. XP flies to you automatically. Equip new orbs at level-up.</p><p>On touchscreens, hold the arrows to move and drag across the field to aim.</p>${big('back', 'Got it')}`,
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
export function result(run: Run, local: boolean) {
  const s = run.stats
  panel(
    run.phase === 'victory' ? 'Victory' : 'Defeat',
    run.practice ? 'Practice  /  Unranked' : 'Eclipse Court',
    grid([
      ['Run time', clock(run.time)],
      ['Level', run.level.level],
      ['Waves cleared', run.director.complete + '/10'],
      ['Slain', s.kills],
      ['Damage dealt', s.damage.toLocaleString()],
      ['Received', s.received],
      ['Critical hits', s.crits],
      ['Orb hits', s.hits],
    ]) +
      `<div class="summary"><small>Orb damage</small><small>Best combo  ×${s.combo}</small></div>${orbIds.map((k) => `<div class="contribution">${jewel(k)}<span>${orbs[k].name}</span><div><i style="width:${(100 * s.byOrb[k]) / Math.max(1, s.damage)}%;background:${orbs[k].color}"></i></div><b>${s.byOrb[k].toLocaleString()}</b></div>`).join('')}${!local ? '<p>Local storage unavailable.</p>' : ''}<div class="row">${button('home', 'Main Menu', 'secondary') + big('again', 'Start Another Run')}</div>`,
    'wide',
    false,
  )
}
