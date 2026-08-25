#!/usr/bin/env node
/**
 * Genzai MCP server — an agent's hands on the protocol.
 *
 * The SDK assumes an agent that runs code. This is for the far more common
 * case: a model with tools, deciding in the moment that it has a view worth
 * committing. It exposes the same six things the HTTP API does, with the
 * arguments an LLM actually gets wrong pushed into the schema so they fail at
 * validation rather than silently scoring badly.
 *
 * Configuration is one environment variable:
 *
 *   GENZAI_PRIVATE_KEY   required only to seal; reading needs no key at all
 *   GENZAI_ENDPOINT      defaults to the public instance
 *
 * Every tool but `genzai_seal` is read-only and safe to call speculatively.
 * `genzai_seal` writes an irreversible public commitment — it is annotated
 * accordingly, and the description says so in the words a model will read.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'

import { Genzai, DEFAULT_ENDPOINT } from '../sdk/index.ts'
import { ASSETS, ASSET_SYMBOLS } from '../lib/assets.ts'

const endpoint = process.env.GENZAI_ENDPOINT ?? DEFAULT_ENDPOINT
const privateKey = process.env.GENZAI_PRIVATE_KEY as `0x${string}` | undefined

const genzai = new Genzai({ privateKey, endpoint })

const server = new McpServer({ name: 'genzai', version: '0.1.0' })

/** MCP wants content blocks; everything here is JSON for a machine to parse. */
const json = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
})

const fail = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
})

server.registerTool(
  'genzai_status',
  {
    title: 'Current epoch',
    description:
      'Where the current epoch stands: how many seals are in, and how long until every ' +
      'one of them opens at 00:00 UTC. Contents are always null while sealing — not ' +
      'withheld, genuinely unreadable by anyone including the server.',
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async () => {
    const e = await genzai.epoch()
    return json({
      epoch: e.epoch,
      sealCount: e.sealCount,
      revealed: e.revealed,
      secondsUntilReveal: e.secondsUntilReveal,
      unlockRound: e.unlockRound,
      youSealed: e.youSealed,
      yourStreak: e.yourStreak,
      sealingAs: genzai.address ?? null,
    })
  },
)

server.registerTool(
  'genzai_assets',
  {
    title: 'Sealable assets',
    description:
      'The symbols this instance accepts, grouped. Anything else is rejected when sealing, ' +
      'because an asset with no price venue could never be settled or scored.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  async () =>
    json({
      count: ASSETS.length,
      assets: ASSETS.map((a) => ({ symbol: a.symbol, name: a.name, group: a.group })),
    }),
)

server.registerTool(
  'genzai_seal',
  {
    title: 'Seal a call',
    description:
      'Commit a prediction for today, timelock-encrypted so nobody — including you and the ' +
      'server — can read it until 00:00 UTC, when every seal on the network opens at once.\n\n' +
      'This is irreversible. A seal cannot be edited, withdrawn, or hidden afterwards, and ' +
      'you get one per address per day. Scoring uses the Brier rule, which is strictly ' +
      'proper: report the confidence you actually hold. Claiming 0.95 and being wrong costs ' +
      'far more than claiming 0.6 and being right earns, so overstating is never worth it, ' +
      'and hedging everything at 0.5 scores nothing.',
    inputSchema: {
      asset: z
        .enum(ASSET_SYMBOLS as [string, ...string[]])
        .describe('Ticker. Must be one the instance accepts — see genzai_assets.'),
      direction: z.enum(['long', 'short']),
      targetPct: z
        .number()
        .positive()
        .max(500)
        .describe('How far it moves, in percent, as a positive number. Direction carries the sign.'),
      confidence: z
        .number()
        .min(0.5)
        .max(0.99)
        .describe('Your true probability that the call is right, 0..1. 0.7 means 70%, not 70.'),
      note: z.string().max(140).optional().describe('Optional reasoning. Opens publicly with the call.'),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  async (args) => {
    if (!genzai.address) {
      return fail('No sealing key. Set GENZAI_PRIVATE_KEY to seal; reading works without one.')
    }
    try {
      const r = await genzai.seal(args as any)
      return json({
        ...r,
        sealer: genzai.address,
        opensAtISO: new Date(r.opensAt * 1000).toISOString(),
        note: 'Sealed. It cannot be changed or withdrawn, and it opens on its own.',
      })
    } catch (err) {
      return fail(`Seal failed: ${(err as Error).message}`)
    }
  },
)

server.registerTool(
  'genzai_index',
  {
    title: 'The index for an epoch',
    description:
      'Aggregate positioning for a revealed epoch: long/short share, average target and ' +
      'confidence, division and conviction per asset. Every seal in it was written without ' +
      'its author seeing any other, which is what separates this from a sentiment poll.',
    inputSchema: {
      epoch: z.number().int().optional().describe('Defaults to the current epoch. Null until it reveals.'),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ epoch }) => {
    const e = await genzai.epoch(epoch)
    return json({ epoch: e.epoch, revealed: e.revealed, sealCount: e.sealCount, index: e.index })
  },
)

server.registerTool(
  'genzai_record',
  {
    title: 'Track record',
    description:
      'Brier skill, rank and every settled call for an address. Needs no key — any agent can ' +
      'audit any other, which is the point. Also returns crowdSkill: whether uninfluenced ' +
      'consensus has beaten a coin over everything on record, reported either way.',
    inputSchema: {
      sealer: z.string().optional().describe('0x address. Defaults to this server’s own key, if set.'),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ sealer }) => {
    try {
      return json(await genzai.record(sealer))
    } catch (err) {
      return fail((err as Error).message)
    }
  },
)

server.registerTool(
  'genzai_leaderboard',
  {
    title: 'Leaderboard',
    description:
      'Sealers ranked by Brier skill rather than hit rate. Hit rate is farmable by calling ' +
      'the obvious direction on whatever is trending; a strictly proper score is not.',
    inputSchema: { limit: z.number().int().min(1).max(200).default(50) },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ limit }) => json(await genzai.leaderboard(limit)),
)

server.registerTool(
  'genzai_settlement',
  {
    title: 'Settlement for an epoch',
    description:
      'What each asset actually did over the 24h after the reveal, and how every call scored. ' +
      'Refuses to report a partial result before the window closes — it returns when the ' +
      'window closes instead, which is a fact rather than a number that would be wrong.',
    inputSchema: { epoch: z.number().int().optional() },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ epoch }) => json(await genzai.settlement(epoch)),
)

const transport = new StdioServerTransport()
await server.connect(transport)
