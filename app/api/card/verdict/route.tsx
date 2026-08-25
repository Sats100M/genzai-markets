import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { cardFonts, C, CARD } from '../../../../lib/card-font.ts'
import { settlements } from '../../../../lib/settlement-store.ts'
import { isSettleable, settlementWindow, trackRecords } from '../../../../lib/settle.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/card/verdict?e=<epoch>&sealer=<address>
 *
 * The receipt with the answer on it.
 *
 * The reveal card proves a call was written before the fact. This one proves it
 * was *right* before the fact — and, in the line that people actually want,
 * right while the crowd went the other way. Being right is common. Being right
 * alone, on a claim nobody could edit afterwards, is the only version of it
 * that cannot be faked, and it is the artifact this whole product exists to
 * hand somebody at 00:00 UTC.
 *
 * It renders only from a settled epoch. A verdict that could be issued before
 * the window closed would be a prediction about a prediction.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const epoch = Number(sp.get('e'))
  const sealer = sp.get('sealer') ?? ''
  const now = Math.floor(Date.now() / 1000)

  if (!Number.isInteger(epoch) || !sealer) {
    return new Response('epoch and sealer required', { status: 400 })
  }
  if (!isSettleable(epoch, now)) {
    const { to } = settlementWindow(epoch)
    return new Response(`that epoch settles in ${Math.ceil((to - now) / 3600)}h`, { status: 425 })
  }

  const settlement = await settlements.get(epoch)
  if (!settlement) return new Response('that epoch has not been settled yet', { status: 409 })

  const call = settlement.calls.find((c) => c.sealer.toLowerCase() === sealer.toLowerCase())
  if (!call) {
    return new Response('no scored call for that address in that epoch', { status: 404 })
  }

  const record = trackRecords(await settlements.all()).find(
    (r) => r.sealer === sealer.toLowerCase(),
  )

  const verdictColor = call.wasRight ? C.ai : C.shuBright
  const disagreed = Math.round(call.contrarianism * 100)
  const fonts = await cardFonts(call.rightWhileAlone ? '孤' : '')

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          background: C.sumi, color: C.kinari, padding: '56px 64px', fontFamily: 'Mincho',
        }}
      >
        {/* masthead */}
        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 46, height: 46, border: `3px solid ${C.shu}`, color: C.shu,
              fontSize: 25, fontWeight: 700, transform: 'rotate(-5deg)',
            }}
          >封</div>
          <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6, marginLeft: 22, fontWeight: 500 }}>
            GENZAI
          </div>
          <div style={{ display: 'flex', marginLeft: 'auto', fontFamily: 'Mono', fontSize: 17, color: C.kinari3, letterSpacing: 3 }}>
            EPOCH {epoch} · SETTLED
          </div>
        </div>

        {/* the verdict */}
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 15, color: C.kinari4, letterSpacing: 6, marginBottom: 22 }}>
            {call.rightWhileAlone ? 'RIGHT · AND ALONE' : call.wasRight ? 'RIGHT' : 'WRONG'}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <div style={{ display: 'flex', fontSize: 66, fontWeight: 700, color: verdictColor, letterSpacing: 2 }}>
              {call.direction === 'long' ? 'LONG' : 'SHORT'}
            </div>
            <div style={{ display: 'flex', fontSize: 66, fontWeight: 700, marginLeft: 28, letterSpacing: 4 }}>
              {call.asset}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 30, marginLeft: 28, color: C.kinari3 }}>
              called {call.targetPct > 0 ? '+' : ''}{call.targetPct}%
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 26 }}>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 22, color: C.kinari2, letterSpacing: 2 }}>
              settled
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 52, marginLeft: 20, color: verdictColor }}>
              {call.movePct >= 0 ? '+' : ''}{call.movePct.toFixed(2)}%
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 20, marginLeft: 26, color: C.kinari3, letterSpacing: 1 }}>
              over the 24h after the reveal
            </div>
          </div>

          {call.rightWhileAlone ? (
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 28 }}>
              <div style={{ display: 'flex', fontSize: 40, color: C.shu, marginRight: 20 }}>孤</div>
              <div style={{ display: 'flex', fontSize: 30, color: C.kinari, fontWeight: 500 }}>
                {disagreed}% of the crowd went the other way. They were sealed too.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 20, color: C.kinari2, marginTop: 26, letterSpacing: 1 }}>
              {disagreed}% of the crowd disagreed · confidence {Math.round(call.confidence * 100)}%
            </div>
          )}
        </div>

        {/* footer */}
        <div
          style={{
            display: 'flex', alignItems: 'flex-end', width: '100%',
            marginTop: 'auto', paddingTop: 26, borderTop: `1px solid ${C.rule}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 16, color: C.kinari3, letterSpacing: 1 }}>
              brier skill {call.skill >= 0 ? '+' : ''}{call.skill.toFixed(2)}
              {record ? ` · ${record.right}/${record.calls} on record · skill ${record.skill >= 0 ? '+' : ''}${record.skill.toFixed(2)}` : ''}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 14, color: C.kinari4, marginTop: 10 }}>
              sealed before the fact · opened by the beacon · scored on public prints
            </div>
          </div>
          <div style={{ display: 'flex', marginLeft: 'auto', fontFamily: 'Mono', fontSize: 17, color: C.shu, letterSpacing: 2 }}>
            genzai.markets
          </div>
        </div>
      </div>
    ),
    { ...CARD, fonts },
  )
}
