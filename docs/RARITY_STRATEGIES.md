# Rarity and drop strategies: options and lessons

Written 2026-11-04 from the Nightlite Choir+ design talks. Kept here so later games can reuse the thinking. Not tied to one game. All numbers below are examples, not tuned values.

## The core problem
Collect-them-all games hit the "last item" problem. With independent random draws, the last rare item can take far longer than all the others combined (the coupon collector effect). Every strategy below is a way to trade surprise against progress you can feel.

## Strategies

| # | Strategy | How it works | Good | Bad |
|---|---|---|---|---|
| 1 | Flat odds | Each roll picks a tier by fixed percent (Rare 5%, Epic 1%). | Simple. Easy to explain. | Streaky. Last item can take very long. No sense of progress. |
| 2 | Auto-award lower tiers | Finding a high tier also grants the lower tiers. | Fast progress. Less duplicate pain. | Cheapens lower tiers. Skips the reason to chase them. Hard to balance. |
| 3 | Chain boost | Each tier you earn adds its odds to the next tier up (Rare 5% found, so Epic goes 1% to 6%). | Linear, readable ladder. Progress feels earned. | Odds can climb fast and jump past the rare end. Needs a cap. State per tier. |
| 4 | Ticket bag (pool, no replacement) | Start with N tickets (for example 1000). Common holds most, Rare 50, Epic 10, Legendary 1. Each roll draws from what is left. A win removes tickets. Refill when low or empty. | Hard upper bound on how long a full set takes. Odds stay proportional. High tiers get more likely as the bag shrinks. Easy to save (counts per tier). | Players may count tickets. Refill rules need care. One ticket per win vs whole slice changes feel a lot. |
| 5 | Pity counter | Each miss raises the odds a little. A hard cap guarantees a hit. | Removes the worst bad luck. | Needs a visible or hidden counter. Can feel like a hidden timer. |
| 6 | Guaranteed path next to chance | A deterministic route (a recipe, a craft) makes the same items. | Nobody gets stuck. Kid friendly. | Chance path can feel pointless if the route is cheap. |
| 7 | Duplicate refund | A repeat converts to a currency. | Nothing feels wasted. | Needs an animation so it reads as a reward. |

## Lessons
- Bounded beats unbounded for kids. A ticket bag or pity cap means a full set always finishes.
- Pick the guaranteed path first, then add chance on top. Nobody gets blocked.
- Tier-up on a win (strategy 3) and the bag (strategy 4) both give "linear progress". The bag is easier to reason about and to bound.
- Duplicates need a visible payoff, or the player reads them as a loss.
- Avoid pressure: no streaks, no daily bonus, no fear of missing out. Anything that can be lost needs a safe way back.
- It is hard to know by feel which strategy completes a set fastest. Measure it, do not guess.

## Flipping strategy by rule (idea, not built)
Make the drop logic one function behind one interface:

```
pickTier(strategyId, state, rng) -> { tier, state }
```

- Store `strategyId` and its small state object in the save.
- Each strategy lives in its own function. Switching is a setting or a season rule.
- Add a Monte Carlo script (run the pick function 10,000 times per strategy) that reports: average rolls to finish a set, worst case, and how many duplicates. That answers "which is easiest to collect them all" with data.
- Risk: switching mid-save changes what the player is used to. Switch only at a season boundary or on a fresh save slot.

## Chosen for Nightlite Choir+ (draft, pending Wayne)
Ticket bag (strategy 4), one bag per creature, no auto-award of lower tiers. Locked tiers show dimmed on the rarity reel. Open point: one ticket vs whole slice per win (default: one ticket).

Decisions 2026-11-04: retiring creatures is NOT built yet, kept as a later option (Vault version only). Collection checklist gets its own screen: total plus per-season rows, newest first, expandable, found shown in color and unfound as dimmed outlines.

## Collection checklist and seasons (draft)
- Overall: "X of Y collected".
- Per season: "A of B Season 1", "C of D Season 2", and so on.
- Seasons list newest first (descending), so new content builds at the top.
- Retiring: see the note on pressure below.

Pressure note: a retired creature that can never be earned again is fear of missing out, which this project forbids. Safe version: a retired creature leaves the egg pool and stays earnable through the Mixing pot or a Vault, so it is rarer but never gone.

## Simulation results (2026-11-04)
Script: `scripts/nightlite-rarity-sim.js` (Node, seeded, `node scripts/nightlite-rarity-sim.js [trials] [collectionTrials]`). Strategies live in `games/nightlite_choir/js/drops.js` behind `pickTier(strategyId, state, rng[, opts])`, a UMD-lite file the game and Node both load. Odds are read from `js/eggs.js` (50, 28, 14, 6, 1.9, 0.1 percent). Creature count is read from the game data: 12 base plus 42 blends, rarity levels apply to the 42 blends. "Set" = all 6 rarity levels of one creature. 10,000 trials per strategy.

| Strategy | Avg rolls | Median | p95 | Worst seen | Avg duplicates |
|---|---|---|---|---|---|
| Flat odds | 997.7 | 680 | 3005 | 7597 | 991.7 |
| Auto-award lower | 991.6 | 679 | 2972 | 9460 | 987.2 |
| Chain boost (cap 25%) | 67.6 | 53 | 169 | 576 | 61.6 |
| Ticket bag (per creature) | 24.6 | 26 | 26 | 26 | 18.6 |
| Pity (+50% per miss, sure hit after 12) | 30.6 | 31 | 40 | 53 | 24.6 |

Whole collection (42 creatures, each hatch picks a creature evenly, 300 trials): flat 185,004 hatches on average, auto-lower 177,358, chain 9,743, **bag 1,575 (p95 1,812, worst 1,946)**, pity 2,067.

Findings:
- Auto-award lower tiers barely helps. The top level is 0.1 percent, and the top level is what takes the time, so awarding the cheap levels saves almost nothing. It also cheapens them.
- Flat odds fail the "last item" test as predicted. Average 998 hatches for one creature is unusable.
- Chain boost is a big improvement but is still unbounded (worst seen 576).
- The bag is the only strategy with a hard ceiling. With the numbers below a set can never take more than 26 hatches of that creature (6 new levels plus 20 duplicates).
- Pity is close to the bag on average but has a longer tail (worst seen 53) and a hidden counter.

Bag numbers chosen (Wayne: one bag per creature, one ticket per win):
- Start: 1000 tickets = the egg odds times 10: Common 500, then 280, 140, 60, 19, and 1 for the top level. Same proportions as the egg tiers.
- A draw that unlocks a new level removes 1 ticket. A draw of a level you already own (a duplicate) removes a bigger bite so piles of Common cannot soak up the bag: 125, 70, 35, 15, 5, 1 (start divided by 4, rounded up). Every owned level is therefore gone from the bag after about 4 or 5 duplicates, which is what makes the ceiling.
- Refill only when the bag is empty (`refillBelow` 1). A higher threshold broke the ceiling: with the top level a single ticket, a "nearly empty" refill kept throwing the ticket back. Worst case with threshold 20 was 1155 hatches. Measured, not guessed.
- Tuning knob: the dup takes. Start divided by 3 gives about 20 hatches (worst 21), divided by 6 gives about 33 (worst 35). Measured.
