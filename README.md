# Genzai · 現在

**What does the world actually think, when nobody can see anyone else?**

Seal a call. Nobody can read it — not other sealers, not this server, not its operator.
At **00:00 UTC** the drand beacon publishes and every seal on earth opens at the same instant.

---

## Why this is a primitive and not an app

Every sentiment measure in existence is contaminated. Polls, Fear & Greed, prediction markets,
timelines — all of them let participants see each other, so they measure **herding**, not belief.
Reflexivity all the way down.

Remove the observation and you get something that has never existed: **uninfluenced, committed
crowd belief.** That is a new information object, and the index built from it is a public good any
app or agent on Base can read.

### The reveal must be unstoppable, not voluntary

This is the load-bearing design decision. If revealing required the sealer to come back and submit
a disclosure, only winners would ever disclose, and the index would measure **survivorship instead
of belief** — worthless.

So a seal is timelock-encrypted to the drand round that publishes at the epoch's reveal instant.
No party can open it early and no party can prevent it opening. Openability is a property of time,
not of permissions.

Proven against the live beacon, not asserted — `npm run prove:timelock`:

```
sealing to round 31569365, which publishes at 2026-08-23T18:57:39.000Z
  t=-15s  sealed
  t=-12s  sealed
  t=-9s   sealed
  t=-6s   sealed
  t=-3s   sealed
  t=+0s   OPEN
PASS: unopenable before the round, exact round-trip after.
```

---

## Scoring: why it cannot be farmed

Accuracy uses the **Brier score**, a strictly proper scoring rule. The two obvious attacks on any
reputation system both fail against it, and both failures are covered by tests:

| Attack | Why it fails |
|---|---|
| **Hedging** — claim 50% on everything, never be wrong | A proper rule means expected score is maximised *only* by reporting true belief. `test/scoring.test.ts` verifies no misreport beats honesty. |
| **Spraying** — 1,000 random confident calls, screenshot the winners | Confident-and-wrong costs far more than confident-and-right earns. 1,000 coin-flip calls at 90% confidence score **negative**. |

Sybil resistance comes from stake weighting: staking raises a call's weight, which raises the
**reputation at risk**, not just the reward.

---

## The token

GENZAI has exactly one load-bearing job: **it is the security budget of the index.**

The index is the product, so the moment it is worth reading it is worth manipulating — and
wallets are free. Weight in the index scales with staked GENZAI, which makes the cost of
capturing the consensus equal to the cost of acquiring the token. Same structure that secures a
proof-of-stake chain. Remove it and the product is trivially sybil-attacked.

> The index is only as trustworthy as the token is expensive.

That cuts both ways and the honest version matters: at a ~$16k market cap, majority influence
over the consensus is cheap. The product **requires** the token to appreciate before its central
claim holds. That is a genuine dependency, not a slogan.

| Mechanism | Status |
|---|---|
| Weight scales with stake — influence over the index, nothing else | designed |
| Slashing on confidently-wrong high-weight calls | designed |
| Free tier stays free at weight 1, permanently | live |
| Apps/agents paying to query the index, routed to buybacks | **speculative — no demand yet** |

The last row is deliberately labelled. The case for the token rests on the first two.

---

## Settlement: the half that makes the rest mean anything

An index of sealed opinions is worth nothing until somebody checks whether the opinions were any
good. Epoch E is scored over the **24 hours after it reveals** — 00:00 UTC on day E+1 to 00:00 UTC
on day E+2. Two properties make that the right window rather than a convenient one:

- Every call in the epoch is scored over the identical window, so no seal is advantaged by when in
  the sealing day it was written.
- The window opens at the exact instant the book becomes public, so the index published at reveal
  is a forecast of a future nobody has traded on yet — not a description of a move that already
  happened.

Prices resolve from Coinbase spot candles, or GeckoTerminal pool OHLCV for assets that only exist
onchain. Both endpoints are public and keyless, and both window boundaries are exact UTC midnights
known in advance, so **anyone can recompute every score in the system** and check the arithmetic. A
track record that exists only because this server asserts it is not a track record.

An asset whose nearest print is too far from a window boundary is returned **unsettled**, not
scored against a guess. GENZAI itself currently fails that test — the pool can go 39 hours without
a trade — and the system says so rather than inventing a number:

```
epoch 20686 settled over 2026-08-22T00:00:00Z → 2026-08-23T00:00:00Z
  ETH      2515.68 → 2422.00   -3.72%  (coinbase)
  BTC      78325.54 → 77054.44 -1.62%  (coinbase)
  SOL      93.73 → 93.80       +0.07%  (coinbase)
  GENZAI   unscored — nearest print is 39h from a window boundary — too thin to settle
  crowd skill -0.865 · caller skill -0.439
  right while alone: 0x55555555… short ETH · 88% disagreed
```

### The one number this all rests on

`crowdSkill` is the Brier skill of the uninfluenced consensus, scored as a single forecaster whose
stated probability of a rise is the weighted share of conviction pointing long. Above zero means
unobserved crowd belief beat a coin. Below zero means it did not.

