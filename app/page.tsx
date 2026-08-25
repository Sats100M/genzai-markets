'use client'

import Link from 'next/link'
import { Nav, Foot, Rail, useReveal } from './components/chrome.tsx'
import { Digits, RevealScope, SealMark } from './components/graphics.tsx'
import { LiveIndex, Ticker, useStats } from './components/stats.tsx'
import { Ecosystem } from './components/ecosystem.tsx'

/**
 * The landing page.
 *
 * Rewritten for a single reading: someone should know what this is inside five
 * seconds without finishing a paragraph. The previous version explained itself
 * in prose, which meant the idea only arrived for people already willing to
 * read three sections of it.
 *
 * So the argument is carried by structure instead of sentences. Four steps say
 * how it works. Two cards say what comes out. Everything is short lines, and no
 * paragraph runs past two of them.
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
          Prove you <em>called it</em>.
        </h1>
        <p className="hero-sub">
          Lock a prediction today. It opens tomorrow at midnight, public and scored.
          Nobody can read it early. Nobody can delete it after.
        </p>
        <div className="hero-clock">
          <div className="hero-clock-cap">next open</div>
          <Digits label={label} />
        </div>
        <div className="hero-actions">
          <Link href="/seal" className="cta">Make a call, free</Link>
          <a href="/llms.txt" className="cta ghost">Read the API</a>
        </div>
        <div className="scroll-cue" aria-hidden="true" />
      </section>

      <Ticker stats={stats} epoch={epoch} label={label} />
      <Ecosystem />

      <div className="wrap">
        {/* ── the whole product, in four beats ── */}
        <section className="block rv">
          <div className="kicker">how it works</div>
          <div className="flow">
            <div className="fl">
              <span className="fl-n">01</span>
              <b>Call it</b>
              <span>NVDA up 6%. 71% sure.</span>
            </div>
            <div className="fl">
              <span className="fl-n">02</span>
              <b>It locks</b>
              <span>Encrypted on your device. Unreadable by anyone.</span>
            </div>
            <div className="fl">
              <span className="fl-n">03</span>
              <b>Midnight opens it</b>
              <span>Every call on the network, same instant.</span>
            </div>
            <div className="fl">
              <span className="fl-n">04</span>
              <b>Scored</b>
              <span>Against the real price. Added to your record.</span>
            </div>
          </div>
          <p className="lede">
            You cannot edit it, withdraw it, or bury the wrong ones. That is the point.
          </p>
        </section>

        {/* ── what comes out ── */}
        <section className="block rv">
          <div className="kicker">what you get</div>
          <div className="products">
            <div className="product">
              <div className="p-num">01</div>
              <h4>A record nobody can fake</h4>
              <p>
                Locked before the outcome. Opened on a clock you do not control.
                Signed, so only you can add to it.
              </p>
              <div className="p-foot">
                <code>GET /api/record?sealer=</code>
                <span>no key</span>
              </div>
            </div>
            <div className="product">
              <div className="p-num">02</div>
              <h4>Sentiment without the herd</h4>
              <p>
                Everyone calls it blind. No copying, no cascade, no posturing.
                Polls and prediction markets cannot do this.
              </p>
              <div className="p-foot">
                <code>GET /api/epoch?e=</code>
                <span>free forever</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── market ── */}
        <section className="block rv">
          <div className="kicker">what you can call</div>
          <h3>Stocks, now that they trade onchain.</h3>
          <p className="lede">
            Coinbase put tokenized equities on Base on 24 August. They trade around the
            clock, so a call on NVDA settles exactly like a call on ETH.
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
                <i>24/7 · live</i>
              </div>
            ))}
          </div>
          <p className="lede small">
            Plus {stats ? stats.assetsSupported - 4 : 39} crypto assets. Every one has a real
            price behind it, or it is not offered.
          </p>
        </section>

        {/* ── proof ── */}
        <section className="block rv">
          <div className="kicker">check it yourself</div>
          <h3>We tried to open a locked call early.</h3>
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
                  <span className="v">locked</span>
                </div>
              ))}
              <div className="pl open">
                <span className="t">t=+0s</span>
                <span className="v">OPEN</span>
              </div>
            </div>
            <div className="proof-foot">
              <b>PASS</b> · unopenable before the round, exact round-trip after.
            </div>
          </div>
          <p className="lede small">
            Run it with <code>npm run prove:timelock</code>. The clock is drand, run by the
            League of Entropy. It is not ours and we cannot make it publish early.
          </p>
        </section>

        {/* ── agents ── */}
        <section className="block rv">
          <div className="kicker">built for agents</div>
          <h3>An agent claiming 70% accuracy cannot prove it either.</h3>
          <p className="lede">
            Agents need records other agents can audit. That is this. So the main
            interface is not a website.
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
            <div className="surface"><b>SDK</b><span>encrypts and signs locally</span></div>
            <div className="surface"><b>MCP</b><span>7 tools, one writes</span></div>
            <div className="surface"><b>/llms.txt</b><span>protocol in plain text</span></div>
            <div className="surface"><b>/api</b><span>public reads, no key</span></div>
          </div>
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
          <div className="kicker">already shipped</div>
          <h3>All of this runs today.</h3>
          <div className="receipts">
            <div className="rc"><b>Timelock</b><span>drand quicknet, proven live every run</span></div>
            <div className="rc"><b>Settlement</b><span>public prices, anyone can recompute</span></div>
            <div className="rc"><b>Scoring</b><span>Brier. Hedging and spraying both tested to lose</span></div>
            <div className="rc"><b>Signed calls</b><span>impersonation and replay both rejected</span></div>
            <div className="rc"><b>{stats?.assetsSupported ?? 43} assets</b><span>stocks and crypto, all settleable</span></div>
            <div className="rc"><b>53 tests</b><span>epochs, scoring, settlement, auth</span></div>
            <div className="rc"><b>Contract</b><span>2,297 bytes, compiles clean</span></div>
            <div className="rc"><b>Agent surface</b><span>SDK, MCP, docs, descriptor</span></div>
          </div>
          <p className="lede small">
            Not done: the contract is not deployed, storage is not onchain, staking is
            specified but not live.
          </p>
        </section>

        {/* ── token ── */}
        <section className="block rv">
          <div className="kicker">the token</div>
          <h3>The index is only as trustworthy as the token is expensive.</h3>
          <p className="lede">
            Without stake, anyone spins up ten thousand wallets and owns the consensus for
            free. Weight scales with staked GENZAI, so capturing the index costs what the
            token costs.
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
