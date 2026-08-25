import { epochRevealTime } from './epoch.ts'
import { MAX_STALENESS, NoVenueError, movePct, priceAt, venueFor, type PriceSource } from './prices.ts'
import {
  brier,
  brierSkill,
  buildIndex,
  clamp01,
  contrarianism,
  wasRight,
  type AssetConsensus,
  type WeightedSeal,
} from './scoring.ts'

/**
 * Settlement — the half of the loop that was missing.
 *
 * A seal is a claim about the future, so it is worth nothing until the future
 * arrives and someone checks. Without this, Genzai has an index of opinions and
 * no record of whether the opinions were any good, which is the same position
 * as every sentiment product it claims to improve on.
 *
 * The window: epoch E's calls are scored over the 24 hours *after* E reveals —
 * from 00:00 UTC on day E+1 to 00:00 UTC on day E+2. Two properties make this
 * the right convention rather than an arbitrary one:
 *
 *   - Every call in the epoch is scored over the identical window, so no seal
 *     is advantaged by when in the sealing day it was written.
 *   - The window opens at the exact instant the book becomes public, so the
 *     index published at reveal is a forecast of a future nobody has traded on
 *     yet — not a description of a move that already happened.
 */

export interface AssetOutcome {
  asset: string
  from: number
  to: number
  openPrice: number
  closePrice: number
  /** Signed move across the window, in percent. */
  movePct: number
  source: PriceSource
  /** Worst staleness of the two prints bounding the window. */
  staleness: number
}

export interface Unsettleable {
  asset: string
  reason: string
}

export interface SettledCall {
  sealer: string
  asset: string
  direction: 'long' | 'short'
  targetPct: number
  confidence: number
  weight: number
  /** What the asset actually did over the window. */
  movePct: number
  wasRight: boolean
  /** Did the move reach the magnitude claimed, in the claimed direction? */
  targetHit: boolean
  brier: number
  /** Brier skill vs a coin: 1 perfect, 0 coin-equivalent, negative worse. */
  skill: number
  /** How far from the crowd this call sat, in [0,1]. */
  contrarianism: number
  /** Right, and against the crowd. The thing people actually want to prove. */
  rightWhileAlone: boolean
}

export interface CrowdVerdict {
  asset: string
  /** The crowd's aggregate probability the asset rose, in [0,1]. */
  pUp: number
  wentUp: boolean
  /** Proper score on the aggregate, vs a coin. */
  skill: number
  seals: number
}

export interface EpochSettlement {
  epoch: number
  window: { from: number; to: number }
  outcomes: AssetOutcome[]
  unsettleable: Unsettleable[]
  calls: SettledCall[]
  crowd: CrowdVerdict[]
  /**
   * The headline the whole thesis rests on: the mean skill of the uninfluenced
   * consensus. Above zero means unobserved crowd belief beat a coin. Below zero
   * means it did not, and the honest thing is to publish that too.
   */
  crowdSkill: number
  /** Mean skill of individual callers, for comparison against the crowd. */
  callerSkill: number
}

/** The settlement window for an epoch: the 24h following its reveal. */
export function settlementWindow(epoch: number): { from: number; to: number } {
  return { from: epochRevealTime(epoch), to: epochRevealTime(epoch + 1) }
}

/** Has an epoch's settlement window closed? Only then can it be scored. */
export function isSettleable(epoch: number, nowSeconds: number): boolean {
  return nowSeconds >= settlementWindow(epoch).to
}

/**
 * Resolve the window endpoints for each asset.
 *
 * An asset with no venue, or with a print too stale to stand behind, comes back
 * unsettleable rather than scored against a guess. Refusing to settle is the
 * smaller failure: an unscored call can be scored later, a wrongly scored one
 * has already gone into somebody's permanent record.
 */
export async function resolveOutcomes(
  epoch: number,
  assets: string[],
): Promise<{ outcomes: AssetOutcome[]; unsettleable: Unsettleable[] }> {
  const { from, to } = settlementWindow(epoch)
  const outcomes: AssetOutcome[] = []
  const unsettleable: Unsettleable[] = []

  for (const raw of assets) {
    const asset = raw.toUpperCase()
    if (!venueFor(asset)) {
      unsettleable.push({ asset, reason: 'no price venue configured' })
      continue
    }
    try {
      const [open, close] = await Promise.all([priceAt(asset, from), priceAt(asset, to)])
      const staleness = Math.max(open.staleness, close.staleness)
      if (staleness > MAX_STALENESS) {
        unsettleable.push({
          asset,
          reason: `nearest print is ${Math.round(staleness / 3600)}h from a window boundary — too thin to settle`,
        })
        continue
      }
      outcomes.push({
        asset,
        from,
        to,
        openPrice: open.price,
        closePrice: close.price,
        movePct: movePct(open.price, close.price),
        source: open.source,
        staleness,
      })
    } catch (err) {
      const reason = err instanceof NoVenueError ? err.message : (err as Error).message
      unsettleable.push({ asset, reason })
    }
  }

  return { outcomes, unsettleable }
}

