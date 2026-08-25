import { timelockEncrypt, timelockDecrypt, HttpChainClient, HttpCachingChain } from 'tlock-js'
import { DRAND_CHAIN_HASH, roundForEpoch } from './epoch.ts'

/**
 * Timelock encryption against drand quicknet.
 *
 * A seal is encrypted to the drand round that publishes at the epoch's reveal
 * instant. Until the League of Entropy produces that round's signature, the
 * ciphertext is unopenable by everyone — the sealer, the operator of this site,
 * and any observer of the chain alike. When the round lands, every seal for that
 * epoch becomes readable simultaneously and permissionlessly.
 *
 * This is what makes the reveal unstoppable rather than voluntary, which is the
 * difference between measuring belief and measuring survivorship.
 */

const CHAIN_URL = `https://api.drand.sh/${DRAND_CHAIN_HASH}`

let cached: HttpChainClient | undefined
export function chainClient(): HttpChainClient {
  if (!cached) cached = new HttpChainClient(new HttpCachingChain(CHAIN_URL))
  return cached
}

/** The contents of a sealed call, before encryption. */
export interface SealPayload {
  asset: string
  direction: 'long' | 'short'
  /** Expected move over the horizon, in percent. Signed. */
  targetPct: number
  /** Self-reported confidence in [0,1] — the input to proper scoring. */
  confidence: number
  /** Free-text reasoning, revealed with everything else. */
  note?: string
  /** Epoch this seal belongs to, bound in so a ciphertext cannot be replayed. */
  epoch: number
  /** Address that sealed it, bound in so a ciphertext cannot be re-attributed. */
  sealer: string
}

export function encodePayload(p: SealPayload): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(p))
}

export function decodePayload(bytes: Uint8Array): SealPayload {
  return JSON.parse(new TextDecoder().decode(bytes))
}

/** Encrypt a payload so it can only be opened once `epoch` reveals. */
export async function sealForEpoch(payload: SealPayload, epoch: number): Promise<string> {
  const round = roundForEpoch(epoch)
  const bytes = Buffer.from(encodePayload(payload))
  return timelockEncrypt(round, bytes, chainClient())
}

/** Encrypt to an explicit round. Used by tests to target a few seconds out. */
export async function sealForRound(payload: SealPayload, round: number): Promise<string> {
  return timelockEncrypt(round, Buffer.from(encodePayload(payload)), chainClient())
}

export class NotYetUnlockedError extends Error {
  constructor(round: number) {
    super(`drand round ${round} has not published yet — this seal is not openable`)
    this.name = 'NotYetUnlockedError'
  }
}

/**
 * Open a seal. Throws until the target round publishes.
 * Callers must treat a throw as "not yet", never as "invalid".
 */
export async function openSeal(ciphertext: string): Promise<SealPayload> {
  const plain = await timelockDecrypt(ciphertext, chainClient())
  return decodePayload(new Uint8Array(plain))
}

/** Whether a seal is currently openable, without throwing. */
export async function isOpenable(ciphertext: string): Promise<boolean> {
  try {
    await timelockDecrypt(ciphertext, chainClient())
    return true
  } catch {
    return false
  }
}
