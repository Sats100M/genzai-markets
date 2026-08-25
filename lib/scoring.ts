import type { SealPayload } from './timelock.ts'

/**
 * Scoring and aggregation.
 *
 * Accuracy uses the Brier score, a strictly proper scoring rule: a forecaster
 * maximises their expected score only by reporting their true belief. That
 * matters here because the obvious attacks on a reputation system are hedging
 * (state 50% on everything and never be wrong) and spraying (make a thousand
 * random calls and screenshot the winners). A proper rule kills the first
 * outright, and weighting by confidence kills the second: an unconfident call
 * earns almost nothing, and a confident wrong call costs a great deal.
 */

/** Brier score for a single directional call. Lower is better; 0 is perfect. */
export function brier(confidence: number, wasRight: boolean): number {
  const c = clamp01(confidence)
  const outcome = wasRight ? 1 : 0
  return (c - outcome) ** 2
}

/**
 * Brier skill score against an uninformed 50/50 forecaster.
 * 1 = perfect, 0 = no better than a coin, negative = worse than a coin.
 */
export function brierSkill(confidence: number, wasRight: boolean): number {
  return 1 - brier(confidence, wasRight) / 0.25
}

/** Mean skill across a track record. */
export function trackRecord(calls: Array<{ confidence: number; wasRight: boolean }>): number {
  if (calls.length === 0) return 0
  return calls.reduce((s, c) => s + brierSkill(c.confidence, c.wasRight), 0) / calls.length
}

export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.min(1, Math.max(0, n))
}

/** One revealed seal, with the weight it carried. */
export interface WeightedSeal {
  payload: SealPayload
  weight: number
}

export interface AssetConsensus {
  asset: string
  seals: number
  weight: number
  /** Weighted share of conviction pointing long, in [0,1]. */
  longShare: number
  /** Weighted mean expected move, signed, in percent. */
  avgTargetPct: number
  avgConfidence: number
  /**
   * How split the crowd is: 0 = unanimous, 1 = perfectly divided.
   * The most interesting number in the index — unanimity and division are
   * both signals, and neither is visible in a simple long/short percentage.
   */
  division: number
  /** Weighted mean of |target| x confidence — how hard the crowd is leaning. */
  conviction: number
}

export interface DailyIndex {
  epoch: number
  totalSeals: number
  totalWeight: number
  assets: AssetConsensus[]
}

/**
 * Aggregate a revealed epoch into the index.
 * Ranked by weight so the assets the crowd actually cared about lead.
 */
export function buildIndex(epoch: number, seals: WeightedSeal[]): DailyIndex {
  const byAsset = new Map<string, WeightedSeal[]>()
  for (const s of seals) {
    const key = s.payload.asset.toUpperCase()
    const list = byAsset.get(key)
    if (list) list.push(s)
    else byAsset.set(key, [s])
  }

  const assets: AssetConsensus[] = []
  for (const [asset, group] of byAsset) {
    const weight = group.reduce((s, g) => s + g.weight, 0)
    if (weight <= 0) continue

    const longWeight = group
      .filter((g) => g.payload.direction === 'long')
      .reduce((s, g) => s + g.weight, 0)

    const longShare = longWeight / weight
    const avgTargetPct = group.reduce((s, g) => s + g.payload.targetPct * g.weight, 0) / weight
    const avgConfidence = group.reduce((s, g) => s + clamp01(g.payload.confidence) * g.weight, 0) / weight
    const conviction =
      group.reduce((s, g) => s + Math.abs(g.payload.targetPct) * clamp01(g.payload.confidence) * g.weight, 0) / weight

    assets.push({
      asset,
      seals: group.length,
      weight,
      longShare,
      avgTargetPct,
      avgConfidence,
      // 1 at a perfect 50/50 split, 0 when everyone agrees.
      division: 1 - Math.abs(2 * longShare - 1),
      conviction,
    })
  }

  assets.sort((a, b) => b.weight - a.weight)

  return {
    epoch,
    totalSeals: seals.length,
    totalWeight: seals.reduce((s, g) => s + g.weight, 0),
    assets,
  }
}

/**
 * Was a call right? A long is right if the asset rose, a short if it fell.
 * A flat move counts as wrong: the caller claimed a direction and got none.
 */
export function wasRight(direction: 'long' | 'short', actualMovePct: number): boolean {
  return direction === 'long' ? actualMovePct > 0 : actualMovePct < 0
}

/**
 * How far from the consensus a single seal sat, in [0,1].
 * The reveal card's headline number: being right matters, but being right
 * while alone is the thing people actually want to prove.
 */
export function contrarianism(seal: WeightedSeal, consensus: AssetConsensus): number {
  const share = seal.payload.direction === 'long' ? consensus.longShare : 1 - consensus.longShare
  return clamp01(1 - share)
}
