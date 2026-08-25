import { NextResponse } from 'next/server'
import { store } from '../../../lib/store.ts'
import { settlements } from '../../../lib/settlement-store.ts'
import { epochAt, isRevealed, roundForEpoch } from '../../../lib/epoch.ts'
import { openSeal } from '../../../lib/timelock.ts'
import { buildIndex, type WeightedSeal } from '../../../lib/scoring.ts'
import { ASSETS } from '../../../lib/assets.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/stats
 *
 * Everything the site puts a number on, computed rather than written down.
 *
 * This exists because the landing page used to hard-code its own index preview —
 * fabricated positioning, on a page whose entire argument is that you cannot
 * fake a sealed call. A site making that claim cannot have invented numbers on
 * it, however decorative the intent, so the preview now comes from the most
 * recent epoch that actually opened. If none has, the site says so.
 *
 * Numbers are reported as they are. Nothing here is floored at a nicer value
 * when the real one is small, for the same reason the record publishes a
 * negative crowd skill: an instrument that only reports flattering readings is
 * not an instrument.
 */

interface Cached { at: number; body: unknown }
let cache: Cached | undefined
const TTL_MS = 30_000

/** Opening seals costs a drand round-trip each, so this is worth not repeating. */
async function compute() {
  const now = Math.floor(Date.now() / 1000)
  const epoch = epochAt(now)

  // Walk back from yesterday for the most recent epoch that opened with content.
  let latest: { epoch: number; index: ReturnType<typeof buildIndex> } | null = null
  for (let e = epoch - 1; e >= epoch - 14 && !latest; e--) {
    if (!isRevealed(e, now)) continue
    const seals = await store.forEpoch(e)
    if (seals.length === 0) continue

    const opened: WeightedSeal[] = []
    for (const s of seals) {
      try {
        opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight })
      } catch {
        // Still sealed or malformed. Excluded, never guessed at.
      }
    }
    if (opened.length > 0) latest = { epoch: e, index: buildIndex(e, opened) }
  }

  const history = await settlements.all()
  const crowdSkill =
    history.length > 0 ? history.reduce((s, h) => s + h.crowdSkill, 0) / history.length : null

  const sealsToday = (await store.forEpoch(epoch)).length

  // Every seal ever, for the totals. Cheap: counts only, nothing is opened.
  const seen = new Set<string>()
  const epochsWithSeals = new Set<number>()
  let totalSeals = 0
  for (let e = epoch; e >= epoch - 365; e--) {
    const seals = await store.forEpoch(e)
    if (seals.length === 0) continue
    epochsWithSeals.add(e)
    totalSeals += seals.length
    for (const s of seals) seen.add(s.sealer.toLowerCase())
  }

  return {
    now,
    epoch,
    unlockRound: roundForEpoch(epoch),
    sealsToday,
    totalSeals,
    uniqueSealers: seen.size,
    epochsWithSeals: epochsWithSeals.size,
    epochsSettled: history.length,
    assetsSupported: ASSETS.length,
    /** Mean Brier skill of the uninfluenced consensus. Null until anything settles. */
    crowdSkill,
    latest,
  }
}

export async function GET() {
  if (cache && Date.now() - cache.at < TTL_MS) {
    return NextResponse.json(cache.body)
  }
  const body = await compute()
  cache = { at: Date.now(), body }
  return NextResponse.json(body)
}
