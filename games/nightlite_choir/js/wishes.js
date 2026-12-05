/*
 * Nightlite Choir+: fast-tap boost for "Wish on a star" (v0.9.0). No DOM, strict ES5, works in the browser
 * (window.NightliteWish) and in Node (tests/nightlite.test.js).
 *
 * Every wish gives the base amount (WISH_GIVES in js/app.js). Tapping fast also adds a bonus:
 *   - a tap counts as fast when it comes within FAST_MS of the tap before it
 *   - the bonus starts at 1 and doubles every STEP_MS of fast tapping without a break: 1, 2, 4, 8, 16, 32
 *   - it never goes past BONUS_CAP (the hard limit)
 *   - a slow tap (a gap longer than FAST_MS) starts over at no bonus. Nothing is ever taken away.
 * The spark jar cap (SPARK_CAP in js/app.js) still applies on top of this.
 *
 * tap(state, nowMs) -> { state, fast, level (0 = no bonus, 1..6), bonus, stars (how many stars to draw, 1..7) }
 * The state is a plain object, never saved: a reload starts fresh.
 */
(function (root, factory) {
    if (typeof module === 'object' && module && module.exports) module.exports = factory();
    else root.NightliteWish = factory();
})(this, function () {
    'use strict';
    var FAST_MS = 250, STEP_MS = 2000, BONUS_CAP = 32;
    var MAX_LEVEL = 1 + Math.round(Math.log(BONUS_CAP) / Math.LN2);   // 6 levels: 1 2 4 8 16 32

    function newState() { return { last: null, chainStart: 0, level: 0 }; }
    function bonusFor(level) { return level > 0 ? Math.min(BONUS_CAP, Math.pow(2, level - 1)) : 0; }

    function tap(st, now) {
        var s = { last: st ? st.last : null, chainStart: st ? st.chainStart : 0, level: st ? st.level : 0 };
        var fast = s.last !== null && now - s.last >= 0 && now - s.last <= FAST_MS;
        if (!fast) { s.chainStart = now; s.level = 0; }
        else s.level = Math.min(MAX_LEVEL, 1 + Math.floor((now - s.chainStart) / STEP_MS));
        s.last = now;
        return { state: s, fast: fast, level: s.level, bonus: bonusFor(s.level), stars: 1 + s.level };
    }

    return { tap: tap, newState: newState, bonusFor: bonusFor, FAST_MS: FAST_MS, STEP_MS: STEP_MS, BONUS_CAP: BONUS_CAP, MAX_LEVEL: MAX_LEVEL };
});
