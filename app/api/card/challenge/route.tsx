import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { cardFonts, C, CARD } from '../../../../lib/card-font.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/card/challenge?to=<handle>
 *
 * The recruitment card. Refusing to seal is itself a public answer, which is what
 * makes this the cheapest acquisition loop the product has.
 *
 * `to` is rendered verbatim as a handle, so it is stripped to the characters a
 * handle can contain and length-capped — this image gets posted at other people.
 */
export async function GET(req: NextRequest) {
  const rawTo = req.nextUrl.searchParams.get('to') ?? ''
  const to = rawTo.replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 15)
  const fonts = await cardFonts()

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          background: C.sumi, color: C.kinari, padding: '56px 64px',
          fontFamily: 'Mincho', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 92, height: 92, border: `4px solid ${C.shu}`, color: C.shu,
            fontSize: 50, fontWeight: 700, transform: 'rotate(-5deg)', marginBottom: 52,
          }}
        >封</div>

        <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, letterSpacing: 6 }}>
          SEAL IT
        </div>
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 500, color: C.kinari2, marginTop: 22, letterSpacing: 3 }}>
          OR IT DIDN&apos;T HAPPEN
        </div>

        {to ? (
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 24, color: C.shu, marginTop: 46, letterSpacing: 2 }}>
            @{to}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            marginTop: to ? 40 : 62,
          }}
        >
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 17, color: C.kinari3, letterSpacing: 1 }}>
            encrypted until 00:00 UTC · nobody can read it · nobody can stop it opening
          </div>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 19, color: C.shu, marginTop: 24, letterSpacing: 3 }}>
            genzai.markets
          </div>
        </div>
      </div>
    ),
    { ...CARD, fonts },
  )
}
