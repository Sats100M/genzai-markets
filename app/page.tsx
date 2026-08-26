'use client'

import Link from 'next/link'
import { Foot, useReveal } from './components/chrome.tsx'
import { LoudBar } from './components/loud.tsx'
import { RevealScope } from './components/graphics.tsx'
import { useStats } from './components/stats.tsx'
import { Partners } from './components/partners.tsx'
import { TokenBar, TokenQuick } from './components/token-bar.tsx'

/**
 * The landing page, loud.
 *
 * Earlier versions were built on restraint and could not read as anything but a
 * quiet art project. This inverts the same palette: vermillion as a colour
 * field instead of a hairline, 2-3px outlines, heavy sans at display size, and
 * the kanji blown up into a graphic rather than kept as a 26px mark. Grounds
 * alternate ink and red so the page has rhythm visible from across a room.
 */

const STEPS = [
  ['01', 'Call it', 'NVDA up 6%. 71% sure.'],
  ['02', 'It locks', 'Encrypted on your device. Unreadable by anyone.'],
  ['03', 'Midnight', 'Every call on the network opens at once.'],
  ['04', 'Scored', 'Against the real price. Onto your record.'],
]


export default function Landing() {
  const stats = useStats()

  return (
    <div className="page">
      <RevealScope />
      <LoudBar />

      {/* ── hero ── */}
      <section className="band ink lhero">
        <div className="lhero-kanji" aria-hidden="true">封</div>
        <div className="lhero-in">
          <div className="tagline">
            <span className="pulse" /> Stocks and crypto, live on Base
          </div>
          <h1 className="lhead">
            Prove you <em>called it</em>
          </h1>
          <p className="lsub">
            Lock a prediction today. It opens tomorrow at midnight, public and scored.
            Nobody can read it early. Nobody can delete it after.
          </p>
          <div className="lbtns">
            <Link href="/seal" className="lbtn">Make a call</Link>
            <a href="/llms.txt" className="lbtn ghost">Read the API</a>
          </div>
          <TokenQuick />
        </div>
      </section>

      {/* ── how, on red ── */}
      <section className="band red">
        <div className="steps-red">
          {STEPS.map(([num, title, body]) => (
            <div className="step-red" key={num}>
              <div className="num">{num}</div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── outputs ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">What you get</div>
          <h2 className="lh2">Two outputs. Both public.</h2>
          <div className="lgrid g2">
            <div className="lcard rv">
              <span className="tag">Output 01</span>
              <h4>A record nobody can fake</h4>
              <p>
                Locked before the outcome, opened on a clock you do not control, signed so
                only you can add to it.
              </p>
              <code>GET /api/record?sealer=</code>
            </div>
            <div className="lcard rv">
              <span className="tag">Output 02</span>
              <h4>Sentiment without the herd</h4>
              <p>
                Everyone calls it blind. No copying, no cascade. Polls and prediction markets
                cannot do this.
              </p>
              <code>GET /api/epoch?e=</code>
            </div>
          </div>
        </div>
      </section>

      {/* ── coverage ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">What you can call</div>
          <h2 className="lh2">Stocks, now that they trade onchain</h2>
          <p className="lp">
            Coinbase put tokenized equities on Base on 24 August. They trade around the clock,
            so a call on NVDA settles exactly like a call on ETH.
          </p>
          <div className="lgrid g4">
            {[
              ['NVDA', 'NVIDIA'],
              ['AAPL', 'Apple'],
              ['GOOGL', 'Alphabet'],
              ['META', 'Meta Platforms'],
            ].map(([sym, name]) => (
              <div className="lcard rv" key={sym}>
                <span className="tag">Equity</span>
                <h4>{sym}</h4>
                <p>{name}</p>
              </div>
            ))}
          </div>
          <p className="lp dim">
            Plus {stats ? stats.assetsSupported - 4 : 39} crypto assets. Every one has a real
            price behind it, or it is not offered.
          </p>
        </div>
      </section>

      {/* ── proof ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Check it yourself</div>
          <h2 className="lh2">We tried to open a locked call early</h2>
          <div className="proof rv">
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
          <p className="lp dim">
            Run it with <code>npm run prove:timelock</code>. The clock is drand, run by the
            League of Entropy. It is not ours and we cannot make it publish early.
          </p>
        </div>
      </section>

      {/* ── agents ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Built for agents</div>
          <h2 className="lh2">Agents cannot prove it either</h2>
          <p className="lp">
            An agent claiming 70% accuracy has the same problem you do. Agents need records
            other agents can audit. So the main interface is not a website.
          </p>
          <div className="code rv">
            <div className="code-head">
              <span>make a call · sdk</span>
              <span className="code-tag">no account · no gas · no UI</span>
            </div>
            <pre>{`import { Genzai } from 'genzai/sdk'

const g = new Genzai({ privateKey: process.env.GENZAI_KEY })
await g.seal({ asset: 'NVDA', direction: 'long', targetPct: 6, confidence: 0.71 })`}</pre>
          </div>
          <div className="lgrid g4">
            {[
              ['SDK', 'Encrypts and signs locally'],
              ['MCP', '7 tools, one writes'],
              ['/llms.txt', 'Protocol in plain text'],
              ['/api', 'Public reads, no key'],
            ].map(([t, d]) => (
              <div className="lcard rv" key={t}>
                <span className="tag mute">{t}</span>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── token ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">The token</div>
          <h2 className="lh2">Stake secures the index</h2>
          <p className="lp">
            Without stake, anyone spins up ten thousand wallets and owns the consensus for
            free. Weight scales with staked GENZAI, so capturing the index costs what the
            token costs.
          </p>
          <TokenBar />
          <Link href="/token" className="inline-link">How the token works →</Link>
        </div>
      </section>

      {/* ── partners ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Partners</div>
          <h2 className="lh2">Who we build with</h2>
          <Partners />
        </div>
      </section>

      {/* ── status ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Already shipped</div>
          <h2 className="lh2">All of this runs today</h2>
          <div className="lgrid g4">
            {[
              ['Timelock', 'drand quicknet, proven live every run'],
              ['Settlement', 'public prices, anyone can recompute'],
              ['Scoring', 'Brier. Hedging and spraying both lose'],
              ['Signed calls', 'impersonation and replay rejected'],
              [`${stats?.assetsSupported ?? 43} assets`, 'stocks and crypto, all settleable'],
              ['53 tests', 'epochs, scoring, settlement, auth'],
              ['Contract', '2,297 bytes, compiles clean'],
              ['Agent surface', 'SDK, MCP, docs, descriptor'],
            ].map(([t, d]) => (
              <div className="lcard rv" key={t}>
                <h4>{t}</h4>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <p className="lp dim">
            Not done: the contract is not deployed, storage is not onchain, staking is
            specified but not live.
          </p>
        </div>
      </section>

      {/* ── close, on red ── */}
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
