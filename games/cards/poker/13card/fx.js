/**
 * fx.js - small pure helpers for the 13 Card table visuals. window.FFAFx. Strict ES5, no DOM.
 * stackLevel(balance): 0..5, how many coins the stack graphic shows.
 * easeOutCubic(t): 0..1 ease curve. countValue(from, to, t): rounded in-between number for the balance count-up.
 */
(function (root) {
    'use strict';

    var LEVELS = [1, 40, 90, 140, 220];   // balance needed for level 1..5

    function stackLevel(bal) {
        bal = +bal;
        if (bal !== bal || bal < 1) { return 0; }
        var lv = 0;
        for (var i = 0; i < LEVELS.length; i++) { if (bal >= LEVELS[i]) { lv = i + 1; } }
        return lv;
    }

    function easeOutCubic(t) {
        t = +t;
        if (t !== t || t <= 0) { return 0; }
        if (t >= 1) { return 1; }
        var u = 1 - t;
        return 1 - u * u * u;
    }

    function countValue(from, to, t) {
        from = +from; to = +to;
        if (from !== from) { from = 0; }
        if (to !== to) { to = 0; }
        if (t >= 1) { return to; }
        return Math.round(from + (to - from) * easeOutCubic(t));
    }

    var api = {
        stackLevel: stackLevel,
        easeOutCubic: easeOutCubic,
        countValue: countValue,
        LEVELS: LEVELS
    };
    root.FFAFx = api;
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
