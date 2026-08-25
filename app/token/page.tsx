'use client'

import Link from 'next/link'
import { Nav, Foot, Rail } from '../components/chrome.tsx'
import { RevealScope } from '../components/graphics.tsx'

const CONTRACT = '0xBF10Dce9775ed5Eae22789638DA56C33b6c34633'

export default function TokenPage() {
  return (
    <div className="page">
      <Rail />
      <RevealScope />
      <Nav />
      <div className="wrap">
        <section className="page-head rv">
          <h2>The token secures the index</h2>
          <p className="lede">
            Genzai has one job for its token, and the product does not work without it.
            Everything below is the honest version, including the parts that are still unproven.
          </p>
        </section>

        {/* the core argument */}
        <section className="block rv">
          <div className="kicker">why a token exists at all</div>
          <h3>Without stake, the index is free to capture.</h3>
          <p className="lede">
            The index is the product. The moment it is worth reading, it is worth manipulating —
            and anyone can create ten thousand wallets for nothing. A consensus that costs nothing
            to flood is not a consensus.
          </p>
          <p className="lede">
            So weight in the index scales with staked GENZAI. The cost of capturing the index
            becomes the cost of acquiring the token, which is the same structure that secures a
            proof-of-stake chain. This is not a bolted-on utility — remove it and the product is
            trivially broken.
          </p>
          <div className="pull">
            The index is only as trustworthy as the token is expensive.
          </div>
          <p className="lede small">
            Which cuts the uncomfortable way too: at a $16k market cap, majority influence over the
            consensus costs about the price of a used car. The product requires the token to
            appreciate before its central claim holds. That is a real dependency, not a slogan.
          </p>
        </section>

        {/* mechanics */}
        <section className="block rv">
          <div className="kicker">mechanics</div>
          <div className="mech">
            <div className="mech-row">
              <div className="mr-head"><b>Weight</b><span className="live-tag">designed</span></div>
              <p>
                Staking raises your seal&apos;s weight in the index. Weight is influence over what
                the consensus says — nothing else. It does not buy you a better score.
              </p>
            </div>
            <div className="mech-row">
              <div className="mr-head"><b>Skin in the game</b><span className="live-tag">designed</span></div>
              <p>
                Amplifying a call puts stake at risk. Confidently wrong at high weight is slashed.
                Brier scoring already makes honesty the optimal strategy on points; slashing puts
                money behind it.
              </p>
            </div>
            <div className="mech-row">
              <div className="mr-head"><b>The free tier stays free</b><span className="live-tag">live</span></div>
              <p>
                Weight 1 costs nothing and always will. Staking is optional amplification. Putting
                the daily seal behind a token would kill the thing that makes this work.
              </p>
            </div>
            <div className="mech-row">
              <div className="mr-head"><b>Index access</b><span className="live-tag spec">speculative</span></div>
              <p>
                Apps and agents paying to query index history and reputation, with revenue routed
                to buybacks. Flagged honestly: there is no demand for this yet, and the case for
                the token should not rest on it.
              </p>
            </div>
          </div>
        </section>

        {/* the asset */}
        <section className="block rv">
          <div className="kicker">the asset</div>
          <h3>Same contract. Nothing reissued.</h3>
          <p className="lede">
            GENZAI launched on Virtuals in January 2025 and went dormant. It is being revived on
            the original contract rather than relaunched — the holders who are still there are
            still there.
          </p>
          <div className="addr">
            <span className="addr-label">Base</span>
            <code>{CONTRACT}</code>
          </div>
          <a className="inline-link" href={`https://basescan.org/token/${CONTRACT}`}
            target="_blank" rel="noreferrer noopener">View on Basescan ↗</a>
        </section>

        {/* status */}
        <section className="block rv">
          <div className="kicker">status</div>
          <h3>What is actually shipped.</h3>
          <div className="status">
            <div className="st done"><b>Live</b><span>Timelock sealing, epoch and beacon arithmetic, Brier scoring, index aggregation, the seal and index APIs.</span></div>
            <div className="st done"><b>Live</b><span>Settlement — calls scored over the 24h after reveal against public price prints, track records, and the leaderboard. Anyone can recompute it.</span></div>
            <div className="st done"><b>Compiled</b><span>GenzaiSeal.sol — commit storage, streaks, weight hook. 2,297 bytes, no warnings.</span></div>
            <div className="st todo"><b>Next</b><span>Contract deployment to Base, moving seal storage onchain, and the staking weight source.</span></div>
          </div>
          <p className="lede small">
            Staking and slashing are designed and specified but not deployed. Nothing on this page
            is a promise of price, and none of it is investment advice.
          </p>
        </section>

        <section className="tail rv">
          <div className="hero-mark">封</div>
          <h3>Everyone reveals at midnight.</h3>
          <Link href="/seal" className="cta">Seal today&apos;s call</Link>
        </section>

        <Foot />
      </div>
    </div>
  )
}
