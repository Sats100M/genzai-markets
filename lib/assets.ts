/**
 * The asset catalogue.
 *
 * One list, and it is the source of truth for both the seal composer and price
 * resolution. prices.ts derives its venue table from this file rather than
 * keeping a parallel one, because the two drifting apart is the specific failure
 * that matters: an asset offered in the composer but missing a venue takes a
 * real seal that can never be settled, and the sealer only finds out a day later
 * when their call scores nothing.
 *
 * Every symbol below was checked against the live Coinbase Exchange product list
 * for an online, unrestricted USD book. GENZAI has no centralised book and
 * settles from its Base pool.
 *
 * On breadth: the index aggregates per asset, so each symbol added divides the
 * same daily seals across one more bucket. A long tail looks generous and reads
 * as noise — a handful of seals cannot express a crowd. This list is deliberately
 * a few dozen rather than the several hundred Coinbase lists; trimming it is a
 * matter of deleting lines here.
 */

export type PriceSource = 'coinbase' | 'geckoterminal'

export interface Venue {
  source: PriceSource
  /** Coinbase product id, or GeckoTerminal "network/pool". */
  ref: string
}

export type AssetGroup = 'equities' | 'majors' | 'networks' | 'defi' | 'ai' | 'base' | 'memes'

export interface AssetDef {
  symbol: string
  name: string
  group: AssetGroup
  venue: Venue
}

/** Display order and labels for the composer's groups. */
export const GROUPS: Array<{ key: AssetGroup; label: string }> = [
  { key: 'equities', label: 'equities · 24/7 on base' },
  { key: 'majors', label: 'majors' },
  { key: 'networks', label: 'networks' },
  { key: 'defi', label: 'defi' },
  { key: 'ai', label: 'ai' },
  { key: 'base', label: 'base' },
  { key: 'memes', label: 'memes' },
]

/** Coinbase USD book — the common case. */
const cb = (symbol: string): Venue => ({ source: 'coinbase', ref: `${symbol}-USD` })

/**
 * Coinbase tokenized equities, live on Base since 2026-08-24 under the B20
 * standard. Each is backed 1:1 by a share in regulated custody and trades
 * around the clock, which is what makes it settleable on a UTC-day epoch at all
 * — a NASDAQ close would leave two thirds of every epoch with no price.
 *
 * Priced from the onchain pool rather than a centralised book, deliberately.
 * Coinbase Exchange lists a `META-USD` product and it is **Metaplex**, not Meta
 * Platforms: routing the stock through the obvious-looking ticker would have
 * scored every META call against an unrelated asset, silently, forever.
 *
 * Official B20 equities all live at addresses prefixed 0xb2000000000000000000.
 * That prefix is the check — ticker symbols on a DEX are not unique and there
 * are already impostors (an `AAPLCAT` pool exists).
 */
const b20 = (pool: string): Venue => ({ source: 'geckoterminal', ref: `base/${pool}` })

const CATALOGUE: Array<[symbol: string, name: string, group: AssetGroup, venue?: Venue]> = [
  // 0xb2...4908108c
  ['NVDA', 'NVIDIA', 'equities', b20('0x853f5f1b92b16714fe6cda67caad0856b83c7ab9')],
  // 0xb2...d7eecd1fb
  ['AAPL', 'Apple', 'equities', b20('0xa3b1e3f9747065e2073722ff4c9027d3ea4994f0')],
  // 0xb2...cc74f58b7
  ['GOOGL', 'Alphabet', 'equities', b20('0xb1987cad1682841b4b641d50e520777ec5ab5542')],
  // 0xb2...856e61707c
  ['META', 'Meta Platforms', 'equities', b20('0xeaf57753bc382e0324a1d43f72e7027705a2273e')],

  ['BTC', 'Bitcoin', 'majors'],
  ['ETH', 'Ethereum', 'majors'],
  ['SOL', 'Solana', 'majors'],
  ['XRP', 'XRP', 'majors'],
  ['DOGE', 'Dogecoin', 'majors'],
  ['ADA', 'Cardano', 'majors'],
  ['AVAX', 'Avalanche', 'majors'],
  ['LINK', 'Chainlink', 'majors'],

  ['SUI', 'Sui', 'networks'],
  ['APT', 'Aptos', 'networks'],
  ['NEAR', 'NEAR', 'networks'],
  ['ARB', 'Arbitrum', 'networks'],
  ['OP', 'Optimism', 'networks'],
  ['TIA', 'Celestia', 'networks'],
  ['SEI', 'Sei', 'networks'],
  ['ATOM', 'Cosmos', 'networks'],

  ['HYPE', 'Hyperliquid', 'defi'],
  ['UNI', 'Uniswap', 'defi'],
  ['AAVE', 'Aave', 'defi'],
  ['ENA', 'Ethena', 'defi'],
  ['ONDO', 'Ondo', 'defi'],
  ['PENDLE', 'Pendle', 'defi'],
  ['MORPHO', 'Morpho', 'defi'],

  ['TAO', 'Bittensor', 'ai'],
  ['RENDER', 'Render', 'ai'],
  ['FET', 'Artificial Superintelligence', 'ai'],
  ['VIRTUAL', 'Virtuals Protocol', 'ai'],
  ['KAITO', 'Kaito', 'ai'],

  ['AERO', 'Aerodrome', 'base'],
  ['DEGEN', 'Degen', 'base'],
  ['TOSHI', 'Toshi', 'base'],
  ['ZORA', 'Zora', 'base'],
  ['GENZAI', 'Genzai', 'base', {
    source: 'geckoterminal',
    ref: 'base/0x1bc4348bc797b632b13faa0e79b23d96f2c7b1dd',
  }],

  ['PEPE', 'Pepe', 'memes'],
  ['SHIB', 'Shiba Inu', 'memes'],
  ['BONK', 'Bonk', 'memes'],
  ['WIF', 'dogwifhat', 'memes'],
  ['MOG', 'Mog Coin', 'memes'],
  ['SPX', 'SPX6900', 'memes'],
]

export const ASSETS: AssetDef[] = CATALOGUE.map(([symbol, name, group, venue]) => ({
  symbol,
  name,
  group,
  venue: venue ?? cb(symbol),
}))

export const ASSET_SYMBOLS: string[] = ASSETS.map((a) => a.symbol)

export function assetBySymbol(symbol: string): AssetDef | undefined {
  const s = symbol.toUpperCase()
  return ASSETS.find((a) => a.symbol === s)
}

/** Assets in a group, in catalogue order. */
export function assetsInGroup(group: AssetGroup): AssetDef[] {
  return ASSETS.filter((a) => a.group === group)
}
