/**
 * Price resolution.
 *
 * Settlement needs one thing from the outside world: what an asset was worth at
 * a specific past instant. Both boundaries of a settlement window are exact UTC
 * midnights known in advance, so resolution is reproducible — anyone can re-run
 * it against the same public endpoints and get the same numbers. That matters
 * more than latency here: a score nobody can independently recompute is a score
 * nobody should trust.
 *
 * Two sources, chosen per asset:
 *   - Coinbase Exchange candles for anything with a USD spot book.
 *   - GeckoTerminal pool OHLCV for assets that only exist onchain.
 *
 * Neither needs a key.
 */

import { ASSETS, type PriceSource, type Venue } from './assets.ts'

export type { PriceSource, Venue }

export interface PricePoint {
  asset: string
  /** The instant that was asked for. */
  at: number
  price: number
  source: PriceSource
  /**
   * Seconds between the requested instant and the candle actually used.
   * Zero on a liquid book. Large on a thin one, and the caller is expected to
   * treat a large value as a reason to withhold settlement rather than to
   * quietly score against a stale print.
   */
  staleness: number
}

/**
 * Which venue settles which asset — derived from the catalogue, not restated.
 *
 * This used to be a hand-kept table alongside the composer's own asset list,
 * with a comment reminding whoever edited one to edit the other. Deriving it
 * removes the reminder and the failure it was guarding against: an asset can no
 * longer appear in the composer without a venue, because it is the same list.
 */
export const VENUES: Record<string, Venue> = Object.fromEntries(
  ASSETS.map((a) => [a.symbol, a.venue]),
)

/** How stale a print may be before settlement refuses to use it. */
export const MAX_STALENESS = 6 * 3600

export function venueFor(asset: string): Venue | undefined {
  return VENUES[asset.toUpperCase()]
}

export class NoVenueError extends Error {
  constructor(asset: string) {
    super(`no price venue configured for ${asset} — it cannot be settled`)
    this.name = 'NoVenueError'
  }
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'genzai-settlement' },
  })
  if (!res.ok) throw new Error(`${url} -> ${res.status}`)
  return res.json()
}

/**
 * Coinbase candles: [time, low, high, open, close, volume], newest first.
 *
 * The open of the one-minute candle starting at `at` is the price at that
 * instant, and that is what a liquid book returns. Coinbase caps a response at
 * 300 candles, so the exact-minute lookup asks for a narrow window and a
 * coarser five-minute pass covers the staleness budget only when the minute
 * itself is missing — a gap that only happens on a thin book.
 */
async function coinbaseCandles(product: string, from: number, to: number, granularity: number): Promise<number[][]> {
  const start = new Date(from * 1000).toISOString()
  const end = new Date(to * 1000).toISOString()
  const rows = (await getJson(
    `https://api.exchange.coinbase.com/products/${product}/candles` +
      `?granularity=${granularity}&start=${start}&end=${end}`,
  )) as number[][]
  return Array.isArray(rows) ? rows : []
}

async function coinbasePrice(product: string, at: number): Promise<{ price: number; staleness: number }> {
  const minute = await coinbaseCandles(product, at - 120, at + 60, 60)
  const exact = minute.find((r) => r[0] === at)
  if (exact) return { price: exact[3], staleness: 0 }

  const recent = minute.filter((r) => r[0] <= at).sort((a, b) => b[0] - a[0])[0]
  if (recent) return { price: recent[4], staleness: at - recent[0] }

  // Thin book: widen at five-minute granularity across the staleness budget.
  const coarse = await coinbaseCandles(product, at - MAX_STALENESS, at + 300, 300)
  const before = coarse.filter((r) => r[0] <= at).sort((a, b) => b[0] - a[0])[0]
  if (!before) throw new Error(`no candle at or before ${at} for ${product}`)
  return { price: before[4], staleness: at - before[0] }
}

/**
 * GeckoTerminal hourly pool OHLCV. Onchain books are sparse — a pool with no
 * trades for a day simply has no candle — so this takes the last close at or
 * before the instant and reports how old it is.
 */
async function geckoPrice(ref: string, at: number): Promise<{ price: number; staleness: number }> {
  const [network, pool] = ref.split('/')
  const body = (await getJson(
    `https://api.geckoterminal.com/api/v2/networks/${network}/pools/${pool}/ohlcv/hour` +
      `?before_timestamp=${at}&limit=24&currency=usd`,
  )) as { data?: { attributes?: { ohlcv_list?: number[][] } } }

  const list = body?.data?.attributes?.ohlcv_list ?? []
  const before = list.filter((r) => r[0] <= at).sort((a, b) => b[0] - a[0])[0]
  if (!before) throw new Error(`no onchain candle at or before ${at} for ${ref}`)
  return { price: before[4], staleness: at - before[0] }
}

/** Price of `asset` at `at`. Throws NoVenueError for unsettleable assets. */
export async function priceAt(asset: string, at: number): Promise<PricePoint> {
  const sym = asset.toUpperCase()
  const venue = venueFor(sym)
  if (!venue) throw new NoVenueError(sym)

  const { price, staleness } =
    venue.source === 'coinbase' ? await coinbasePrice(venue.ref, at) : await geckoPrice(venue.ref, at)

  if (!Number.isFinite(price) || price <= 0) throw new Error(`nonsense price for ${sym} at ${at}: ${price}`)
  return { asset: sym, at, price, source: venue.source, staleness }
}

/** Signed percentage move from `from` to `to`. */
export function movePct(from: number, to: number): number {
  if (!(from > 0)) return 0
  return ((to - from) / from) * 100
}
