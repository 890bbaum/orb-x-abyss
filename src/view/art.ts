import gambler from '../../assets/sprites/gambler.webp'
import berserker from '../../assets/sprites/berserker.webp'
import keeper from '../../assets/sprites/keeper.webp'
import imp from '../../assets/sprites/imp.webp'
import eye from '../../assets/sprites/eye.webp'
import ranger from '../../assets/sprites/ranger.webp'
import guardian from '../../assets/sprites/guardian.webp'
import king from '../../assets/sprites/king.webp'
import court from '../../assets/world/court.webp'
import { orbs, type OrbId } from '../combat/orbs'
export const urls = { keeper, gambler, berserker, imp, eye, ranger, guardian, king, court }
export type Sprite = keyof typeof urls
export const images = {} as Record<Sprite, HTMLImageElement>
export async function preload() {
  await Promise.all(
    (Object.keys(urls) as Sprite[]).map(async (id) => {
      const im = new Image()
      im.src = urls[id]
      await im.decode()
      images[id] = im
    }),
  )
}
const paths: Record<string, string> = {
  start: 'M4 20l5-5m-4-3 7 7M7 14 17 4l4-1-1 4-10 10M3 19l2 2',
  hero: 'M3 20l4-4-1-6Q8 4 12 2q4 2 6 8l-1 6 4 4-8 2h-2z M7 12q5-7 10 0M9 13l1.5 1m4.5-1-1.5 1M7 16l5 4 5-4',
  book: 'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15 M5 8l4 1m-4 3 4 1M15 9l4-1m-4 5 4-1',
  stats: 'M3 21h18M5 18v-6h3v6m3 0V7h3v11m3 0V3h3v15',
  settings:
    'M9 5l1-3h4l1 3 2 1 3-.3 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2l-2-2 2-3.5 3 .3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  lock: 'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v2',
  heart: 'M12 21 3 12C-1 5 8 0 12 7c4-7 13-2 9 5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 6v6l4 2',
  skull: 'M8 20v-3L4 15v-5a8 7 0 0 1 16 0v5l-4 2v3zM8 11l2 1m6-1-2 1m-2 5v3',
  pause: 'M8 5v14m8-14v14',
  back: 'M5 5l14 14m0-14L5 19',
  fire: 'M12 2q2 6-3 9l-2-4Q-1 18 12 22q14-4 0-20z',
  damage: 'M5 20 19 4m-3 0h4v4M3 14l7 7M4 4l16 16M8 4H4v4m10 13 7-7',
  rate: 'M13 2 4 14h7l-1 8 10-13h-7z',
  speed: 'M3 12h16M13 6l6 6-6 6M2 7h6M2 17h6',
  bounce: 'M3 17 11 5l6 11 4-7m-5 1 5-1 1 5',
  plus: 'M5 12h14M12 5v14',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9 9c0-4 6-4 6 0 0 3-3 2-3 5m0 2v1',
}
export const icon = (name: string) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.heart}"/></svg>`
export const logo = `<svg viewBox="0 0 600 205" role="img" aria-label="Orb x Abyss — Fate &amp; Fortune" class="wordmark">
<defs>
 <linearGradient id="gold" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff5c8"/><stop offset=".38" stop-color="#ffebb2"/><stop offset=".54" stop-color="#eabf77"/><stop offset=".78" stop-color="#c8914c"/><stop offset="1" stop-color="#ffe2a3"/></linearGradient>
 <radialGradient id="gem"><stop stop-color="#eaffff"/><stop offset=".4" stop-color="#63fff4"/><stop offset="1" stop-color="#14789a"/></radialGradient>
 <g id="wing" stroke="#dfb770" fill="none"><path d="M296 47H155l-13-4H61m225 9h-59l-14 5h-23m82-16-19-6h-36m-66 12h-38"/><path fill="#f3d288" d="M238 47l-15-3-8 3 8 3zM128 43l-7-2-7 2 7 2zM62 43l-5-2-5 2 5 2z"/><path d="M192 47l7 4 7-4-7-4z"/></g>
</defs>
<use href="#wing"/><use href="#wing" transform="translate(600 0) scale(-1 1)"/>
<g transform="translate(300 44)" stroke="#f8ce81" fill="#12152e"><circle r="28" fill="none" stroke-dasharray="31 4 1 4 1 4"/><circle r="21"/>
<path d="M0-41 5-15 17-17 13-6 43 2 13 7 18 18 5 15 0 37-5 15-18 18-13 7-43 2-13-6-17-17-5-15Z"/>
<path d="M0-22 11 0 0 22-11 0Z" fill="#163443"/>
<path d="M0-15 7 0 0 15-7 0Z" fill="url(#gem)" stroke="#87ffed"/>
</g>
<g fill="url(#gold)" font-family="Cinzel,serif" font-size="97" font-weight="800" letter-spacing="3" stroke-width=".75" stroke="#fff1bc">
<text x="8" y="146" textLength="213" lengthAdjust="spacingAndGlyphs">ORB</text>
<text x="278" y="146" textLength="313" lengthAdjust="spacingAndGlyphs">ABYSS</text>
</g>
<path d="M224 88 250 109 276 88 256 115 276 142 250 121 224 142 244 115Z" fill="url(#gem)" stroke="#affff2"/>
<path d="M249 98l3 15 14 2-14 2-3 15-2-15-14-2 14-2Z" fill="#fffddd"/>
<path d="M17 183H138l9-4 8 4-8 4-9-4m445 0H462l-9-4-8 4 8 4 9-4" stroke="#e1bb73" fill="none"/>
<text x="303" y="190" font-family="Cinzel,serif" font-size="18" font-weight="600" letter-spacing="5" text-anchor="middle" fill="#ffe2ac">FATE &amp; FORTUNE</text>
</svg>`
const sigils: Record<OrbId, string> = {
  poison: 'M10 6h12v3h-2v5l5 8-3 3H10l-3-3 5-8V9h-2zm4 4v6h4v-6Z',
  blood: 'M16 5Q12 11 9 16Q6 26 16 26Q25 26 23 16Z',
  void: 'M25 14Q20 4 11 9Q1 17 12 24Q22 28 24 18Q19 24 13 19Q9 12 18 12Z',
  water: 'M6 17Q10 10 16 15T26 14V19Q22 24 16 20T6 21Z',
  wind: 'M5 11H17Q21 5 24 10T19 15H5ZM7 18H20L16 22H7Z',
  bomb: 'M16 11a7 7 0 1 1-1 0L18 6H24V9H20V12Z',
  crystal: 'M16 4 23 12 16 28 9 12ZM16 9 13 13 16 19Z',
  shadow: 'M21 7Q5 6 8 19Q13 30 25 19Q8 23 21 7Z',
  light: 'M14 5H18V13H25V17H18V26H14V17H7V13H14Z',
  nature: 'M24 7Q3 7 10 21L19 12 12 24Q24 24 24 7Z',
  metal: 'M8 9H24V13H19V20H23V24H9V20H13V13H8Z',
  soul: 'M7 23V15Q16 0 25 15V24L20 21 16 25 12 21ZM11 14V18H14V14ZM18 14V18H21V14Z',
  frost: 'M5 12H27L22 22 17 14 12 26 9 17Z',
  plasma: 'M8 7H12L18 15 24 7 20 17 24 25H20L14 17 8 24 12 14Z',
  echo: 'M7 9 14 16 7 23H12L19 16 12 9ZM16 9 23 16 16 23H20L27 16 20 9Z',
  arcane: 'M16 5 18 13 26 16 18 19 16 27 13 19 6 16 13 13Z',
  fire: 'M16 5 20 13 22 11 23 19 18 25 12 24 9 19 11 12 13 16Z',
  ice: 'M14 6H18V13L24 9 26 12 20 16 26 20 24 23 18 19V26H14V19L8 23 6 20 12 16 6 12 8 9 14 13Z',
  lightning: 'M18 5 8 18H15L12 27 24 13H17L21 5Z',
  stone: 'M16 6 24 11 25 20 17 26 8 22 7 12ZM16 10 11 14 17 17 21 13Z',
}
export function jewel(kind: OrbId) {
  const c = orbs[kind]
  return `<svg class="jewel" viewBox="0 0 32 32" style="color:${c.color}" aria-hidden="true"><path fill="${c.dark}" stroke="${c.color}" stroke-width="1.4" d="M10 2H22V4H26V7H29V11H31V21H29V25H26V28H22V30H10V28H6V25H3V21H1V11H3V7H6V4H10Z"/><circle cx="15" cy="14" r="11" fill="${c.color}" opacity=".53"/><path fill="#fffcec" fill-rule="evenodd" d="${sigils[kind]}"/><path d="M7 9h3v2H7zm3-3h4v2h-4z" fill="#fff"/></svg>`
}
