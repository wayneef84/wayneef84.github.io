/**
 * FongTD.progress: the player's permanent growth. XP, player level, star perks
 * and the Buddy Book. Pure logic, no DOM. Strict ES5.
 */
(function (w) {
    'use strict';

    var TD = w.FongTD = w.FongTD || {};

    var PERKS = [
        { id: 'coins', name: 'Pocket money', text: '+20 starting coins', max: 5 },
        { id: 'lives', name: 'Bigger jar', text: '+1 jar space', max: 5 },
        { id: 'thrower', name: 'Tossing power', text: '+8% tossing power', max: 5 },
        { id: 'slower', name: 'Slowing power', text: '+8% slowing power and time', max: 5 },
        { id: 'splash', name: 'All-around power', text: '+8% all-around power', max: 5 },
        { id: 'mana', name: 'Magic bottle', text: '+20 most magic', max: 5 },
        { id: 'flow', name: 'Magic spring', text: '+15% magic refill', max: 5 }
    ];

    function fresh() { return { xp: 0, perks: {}, book: [] }; }

    // Level 1 needs 40 XP for the next one, and each level after needs 10 more.
    function level(xp) {
        var n = 1, need = 40, left = xp;
        while (left >= need) { left -= need; n += 1; need += 10; }
        return { level: n, into: left, need: need };
    }

    function rank(p, id) { return p.perks[id] || 0; }

    function starsFree(p) {
        var used = 0;
        PERKS.forEach(function (k) { used += rank(p, k.id); });
        return level(p.xp).level - 1 - used;
    }

    function buy(p, id) {
        var k = PERKS.filter(function (x) { return x.id === id; })[0];
        if (!k || rank(p, id) >= k.max || starsFree(p) < 1) { return false; }
        p.perks[id] = rank(p, id) + 1;
        return true;
    }

    // Starting perks are already inside a game once it has begun, so their stars stay put until a new one.
    var START_PERKS = ['coins', 'lives'];

    function takeBack(p, gameBegun) {
        var kept = {};
        if (gameBegun) {
            START_PERKS.forEach(function (id) { if (rank(p, id)) { kept[id] = rank(p, id); } });
        }
        p.perks = kept;
    }

    // What the engine needs to know about the player.
    function mods(p) {
        return {
            coins: 20 * rank(p, 'coins'),
            lives: rank(p, 'lives'),
            power: { thrower: 1 + 0.08 * rank(p, 'thrower'), slower: 1 + 0.08 * rank(p, 'slower'), splash: 1 + 0.08 * rank(p, 'splash') },
            mana: 20 * rank(p, 'mana'),
            flow: 1 + 0.15 * rank(p, 'flow')
        };
    }

    // Returns a trusted copy of saved data. Perks that add up to more stars than earned are cleared.
    function clean(d) {
        var p = fresh();
        if (!d || typeof d !== 'object') { return p; }
        if (typeof d.xp === 'number' && d.xp >= 0 && d.xp < 1e7) { p.xp = Math.floor(d.xp); }
        PERKS.forEach(function (k) {
            var n = d.perks && d.perks[k.id];
            if (typeof n === 'number' && Math.floor(n) === n && n > 0) { p.perks[k.id] = Math.min(n, k.max); }
        });
        if (starsFree(p) < 0) { p.perks = {}; }
        if (Object.prototype.toString.call(d.book) === '[object Array]') {
            p.book = d.book.filter(function (id, i, all) { return TD.engine.BUDDIES.some(function (k) { return k.id === id; }) && all.indexOf(id) === i; });
        }
        return p;
    }

    TD.progress = { PERKS: PERKS, fresh: fresh, level: level, rank: rank, starsFree: starsFree, buy: buy, takeBack: takeBack, mods: mods, clean: clean };
}(typeof window !== 'undefined' ? window : this));
