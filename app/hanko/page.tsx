'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Foot } from '../components/chrome.tsx'
import { LoudBar, LoudHead } from '../components/loud.tsx'
import { RevealScope } from '../components/graphics.tsx'
import {
  hankoSvg, FOUNDING_SUPPLY, FOUNDING_CALLS, FOUNDING_WINDOW_DAYS,
} from '../../lib/hanko.ts'

/**
 * Hanko preview.
 *
 * Renders the seal inline rather than through /api/hanko so the whole
 * progression can be seen at once without forty image requests, and so this
 * page stays honest about what drives what: every stone below is the same
 * renderer reading a different record.
 */

const DEMO = '0x9a127ae501261a7c26Fd26671aaD15a24cf19770'

function Seal({
  address, calls = 0, streak = 0, skill = 0, founding, size = 180,
}: {
  address: string; calls?: number; streak?: number; skill?: number
  founding?: number; size?: number
}) {
  const svg = hankoSvg({ address, record: { calls, streak, skill }, founding, size })
  return <div className="seal-slot" dangerouslySetInnerHTML={{ __html: svg }} />
}

const STAGES = [
  { calls: 0, streak: 0, skill: 0, t: 'Day one', d: 'Minted. Uncarved stone, no record.' },
  { calls: 3, streak: 3, skill: 0.02, t: '3 calls', d: 'First marks bitten into the frame.' },
  { calls: 12, streak: 9, skill: 0.06, t: '12 calls', d: 'Character darkening, ring closing.' },
  { calls: 30, streak: 24, skill: 0.11, t: '30 calls', d: 'Fully cut. Inverts to shubun.' },
  { calls: 120, streak: 30, skill: 0.18, t: '120 calls', d: 'Frame dense, ring closed.' },
]

