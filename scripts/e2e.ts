/**
 * End-to-end against the running app: encrypt the way the browser does,
 * submit, and confirm the server cannot expose anything before the reveal.
 */
import { sealForEpoch, type SealPayload } from '../lib/timelock.ts'
import { epochAt } from '../lib/epoch.ts'

const BASE = process.env.BASE_URL ?? 'http://localhost:3111'
const epoch = epochAt(Math.floor(Date.now() / 1000))

const SEALERS: Array<[string, Omit<SealPayload, 'epoch' | 'sealer'>]> = [
  ['0x1111111111111111111111111111111111111111', { asset: 'ETH', direction: 'long', targetPct: 9, confidence: 0.75, note: 'range reclaim' }],
  ['0x2222222222222222222222222222222222222222', { asset: 'ETH', direction: 'long', targetPct: 14, confidence: 0.9 }],
  ['0x3333333333333333333333333333333333333333', { asset: 'ETH', direction: 'short', targetPct: -11, confidence: 0.85, note: 'crowded long' }],
  ['0x4444444444444444444444444444444444444444', { asset: 'GENZAI', direction: 'long', targetPct: 55, confidence: 0.8, note: '現在' }],
]

const post = (body: unknown) =>
  fetch(`${BASE}/api/seal`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

console.log(`epoch ${epoch} @ ${BASE}\n`)

console.log('1. submitting seals (encrypted client-side)')
let lastCipher = ''
for (const [sealer, p] of SEALERS) {
  const ciphertext = await sealForEpoch({ ...p, epoch, sealer }, epoch)
  lastCipher = ciphertext
  const res = await post({ sealer, ciphertext })
  const json = await res.json()
  console.log(`   ${sealer.slice(0, 10)}…  ${res.status}  ${JSON.stringify(json)}`)
}

console.log('\n2. duplicate seal from the same address')
const dup = await post({ sealer: SEALERS[0][0], ciphertext: lastCipher })
console.log(`   ${dup.status}  ${JSON.stringify(await dup.json())}`)

console.log('\n3. plaintext submission (must be refused)')
const plain = await post({ sealer: '0x5555555555555555555555555555555555555555', ciphertext: '{"asset":"ETH","direction":"long"}' })
console.log(`   ${plain.status}  ${JSON.stringify(await plain.json())}`)

console.log('\n4. bad address')
const bad = await post({ sealer: 'not-an-address', ciphertext: lastCipher })
console.log(`   ${bad.status}  ${JSON.stringify(await bad.json())}`)

console.log('\n5. what the server will disclose before the reveal')
const state = await (await fetch(`${BASE}/api/epoch?sealer=${SEALERS[0][0]}`)).json()
console.log(`   sealCount     ${state.sealCount}`)
console.log(`   youSealed     ${state.youSealed}   streak ${state.yourStreak}`)
console.log(`   revealed      ${state.revealed}`)
console.log(`   index         ${JSON.stringify(state.index)}`)
console.log(`   seals         ${JSON.stringify(state.seals)}`)

const leaked = state.index !== null || state.seals !== null
console.log(leaked ? '\nFAIL: contents exposed before the reveal' : '\nPASS: count is public, contents are not.')
process.exit(leaked ? 1 : 0)
