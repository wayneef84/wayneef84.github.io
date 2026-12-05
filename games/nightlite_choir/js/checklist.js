/*
 * Nightlite Choir+: collection checklist data. No DOM, strict ES5, works in the browser (window.NightliteChecklist) and in Node.
 * checklist(chars, have) -> { found, total, seasons: [{ season, found, total, items: [{ id, have }] }] }
 *   chars  list of creatures ({ id, season }), any order. Rare twins are not part of the checklist, leave them out.
 *   have   function (creature) -> true when the child has it
 * Seasons come from each creature's own `season` number and are listed NEWEST FIRST, so a Season 2 just shows up on top.
 * Inside a season the creatures keep the order of `chars`.
 */
(function (root, factory) {
    if (typeof module === 'object' && module && module.exports) module.exports = factory();
    else root.NightliteChecklist = factory();
})(this, function () {
    'use strict';
    function seasonOf(ch) { var n = ch && ch.season; return (typeof n === 'number' && n >= 1 && n === Math.floor(n)) ? n : 1; }
    function checklist(chars, have) {
        var by = {}, order = [], out = { found: 0, total: 0, seasons: [] }, i, s, row, h;
        for (i = 0; i < chars.length; i++) {
            s = seasonOf(chars[i]);
            if (!by.hasOwnProperty(s)) { by[s] = { season: s, found: 0, total: 0, items: [] }; order.push(s); }
            row = by[s]; h = !!have(chars[i]);
            row.items.push({ id: chars[i].id, have: h });
            row.total++; out.total++;
            if (h) { row.found++; out.found++; }
        }
        order.sort(function (a, b) { return b - a; });
        for (i = 0; i < order.length; i++) out.seasons.push(by[order[i]]);
        return out;
    }
    return { checklist: checklist, seasonOf: seasonOf };
});
