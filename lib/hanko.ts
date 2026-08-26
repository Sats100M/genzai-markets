/**
 * The Hanko renderer.
 *
 * Draws a personal seal from an address plus a track record. Two halves, and the
 * split is the whole design:
 *
 *   From the address comes identity, and it never changes. Stone proportions,
 *   the jitter of the carved edge, frame weight, the angle it was pressed at.
 *   Yours is recognisably yours from the first day.
 *
 *   From the record comes everything that makes it worth having. A fresh stone
 *   is uncarved and almost blank. Marks accumulate along the frame as calls are
 *   locked, the streak closes a ring around it, and at enough history the stone
 *   inverts to 朱文 (shubun) — a solid vermillion field with the character
 *   standing in negative, which is what a real seal looks like once cut.
 *
 * That progression is the point. A hanko cannot be farmed into existence: the
 * only input that improves it is having actually made calls, day after day, and
 * having been right often enough to hold positive skill. Minting one costs
 * nothing and gets you almost nothing, which is exactly the filter this needs.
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
  /** Character in the field. 現 for a personal seal, 元 for a Founding Seal. */
  glyph?: string
}

/** Marks stop accumulating here, so a decade-old seal stays legible. */
const MAX_MARKS = 40
/** Calls needed before the stone is fully cut and inverts to shubun. */
const CARVED_AT = 30
/** Streak that closes the ring completely. */
const RING_FULL = 30

export const FOUNDING_SUPPLY = 500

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

/* ─────────── the stone ─────────── */

/**
 * An irregular quad. A perfectly straight frame reads as a rectangle in a
 * browser; a real stone is cut by hand and every edge bows slightly.
 */
function stonePath(x: number, y: number, w: number, h: number, jitter: number, r: () => number): string {
  const j = () => (r() - 0.5) * jitter
  const p = [
    [x + j(), y + j()],
    [x + w + j(), y + j()],
    [x + w + j(), y + h + j()],
    [x + j(), y + h + j()],
  ]
  const mid = (a: number[], b: number[], bow: number) => [
    (a[0] + b[0]) / 2 + (a[1] === b[1] ? 0 : bow),
    (a[1] + b[1]) / 2 + (a[0] === b[0] ? 0 : bow),
  ]
  const c = [
    mid(p[0], p[1], j()),
    mid(p[1], p[2], j()),
    mid(p[2], p[3], j()),
    mid(p[3], p[0], j()),
  ]
  return (
    `M ${p[0][0]} ${p[0][1]} ` +
    `Q ${c[0][0]} ${c[0][1]} ${p[1][0]} ${p[1][1]} ` +
    `Q ${c[1][0]} ${c[1][1]} ${p[2][0]} ${p[2][1]} ` +
    `Q ${c[2][0]} ${c[2][1]} ${p[3][0]} ${p[3][1]} ` +
    `Q ${c[3][0]} ${c[3][1]} ${p[0][0]} ${p[0][1]} Z`
  )
}

/**
 * Ink colour. Desaturates toward grey as skill goes negative.
 *
 * A seal with no settled calls renders at full vermillion rather than at the
 * middling tone a skill of exactly zero would otherwise select. Someone who has
 * not been scored yet has not done badly, and a fresh mint that looks like a bad
 * record would punish people for arriving.
 */
function inkFor(skill: number, founding: boolean, scored: boolean): string {
  if (founding || !scored) return '#e4483a'
  if (skill > 0.05) return '#e4483a'
  if (skill > -0.05) return '#c04a3f'
  if (skill > -0.4) return '#9a5049'
  return '#6f5852'
}

