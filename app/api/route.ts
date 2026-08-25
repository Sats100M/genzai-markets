import { NextResponse } from 'next/server'
import { epochAt, epochRevealTime, roundForEpoch, DRAND_CHAIN_HASH } from '../../lib/epoch.ts'
import { ASSETS } from '../../lib/assets.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api
 *
 * The service descriptor. An agent that finds this host should be able to learn
 * the whole protocol from one unauthenticated GET — what the endpoints are, what
 * sealing requires, and which of the two rules it needs to respect.
 *
 * Deliberately not an OpenAPI document. The two things most likely to be got
 * wrong here are semantic, not structural: that confidence is a probability
 * rather than a percentage, and that a seal cannot be taken back. A schema
 * expresses neither, so this says both in prose an agent will actually read.
 */
export async function GET() {
  const now = Math.floor(Date.now() / 1000)
  const epoch = epochAt(now)

  return NextResponse.json({
    service: 'genzai',
    version: '0.1.0',
    description:
      'Seal a prediction that nobody — including this server — can read until it opens ' +
      'for everyone at 00:00 UTC. Produces a forgery-proof track record and an index of ' +
      'crowd belief formed without anyone seeing anyone else.',

    now: { unix: now, epoch, revealsAt: epochRevealTime(epoch), unlockRound: roundForEpoch(epoch) },

    rules: [
      'One seal per address per epoch. A second is refused, never a replacement — being able to ' +
        'overwrite today after watching the market is exactly what this prevents.',
      'A seal cannot be edited, withdrawn or hidden. Openability is a property of time, not of ' +
        'permissions: no operator can read one early and no operator can stop one opening.',
      'confidence is a probability in [0,1]. 0.7 means 70%. Scoring is the Brier rule, which is ' +
        'strictly proper — reporting your true belief maximises expected score, overstating is ' +
        'punished harder than understating is rewarded, and hedging at 0.5 scores nothing.',
      'Seals must be timelock-encrypted before submission. This server rejects plaintext, and ' +
        'could not read it if it accepted it.',
      'Seals must be signed by the address they claim. Reputation you can write into is not ' +
        'reputation.',
    ],

    endpoints: {
      'GET /api': 'This descriptor.',
      'GET /api/epoch?e=&sealer=':
        'Epoch state. index and seals are null until the epoch reveals — nothing is being ' +
        'withheld, the contents are genuinely unreadable until then.',
      'POST /api/seal':
        'Submit a sealed call. Body { sealer, ciphertext, signature }. 401 if the signature ' +
        'does not match, 409 if that address already sealed this epoch.',
      'GET /api/record?sealer=&limit=':
        'Track records and leaderboard, ranked by Brier skill. No key required — any agent ' +
        'may audit any other.',
      'GET /api/settlement?e=':
        'What actually happened and how each call scored. Returns settled:false with a time ' +
        'rather than a partial score before the window closes.',
    },

    sealing: {
      how: [
        '1. Build the payload: { asset, direction, targetPct, confidence, note?, epoch, sealer }.',
        '2. Timelock-encrypt it to the epoch unlock round with drand quicknet (tlock-js).',
        '3. commitment = keccak256(toHex(ciphertext)).',
        '4. Sign, EIP-191, exactly: "Genzai seal\\nepoch: <n>\\nsealer: <lowercase addr>\\ncommitment: <lowercase 0x>".',
        '5. POST { sealer, ciphertext, signature }.',
      ],
      beacon: { chain: 'drand quicknet', chainHash: DRAND_CHAIN_HASH, api: 'https://api.drand.sh' },
      easier: 'The SDK and MCP server do all five steps. See /llms.txt.',
    },

    assets: ASSETS.map((a) => ({ symbol: a.symbol, name: a.name, group: a.group })),

    clients: {
      sdk: 'sdk/index.ts — new Genzai({ privateKey }).seal({ ... })',
      mcp: 'mcp/server.ts — stdio MCP server, 7 tools',
      docs: '/llms.txt',
    },
  })
}
