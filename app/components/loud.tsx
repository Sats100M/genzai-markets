'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useReveal } from './chrome.tsx'

/**
 * Shared chrome for the loud layout.
 *
 * The nav lived inside page.tsx while only the landing page used it. Every page
 * needs it now, so it moves here rather than getting copied four times and
 * drifting.
 */

const NAV = [
  { href: '/seal', label: 'Call' },
  { href: '/consensus', label: 'Index' },
  { href: '/hanko', label: 'Hanko' },
  { href: '/token', label: 'Token' },
]

export const TELEGRAM = 'https://t.me/genzailabs'
export const X_HANDLE = 'genzailabs'
export const X_URL = `https://x.com/${X_HANDLE}`

export function LoudBar() {
  const path = usePathname()
  const { epoch, label } = useReveal()
  return (
    <div className="lbar">
      <div className="lbar-in">
        <Link href="/" className="lbar-brand">
          <span className="lbar-mark">現</span>
          <span className="lbar-name">GENZAI</span>
        </Link>
        <nav className="lbar-nav">
          {NAV.map((x) => (
            <Link key={x.href} href={x.href} className={path === x.href ? 'on' : ''}>{x.label}</Link>
          ))}
        </nav>
        <div className="lbar-live">
          <span className="pulse" />
          <span>EPOCH {epoch}</span>
          <b>{label}</b>
        </div>
        <a className="lbar-social" href={X_URL} target="_blank" rel="noreferrer noopener" aria-label="X">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a className="lbar-tg" href={TELEGRAM} target="_blank" rel="noreferrer noopener">
          Telegram
        </a>
      </div>
    </div>
  )
}

/**
 * Page masthead. A red band carrying the title, so every interior page opens
 * with the same hit of colour the landing page does instead of fading into a
 * quiet document.
 */
export function LoudHead({
  kicker, title, sub, kanji,
}: { kicker: string; title: string; sub?: string; kanji?: string }) {
  return (
    <section className="band red lmast">
      {kanji && <div className="lmast-kanji" aria-hidden="true">{kanji}</div>}
      <div className="band-in lmast-in">
        <div className="lmast-kick">{kicker}</div>
        <h1 className="lmast-title">{title}</h1>
        {sub && <p className="lmast-sub">{sub}</p>}
      </div>
    </section>
  )
}
