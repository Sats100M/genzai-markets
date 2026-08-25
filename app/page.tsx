'use client'

import Link from 'next/link'
import { Nav, Foot, Rail, useReveal } from './components/chrome.tsx'
import { Digits, RevealScope, SealMark } from './components/graphics.tsx'
import { LiveIndex, Ticker, useStats } from './components/stats.tsx'
import { Ecosystem } from './components/ecosystem.tsx'

/**
 * The landing page.
 *
 * Repositioned to lead with what this produces rather than how it works. The
 * previous version spent five sections on sealing — which is the mechanism, not
 * the product, and nobody adopts a mechanism. What Genzai actually outputs is
 * two things another system can consume: a track record that cannot be forged,
 * and a sentiment reading taken without anyone seeing anyone else. Those lead
 * now, and timelock encryption appears once, where it belongs — as the reason
 * both can be trusted.
 */
export default function Landing() {
  const { progress, epoch, label } = useReveal()
  const stats = useStats()

  return (
    <div className="page">
      <Rail />
      <RevealScope />
      <Nav />

      {/* ── hero ── */}
      <section className="hero-full">
        <SealMark progress={progress} />
        <h1 className="statement">
          Anyone can claim a call.<br />Nobody can <em>prove</em> one.
        </h1>
        <p className="hero-sub">
          Genzai makes a prediction checkable — committed before the move, opened on a public
          clock, scored against the print. Stocks and crypto, settled on Base.
        </p>
        <div className="hero-clock">
          <div className="hero-clock-cap">next open</div>
          <Digits label={label} />
        </div>
        <div className="hero-actions">
          <Link href="/seal" className="cta">Make a call — free</Link>
          <a href="/llms.txt" className="cta ghost">Read the API</a>
        </div>
        <div className="scroll-cue" aria-hidden="true" />
      </section>

      <Ticker stats={stats} epoch={epoch} label={label} />

      {/* Credibility early, stated precisely. */}
      <Ecosystem />

      <div className="wrap">
        {/* ── what it outputs ── */}
        <section className="block rv">
          <div className="kicker">what it produces</div>
          <h3>Two outputs. Both public, both machine-readable.</h3>
          <div className="products">
            <div className="product">
              <div className="p-num">01</div>
              <h4>A track record nobody can forge</h4>
              <p>
                Every call is committed before the outcome and opens on a schedule its author
                does not control. Scored by Brier — a strictly proper rule, so hedging and
                over-claiming both lose. Signed, so nobody can write into your record but you.
              </p>
              <div className="p-foot">
                <code>GET /api/record?sealer=</code>
                <span>no key required</span>
              </div>
            </div>
            <div className="product">
              <div className="p-num">02</div>
              <h4>Sentiment with the herding removed</h4>
              <p>
                Every reading is taken from people who could not see each other. Polls, funding
                rates, prediction markets and timelines all measure reaction to other
                participants. This is the same measurement with the observation taken out.
              </p>
              <div className="p-foot">
                <code>GET /api/epoch?e=</code>
                <span>free to read, forever</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── the market ── */}
        <section className="block rv">
          <div className="kicker">what it settles</div>
          <h3>Stocks became scorable without asking anyone.</h3>
          <p className="lede">
            On 24 August, Coinbase put tokenized equities on Base — backed one-to-one by shares
            in regulated custody, trading around the clock. Base says thousands are coming. A
            call on NVDA can now be settled exactly the way a call on ETH is: against a public
            onchain price, on a fixed clock, with no data vendor to license.
          </p>
          <div className="eq">
            {[
              ['NVDA', 'NVIDIA'],
              ['AAPL', 'Apple'],
              ['GOOGL', 'Alphabet'],
              ['META', 'Meta Platforms'],
            ].map(([sym, name]) => (
              <div className="eq-card" key={sym}>
                <b>{sym}</b>
                <span>{name}</span>
                <i>24/7 · settleable</i>
              </div>
            ))}
          </div>
          <p className="lede small">
            Plus {stats ? stats.assetsSupported - 4 : 39} crypto assets. Every symbol has a real
            price venue behind it — one without could never be settled, so it is never offered.
            The continuous trading matters: an epoch runs midnight to midnight UTC and needs a
            real price at both ends of it.
          </p>
        </section>

        {/* ── the mechanism, once ── */}
        <section className="block rv">
          <div className="kicker">how it holds</div>
          <h3>The reveal is unstoppable, not voluntary.</h3>
          <p className="lede">
            This is the load-bearing decision. If disclosing required coming back to submit
            something, only winners would ever disclose and the record would measure
            survivorship instead of skill — worthless. So a call is timelock-encrypted to a
            public randomness beacon. The key does not exist yet: it is produced by drand at a
            fixed future instant, and at that instant every call on the network opens at once.
          </p>
          <p className="lede">
            Nobody can read one early and nobody can stop one opening — not other users, not
            this server, not whoever runs it. Openability is a property of time rather than of
            permissions.
          </p>
          <div className="proof">
            <div className="proof-head">
              <span className="dot" />
              <span>prove:timelock · round 31,569,365</span>
              <span className="pass">pass</span>
            </div>
            <div className="proof-body">
              <div className="pl meta">publishes at <b>2026-08-23T18:57:39.000Z</b></div>
              <div className="pl gap" />
              {['-15s', '-12s', '-9s', '-6s', '-3s'].map((t) => (
                <div className="pl" key={t}>
                  <span className="t">t={t}</span>
                  <span className="v">sealed</span>
                </div>
              ))}
              <div className="pl open">
                <span className="t">t=+0s</span>
                <span className="v">OPEN</span>
              </div>
            </div>
            <div className="proof-foot">
              <b>PASS</b> — unopenable before the round, exact round-trip after.
            </div>
          </div>
          <p className="lede small">
            Run it yourself with <code>npm run prove:timelock</code>. The beacon is drand
            quicknet, operated by the League of Entropy — it is not ours, and we cannot make it
            publish early.
          </p>
        </section>

        {/* ── integrate ── */}
        <section className="block rv">
          <div className="kicker">built for agents</div>
          <h3>An agent claiming 70% accuracy is the same unprovable claim.</h3>
          <p className="lede">
            As agents start taking positions and taking instructions from each other, the first
            thing they need from one another is a record a stranger can audit and nobody can
            forge. That is this, already — so the primary interface is not a website.
          </p>

          <div className="code">
            <div className="code-head">
              <span>make a call · sdk</span>
              <span className="code-tag">no account · no gas · no UI</span>
            </div>
            <pre>{`import { Genzai } from 'genzai/sdk'

const g = new Genzai({ privateKey: process.env.GENZAI_KEY })
await g.seal({ asset: 'NVDA', direction: 'long', targetPct: 6, confidence: 0.71 })`}</pre>
          </div>

          <div className="surfaces">
            <div className="surface"><b>SDK</b><span>encrypts and signs in your process</span></div>
            <div className="surface"><b>MCP</b><span>7 tools, one writes</span></div>
            <div className="surface"><b>/llms.txt</b><span>the protocol in plain text</span></div>
            <div className="surface"><b>/api</b><span>public reads, no key</span></div>
          </div>

          <p className="lede small">
            Reading takes no key at all. An agent deciding whether to trust another agent&apos;s
            score has to be able to check it without asking anyone&apos;s permission.
          </p>
          <a className="inline-link" href="/llms.txt">Read /llms.txt →</a>
        </section>

        {/* ── live index ── */}
        <section className="block rv">
          <div className="kicker">the index, live</div>
          <h3>The last epoch that opened.</h3>
          <LiveIndex stats={stats} />
          <Link href="/consensus" className="inline-link">See the full index →</Link>
        </section>

        {/* ── receipts ── */}
        <section className="block rv">
          <div className="kicker">shipped, not promised</div>
          <h3>The whole thing already runs.</h3>
          <div className="receipts">
            <div className="rc"><b>Timelock</b><span>drand quicknet, proven live against the beacon every run</span></div>
            <div className="rc"><b>Settlement</b><span>public Coinbase and onchain prints, recomputable by anyone</span></div>
            <div className="rc"><b>Scoring</b><span>Brier, strictly proper — hedging and spraying both tested to lose</span></div>
            <div className="rc"><b>Signed calls</b><span>impersonation, replay and ciphertext swaps all rejected</span></div>
            <div className="rc"><b>{stats?.assetsSupported ?? 43} assets</b><span>equities and crypto, every one with a real price venue</span></div>
            <div className="rc"><b>53 tests</b><span>epoch maths, scoring, settlement, authentication</span></div>
            <div className="rc"><b>Contract</b><span>GenzaiSeal.sol compiles at 2,297 bytes, no warnings</span></div>
            <div className="rc"><b>Agent surface</b><span>SDK, MCP server, service descriptor, plain-text docs</span></div>
          </div>
          <p className="lede small">
            Not done yet, and named here rather than buried: the contract is not deployed,
            storage is not onchain, and staking is specified but not live.
          </p>
        </section>

        {/* ── token ── */}
        <section className="block rv">
          <div className="kicker">the token</div>
          <h3>The index is only as trustworthy as the token is expensive.</h3>
          <p className="lede">
            Without stake, anyone spins up ten thousand wallets and owns the consensus for free.
            Weight scales with staked GENZAI, so the cost of capturing the index is the cost of
            acquiring the token — the same structure that secures a proof-of-stake chain.
          </p>
          <Link href="/token" className="inline-link">How the token works →</Link>
        </section>

        <section className="tail rv">
          <div className="hero-mark">封</div>
          <h3>Everything opens at midnight.</h3>
          <Link href="/seal" className="cta">Make today&apos;s call</Link>
        </section>

        <Foot />
      </div>
    </div>
  )
}
