'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Foot, useReveal, Share } from '../components/chrome.tsx'
import { LoudBar, LoudHead } from '../components/loud.tsx'
import { RevealScope } from '../components/graphics.tsx'
import type { DailyIndex } from '../../lib/scoring.ts'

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
      <RevealScope />
      <LoudBar />
      <LoudHead
        kicker="The index"
        title="Nobody saw anyone"
        sub="Every call below was written blind, then opened at the same instant. No herding, no cascade, no posturing."
        kanji="現"
      />

      <section className="band ink lsec tight">
        <div className="band-in">
          <div className="lpager">
            <button onClick={() => setView((v) => v - 1)}>← Earlier</button>
            <div className="lpager-mid">
              <b>Epoch {view}</b>
              {view === epoch && <span>sealing now, opens in {label}</span>}
            </div>
            <button onClick={() => setView((v) => v + 1)} disabled={view >= epoch}>Later →</button>
          </div>

          {loading ? (
            <div className="lempty">Loading</div>
          ) : !state ? (
            <div className="lempty">Nothing recorded for this epoch.</div>
          ) : !state.revealed ? (
            <div className="lsealed">
              <div className="lsealed-mark">封</div>
              <h2 className="lh2">{state.sealCount.toLocaleString()} calls, all locked</h2>
              <p className="lp">
                Contents are unreadable until 00:00 UTC by everyone, including this site.
                Come back when the beacon publishes.
              </p>
              <div className="lsealed-meta">opens in {label}</div>
            </div>
          ) : !idx || idx.assets.length === 0 ? (
            <div className="lempty">No calls were made for this epoch.</div>
          ) : (
            <>
              <div className="lgrid g3">
                <div className="lcard stat">
                  <div className="big">{idx.totalSeals.toLocaleString()}</div>
                  <div className="cap">Calls</div>
                </div>
                <div className="lcard stat">
                  <div className="big">{idx.assets.length}</div>
                  <div className="cap">Assets</div>
                </div>
                <div className="lcard stat">
                  <div className="big">{idx.totalWeight.toLocaleString()}</div>
                  <div className="cap">Total weight</div>
                </div>
              </div>

              <div className="lrows">
                {idx.assets.map((a) => (
                  <div className="lrow rv" key={a.asset}>
                    <div className="lrow-top">
                      <b>{a.asset}</b>
                      <span className="lrow-pct">{(a.longShare * 100).toFixed(0)}% long</span>
                    </div>
                    <div className="bar"><i style={{ width: `${a.longShare * 100}%` }} /></div>
                    <div className="lrow-meta">
                      <span>target <b>{a.avgTargetPct > 0 ? '+' : ''}{a.avgTargetPct.toFixed(1)}%</b></span>
                      <span>conf <b>{(a.avgConfidence * 100).toFixed(0)}%</b></span>
                      <span>division <b>{a.division.toFixed(2)}</b></span>
                      <span>conviction <b>{a.conviction.toFixed(1)}</b></span>
                      <span><b>{a.seals}</b> {a.seals === 1 ? 'call' : 'calls'}</span>
                    </div>
                  </div>
                ))}
              </div>

              {state.seals && state.seals.length > 0 && (
                <div className="ltape rv">
                  <div className="lkick">Every call, as opened</div>
                  {state.seals.map((s, i) => (
                    <div className="ltape-row" key={i}>
                      <span className={`ltag ${s.direction}`}>{s.direction === 'long' ? 'LONG' : 'SHORT'}</span>
                      <b>{s.asset}</b>
                      <span className="tgt">{s.targetPct > 0 ? '+' : ''}{s.targetPct}%</span>
                      <span className="cf">{(s.confidence * 100).toFixed(0)}%</span>
                      <span className="who">{s.sealer.slice(0, 6)}…{s.sealer.slice(-4)}</span>
                      {s.note && <span className="note-txt">&ldquo;{s.note}&rdquo;</span>}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 28 }}><Share epoch={view} /></div>
            </>
          )}

          <div style={{ marginTop: 30 }}>
            <Link href="/seal" className="inline-link">Make today&apos;s call →</Link>
          </div>
        </div>
      </section>

      <div className="band ink">
        <div className="band-in"><Foot /></div>
      </div>
    </div>
  )
}
