/**
 * The Hanko renderer.
 *
 * Draws a personal seal from an address plus a track record. Two halves, and the
 * split is the whole design:
 *
 *   From the address comes identity, and it never changes. Stone shape, the
 *   layout of the field, frame weight, where the stone is chipped, the angle it
 *   was pressed at. Yours is recognisably yours from the first day.
 *
 *   From the record comes everything that makes it worth having. A fresh stone
 *   is uncarved and almost blank. Marks accumulate along the frame as calls are
 *   locked, the streak closes a ring around it, and at enough history the stone
 *   inverts to 朱文 (shubun) — a solid vermillion field with the character
 *   standing in negative, which is what a real seal looks like once cut.
 *
 * That progression is the point. A hanko cannot be farmed into existence: the
 * only input that improves it is having actually made calls, day after day, and
 * having been right often enough to hold positive skill.
 *
 * On the drawing itself: the thing that separates a seal from a red rectangle is
 * that it is an *impression*, not a shape. Ink lands unevenly, the stone is
 * chipped, edges fray where pressure was light, and the frame is broken in
 * places on purpose. All of that is done in filters here rather than faked with
 * opacity, so it survives being scaled to a 1200px card or a 64px avatar.
 *
 * Pure string output, no DOM. The same function serves the preview page, the
 * share cards and onchain token metadata.
 */

export interface HankoRecord {
  /** Total calls locked, all time. Drives the carved marks. */
  calls: number
  /** Consecutive-day streak. Closes the ring. */
  streak: number
  /**
   * Mean Brier skill. Positive beats a coin. Negative desaturates the ink,
   * because a seal that claims a record it does not have would be the one thing
   * this project cannot ship.
   */
  skill: number
}

export interface HankoOptions {
  address: string
  record?: HankoRecord
  size?: number
  /** Founding Seals are the scarce, transferable edition. See FOUNDING_SUPPLY. */
  founding?: number
  /**
   * Coverage loss, 0..1. Full strength reads well large and turns to static at
   * avatar size, so anything rendered small should dial this down.
   */
  mottle?: number
  /**
   * Draw the character. Off when the caller supplies its own glyph layer, which
   * is what the brand assets do: SVG <text> needs a font, and a font is exactly
   * what a rasterizer outside a browser does not have.
   */
  glyph?: boolean
  /** Force the stone shape rather than deriving it from the address. */
  shape?: 'square' | 'round'
}

/** Marks stop accumulating here, so a decade-old seal stays legible. */
const MAX_MARKS = 44
/** Calls needed before the stone is fully cut and inverts to shubun. */
const CARVED_AT = 30
/** Streak that closes the ring completely. */
const RING_FULL = 30

export const FOUNDING_SUPPLY = 500
export const FOUNDING_CALLS = 14
export const FOUNDING_WINDOW_DAYS = 30

/* ─────────── deterministic randomness ─────────── */

function seedFrom(s: string): number {
  let h = 2166136261
  const k = s.toLowerCase()
  for (let i = 0; i < k.length; i++) {
    h ^= k.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f2 = (n: number) => n.toFixed(1)

/* ─────────── the stone ─────────── */

/**
 * The outline, as a closed path.
 *
 * Built corner by corner with jitter and a bowed edge, and with one corner
 * optionally chipped flat. A perfectly straight frame reads as a rectangle in a
 * browser; a stone cut by hand does not have a straight edge on it.
 */
function stoneOutline(
  x: number, y: number, w: number, h: number,
  jitter: number, chip: number, r: () => number,
): string {
  const j = () => (r() - 0.5) * jitter
  const pts = [
    [x + j(), y + j()],
    [x + w + j(), y + j()],
    [x + w + j(), y + h + j()],
    [x + j(), y + h + j()],
  ]
  const bow = (a: number[], b: number[]) => {
    const o = j()
    return [(a[0] + b[0]) / 2 + (a[1] === b[1] ? 0 : o), (a[1] + b[1]) / 2 + (a[0] === b[0] ? 0 : o)]
  }

  // A chipped corner: cut the corner off flat, the way a dropped stone loses one.
  if (chip >= 0) {
    const c = pts[chip]
    const prev = pts[(chip + 3) % 4]
    const next = pts[(chip + 1) % 4]
    const d = 0.14 + r() * 0.1
    const a = [c[0] + (prev[0] - c[0]) * d, c[1] + (prev[1] - c[1]) * d]
    const b = [c[0] + (next[0] - c[0]) * d, c[1] + (next[1] - c[1]) * d]
    pts.splice(chip, 1, a, b)
  }

  let d = `M ${f2(pts[0][0])} ${f2(pts[0][1])}`
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i % pts.length]
    const c = bow(a, b)
    d += ` Q ${f2(c[0])} ${f2(c[1])} ${f2(b[0])} ${f2(b[1])}`
  }
  return d + ' Z'
}

