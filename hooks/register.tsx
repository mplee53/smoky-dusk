import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Context-window fill, 0 to 100, kept for the session so a reload keeps the swarm.
const fill = atom({ plugin: 'smoky-dusk', key: 'fill' } as const, 0)

// ---------- palette: Smokies at dusk, snow light, firefly gold ----------
const { theme, problems } = makeColors({
  label: 'Smoky Dusk',
  only: 'dark',
  roles: {
    accent: '#8fa3d9', // ridge-haze blue
    danger: '#d46a6a', // alpenglow rose
    success: '#7fb38a', // spruce
    warning: '#e3b55a', // firefly gold
    pro: '#b48ad6', // dusk violet
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#16152a',
        'surface-1': '#1c1b33',
        'surface-2': '#22213c',
        'surface-3': '#272644',
        'text-primary': '#ece8f4',
        'text-secondary': '#c6c0da',
        'text-muted': '#a19bbd',
      },
    },
  },
})

// ---------- scene ----------
const W = 1600
const H = 1000

function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f1 = (n: number) => n.toFixed(1)

// A rounded Appalachian ridgeline: soft summed sines, no jagged peaks.
function ridge(base: number, amp: number, seed: number): string {
  const r = rng(seed)
  const waves = [0, 1, 2].map(i => ({
    k: (0.0025 + r() * 0.004) * (i + 1),
    p: r() * 6.28,
    a: amp / (i + 1.3),
  }))
  let d = `M0 ${H}`
  for (let x = 0; x <= W; x += 20) {
    const y = base - waves.reduce((s, w) => s + w.a * (1 + Math.sin(x * w.k + w.p)) / 2, 0)
    d += ` L${x} ${f1(y)}`
  }
  return `${d} L${W} ${H} Z`
}

function treeline(base: number, seed: number): string {
  const r = rng(seed)
  let out = ''
  for (let x = -10; x < W + 10; x += 9 + r() * 10) {
    const h = 26 + r() * 48
    const w = h * 0.32
    const y = base + Math.sin(x * 0.004) * 10 + r() * 6
    out += `<path d="M${f1(x - w)} ${f1(y)} L${f1(x)} ${f1(y - h)} L${f1(x + w)} ${f1(y)}Z"/>`
    // frost on the tip
    out += `<path class="frost" d="M${f1(x - w * 0.35)} ${f1(y - h * 0.62)} L${f1(x)} ${f1(y - h)} L${f1(x + w * 0.35)} ${f1(y - h * 0.62)}Z"/>`
  }
  return out
}

// Elk facing left, feet on y=0.
function elk(bull: boolean): string {
  const antlers = bull
    ? `<g class="antler">
        <path d="M-82 -180 C-74 -218 -48 -248 -14 -272"/>
        <path d="M-77 -202 L-104 -214"/><path d="M-64 -224 L-90 -244"/>
        <path d="M-46 -244 L-62 -274"/><path d="M-28 -260 L-36 -292"/>
        <path d="M-72 -180 C-60 -214 -34 -240 2 -258" opacity=".75"/>
        <path d="M-62 -200 L-84 -216" opacity=".75"/><path d="M-48 -222 L-66 -246" opacity=".75"/>
        <path d="M-30 -240 L-40 -270" opacity=".75"/>
      </g>`
    : ''
  return `
    <ellipse cx="0" cy="4" rx="80" ry="7" fill="#0d0c1c" opacity=".35"/>
    <g class="legs">
      <path d="M-44 -70 L-48 -34 L-44 0"/><path d="M-28 -70 L-26 -32 L-30 0"/>
      <path d="M38 -72 L48 -36 L42 0"/><path d="M54 -72 L60 -32 L58 0"/>
    </g>
    <path class="hide" d="M-62 -104 C-74 -140 44 -146 66 -124 C84 -106 80 -72 60 -62 L-52 -62 C-72 -72 -72 -94 -62 -104Z"/>
    <path class="rump" d="M50 -128 C76 -114 80 -82 62 -66 C52 -84 50 -106 50 -128Z"/>
    <path class="mane" d="M-24 -126 L-62 -66 C-80 -96 -96 -140 -100 -166 L-74 -182 C-60 -160 -44 -140 -24 -126Z"/>
    <path class="hide" d="M-74 -184 L-100 -168 L-132 -152 L-140 -140 L-130 -132 L-96 -146 L-80 -156 Z"/>
    <path class="hide" d="M-82 -178 L-74 -198 L-66 -176Z"/>
    ${antlers}`
}

