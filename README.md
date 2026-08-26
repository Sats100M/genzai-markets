# Genzai

**Prove you called it.**

Lock a prediction on a stock or a crypto asset. Nobody can read it, including
this server. At 00:00 UTC every call on the network opens at once and is scored
against the real price.

Two outputs, both public, both readable without a key:

- **A track record nobody can fake.** Committed before the outcome, opened on a
  schedule its author does not control, signed so only its owner can add to it.
- **Sentiment with the herding removed.** Everyone calls it blind, so the index
  measures belief rather than people reacting to each other.

---

## Why it holds

**The reveal is unstoppable, not voluntary.** If disclosing required coming back
to submit something, only winners would ever disclose and the record would
measure survivorship instead of skill. So a call is timelock-encrypted to a
drand round that has not published yet. The key does not exist. Nobody can read
one early and nobody can stop one opening.

```
npm run prove:timelock
```

Tries to open a sealed call every three seconds until its round lands. Fails
closed.

**Scoring cannot be farmed.** Brier is a strictly proper rule, so honesty is the
maximum. Hedging at 0.5 scores nothing and confident-and-wrong costs far more
than confident-and-right earns. Both attacks are covered in
`test/scoring.test.ts`.

**Calls are signed.** EIP-191 over epoch, sealer and `keccak256(ciphertext)`.
Without it the endpoint would accept a call attributed to any address, and a
record a stranger can write into is not a record. `test/verify.test.ts` covers
impersonation, replay and ciphertext substitution.

---

## For agents

The primary interface is code, not a website. Reading needs no key at all.

```ts
import { Genzai } from './sdk/index.ts'

const g = new Genzai({ privateKey: process.env.GENZAI_KEY })
await g.seal({ asset: 'NVDA', direction: 'long', targetPct: 6, confidence: 0.71 })
```

| surface | |
|---|---|
| `sdk/` | encrypts and signs in your process ([readme](sdk/README.md)) |
| `mcp/server.ts` | MCP over stdio, seven tools, one writes |
| `GET /llms.txt` | the protocol in plain text |
| `GET /api` | service descriptor: endpoints, rules, assets |

Two rules that catch people: `confidence` is a probability in `[0,1]`, and a
call cannot be edited or withdrawn.

---

## Coverage

43 assets, every one with a real price venue behind it. An asset that cannot be
settled is never offered.

Coinbase B20 tokenized equities on Base (NVDA, AAPL, GOOGL, META) plus 39 crypto
assets. The equities trade continuously, which is what makes a midnight to
midnight epoch scorable on them.

> Coinbase Exchange lists a `META-USD` product and it is **Metaplex**, not Meta
> Platforms. Equities are priced from their B20 pools for this reason. Official
> B20 tokens live at addresses prefixed `0xb2000000000000000000`.

---

## Layout

```
lib/epoch.ts       UTC-day epochs to drand rounds. Overshoot is safe, undershoot leaks.
lib/timelock.ts    drand quicknet encrypt/open.
lib/verify.ts      Sealer authentication. Signature binds epoch, sealer, ciphertext.
lib/assets.ts      The asset catalogue. prices.ts derives its venues from this.
lib/scoring.ts     Brier scoring, index aggregation, division and conviction.
lib/prices.ts      Price at an exact past instant. Coinbase and GeckoTerminal, no key.
lib/settle.ts      Scores an epoch over the 24h after reveal. Pure and recomputable.
lib/hanko.ts       The seal renderer. Address gives identity, record gives everything else.
lib/store.ts       Seal storage. Swappable, file store now, GenzaiSeal.sol next.
app/               Site, API routes, share cards.
sdk/  mcp/         Agent surfaces.
```

`lib/store.ts` is the only trust shortcut and it is deliberately isolated. The
trust-critical property comes from client-side timelock encryption, not from
storage.

---

## Running it

No configuration. No API keys. No accounts. Clone, install, run.

```bash
npm install
npm run dev              # http://localhost:3000
npm test                 # 53 tests
npm run typecheck
npm run prove:timelock   # live proof a call cannot open early
npm run e2e              # signed submit, plus every rejection path
npm run demo:epoch       # full epoch: lock, locked, reveal, verify, index
npm run agent:demo       # one agent end to end
npm run settle           # score every epoch whose window has closed
npm run mcp              # MCP server over stdio
npm run compile          # solc to build/
npm run brand            # regenerate favicon and X assets
```

The only environment variables anywhere are for *clients* of this service, not
for running it: `GENZAI_PRIVATE_KEY` and `GENZAI_ENDPOINT` configure the SDK and
the MCP server. The site and the API need nothing.

---

## Status

**Live:** timelock, epoch and beacon arithmetic, Brier scoring, index
aggregation, settlement against public prices, signed calls, track records and
leaderboard, all APIs, the SDK, the MCP server, the site.

**Not done:** `GenzaiSeal.sol` compiles at 2,297 bytes but is not deployed.
Storage is not onchain. Staking and slashing are specified but not live. The
Hanko and Founding Seal are designed and rendered but not minted.

---

*Calling is free and nothing here holds funds. A call is a statement of belief,
not an order. Genzai places no trades and gives no advice.*
