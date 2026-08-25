'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Nav, Foot, useReveal, Rail, Share, ChallengeLink } from '../components/chrome.tsx'
import type { DailyIndex } from '../../lib/scoring.ts'
import { RevealScope } from '../components/graphics.tsx'

interface EpochState {
  epoch: number
  revealed: boolean
  sealCount: number
  index: DailyIndex | null
  seals: Array<{
    asset: string; direction: 'long' | 'short'; targetPct: number
    confidence: number; note?: string; sealer: string; weight: number
  }> | null
}

export default function ConsensusPage() {
  const { epoch, label } = useReveal()
  const [view, setView] = useState(epoch - 1)
  const [state, setState] = useState<EpochState | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/epoch?e=${view}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => setState(d))
      .catch(() => setState(null))
      .finally(() => setLoading(false))
  }, [view])

  const idx = state?.index

  return (
    <div className="page">
      <Rail />
      <RevealScope />
      <Nav />
      <div className="wrap">
        <section className="page-head rv">
          <h2>The Index</h2>
          <p className="lede">
            Every seal below was written without its author seeing a single other one, then opened
            at the same instant. No herding, no cascade, no posturing for a timeline.
          </p>
        </section>

        <div className="epoch-nav">
          <button onClick={() => setView((v) => v - 1)}>← earlier</button>
          <div className="epoch-label">
            epoch {view}
            {view === epoch && <span className="live"> · sealing now · opens in {label}</span>}
          </div>
          <button onClick={() => setView((v) => v + 1)} disabled={view >= epoch}>later →</button>
        </div>

        {loading ? (
          <div className="empty">loading…</div>
        ) : !state ? (
          <div className="empty">Nothing recorded for this epoch.</div>
        ) : !state.revealed ? (
          <div className="empty sealed-empty">
            <div className="hanko small">封</div>
            <b>{state.sealCount.toLocaleString()} seals, all closed.</b>
            <span>
              Contents are unreadable until 00:00 UTC — by everyone, including this site.
              Come back when the beacon publishes.
            </span>
          </div>
        ) : !idx || idx.assets.length === 0 ? (
          <div className="empty">No seals were submitted for this epoch.</div>
        ) : (
          <>
            <div className="idx-summary">
              <div><b>{idx.totalSeals.toLocaleString()}</b><span>seals</span></div>
              <div><b>{idx.assets.length}</b><span>assets</span></div>
              <div><b>{idx.totalWeight.toLocaleString()}</b><span>total weight</span></div>
            </div>

            {idx.assets.map((a) => (
              <div className="row" key={a.asset}>
                <div className="row-top">
                  <b>{a.asset}</b>
                  <span className="pct">{(a.longShare * 100).toFixed(0)}% long</span>
                </div>
                <div className="bar"><i style={{ width: `${a.longShare * 100}%` }} /></div>
                <div className="row-meta">
                  <span>target <b>{a.avgTargetPct > 0 ? '+' : ''}{a.avgTargetPct.toFixed(1)}%</b></span>
                  <span>conf <b>{(a.avgConfidence * 100).toFixed(0)}%</b></span>
                  <span>division <b>{a.division.toFixed(2)}</b></span>
                  <span>conviction <b>{a.conviction.toFixed(1)}</b></span>
                  <span>{a.seals} {a.seals === 1 ? 'seal' : 'seals'}</span>
                </div>
              </div>
            ))}

            {state.seals && state.seals.length > 0 && (
              <section className="tape rv">
                <div className="kicker">every seal, as opened</div>
                {state.seals.map((s, i) => (
                  <div className="tape-row" key={i}>
                    <span className={`tag ${s.direction}`}>{s.direction === 'long' ? 'LONG' : 'SHORT'}</span>
                    <b>{s.asset}</b>
                    <span className="tgt">{s.targetPct > 0 ? '+' : ''}{s.targetPct}%</span>
                    <span className="cf">{(s.confidence * 100).toFixed(0)}%</span>
                    <span className="who">{s.sealer.slice(0, 6)}…{s.sealer.slice(-4)}</span>
                    {s.note && <span className="note-txt">&ldquo;{s.note}&rdquo;</span>}
                  </div>
                ))}
              </section>
            )}
          </>
        )}

        {state?.revealed && idx && idx.assets.length > 0 && <Share epoch={view} />}

        <div className="after-seal">
          <Link href="/seal" className="inline-link">Seal today&apos;s call →</Link>
        </div>

        <Foot />
      </div>
    </div>
  )
}
