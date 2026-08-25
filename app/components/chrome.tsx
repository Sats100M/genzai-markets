'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { DAY_SECONDS, epochAt, epochRevealTime, formatCountdown, roundForEpoch } from '../../lib/epoch.ts'
import { Digits, Meridian } from './graphics.tsx'

const NAV = [
  { href: '/seal', label: 'Seal' },
  { href: '/consensus', label: 'Index' },
  { href: '/token', label: 'Token' },
]

export function Nav() {
  const path = usePathname()
  return (
    <nav className="nav">
      <Link href="/" className="nav-brand">
        <span className="nb-seal">現</span>
        <span className="nb-name">GENZAI</span>
      </Link>
      <div className="nav-links">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={path === n.href ? 'on' : ''}>{n.label}</Link>
        ))}
      </div>
    </nav>
  )
}

/** Live countdown to the next 00:00 UTC reveal. */
export function useReveal() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(t)
  }, [])
  const epoch = epochAt(now)
  const remaining = epochRevealTime(epoch) - now
  return {
    now,
    epoch,
    round: roundForEpoch(epoch),
    remaining,
    label: formatCountdown(remaining),
    /** How far through the current epoch we are, 0 at 00:00 UTC and 1 at reveal. */
    progress: Math.min(1, Math.max(0, (DAY_SECONDS - remaining) / DAY_SECONDS)),
  }
}

/**
 * `meridian` places the day on a line beneath the digits. It is on where that
 * is the live question (the seal page) and off where the hero mark is already
 * drawing the same progress as an arc.
 */
export function Countdown({ compact = false, meridian = false }: { compact?: boolean; meridian?: boolean }) {
  const { label, round, progress } = useReveal()
  return (
    <div className={compact ? 'clock compact' : 'clock'}>
      <div className="cap">everyone reveals in</div>
      <Digits label={label} />
      {meridian && <Meridian progress={progress} />}
      <div className="beacon">drand round <b>{round.toLocaleString()}</b> · League of Entropy</div>
    </div>
  )
}

/** Vertical kanji rail — tategaki, set off the right edge. */
export function Rail() {
  return (
    <div className="rail" aria-hidden="true">
      現在 <span className="mark">封</span> 午前零時
    </div>
  )
}

/**
 * Share controls. The card endpoints refuse sealed epochs, so these only ever
 * appear once an epoch has actually opened.
 */
export function Share({ epoch, sealer }: { epoch: number; sealer?: string }) {
  const card = sealer
    ? `/api/card/reveal?e=${epoch}&sealer=${sealer}`
    : `/api/card/index?e=${epoch}`
  const text = sealer
    ? 'Sealed this before anyone could see it. Opened at 00:00 UTC.'
    : `The Genzai Index — epoch ${epoch}. Everyone sealed blind. Everything opened at once.`
  const intent =
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}` +
    `&url=${encodeURIComponent('https://genzai.markets')}`

  return (
    <div className="share">
      <a className="share-btn primary" href={intent} target="_blank" rel="noreferrer noopener">
        post it
      </a>
      <a className="share-btn" href={card} target="_blank" rel="noreferrer noopener">
        open card
      </a>
    </div>
  )
}

/** The callout. Refusing to seal is itself a public answer. */
export function ChallengeLink({ handle }: { handle?: string }) {
  const url = handle ? `/api/card/challenge?to=${encodeURIComponent(handle)}` : '/api/card/challenge'
  return (
    <a className="share-btn" href={url} target="_blank" rel="noreferrer noopener">
      seal it or it didn&apos;t happen ↗
    </a>
  )
}

export function Foot() {
  return (
    <footer>
      <b>Sealing is free and nothing here holds your funds.</b> A seal is a statement of belief, not
      an order — Genzai places no trades and gives no advice. Timelock encryption comes from drand
      quicknet (League of Entropy), so whether a seal can be opened is a property of time rather
      than of permissions: no operator can read one early, and no operator can stop one from opening.
      <div className="foot-links">
        <Link href="/">Home</Link>
        <Link href="/seal">Seal</Link>
        <Link href="/consensus">Index</Link>
        <Link href="/token">Token</Link>
        <a href="https://drand.love" target="_blank" rel="noreferrer noopener">drand ↗</a>
      </div>
    </footer>
  )
}
