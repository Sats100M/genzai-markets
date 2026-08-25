import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { store } from '../../../../lib/store.ts'
import { isRevealed } from '../../../../lib/epoch.ts'
import { openSeal } from '../../../../lib/timelock.ts'
import { buildIndex, contrarianism, type WeightedSeal } from '../../../../lib/scoring.ts'
import { cardFonts, C, CARD } from '../../../../lib/card-font.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/card/reveal?e=<epoch>&sealer=<address>
 *
 * The receipt. This is the artifact the whole distribution plan runs on, so it
 * only ever renders a call the beacon has actually opened — a card for a sealed
 * epoch would leak the very thing the product promises to keep shut.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const epoch = Number(sp.get('e'))
  const sealer = sp.get('sealer') ?? ''
  const now = Math.floor(Date.now() / 1000)

  if (!Number.isInteger(epoch) || !sealer) {
    return new Response('epoch and sealer required', { status: 400 })
  }
  if (!isRevealed(epoch, now)) {
    return new Response('that epoch has not opened yet', { status: 425 })
  }

  const seals = await store.forEpoch(epoch)
  const mine = seals.find((s) => s.sealer.toLowerCase() === sealer.toLowerCase())
  if (!mine) return new Response('no seal for that address in that epoch', { status: 404 })

  const payload = await openSeal(mine.ciphertext)

  // Rebuild the epoch so the card can show where this call stood against the crowd.
  const opened: WeightedSeal[] = []
  for (const s of seals) {
    try { opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight }) } catch { /* still sealed */ }
  }
  const consensus = buildIndex(epoch, opened).assets.find(
    (a) => a.asset === payload.asset.toUpperCase(),
  )
  const alone = consensus ? contrarianism({ payload, weight: mine.weight }, consensus) : 0
  const sameSide = consensus
    ? opened.filter((o) => o.payload.asset.toUpperCase() === payload.asset.toUpperCase()
        && o.payload.direction === payload.direction).length
    : 1

  const isLong = payload.direction === 'long'
  const dirColor = isLong ? C.ai : C.shuBright
  const fonts = await cardFonts(payload.note ?? '')

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          background: C.sumi, color: C.kinari, padding: '56px 64px',
          fontFamily: 'Mincho',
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
            EPOCH {epoch}
          </div>
        </div>

        {/* the call */}
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 15, color: C.kinari4, letterSpacing: 6, marginBottom: 22 }}>
            SEALED · OPENED 00:00 UTC · UNCHANGED
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, color: dirColor, letterSpacing: 2 }}>
              {isLong ? 'LONG' : 'SHORT'}
            </div>
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, marginLeft: 30, letterSpacing: 4 }}>
              {payload.asset.toUpperCase()}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 60, marginLeft: 30, color: dirColor }}>
              {payload.targetPct > 0 ? '+' : ''}{payload.targetPct}%
            </div>
          </div>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 20, color: C.kinari2, marginTop: 20, letterSpacing: 2 }}>
            confidence {Math.round(payload.confidence * 100)}%
          </div>
          {payload.note ? (
            <div style={{ display: 'flex', fontSize: 27, color: C.kinari2, marginTop: 26, fontWeight: 500 }}>
              “{payload.note}”
            </div>
          ) : null}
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
              {consensus
                ? `${sameSide} of ${consensus.seals} went this way · ${Math.round(alone * 100)}% of the crowd disagreed`
                : 'no crowd comparison for this asset'}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 14, color: C.kinari4, marginTop: 10 }}>
              {mine.commitment.slice(0, 26)}… · verified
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
