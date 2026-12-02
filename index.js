/**
 * dsh-tarkov-boot — DSH boot splash modelled on Escape from Tarkov's PvP/PvE
 * mode-switch loading screen.
 *
 * Frame: near-black, one glowing subject dead centre inside a cyan halo that
 * breathes with the subject's brightness, and a mono version stamp in the
 * lower-left corner.
 *
 * Two subjects are available:
 *   mark: 'wordmark'  the worn ESCAPE FROM TARKOV lettering with the soldier
 *                     and the skyline inside the letters (default; artwork is
 *                     served from the bundle, not inlined)
 *   mark: 'glyph'     the compact Battlestate glyph from the switch screen,
 *                     vectorised and snapped to its two axes
 *
 * Injection: `webserver/index-inject` rows (html style, html markup, script).
 * The style travels inside an html row because the desktop boot applies
 * `style` rows through `element.textContent`, where a literal <style> tag
 * would poison the whole sheet. Inline structural styles keep the overlay
 * covering the viewport even if the sheet is dropped.
 */

import { readFileSync } from 'node:fs'
import { appendFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PLUGIN_NAME = 'dsh-tarkov-boot'
const ROOT_ID = 'dsh-tarkov-boot'
const PING_PATH = '/dsh-tarkov-boot-ping'
const MARK_ROUTE = '/dsh-tarkov-boot/mark.png'
const WARRIOR_ROUTE = '/dsh-tarkov-boot/cultist-warrior.webp'
const PRIEST_ROUTE = '/dsh-tarkov-boot/cultist-priest.webp'
const KNIFE_ROUTE = '/dsh-tarkov-boot/cultist-knife.webp'
const ASSETS = [
  [MARK_ROUTE, 'wordmark.png'],
  [WARRIOR_ROUTE, 'cultist-warrior.webp'],
  [PRIEST_ROUTE, 'cultist-priest.webp'],
  [KNIFE_ROUTE, 'cultist-knife.webp'],
]
const GRAD_ID = 'dsh-tb-fill'
const SHEEN_ID = 'dsh-tb-sheen'
const HERE = dirname(fileURLToPath(import.meta.url))

/** Battlestate glyph, traced from the reference frame and snapped to its axes. */
const GLYPH_VIEWBOX = '0 0 99.21 100.00'
const GLYPH_PATHS = [
  'M33.94 1.69L47.55 1.69L47.74 3.21L24.14 58.80L49.62 58.84L44.26 72.10L43.39 73.91L1.42 73.91L24.33 22.39L27.08 17.34L27.09 16.47Z',
  'M97.72 26.29L65.50 98.29L50.42 98.63L64.12 66.84L64.21 66.82L73.75 44.08L74.24 44.32L74.40 41.36L49.31 41.37L52.85 32.85L56.13 26.29Z',
]

/* Two jagged bolts behind the mark. Strikes are opacity-only, so they stay on
   the compositor and never touch the blur layers. */
const BOLT_A = 'M96.0 -12.0L84.8 29.8L71.1 79.4L66.8 126.3L67.1 161.6L65.0 196.5L51.9 232.2L62.3 276.4L53.5 313.4L67.8 362.4L64.5 410.3L50.0 467.7L43.2 522.3'
const BOLT_A_BRANCH = 'M65.0 196.5L45.1 228.1L66.0 264.6L89.9 300.4'
const BOLT_A_BRANCH2 = 'M67.8 362.4L46.5 400.7L23.5 437.2L0.7 477.5'
const BOLT_B = 'M62.0 -10.0L66.9 20.6L66.4 58.8L74.0 90.3L74.3 131.2L67.5 167.3L64.1 195.3L52.9 232.7L45.9 273.4L34.0 305.1'
const BOLT_B_BRANCH = 'M74.3 131.2L104.1 172.9L122.7 204.9L142.5 248.0'

const CULTIST_PATHS = [
  'M56.0 300.0L60.3 260.8L65.7 210.4L70.0 171.2L77.6 146.0L90.6 129.2' +
  'L87.3 104.0L89.5 78.8L97.0 56.4L106.8 35.4L115.4 48.0L123.0 70.4' +
  'L128.4 95.6L129.4 129.2L142.4 144.6L151.0 168.4L154.3 196.4L147.8 213.2' +
  'L157.5 230.0L161.8 266.4L165.1 300.0L151.4 297.3L137.8 293.9L124.2 295.9' +
  'L110.5 293.2L96.9 293.0L83.3 299.3L69.6 299.9Z',
  'M204.0 300.0L207.7 267.2L212.3 225.1L216.0 192.4L222.4 171.3L233.4 157.3' +
  'L230.7 136.2L232.5 115.1L239.0 96.4L247.2 78.9L254.6 89.4L261.0 108.1' +
  'L265.6 129.2L266.6 157.3L277.6 170.1L285.0 190.0L287.7 213.4L282.2 227.5' +
  'L290.5 241.5L294.2 271.9L296.9 300.0L285.3 292.2L273.7 297.6L262.1 297.8' +
  'L250.5 290.7L238.8 295.6L227.2 292.2L215.6 295.5Z',
  'M314.0 300.0L317.0 273.4L320.8 239.2L323.9 212.6L329.2 195.5L338.3 184.1' +
  'L336.0 167.0L337.6 149.9L342.9 134.7L349.7 120.5L355.8 129.0L361.1 144.2' +
  'L364.9 161.3L365.7 184.1L374.8 194.6L380.9 210.7L383.2 229.7L378.6 241.1' +
  'L385.4 252.5L388.5 277.2L390.8 300.0L381.2 295.1L371.6 298.9L362.0 295.2' +
  'L352.4 293.4L342.8 296.0L333.2 294.4L323.6 294.9Z',
]

const DEFAULTS = Object.freeze({
  /** 'wordmark' (detailed lettering) or 'glyph' (the switch-screen mark). */
  mark: 'glyph',
  /** Sampled from the reference frame (#4A98A7); used by the glyph and the glow. */
  glyphColor: '#4a98a7',
  /** Lower-left stamp. Empty string means the built-in `Beta version | DSH`. */
  metaLabel: '',
  showMeta: true,
  /** Grace period after the app shell mounts, so the fade reveals a painted UI. */
  holdAfterReadyMs: 450,
  /** Minimum time on screen, counted from the first painted frame. */
  minShowMs: 7000,
  /** Absolute ceiling; the CSS kill switch enforces it without any script. */
  hardCapMs: 11000,
  /** A click, key press or wheel scroll dismisses the splash immediately. */
  skipOnInteract: true,
  /** Thunderstorm: two bolts + sky flashes behind the mark. */
  lightning: true,
  /** Cultist silhouettes surface in the flash light on every strike. */
  cultists: true,
  /** Append host-side and page-side diagnostics to `<DSH_HOME|~>/dsh-tarkov-boot.log`. */
  debugLog: false,
})

/** Subject size: the wordmark needs width, the glyph needs height. */
const MARK_SIZE = 'clamp(124px, 21vmin, 320px)'
const WORDMARK_WIDTH = 'min(64vw, 760px)'
const HALO_SIZE = `calc(${MARK_SIZE} * 2.6)`
const HALO_WORDMARK = 'min(88vw, 1040px)'

function normalizeConfig(raw) {
  const c = raw && typeof raw === 'object' ? raw : {}
  const num = (v, d, lo, hi) => {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return d
    const n = Number(v)
    if (!Number.isFinite(n)) return d
    return Math.max(lo, Math.min(hi, n))
  }
  const bool = (v, d) => (typeof v === 'boolean' ? v : d)
  const hex = (v, d) => {
    const s = typeof v === 'string' ? v.trim() : ''
    return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(s) ? s.toLowerCase() : d
  }
  const text = (v, d) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : d)

  return Object.freeze({
    mark: c.mark === 'wordmark' || c.mark === 'glyph' ? c.mark : DEFAULTS.mark,
    glyphColor: hex(c.glyphColor, DEFAULTS.glyphColor),
    metaLabel: text(c.metaLabel, DEFAULTS.metaLabel),
    showMeta: bool(c.showMeta, DEFAULTS.showMeta),
    holdAfterReadyMs: num(c.holdAfterReadyMs, DEFAULTS.holdAfterReadyMs, 0, 5000),
    minShowMs: num(c.minShowMs, DEFAULTS.minShowMs, 0, 20000),
    hardCapMs: num(c.hardCapMs, DEFAULTS.hardCapMs, 1500, 30000),
    skipOnInteract: bool(c.skipOnInteract, DEFAULTS.skipOnInteract),
    lightning: bool(c.lightning, DEFAULTS.lightning),
    cultists: bool(c.cultists, DEFAULTS.cultists),
    debugLog: bool(c.debugLog, DEFAULTS.debugLog),
  })
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]))
}

