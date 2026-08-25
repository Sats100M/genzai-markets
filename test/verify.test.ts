import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts'
import { commitmentFor, sealMessage, verifySeal } from '../lib/verify.ts'

/**
 * Sealer authentication.
 *
 * The property under test is the one the whole reputation claim rests on: a
 * track record must be unforgeable by anyone other than the key that owns it.
 * Each case below is an attack that used to succeed against this endpoint,
 * because before signatures it accepted any well-formed address.
 */

const CIPHERTEXT = '-----BEGIN AGE ENCRYPTED FILE-----\nc2VhbGVk\n-----END AGE ENCRYPTED FILE-----'
const EPOCH = 20_689

const agent = privateKeyToAccount(generatePrivateKey())
const attacker = privateKeyToAccount(generatePrivateKey())

async function signAs(
  account: typeof agent,
  over: { sealer: string; epoch: number; ciphertext: string },
): Promise<string> {
  return account.signMessage({
    message: sealMessage({
      sealer: over.sealer,
      epoch: over.epoch,
      commitment: commitmentFor(over.ciphertext),
    }),
  })
}

describe('sealer authentication', () => {
  test('a seal signed by its own sealer verifies', async () => {
    const signature = await signAs(agent, {
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
    })
    const res = await verifySeal({
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
      signature,
    })
    assert.equal(res.ok, true)
  })

  test('impersonation fails — you cannot seal as an address you do not hold', async () => {
    // The attacker signs correctly, but claims to be the agent. This is exactly
    // what an unauthenticated endpoint accepted.
    const signature = await signAs(attacker, {
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
    })
    const res = await verifySeal({
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
      signature,
    })
    assert.equal(res.ok, false)
  })

  test('replay into another epoch fails', async () => {
    const signature = await signAs(agent, {
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
    })
    const res = await verifySeal({
      sealer: agent.address,
      epoch: EPOCH + 1,
      ciphertext: CIPHERTEXT,
      signature,
    })
    assert.equal(res.ok, false)
  })

  test('swapping the ciphertext under a valid signature fails', async () => {
    // Otherwise an intermediary could keep the signature and substitute a
    // different sealed call, which would let it author someone else's record.
    const signature = await signAs(agent, {
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
    })
    const res = await verifySeal({
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT.replace('c2VhbGVk', 'dGFtcGVyZWQ'),
      signature,
    })
    assert.equal(res.ok, false)
  })

  test('a missing or malformed signature is rejected, not ignored', async () => {
    for (const signature of ['', 'not-hex', '0x']) {
      const res = await verifySeal({
        sealer: agent.address,
        epoch: EPOCH,
        ciphertext: CIPHERTEXT,
        signature,
      })
      assert.equal(res.ok, false, `accepted signature: ${JSON.stringify(signature)}`)
    }
  })

  test('the signed message binds all three facts', () => {
    const base = { sealer: agent.address, epoch: EPOCH, commitment: commitmentFor(CIPHERTEXT) }
    const msg = sealMessage(base)
    assert.notEqual(msg, sealMessage({ ...base, epoch: EPOCH + 1 }))
    assert.notEqual(msg, sealMessage({ ...base, sealer: attacker.address }))
    assert.notEqual(msg, sealMessage({ ...base, commitment: commitmentFor('other') }))
  })

  test('the sealer address is case-insensitive', async () => {
    // Wallets hand back checksummed addresses; agents often store lowercase.
    // Rejecting on case alone would be a confusing failure with no security value.
    const signature = await signAs(agent, {
      sealer: agent.address,
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
    })
    const res = await verifySeal({
      sealer: agent.address.toLowerCase(),
      epoch: EPOCH,
      ciphertext: CIPHERTEXT,
      signature,
    })
    assert.equal(res.ok, true)
  })
})
