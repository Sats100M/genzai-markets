'use client'

import { useEffect } from 'react'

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
              a 3px stroke into dashes instead of fraying it. The frequency has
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