function rgb(hex) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

function toRgba(hex, alpha) {
  const [r, g, b] = rgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Mix toward white (ratio > 0) or black (ratio < 0); |ratio| in [0, 1]. */
function shade(hex, ratio) {
  const [r, g, b] = rgb(hex)
  const target = ratio >= 0 ? 255 : 0
  const k = Math.abs(ratio)
  const m = (v) => Math.round(v + (target - v) * k)
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`
}

function buildCss(cfg) {
  const halo = cfg.mark === 'wordmark' ? HALO_WORDMARK : HALO_SIZE
  return `
#${ROOT_ID}{
  position:fixed;inset:0;z-index:2147483000;
  display:grid;place-items:center;
  background:radial-gradient(140% 110% at 50% 40%,#0b1114 0%,#06090b 46%,#030506 100%);
  overflow:hidden;cursor:default;
  -webkit-user-select:none;user-select:none;
  font-family:ui-monospace,"Cascadia Mono","JetBrains Mono",Consolas,monospace;
  animation:dsh-tarkov-boot-timeout 1ms linear ${cfg.hardCapMs + 4000}ms forwards;
}
#${ROOT_ID}.is-out{opacity:0;pointer-events:none}
#${ROOT_ID} .dsh-tb-inner{
  position:absolute;inset:0;display:grid;place-items:center;
  opacity:0;animation:dsh-tarkov-boot-in .5s ease-out .08s both;
}
#${ROOT_ID} .dsh-tb-scene{
  position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(122% 104% at 50% 44%,transparent 36%,rgba(0,0,0,.52) 100%);
}
#${ROOT_ID} .dsh-tb-halo,
#${ROOT_ID} .dsh-tb-bloom{
  position:absolute;inset:0;margin:auto;pointer-events:none;
  aspect-ratio:1/1;border-radius:50%;
  transform:translateZ(0);
  will-change:opacity;
}
#${ROOT_ID} .dsh-tb-halo{
  width:${halo};
  background:radial-gradient(closest-side,
    ${toRgba(cfg.glyphColor, 0.5)} 0%,
    ${toRgba(cfg.glyphColor, 0.17)} 44%,
    transparent 74%);
  filter:blur(26px);
  opacity:.24;
  animation:dsh-tarkov-boot-halo 3.4s ease-in-out infinite;
}
#${ROOT_ID} .dsh-tb-bloom{
  width:${cfg.mark === 'wordmark' ? 'min(58vw, 690px)' : `calc(${MARK_SIZE} * 1.55)`};
  background:radial-gradient(closest-side,
    ${toRgba(cfg.glyphColor, 0.38)} 0%,
    ${toRgba(cfg.glyphColor, 0.1)} 52%,
    transparent 78%);
  filter:blur(12px);
  opacity:.2;
  animation:dsh-tarkov-boot-bloom 3.4s ease-in-out infinite;
}
#${ROOT_ID} .dsh-tb-subject{
  position:relative;z-index:1;display:grid;place-items:center;
  contain:layout paint;
  filter:drop-shadow(0 0 6px ${toRgba(cfg.glyphColor, 0.22)});
  animation:dsh-tarkov-boot-breathe 3.4s ease-in-out infinite;
  will-change:transform,opacity;
}
#${ROOT_ID} .dsh-tb-mark{width:${MARK_SIZE};height:auto;display:block;color:${cfg.glyphColor}}
#${ROOT_ID} .dsh-tb-wordmark{width:${WORDMARK_WIDTH};height:auto;display:block}
#${ROOT_ID} .dsh-tb-meta{
  position:absolute;left:22px;bottom:17px;
  font-size:11px;line-height:1.5;letter-spacing:.045em;white-space:nowrap;
  color:rgba(154,168,174,.5);
  opacity:0;animation:dsh-tarkov-boot-meta-in .9s ease-out .6s forwards;
}
#${ROOT_ID} .dsh-tb-bolt{
  position:absolute;pointer-events:none;opacity:0;fill:none;
  stroke-linejoin:round;stroke-linecap:round;will-change:opacity;
  -webkit-mask-image:linear-gradient(#000 58%,transparent 96%);
  mask-image:linear-gradient(#000 58%,transparent 96%);
}
#${ROOT_ID} .dsh-tb-bolt--a{left:9%;top:-4%;height:74%;animation:dsh-tarkov-boot-strike-a 2.6s linear infinite}
#${ROOT_ID} .dsh-tb-bolt--b{right:11%;top:2%;height:46%;animation:dsh-tarkov-boot-strike-b 3.9s linear .8s infinite}
#${ROOT_ID} .dsh-tb-bolt-glow{stroke:${toRgba(cfg.glyphColor, 0.15)};stroke-width:32}
#${ROOT_ID} .dsh-tb-bolt-halo{stroke:${toRgba(cfg.glyphColor, 0.62)};stroke-width:10}
#${ROOT_ID} .dsh-tb-bolt-core{stroke:#f6fdff;stroke-width:3.8;stroke-opacity:.97}
#${ROOT_ID} .dsh-tb-ground{
  position:absolute;bottom:0;height:44%;width:62%;pointer-events:none;
  opacity:0;will-change:opacity;
  background:linear-gradient(to top,
    ${toRgba(cfg.glyphColor, 0.26)} 0%,
    ${toRgba(cfg.glyphColor, 0.09)} 46%,
    transparent 82%);
  animation:dsh-tarkov-boot-cultists 2.6s linear infinite;
}
#${ROOT_ID} .dsh-tb-ground--left{
  left:0;
  -webkit-mask-image:linear-gradient(to right,#000 52%,transparent 100%);
  mask-image:linear-gradient(to right,#000 52%,transparent 100%);
}
#${ROOT_ID} .dsh-tb-ground--right{
  right:0;
  -webkit-mask-image:linear-gradient(to left,#000 52%,transparent 100%);
  mask-image:linear-gradient(to left,#000 52%,transparent 100%);
  animation-name:dsh-tarkov-boot-cultists-b;
  animation-duration:3.9s;
  animation-delay:.8s;
}
#${ROOT_ID} .dsh-tb-cultist{
  position:absolute;bottom:-2%;height:auto;pointer-events:none;
  opacity:0;will-change:opacity;
  animation:dsh-tarkov-boot-cultists 2.6s linear infinite;
}
#${ROOT_ID} .dsh-tb-cultist--warrior{left:3%;height:72%}
#${ROOT_ID} .dsh-tb-cultist--priest{left:19%;height:58%;opacity:0}
#${ROOT_ID} .dsh-tb-cultist--right{
  right:1.5%;height:70%;
  animation-name:dsh-tarkov-boot-cultists-b;
  animation-duration:3.9s;
  animation-delay:.8s;
}
#${ROOT_ID} .dsh-tb-flash{
  position:absolute;inset:0;pointer-events:none;opacity:0;will-change:opacity;
  animation:dsh-tarkov-boot-flash-a 2.6s linear infinite;
}
#${ROOT_ID} .dsh-tb-flash--left{
  background:radial-gradient(62% 52% at 22% 20%,
    rgba(220,248,255,.58) 0%, rgba(126,190,208,.2) 45%, transparent 74%);
}
#${ROOT_ID} .dsh-tb-flash--right{
  background:radial-gradient(58% 50% at 80% 22%,
    rgba(220,248,255,.5) 0%, rgba(126,190,208,.16) 45%, transparent 74%);
  animation-name:dsh-tarkov-boot-flash-b;
  animation-duration:3.9s;
  animation-delay:.8s;
}
@keyframes dsh-tarkov-boot-in{from{opacity:0}to{opacity:1}}
/* strikes: two quick double-flashes per cycle, then a long dark gap */
@keyframes dsh-tarkov-boot-strike-a{
  0%,52%{opacity:0}
  53.2%{opacity:1}
  55%{opacity:.35}
  57%{opacity:.95}
  60%{opacity:.55}
  63%{opacity:.28}
  66%{opacity:.12}
  69%{opacity:0}
  84%{opacity:0}
  85.2%{opacity:.8}
  87%{opacity:.3}
  88.6%{opacity:.6}
  91.5%{opacity:.25}
  95%{opacity:.08}
  98%{opacity:0}
  100%{opacity:0}
}
@keyframes dsh-tarkov-boot-flash-a{
  0%,52%{opacity:0}
  53.2%{opacity:1}
  55%{opacity:.5}
  57%{opacity:.92}
  61%{opacity:.6}
  66%{opacity:.3}
  71%{opacity:.1}
  76%{opacity:0}
  84%{opacity:0}
  85.2%{opacity:.75}
  88%{opacity:.4}
  92%{opacity:.14}
  96%{opacity:0}
  100%{opacity:0}
}
/* they surface with the flash and linger a beat after it dies */
@keyframes dsh-tarkov-boot-cultists{
  0%,52%{opacity:0}
  53.2%{opacity:.95}
  55%{opacity:.55}
  57%{opacity:.95}
  60%{opacity:.8}
  65%{opacity:.55}
  70%{opacity:.3}
  76%{opacity:.12}
  80%{opacity:0}
  84%{opacity:0}
  85.2%{opacity:.6}
  88%{opacity:.45}
  92%{opacity:.2}
  96%{opacity:0}
  100%{opacity:0}
}
/* right-hand storm: its own rhythm, so the right side lights up alone */
@keyframes dsh-tarkov-boot-flash-b{
  0%,68%{opacity:0}
  69.4%{opacity:1}
  71.6%{opacity:.5}
  73.4%{opacity:.9}
  77%{opacity:.55}
  81%{opacity:.3}
  86%{opacity:.12}
  91%{opacity:0}
  100%{opacity:0}
}
@keyframes dsh-tarkov-boot-cultists-b{
  0%,68%{opacity:0}
  69.4%{opacity:.95}
  71.6%{opacity:.6}
  73.4%{opacity:.95}
  77%{opacity:.8}
  82%{opacity:.5}
  87%{opacity:.22}
  92%{opacity:0}
  100%{opacity:0}
}
@keyframes dsh-tarkov-boot-strike-b{
  0%,68%{opacity:0}
  69.4%{opacity:.78}
  71.6%{opacity:.3}
  73.4%{opacity:.58}
  77%{opacity:.22}
  81%{opacity:0}
  100%{opacity:0}
}
@keyframes dsh-tarkov-boot-out{from{opacity:1}to{opacity:0}}
/* brightness and bloom breathe together: the halo is driven by the same cycle */
@keyframes dsh-tarkov-boot-breathe{
  0%,100%{transform:scale(1);opacity:.88}
  50%{transform:scale(1.015);opacity:1}
}
@keyframes dsh-tarkov-boot-bloom{
  0%,100%{opacity:.18}
  50%{opacity:.62}
}
@keyframes dsh-tarkov-boot-halo{
  0%,100%{opacity:.22}
  50%{opacity:.92}
}
@keyframes dsh-tarkov-boot-meta-in{
  from{opacity:0;transform:translateY(3px)}
  to{opacity:.9;transform:none}
}
@keyframes dsh-tarkov-boot-timeout{
  to{opacity:0;visibility:hidden;pointer-events:none}
}
@media (prefers-reduced-motion:reduce){
  #${ROOT_ID} .dsh-tb-subject{animation:none;opacity:1}
  #${ROOT_ID} .dsh-tb-halo{animation:none;opacity:.7}
  #${ROOT_ID} .dsh-tb-bloom{animation:none;opacity:.45}
  #${ROOT_ID} .dsh-tb-meta{animation:none;opacity:.9}
  #${ROOT_ID} .dsh-tb-bolt,#${ROOT_ID} .dsh-tb-ground{
  position:absolute;bottom:0;height:44%;width:62%;pointer-events:none;
  opacity:0;will-change:opacity;
  background:linear-gradient(to top,
    ${toRgba(cfg.glyphColor, 0.26)} 0%,
    ${toRgba(cfg.glyphColor, 0.09)} 46%,
    transparent 82%);
  animation:dsh-tarkov-boot-cultists 2.6s linear infinite;
}
#${ROOT_ID} .dsh-tb-ground--left{
  left:0;
  -webkit-mask-image:linear-gradient(to right,#000 52%,transparent 100%);
  mask-image:linear-gradient(to right,#000 52%,transparent 100%);
}
#${ROOT_ID} .dsh-tb-ground--right{
  right:0;
  -webkit-mask-image:linear-gradient(to left,#000 52%,transparent 100%);
  mask-image:linear-gradient(to left,#000 52%,transparent 100%);
  animation-name:dsh-tarkov-boot-cultists-b;
  animation-duration:3.9s;
  animation-delay:.8s;
}
#${ROOT_ID} .dsh-tb-cultist{
  position:absolute;bottom:-2%;height:auto;pointer-events:none;
  opacity:0;will-change:opacity;
  animation:dsh-tarkov-boot-cultists 2.6s linear infinite;
}
#${ROOT_ID} .dsh-tb-cultist--warrior{left:3%;height:72%}
#${ROOT_ID} .dsh-tb-cultist--priest{left:19%;height:58%;opacity:0}
#${ROOT_ID} .dsh-tb-cultist--right{
  right:1.5%;height:70%;
  animation-name:dsh-tarkov-boot-cultists-b;
  animation-duration:3.9s;
  animation-delay:.8s;
}
#${ROOT_ID} .dsh-tb-flash{animation:none;opacity:0}
}
`
}

function buildGlyphSvg(cfg, extraStyle = '') {
  const stops = [
    ['0%', shade(cfg.glyphColor, 0.14)],
    ['52%', cfg.glyphColor],
    ['100%', shade(cfg.glyphColor, -0.14)],
  ].map(([off, col]) => `<stop offset="${off}" stop-color="${col}"/>`).join('')
  const paths = GLYPH_PATHS.map((d) => `<path d="${d}"/>`).join('')
  return `<svg class="dsh-tb-mark" viewBox="${GLYPH_VIEWBOX}" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true" style="width:${MARK_SIZE};height:auto;display:block;${extraStyle}">
      <defs>
      <linearGradient id="${GRAD_ID}" x1="0" y1="0" x2="0.18" y2="1">${stops}</linearGradient>
      <linearGradient id="${SHEEN_ID}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".13"/>
        <stop offset=".55" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
    </defs>
      <g fill="url(#${GRAD_ID})">${paths}</g>
      <g fill="url(#${SHEEN_ID})">${paths}</g>
    </svg>`
}

function buildSubject(cfg) {
  if (cfg.mark === 'glyph') {
    return buildGlyphSvg(cfg)
  }
  return `<img class="dsh-tb-wordmark" src="${MARK_ROUTE}" alt="" aria-hidden="true" style="width:${WORDMARK_WIDTH};height:auto;display:block">` +
    buildGlyphSvg(cfg, 'display:none')
}

function buildHtml(cfg) {
  const label = cfg.metaLabel || 'Beta version | DSH'
  const locked = cfg.metaLabel ? ' data-locked="1"' : ''
  const meta = cfg.showMeta
    ? `<div class="dsh-tb-meta"><span class="dsh-tb-ver" data-label="${escapeHtml(label)}"${locked}>${escapeHtml(label)}</span></div>`
    : ''
  const shell = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;' +
    'justify-content:center;overflow:hidden;background:radial-gradient(140% 110% at 50% 40%,' +
    '#0b1114 0%,#06090b 46%,#030506 100%)'
  const weather = cfg.lightning ? `
    <svg class="dsh-tb-bolt dsh-tb-bolt--a" viewBox="0 0 220 520" aria-hidden="true" focusable="false">
      <path class="dsh-tb-bolt-glow" d="${BOLT_A}"/>
      <path class="dsh-tb-bolt-halo" d="${BOLT_A}"/>
      <path class="dsh-tb-bolt-core" d="${BOLT_A}"/>
      <path class="dsh-tb-bolt-halo" d="${BOLT_A_BRANCH}" style="stroke-width:4.6;stroke-opacity:.38"/>
      <path class="dsh-tb-bolt-core" d="${BOLT_A_BRANCH}" style="stroke-width:1.9;stroke-opacity:.75"/>
      <path class="dsh-tb-bolt-halo" d="${BOLT_A_BRANCH2}" style="stroke-width:4;stroke-opacity:.33"/>
      <path class="dsh-tb-bolt-core" d="${BOLT_A_BRANCH2}" style="stroke-width:1.7;stroke-opacity:.7"/>
    </svg>
    <svg class="dsh-tb-bolt dsh-tb-bolt--b" viewBox="0 0 150 300" aria-hidden="true" focusable="false">
      <path class="dsh-tb-bolt-glow" d="${BOLT_B}"/>
      <path class="dsh-tb-bolt-halo" d="${BOLT_B}"/>
      <path class="dsh-tb-bolt-core" d="${BOLT_B}"/>
      <path class="dsh-tb-bolt-halo" d="${BOLT_B_BRANCH}" style="stroke-width:4;stroke-opacity:.33"/>
      <path class="dsh-tb-bolt-core" d="${BOLT_B_BRANCH}" style="stroke-width:1.7;stroke-opacity:.7"/>
    </svg>
    <div class="dsh-tb-flash dsh-tb-flash--left"></div>
    <div class="dsh-tb-flash dsh-tb-flash--right"></div>
    ${cfg.cultists ? `<div class="dsh-tb-ground dsh-tb-ground--left"></div>
    <div class="dsh-tb-ground dsh-tb-ground--right"></div>
    <img class="dsh-tb-cultist dsh-tb-cultist--priest" src="${PRIEST_ROUTE}" alt="" aria-hidden="true">
    <img class="dsh-tb-cultist dsh-tb-cultist--warrior" src="${WARRIOR_ROUTE}" alt="" aria-hidden="true">
    <img class="dsh-tb-cultist dsh-tb-cultist--right" src="${KNIFE_ROUTE}" alt="" aria-hidden="true">` : ''}` : ''
  return `<div id="${ROOT_ID}" aria-hidden="true" role="presentation" style="${shell}">
  <div class="dsh-tb-inner">
    <div class="dsh-tb-scene"></div>${weather}
    <div class="dsh-tb-halo"></div>
    <div class="dsh-tb-bloom"></div>
    <div class="dsh-tb-subject">${buildSubject(cfg)}</div>
    ${meta}
  </div>
