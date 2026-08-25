import { test } from 'node:test'
import assert from 'node:assert/strict'
import { epochRevealTime, DAY_SECONDS } from '../lib/epoch.ts'
import { movePct } from '../lib/prices.ts'
import {
  ALONE_THRESHOLD, isSettleable, settleEpoch, settlementWindow, trackRecords,
  type AssetOutcome, type EpochSettlement,
} from '../lib/settle.ts'
import type { WeightedSeal } from '../lib/scoring.ts'
import type { SealPayload } from '../lib/timelock.ts'

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) < tol, `expected ${a} ≈ ${b}`)

const mk = (
  sealer: string, asset: string, direction: 'long' | 'short',
  targetPct: number, confidence: number, weight = 1,
): WeightedSeal => ({
  weight,
  payload: { asset, direction, targetPct, confidence, epoch: 7, sealer } as SealPayload,
})

const outcome = (asset: string, movePctValue: number, epoch = 7): AssetOutcome => {
  const { from, to } = settlementWindow(epoch)
  return {
    asset, from, to,
    openPrice: 100,
    closePrice: 100 * (1 + movePctValue / 100),
    movePct: movePctValue,
    source: 'coinbase',
    staleness: 0,
  }
}

// --- the window ------------------------------------------------------------

test('window: an epoch is scored over the 24h after it reveals, not before', () => {
  const { from, to } = settlementWindow(20_686)
  assert.equal(from, epochRevealTime(20_686))
  assert.equal(to - from, DAY_SECONDS)
  // The window opens exactly when the book becomes public — never earlier, or
  // the index would be describing a move the sealers could already see.
  assert.equal(from, epochRevealTime(20_686))
})

test('window: every call in an epoch gets the identical window', () => {
  const a = settlementWindow(100)
  const b = settlementWindow(100)
  assert.deepEqual(a, b)
})

test('settleable only once the window has fully closed', () => {
  const { to } = settlementWindow(50)
  assert.equal(isSettleable(50, to - 1), false)
  assert.equal(isSettleable(50, to), true)
})

// --- refusing to guess -----------------------------------------------------

test('an asset with no resolvable price is left unscored, never assumed', () => {
  const seals = [mk('0xa', 'ETH', 'long', 5, 0.8), mk('0xb', 'GENZAI', 'long', 50, 0.9)]
  const s = settleEpoch(7, seals, [outcome('ETH', 3)], [{ asset: 'GENZAI', reason: 'too thin' }])

  assert.equal(s.calls.length, 1)
  assert.equal(s.calls[0].asset, 'ETH')
  assert.equal(s.unsettleable[0].asset, 'GENZAI')
  // The unscored call must not appear in anyone's record either.
  assert.equal(trackRecords([s]).some((r) => r.sealer === '0xb'), false)
})

// --- direction and target --------------------------------------------------

test('a long is right when the asset rose, a short when it fell', () => {
  const up = settleEpoch(7, [mk('0xa', 'ETH', 'long', 5, 0.8)], [outcome('ETH', 3)])
  assert.equal(up.calls[0].wasRight, true)

  const down = settleEpoch(7, [mk('0xa', 'ETH', 'long', 5, 0.8)], [outcome('ETH', -3)])
  assert.equal(down.calls[0].wasRight, false)

  const short = settleEpoch(7, [mk('0xa', 'ETH', 'short', -5, 0.8)], [outcome('ETH', -3)])
  assert.equal(short.calls[0].wasRight, true)
})

test('target is a separate, harder claim than direction', () => {
  // Right direction, move fell short of the stated magnitude.
  const near = settleEpoch(7, [mk('0xa', 'ETH', 'long', 10, 0.8)], [outcome('ETH', 4)])
  assert.equal(near.calls[0].wasRight, true)
  assert.equal(near.calls[0].targetHit, false)

  const hit = settleEpoch(7, [mk('0xa', 'ETH', 'long', 10, 0.8)], [outcome('ETH', 12)])
  assert.equal(hit.calls[0].targetHit, true)

  // Shorts are stated as negative targets; magnitude is compared, not sign.
  const shortHit = settleEpoch(7, [mk('0xa', 'ETH', 'short', -10, 0.8)], [outcome('ETH', -12)])
  assert.equal(shortHit.calls[0].targetHit, true)
})

test('a flat move is wrong for both sides — a direction was claimed and none arrived', () => {
  const long = settleEpoch(7, [mk('0xa', 'ETH', 'long', 5, 0.9)], [outcome('ETH', 0)])
  const short = settleEpoch(7, [mk('0xb', 'ETH', 'short', -5, 0.9)], [outcome('ETH', 0)])
  assert.equal(long.calls[0].wasRight, false)
  assert.equal(short.calls[0].wasRight, false)
})

// --- right while alone -----------------------------------------------------

