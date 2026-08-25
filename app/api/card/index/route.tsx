import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { store } from '../../../../lib/store.ts'
import { epochAt, isRevealed } from '../../../../lib/epoch.ts'
import { openSeal } from '../../../../lib/timelock.ts'
import { buildIndex, type WeightedSeal } from '../../../../lib/scoring.ts'
import { cardFonts, C, CARD } from '../../../../lib/card-font.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/card/index?e=<epoch>
 *
 * The daily crowd card — the 00:00 UTC post. Refuses to render a sealed epoch:
 * publishing aggregate contents early would break the same promise as leaking one.
 */
export async function GET(req: NextRequest) {
  const now = Math.floor(Date.now() / 1000)
  const raw = req.nextUrl.searchParams.get('e')
  const epoch = raw ? Number(raw) : epochAt(now) - 1
  if (!Number.isInteger(epoch)) return new Response('bad epoch', { status: 400 })
  if (!isRevealed(epoch, now)) return new Response('that epoch has not opened yet', { status: 425 })

  const seals = await store.forEpoch(epoch)
  const opened: WeightedSeal[] = []
  for (const s of seals) {
    try { opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight }) } catch { /* skip */ }
  }
  const index = buildIndex(epoch, opened)
  const rows = index.assets.slice(0, 4)
  const fonts = await cardFonts()

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          background: C.sumi, color: C.kinari, padding: '52px 64px', fontFamily: 'Mincho',
        }}
      >
        {/* masthead */}
        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 42, height: 42, border: `3px solid ${C.shu}`, color: C.shu,
              fontSize: 23, fontWeight: 700, transform: 'rotate(-5deg)',
            }}
          >封</div>
          <div style={{ display: 'flex', fontSize: 21, letterSpacing: 6, marginLeft: 20, fontWeight: 500 }}>
            GENZAI
          </div>
          <div style={{ display: 'flex', marginLeft: 'auto', fontFamily: 'Mono', fontSize: 16, color: C.kinari3, letterSpacing: 3 }}>
            EPOCH {epoch}
          </div>
        </div>

        {/* title */}
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26 }}>
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>
            THE INDEX
          </div>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 16, color: C.kinari3, marginTop: 10, letterSpacing: 1 }}>
            {index.totalSeals.toLocaleString()} {index.totalSeals === 1 ? 'seal' : 'seals'}
            {' · opened at the same instant · nobody saw anyone'}
          </div>
        </div>

        {/*
          Rows take the remaining height via flex:1. Using marginTop:'auto' here
          as well as on the footer gave two competing auto margins, which Satori
          resolved by overlapping this block with the subtitle above it.
        */}
        <div
          style={{
            display: 'flex', flexDirection: 'column', width: '100%',
            flex: 1, justifyContent: 'center', paddingTop: 22, paddingBottom: 10,
          }}
        >
          {rows.length === 0 ? (
            <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 20, color: C.kinari4 }}>
              no seals for this epoch
            </div>
          ) : rows.map((a, i) => (
            <div
              key={a.asset}
              style={{
                display: 'flex', flexDirection: 'column', width: '100%',
                marginBottom: i === rows.length - 1 ? 0 : 22,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', width: '100%' }}>
                <div style={{ display: 'flex', fontSize: 27, fontWeight: 700, letterSpacing: 4, width: 200 }}>
                  {a.asset}
                </div>
                <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 19, color: C.kinari2 }}>
                  {Math.round(a.longShare * 100)}% long
                </div>
                <div style={{ display: 'flex', marginLeft: 'auto', fontFamily: 'Mono', fontSize: 14, color: C.kinari4, letterSpacing: 1 }}>
                  division {a.division.toFixed(2)} · {a.seals} {a.seals === 1 ? 'seal' : 'seals'}
                </div>
              </div>
              {/* long/short split bar */}
              <div style={{ display: 'flex', width: '100%', height: 6, marginTop: 10, background: C.shu }}>
                <div style={{ display: 'flex', width: `${a.longShare * 100}%`, height: '100%', background: C.ai }} />
              </div>
            </div>
          ))}
        </div>

        {/* footer */}
        <div
          style={{
            display: 'flex', alignItems: 'center', width: '100%',
            paddingTop: 22, borderTop: `1px solid ${C.rule}`,
          }}
        >
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 15, color: C.kinari4, letterSpacing: 1 }}>
            indigo long · vermillion short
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
