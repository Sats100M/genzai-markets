'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Foot, useReveal, ChallengeLink } from '../components/chrome.tsx'
import { LoudBar, LoudHead } from '../components/loud.tsx'
import { roundForEpoch } from '../../lib/epoch.ts'
import { commitmentFor, sealMessage } from '../../lib/verify.ts'
import { RevealScope } from '../components/graphics.tsx'
import { AssetPicker } from '../components/asset-picker.tsx'

interface EpochState {
  epoch: number
  revealed: boolean
  sealCount: number
  unlockRound: number
  youSealed: boolean
  yourStreak: number
}

declare global {
  interface Window { ethereum?: { request(a: { method: string; params?: unknown[] }): Promise<any> } }
}

export default function SealPage() {
  const { epoch, label } = useReveal()
  const [addr, setAddr] = useState('')
  const [state, setState] = useState<EpochState | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState('')
  const [err, setErr] = useState('')

  const [asset, setAsset] = useState('ETH')
  const [direction, setDirection] = useState<'long' | 'short'>('long')
  const [magnitude, setMagnitude] = useState(8)
  const [confidence, setConfidence] = useState(70)
  const [why, setWhy] = useState('')

  const load = useCallback(async () => {
    const q = new URLSearchParams()
    if (addr) q.set('sealer', addr)
    const res = await fetch(`/api/epoch?${q}`)
    if (res.ok) setState(await res.json())
  }, [addr])

  useEffect(() => { load() }, [load])

  async function connect() {
    setErr('')
    if (!window.ethereum) { setErr('No wallet detected. Install a Base-compatible wallet to make a call.'); return }
    try {
      const [a] = await window.ethereum.request({ method: 'eth_requestAccounts' })
      setAddr(a)
    } catch { setErr('Wallet connection rejected.') }
  }

  async function seal() {
    if (!addr || busy) return
    setBusy(true); setErr(''); setStep('encrypting')
    try {
      // Encrypted here, in this browser. The plaintext never leaves the device,
      // so there is no instant at which the server could read the call.
      const { timelockEncrypt, HttpChainClient, HttpCachingChain, Buffer: TB } = await import('tlock-js')
      const { DRAND_CHAIN_HASH } = await import('../../lib/epoch.ts')
      const client = new HttpChainClient(new HttpCachingChain(`https://api.drand.sh/${DRAND_CHAIN_HASH}`))
      const payload = {
        asset, direction,
        targetPct: direction === 'long' ? magnitude : -magnitude,
        confidence: confidence / 100,
        note: why.trim() || undefined,
        epoch, sealer: addr,
      }
      const bytes = TB.from(new TextEncoder().encode(JSON.stringify(payload)))
      const ciphertext = await timelockEncrypt(roundForEpoch(epoch), bytes, client)

      // Signed, not just addressed. Without this the server would accept a call
      // claiming to be from any wallet, and a record anyone can write to is
      // worth nothing. It does not let anyone read the call early.
      setStep('sign to prove it is yours')
      const { toHex } = await import('viem')
      const message = sealMessage({ sealer: addr, epoch, commitment: commitmentFor(ciphertext) })
      const signature: string = await window.ethereum!.request({
        method: 'personal_sign',
        params: [toHex(message), addr],
      })

      setStep('locking')
      const res = await fetch('/api/seal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sealer: addr, ciphertext, signature }),
      })
      const json = await res.json()
      if (!res.ok) setErr(json.error ?? 'Call failed.')
      else await load()
    } catch (e) {
      setErr(`Could not lock: ${(e as Error).message}`)
    } finally { setBusy(false); setStep('') }
  }

  const round = state?.unlockRound ?? roundForEpoch(epoch)

  return (
    <div className="page">
      <RevealScope />
      <LoudBar />
      <LoudHead
        kicker="Make a call"
        title="Lock it before the move"
        sub="One per wallet per day. Free, no gas. Nobody reads it until midnight."
        kanji="封"
      />

      <section className="band ink lsec tight">
        <div className="band-in">
          <div className="lgrid g3">
            <div className="lcard stat">
              <div className="big">{state ? state.sealCount.toLocaleString() : '..'}</div>
              <div className="cap">Locked today</div>
            </div>
            <div className="lcard stat">
              <div className="big" style={{ color: 'var(--shu)' }}>{label}</div>
              <div className="cap">Until everything opens</div>
            </div>
            <div className="lcard stat">
              <div className="big">{state?.yourStreak ?? 0}</div>
              <div className="cap">Your streak</div>
            </div>
          </div>
        </div>
      </section>

      <section className="band ink lsec" style={{ paddingTop: 0 }}>
        <div className="band-in">
          {!addr ? (
            <div className="lpanel">
              <div className="lpanel-head">
                <span>Step 01</span>
                <span className="lpanel-tag">no gas, no fee</span>
              </div>
              <div className="lpanel-body">
                <h2 className="lh2" style={{ maxWidth: '16ch' }}>Connect a wallet to call it</h2>
                <p className="lp">
                  Your wallet is your identity and your signature. Nothing here touches your
                  funds and the call itself is encrypted before it leaves your browser.
                </p>
                <div className="lbtns">
                  <button className="lbtn" onClick={connect}>Connect wallet</button>
                </div>
              </div>
            </div>
          ) : state?.youSealed ? (
            <div className="lsealed rv">
              <div className="lsealed-mark">封</div>
              <h2 className="lh2">Your call is locked</h2>
              <p className="lp">
                It cannot be read, edited or withdrawn by you or by anyone else. At 00:00 UTC it
                opens on its own, alongside every other call. Miss a day and the streak resets.
                There is no way to backfill one.
              </p>
              <div className="lsealed-meta">unlocks at drand round {round.toLocaleString()}</div>
              <div className="lbtns"><ChallengeLink /></div>
            </div>
          ) : (
            <div className="lpanel rv">
              <div className="lpanel-head">
                <span>Your call · epoch {epoch}</span>
                <span className="lpanel-tag">encrypted before it is sent</span>
              </div>

              <div className="lpanel-body">
                <div className="lfield">
                  <label>Asset and direction</label>
                  <div className="call">
                    <AssetPicker value={asset} onChange={setAsset} />
                    <div className="seg">
                      <button className={direction === 'long' ? 'on' : ''} onClick={() => setDirection('long')}>LONG</button>
                      <button className={direction === 'short' ? 'on sh' : ''} onClick={() => setDirection('short')}>SHORT</button>
                    </div>
                  </div>
                </div>

                <div className="lfield">
                  <div className="lfield-row">
                    <label>How far it moves</label>
                    <b className={direction === 'long' ? 'up' : 'dn'}>
                      {direction === 'long' ? '+' : '-'}{magnitude}%
                    </b>
                  </div>
                  <input type="range" min={1} max={60} value={magnitude}
                    onChange={(e) => setMagnitude(+e.target.value)} />
                </div>

                <div className="lfield">
                  <div className="lfield-row">
                    <label>How sure you are</label>
                    <b>{confidence}%</b>
                  </div>
                  <input type="range" min={50} max={99} value={confidence}
                    onChange={(e) => setConfidence(+e.target.value)} />
                  <p className="lfield-note">
                    Scored by Brier rule. Claiming 99% and being wrong costs far more than
                    claiming 60% and being right earns, so overstating is never worth it.
                  </p>
                </div>

                <div className="lfield">
                  <label>Why (optional)</label>
                  <input className="why" value={why} maxLength={140}
                    placeholder="opens with everything else"
                    onChange={(e) => setWhy(e.target.value)} />
                </div>

                <button className="lbtn full" onClick={seal} disabled={busy}>
                  {busy ? (step || 'locking') : 'Lock this call'}
                </button>
                <p className="lfield-note center">
                  Encrypted in your browser before it is sent. Once locked you cannot change it.
                </p>
              </div>
            </div>
          )}

          {err && <div className="lalert">{err}</div>}

          <div style={{ marginTop: 30 }}>
            <Link href="/consensus" className="inline-link">See what the crowd called yesterday →</Link>
          </div>
        </div>
      </section>

      <div className="band ink">
        <div className="band-in"><Foot /></div>
      </div>
    </div>
  )
}