</div>`
}

function buildScript(cfg) {
  const options = JSON.stringify({
    holdAfterReadyMs: cfg.holdAfterReadyMs,
    minShowMs: cfg.minShowMs,
    hardCapMs: cfg.hardCapMs,
    skipOnInteract: cfg.skipOnInteract,
    pingPath: PING_PATH,
    debugLog: cfg.debugLog,
  })
  return `(function(){
  'use strict';
  var OPT = ${options};
  var el = document.getElementById('${ROOT_ID}');
  if (!el) return;

  function now(){ return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function probe(tag, extra){
    if (!OPT.debugLog) return;
    try {
      var cs = el.isConnected ? window.getComputedStyle(el) : null;
      var r = el.getBoundingClientRect();
      var root = document.getElementById('root');
      var data = {
        tag: tag,
        vis: document.visibilityState,
        conn: !!el.isConnected,
        op: cs ? cs.opacity : 'gone',
        w: Math.round(r.width),
        h: Math.round(r.height),
        rootKids: root ? root.childElementCount : -1,
        boot: !!window.__DSH_BOOT_READY__,
        desktop: !!window.dshDesktopBoot,
        t: Math.round(now())
      };
      if (extra) for (var k in extra) data[k] = extra[k];
      var url = OPT.pingPath + '?d=' + encodeURIComponent(JSON.stringify(data));
      if (window.fetch) fetch(url, { cache: 'no-store', keepalive: true }).catch(function(){});
    } catch (e) { /* diagnostics only */ }
  }

  if (/[?&#](nosplash|no-splash)(=|&|$)/.test(location.search + '&' + location.hash)) {
    if (el.parentNode) el.parentNode.removeChild(el);
    return;
  }
  try {
    var ver = el.querySelector('.dsh-tb-ver');
    if (ver && !ver.getAttribute('data-locked')) {
      var boot = window.__DSH_BOOT__ || {};
      var v = boot.version || boot.appVersion || boot.dshVersion || '';
      if (v) ver.textContent = v + ' ' + (ver.getAttribute('data-label') || 'Beta version | DSH');
    }
  } catch (e) { /* keep the static label */ }

  try {
    var wm = el.querySelector('.dsh-tb-wordmark');
    var gm = el.querySelector('.dsh-tb-mark');
    var toGlyph = function(){
      if (!wm || !gm) return;
      wm.style.display = 'none';
      gm.style.display = 'block';
    };
    if (wm && gm) {
      wm.addEventListener('error', toGlyph);
      if (wm.complete && wm.naturalWidth === 0) toGlyph();
      window.setTimeout(function(){ if (wm.complete && wm.naturalWidth === 0) toGlyph(); }, 2500);
    }
  } catch (e) { /* artwork fallback only */ }

  probe('script');

  var startedAt = 0;   /* first painted frame of a visible document */
  var readyAt = 0;     /* #root gained its first child */
  var done = false;
  var timer = 0;

  function schedule(){
    if (done || !startedAt) return;
    var target = readyAt
      ? Math.max(startedAt + OPT.minShowMs, readyAt + OPT.holdAfterReadyMs)
      : startedAt + OPT.hardCapMs;
    window.clearTimeout(timer);
    timer = window.setTimeout(finish, Math.max(0, target - now()));
  }
  function finish(){
    if (done) return;
    done = true;
    probe('finish');
    el.classList.add('is-out');
    el.style.pointerEvents = 'none';
    el.style.animation = 'dsh-tarkov-boot-out .6s ease-in forwards';
    window.setTimeout(function(){
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 680);
  }

  window.setTimeout(finish, OPT.hardCapMs + 3500);

  if (OPT.skipOnInteract) {
    document.addEventListener('keydown', finish, { once: true, capture: true });
    window.addEventListener('wheel', finish, { once: true, passive: true });
    el.addEventListener('pointerdown', finish);
  }

  var raf = window.requestAnimationFrame || function(f){ return setTimeout(f, 16); };
  (function firstFrame(){
    raf(function(){
      if (document.visibilityState === 'hidden') { window.setTimeout(firstFrame, 120); return; }
      if (!startedAt) { startedAt = now(); probe('first-frame'); }
      schedule();
    });
  })();

  document.addEventListener('visibilitychange', function(){
    probe('visibility');
    if (!startedAt && document.visibilityState === 'visible') {
      raf(function(){ if (!startedAt) { startedAt = now(); probe('first-frame-on-visible'); schedule(); } });
    }
  });

  (function arm(){
    var root = document.getElementById('root');
    if (!root) { window.setTimeout(arm, 100); return; }
    function markReady(){
      if (readyAt) return;
      readyAt = now();
      probe('root-ready');
      schedule();
    }
    if (root.childElementCount > 0) { markReady(); return; }
    if (typeof MutationObserver !== 'function') { markReady(); return; }
    var mo = new MutationObserver(function(){
      if (root.childElementCount > 0) { mo.disconnect(); markReady(); }
    });
    mo.observe(root, { childList: true });
  })();
})();`
}

/**
 * Ask DSH's transport to vet a request before this plugin answers it.
 * `connection.requestRejection` applies the Host/Origin checks and browser
 * authentication; without it any web page open in the browser could fetch these
 * routes. The lookup is live, and a host without the service still gets files.
 */
function rejected(ctx, req) {
  try {
    const connection = typeof ctx?.get === 'function' ? ctx.get('connection') : undefined
    if (!connection || typeof connection.requestRejection !== 'function') return 0
    return connection.requestRejection({ headers: req.headers ?? {} }) ?? 0
  } catch {
    return 0
  }
}

function diag(cfg, line) {
  if (!cfg.debugLog) return
  try {
    const file = join(process.env.DSH_HOME || homedir(), 'dsh-tarkov-boot.log')
    appendFileSync(file, `${new Date().toISOString()} ${line}\n`)
  } catch { /* diagnostics must never break the boot */ }
}

export const inject = ['webServer']

export function apply(ctx, rawConfig = {}) {
  const cfg = normalizeConfig(rawConfig)
  const css = buildCss(cfg)
  const html = buildHtml(cfg)
  const script = buildScript(cfg)

  const disposers = []

  /* artwork is served from the bundle so the injected HTML stays small */
  for (const [route, file] of ASSETS) {
    try {
      if (typeof ctx?.webServer?.register !== 'function') break
      const data = readFileSync(join(HERE, 'assets', file))
      const type = file.endsWith('.webp') ? 'image/webp' : 'image/png'
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: route,
        handler: (req, res) => {
          const denial = rejected(ctx, req)
          if (denial) {
            diag(cfg, `artwork denied ${route} -> ${denial}`)
            res.writeHead(denial, { 'cache-control': 'no-store' })
            res.end()
            return
          }
          res.writeHead(200, {
            'content-type': type,
            'content-length': String(data.byteLength),
            'cache-control': 'public, max-age=3600',
          })
          res.end(req.method === 'HEAD' ? undefined : data)
        },
      }))
      diag(cfg, `artwork route ${route} registered (${data.byteLength} bytes)`)
    } catch (err) {
      diag(cfg, `artwork route ${route} failed: ${err?.message ?? err}`)
    }
  }

  /* page-side probe intake: proves what the document actually looked like */
  try {
    if (typeof ctx?.webServer?.register === 'function') {
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: PING_PATH,
        handler: (req, res) => {
          const denial = rejected(ctx, req)
          if (denial) {
            diag(cfg, `probe denied -> ${denial}`)
            res.writeHead(denial, { 'cache-control': 'no-store' })
            res.end()
            return
          }
          try {
            const q = new URL(req.url ?? '/', 'http://dsh.invalid').searchParams.get('d') ?? ''
            diag(cfg, `page ${decodeURIComponent(q)}`)
          } catch { /* malformed probe */ }
          res.writeHead(204)
          res.end()
        },
      }))
    }
  } catch (err) {
    diag(cfg, `ping route failed: ${err?.message ?? err}`)
  }

  let emits = 0
  const off = ctx.on('webserver/index-inject', (table, peer) => {
    if (!table || typeof table.push !== 'function') return
    table.push({ kind: 'html', placement: 'body', html: `<style id="${ROOT_ID}-style">${css}</style>` })
    table.push({ kind: 'html', placement: 'body', html })
    table.push({ kind: 'script', placement: 'body', text: script })
    emits += 1
    diag(cfg, `inject #${emits}: 3 rows (mark=${cfg.mark}, html ${html.length}B, script ${script.length}B) peer=${peer?.id ?? '?'}`)
  })

  diag(cfg, `apply: subscribed to webserver/index-inject (mark=${cfg.mark})`)

  return () => {
    try { off?.() } catch { /* plugin is going away */ }
    for (const d of disposers) { try { d?.() } catch { /* plugin is going away */ } }
  }
}

export { PLUGIN_NAME, ROOT_ID, GLYPH_PATHS, PING_PATH, MARK_ROUTE, normalizeConfig, buildCss, buildHtml, buildScript }