function snowLayer(seed: number, count: number, r: number, cls: string): string {
  const rand = rng(seed)
  let flakes = ''
  for (let i = 0; i < count; i++) {
    const x = rand() * W
    const y = rand() * H
    const s = r * (0.7 + rand() * 0.6)
    flakes += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}"/><circle cx="${f1(x)}" cy="${f1(y - H)}" r="${f1(s)}"/>`
  }
  return `<g class="sway ${cls}-sway"><g class="${cls}">${flakes}</g></g>`
}

function fireflies(pct: number): string {
  const n = 3 + Math.round(Math.min(100, Math.max(0, pct)) * 0.45) // 3 at empty, 48 at full
  const r = rng(7)
  let out = ''
  for (let i = 0; i < n; i++) {
    const x = 40 + r() * (W - 80)
    const y = 560 + r() * 360
    const drift = (14 + r() * 12).toFixed(1)
    const glow = (5 + r() * 4).toFixed(1)
    const delay = (r() * 12).toFixed(1)
    const size = 11 + r() * 8
    out += `<g class="ff" style="animation-duration:${drift}s;animation-delay:-${delay}s">
      <g class="ffg" style="animation-duration:${glow}s;animation-delay:-${delay}s">
        <circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(size)}" fill="url(#glow)"/>
        <circle cx="${f1(x)}" cy="${f1(y)}" r="2.2" fill="#fff4b8"/>
      </g></g>`
  }
  return out
}

function stars(): string {
  const r = rng(3)
  let out = ''
  for (let i = 0; i < 40; i++) {
    const tw = (6 + r() * 6).toFixed(1)
    out += `<circle class="star" cx="${f1(r() * W)}" cy="${f1(r() * 300)}" r="${f1(0.6 + r())}" style="animation-duration:${tw}s;animation-delay:-${tw}s"/>`
  }
  return out
}

