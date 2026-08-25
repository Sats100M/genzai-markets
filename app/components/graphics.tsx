'use client'

import { useEffect, useState } from 'react'

/**
 * Paper, the seal mark, and scroll motion. Styling lives in graphics.css; this
 * file only supplies the geometry and the filter definitions that CSS cannot
 * express on its own.
 */

/* ─────────── 紙 · paper ─────────── */

/**
 * Grain, fibre and vignette, plus the one SVG filter the stylesheet reaches for
 * by id. `ink-bleed` displaces an element through fractal noise so a vermillion
 * edge frays into the stock the way a real inked stone does — CSS has no way to
 * do that, and a crisp border is the tell that a seal was drawn and not stamped.
 */
export function Texture() {
  return (
    <>
      <div className="texture" aria-hidden="true" />
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
        <defs>
          {/* Fine noise, small displacement. Coarse noise at a large scale tears
              a 3px stroke into dashes instead of fraying it — the frequency has
              to sit well above the stroke width for the edge to read as ink. */}
          <filter id="ink-bleed" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="fractalNoise" baseFrequency="1.35" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap
              in="SourceGraphic" in2="noise" scale="1.5"
              xChannelSelector="R" yChannelSelector="G"
            />
          </filter>
          {/* For marks under ~30px, where even 1.5 is most of the stroke. */}
          <filter id="ink-bleed-fine" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="fractalNoise" baseFrequency="2.1" numOctaves="2" seed="3" result="noise" />
            <feDisplacementMap
              in="SourceGraphic" in2="noise" scale="0.7"
              xChannelSelector="R" yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    </>
  )
}

/* ─────────── 印 · the seal mark ─────────── */

const R_ARC = 84
const C_ARC = 2 * Math.PI * R_ARC

/**
 * The hero mark: a hanko sitting inside the day it belongs to.
 *
 * Nothing here moves and nothing glows. An earlier pass had the ring orbiting,
 * the stone breathing and the arc lit through a blur — which drew the eye
 * without telling it anything, and a seal that fidgets undercuts the one claim
 * the page makes. It is drawn instead like a stamp on paper: hairlines, one
 * vermillion, hard edges frayed only by the ink itself.
 *
 * The arc is the single piece of information — `progress` through the current
 * epoch — so the stone reads as filling toward midnight and closes at the
 * instant every seal opens. That is worth drawing. The rest was decoration.
 */
export function SealMark({ progress, glyph = '封' }: { progress: number; glyph?: string }) {
  // The server has no business guessing the clock, so the arc renders empty and
  // takes its true position on mount. With no transition on it the correction
  // lands within a frame — a settle animation here would be the fidget again.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const p = mounted ? Math.min(1, Math.max(0, progress)) : 0

  const theta = (p * 360 - 90) * (Math.PI / 180)
  const hx = 110 + R_ARC * Math.cos(theta)
  const hy = 110 + R_ARC * Math.sin(theta)

  return (
    <svg
      className="seal-mark" width="220" height="220" viewBox="0 0 220 220"
      role="img" aria-label={`${Math.round(p * 100)}% through the current epoch`}
    >
      {/* the enclosure */}
      <circle cx="110" cy="110" r="99" fill="none" stroke="rgba(236,231,220,0.08)" strokeWidth="1" />

      {/* the quarters of the day */}
      {[0, 90, 180, 270].map((deg) => {
        const t = (deg - 90) * (Math.PI / 180)
        return (
          <line
            key={deg}
            x1={110 + 99 * Math.cos(t)} y1={110 + 99 * Math.sin(t)}
            x2={110 + 92 * Math.cos(t)} y2={110 + 92 * Math.sin(t)}
            stroke="rgba(236,231,220,0.2)" strokeWidth="1"
          />
        )
      })}

      {/* the day, unspent */}
      <circle cx="110" cy="110" r={R_ARC} fill="none" stroke="rgba(236,231,220,0.07)" strokeWidth="1" />

      {/* the day, spent */}
      <circle
        className="arc"
        cx="110" cy="110" r={R_ARC} fill="none"
        stroke="var(--shu)" strokeWidth="1.5" strokeLinecap="butt"
        strokeDasharray={C_ARC}
        strokeDashoffset={C_ARC * (1 - p)}
        transform="rotate(-90 110 110)"
      />
      {mounted && <circle cx={hx} cy={hy} r="2.5" fill="var(--shu)" />}

      {/* the stone */}
      <g className="stone" filter="url(#ink-bleed)">
        <g transform="rotate(-5 110 110)">
          <rect
            x="73" y="73" width="74" height="74"
            fill="rgba(217,72,58,0.05)" stroke="var(--shu)" strokeWidth="2.5"
          />
          <text
            x="110" y="110" textAnchor="middle" dominantBaseline="central"
            fill="var(--shu)" fontSize="34" fontWeight="700"
            fontFamily="var(--display)" letterSpacing="0.04em"
          >
            {glyph}
          </text>
        </g>
      </g>
    </svg>
  )
}

