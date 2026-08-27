'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DAY_SECONDS, epochAt, epochRevealTime, formatCountdown, roundForEpoch } from '../../lib/epoch.ts'

/**
 * Shared pieces that survived the move to the loud layout.
 *
 * Nav, Rail and Countdown lived here and belonged to the centred prose column.
 * That layout is gone, so they are too: LoudBar replaced the nav, the clock
 * moved into it, and the vertical kanji rail no longer has a margin to sit in.
 */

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
 * Share controls. The card endpoints refuse sealed epochs, so these only ever
 * appear once an epoch has actually opened.
 */
export function Share({ epoch, sealer }: { epoch: number; sealer?: string }) {
  const card = sealer
    ? `/api/card/reveal?e=${epoch}&sealer=${sealer}`
    : `/api/card/index?e=${epoch}`
  const text = sealer
    ? 'Locked this before anyone could see it. Opened at 00:00 UTC.'
    : `The Genzai Index, epoch ${epoch}. Everyone called it blind. Everything opened at once.`
  const intent =
    `https://x.com/intent/tweet?text=${encodeURIComponent(text)}` +
    `&url=${encodeURIComponent('https://genzai.markets')}` +
    `&via=genzailabs`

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

/** The callout. Refusing to call it is itself a public answer. */
export function ChallengeLink({ handle }: { handle?: string }) {
  const url = handle ? `/api/card/challenge?to=${encodeURIComponent(handle)}` : '/api/card/challenge'
  return (
    <a className="share-btn" href={url} target="_blank" rel="noreferrer noopener">
      call it or it didn&apos;t happen ↗
    </a>
  )
}

export function Foot() {
  return (
    <footer>
      <b>Calling is free and nothing here holds your funds.</b> A call is a statement of belief, not
      an order. Genzai places no trades and gives no advice. Timelock encryption comes from drand
      quicknet (League of Entropy), so whether a call can be opened is a property of time rather
      than of permissions: no operator can read one early, and no operator can stop one from opening.
      <div className="foot-links">
        <Link href="/">Home</Link>
        <Link href="/seal">Call</Link>
        <Link href="/consensus">Index</Link>
        <Link href="/hanko">Hanko</Link>
        <Link href="/token">Token</Link>
        <a href="https://x.com/genzailabs" target="_blank" rel="noreferrer noopener">X ↗</a>
        <a href="https://t.me/genzailabs" target="_blank" rel="noreferrer noopener">Telegram ↗</a>
        <a href="https://drand.love" target="_blank" rel="noreferrer noopener">drand ↗</a>
      </div>
    </footer>
  )
}
