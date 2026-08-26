'use client'

import { useState } from 'react'

/**
 * Contract address and where to look the token up.
 *
 * The address is the one thing on this site somebody might paste into a wallet,
 * so it is shown in full rather than truncated, and copying it is one click. A
 * shortened address invites people to eyeball a prefix and a suffix, which is
 * exactly how they end up buying something else.
 *
 * Verified against CoinGecko's platform record for the `genzai` listing rather
 * than copied from an older page.
 */

export const CONTRACT = '0xBF10Dce9775ed5Eae22789638DA56C33b6c34633'

/** GENZAI/VIRTUAL on Base. */
const POOL = '0x1bc4348bc797b632b13faa0e79b23d96f2c7b1dd'

const LINKS: Array<[string, string]> = [
  ['Basescan', `https://basescan.org/token/${CONTRACT}`],
  ['CoinGecko', 'https://www.coingecko.com/en/coins/genzai'],
  ['DEXTools', `https://www.dextools.io/app/en/base/pair-explorer/${POOL}`],
  ['DexScreener', `https://dexscreener.com/base/${CONTRACT}`],
]

/**
 * Compact strip for the hero. Same address, same links, one line.
 *
 * The address is still rendered in full: it is only shortened by CSS below the
 * width where it stops fitting, so nobody is ever reading a prefix and a suffix
 * on a screen wide enough to show the whole thing. Copy always takes the full
 * value either way.
 */
export function TokenQuick() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTRACT)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked; the full address is further down the page */ }
  }

  return (
    <div className="tokquick">
      <button className="tokquick-ca" onClick={copy} title="Copy contract address">
        <span className="tokquick-sym">$GENZAI</span>
        <code>{CONTRACT}</code>
        <span className="tokquick-copy">{copied ? 'copied' : 'copy'}</span>
      </button>
      <div className="tokquick-links">
        {LINKS.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noreferrer noopener">{label}</a>
        ))}
      </div>
    </div>
  )
}

export function TokenBar() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTRACT)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard is blocked in some contexts. The address is on screen in full,
      // so there is always a way to get it by hand.
    }
  }

  return (
    <div className="tokbar">
      <div className="tokbar-head">
        <span className="tokbar-sym">$GENZAI</span>
        <span className="tokbar-chain">Base</span>
      </div>

      <button className="tokbar-ca" onClick={copy} title="Copy contract address">
        <code>{CONTRACT}</code>
        <span className="tokbar-copy">{copied ? 'copied' : 'copy'}</span>
      </button>

      <div className="tokbar-links">
        {LINKS.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noreferrer noopener">
            {label}
          </a>
        ))}
      </div>
    </div>
  )
}
