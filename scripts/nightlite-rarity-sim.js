// Nightlite Choir+ rarity simulation. Run: node scripts/nightlite-rarity-sim.js [trials] [collectionTrials]
// Runs every strategy in games/nightlite_choir/js/drops.js over the game's real tier odds (js/eggs.js) and real creature count.
// Reports rolls to finish one creature's full set (all 6 rarity levels): average, median, p95, max, and duplicates.
// Then the same for the whole collection (every blend, picked evenly, as an egg would after the creature roll).
var fs = require('fs'), path = require('path'), vm = require('vm');
var DIR = path.join(__dirname, '../games/nightlite_choir/js/');
var Drops = require(DIR + 'drops.js');

function load(files) {
    var win = { Math: Math }; win.window = win;
    var ctx = vm.createContext(win), i;
    for (i = 0; i < files.length; i++) vm.runInContext(fs.readFileSync(DIR + files[i], 'utf8'), ctx, { filename: files[i] });
    return win;
}
var worlds = ['worlds/garden.js', 'worlds/attic.js', 'worlds/observatory.js', 'worlds/blends.js', 'worlds/blends_claude.js', 'worlds/tiers.js']
    .concat(fs.readdirSync(DIR + 'worlds').filter(function (f) { return /^blends_.*\.js$/.test(f) && f !== 'blends_claude.js'; }).map(function (f) { return 'worlds/' + f; }))
    .concat(['recipes.js', 'eggs.js']);
var win = load(worlds);
var ODDS = win.NightliteEggs.TIER_ODDS;
var bases = [];
Object.keys(win.NightliteWorlds).forEach(function (k) { win.NightliteWorlds[k].chars.forEach(function (c) { bases.push(c); }); });
var model = win.NightliteRecipes.build(bases, win.NightliteRecipes.collectBlends(win));
var BLENDS = model.valid.length, BASES = bases.length;

function mulberry(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function full(st) { var i; for (i = 0; i < 6; i++) if (!st.have[i]) return false; return true; }
function stats(a) {
    a = a.slice().sort(function (x, y) { return x - y; });
    var s = 0, i; for (i = 0; i < a.length; i++) s += a[i];
    return { avg: s / a.length, p50: a[Math.floor(a.length * 0.5)], p95: a[Math.floor(a.length * 0.95)], max: a[a.length - 1] };
}
function oneSet(id, rng, opts) {
    var st = Drops.newState(id, opts), rolls = 0, dups = 0, r;
    while (!full(st)) { r = Drops.pickTier(id, st, rng, opts); st = r.state; rolls++; if (!r.fresh.length) dups++; if (rolls > 1e6) throw new Error('runaway ' + id); }
    return { rolls: rolls, dups: dups };
}
function collection(id, rng, opts) {
    var sts = [], i, left = BLENDS, hatches = 0, dups = 0, k, r;
    for (i = 0; i < BLENDS; i++) sts.push(Drops.newState(id, opts));
    while (left > 0) {
        k = Math.floor(rng() * BLENDS); r = Drops.pickTier(id, sts[k], rng, opts); hatches++;
        if (!r.fresh.length) dups++;
        if (!full(sts[k]) && full(r.state)) left--;
        sts[k] = r.state;
        if (hatches > 5e7) throw new Error('runaway');
    }
    return { rolls: hatches, dups: dups };
}
function run(fn, id, n, seed, opts) {
    var rng = mulberry(seed), rolls = [], dups = [], i, r;
    for (i = 0; i < n; i++) { r = fn(id, rng, opts); rolls.push(r.rolls); dups.push(r.dups); }
    var s = stats(rolls), d = stats(dups);
    return { avg: s.avg, p50: s.p50, p95: s.p95, max: s.max, dups: d.avg };
}
function f(n) { return String(Math.round(n * 10) / 10); }
function row(name, r) { return '| ' + name + ' | ' + f(r.avg) + ' | ' + r.p50 + ' | ' + r.p95 + ' | ' + r.max + ' | ' + f(r.dups) + ' |'; }

var N = parseInt(process.argv[2], 10) || 10000, NC = parseInt(process.argv[3], 10) || 300;
console.log('Tier odds (from js/eggs.js): ' + ODDS.join(', ') + ' percent. Creatures: ' + BASES + ' base + ' + BLENDS + ' blends = ' + (BASES + BLENDS) + ' (rarity levels apply to the ' + BLENDS + ' blends).');
console.log('Bag: start ' + Drops.BAG.start.join('/') + ' (' + Drops.BAG.start.reduce(function (a, b) { return a + b; }, 0) + ' tickets), win takes ' + Drops.BAG.winTake + ', duplicate takes ' + Drops.BAG.dupTake.join('/') + ', refill below ' + Drops.BAG.refillBelow + '.');
console.log('\nOne creature, all 6 levels (' + N + ' trials each). Rolls = hatches of that creature.\n');
console.log('| Strategy | Avg rolls | Median | p95 | Max | Avg duplicates |\n|---|---|---|---|---|---|');
Drops.STRATEGIES.forEach(function (id, i) { console.log(row(id, run(oneSet, id, N, 1000 + i, { odds: ODDS }))); });
console.log('\nWhole collection, ' + BLENDS + ' creatures picked evenly (' + NC + ' trials each). Rolls = total hatches.\n');
console.log('| Strategy | Avg hatches | Median | p95 | Max | Avg duplicates |\n|---|---|---|---|---|---|');
Drops.STRATEGIES.forEach(function (id, i) { console.log(row(id, run(collection, id, NC, 2000 + i, { odds: ODDS }))); });
