import { NextRequest, NextResponse } from 'next/server'
import { store } from '../../../lib/store.ts'
import { epochAt, epochStatus, isRevealed, roundForEpoch, timeForRound } from '../../../lib/epoch.ts'
import { openSeal } from '../../../lib/timelock.ts'
import { buildIndex, type WeightedSeal } from '../../../lib/scoring.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/epoch?e=<epoch>&sealer=<addr>
 *
 * While an epoch is sealing this returns counts only — never contents, because
 * the contents are not readable by anyone, this server included. Once the
 * unlock round publishes it opens every seal and returns the index.
 */
export async function GET(req: NextRequest) {
  const now = Math.floor(Date.now() / 1000)
  const requested = req.nextUrl.searchParams.get('e')
  const sealer = req.nextUrl.searchParams.get('sealer')
  const epoch = requested ? Number(requested) : epochAt(now)
  if (!Number.isInteger(epoch)) {
    return NextResponse.json({ error: 'Bad epoch.' }, { status: 400 })
  }

  const seals = await store.forEpoch(epoch)
  const status = epochStatus(now)
  const revealed = isRevealed(epoch, now)

  const mine = sealer ? seals.find((s) => s.sealer.toLowerCase() === sealer.toLowerCase()) : undefined

  const base = {
    epoch,
    now,
    revealed,
    sealCount: seals.length,
    totalWeight: seals.reduce((s, x) => s + x.weight, 0),
    unlockRound: roundForEpoch(epoch),
    unlocksAt: timeForRound(roundForEpoch(epoch)),
    secondsUntilReveal: status.epoch === epoch ? status.secondsUntilReveal : 0,
    youSealed: Boolean(mine),
    yourStreak: mine?.streak ?? 0,
  }

  if (!revealed) {
    // Deliberately no contents. There are none to give.
    return NextResponse.json({ ...base, index: null, seals: null })
  }

  const opened: WeightedSeal[] = []
  const failed: string[] = []
  for (const s of seals) {
    try {
      opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight })
    } catch {
      failed.push(s.sealer)
    }
  }

  return NextResponse.json({
    ...base,
    index: buildIndex(epoch, opened),
    seals: opened.map((o, i) => ({ ...o.payload, weight: o.weight, commitment: seals[i]?.commitment })),
    unopenable: failed,
  })
}
