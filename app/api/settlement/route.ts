import { NextRequest, NextResponse } from 'next/server'
import { epochAt } from '../../../lib/epoch.ts'
import { store } from '../../../lib/store.ts'
import { openSeal } from '../../../lib/timelock.ts'
import type { WeightedSeal } from '../../../lib/scoring.ts'
import { isSettleable, resolveOutcomes, settleEpoch, settlementWindow } from '../../../lib/settle.ts'
import { settlements } from '../../../lib/settlement-store.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/settlement?e=<epoch>
 *
 * The verdict on an epoch: what each asset actually did over the 24 hours
 * following the reveal, how every call scored, and whether the uninfluenced
 * consensus beat a coin.
 *
 * Settles on demand the first time it is asked and caches the result, so the
 * record builds itself whether or not anyone is running the cron. It never
 * settles early: before the window closes it returns when it will close, which
 * is a fact, rather than a partial score, which would be a lie with a number
 * attached to it.
 */
export async function GET(req: NextRequest) {
  const now = Math.floor(Date.now() / 1000)
  const requested = req.nextUrl.searchParams.get('e')
  const epoch = requested ? Number(requested) : epochAt(now) - 2
  if (!Number.isInteger(epoch)) {
    return NextResponse.json({ error: 'Bad epoch.' }, { status: 400 })
  }

  const window = settlementWindow(epoch)
  const cached = await settlements.get(epoch)
  if (cached) return NextResponse.json({ settled: true, ...cached })

  if (!isSettleable(epoch, now)) {
    return NextResponse.json({
      settled: false,
      epoch,
      window,
      secondsUntilSettled: window.to - now,
      reason: 'the scoring window has not closed yet',
    })
  }

  const seals = await store.forEpoch(epoch)
  if (seals.length === 0) {
    return NextResponse.json({ settled: false, epoch, window, reason: 'no seals in that epoch' })
  }

  const opened: WeightedSeal[] = []
  for (const s of seals) {
    try {
      opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight })
    } catch {
      // Still sealed or malformed — excluded rather than guessed at.
    }
  }
  if (opened.length === 0) {
    return NextResponse.json({ settled: false, epoch, window, reason: 'nothing openable in that epoch' })
  }

  const assets = [...new Set(opened.map((o) => o.payload.asset.toUpperCase()))]
  const { outcomes, unsettleable } = await resolveOutcomes(epoch, assets)
  const result = settleEpoch(epoch, opened, outcomes, unsettleable)

  // A concurrent request may have won the race; a settlement is never rewritten.
  try {
    await settlements.put(result)
  } catch {
    const existing = await settlements.get(epoch)
    if (existing) return NextResponse.json({ settled: true, ...existing })
  }

  return NextResponse.json({ settled: true, ...result })
}