export function hankoSvg(opts: HankoOptions): string {
  const { address, size = 300, founding } = opts
  const rec: HankoRecord = opts.record ?? { calls: 0, streak: 0, skill: 0 }
  const isFounding = typeof founding === 'number'
  const glyph = opts.glyph ?? (isFounding ? '元' : '現')

  const r = rng(seedFrom(address + (isFounding ? `#${founding}` : '')))
  const uid = (seedFrom(address) % 100000).toString(36)

  // Identity: fixed for an address, forever.
  const tilt = (r() - 0.5) * 7
  const frameW = 5 + Math.round(r() * 3)
  const jitter = 2.2 + r() * 2.4
  const inset = 26 + Math.round(r() * 6)

  // Record: everything that grows.
  const calls = Math.max(0, rec.calls)
  const carve = Math.min(1, calls / CARVED_AT)
  const marks = Math.min(MAX_MARKS, calls)
  const ring = Math.min(1, Math.max(0, rec.streak) / RING_FULL)
  const ink = inkFor(rec.skill, isFounding, calls > 0)
  // Shubun once cut: solid field, character in negative. Founding Seals ship cut.
  const shubun = isFounding || carve >= 1

  const S = 300
  const box = S - inset * 2
  const outer = stonePath(inset, inset, box, box, jitter, r)
  const innerInset = inset + frameW + 5
  const innerBox = S - innerInset * 2
  const inner = stonePath(innerInset, innerInset, innerBox, innerBox, jitter * 0.7, r)

  // Marks bitten out of the frame, one per call, walking the perimeter.
  const perim: string[] = []
  for (let i = 0; i < marks; i++) {
    const t = (i / MAX_MARKS) * 4
    const side = Math.floor(t)
    const f = t - side
    const pad = inset + 8
    const span = box - 16
    const off = inset + frameW / 2
    let x = 0, y = 0, w = 0, h = 0
    const len = 7 + r() * 5
    if (side === 0) { x = pad + f * span; y = off - frameW / 2; w = len; h = frameW }
    else if (side === 1) { x = S - off - frameW / 2; y = pad + f * span; w = frameW; h = len }
    else if (side === 2) { x = S - pad - f * span - len; y = S - off - frameW / 2; w = len; h = frameW }
    else { x = off - frameW / 2; y = S - pad - f * span - len; w = frameW; h = len }
    perim.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${shubun ? '#0a0a0c' : ink}" opacity="${shubun ? 0.9 : 0.85}"/>`)
  }

  // Streak ring, outside the stone. Closes at RING_FULL.
  const R = 140
  const C = 2 * Math.PI * R
  const ringEl = ring > 0
    ? `<circle cx="150" cy="150" r="${R}" fill="none" stroke="${ink}" stroke-width="2.5"
         stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - ring)).toFixed(1)}"
         transform="rotate(-90 150 150)" stroke-linecap="butt" opacity="0.85"/>`
    : ''

  const glyphSize = isFounding ? 96 : 108
  const field = shubun
    ? `<path d="${inner}" fill="${ink}"/>
       <text x="150" y="152" text-anchor="middle" dominant-baseline="central"
             fill="#0a0a0c" font-family="'Shippori Mincho','Noto Serif JP',serif"
             font-size="${glyphSize}" font-weight="800">${glyph}</text>`
    : `<text x="150" y="152" text-anchor="middle" dominant-baseline="central"
             fill="${ink}" font-family="'Shippori Mincho','Noto Serif JP',serif"
             font-size="${glyphSize}" font-weight="800"
             opacity="${(0.25 + carve * 0.7).toFixed(2)}">${glyph}</text>`

  // A Founding Seal wears its number in the frame.
  const numEl = isFounding
    ? `<text x="150" y="${S - inset + 15}" text-anchor="middle"
             fill="${ink}" font-family="'JetBrains Mono',monospace"
             font-size="15" font-weight="500" letter-spacing="2">${String(founding).padStart(3, '0')} / ${FOUNDING_SUPPLY}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${size}" height="${size}" role="img" aria-label="Genzai hanko">
  <defs>
    <filter id="ink${uid}" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="${seedFrom(address) % 500}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  ${ringEl}
  <g transform="rotate(${tilt.toFixed(2)} 150 150)" filter="url(#ink${uid})">
    <path d="${outer}" fill="none" stroke="${ink}" stroke-width="${frameW}" opacity="${shubun ? 1 : (0.45 + carve * 0.55).toFixed(2)}"/>
    ${perim.join('\n    ')}
    ${field}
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
export const FOUNDING_CALLS = 14
export const FOUNDING_WINDOW_DAYS = 30

export function foundingProgress(distinctDays: number): {
  earned: boolean
  need: number
  done: number
  pct: number
} {
  const done = Math.max(0, Math.min(FOUNDING_CALLS, distinctDays))
  return {
    earned: distinctDays >= FOUNDING_CALLS,
    need: FOUNDING_CALLS,
    done,
    pct: done / FOUNDING_CALLS,
  }
}
