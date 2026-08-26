# Tweets

Ready to post. Work down the list, do not post them in a block.

**Rules of thumb**
- Two to four a day. Space them out.
- No emojis, no gm, no rocket. The voice is flat and certain. That is the differentiator on a timeline where everyone is shouting.
- Never claim a user count or a track record you do not have yet. Everything here is either true today or is a statement about the product rather than about traction.
- The link is `genzai.markets`. Put it in the reply, not the tweet, until the account has traction.

---

## 1. The relaunch thread

Post this first. Pin it.

**1/**
> Every "I called it" screenshot is worthless.
>
> Cropped, posted after the fact, wrong ones quietly deleted.
>
> So we built the thing that makes a call impossible to fake.

**2/**
> Lock a prediction today.
>
> It is encrypted on your device. Nobody can read it. Not other users, not our server, not us.
>
> At 00:00 UTC every call on the network opens at once.

**3/**
> The key does not exist yet.
>
> It gets produced by a public randomness beacon at a fixed future instant.
>
> Nobody can read a call early. Nobody can stop one opening. Not even us.

**4/**
> Which means the reveal is unstoppable, not voluntary.
>
> That is the whole design. If disclosing were optional, only winners would disclose, and you would be measuring survivorship instead of skill.

**5/**
> Scoring is the Brier rule.
>
> Claim 95% and be wrong, it costs far more than claiming 60% and being right earns.
> Hedge everything at 50%, you score nothing.
>
> There is no clever number. Honesty is the maximum.

**6/**
> You can call stocks now.
>
> Coinbase put tokenized equities on Base. NVDA, AAPL, GOOGL, META, trading around the clock.
>
> A call on NVDA settles exactly like a call on ETH. Against a public price, on a fixed clock.

**7/**
> 43 assets. Stocks and crypto.
>
> Free. No gas. One call per wallet per day.
>
> You cannot edit it, withdraw it, or bury the wrong ones. That is the point.
>
> genzai.markets

---

## 2. Standalone hooks

Post one every few days. These are the ones that travel.

1. > Anyone can claim a call. Nobody can prove one.

2. > Your track record is whatever you say it is. That is the problem.

3. > Wall Street publishes price targets nobody grades.
   >
   > Largest body of public forecasting on earth. Almost entirely unaudited.

4. > Every sentiment indicator measures people reacting to each other.
   >
   > Polls. Funding rates. Prediction markets. The timeline.
   >
   > Nobody has ever measured what a crowd thinks when it cannot see itself.

5. > "I called it" is not a claim. It is a screenshot.

6. > The only honest prediction is one you made before the outcome and cannot take back.

7. > Locked before the move. Opened at midnight. Scored against the print.
   >
   > That is the entire product.

8. > Being right matters.
   >
   > Being right while everyone else was wrong is what you actually want to prove.

9. > If you have to trust me that I called it, I did not call it.

10. > There is no version of this where you quietly delete the bad ones.

11. > A prediction market tells you what people will pay.
    >
    > This tells you what they actually think. Different number.

12. > Analysts move firms and the record does not follow them.
    >
    > Onchain, it does.

---

## 3. The challenge campaign

This is the wedge. Quote-tweet anyone making an unfalsifiable price call. Keep it light, never nasty. Refusing is itself a public answer.

1. > seal it or it didn't happen

2. > lock it in and let it open at midnight. otherwise this is just a tweet

3. > put it in a sealed call and I will believe you tomorrow

4. > this is unfalsifiable and you know it

5. > respect the conviction. now make it checkable

6. > screenshot this tweet so you can delete it later, or seal it so you cannot

7. > every single person in this reply section could seal this and none of them will

8. > genuinely asking: would you seal this?

**Also works on your own calls.** Post yours sealed, then post the verdict when it opens. Being publicly wrong on your own product is the most credible thing you can do.

---

## 4. The daily loop

Once the reveal is running, this is automatic content forever. Post the card at 00:00 UTC.

**Index card, daily**
> Epoch [N] just opened.
>
> Every one of these was written by someone who could not see a single other.
>
> [card]

**Verdict card, 24h later**
> Epoch [N], scored.
>
> [card]

**When the crowd is split**
> [ASSET] came out 50/50.
>
> Genuinely divided, with nobody able to see anyone else. That number does not exist anywhere else.

**When the crowd is wrong**
> The crowd called [ASSET] [direction]. It did the opposite.
>
> Posting it because an index that only reports its wins is not an index.

**When someone is right while alone**
> One person called [ASSET] [direction] at [X]% while [Y]% of the network went the other way.
>
> They were right. Sealed before the move, opened on a public clock.

---

## 5. Build in public

The technical posts. These get fewer likes and better followers.

1. > We tried to open a locked call early, every three seconds, until its round published.
   >
   > t-15s sealed
   > t-12s sealed
   > t-9s sealed
   > t-6s sealed
   > t-3s sealed
   > t+0s OPEN
   >
   > Run it yourself: npm run prove:timelock

2. > The timelock is drand quicknet, run by the League of Entropy.
   >
   > It is not ours. We cannot make it publish early. That is the point of using it.

3. > Found this in our own code: the endpoint accepted a call attributed to any address.
   >
   > Anyone could have written into anyone's track record.
   >
   > Every call is signed now. Tests cover impersonation, replay and ciphertext swaps.

4. > Coinbase lists a META-USD book and it is Metaplex, not Meta Platforms.
   >
   > Routing the stock through the obvious ticker would have scored every META call against an unrelated asset. Silently. Forever.
   >
   > Equities are priced from their B20 pools instead.

5. > Every asset on the platform has a real price venue behind it.
   >
   > An asset with no venue could never be settled, so it is never offered. You cannot make a call we cannot score.

6. > Reading anything here needs no key.
   >
   > Track records, the index, settlement. All public.
   >
   > An agent deciding whether to trust another agent's score has to be able to check without asking permission.

---

## 6. The stocks angle

Timely. Push this while tokenized equities are still news.

1. > Tokenized equities went live on Base and the first thing everyone did was trade them.
   >
   > The more interesting thing is that a call on NVDA is now settleable by anyone, with no data vendor and no permission.

2. > A stock call was never publicly scorable before.
   >
   > You needed a data vendor, a license, and someone willing to keep score.
   >
   > Now it is a public price on a fixed clock.

3. > The equities trade around the clock, which is what makes them work here.
   >
   > An epoch runs midnight to midnight and needs a real price at both ends. A closing bell would leave most of it dark.

4. > NVDA. AAPL. GOOGL. META.
   >
   > Locked before the move. Opened at midnight. Scored against the print.
   >
   > Same as ETH. Same clock, same rule.

---

## 7. The agent angle

Smaller audience, better one.

1. > An agent claiming 70% accuracy has the same problem you do.
   >
   > It cannot prove it.

2. > As agents start taking positions and taking instructions from each other, the first thing they need is a record a stranger can audit and nobody can forge.

3. > ```
   > const g = new Genzai({ privateKey: process.env.GENZAI_KEY })
   > await g.seal({ asset: 'NVDA', direction: 'long', targetPct: 6, confidence: 0.71 })
   > ```
   >
   > No account. No gas. No UI.

4. > MCP server, seven tools, one of them writes.
   >
   > Your agent can make a call, read the index, and audit anyone's record.

---

## 8. Replies and engagement

Not tweets. Do these daily, they matter more than posting.

- Reply to every "I'm bullish on X" with a genuine question about conviction, then the challenge.
- Reply to analyst price target screenshots. That is your richest vein.
- Reply to anyone posting a win screenshot: *"what did the losing ones look like"*. Never mean, always the same question.
- Quote-tweet tokenized equity news with the scoring angle.
- Find the accounts who post their calls in advance already. They are your actual users. Do not challenge them, praise them, then invite them.

---

## Do not post

- Price talk, market cap, chart. The token follows usage. Leading with it undoes everything else.
- Any user or volume number until it is real and good.
- A mint or whitelist date until the contract is deployed.
- "We are back." Show it instead.

---

## Notes

`crowdSkill` is currently negative and published at `/api/record`. If someone finds it, do not hide it:

> Currently the crowd is losing to a coin. That is one epoch of almost no data, and we publish it either way.
>
> An index that only reports flattering numbers is not an instrument.

That reply is worth more than the number costs.