export default function HankoPage() {
  const [addr, setAddr] = useState(DEMO)
  const [calls, setCalls] = useState(30)
  const [streak, setStreak] = useState(18)
  const [skill, setSkill] = useState(0.1)

  return (
    <div className="page">
      <RevealScope />
      <LoudBar />
      <LoudHead
        kicker="判子"
        title="Your seal is your record"
        sub="Free to mint. Worth nothing on day one. The only thing that carves it is showing up and being right."
        kanji="判"
      />

      {/* ── progression ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">How it earns itself</div>
          <h2 className="lh2">A blank stone becomes a seal</h2>
          <p className="lp">
            Identity comes from your address and never changes: the proportions, the jitter of
            the cut edge, the angle it was pressed at. Everything else has to be earned.
          </p>
          <div className="seal-row">
            {STAGES.map((s) => (
              <div className="seal-card rv" key={s.t}>
                <Seal address={DEMO} calls={s.calls} streak={s.streak} skill={s.skill} />
                <b>{s.t}</b>
                <span>{s.d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── identity ── */}
      <section className="band ink lsec tight">
        <div className="band-in">
          <div className="lkick">Same record, different wallets</div>
          <h2 className="lh2">No two stones are cut alike</h2>
          <div className="seal-row">
            {[
              '0x9a127ae501261a7c26Fd26671aaD15a24cf19770',
              '0x336740f09da0bf1908b4548735c0c3cf1d1c1727',
              '0xBF10Dce9775ed5Eae22789638DA56C33b6c34633',
              '0x1bc4348bc797b632b13faa0e79b23d96f2c7b1dd',
              '0x853f5f1b92b16714fe6cda67caad0856b83c7ab9',
            ].map((a) => (
              <div className="seal-card rv" key={a}>
                <Seal address={a} calls={40} streak={22} skill={0.12} />
                <span className="mono">{a.slice(0, 6)}…{a.slice(-4)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── skill ── */}
      <section className="band ink lsec tight">
        <div className="band-in">
          <div className="lkick">The ink tells on you</div>
          <h2 className="lh2">A bad record looks like one</h2>
          <p className="lp">
            Skill desaturates the ink. A seal cannot advertise a record its holder does not
            have, which is the one thing this project cannot ship.
          </p>
          <div className="seal-row">
            {[
              [0.2, 'Strong', 'beats a coin comfortably'],
              [0.03, 'Positive', 'just ahead'],
              [-0.1, 'Negative', 'behind a coin'],
              [-0.6, 'Poor', 'well behind'],
            ].map(([sk, t, d]) => (
              <div className="seal-card rv" key={t as string}>
                <Seal address={DEMO} calls={60} streak={20} skill={sk as number} />
                <b>{t}</b>
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── founding seal ── */}
      <section className="band red lsec">
        <div className="band-in">
          <div className="lmast-kick">The scarce one</div>
          <h2 className="lasset-title">Founding Seal</h2>
          <p className="lasset-sub" style={{ marginBottom: 26 }}>
            {FOUNDING_SUPPLY} exist. Transferable, so it can carry a floor. Earned, not
            claimed: lock a call on {FOUNDING_CALLS} separate days inside the first{' '}
            {FOUNDING_WINDOW_DAYS}. There is no way to buy your way to one at mint, because
            the only input is turning up.
          </p>
          <div className="seal-row founding">
            {[1, 7, 42, 233, 500].map((num) => (
              <div className="seal-card dark rv" key={num}>
                <Seal address={DEMO} founding={num} size={170} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── playground ── */}
      <section className="band ink lsec">
        <div className="band-in">
          <div className="lkick">Try it</div>
          <h2 className="lh2">Any address, any record</h2>
          <div className="seal-play">
            <div className="seal-play-out">
              <Seal address={addr} calls={calls} streak={streak} skill={skill} size={260} />
            </div>
            <div className="seal-play-in">
              <div className="lfield">
                <label>Address</label>
                <input className="why" value={addr} onChange={(e) => setAddr(e.target.value)} spellCheck={false} />
              </div>
              <div className="lfield">
                <div className="lfield-row"><label>Calls</label><b>{calls}</b></div>
                <input type="range" min={0} max={200} value={calls} onChange={(e) => setCalls(+e.target.value)} />
              </div>
              <div className="lfield">
                <div className="lfield-row"><label>Streak</label><b>{streak}</b></div>
                <input type="range" min={0} max={30} value={streak} onChange={(e) => setStreak(+e.target.value)} />
              </div>
              <div className="lfield">
                <div className="lfield-row"><label>Skill</label><b>{skill.toFixed(2)}</b></div>
                <input type="range" min={-100} max={30} value={skill * 100}
                  onChange={(e) => setSkill(+e.target.value / 100)} />
              </div>
              <p className="lfield-note">
                A minted seal reads its record from settlement, never from inputs. This panel
                exists so you can see the range.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── status ── */}
      <section className="band ink lsec tight">
        <div className="band-in">
          <div className="lgrid g3">
            <div className="lcard">
              <span className="tag mute">Not built</span>
              <h4>The contract</h4>
              <p>
                Both tokens need GenzaiSeal.sol deployed to Base plus an ERC-721 and an onchain
                renderer. Nothing here is minted yet.
              </p>
            </div>
            <div className="lcard">
              <span className="tag blue">Live</span>
              <h4>The renderer</h4>
              <p>
                Deterministic SVG from address and record. Already the same code path a token
                would use for metadata.
              </p>
            </div>
            <div className="lcard">
              <span className="tag">Open</span>
              <h4>Soulbound or not</h4>
              <p>
                The hanko should not be transferable or a record becomes purchasable. The
                Founding Seal should be. That split is a decision, not a default.
              </p>
            </div>
          </div>
          <div className="lbtns" style={{ marginTop: 26 }}>
            <Link href="/seal" className="lbtn">Make a call</Link>
          </div>
        </div>
      </section>

      <div className="band ink">
        <div className="band-in"><Foot /></div>
      </div>
    </div>
  )
}
