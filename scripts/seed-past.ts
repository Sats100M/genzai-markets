/**
 * Seed a already-revealed epoch so the reveal and index cards can be verified
 * without waiting for midnight. Encrypts to that epoch's real drand round, which
 * has already published — so these open immediately, exactly as they would have.
 */
import { keccak256, toHex } from 'viem'
import { sealForEpoch } from '../lib/timelock.ts'
import { epochAt, isRevealed, roundForEpoch } from '../lib/epoch.ts'
import { fileStore } from '../lib/store.ts'

const now = Math.floor(Date.now() / 1000)
const epoch = epochAt(now) - 2 // comfortably past its reveal

if (!isRevealed(epoch, now)) {
  console.error(`epoch ${epoch} has not revealed — refusing to seed`)
  process.exit(1)
}
console.log(`seeding epoch ${epoch} (unlock round ${roundForEpoch(epoch)}, already published)\n`)

const BOOK = [
  ['0x1111111111111111111111111111111111111111', 'ETH', 'long', 9, 0.75, 3, 'range reclaim, funding still negative'],
  ['0x2222222222222222222222222222222222222222', 'ETH', 'long', 14, 0.9, 1, ''],
  ['0x3333333333333333333333333333333333333333', 'ETH', 'long', 6, 0.6, 2, ''],
  ['0x4444444444444444444444444444444444444444', 'ETH', 'long', 11, 0.8, 1, ''],
  ['0x5555555555555555555555555555555555555555', 'ETH', 'short', -12, 0.85, 1, 'everyone is long. that is the trade.'],
  ['0x6666666666666666666666666666666666666666', 'BTC', 'long', 5, 0.65, 2, ''],
  ['0x7777777777777777777777777777777777777777', 'BTC', 'short', -7, 0.7, 2, ''],
  ['0x8888888888888888888888888888888888888888', 'SOL', 'long', 18, 0.7, 1, ''],
  ['0x9999999999999999999999999999999999999999', 'SOL', 'long', 22, 0.8, 1, ''],
  ['0xaaaa111111111111111111111111111111111111', 'SOL', 'short', -9, 0.6, 1, ''],
  ['0xbbbb111111111111111111111111111111111111', 'GENZAI', 'long', 55, 0.8, 1, '現在'],
] as const

for (const [sealer, asset, direction, targetPct, confidence, weight, note] of BOOK) {
  const ciphertext = await sealForEpoch(
    { asset, direction: direction as 'long' | 'short', targetPct, confidence, note: note || undefined, epoch, sealer },
    epoch,
  )
  try {
    await fileStore.add({
      epoch, sealer, ciphertext,
      commitment: keccak256(toHex(ciphertext)),
      weight, streak: 1, sealedAt: epoch * 86_400 + 3_600,
    })
    console.log(`  ${sealer.slice(0, 10)}…  ${direction.padEnd(5)} ${asset.padEnd(7)} ${targetPct > 0 ? '+' : ''}${targetPct}%  w${weight}`)
  } catch (e) {
    console.log(`  ${sealer.slice(0, 10)}…  skipped (${(e as Error).message})`)
  }
}

console.log(`\ndone. cards:`)
console.log(`  /api/card/index?e=${epoch}`)
console.log(`  /api/card/reveal?e=${epoch}&sealer=0x5555555555555555555555555555555555555555`)
