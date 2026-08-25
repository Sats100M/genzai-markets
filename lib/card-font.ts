/**
 * Font loading for generated cards.
 *
 * Satori accepts TrueType but not WOFF2, and Google Fonts only serves TTF to
 * old user agents — so the request spoofs one. The `text=` parameter subsets the
 * file to exactly the glyphs asked for, which matters for CJK: the full Shippori
 * Mincho is several megabytes, while the three kanji this card needs are a few KB.
 */

export interface LoadedFont {
  name: string
  data: ArrayBuffer
  weight: 400 | 500 | 700
  style: 'normal'
}

/**
 * Bare `Mozilla/4.0` gets font/ttf. A *fuller* legacy string — anything naming
 * MSIE — gets font/eot instead, which Satori rejects with "Unsupported OpenType
 * signature". Do not make this UA more realistic; less is what works.
 */
const LEGACY_UA = 'Mozilla/4.0'
const cache = new Map<string, Promise<ArrayBuffer>>()

/** Reject anything that is not a font Satori can parse, loudly and early. */
function assertParseableFont(buf: ArrayBuffer, what: string): ArrayBuffer {
  const u = new Uint8Array(buf).slice(0, 4)
  const tag = String.fromCharCode(...u)
  const isTtf = u[0] === 0x00 && u[1] === 0x01 && u[2] === 0x00 && u[3] === 0x00
  if (isTtf || tag === 'true' || tag === 'ttcf' || tag === 'OTTO' || tag === 'wOFF') return buf
  const hex = [...u].map((b) => b.toString(16).padStart(2, '0')).join(' ')
  throw new Error(
    `${what}: expected TrueType/OpenType/WOFF, got signature [${hex}]` +
    (tag === 'wOF2' ? ' (WOFF2 — Satori cannot parse it)' : ''),
  )
}

async function fetchFont(family: string, weight: number, text: string): Promise<ArrayBuffer> {
  const key = `${family}:${weight}:${text}`
  const hit = cache.get(key)
  if (hit) return hit

  const load = (async () => {
    const url =
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}` +
      `&text=${encodeURIComponent(text)}`
    const css = await fetch(url, { headers: { 'User-Agent': LEGACY_UA } }).then((r) => r.text())
    const src = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]truetype['"]\)/)?.[1]
    if (!src) {
      throw new Error(
        `no truetype source for ${family} ${weight} — Google served ` +
        `${css.match(/format\(['"]([^'"]+)['"]\)/)?.[1] ?? 'an undeclared format'}`,
      )
    }
    const res = await fetch(src)
    if (!res.ok) throw new Error(`font fetch failed: ${res.status}`)
    return assertParseableFont(await res.arrayBuffer(), `${family} ${weight}`)
  })()

  cache.set(key, load)
  load.catch(() => cache.delete(key))
  return load
}

/** Latin + digits + punctuation the cards actually draw. */
const LATIN =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' +
  ' .,:;·—–-+%()[]{}#@/\\|<>"\'’“”…!?&*=_^~$'

/** Kanji the cards draw. Keeping this list tight keeps the subset tiny. */
const KANJI = '封現在午前零時'

export async function cardFonts(extra = ''): Promise<LoadedFont[]> {
  const text = LATIN + KANJI + extra
  const [mincho700, mincho500, mono400] = await Promise.all([
    fetchFont('Shippori Mincho', 700, text),
    fetchFont('Shippori Mincho', 500, text),
    fetchFont('JetBrains Mono', 400, LATIN + extra),
  ])
  return [
    { name: 'Mincho', data: mincho700, weight: 700, style: 'normal' },
    { name: 'Mincho', data: mincho500, weight: 500, style: 'normal' },
    { name: 'Mono', data: mono400, weight: 400, style: 'normal' },
  ]
}

/** Card palette, mirroring the site. */
export const C = {
  sumi: '#0a0a0c',
  shu: '#d9483a',
  shuBright: '#ef5a48',
  ai: '#5f92c4',
  kinari: '#ece7dc',
  kinari2: '#a49d90',
  kinari3: '#6b655c',
  kinari4: '#454039',
  rule: 'rgba(236,231,220,0.11)',
}

export const CARD = { width: 1200, height: 630 }
