// Unit tests for games/tower_defense. Run: node tests/tower-defense.test.js
var fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
var win = {};
win.window = win;
vm.createContext(win);
['engine', 'progress', 'skins/registry', 'skins/cookies', 'skins/garden', 'skins/extras', 'skins/visitors'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../games/tower_defense/js/' + f + '.js'), 'utf8'), win);
});
var E = win.FongTD.engine, S = win.FongTD.skins, P = win.FongTD.progress;

// board: pads are on the board, off the path and not on top of each other
var onPath = {};
for (var d = 0; d <= E.pathLength; d += 5) {
    var p = E.pointAt(d);
    onPath[Math.floor(p.x / E.CELL) + ',' + Math.floor(p.y / E.CELL)] = true;
}
E.PADS.forEach(function (a, i) {
    assert(a[0] >= 0 && a[0] < E.COLS && a[1] >= 0 && a[1] < E.ROWS);
    assert(!onPath[a[0] + ',' + a[1]], 'pad ' + i + ' is on the path');
    E.PADS.forEach(function (b, k) {
        if (k > i) { assert(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 1.4, 'pads ' + i + ' and ' + k + ' too close'); }
    });
});

// building, growing to level 3, hopping, selling
var g = new E.Game();
assert(g.build(0, 'thrower') && g.coins === 80);
assert(!g.build(0, 'thrower'), 'pad taken');
assert(!g.build(1, 'splash'), 'too costly');
assert(!g.build(99, 'thrower') && !g.build(1, 'nope'));
g.coins = 500;
assert(g.upgrade(0) && g.upgrade(0) && g.coins === 500 - 50 - 75 && !g.upgrade(0));
assert.equal(E.refundFor(g.towerAt(0)), Math.floor(175 * 0.7));
assert(g.hop(0, 12) && g.towerAt(12) && !g.towerAt(0) && g.mana === 50, 'free hop between rounds');
assert(g.remove(12) && g.towers.length === 0);

// Buddy Links: neighbours of different types only
var b = new E.Game();
b.coins = 500;
b.build(0, 'thrower');
var alone = b.stats(b.towerAt(0)).power;
b.build(1, 'thrower');
assert.equal(b.links().length, 0, 'same type never links');
b.remove(1);
b.build(1, 'slower');
assert.equal(b.links()[0].buddy.id, 'sticky');
assert(b.stats(b.towerAt(0)).power > alone);
assert(b.hop(1, 12) && b.links().length === 0, 'far spots do not link');

// magic: needs a running round, enough magic and the player level
var m = new E.Game();
assert(!m.cast('nap', 1));
m.startWave();
assert(!m.cast('shower', 1), 'locked at level 1');
assert(m.cast('nap', 1) && m.mana === 10 && !m.cast('nap', 1));
for (var i = 0; i < 20; i++) { m.step(0.05); }
assert(m.enemies.every(function (e) { return e.dist === 0; }), 'napping visitors stay put');

// player growth
var p = P.fresh();
assert(P.level(0).level === 1 && P.level(39).level === 1 && P.level(40).level === 2 && P.level(90).level === 3);
assert(!P.buy(p, 'coins'), 'no stars yet');
p.xp = 90;
assert(P.buy(p, 'coins') && P.buy(p, 'lives') && !P.buy(p, 'mana'));
var boosted = new E.Game(null, P.mods(p));
assert(boosted.coins === 150 && boosted.lives === 11 && boosted.jar === 11);
assert.equal(P.starsFree(P.clean({ xp: 0, perks: { coins: 5 } })), 0, 'unearned perks are cleared');
assert.deepEqual(JSON.parse(JSON.stringify(P.clean({ xp: 90, perks: { coins: 1, junk: 3 }, book: ['hug', 'hug', 5] }))), { xp: 90, perks: { coins: 1 }, book: ['hug'] });

// saved runs are checked before use
assert(E.cleanRun(E.newRun()));
assert(E.cleanRun(boosted.snapshot()));
assert(!E.cleanRun(null) && !E.cleanRun({ wave: 99, coins: 1, lives: 1, jar: 10, mana: 0, towers: [] }));
function withTowers(list) { var r = E.newRun(); r.towers = list; return r; }
assert(!E.cleanRun(withTowers([{ pad: 0, role: 'x', level: 1 }])));
assert(!E.cleanRun(withTowers([{ pad: 0, role: 'thrower', level: 4 }])));
assert(!E.cleanRun(withTowers([{ pad: 0, role: 'thrower', level: 1 }, { pad: 0, role: 'thrower', level: 1 }])));

