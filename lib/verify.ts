import { keccak256, toHex, verifyMessage } from 'viem'

/**
 * Sealer authentication.
 *
 * The seal endpoint used to accept any well-formed address, which meant anyone
 * could submit a seal attributed to anyone. For a daily curiosity that is
 * untidy. For a track record it is fatal: a reputation that a stranger can write
 * entries into is not a reputation, and an agent choosing whether to trust
 * another agent's Brier skill needs the score to be unforgeable in the same way
 * the reveal is.
 *
 * So a seal now carries a signature over the three facts that must not be
 * substitutable:
 *
 *   sealer      — recovered from the signature, so it cannot be claimed
 *   epoch       — bound in, so a valid seal cannot be replayed into another day
 *   commitment  — keccak256 of the ciphertext, so the sealed contents cannot be
 *                 swapped out from under a signature that was made for others
 *
 * EIP-191 personal_sign, because every wallet and every agent key library can
 * produce it without a typed-data schema to agree on first.
 *
 * Note what this does *not* do: it does not let the server read a call, and it
 * is not a key the server holds. Authentication and confidentiality stay
 * separate — the signature proves who sealed, the timelock decides when anyone
 * (this server included) can read it.
 */

/** keccak256 of the armored ciphertext. The same value stored on the seal. */
export function commitmentFor(ciphertext: string): `0x${string}` {
  return keccak256(toHex(ciphertext))
}

/**
 * The exact bytes a sealer signs.
 *
 * Kept deliberately human-readable: an agent operator approving this in a wallet
 * should be able to see what it commits to. Any change to this string is a
 * breaking protocol change — old signatures will not verify against a new one.
 */
export function sealMessage(params: {
  sealer: string
  epoch: number
  commitment: string
}): string {
  return [
    'Genzai seal',
    `epoch: ${params.epoch}`,
    `sealer: ${params.sealer.toLowerCase()}`,
    `commitment: ${params.commitment.toLowerCase()}`,
  ].join('\n')
}

export interface SealAuth {
  sealer: string
  epoch: number
  ciphertext: string
  signature: string
}

export type VerifyResult =
  | { ok: true; commitment: `0x${string}` }
  | { ok: false; reason: string }

/**
 * Verify that `signature` was produced by `sealer` over this exact seal.
 *
 * Returns a reason rather than throwing, because every failure here is a client
 * error the caller should be told about precisely — an agent debugging its
 * signing code at 3am deserves better than "400".
 */
export async function verifySeal(auth: SealAuth): Promise<VerifyResult> {
  const { sealer, epoch, ciphertext, signature } = auth

  if (!signature || typeof signature !== 'string' || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    return { ok: false, reason: 'signature must be a 0x-prefixed hex string' }
  }

  const commitment = commitmentFor(ciphertext)
  const message = sealMessage({ sealer, epoch, commitment })

  let valid = false
  try {
    valid = await verifyMessage({
      address: sealer as `0x${string}`,
      message,
      signature: signature as `0x${string}`,
    })
  } catch (err) {
    return { ok: false, reason: `signature could not be checked: ${(err as Error).message}` }
  }

  if (!valid) {
    return {
      ok: false,
      reason:
        'signature does not match the sealer for this epoch and ciphertext — ' +
        'sign the exact message from sealMessage(), and re-sign if either changes',
    }
  }

  return { ok: true, commitment }
}
