/**
 * End-to-end against the running app: encrypt the way a client does, sign the
 * way a client does, submit, and confirm the server cannot expose anything
 * before the reveal.
 *
 *   BASE_URL=http://localhost:3000 npm run e2e
 *
 * Uses real generated keys rather than the fixed 0x1111… addresses this used
 * before signatures existed. Every case below is a rejection path except the
 * first, so a run that prints all 200s is a failing run.
 */
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts'
import { sealForEpoch, type SealPayload } from '../lib/timelock.ts'
import { epochAt } from '../lib/epoch.ts'
import { commitmentFor, sealMessage } from '../lib/verify.ts'

const BASE = process.env.BASE_URL ?? 'http://localhost:3000'
const epoch = epochAt(Math.floor(Date.now() / 1000))

const CALLS: Array<Omit<SealPayload, 'epoch' | 'sealer'>> = [
  { asset: 'ETH', direction: 'long', targetPct: 9, confidence: 0.75, note: 'range reclaim' },
  { asset: 'NVDA', direction: 'long', targetPct: 6, confidence: 0.7 },
  { asset: 'ETH', direction: 'short', targetPct: -11, confidence: 0.85, note: 'crowded long' },
]

const post = (body: unknown) =>
  fetch(`${BASE}/api/seal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

/** Sign exactly as the SDK and the browser do. */
async function signed(account: ReturnType<typeof privateKeyToAccount>, ciphertext: string) {
  return account.signMessage({
    message: sealMessage({ sealer: account.address, epoch, commitment: commitmentFor(ciphertext) }),
  })
}

console.log(`epoch ${epoch} @ ${BASE}\n`)

console.log('1. signed submissions (encrypted client-side)')
const accounts = CALLS.map(() => privateKeyToAccount(generatePrivateKey()))
let lastCipher = ''
for (let i = 0; i < CALLS.length; i++) {
  const account = accounts[i]
  const ciphertext = await sealForEpoch({ ...CALLS[i], epoch, sealer: account.address }, epoch)
  lastCipher = ciphertext
  const res = await post({ sealer: account.address, ciphertext, signature: await signed(account, ciphertext) })
  console.log(`   ${account.address.slice(0, 10)}…  ${res.status}  ${JSON.stringify(await res.json())}`)
}

console.log('\n2. duplicate from the same address (expect 409)')
const dupCipher = await sealForEpoch({ ...CALLS[0], epoch, sealer: accounts[0].address }, epoch)
const dup = await post({
  sealer: accounts[0].address, ciphertext: dupCipher,
  signature: await signed(accounts[0], dupCipher),
})
console.log(`   ${dup.status}  ${JSON.stringify(await dup.json())}`)

console.log('\n3. no signature (expect 401)')
const unsigned = await post({ sealer: accounts[0].address, ciphertext: lastCipher })
console.log(`   ${unsigned.status}  ${JSON.stringify(await unsigned.json())}`)

console.log('\n4. impersonation: valid signature, someone else’s address (expect 401)')
const victim = privateKeyToAccount(generatePrivateKey())
const forged = await post({
  sealer: victim.address, ciphertext: lastCipher,
  signature: await signed(accounts[0], lastCipher),
})
console.log(`   ${forged.status}  ${JSON.stringify(await forged.json())}`)

console.log('\n5. plaintext submission (expect 400)')
const stranger = privateKeyToAccount(generatePrivateKey())
const plaintext = '{"asset":"ETH","direction":"long"}'
const plain = await post({
  sealer: stranger.address, ciphertext: plaintext,
  signature: await signed(stranger, plaintext),
})
console.log(`   ${plain.status}  ${JSON.stringify(await plain.json())}`)

console.log('\n6. what the server will disclose before the reveal')
const state = await (await fetch(`${BASE}/api/epoch?sealer=${accounts[0].address}`)).json()
console.log(`   sealCount     ${state.sealCount}`)
console.log(`   youSealed     ${state.youSealed}   streak ${state.yourStreak}`)
console.log(`   revealed      ${state.revealed}`)
console.log(`   index         ${JSON.stringify(state.index)}`)
console.log(`   seals         ${JSON.stringify(state.seals)}`)

const leaked = state.index !== null || state.seals !== null
console.log(leaked ? '\nFAIL: contents exposed before the reveal' : '\nPASS: count is public, contents are not.')
process.exit(leaked ? 1 : 0)
