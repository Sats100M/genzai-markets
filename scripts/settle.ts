/**
 * Settle every epoch whose 24h scoring window has closed.
 *
 * Run it once a day after 00:00 UTC and the record builds itself. It is
 * idempotent: an epoch already in the settlement cache is skipped, because a
 * score that can be recomputed differently later is not a commitment.
 *
 *   npm run settle          settle everything outstanding
 *   npm run settle -- 20686 settle one epoch
 */
import { epochAt } from '../lib/epoch.ts'
import { store } from '../lib/store.ts'
import { openSeal } from '../lib/timelock.ts'
import type { WeightedSeal } from '../lib/scoring.ts'
import { isSettleable, resolveOutcomes, settleEpoch, settlementWindow, trackRecords } from '../lib/settle.ts'
import { settlements } from '../lib/settlement-store.ts'

const now = Math.floor(Date.now() / 1000)
const today = epochAt(now)
const explicit = process.argv[2] ? Number(process.argv[2]) : undefined

/** Epochs worth looking at: far enough back to have settled, recent enough to matter. */
const candidates = explicit !== undefined ? [explicit] : range(today - 30, today)

let settled = 0
for (const epoch of candidates) {
  const seals = await store.forEpoch(epoch)
  if (seals.length === 0) continue

  if (!isSettleable(epoch, now)) {
    const { to } = settlementWindow(epoch)
    console.log(`epoch ${epoch}: window closes in ${hours(to - now)} — not scored`)
    continue
  }
  if (await settlements.has(epoch)) {
    console.log(`epoch ${epoch}: already settled`)
    continue
  }

  // Open the book. A seal that will not open is left out rather than assumed.
  const opened: WeightedSeal[] = []
  for (const s of seals) {
    try {
      opened.push({ payload: await openSeal(s.ciphertext), weight: s.weight })
    } catch {
      console.log(`epoch ${epoch}: ${s.sealer.slice(0, 10)}… did not open — excluded`)
    }
  }
  if (opened.length === 0) {
    console.log(`epoch ${epoch}: nothing openable`)
    continue
  }

  const assets = [...new Set(opened.map((o) => o.payload.asset.toUpperCase()))]
  const { outcomes, unsettleable } = await resolveOutcomes(epoch, assets)
  const result = settleEpoch(epoch, opened, outcomes, unsettleable)
  await settlements.put(result)
  settled++

  const w = result.window
  console.log(`\nepoch ${epoch} settled over ${iso(w.from)} → ${iso(w.to)}`)
  for (const o of result.outcomes) {
    console.log(`  ${o.asset.padEnd(8)} ${fmt(o.openPrice)} → ${fmt(o.closePrice)}  ${pct(o.movePct)}  (${o.source})`)
  }
  for (const u of result.unsettleable) {
    console.log(`  ${u.asset.padEnd(8)} unscored — ${u.reason}`)
  }
  console.log(`  crowd skill ${result.crowdSkill.toFixed(3)} · caller skill ${result.callerSkill.toFixed(3)}`)

  const alone = result.calls.filter((c) => c.rightWhileAlone)
  for (const c of alone) {
    console.log(`  right while alone: ${c.sealer.slice(0, 10)}… ${c.direction} ${c.asset} · ${Math.round(c.contrarianism * 100)}% disagreed`)
  }
}

const history = await settlements.all()
if (history.length > 0) {
  const crowd = history.reduce((s, h) => s + h.crowdSkill, 0) / history.length
  console.log(`\n${history.length} epoch(s) on record · mean crowd skill ${crowd.toFixed(3)} ${verdict(crowd)}`)

  const board = trackRecords(history).slice(0, 5)
  if (board.length > 0) {
    console.log('\nleaderboard (Brier skill, not hit rate)')
    for (const [i, r] of board.entries()) {
      console.log(
        `  ${i + 1}. ${r.sealer.slice(0, 10)}…  skill ${r.skill.toFixed(3)}  ` +
          `${r.right}/${r.calls}  independence ${r.independence.toFixed(2)}  alone-and-right ${r.rightWhileAlone}`,
      )
    }
  }
}
if (settled === 0) console.log('\nnothing new to settle')

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}
function iso(t: number): string {
  return new Date(t * 1000).toISOString().replace('.000Z', 'Z')
}
function hours(seconds: number): string {
  return `${Math.max(0, Math.round(seconds / 3600))}h`
}
function pct(n: number): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
}
function fmt(n: number): string {
  return n >= 1 ? n.toFixed(2) : n.toPrecision(4)
}
function verdict(skill: number): string {
  if (skill > 0.02) return '— unobserved belief beat a coin'
  if (skill < -0.02) return '— unobserved belief lost to a coin'
  return '— indistinguishable from a coin so far'
}
