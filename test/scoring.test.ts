import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  brier, brierSkill, trackRecord, buildIndex, wasRight, contrarianism, clamp01,
  type WeightedSeal,
} from '../lib/scoring.ts'
import type { SealPayload } from '../lib/timelock.ts'

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) < tol, `expected ${a} ≈ ${b}`)

const mk = (
  asset: string, direction: 'long' | 'short', targetPct: number, confidence: number, weight = 1,
): WeightedSeal => ({
  weight,
  payload: { asset, direction, targetPct, confidence, epoch: 1, sealer: '0x0' } as SealPayload,
})

test('brier: confident and right is perfect', () => {
  close(brier(1, true), 0)
  close(brierSkill(1, true), 1)
})

test('brier: confident and wrong is maximally bad', () => {
  close(brier(1, false), 1)
  close(brierSkill(1, false), -3)
})

test('brier: a coin flip scores exactly zero skill', () => {
  close(brier(0.5, true), 0.25)
  close(brier(0.5, false), 0.25)
  close(brierSkill(0.5, true), 0)
  close(brierSkill(0.5, false), 0)
})

test('hedging cannot beat honesty — the proper-rule property', () => {
  // A forecaster who truly believes p=0.8 does best by reporting 0.8.
  const expected = (reported: number, truth: number) =>
    truth * brierSkill(reported, true) + (1 - truth) * brierSkill(reported, false)
  const truth = 0.8
  const honest = expected(0.8, truth)
  for (const lie of [0, 0.2, 0.5, 0.6, 0.7, 0.9, 1]) {
    assert.ok(honest >= expected(lie, truth) - 1e-12, `reporting ${lie} beat honesty`)
  }
})

test('always reporting 50% yields a zero track record, never a positive one', () => {
  const calls = Array.from({ length: 50 }, (_, i) => ({ confidence: 0.5, wasRight: i % 2 === 0 }))
  close(trackRecord(calls), 0)
})

test('spraying random confident calls nets out negative, not positive', () => {
  // 1000 coin-flip calls at 90% confidence: half right, half wrong.
  const calls = Array.from({ length: 1000 }, (_, i) => ({ confidence: 0.9, wasRight: i % 2 === 0 }))
  const score = trackRecord(calls)
  assert.ok(score < 0, `expected negative, got ${score}`)
})

test('empty track record is zero, not NaN', () => {
  assert.equal(trackRecord([]), 0)
})

test('confidence outside [0,1] is clamped rather than corrupting the score', () => {
  close(brier(5, true), 0)
  close(brier(-5, false), 0)
  assert.equal(clamp01(NaN), 0)
})

test('wasRight respects direction, and flat counts as wrong', () => {
  assert.equal(wasRight('long', 5), true)
  assert.equal(wasRight('long', -5), false)
  assert.equal(wasRight('short', -5), true)
  assert.equal(wasRight('short', 5), false)
  assert.equal(wasRight('long', 0), false)
  assert.equal(wasRight('short', 0), false)
})

test('index: unanimous crowd has zero division', () => {
  const idx = buildIndex(1, [mk('ETH', 'long', 10, 0.8), mk('ETH', 'long', 6, 0.6)])
  const eth = idx.assets[0]
  close(eth.longShare, 1)
  close(eth.division, 0)
  assert.equal(eth.seals, 2)
})

test('index: a perfect 50/50 split has division 1', () => {
  const idx = buildIndex(1, [mk('ETH', 'long', 10, 0.8), mk('ETH', 'short', -10, 0.8)])
  close(idx.assets[0].longShare, 0.5)
  close(idx.assets[0].division, 1)
})

test('index: weight actually shifts the consensus', () => {
  const idx = buildIndex(1, [
    mk('ETH', 'long', 10, 1, 9),
    mk('ETH', 'short', -10, 1, 1),
  ])
  close(idx.assets[0].longShare, 0.9)
  close(idx.assets[0].avgTargetPct, (10 * 9 + -10 * 1) / 10)
})

test('index: assets are ranked by weight, not insertion order', () => {
  const idx = buildIndex(1, [
    mk('DEGEN', 'long', 5, 0.5, 1),
    mk('ETH', 'long', 5, 0.5, 100),
    mk('BTC', 'long', 5, 0.5, 10),
  ])
  assert.deepEqual(idx.assets.map((a) => a.asset), ['ETH', 'BTC', 'DEGEN'])
})

test('index: asset symbols are case-folded into one bucket', () => {
  const idx = buildIndex(1, [mk('eth', 'long', 5, 0.5), mk('ETH', 'long', 5, 0.5)])
  assert.equal(idx.assets.length, 1)
  assert.equal(idx.assets[0].seals, 2)
})

test('index: totals reflect every seal', () => {
  const idx = buildIndex(7, [mk('ETH', 'long', 5, 0.5, 2), mk('BTC', 'short', -3, 0.9, 3)])
  assert.equal(idx.epoch, 7)
  assert.equal(idx.totalSeals, 2)
  assert.equal(idx.totalWeight, 5)
})

test('index: zero-weight seals cannot divide by zero', () => {
  const idx = buildIndex(1, [mk('ETH', 'long', 5, 0.5, 0)])
  assert.equal(idx.assets.length, 0)
  assert.equal(idx.totalWeight, 0)
})

test('index: an empty epoch produces an empty index', () => {
  const idx = buildIndex(1, [])
  assert.equal(idx.totalSeals, 0)
  assert.deepEqual(idx.assets, [])
})

test('conviction rises with both size of call and confidence', () => {
  const timid = buildIndex(1, [mk('ETH', 'long', 2, 0.2)]).assets[0].conviction
  const bold = buildIndex(1, [mk('ETH', 'long', 40, 0.95)]).assets[0].conviction
  assert.ok(bold > timid * 10)
})

test('contrarianism: standing alone scores high, joining the herd scores low', () => {
  const seals = [
    mk('ETH', 'long', 10, 0.8, 9),
    mk('ETH', 'short', -10, 0.8, 1),
  ]
  const consensus = buildIndex(1, seals).assets[0]
  close(contrarianism(seals[0], consensus), 0.1) // with the 90% crowd
  close(contrarianism(seals[1], consensus), 0.9) // against it
})