test('right while alone needs both halves', () => {
  // Nine long, one short. ETH falls: the lone short is right against the crowd.
  const seals = [
    ...Array.from({ length: 9 }, (_, i) => mk(`0x${i}`, 'ETH', 'long', 5, 0.8)),
    mk('0xlone', 'ETH', 'short', -5, 0.8),
  ]
  const fell = settleEpoch(7, seals, [outcome('ETH', -4)])
  const lone = fell.calls.find((c) => c.sealer === '0xlone')!
  assert.equal(lone.wasRight, true)
  assert.ok(lone.contrarianism >= ALONE_THRESHOLD)
  assert.equal(lone.rightWhileAlone, true)

  // The consensus longs were wrong, so none of them qualify.
  assert.equal(fell.calls.filter((c) => c.rightWhileAlone).length, 1)

  // And if ETH had risen, the crowd is right but not alone.
  const rose = settleEpoch(7, seals, [outcome('ETH', 4)])
  assert.equal(rose.calls.filter((c) => c.rightWhileAlone).length, 0)
})

test('being right with the herd is not being right while alone', () => {
  const seals = Array.from({ length: 10 }, (_, i) => mk(`0x${i}`, 'ETH', 'long', 5, 0.8))
  const s = settleEpoch(7, seals, [outcome('ETH', 4)])
  assert.ok(s.calls.every((c) => c.wasRight))
  assert.ok(s.calls.every((c) => !c.rightWhileAlone))
})

// --- the crowd as a forecaster ---------------------------------------------

test('crowd is scored on its aggregate probability, by the same proper rule', () => {
  // Eight of ten long => the crowd stated an 80% chance of a rise.
  const seals = [
    ...Array.from({ length: 8 }, (_, i) => mk(`0x${i}`, 'ETH', 'long', 5, 0.7)),
    ...Array.from({ length: 2 }, (_, i) => mk(`0xs${i}`, 'ETH', 'short', -5, 0.7)),
  ]
  const right = settleEpoch(7, seals, [outcome('ETH', 3)])
  close(right.crowd[0].pUp, 0.8)
  close(right.crowd[0].skill, 1 - 0.04 / 0.25)
  assert.ok(right.crowdSkill > 0, 'a confident, correct crowd beats a coin')

  const wrong = settleEpoch(7, seals, [outcome('ETH', -3)])
  assert.ok(wrong.crowdSkill < 0, 'a confident, wrong crowd loses to a coin')
})

test('a perfectly divided crowd scores exactly zero — it said nothing', () => {
  const seals = [
    ...Array.from({ length: 5 }, (_, i) => mk(`0x${i}`, 'ETH', 'long', 5, 0.7)),
    ...Array.from({ length: 5 }, (_, i) => mk(`0xs${i}`, 'ETH', 'short', -5, 0.7)),
  ]
  const s = settleEpoch(7, seals, [outcome('ETH', 3)])
  close(s.crowd[0].pUp, 0.5)
  close(s.crowd[0].skill, 0)
})

// --- track records ---------------------------------------------------------

test('the leaderboard ranks by skill, so hedging cannot climb it', () => {
  const hedger = mk('0xhedge', 'ETH', 'long', 1, 0.5)
  const caller = mk('0xcall', 'ETH', 'long', 8, 0.9)
  const s = settleEpoch(7, [hedger, caller], [outcome('ETH', 5)])

  const board = trackRecords([s])
  assert.equal(board[0].sealer, '0xcall')
  // Both were "right" — hit rate cannot separate them, a proper score can.
  assert.equal(board[0].hitRate, board[1].hitRate)
  assert.ok(board[0].skill > board[1].skill)
})

test('spraying confident calls scores negative overall', () => {
  // Twenty confident calls, half of them wrong: the classic screenshot farm.
  const settled: EpochSettlement[] = []
  for (let i = 0; i < 20; i++) {
    settled.push(
      settleEpoch(i, [mk('0xspray', 'ETH', 'long', 20, 0.9)], [outcome('ETH', i % 2 === 0 ? 5 : -5, i)]),
    )
  }
  const record = trackRecords(settled)[0]
  assert.equal(record.calls, 20)
  assert.equal(record.hitRate, 0.5)
  assert.ok(record.skill < 0, `expected negative skill, got ${record.skill}`)
})

test('records accumulate across epochs for the same sealer', () => {
  const a = settleEpoch(1, [mk('0xa', 'ETH', 'long', 5, 0.8)], [outcome('ETH', 3, 1)])
  const b = settleEpoch(2, [mk('0xa', 'BTC', 'short', -5, 0.7)], [outcome('BTC', -2, 2)])
  const record = trackRecords([a, b])[0]
  assert.equal(record.sealer, '0xa')
  assert.equal(record.calls, 2)
  assert.equal(record.right, 2)
})

// --- price arithmetic ------------------------------------------------------

test('movePct is signed and relative to the open', () => {
  close(movePct(100, 110), 10)
  close(movePct(100, 90), -10)
  close(movePct(0, 50), 0, 1e-12) // no open price means no measurable move
})