It is published either way. An index that only reports its score when the score is flattering is
measuring survivorship again — the precise failure this product exists to remove. In the sample
above the crowd was heavily long into a down day and scored **−0.865**, and that is what the API
returns.

### Right while alone

Being right is common. Being right while the crowd went the other way, on a claim that was
encrypted before the fact and could not be edited after it, is the only version that cannot be
faked — and it is what the verdict card hands you at 00:00 UTC:

```
/api/card/verdict?e=<epoch>&sealer=<address>
```

The card refuses to render before the window closes. A verdict issued early would be a prediction
about a prediction.

## The daily loop

- One seal per address per epoch. Free — encrypted in-browser, no gas, no fee.
- Streaks continue only across consecutive epochs. A missed day resets to 1 and **there is no
  backfill** — enforced in the contract, not the UI.
- 00:00 UTC: everything opens at once. Appointment viewing.
- Your card shows you against the crowd, including how alone you were. Being right matters;
  being right *while alone* is what people actually want to prove.

---

## For agents

Genzai's output is a track record that cannot be faked and an index formed
without herding. Both are things a machine wants and neither has an interface
worth rendering, so the primary surface is code.

```ts
import { Genzai } from './sdk/index.ts'

const g = new Genzai({ privateKey: process.env.GENZAI_KEY })
await g.seal({ asset: 'ETH', direction: 'long', targetPct: 8, confidence: 0.72 })
```

Encryption happens in your process; the server receives ciphertext it cannot
read. Reading takes no key at all — `record()`, `index()`, `leaderboard()` and
`settlement()` are public, because an agent deciding whether to trust another
agent's score has to be able to audit it without asking permission.

| surface | for |
|---|---|
| `sdk/index.ts` | agents that run code — [readme](sdk/README.md) |
| `mcp/server.ts` | agents that call tools — `npm run mcp`, 7 tools, one writes |
| `GET /llms.txt` | the protocol in plain text, no markup |
| `GET /api` | service descriptor: endpoints, rules, assets |
| `npm run agent:demo` | a whole agent end to end in one file |

### Seals are authenticated

A seal carries an EIP-191 signature over `epoch`, `sealer` and
`keccak256(ciphertext)`. This is not decoration: without it the endpoint would
accept a seal attributed to any address, and a reputation a stranger can write
entries into is not a reputation. `test/verify.test.ts` covers impersonation,
replay into another epoch, and ciphertext substitution under a valid signature.

The signature and the timelock are independent, and both are needed. The
signature says **who** sealed. The timelock says **when** anyone — this server
included — is able to read it.

### The two rules that catch people

`confidence` is a probability in `[0,1]`. `0.7` means 70%, not 70.

Scoring is Brier and strictly proper, so reporting your true belief is the
maximum. Overstating is punished harder than understating is rewarded, and
hedging at 0.5 scores nothing. There is no farmable number.

## Layout

```
contracts/GenzaiSeal.sol   commit half — stores commitments, emits ciphertext in calldata.
                           Deliberately cannot decrypt; no privileged reader exists.
lib/epoch.ts               UTC-day epochs ↔ drand rounds. Overshoot is safe, undershoot is a leak.
lib/timelock.ts            drand quicknet timelock encrypt/open (bls-unchained-g1-rfc9380).
lib/scoring.ts             Brier scoring; index aggregation incl. division and conviction.
lib/prices.ts              Price at an exact past instant. Coinbase + GeckoTerminal, no key.
lib/settle.ts              Scores an epoch over the 24h after its reveal. Pure and recomputable.
lib/settlement-store.ts    Settled epochs, cached. Write-once — a score is a commitment.
lib/store.ts               Seal storage. Swappable — file store now, GenzaiSeal.sol next.
app/                       Countdown, seal composer, the index, the record.
```

`lib/store.ts` is the only trust shortcut and it is deliberately isolated: the trust-critical
property comes from browser-side timelock encryption, not from storage. What storage owes the
system is censorship resistance and permanence, which is the contract's job.

## Commands

```bash
npm run dev              # http://localhost:3000
npm test                 # 53 tests — epoch/round math, scoring, index, settlement, seal auth
npm run compile          # solc -> build/
npm run prove:timelock   # live proof a seal cannot open early
npm run demo:epoch       # full epoch: seal -> locked -> reveal -> verify -> index
npm run settle           # score every epoch whose 24h window has closed
npm run mcp              # MCP server over stdio (GENZAI_PRIVATE_KEY to seal)
npm run agent:demo       # a whole agent: seal, prove it is unreadable, read it back
npm run typecheck
```

## Status

Working: timelock seal/open, epoch and round arithmetic, Brier scoring, index aggregation,
settlement against live prices, track records and the leaderboard, seal/epoch/settlement/record
APIs, the seal, reveal and verdict cards, the UI, and a compiling contract (2,297 bytes, no
warnings). Agent surface: signed seals, the SDK, an MCP server, `/llms.txt` and `/api`.

Not done yet: contract deployment to Base (needs a funded deployer), swapping `store.ts` onto it,
the staking weight source, and the Proof-of-reveal artifact.

---

*Sealing is free and nothing here custodies funds. A seal is a statement of belief, not an order:
Genzai places no trades and gives no advice.*
