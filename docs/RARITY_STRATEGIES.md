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
