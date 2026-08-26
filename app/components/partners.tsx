'use client'

import { useState } from 'react'

/**
 * Partners and infrastructure.
 *
 * Two groups kept separate on purpose. A logo reads as endorsement in a way a
 * word does not, so putting Coinbase and drand under a "partners" heading would
 * claim a relationship that does not exist. Chainlink and Allora are
 * partnerships. Base and Virtuals are where this lives. Coinbase and drand are
 * infrastructure it consumes.
 *
 * Logos are drop-in. Put an official brand asset at the `logo` path under
 * public/ and it appears; if the file is missing the card falls back to its
 * wordmark rather than showing a broken image. That fallback is deliberate:
 * a redrawn approximation of somebody else's trademark looks worse than type
 * and misrepresents them, so the real asset is the only thing accepted here.
 */

export interface Relation {
  name: string
  role: string
  href: string
  /** File under public/. Falls back to the wordmark when absent. */
  logo?: string
}

export const PARTNERS: Relation[] = [
  { name: 'Chainlink', role: 'Oracle infrastructure', href: 'https://chain.link', logo: '/logos/chainlink.svg' },
  { name: 'Allora Labs', role: 'Decentralised inference', href: 'https://allora.network', logo: '/logos/allora.svg' },
]

export const BUILT_ON: Relation[] = [
  { name: 'Base', role: 'Default chain', href: 'https://base.org', logo: '/logos/base.svg' },
  { name: 'Virtuals', role: 'Where GENZAI launched', href: 'https://virtuals.io', logo: '/logos/virtuals.svg' },
  { name: 'Coinbase', role: 'Tokenized equities', href: 'https://www.coinbase.com', logo: '/logos/coinbase.svg' },
  { name: 'drand', role: 'Timelock beacon', href: 'https://drand.love', logo: '/logos/drand.svg' },
]

function Card({ r }: { r: Relation }) {
  const [failed, setFailed] = useState(false)
  const showLogo = Boolean(r.logo) && !failed

  return (
    <a className="plogo" href={r.href} target="_blank" rel="noreferrer noopener">
      <div className="plogo-mark">
        {showLogo ? (
          // Plain img, not next/image: the file may not be there yet, and a
          // missing source has to fall back rather than throw.
          <img src={r.logo} alt={r.name} onError={() => setFailed(true)} />
        ) : (
          <span className="plogo-word">{r.name}</span>
        )}
      </div>
      <span className="plogo-role">{r.role}</span>
    </a>
  )
}

export function Partners() {
  return (
    <>
      <div className="lgrid g2">
        {PARTNERS.map((r) => <Card key={r.name} r={r} />)}
      </div>
      <div className="plabel">Built on</div>
      <div className="lgrid g4">
        {BUILT_ON.map((r) => <Card key={r.name} r={r} />)}
      </div>
    </>
  )
}
