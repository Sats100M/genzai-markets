import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { EpochSettlement } from './settle.ts'

/**
 * Settled epochs, cached.
 *
 * Settlement is a pure function of two public prints, so this is a cache rather
 * than a source of truth — anyone can delete the file and recompute every score
 * from the same endpoints. That is the point: a track record that only exists
 * because this server says so is not a track record.
 *
 * It is written once per epoch and never rewritten. A score that can be revised
 * after the fact is not a commitment, and the whole product is commitment.
 */

const DIR = '.data'
const FILE = join(DIR, 'settlements.json')

async function readAll(): Promise<EpochSettlement[]> {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'))
  } catch {
    return []
  }
}

let writeChain: Promise<unknown> = Promise.resolve()
function serialise<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeChain.then(fn, fn)
  writeChain = next.catch(() => {})
  return next
}

export const settlements = {
  async all(): Promise<EpochSettlement[]> {
    return (await readAll()).sort((a, b) => a.epoch - b.epoch)
  },

  async get(epoch: number): Promise<EpochSettlement | undefined> {
    return (await readAll()).find((s) => s.epoch === epoch)
  },

  async has(epoch: number): Promise<boolean> {
    return (await readAll()).some((s) => s.epoch === epoch)
  },

  /** Record a settlement. Refuses to overwrite one that already exists. */
  async put(settlement: EpochSettlement): Promise<void> {
    await serialise(async () => {
      const all = await readAll()
      if (all.some((s) => s.epoch === settlement.epoch)) {
        throw new Error(`epoch ${settlement.epoch} is already settled — scores are not revisable`)
      }
      all.push(settlement)
      await mkdir(DIR, { recursive: true })
      await writeFile(FILE, JSON.stringify(all, null, 2))
    })
  },
}