/** A call counts as alone when it sat this far from the crowd. */
export const ALONE_THRESHOLD = 0.6

/**
 * Score an epoch. Pure: prices in, scores out, no I/O — so anyone can recompute
 * a settlement from the same public inputs and check the arithmetic.
 */
export function settleEpoch(
  epoch: number,
  seals: WeightedSeal[],
  outcomes: AssetOutcome[],
  unsettleable: Unsettleable[] = [],
): EpochSettlement {
  const byAsset = new Map(outcomes.map((o) => [o.asset, o]))
  const index = buildIndex(epoch, seals)
  const consensus = new Map<string, AssetConsensus>(index.assets.map((a) => [a.asset, a]))

  const calls: SettledCall[] = []
  for (const seal of seals) {
    const asset = seal.payload.asset.toUpperCase()
    const outcome = byAsset.get(asset)
    if (!outcome) continue // unsettleable — left unscored, never guessed at

    const move = outcome.movePct
    const right = wasRight(seal.payload.direction, move)
    const confidence = clamp01(seal.payload.confidence)
    const group = consensus.get(asset)
    const alone = group ? contrarianism(seal, group) : 0

    calls.push({
      sealer: seal.payload.sealer,
      asset,
      direction: seal.payload.direction,
      targetPct: seal.payload.targetPct,
      confidence,
      weight: seal.weight,
      movePct: move,
      wasRight: right,
      targetHit:
        seal.payload.direction === 'long'
          ? move >= Math.abs(seal.payload.targetPct)
          : move <= -Math.abs(seal.payload.targetPct),
      brier: brier(confidence, right),
      skill: brierSkill(confidence, right),
      contrarianism: alone,
      rightWhileAlone: right && alone >= ALONE_THRESHOLD,
    })
  }

  /**
   * The crowd scored as a single forecaster. Its stated probability that an
   * asset rises is the weighted share of conviction pointing long, which is a
   * probability, so the same proper rule applies to it unchanged.
   */
  const crowd: CrowdVerdict[] = []
  for (const group of index.assets) {
    const outcome = byAsset.get(group.asset)
    if (!outcome) continue
    const wentUp = outcome.movePct > 0
    crowd.push({
      asset: group.asset,
      pUp: group.longShare,
      wentUp,
      skill: brierSkill(group.longShare, wentUp),
      seals: group.seals,
    })
  }

  return {
    epoch,
    window: settlementWindow(epoch),
    outcomes,
    unsettleable,
    calls,
    crowd,
    crowdSkill: weightedMean(crowd.map((c) => ({ value: c.skill, weight: c.seals }))),
    callerSkill: weightedMean(calls.map((c) => ({ value: c.skill, weight: c.weight }))),
  }
}

function weightedMean(items: Array<{ value: number; weight: number }>): number {
  const total = items.reduce((s, i) => s + i.weight, 0)
  if (total <= 0) return 0
  return items.reduce((s, i) => s + i.value * i.weight, 0) / total
}

export interface TrackRecord {
  sealer: string
  calls: number
  right: number
  hitRate: number
  /** Mean Brier skill. The ranking number — hit rate alone rewards hedging. */
  skill: number
  /** Mean distance from the crowd across all scored calls. */
  independence: number
  rightWhileAlone: number
}

/**
 * Roll settlements into per-sealer records.
 *
 * Ranked by skill rather than hit rate on purpose. Hit rate is farmable by
 * calling the obvious direction on the most trending asset every day; a proper
 * score is not, because it charges for confidence.
 */
export function trackRecords(settlements: EpochSettlement[]): TrackRecord[] {
  const by = new Map<string, SettledCall[]>()
  for (const s of settlements) {
    for (const c of s.calls) {
      const key = c.sealer.toLowerCase()
      const list = by.get(key)
      if (list) list.push(c)
      else by.set(key, [c])
    }
  }

  const records: TrackRecord[] = []
  for (const [sealer, calls] of by) {
    const right = calls.filter((c) => c.wasRight).length
    records.push({
      sealer,
      calls: calls.length,
      right,
      hitRate: right / calls.length,
      skill: calls.reduce((s, c) => s + c.skill, 0) / calls.length,
      independence: calls.reduce((s, c) => s + c.contrarianism, 0) / calls.length,
      rightWhileAlone: calls.filter((c) => c.rightWhileAlone).length,
    })
  }

  records.sort((a, b) => b.skill - a.skill || b.calls - a.calls)
  return records
}
