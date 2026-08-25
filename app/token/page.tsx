'use client'

import Link from 'next/link'
import { Foot } from '../components/chrome.tsx'
import { LoudBar, LoudHead } from '../components/loud.tsx'
import { RevealScope } from '../components/graphics.tsx'

const CONTRACT = '0xBF10Dce9775ed5Eae22789638DA56C33b6c34633'

export default function TokenPage() {
  return (
    <div className="page">
      <RevealScope />
      <LoudBar />
      <LoudHead
        kicker="The token"
        title="Stake secures the index"
        sub="One job, and the product does not work without it. Everything here is the honest version, including the parts that are not built."
        kanji="印"
      />

      {/* ── the argument ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Why a token exists</div>
          <h2 className="lh2">Without stake, the index is free to capture</h2>
          <p className="lp">
            The index is the product. The moment it is worth reading, it is worth
            manipulating, and anyone can create ten thousand wallets for nothing. A consensus
            that costs nothing to flood is not a consensus.
          </p>
          <p className="lp">
            So weight scales with staked GENZAI. Capturing the index costs what the token
            costs, which is the same structure that secures a proof-of-stake chain. Remove it
            and the product is trivially broken.
          </p>
          <div className="lquote">
            The index is only as trustworthy as the token is expensive.
          </div>
          <p className="lp dim">
            Which cuts the uncomfortable way too. At a $16k market cap, majority influence
            over the consensus costs about the price of a used car. The product needs the
            token to appreciate before its central claim holds. That is a real dependency,
            not a slogan.
          </p>
        </div>
      </section>

      {/* ── mechanics ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Mechanics</div>
          <h2 className="lh2">What stake actually buys</h2>
          <div className="lgrid g2">
            {[
              ['Weight', 'designed', 'Staking raises the weight of your call in the index. Weight is influence over what the consensus says, nothing else. It does not buy you a better score.'],
              ['Skin in the game', 'designed', 'Amplifying a call puts stake at risk. Confidently wrong at high weight is slashed. Brier scoring already makes honesty optimal on points; slashing puts money behind it.'],
              ['The free tier stays free', 'live', 'Weight 1 costs nothing and always will. Staking is optional amplification. Putting the daily call behind a token would kill the thing that makes this work.'],
              ['Index access', 'speculative', 'Apps and agents paying to query index history and reputation, with revenue routed to buybacks. There is no demand for this yet and the case for the token should not rest on it.'],
            ].map(([title, tag, body]) => (
              <div className="lcard rv" key={title}>
                <span className={`tag ${tag === 'live' ? 'blue' : tag === 'speculative' ? '' : 'mute'}`}>{tag}</span>
                <h4>{title}</h4>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── the asset, on red ── */}
      <section className="band red lsec tight">
        <div className="band-in">
          <div className="lasset">
            <div>
              <div className="lasset-kick">Same contract, nothing reissued</div>
              <h2 className="lasset-title">GENZAI on Base</h2>
              <p className="lasset-sub">
                Launched on Virtuals in January 2025 and went dormant. It is being revived on
                the original contract rather than relaunched. The holders who are still there
                are still there.
              </p>
            </div>
            <div className="lasset-box">
              <span>Contract</span>
              <code>{CONTRACT}</code>
              <a className="lbtn dark" href={`https://basescan.org/token/${CONTRACT}`}
                target="_blank" rel="noreferrer noopener">View on Basescan</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── status ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Status</div>
          <h2 className="lh2">What is actually shipped</h2>
          <div className="lgrid g2">
            <div className="lcard rv">
              <span className="tag blue">Live</span>
              <h4>The protocol</h4>
              <p>
                Timelock sealing, epoch and beacon arithmetic, Brier scoring, index
                aggregation, signed calls, and the seal, epoch, record and settlement APIs.
              </p>
            </div>
            <div className="lcard rv">
              <span className="tag blue">Live</span>
              <h4>Settlement</h4>
              <p>
                Calls scored over the 24h after reveal against public price prints, plus track
                records and the leaderboard. Anyone can recompute it.
              </p>
            </div>
            <div className="lcard rv">
              <span className="tag mute">Compiled</span>
              <h4>GenzaiSeal.sol</h4>
              <p>Commit storage, streaks, weight hook. 2,297 bytes, no warnings. Not deployed.</p>
            </div>
            <div className="lcard rv">
              <span className="tag">Next</span>
              <h4>Onchain</h4>
              <p>
                Contract deployment to Base, moving call storage onto it, and the staking
                weight source.
              </p>
            </div>
          </div>
          <p className="lp dim">
            Staking and slashing are designed and specified but not deployed. Nothing on this
            page is a promise of price, and none of it is investment advice.
          </p>
        </div>
      </section>

      {/* ── close ── */}
      <section className="band red">
        <div className="band-in lfoot">
          <h2 className="lhead" style={{ color: 'var(--sumi)' }}>Everything opens at midnight</h2>
          <div className="lbtns">
            <Link href="/seal" className="lbtn dark">Make today&apos;s call</Link>
          </div>
        </div>
      </section>

      <div className="band ink">
        <div className="band-in"><Foot /></div>
      </div>
    </div>
  )
}