/** Ink colour. Desaturates toward grey as skill goes negative. */
function inkFor(skill: number, founding: boolean, scored: boolean): string {
  // A seal with no settled calls renders at full vermillion rather than the
  // middling tone a skill of exactly zero would select. Nobody unscored has done
  // badly, and a fresh mint that looked like a bad record would punish arriving.
  if (founding || !scored) return '#e4483a'
  if (skill > 0.05) return '#e4483a'
  if (skill > -0.05) return '#c9463c'
  if (skill > -0.4) return '#a04b43'
  return '#715953'
}

export function hankoSvg(opts: HankoOptions): string {
  const { address, size = 300, founding } = opts
  const rec: HankoRecord = opts.record ?? { calls: 0, streak: 0, skill: 0 }
  const isFounding = typeof founding === 'number'
  const mottle = Math.max(0, Math.min(1, opts.mottle ?? 1))
  // feTurbulence baseFrequency is in user-space units, so a 300-unit viewBox
  // rasterised at 2048px stretches every noise feature by ~7x and the grain
  // turns into blobs. Scaling frequency with the render size keeps the texture
  // identical whether it is a 32px favicon or a 2048px still.
  const fs = Math.max(0.35, size / 300)
  const bf = (n: number) => (n * fs).toFixed(3)
  const drawGlyph = opts.glyph !== false

  const base = seedFrom(address)
  const r = rng(seedFrom(address + (isFounding ? `#${founding}` : '')))
  const uid = ((base % 100000) + (founding ?? 0)).toString(36)

  /* identity, fixed forever */
  const tilt = (r() - 0.5) * 8
  const frameW = 6 + Math.round(r() * 4)
  const jitter = 3 + r() * 3
  const inset = 24 + Math.round(r() * 5)
  const rShape = r() < 0.22           // some stones are cut round
  const round = opts.shape ? opts.shape === 'round' : rShape
  const stacked = r() < 0.45          // 現在 in tategaki rather than 現 alone
  const chip = r() < 0.55 ? Math.floor(r() * 4) : -1
  const breaks = 1 + Math.floor(r() * 3)
  const pressure = 0.5 + r() * 0.5    // how hard it was pressed

  /* record, everything that grows */
  const calls = Math.max(0, rec.calls)
  const carve = Math.min(1, calls / CARVED_AT)
  const marks = Math.min(MAX_MARKS, calls)
  const ring = Math.min(1, Math.max(0, rec.streak) / RING_FULL)
  const ink = inkFor(rec.skill, isFounding, calls > 0)
  const shubun = isFounding || carve >= 1

  const S = 300
  const box = S - inset * 2
  const inner = inset + frameW + 6
  const innerBox = S - inner * 2

  const outerPath = round
    ? `M 150 ${inset} a ${box / 2} ${box / 2} 0 1 1 -0.1 0 Z`
    : stoneOutline(inset, inset, box, box, jitter, chip, r)
  const innerPath = round
    ? `M 150 ${inner} a ${innerBox / 2} ${innerBox / 2} 0 1 1 -0.1 0 Z`
    : stoneOutline(inner, inner, innerBox, innerBox, jitter * 0.6, -1, r)

  /* The frame, broken in a few places. A cast seal is unbroken; a carved one
     always loses a little of its border, and that is most of what makes an
     impression look real. */
  const per = round ? Math.PI * box : 4 * box
  const dash: number[] = []
  let left = per
  for (let i = 0; i < breaks; i++) {
    const run = per / (breaks + 1) * (0.7 + r() * 0.5)
    const gap = 5 + r() * 13
    dash.push(Math.max(12, run), gap)
    left -= run + gap
  }
  dash.push(Math.max(12, left))

  /* Carved marks, walking the perimeter, one per call. Irregular lengths and a
     little drift off the frame line, so they read as cut rather than printed. */
  const perim: string[] = []
  if (round) {
    // Radial ticks set into the rim. A round stone has no corners to walk, and
    // marks laid on a square perimeter float outside it as stray artifacts.
    const rr = box / 2 - frameW / 2
    for (let i = 0; i < marks; i++) {
      const a = (i / MAX_MARKS) * Math.PI * 2 - Math.PI / 2
      const len = 6 + r() * 7
      const th = frameW * (0.55 + r() * 0.5)
      const cx = 150 + Math.cos(a) * rr
      const cy = 150 + Math.sin(a) * rr
      const deg = (a * 180) / Math.PI
      perim.push(
        `<rect x="${f2(cx - len / 2)}" y="${f2(cy - th / 2)}" width="${f2(len)}" height="${f2(th)}" ` +
        `transform="rotate(${f2(deg)} ${f2(cx)} ${f2(cy)})" fill="${shubun ? '#0a0a0c' : ink}"/>`,
      )
    }
  } else {
    for (let i = 0; i < marks; i++) {
      const t = (i / MAX_MARKS) * 4
      const side = Math.floor(t)
      const fr = t - side
      const pad = inset + 9
      const span = box - 18
      const off = inset + frameW / 2 + (r() - 0.5) * 2
      const len = 6 + r() * 7
      const th = frameW * (0.55 + r() * 0.5)
      let x = 0, y = 0, w = 0, h = 0
      if (side === 0) { x = pad + fr * span; y = off - th / 2; w = len; h = th }
      else if (side === 1) { x = S - off - th / 2; y = pad + fr * span; w = th; h = len }
      else if (side === 2) { x = S - pad - fr * span - len; y = S - off - th / 2; w = len; h = th }
      else { x = off - th / 2; y = S - pad - fr * span - len; w = th; h = len }
      perim.push(
        `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="${shubun ? '#0a0a0c' : ink}"/>`,
      )
    }
  }

  /* The field */
  const glyphs = isFounding ? ['元'] : stacked ? ['現', '在'] : ['現']
  const fill = shubun ? '#0a0a0c' : ink
  const gOpacity = shubun ? 1 : (0.3 + carve * 0.7).toFixed(2)
  let field = ''
  if (glyphs.length === 2) {
    const gs = Math.min(innerBox * 0.52, 78)
    field =
      `<text x="150" y="${150 - gs * 0.52}" text-anchor="middle" dominant-baseline="central" fill="${fill}" opacity="${gOpacity}" font-family="'Shippori Mincho','Noto Serif JP',serif" font-size="${f2(gs)}" font-weight="800">${glyphs[0]}</text>` +
      `<text x="150" y="${150 + gs * 0.52}" text-anchor="middle" dominant-baseline="central" fill="${fill}" opacity="${gOpacity}" font-family="'Shippori Mincho','Noto Serif JP',serif" font-size="${f2(gs)}" font-weight="800">${glyphs[1]}</text>`
  } else {
    const gs = Math.min(innerBox * 0.82, 118)
    field = `<text x="150" y="152" text-anchor="middle" dominant-baseline="central" fill="${fill}" opacity="${gOpacity}" font-family="'Shippori Mincho','Noto Serif JP',serif" font-size="${f2(gs)}" font-weight="800">${glyphs[0]}</text>`
  }

  const ringR = 138
  const ringC = 2 * Math.PI * ringR
  const ringEl = ring > 0
    ? `<circle cx="150" cy="150" r="${ringR}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-dasharray="${f2(ringC)}" stroke-dashoffset="${f2(ringC * (1 - ring))}" transform="rotate(-90 150 150)" opacity="0.8"/>`
    : ''

  const numEl = isFounding
    ? `<text x="150" y="288" text-anchor="middle" fill="${ink}" font-family="'JetBrains Mono',monospace" font-size="14" font-weight="500" letter-spacing="2.5">${String(founding).padStart(3, '0')} / ${FOUNDING_SUPPLY}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${size}" height="${size}" role="img" aria-label="Genzai hanko">
  <defs>
    <!-- The impression. Displacement frays the edge where pressure was light;
         the second turbulence is bucketed into a patchy alpha mask and composited
         in, which eats holes in the ink the way stone that never touched paper
         leaves gaps. This is what stops it reading as a red rectangle. -->
    <filter id="imp${uid}" x="-25%" y="-25%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="${bf(0.55)}" numOctaves="4" seed="${base % 900}" result="edge"/>
      <feDisplacementMap in="SourceGraphic" in2="edge" scale="3.6" xChannelSelector="R" yChannelSelector="G" result="frayed"/>
      <feTurbulence type="fractalNoise" baseFrequency="${bf(0.085)} ${bf(0.11)}" numOctaves="5" seed="${(base >> 7) % 900}" result="blot"/>
      <feColorMatrix in="blot" type="luminanceToAlpha" result="blotA"/>
      <!-- Low values sit in the middle buckets because fractalNoise luminance
           clusters there, so this is where most of the ink is. One bucket is 0,
           which punches real holes rather than thinning the colour. -->
      <feComponentTransfer in="blotA" result="mask">
        <feFuncA type="discrete" tableValues="${[1, 0.95, 0.7, 0.35, pressure, 0.2, 0.55, 0, 0.8, 1].map((v) => (1 - (1 - v) * mottle).toFixed(2)).join(' ')}"/>
      </feComponentTransfer>
      <feComposite in="frayed" in2="mask" operator="in"/>
    </filter>
  </defs>

  ${ringEl}
  <g transform="rotate(${tilt.toFixed(2)} 150 150)" filter="url(#imp${uid})">
    <path d="${outerPath}" fill="none" stroke="${ink}" stroke-width="${frameW}"
          stroke-dasharray="${dash.map(f2).join(' ')}" stroke-linecap="butt"
          opacity="${shubun ? 1 : (0.5 + carve * 0.5).toFixed(2)}"/>
    ${perim.join('\n    ')}
    ${shubun ? `<path d="${innerPath}" fill="${ink}"/>` : ''}
    ${drawGlyph ? field : ''}
  </g>
  ${numEl}
</svg>`
}

/* ─────────── the Founding Seal ─────────── */

/**
 * Earned, not claimed.
 *
 * A free-for-all mint would fill this with wallets that mint once and leave,
 * which is the failure mode the whole idea exists to avoid. The only way to a
 * Founding Seal is to have locked calls on FOUNDING_CALLS separate days inside
 * the window, so the scarce transferable object still filters for the behaviour
 * the product needs rather than against it.
 */
export function foundingProgress(distinctDays: number): {
  earned: boolean; need: number; done: number; pct: number
} {
  const done = Math.max(0, Math.min(FOUNDING_CALLS, distinctDays))
  return { earned: distinctDays >= FOUNDING_CALLS, need: FOUNDING_CALLS, done, pct: done / FOUNDING_CALLS }
}
