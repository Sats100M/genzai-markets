/**
 * A whole agent, end to end, in one file.
 *
 * Generates an identity, seals a call, proves the call is unreadable, then reads
 * back the public state any other agent could read about it. Run it against a
 * local instance and watch the properties hold rather than take them on trust:
 *
 *   GENZAI_ENDPOINT=http://localhost:3000 npm run agent:demo
 *
 * With no GENZAI_PRIVATE_KEY set it mints a throwaway key, so this is safe to
 * run repeatedly — each run is simply a different agent with no history.
 */

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { Genzai, DEFAULT_ENDPOINT } from '../sdk/index.ts'
import { isOpenable } from '../lib/timelock.ts'
import { sealForEpoch } from '../lib/timelock.ts'
import { epochAt } from '../lib/epoch.ts'

const endpoint = process.env.GENZAI_ENDPOINT ?? DEFAULT_ENDPOINT
const key = (process.env.GENZAI_PRIVATE_KEY as `0x${string}`) ?? generatePrivateKey()
const agent = new Genzai({ privateKey: key, endpoint })

const line = (k: string, v: unknown) => console.log(`  ${k.padEnd(16)} ${v}`)

console.log(`\nendpoint ${endpoint}`)
console.log(`agent    ${agent.address}\n`)

// ── 1. what can be sealed, and how long is left ──────────────────────────────
const before = await agent.epoch()
console.log('epoch')
line('number', before.epoch)
line('seals in', before.sealCount)
line('opens in', `${agent.untilReveal()}s`)
line('contents', before.seals === null ? 'null — unreadable by anyone, including the server' : 'READABLE')

// ── 2. the property, demonstrated rather than asserted ───────────────────────
// Encrypt a throwaway payload to this epoch's round and try to open it now.
const probe = await sealForEpoch(
  {
    asset: 'ETH', direction: 'long', targetPct: 1, confidence: 0.5,
    epoch: epochAt(Math.floor(Date.now() / 1000)), sealer: agent.address!,
  },
  before.epoch,
)
console.log('\ntimelock')
line('openable now', (await isOpenable(probe)) ? 'YES — BROKEN' : 'no, as designed')

// ── 3. seal ──────────────────────────────────────────────────────────────────
console.log('\nsealing')
try {
  const res = await agent.seal({
    asset: 'ETH',
    direction: 'long',
    targetPct: 8,
    confidence: 0.72,
    note: 'demo agent',
  })
  line('epoch', res.epoch)
  line('streak', res.streak)
  line('opens at', new Date(res.opensAt * 1000).toISOString())
  line('commitment', res.commitment.slice(0, 18) + '…')
} catch (err) {
  line('refused', (err as Error).message)
}

// ── 4. one per epoch, enforced ───────────────────────────────────────────────
try {
  await agent.seal({ asset: 'BTC', direction: 'short', targetPct: 5, confidence: 0.6 })
  line('second seal', 'ACCEPTED — BROKEN')
} catch (err) {
  line('second seal', `refused — ${(err as Error).message}`)
}

// ── 5. what everyone else can see about this agent ───────────────────────────
const after = await agent.epoch()
console.log('\npublic state')
line('seals in', after.sealCount)
line('you sealed', after.youSealed)
line('contents', after.seals === null ? 'still null — nothing leaks by sealing' : 'READABLE')

const record = await agent.record()
line('epochs settled', record.epochsSettled)
line('crowd skill', record.crowdSkill.toFixed(4))
line('beats a coin', record.crowdBeatsCoin)

console.log('\nnothing above required an account, a dashboard, or a browser.\n')
