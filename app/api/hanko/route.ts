import { NextRequest } from 'next/server'
import { hankoSvg } from '../../../lib/hanko.ts'

export const runtime = 'nodejs'

/**
 * GET /api/hanko?addr=0x..&calls=&streak=&skill=&founding=
 *
 * Renders a seal as SVG. Same renderer the preview page and token metadata use,
 * so what a holder sees on the site is what the token is.
 *
 * Every parameter except `addr` describes a record, which means this endpoint
 * will happily draw a seal nobody has earned. That is fine for a preview and
 * would not be fine as a source of truth: anything minted reads its record from
 * settlement, never from a query string.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const addr = q.get('addr') ?? '0x0000000000000000000000000000000000000000'
  const founding = q.get('founding')

  const svg = hankoSvg({
    address: addr,
    size: Math.min(1200, Math.max(64, Number(q.get('size') ?? 300) || 300)),
    founding: founding === null ? undefined : Number(founding) || 1,
    record: {
      calls: Number(q.get('calls') ?? 0) || 0,
      streak: Number(q.get('streak') ?? 0) || 0,
      skill: Number(q.get('skill') ?? 0) || 0,
    },
  })

  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=60',
    },
  })
}
