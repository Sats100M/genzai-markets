import { NextRequest, NextResponse } from 'next/server'
import { settlements } from '../../../lib/settlement-store.ts'
import { trackRecords } from '../../../lib/settle.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/record?sealer=<address>&limit=<n>
 *
 * Track records across every settled epoch, ranked by Brier skill rather than
 * hit rate — hit rate is farmable by calling the obvious direction on the most
 * trending asset every day, and a proper score is not.
 *
 * `crowdSkill` is the number the entire thesis stands on: the mean skill of the
 * uninfluenced consensus. It is reported whichever way it comes out. A
 * sentiment index that only publishes its score when the score is good is
 * measuring survivorship again, which is the exact failure this product exists
 * to avoid.
 */
export async function GET(req: NextRequest) {
  const sealer = req.nextUrl.searchParams.get('sealer')
  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') ?? 50) || 50, 200)

  const history = await settlements.all()
  const board = trackRecords(history)

  const crowdSkill =
    history.length > 0 ? history.reduce((s, h) => s + h.crowdSkill, 0) / history.length : 0
  const callerSkill =
    history.length > 0 ? history.reduce((s, h) => s + h.callerSkill, 0) / history.length : 0

  const base = {
    epochsSettled: history.length,
    epochs: history.map((h) => ({
      epoch: h.epoch,
      window: h.window,
      crowdSkill: h.crowdSkill,
      callerSkill: h.callerSkill,
      outcomes: h.outcomes.map((o) => ({ asset: o.asset, movePct: o.movePct })),
    })),
    crowdSkill,
    callerSkill,
    /** Did unobserved crowd belief beat a coin, over everything on record? */
    crowdBeatsCoin: crowdSkill > 0,
    /** Did the crowd beat the average individual? The case for aggregation. */
    crowdBeatsCallers: crowdSkill > callerSkill,
  }

  if (!sealer) {
    return NextResponse.json({ ...base, leaderboard: board.slice(0, limit) })
  }

  const key = sealer.toLowerCase()
  const record = board.find((r) => r.sealer === key)
  if (!record) {
    return NextResponse.json({ ...base, record: null, rank: null, calls: [] }, { status: 200 })
  }

  return NextResponse.json({
    ...base,
    record,
    rank: board.findIndex((r) => r.sealer === key) + 1,
    of: board.length,
    calls: history.flatMap((h) =>
      h.calls
        .filter((c) => c.sealer.toLowerCase() === key)
        .map((c) => ({ epoch: h.epoch, ...c })),
    ),
  })
}