// play helpers
function runWave(game) {
    assert(game.startWave());
    for (var i = 0; i < 40000 && game.phase === 'wave'; i++) { game.step(0.05); }
    assert(game.phase !== 'wave', 'wave never ended');
}
function play(plan) {
    var game = new E.Game();
    while (!game.over()) {
        plan(game);
        runWave(game);
    }
    return game;
}
// with no helpers the game is lost
assert.equal(play(function () {}).phase, 'lost');
// a simple player with no perks and no magic wins: spread helpers, then grow them
function sensible(game) {
    var spots = [3, 8, 4, 6, 9, 10, 1, 0, 11, 12, 5, 2, 7];
    var roles = ['thrower', 'thrower', 'slower', 'splash', 'thrower', 'splash'];
    var done = false, i, low;
    while (!done) {
        i = game.towers.length;
        low = game.towers.slice().sort(function (a, c) { return a.level - c.level; })[0];
        if (i < 6) {
            done = !game.build(spots[i], roles[i]);
        } else if (low && low.level < E.MAX_LEVEL) {
            done = !game.upgrade(low.pad);
        } else {
            done = !game.build(spots[i], roles[i % 6]);
        }
    }
}
var won = play(sensible);
assert.equal(won.phase, 'won');
assert(won.lives >= 7, 'too hard for a young player');
console.log('sensible player won with ' + won.lives + ' of ' + won.jar + ' left');
// only the cheapest helper, never grown, should not be enough
var lazy = play(function (game) { if (!game.towers.length) { game.build(3, 'thrower'); } });
assert.equal(lazy.phase, 'lost');
// endless mode carries on past the last round and eventually ends
assert(won.keepGoing());
var rounds = 0;
while (won.phase === 'build' && rounds < 80) { sensible(won); runWave(won); rounds++; }
assert(won.phase === 'lost', 'endless should end some day');
console.log('endless lasted ' + rounds + ' extra rounds');
assert(E.cleanRun(won.snapshot()) === null, 'an empty jar is never saved');

// skins: every theme is complete
S.themes().forEach(function (th) {
    E.ROLES.forEach(function (role) { assert.equal(S.resolve({ theme: th.id, towers: {} }, role, '').id, th.towers[role]); });
    Object.keys(E.ENEMIES).forEach(function (type) { assert(th.enemies[type] && th.enemies[type].name && th.enemies[type].draw); });
    ['coins', 'lives', 'wave', 'start', 'win', 'lose'].forEach(function (k) { assert(th.words[k]); });
});
assert(S.themes().length >= 2);
// look order: one tower, then role choice, then theme. Wrong role or unknown ids are ignored.
var prefs = { theme: 'garden', towers: { thrower: 'robot-pal' } };
assert.equal(S.resolve(prefs, 'thrower', 'cookie-tosser').id, 'cookie-tosser');
assert.equal(S.resolve(prefs, 'thrower', '').id, 'robot-pal');
assert.equal(S.resolve(prefs, 'slower', '').id, 'watering-can');
assert.equal(S.resolve(prefs, 'slower', 'robot-pal').id, 'watering-can');
assert.equal(S.resolve({ theme: 'gone', towers: { splash: 'gone' } }, 'splash', '').id, 'sprinkle-shaker');

// pieces: one per listed round, never twice, and X of Y opens a visitor set
var bag = {};
assert.equal(S.award(bag, 'cookies', 2), null);
assert.equal(S.award(bag, 'cookies', 1).have, 1);
assert.equal(S.award(bag, 'cookies', 1), null, 'replaying a round gives nothing');
assert.equal(S.award(bag, 'cookies', 3).opened.length, 0);
var third = S.award(bag, 'cookies', 5);
assert(third.have === 3 && third.of === 6 && third.opened[0].id === 'desserts');
var own = S.theme('cookies').enemies;
assert.equal(S.enemies({ theme: 'cookies', visitors: 'dinos' }, bag), own, 'locked set is ignored');
assert.equal(S.enemies({ theme: 'cookies', visitors: 'desserts' }, bag).basic.name, 'Cupcake');
assert.equal(S.enemies({ theme: 'cookies', visitors: 'space' }, bag), own, 'garden pieces needed');
[7, 9, 10].forEach(function (r) { S.award(bag, 'cookies', r); });
assert.equal(S.enemies({ theme: 'garden', visitors: 'dinos' }, bag).big.name, 'Long Neck');
assert.deepEqual(JSON.parse(JSON.stringify(S.cleanCollection({ cookies: [0, 0, 9, '1', 2], nope: [1] }))), { cookies: [0, 2] });
S.visitorSets().forEach(function (v) {
    assert.equal(S.theme(v.unlock.theme).id, v.unlock.theme);
    Object.keys(E.ENEMIES).forEach(function (type) { assert(v.enemies[type] && v.enemies[type].draw); });
});
// stars already used by a begun game stay put
var q = P.fresh();
q.xp = 400;
P.buy(q, 'coins'); P.buy(q, 'thrower');
P.takeBack(q, true);
assert(P.rank(q, 'coins') === 1 && !P.rank(q, 'thrower'));
P.takeBack(q, false);
assert(!P.rank(q, 'coins'));
// helpers keep their identity through saves and hops
var ids = new E.Game();
ids.build(0, 'thrower'); ids.build(1, 'thrower');
var first = ids.towerAt(0).id;
ids.hop(0, 12);
assert.equal(new E.Game(ids.snapshot()).towerAt(12).id, first);
// hostile saved pieces are ignored, not thrown
assert.equal(S.cleanCollection({ cookies: [vm.runInContext('({ toString: 1, valueOf: 1 })', win), 1] }).cookies.length, 1);
console.log('tower defense tests passed');
