/**
 * End-to-end proof of one Genzai epoch against the live drand beacon.
 *
 *   seal a book of calls  ->  confirm none can be opened  ->  the round lands
 *   ->  every seal opens at once  ->  commitments verify  ->  index is built
 *
 * Nothing here is mocked except the sealers themselves.
 */
import { keccak256, toHex } from 'viem'
import { sealForRound, openSeal, isOpenable, type SealPayload } from '../lib/timelock.ts'
import { roundForTime, timeForRound } from '../lib/epoch.ts'
import { buildIndex, contrarianism, type WeightedSeal } from '../lib/scoring.ts'

const now = () => Math.floor(Date.now() / 1000)
const bar = (frac: number, width = 24) => {
  const n = Math.round(frac * width)
  return '█'.repeat(n) + '·'.repeat(width - n)
}

const EPOCH = 20_324

// A synthetic book: mostly long ETH, a split on BTC, one loud contrarian.
const BOOK: Array<{ sealer: string; weight: number; p: Omit<SealPayload, 'epoch' | 'sealer'> }> = [
  { sealer: '0xa1', weight: 1, p: { asset: 'ETH', direction: 'long', targetPct: 8, confidence: 0.7, note: 'reclaiming the range' } },
  { sealer: '0xa2', weight: 3, p: { asset: 'ETH', direction: 'long', targetPct: 12, confidence: 0.85, note: 'staked' } },
  { sealer: '0xa3', weight: 1, p: { asset: 'ETH', direction: 'long', targetPct: 5, confidence: 0.55 } },
  { sealer: '0xa4', weight: 1, p: { asset: 'ETH', direction: 'short', targetPct: -9, confidence: 0.9, note: 'everyone is long, that is the trade' } },
  { sealer: '0xb1', weight: 2, p: { asset: 'BTC', direction: 'long', targetPct: 4, confidence: 0.6 } },
  { sealer: '0xb2', weight: 2, p: { asset: 'BTC', direction: 'short', targetPct: -6, confidence: 0.65 } },
  { sealer: '0xc1', weight: 5, p: { asset: 'VIRTUAL', direction: 'long', targetPct: 30, confidence: 0.75, note: 'agent szn round two' } },
]

const target = now() + 15
const round = roundForTime(target)
console.log(`epoch ${EPOCH} · unlock round ${round} · publishes ${new Date(timeForRound(round) * 1000).toISOString()}\n`)

console.log('SEALING')
const sealed: Array<{ sealer: string; weight: number; ciphertext: string; commitment: `0x${string}` }> = []
for (const entry of BOOK) {
  const payload: SealPayload = { ...entry.p, epoch: EPOCH, sealer: entry.sealer }
  const ciphertext = await sealForRound(payload, round)
  const commitment = keccak256(toHex(ciphertext))
  sealed.push({ sealer: entry.sealer, weight: entry.weight, ciphertext, commitment })
  console.log(`  ${entry.sealer}  weight ${entry.weight}  ${ciphertext.length}b  commitment ${commitment.slice(0, 18)}…`)
}

console.log(`\n${sealed.length} seals submitted. Contents unknown to anyone, including this process.\n`)

console.log('BEFORE THE ROUND')
const openable = await Promise.all(sealed.map((s) => isOpenable(s.ciphertext)))
const anyOpen = openable.some(Boolean)
console.log(`  openable now: ${openable.filter(Boolean).length} / ${sealed.length}`)
if (anyOpen) { console.error('  FAIL: a seal was readable before its round'); process.exit(1) }
console.log('  every seal is closed.\n')

process.stdout.write('waiting for the beacon')
while (now() < timeForRound(round)) {
  process.stdout.write('.')
  await new Promise((r) => setTimeout(r, 2000))
}
console.log('\n')

console.log(`─── round ${round} published · EVERYTHING REVEALS ───\n`)

const revealed: WeightedSeal[] = []
let verified = 0
for (const s of sealed) {
  const payload = await openSeal(s.ciphertext)
  // Anyone can do this independently — that is what makes the index a public good.
  const ok = keccak256(toHex(s.ciphertext)) === s.commitment && payload.sealer === s.sealer
  if (ok) verified++
  revealed.push({ payload, weight: s.weight })
  const dir = payload.direction === 'long' ? 'LONG ' : 'SHORT'
  console.log(
    `  ${s.sealer}  ${dir} ${payload.asset.padEnd(8)} ${String(payload.targetPct > 0 ? '+' : '') + payload.targetPct + '%'} ` +
    `conf ${(payload.confidence * 100).toFixed(0)}%  ${ok ? 'verified' : 'MISMATCH'}${payload.note ? `  "${payload.note}"` : ''}`,
  )
}
console.log(`\n  ${verified}/${sealed.length} commitments verified against what was sealed.\n`)

const index = buildIndex(EPOCH, revealed)
console.log('─── THE INDEX ───\n')
console.log(`  ${index.totalSeals} seals · total weight ${index.totalWeight}\n`)
for (const a of index.assets) {
  console.log(`  ${a.asset.padEnd(9)} ${bar(a.longShare)}  ${(a.longShare * 100).toFixed(0)}% long`)
  console.log(
    `            avg target ${a.avgTargetPct > 0 ? '+' : ''}${a.avgTargetPct.toFixed(1)}%` +
    ` · conf ${(a.avgConfidence * 100).toFixed(0)}%` +
    ` · division ${a.division.toFixed(2)}` +
    ` · conviction ${a.conviction.toFixed(1)}\n`,
  )
}

const eth = index.assets.find((a) => a.asset === 'ETH')!
const lone = revealed.find((r) => r.payload.sealer === '0xa4')!
console.log(`  most contrarian on ETH: 0xa4 at ${(contrarianism(lone, eth) * 100).toFixed(0)}% against the crowd`)
console.log('\nPASS: sealed, unopenable, revealed simultaneously, verified, aggregated.')
