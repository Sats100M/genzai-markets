import { NextRequest, NextResponse } from 'next/server'
import { isAddress } from 'viem'
import { store, nextStreak } from '../../../lib/store.ts'
import { epochAt } from '../../../lib/epoch.ts'
import { verifySeal } from '../../../lib/verify.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/seal  { sealer, ciphertext, signature }
 *
 * Accepts an already-encrypted seal. The plaintext never reaches this server:
 * timelock encryption happens on the client, so there is no point at which
 * anyone here could read a call before the beacon opens it.
 *
 * `signature` is required and is what makes the track record mean anything —
 * without it this endpoint would accept a seal attributed to any address, and
 * a Brier score a stranger can write into is not a reputation. See lib/verify.
 */
export async function POST(req: NextRequest) {
  let body: { sealer?: string; ciphertext?: string; signature?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 })
  }

  const { sealer, ciphertext, signature } = body
  if (!sealer || !isAddress(sealer)) {
    return NextResponse.json({ error: 'A valid sealer address is required.' }, { status: 400 })
  }
  if (!ciphertext || typeof ciphertext !== 'string') {
    return NextResponse.json({ error: 'Missing ciphertext.' }, { status: 400 })
  }
  if (!ciphertext.startsWith('-----BEGIN AGE ENCRYPTED FILE-----')) {
    return NextResponse.json({ error: 'Seal must be timelock-encrypted before submission.' }, { status: 400 })
  }
  if (ciphertext.length > 8192) {
    return NextResponse.json({ error: 'Ciphertext too large.' }, { status: 400 })
  }

  const epoch = epochAt(Math.floor(Date.now() / 1000))

  // Proves the caller controls `sealer`, and binds the seal to this epoch and
  // this exact ciphertext. Checked before any store work so a forged submission
  // costs nothing to reject.
  const auth = await verifySeal({ sealer, epoch, ciphertext, signature: signature ?? '' })
  if (!auth.ok) {
    return NextResponse.json({ error: auth.reason }, { status: 401 })
  }

  if (await store.hasSealed(epoch, sealer)) {
    return NextResponse.json({ error: 'You have already sealed today. Come back after the reveal.' }, { status: 409 })
  }

  const last = await store.lastEpochOf(sealer)
  const streak = nextStreak(last, epoch, await store.streakOf(sealer))

  try {
    await store.add({
      epoch,
      sealer,
      ciphertext,
      commitment: auth.commitment,
      weight: 1,
      streak,
      sealedAt: Math.floor(Date.now() / 1000),
    })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 409 })
  }

  return NextResponse.json({ ok: true, epoch, streak })
}
