/*
 * Nightlite Choir+: rarity drops. No DOM, strict ES5, works in the browser (window.NightliteDrops) and in Node (module.exports).
 * One function, one interface: pickTier(strategyId, state, rng[, opts]) -> { tier, fresh, state }
 *   tier   1..6 (the rarity level that was drawn)
 *   fresh  levels that became unlocked by this draw (empty for a duplicate). 'auto-lower' can unlock several.
 *   state  the NEW state (the old one is never changed). Save it per creature.
 * State is plain JSON: { have: [0|1 x6], miss: n, bag: [count x6] }. newState(strategyId) makes a fresh one.
 * Strategies (see docs/RARITY_STRATEGIES.md): flat, auto-lower, chain, bag, pity. The game uses 'bag', one bag per creature.
 * rng is any function returning a number in [0, 1), so tests and the simulation can seed it.
 */
(function (root, factory) {
    if (typeof module === 'object' && module && module.exports) module.exports = factory();
    else root.NightliteDrops = factory();
})(this, function () {
    'use strict';
    var LEVELS = 6;
    // Same percents as the egg tiers in js/eggs.js (TIER_ODDS). A test checks they match.
    var ODDS = [50, 28, 14, 6, 1.9, 0.1];
    var STRATEGIES = ['flat', 'auto-lower', 'chain', 'bag', 'pity'];
    // Ticket bag. start: 1000 tickets, the egg odds times 10 (Common 500 ... last level 1). A fresh bag is dealt when the old one has fewer than refillBelow tickets (1 = empty).
    //  Why 1: a bag that refilled earlier would refill while the one-ticket top level is still inside it and the set would never be bounded.
    //  winTake: tickets removed when the draw unlocks a NEW level (default one).
    //  dupTake: tickets removed when the draw was a level you already had. Bigger takes on the big piles keep the bag from soaking up
    //           hatches on Common, which is what makes a full set finish in a bounded number of hatches.
    var BAG = { start: [500, 280, 140, 60, 19, 1], winTake: 1, dupTake: [125, 70, 35, 15, 5, 1], refillBelow: 1 };
    // Chain boost: owning level n adds the base odds of n to level n+1. No level may go over CHAIN_CAP percent.
    var CHAIN_CAP = 25;
    // Pity: every duplicate in a row makes unfound levels count more; after PITY_MAX duplicates in a row the next draw is a new level.
    var PITY_STEP = 0.5, PITY_MAX = 12;

    function zeros() { return [0, 0, 0, 0, 0, 0]; }
    function copyList(a) { var o = [], i; for (i = 0; i < a.length; i++) o.push(a[i]); return o; }
    function bagOf(opts) { return (opts && opts.bag) || BAG; }
    function oddsOf(opts) { return (opts && opts.odds) || ODDS; }
    function newState(strategyId, opts) {
        return { have: zeros(), miss: 0, bag: copyList(bagOf(opts).start) };
    }
    function cleanState(st, opts) {
        var s = { have: zeros(), miss: 0, bag: copyList(bagOf(opts).start) }, i;
        if (st && st.have) for (i = 0; i < LEVELS; i++) s.have[i] = st.have[i] ? 1 : 0;
        if (st && st.miss > 0) s.miss = Math.floor(st.miss);
        if (st && st.bag && st.bag.length === LEVELS) for (i = 0; i < LEVELS; i++) s.bag[i] = st.bag[i] >= 0 ? Math.floor(st.bag[i]) : 0;
        return s;
    }
    // Weighted index. Falls back to the last positive weight on float leftovers.
    function weighted(rnd, wts) {
        var tot = 0, i, r;
        for (i = 0; i < wts.length; i++) tot += wts[i];
        if (!(tot > 0)) return 0;
        r = rnd() * tot;
        for (i = 0; i < wts.length; i++) { if (r < wts[i]) return i; r -= wts[i]; }
        for (i = wts.length - 1; i > 0; i--) if (wts[i] > 0) return i;
        return 0;
    }
    function done(st, idx, grant) {
        var fresh = [], i;
        for (i = 0; i < grant.length; i++) if (!st.have[grant[i]]) { st.have[grant[i]] = 1; fresh.push(grant[i] + 1); }
        if (fresh.length) st.miss = 0; else st.miss++;
        return { tier: idx + 1, fresh: fresh, state: st };
    }
    function chainOdds(st, opts) {
        var base = oddsOf(opts), p = copyList(base), i, extra = 0, tot = 0;
        for (i = 1; i < LEVELS; i++) if (st.have[i - 1]) p[i] = Math.min(CHAIN_CAP, base[i] + base[i - 1]);
        for (i = 1; i < LEVELS; i++) extra += p[i] - base[i];
        p[0] = Math.max(0, base[0] - extra);
        for (i = 0; i < LEVELS; i++) tot += p[i];
        for (i = 0; i < LEVELS; i++) p[i] = p[i] * 100 / tot;
        return p;
    }
    function pickTier(strategyId, state, rng, opts) {
        var st = cleanState(state, opts), idx, i, wts, grant, o, total, take, fresh;
        if (strategyId === 'auto-lower') {
            idx = weighted(rng, oddsOf(opts));
            grant = [];
            for (i = 0; i <= idx; i++) grant.push(i);
            return done(st, idx, grant);
        }
        if (strategyId === 'chain') {
            idx = weighted(rng, chainOdds(st, opts));
            return done(st, idx, [idx]);
        }
        if (strategyId === 'pity') {
            wts = copyList(oddsOf(opts));
            if (st.miss >= PITY_MAX) {
                for (i = 0; i < LEVELS; i++) if (st.have[i]) wts[i] = 0;
            } else {
                for (i = 0; i < LEVELS; i++) if (!st.have[i]) wts[i] = wts[i] * (1 + st.miss * PITY_STEP);
            }
            idx = weighted(rng, wts);
            return done(st, idx, [idx]);
        }
        if (strategyId === 'bag') {
            o = bagOf(opts);
            total = 0;
            for (i = 0; i < LEVELS; i++) total += st.bag[i];
            if (total < o.refillBelow) st.bag = copyList(o.start);          // nearly empty: a fresh bag
            idx = weighted(rng, st.bag);
            fresh = !st.have[idx];
            take = fresh ? o.winTake : o.dupTake[idx];
            st.bag[idx] = Math.max(0, st.bag[idx] - take);
            return done(st, idx, [idx]);
        }
        idx = weighted(rng, oddsOf(opts));                                   // flat (and any unknown id)
        return done(st, idx, [idx]);
    }
    // Levels a creature has already (used by the game for migration): 1..6 list in, state out.
    function stateWith(levels, opts) {
        var s = newState('bag', opts), i;
        for (i = 0; i < levels.length; i++) if (levels[i] >= 1 && levels[i] <= LEVELS) s.have[levels[i] - 1] = 1;
        return s;
    }
    function owned(state) { var out = [], i; for (i = 0; i < LEVELS; i++) if (state && state.have && state.have[i]) out.push(i + 1); return out; }
    function bagTotal(state) { var t = 0, i; for (i = 0; i < LEVELS; i++) t += (state && state.bag) ? state.bag[i] : 0; return t; }

    return { LEVELS: LEVELS, ODDS: ODDS, STRATEGIES: STRATEGIES, BAG: BAG, CHAIN_CAP: CHAIN_CAP, PITY_STEP: PITY_STEP, PITY_MAX: PITY_MAX,
             newState: newState, cleanState: cleanState, pickTier: pickTier, stateWith: stateWith, owned: owned, bagTotal: bagTotal };
});
