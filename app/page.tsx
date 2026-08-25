'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Foot, useReveal } from './components/chrome.tsx'
import { RevealScope, SealMark } from './components/graphics.tsx'
import { LiveIndex, useStats } from './components/stats.tsx'
import { RELATIONS } from './components/ecosystem.tsx'

/**
 * The landing page, as a spec sheet.
 *
 * Every earlier pass rewrote the copy and kept the shape: a centred prose
 * column, nine sections of rule-kicker-heading-paragraph. That shape was the
 * thing that made it read the same however the words changed, so it is gone.
 *
 * Sections are numbered rows in a two-column reference layout. The left rail
 * says what a row is, the right side carries it, and content lives in bordered
 * cells rather than in paragraphs. Same palette, same faces.
 */

/** A numbered row. The rail is the table of contents, in place. */
function Row({
  n, title, sub, children,
}: { n: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="row-doc rv">
      <div className="rd-label">
        <div className="rd-label-inner">
          <span className="n">{n}</span>
          <span className="t">{title}</span>
          {sub && <span className="s">{sub}</span>}
        </div>
      </div>
      <div className="rd-body">{children}</div>
    </section>
  )
}

function Bar({ label, epoch }: { label: string; epoch: number }) {
  const path = usePathname()
  const nav = [
    { href: '/seal', label: 'Call' },
    { href: '/consensus', label: 'Index' },
    { href: '/token', label: 'Token' },
  ]
  return (
    <div className="bar">
      <div className="bar-in">
        <Link href="/" className="bar-brand">
          <span className="nb-seal">現</span>
          <span className="nb-name">GENZAI</span>
        </Link>
        <nav className="bar-nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? 'on' : ''}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="bar-clock">
          <span className="bar-dot" />
          <span>epoch {epoch}</span>
          <span>opens in</span>
          <b>{label}</b>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const { progress, epoch, label } = useReveal()
  const stats = useStats()
  const n = (v: number | undefined, f = '..') => (v === undefined ? f : v.toLocaleString())

  return (
    <div className="page">
      <RevealScope />
      <Bar label={label} epoch={epoch} />

      <div className="doc">
        {/* ── statement ── */}
        <section className="row-hero">
          <div className="hero-rail">
            <SealMark progress={progress} />
          </div>
          <div className="hero-body">
            <h1 className="statement-doc">
              Prove you <em>called it</em>.
            </h1>
            <p className="hero-lede">
              Lock a prediction today. It opens tomorrow at midnight, public and scored.
              Nobody can read it early. Nobody can delete it after.
            </p>
            <div className="hero-cta">
              <Link href="/seal" className="btn">Make a call</Link>
              <a href="/llms.txt" className="btn line">Read the API</a>
            </div>
          </div>
        </section>

        {/* ── live state ── */}
        <Row n="00" title="Live" sub="Computed, not written down.">
          <div className="cells c4">
            <div className="cell">
              <span className="k dim">sealed today</span>
              <span className="fig">{n(stats?.sealsToday)}</span>
            </div>
            <div className="cell">
              <span className="k dim">on record</span>
              <span className="fig">{n(stats?.totalSeals)}</span>
            </div>
            <div className="cell">
              <span className="k dim">assets</span>
              <span className="fig">{n(stats?.assetsSupported)}</span>
            </div>
            <div className="cell">
              <span className="k dim">drand round</span>
              <span className="fig">{n(stats?.unlockRound)}</span>
            </div>
          </div>
        </Row>

        {/* ── mechanism ── */}
        <Row n="01" title="How it works" sub="Four steps. No account, no gas.">
          <div className="cells c4">
            <div className="cell">
              <span className="k">step 01</span>
              <b>Call it</b>
              <span>NVDA up 6%. 71% sure.</span>
            </div>
            <div className="cell">
              <span className="k">step 02</span>
              <b>It locks</b>
              <span>Encrypted on your device. Unreadable by anyone.</span>
            </div>
            <div className="cell">
              <span className="k">step 03</span>
              <b>Midnight opens it</b>
              <span>Every call on the network, same instant.</span>
            </div>
            <div className="cell">
              <span className="k">step 04</span>
              <b>Scored</b>
              <span>Against the real price. Added to your record.</span>
            </div>
          </div>
          <p className="note">
            You cannot edit it, withdraw it, or bury the wrong ones. That is the point.
          </p>
        </Row>

        {/* ── outputs ── */}
        <Row n="02" title="Outputs" sub="Both public. Reading needs no key.">
          <div className="cells c2">
            <div className="cell">
              <span className="k">output 01</span>
              <b>A record nobody can fake</b>
              <span>
                Locked before the outcome, opened on a clock you do not control, signed so
                only you can add to it.
              </span>
              <code>GET /api/record?sealer=</code>
            </div>
            <div className="cell">
              <span className="k">output 02</span>
              <b>Sentiment without the herd</b>
              <span>
                Everyone calls it blind. No copying, no cascade. Polls and prediction markets
                cannot do this.
              </span>
              <code>GET /api/epoch?e=</code>
            </div>
          </div>
        </Row>

        {/* ── coverage ── */}
        <Row n="03" title="Coverage" sub="Stocks and crypto, all settleable.">
          <p className="tight">
            Coinbase put tokenized equities on Base on 24 August. They trade around the clock,
            so a call on NVDA settles exactly like a call on ETH.
          </p>
          <div className="cells c4">
            {[
              ['NVDA', 'NVIDIA'],
              ['AAPL', 'Apple'],
              ['GOOGL', 'Alphabet'],
              ['META', 'Meta Platforms'],
            ].map(([sym, name]) => (
              <div className="cell" key={sym}>
                <span className="k">equity</span>
                <b>{sym}</b>
                <span>{name}</span>
              </div>
            ))}
          </div>
          <p className="note">
            Plus {stats ? stats.assetsSupported - 4 : 39} crypto assets. Every one has a real
            price behind it, or it is not offered.
          </p>
        </Row>

        {/* ── proof ── */}
        <Row n="04" title="Proof" sub="Run it yourself: npm run prove:timelock">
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
          <p className="note">
            The clock is drand, run by the League of Entropy. It is not ours and we cannot make
            it publish early.
          </p>
        </Row>

        {/* ── agents ── */}
        <Row n="05" title="For agents" sub="The main interface is not a website.">
          <p className="tight">
            An agent claiming 70% accuracy cannot prove it either. Agents need records other
            agents can audit. That is this.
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
          <div className="cells c4">
            <div className="cell"><span className="k dim">sdk</span><span>encrypts and signs locally</span></div>
            <div className="cell"><span className="k dim">mcp</span><span>7 tools, one writes</span></div>
            <div className="cell"><span className="k dim">/llms.txt</span><span>protocol in plain text</span></div>
            <div className="cell"><span className="k dim">/api</span><span>public reads, no key</span></div>
          </div>
        </Row>

        {/* ── index ── */}
        <Row n="06" title="The index" sub="Last epoch that opened.">
          <LiveIndex stats={stats} />
          <Link href="/consensus" className="inline-link">Full index →</Link>
        </Row>

        {/* ── ecosystem ── */}
        <Row n="07" title="Ecosystem" sub="Stated as what each actually is.">
          <div className="cells c3">
            {RELATIONS.map((r) => (
              <div className="cell" key={r.name}>
                <span className={`k ${r.kind === 'partner' ? '' : r.kind === 'ecosystem' ? 'ai' : 'dim'}`}>
                  {r.kind}
                </span>
                <b>{r.name}</b>
                <span>{r.role}</span>
              </div>
            ))}
          </div>
        </Row>

        {/* ── status ── */}
        <Row n="08" title="Status" sub="Shipped and not shipped, both named.">
          <dl className="dlist">
            <div className="drow"><dt>timelock</dt><dd>drand quicknet, proven live against the beacon every run</dd></div>
            <div className="drow"><dt>settlement</dt><dd>public prices, recomputable by anyone</dd></div>
            <div className="drow"><dt>scoring</dt><dd>Brier. Hedging and spraying both tested to lose</dd></div>
            <div className="drow"><dt>auth</dt><dd>signed calls. Impersonation and replay both rejected</dd></div>
            <div className="drow"><dt>tests</dt><dd><b>53</b> passing</dd></div>
            <div className="drow"><dt>contract</dt><dd><b>2,297 bytes</b>, compiles clean, <b>not deployed</b></dd></div>
            <div className="drow"><dt>storage</dt><dd>file store. <b>Not onchain yet</b></dd></div>
            <div className="drow"><dt>staking</dt><dd>specified, <b>not live</b></dd></div>
          </dl>
        </Row>

        {/* ── token ── */}
        <Row n="09" title="Token" sub="Why one exists at all.">
          <h2>The index is only as trustworthy as the token is expensive.</h2>
          <p>
            Without stake, anyone spins up ten thousand wallets and owns the consensus for
            free. Weight scales with staked GENZAI, so capturing the index costs what the
            token costs.
          </p>
          <Link href="/token" className="inline-link">How the token works →</Link>
        </Row>

        <Row n="10" title="Start" sub="One call per address per day.">
          <h2>Everything opens at midnight.</h2>
          <div className="hero-cta">
            <Link href="/seal" className="btn">Make today&apos;s call</Link>
          </div>
        </Row>

        <Foot />
      </div>
    </div>
  )
}
