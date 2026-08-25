/**
 * Epoch and drand-round arithmetic.
 *
 * A Genzai epoch is one UTC day. Seals submitted during epoch E are encrypted to
 * the drand round that publishes at 00:00 UTC on day E+1 — so the entire book
 * becomes decryptable at exactly the same instant, by anyone, with no action
 * required from the people who sealed. That property is the whole product: if
 * revealing required a transaction, only winners would reveal and the index
 * would measure survivorship, not belief.
 */

export const DAY_SECONDS = 86_400

/** drand quicknet — the timelock-capable chain (scheme bls-unchained-g1-rfc9380). */
export const DRAND_CHAIN_HASH = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971'
export const DRAND_GENESIS = 1_692_803_367
export const DRAND_PERIOD = 3
export const DRAND_API = 'https://api.drand.sh/v2'

/** The epoch (UTC day number) containing a given unix timestamp. */
export function epochAt(unixSeconds: number): number {
  return Math.floor(unixSeconds / DAY_SECONDS)
}

/** Inclusive start of an epoch's sealing window. */
export function epochStart(epoch: number): number {
  return epoch * DAY_SECONDS
}

/**
 * The instant an epoch's seals become readable: 00:00 UTC the following day.
 * Also the exclusive end of that epoch's sealing window.
 */
export function epochRevealTime(epoch: number): number {
  return (epoch + 1) * DAY_SECONDS
}

/**
 * Smallest drand round whose signature is published at or after `unixSeconds`.
 *
 * Round R is available at genesis + (R-1) * period. We need the first R where
 * that is >= the target, so R = ceil((target - genesis) / period) + 1. Rounding
 * up can overshoot by at most one 3-second period, which is the safe direction:
 * a seal must never become readable early.
 */
export function roundForTime(unixSeconds: number): number {
  if (unixSeconds <= DRAND_GENESIS) return 1
  return Math.ceil((unixSeconds - DRAND_GENESIS) / DRAND_PERIOD) + 1
}

/** Wall-clock time at which a given drand round publishes. */
export function timeForRound(round: number): number {
  return DRAND_GENESIS + (round - 1) * DRAND_PERIOD
}

/** The drand round that unlocks an epoch's seals. */
export function roundForEpoch(epoch: number): number {
  return roundForTime(epochRevealTime(epoch))
}

export interface EpochStatus {
  epoch: number
  /** Sealing is open until this instant. */
  sealsCloseAt: number
  revealRound: number
  /** Seconds until the reveal. Negative once it has happened. */
  secondsUntilReveal: number
  phase: 'sealing' | 'revealed'
}

export function epochStatus(nowSeconds: number): EpochStatus {
  const epoch = epochAt(nowSeconds)
  const revealAt = epochRevealTime(epoch)
  return {
    epoch,
    sealsCloseAt: revealAt,
    revealRound: roundForEpoch(epoch),
    secondsUntilReveal: revealAt - nowSeconds,
    phase: 'sealing',
  }
}

/** Has an epoch's unlock round published yet? */
export function isRevealed(epoch: number, nowSeconds: number): boolean {
  return nowSeconds >= timeForRound(roundForEpoch(epoch))
}

export function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '00:00:00'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}
