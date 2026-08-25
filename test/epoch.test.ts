import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DAY_SECONDS, DRAND_GENESIS, DRAND_PERIOD,
  epochAt, epochStart, epochRevealTime, roundForTime, timeForRound, roundForEpoch,
  isRevealed, formatCountdown, epochStatus,
} from '../lib/epoch.ts'

const utc = (s: string) => Math.floor(Date.parse(s) / 1000)

test('epoch boundaries land exactly on 00:00 UTC', () => {
  const midnight = utc('2026-08-23T00:00:00Z')
  const e = epochAt(midnight)
  assert.equal(epochStart(e), midnight)
  assert.equal(epochRevealTime(e), utc('2026-08-24T00:00:00Z'))
})

test('every instant of a UTC day maps to the same epoch', () => {
  const e = epochAt(utc('2026-08-23T00:00:00Z'))
  assert.equal(epochAt(utc('2026-08-23T12:34:56Z')), e)
  assert.equal(epochAt(utc('2026-08-23T23:59:59Z')), e)
  assert.equal(epochAt(utc('2026-08-24T00:00:00Z')), e + 1)
})

test('an epoch reveals at the start of the next one', () => {
  const e = epochAt(utc('2026-08-23T10:00:00Z'))
  assert.equal(epochRevealTime(e), epochStart(e + 1))
})

test('round math is self-consistent', () => {
  for (const t of [
    utc('2026-08-24T00:00:00Z'),
    utc('2026-01-01T00:00:00Z'),
    utc('2027-06-15T00:00:00Z'),
  ]) {
    const r = roundForTime(t)
    assert.ok(Number.isInteger(r), 'round must be an integer')
    assert.ok(timeForRound(r) >= t, 'round must publish at or after the target')
    assert.ok(timeForRound(r) - t < DRAND_PERIOD, 'and within one period of it')
  }
})

test('a seal can never become readable early', () => {
  // The critical safety property: overshoot is fine, undershoot is a leak.
  for (let i = 0; i < 500; i++) {
    const t = DRAND_GENESIS + 1 + i * 7919 // arbitrary stride across the beacon
    assert.ok(timeForRound(roundForTime(t)) >= t, `round for ${t} publishes early`)
  }
})

test('round 1 is the floor for times at or before genesis', () => {
  assert.equal(roundForTime(DRAND_GENESIS), 1)
  assert.equal(roundForTime(DRAND_GENESIS - 10_000), 1)
})

test('timeForRound inverts the published-at formula', () => {
  assert.equal(timeForRound(1), DRAND_GENESIS)
  assert.equal(timeForRound(2), DRAND_GENESIS + DRAND_PERIOD)
  assert.equal(timeForRound(31_569_311), DRAND_GENESIS + 31_569_310 * DRAND_PERIOD)
})

test('consecutive epochs map to strictly increasing rounds', () => {
  const e = epochAt(utc('2026-08-23T00:00:00Z'))
  const a = roundForEpoch(e)
  const b = roundForEpoch(e + 1)
  assert.ok(b > a)
  // One day apart at 3s per round.
  assert.equal(b - a, DAY_SECONDS / DRAND_PERIOD)
})

test('isRevealed flips exactly at the unlock round', () => {
  const e = epochAt(utc('2026-08-23T12:00:00Z'))
  const unlock = timeForRound(roundForEpoch(e))
  assert.equal(isRevealed(e, unlock - 1), false)
  assert.equal(isRevealed(e, unlock), true)
  assert.equal(isRevealed(e, unlock + 1), true)
})

test('an epoch is not revealed while it is still being sealed', () => {
  const noon = utc('2026-08-23T12:00:00Z')
  assert.equal(isRevealed(epochAt(noon), noon), false)
})

test('epochStatus reports the live countdown', () => {
  const t = utc('2026-08-23T23:00:00Z')
  const s = epochStatus(t)
  assert.equal(s.secondsUntilReveal, 3600)
  assert.equal(s.sealsCloseAt, utc('2026-08-24T00:00:00Z'))
  assert.equal(s.phase, 'sealing')
})

test('countdown formatting', () => {
  assert.equal(formatCountdown(3600), '01:00:00')
  assert.equal(formatCountdown(59), '00:00:59')
  assert.equal(formatCountdown(86_399), '23:59:59')
  assert.equal(formatCountdown(0), '00:00:00')
  assert.equal(formatCountdown(-5), '00:00:00')
})
