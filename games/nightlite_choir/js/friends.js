/**
 * Nightlite Choir+ - friendship moments (strict ES5, no DOM, tested by tests/nightlite.test.js).
 * Neighbor hellos: two friends side by side who are both singing lean in and bump.
 * Shy friend: peeks closer as friends gather and joins once JOIN_AT are on the stage for JOIN_SECS.
 */
(function (w) {
    var HELLO_EVERY = 5;     // seconds of play between hellos: one at a time, so the stage stays calm
    var JOIN_AT = 3;
    var JOIN_SECS = 2;

    // pairs: [[a, b], ...] spot numbers. singing(i) says whether spot i has a friend singing.
    // Returns the next ready pair after position `last` in the list (so pairs take turns), or null.
    // want: a spot that should be greeted first (a friend who just arrived), or -1.
    function nextHello(pairs, singing, last, want) {
        var i, k;
        function ready(p) { return !!(singing(p[0]) && singing(p[1])); }
        if (want >= 0) for (i = 0; i < pairs.length; i++) if ((pairs[i][0] === want || pairs[i][1] === want) && ready(pairs[i])) return { at: i, pair: pairs[i] };
        for (i = 1; i <= pairs.length; i++) {
            k = ((last >= 0 ? last : -1) + i) % pairs.length;
            if (ready(pairs[k])) return { at: k, pair: pairs[k] };
        }
        return null;
    }
    // How close the shy friend has crept: 0, 1 or 2 (at JOIN_AT it comes all the way out)
    function peekStep(count) { return Math.max(0, Math.min(JOIN_AT - 1, count)); }

    w.NightliteFriends = { nextHello: nextHello, peekStep: peekStep, HELLO_EVERY: HELLO_EVERY, JOIN_AT: JOIN_AT, JOIN_SECS: JOIN_SECS };
    if (typeof module !== 'undefined' && module.exports) module.exports = w.NightliteFriends;
})(typeof window !== 'undefined' ? window : this);
