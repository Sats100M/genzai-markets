'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Nav, Foot, Countdown, useReveal, Rail, ChallengeLink } from '../components/chrome.tsx'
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
  const { epoch } = useReveal()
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
    if (!window.ethereum) { setErr('No wallet detected. Install a Base-compatible wallet to seal.'); return }
    try {
      const [a] = await window.ethereum.request({ method: 'eth_requestAccounts' })
      setAddr(a)
    } catch { setErr('Wallet connection rejected.') }
  }

  async function seal() {
    if (!addr || busy) return
    setBusy(true); setErr(''); setStep('encrypting to the beacon')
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

      // Signed, not just addressed. Without this the server would accept a seal
      // claiming to be from any wallet, and a track record anyone can write to
      // is worth nothing. The signature proves authorship; it does not let
      // anyone read the call early — the timelock still decides that.
      setStep('sign to prove it is yours')
      const { toHex } = await import('viem')
      const message = sealMessage({ sealer: addr, epoch, commitment: commitmentFor(ciphertext) })
      const signature: string = await window.ethereum!.request({
        method: 'personal_sign',
        params: [toHex(message), addr],
      })

      setStep('sealing')
      const res = await fetch('/api/seal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sealer: addr, ciphertext, signature }),
      })
      const json = await res.json()
      if (!res.ok) setErr(json.error ?? 'Seal failed.')
      else await load()
    } catch (e) {
      setErr(`Could not seal: ${(e as Error).message}`)
    } finally { setBusy(false); setStep('') }
  }

  const round = state?.unlockRound ?? roundForEpoch(epoch)

  return (
    <div className="page">
      <Rail />
      <RevealScope />
      <Nav />
      <div className="wrap narrow">
        <Countdown meridian />

        <section className="tension rv">
          <div>
            <div className="n">{state ? state.sealCount.toLocaleString() : '—'}</div>
            <div className="l">sealed today</div>
          </div>
          <div>
            <div className="n g">UNKNOWN</div>
            <div className="l">contents</div>
          </div>
          <div>
            <div className="n">{state?.yourStreak ?? 0}</div>
            <div className="l">your streak</div>
          </div>
        </section>

        {!addr ? (
          <>
            <button className="big-btn ghost" onClick={connect}>Connect wallet to seal</button>
            <div className="under">Sealing is free. No gas, no fee, one per wallet per day.</div>
          </>
        ) : state?.youSealed ? (
          <div className="vault rv">
            <div className="hanko">封</div>
            <h3>Your call is sealed.</h3>
            <p>
              It cannot be read, edited or withdrawn — by you or by anyone else. At 00:00 UTC it
              opens on its own, alongside every other seal. Miss a day and the streak resets;
              there is no way to backfill one.
            </p>
            <div className="hash">unlocks at drand round {round.toLocaleString()}</div>
            <div className="share"><ChallengeLink /></div>
          </div>
        ) : (
          <section className="panel rv">
            <div className="panel-cap">your call · epoch {epoch}</div>

            <div className="call">
              <AssetPicker value={asset} onChange={setAsset} />
              <div className="seg">
                <button className={direction === 'long' ? 'on' : ''} onClick={() => setDirection('long')}>LONG</button>
                <button className={direction === 'short' ? 'on sh' : ''} onClick={() => setDirection('short')}>SHORT</button>
              </div>
            </div>

            <div className="dial">
              <div className="dial-head">
                <span>how far it moves</span>
                <b className={direction === 'long' ? 'up' : 'dn'}>
                  {direction === 'long' ? '+' : '−'}{magnitude}%
                </b>
              </div>
              <input type="range" min={1} max={60} value={magnitude}
                onChange={(e) => setMagnitude(+e.target.value)} />
            </div>

            <div className="dial">
              <div className="dial-head">
                <span>how sure you are</span>
                <b>{confidence}%</b>
              </div>
              <input type="range" min={50} max={99} value={confidence}
                onChange={(e) => setConfidence(+e.target.value)} />
              <div className="dial-note">
                Scored by Brier rule. Claiming 99% and being wrong costs far more than claiming
                60% and being right earns — so overstating this is never worth it.
              </div>
            </div>

            <input className="why" value={why} maxLength={140}
              placeholder="why? — opens with everything else"
              onChange={(e) => setWhy(e.target.value)} />

            <button className="big-btn" onClick={seal} disabled={busy}>
              {busy ? (step || 'sealing…') : 'SEAL IT'}
            </button>
            <div className="under">
              Encrypted in your browser before it is sent. Once sealed you cannot change it.
            </div>
          </section>
        )}

        {err && <div className="alert">{err}</div>}

        <div className="after-seal">
          <Link href="/consensus" className="inline-link">See what the crowd sealed yesterday →</Link>
        </div>

        <Foot />
      </div>
    </div>
  )
}
