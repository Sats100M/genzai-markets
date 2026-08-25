/**
 * Live proof that a seal cannot be opened before its round publishes.
 *
 * This is the load-bearing claim of the entire product, so it is demonstrated
 * against the real beacon rather than asserted.
 */
import { sealForRound, openSeal, isOpenable, type SealPayload } from '../lib/timelock.ts'
import { DRAND_GENESIS, DRAND_PERIOD, roundForTime, timeForRound } from '../lib/epoch.ts'

const now = () => Math.floor(Date.now() / 1000)

const payload: SealPayload = {
  asset: 'ETH',
  direction: 'short',
  targetPct: -12,
  confidence: 0.8,
  note: 'if this is readable before the round lands, the product does not work',
  epoch: 20_324,
  sealer: '0xBF10Dce9775ed5Eae22789638DA56C33b6c34633',
}

const UNLOCK_IN = 15 // seconds
const target = now() + UNLOCK_IN
const round = roundForTime(target)

console.log('drand quicknet · genesis', DRAND_GENESIS, '· period', DRAND_PERIOD + 's')
console.log(`sealing to round ${round}, which publishes at ${new Date(timeForRound(round) * 1000).toISOString()}`)
console.log(`that is ~${timeForRound(round) - now()}s from now\n`)

const ciphertext = await sealForRound(payload, round)
console.log(`ciphertext: ${ciphertext.length} bytes, age-armored`)
console.log(ciphertext.split('\n').slice(0, 3).join('\n') + '\n...\n')

// Probe repeatedly across the unlock boundary.
let firstOpenAt: number | undefined
const deadline = timeForRound(round) + 30

while (now() < deadline) {
  const t = now()
  const open = await isOpenable(ciphertext)
  const rel = t - timeForRound(round)
  const mark = open ? 'OPEN  ' : 'sealed'
  console.log(`  t=${rel >= 0 ? '+' : ''}${rel}s  ${mark}`)
  if (open) { firstOpenAt = t; break }
  await new Promise((r) => setTimeout(r, 3000))
}

console.log()
if (firstOpenAt === undefined) {
  console.log('FAIL: never became openable within the window')
  process.exit(1)
}

const early = firstOpenAt < timeForRound(round)
console.log(`first opened at t=${firstOpenAt - timeForRound(round)}s relative to the round`)
if (early) {
  console.log('FAIL: seal opened BEFORE its round published — timelock is not holding')
  process.exit(1)
}

const opened = await openSeal(ciphertext)
console.log('decrypted payload:', JSON.stringify(opened))
const matches = opened.asset === payload.asset && opened.targetPct === payload.targetPct && opened.note === payload.note
console.log(matches ? '\nPASS: unopenable before the round, exact round-trip after.' : '\nFAIL: payload did not round-trip')
process.exit(matches ? 0 : 1)
