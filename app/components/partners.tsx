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
 * Logos are official brand assets, each checked by eye against the source
 * rather than trusted from a URL. A missing file falls back to the wordmark
 * instead of a broken image, and only the real asset is ever accepted: a
 * redrawn approximation of somebody else's trademark misrepresents them.
 *
 * They sit on a light tile because they were drawn for light backgrounds and
 * do not share a convention. Virtuals ships on a pale gradient and Allora is a
 * near-black disc, so on ink one would glow and the other would disappear. A
 * neutral chip renders every mark the way its owner intended.
 */

export interface Relation {
  name: string
  role: string
  href: string
  /** File under public/. Falls back to the wordmark when absent. */
  logo?: string
}

export const PARTNERS: Relation[] = [
  { name: 'Chainlink', role: 'Oracle infrastructure', href: 'https://chain.link', logo: '/logos/chainlink.png' },
  { name: 'Allora Labs', role: 'Decentralised inference', href: 'https://allora.network', logo: '/logos/allora.png' },
]

export const BUILT_ON: Relation[] = [
  { name: 'Base', role: 'Default chain', href: 'https://base.org', logo: '/logos/base.png' },
  { name: 'Virtuals', role: 'Where GENZAI launched', href: 'https://virtuals.io', logo: '/logos/virtuals.png' },
  { name: 'Coinbase', role: 'Tokenized equities', href: 'https://www.coinbase.com', logo: '/logos/coinbase.png' },
  { name: 'drand', role: 'Timelock beacon', href: 'https://drand.love', logo: '/logos/drand.png' },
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
