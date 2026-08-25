'use client'

import { useEffect, useState } from 'react'

/**
 * Live protocol numbers.
 *
 * Every figure here comes from /api/stats, which computes rather than asserts.
 * The landing page previously carried a hand-written index preview — invented
 * positioning on a page arguing that invented positioning is the problem. These
 * components exist so the site can only ever show what actually happened.
 *
 * They render honestly when the numbers are small, and say nothing rather than
 * something when there is nothing yet. A site that quietly floors its own
 * metrics is doing the thing this product was built to expose.
 */

export interface Stats {
  epoch: number
  unlockRound: number
  sealsToday: number
  totalSeals: number
  uniqueSealers: number
  epochsWithSeals: number
  epochsSettled: number
  assetsSupported: number
  crowdSkill: number | null
  latest: {
    epoch: number
    index: {
      assets: Array<{
        asset: string
        longShare: number
        avgTargetPct: number
        division: number
        seals: number
      }>
    }
  } | null
}

export function useStats(): Stats | null {
  const [stats, setStats] = useState<Stats | null>(null)
  useEffect(() => {
    let live = true
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setStats(d))
      .catch(() => {})
    return () => { live = false }
  }, [])
  return stats
}

const num = (n: number) => n.toLocaleString()

/** The measure of the thing, in four numbers. */
export function LiveStats({ stats }: { stats: Stats | null }) {
  const cells: Array<{ v: string; l: string }> = [
    { v: stats ? num(stats.assetsSupported) : '..', l: 'assets settleable' },
    { v: stats ? num(stats.totalSeals) : '..', l: 'seals on record' },
    { v: stats ? num(stats.uniqueSealers) : '..', l: 'sealers' },
    { v: stats ? num(stats.unlockRound) : '..', l: 'drand round' },
  ]
  return (
    <div className="lstats">
      {cells.map((c) => (
        <div className="lstat" key={c.l}>
          <div className="lstat-v">{c.v}</div>
          <div className="lstat-l">{c.l}</div>
        </div>
      ))}
    </div>
  )
}

/**
 * The most recent epoch that actually opened.
 *
 * Not a sample and not a mock — if nothing has opened, this says so, because a
 * placeholder here would be the exact failure the page is arguing against.
 */
export function LiveIndex({ stats }: { stats: Stats | null }) {
  if (!stats) return <div className="pv-wait">reading the last opened epoch…</div>

  if (!stats.latest || stats.latest.index.assets.length === 0) {
    return (
      <div className="pv-wait">
        Nothing has opened yet. The first index publishes at 00:00 UTC. This space stays
        empty until it does rather than showing you an example.
      </div>
    )
  }

  const { epoch, index } = stats.latest
  return (
    <>
      <div className="pv-src">epoch {epoch} · opened 00:00 UTC · live</div>
      <div className="preview">
        {index.assets.slice(0, 4).map((a) => (
          <div className="pv-row" key={a.asset}>
            <div className="pv-top">
              <b>{a.asset}</b>
              <span>{Math.round(a.longShare * 100)}% long</span>
            </div>
            <div className="bar"><i style={{ width: `${a.longShare * 100}%` }} /></div>
            <div className="pv-meta">
              target <b>{a.avgTargetPct > 0 ? '+' : ''}{a.avgTargetPct.toFixed(1)}%</b>
              {' · '}division <b>{a.division.toFixed(2)}</b>
              {' · '}<b>{a.seals}</b> {a.seals === 1 ? 'seal' : 'seals'}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

/**
 * The instrument reading.
 *
 * A dense strip of live values directly under the hero. It exists to change what
 * the page *is* on arrival: a visitor lands on the protocol's actual state
 * rather than on a sentence describing it. Values are vermillion, labels are
 * not, and nothing here is rounded up to look busier than it is.
 */
export function Ticker({
  stats, epoch, label,
}: { stats: Stats | null; epoch: number; label: string }) {
  const cells: Array<[string, string]> = [
    ['epoch', String(epoch)],
    ['reveals in', label],
    ['sealed today', stats ? num(stats.sealsToday) : '..'],
    ['on record', stats ? num(stats.totalSeals) : '..'],
    ['sealers', stats ? num(stats.uniqueSealers) : '..'],
    ['assets', stats ? num(stats.assetsSupported) : '..'],
    ['drand round', stats ? num(stats.unlockRound) : '..'],
  ]
  return (
    <div className="ticker">
      <div className="ticker-in">
        <span className="tk-live">sealing</span>
        {cells.map(([l, v]) => (
          <span className="tk" key={l}>
            <span className="tk-l">{l}</span>
            <b className="tk-v">{v}</b>
          </span>
        ))}
      </div>
    </div>
  )
}
