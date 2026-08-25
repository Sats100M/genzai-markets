import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Seal storage.
 *
 * This is the one component that is deliberately swappable. The trust-critical
 * property — that a seal cannot be read early — comes from timelock encryption
 * performed in the sealer's own browser, not from this layer. What this layer
 * owes the system is censorship resistance and permanent availability, which is
 * GenzaiSeal.sol's job on Base.
 *
 * Until the contract is deployed, seals land in a local file store. It is honest
 * about what it is: a staging area with the same interface, not a trust
 * assumption the finished product relies on.
 */

export interface StoredSeal {
  epoch: number
  sealer: string
  /** age-armored timelock ciphertext */
  ciphertext: string
  /** keccak256 of the ciphertext */
  commitment: string
  weight: number
  streak: number
  sealedAt: number
}

export interface SealStore {
  readonly kind: 'file' | 'contract'
  add(seal: StoredSeal): Promise<void>
  forEpoch(epoch: number): Promise<StoredSeal[]>
  hasSealed(epoch: number, sealer: string): Promise<boolean>
  streakOf(sealer: string): Promise<number>
  lastEpochOf(sealer: string): Promise<number | undefined>
}

const DIR = '.data'
const FILE = join(DIR, 'seals.json')

async function readAll(): Promise<StoredSeal[]> {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'))
  } catch {
    return []
  }
}

/** Serialises writes so concurrent seals cannot clobber each other. */
let writeChain: Promise<unknown> = Promise.resolve()
function serialise<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeChain.then(fn, fn)
  writeChain = next.catch(() => {})
  return next
}

export const fileStore: SealStore = {
  kind: 'file',

  async add(seal) {
    await serialise(async () => {
      const all = await readAll()
      if (all.some((s) => s.epoch === seal.epoch && s.sealer.toLowerCase() === seal.sealer.toLowerCase())) {
        throw new Error('already sealed this epoch')
      }
      all.push(seal)
      await mkdir(DIR, { recursive: true })
      await writeFile(FILE, JSON.stringify(all, null, 2))
    })
  },

  async forEpoch(epoch) {
    return (await readAll()).filter((s) => s.epoch === epoch)
  },

  async hasSealed(epoch, sealer) {
    const all = await readAll()
    return all.some((s) => s.epoch === epoch && s.sealer.toLowerCase() === sealer.toLowerCase())
  },

  async streakOf(sealer) {
    const mine = (await readAll())
      .filter((s) => s.sealer.toLowerCase() === sealer.toLowerCase())
      .sort((a, b) => b.epoch - a.epoch)
    if (mine.length === 0) return 0
    let streak = 1
    for (let i = 1; i < mine.length; i++) {
      if (mine[i].epoch === mine[i - 1].epoch - 1) streak++
      else break
    }
    return streak
  },

  async lastEpochOf(sealer) {
    const mine = (await readAll()).filter((s) => s.sealer.toLowerCase() === sealer.toLowerCase())
    return mine.length ? Math.max(...mine.map((s) => s.epoch)) : undefined
  },
}

export const store: SealStore = fileStore

/** Streak that a new seal for `epoch` would produce. */
export function nextStreak(last: number | undefined, epoch: number, current: number): number {
  if (last === undefined) return 1
  return last === epoch - 1 ? current + 1 : 1
}