/* ─────────── the meridian ─────────── */

/**
 * The day as a line. The countdown answers "how long"; this answers "where" —
 * which is the question you actually have when deciding whether to seal now.
 */
export function Meridian({ progress }: { progress: number }) {
  const p = Math.min(1, Math.max(0, progress)) * 100
  return (
    <div className="meridian" aria-hidden="true">
      <div className="mrd-line">
        <div className="mrd-fill" style={{ width: `${p}%` }} />
        {[25, 50, 75].map((t) => (
          <span key={t} className="mrd-tick" style={{ left: `${t}%` }} />
        ))}
        <span className="mrd-now" style={{ left: `${p}%` }} />
      </div>
      <div className="mrd-scale">
        <span>00:00</span><span>06</span><span>12</span><span>18</span>
        <b>24:00 · opens</b>
      </div>
    </div>
  )
}

/* ─────────── 動 · motion ─────────── */

/**
 * Reveals every `.rv` on the page as it enters view.
 *
 * A single observer over a class beats wrapping each section in a component —
 * the markup stays readable, and marking the root only from script means the
 * hidden state never exists without the code that can undo it. Without JS every
 * section renders plainly rather than staying invisible forever.
 *
 * The mutation observer is not optional. Half the sections on this site are
 * behind a fetch — the tape, the seal panel, the vault — so a one-shot scan at
 * mount misses them and leaves them at opacity 0 permanently. Anything marked
 * `.rv` has to be picked up whenever it actually arrives.
 */
export function RevealScope() {
  useEffect(() => {
    // No run-once guard here. The effect already tears its observers down on
    // cleanup, and a ref-based guard survives that teardown — so on any remount
    // (StrictMode's double-invoke, a fast refresh) it would return early and
    // leave nothing observing, stranding every section at opacity 0.
    const root = document.documentElement
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined') return

    root.classList.add('rv-ready')

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.06 },
    )

    const scan = (node: Node) => {
      if (!(node instanceof Element)) return
      if (node.classList.contains('rv') && !node.classList.contains('in')) io.observe(node)
      for (const el of node.querySelectorAll('.rv:not(.in)')) io.observe(el)
    }

    scan(document.body)

    const mo = new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) scan(n)
    })
    mo.observe(document.body, { childList: true, subtree: true })

    return () => { io.disconnect(); mo.disconnect() }
  }, [])

  return null
}

/* ─────────── the digits ─────────── */

/**
 * HH:MM:SS with the seconds column and the colons treated separately — the
 * seconds are the only part actually moving, so they are the only part lit.
 */
export function Digits({ label }: { label: string }) {
  const [h, m, s] = label.split(':')
  return (
    <div className="digits">
      <span>{h}</span>
      <span className="colon">:</span>
      <span>{m}</span>
      <span className="colon">:</span>
      <span className="sec">{s}</span>
    </div>
  )
}