// Static parts are built once; only the fireflies change with the context fill.
const STATIC_BACK = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#15142b"/><stop offset=".22" stop-color="#2c2a52"/>
      <stop offset=".38" stop-color="#5d4d76"/><stop offset=".48" stop-color="#a57685"/>
      <stop offset=".56" stop-color="#d9a283"/>
    </linearGradient>
    <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b3abc9"/><stop offset="1" stop-color="#5f5a82"/>
    </linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#f6e7cf" stop-opacity=".45"/><stop offset="1" stop-color="#f6e7cf" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffe58a" stop-opacity=".95"/><stop offset=".35" stop-color="#f2c14e" stop-opacity=".45"/><stop offset="1" stop-color="#f2c14e" stop-opacity="0"/></radialGradient>
    <radialGradient id="mist"><stop offset="0" stop-color="#e9e2f2" stop-opacity=".22"/><stop offset="1" stop-color="#e9e2f2" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <g fill="#f4eee4">${stars()}</g>
  <circle cx="1330" cy="170" r="120" fill="url(#halo)"/>
  <circle cx="1330" cy="170" r="32" fill="#f3e6d0"/>
  <path d="${ridge(560, 170, 11)}" fill="#7b7aa3"/>
  <ellipse class="mist m1" cx="500" cy="560" rx="700" ry="60" fill="url(#mist)"/>
  <path d="${ridge(610, 150, 23)}" fill="#5c5c88"/>
  <ellipse class="mist m2" cx="1150" cy="620" rx="650" ry="55" fill="url(#mist)"/>
  <path d="${ridge(665, 120, 37)}" fill="#403f69"/>
  <path d="${ridge(715, 90, 51)}" fill="#2c2b4e"/>
  <g fill="#1b1a34">${treeline(752, 5)}</g>
  <path d="M0 770 C300 742 600 792 900 762 C1200 736 1400 780 ${W} 752 L${W} ${H} L0 ${H}Z" fill="url(#snow)"/>
  <path d="M0 862 C260 836 520 880 820 856 C1120 834 1380 874 ${W} 846 L${W} ${H} L0 ${H}Z" fill="#8f89ad" opacity=".55"/>
  <g class="herd" fill="#1b1830">
    <g transform="translate(1300 812) scale(.95)">${elk(true)}</g>
    <g transform="translate(1470 826) scale(-.78 .78)">${elk(false)}</g>
    <g transform="translate(300 818) scale(.82)">${elk(false)}</g>
    <g transform="translate(420 828) scale(.5)">${elk(false)}</g>
  </g>`

const STATIC_FRONT = `
  <g fill="#f7f3fb">
    ${snowLayer(101, 36, 1.3, 'far')}
    ${snowLayer(202, 26, 2.1, 'mid')}
    ${snowLayer(303, 14, 3.2, 'near')}
  </g>`

const STYLE = `<style>
  .frost { fill: #c9c3dc; opacity: .55 }
  .herd .legs path { stroke: #1b1830; stroke-width: 11; stroke-linecap: round; fill: none }
  .herd .antler path { stroke: #1b1830; stroke-width: 6; stroke-linecap: round; fill: none }
  .herd .rump { fill: #3e3554 }
  .herd .mane { fill: #15132a }
  .far { opacity: .45; animation: fall 46s linear infinite }
  .mid { opacity: .7; animation: fall 30s linear infinite }
  .near { opacity: .85; animation: fall 20s linear infinite }
  .sway { animation: sway 11s ease-in-out infinite alternate }
  .mid-sway { animation-duration: 8s }
  .near-sway { animation-duration: 6s }
  .mist { animation: mist 48s ease-in-out infinite alternate }
  .m2 { animation-duration: 62s; animation-direction: alternate-reverse }
  .ff { animation-name: wander; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate }
  .ffg { opacity: .75; animation-name: glow; animation-timing-function: ease-in-out; animation-iteration-count: infinite }
  .star { opacity: .7; animation-name: twinkle; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate }
  @keyframes fall { from { transform: translateY(0) } to { transform: translateY(${H}px) } }
  @keyframes sway { from { transform: translateX(-18px) } to { transform: translateX(18px) } }
  @keyframes mist { from { transform: translateX(-60px) } to { transform: translateX(60px) } }
  @keyframes wander { 0% { transform: translate(0, 0) } 50% { transform: translate(22px, -16px) } 100% { transform: translate(-14px, -30px) } }
  @keyframes glow { 0%, 100% { opacity: .25 } 50% { opacity: 1 } }
  @keyframes twinkle { from { opacity: .35 } to { opacity: .85 } }
</style>`

function scene(pct: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${STYLE}${STATIC_BACK}<g>${fireflies(pct)}</g>${STATIC_FRONT}</svg>`
}

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'smoky-dusk', glass: { blur: 14, tint: '#16152a', opacity: 0.55 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) $.ui.log(`smoky-dusk: ${set.reason}`)

    const { context } = await $.session.usage()
    if (context.percent !== undefined) await update($, fill, () => context.percent ?? 0)

    return next(e)
  })

  // Context fill moved: re-tally the fireflies (redraws the backdrop).
  on('session.measure', async ($, e, next) => {
    const pct = e.context.percent
    if (e.changed.includes('context') && pct !== undefined) {
      await update($, fill, old => (old === pct ? old : pct))
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.scene !== 'smoky-dusk') return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)

    const { Svg } = $.ui.resolve(e)
    const pct = await read($, fill)

    return (
      <Svg
        source={scene(pct)}
        alt={`Snow drifting over a dusky Smoky Mountain meadow with elk; ${3 + Math.round(pct * 0.45)} fireflies`}
        isInteractive
      />
    )
  })
}
