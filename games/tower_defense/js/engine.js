/**
 * FongTD.engine: tower defense rules. No DOM, no drawing, no skin names.
 * Towers are known here only by role (thrower, slower, splash) and enemies by
 * type (basic, quick, big). Skins decide how they look and what they are called.
 * Strict ES5.
 */
(function (w) {
    'use strict';

    var TD = w.FongTD = w.FongTD || {};
    var CELL = 45, COLS = 8, ROWS = 11;
    var START_COINS = 130, START_LIVES = 10, REFUND = 0.7;
    var MAX_LEVEL = 3, MANA_MAX = 100, MANA_START = 50, MANA_REGEN = 3, HOP_COST = 25, LINK_REACH = 2.3;
    // Cost of reaching each level, as a share of the helper's price. Index is level - 1.
    var COST_SHARE = [1, 1, 1.5], POWER_AT = [1, 1.8, 2.8];

    // Magic abilities. level is the player level that unlocks each one.
    var ABILITIES = [
        { id: 'nap', name: 'Nap Time', icon: '\uD83D\uDCA4', cost: 40, level: 1 },
        { id: 'shower', name: 'Snack Shower', icon: '\uD83C\uDF27\uFE0F', cost: 60, level: 2 },
        { id: 'hustle', name: 'Hustle', icon: '\u26A1', cost: 50, level: 4 }
    ];

    // Buddy Links: two different helper types on neighbouring spots both get the bonus.
    var BUDDIES = [
        { id: 'sticky', name: 'Sticky Snack', roles: ['thrower', 'slower'], text: 'Both give 25% more', power: 1.25 },
        { id: 'party', name: 'Party Pair', roles: ['thrower', 'splash'], text: 'Both act 25% faster', rate: 0.8 },
        { id: 'hug', name: 'Big Hug', roles: ['slower', 'splash'], text: 'Both reach farther', range: 0.5 }
    ];

    // Path corners and build pads, as [column, row].
    var CORNERS = [[1, -1], [1, 2], [6, 2], [6, 5], [1, 5], [1, 8], [5, 8], [5, 10]];
    var PADS = [[3, 1], [5, 1], [0, 3], [3, 3], [5, 4], [7, 4], [2, 4], [0, 6], [3, 6], [2, 7], [5, 7], [3, 9], [6, 9]];

    var TOWERS = {
        thrower: { cost: 50, range: 1.9, rate: 0.8, power: 12 },
        slower: { cost: 60, range: 1.8, rate: 1.1, power: 4, slow: 0.5, slowTime: 1.6 },
        splash: { cost: 90, range: 1.6, rate: 1.5, power: 9 }
    };
    var ROLES = ['thrower', 'slower', 'splash'];

    var ENEMIES = {
        basic: { hp: 30, speed: 1.1, reward: 7, bite: 1 },
        quick: { hp: 22, speed: 1.8, reward: 7, bite: 1 },
        big: { hp: 120, speed: 0.7, reward: 18, bite: 2 }
    };

    // Each wave is a list of [type, count] groups, sent in order.
    var WAVES = [
        [['basic', 4]],
        [['basic', 6]],
        [['basic', 6], ['quick', 3]],
        [['quick', 8]],
        [['basic', 8], ['big', 1]],
        [['basic', 8], ['quick', 6]],
        [['big', 3], ['basic', 6]],
        [['quick', 12], ['big', 2]],
        [['basic', 12], ['big', 4]],
        [['basic', 10], ['quick', 10], ['big', 5]]
    ];

    function center(c) { return (c + 0.5) * CELL; }

    var points = CORNERS.map(function (p) { return { x: center(p[0]), y: center(p[1]) }; });
    var segments = [];
    var pathLength = 0;
    (function () {
        var i, a, b, len;
        for (i = 1; i < points.length; i++) {
            a = points[i - 1];
            b = points[i];
            len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);   // every segment is straight
            segments.push({ a: a, b: b, len: len, from: pathLength });
            pathLength += len;
        }
    }());

    function pointAt(dist) {
        var i, s, f;
        for (i = 0; i < segments.length; i++) {
            s = segments[i];
            if (dist <= s.from + s.len || i === segments.length - 1) {
                f = Math.max(0, Math.min(1, (dist - s.from) / s.len));
                return { x: s.a.x + (s.b.x - s.a.x) * f, y: s.a.y + (s.b.y - s.a.y) * f };
            }
        }
        return points[0];
    }

    function padPoint(i) { return { x: center(PADS[i][0]), y: center(PADS[i][1]) }; }

    function noMods() { return { coins: 0, lives: 0, power: { thrower: 1, slower: 1, splash: 1 }, mana: 0, flow: 1 }; }

    function newRun(mods) {
        var m = mods || noMods();
        return { wave: 0, coins: START_COINS + m.coins, lives: START_LIVES + m.lives, jar: START_LIVES + m.lives, mana: MANA_START, endless: false, towers: [] };
    }

    // Rounds after the listed ones grow on their own.
    function waveGroups(i) {
        var extra;
        if (i < WAVES.length) { return WAVES[i]; }
        extra = i - WAVES.length + 1;
        return [['basic', 10 + extra * 2], ['quick', 8 + extra * 2], ['big', 4 + extra]];
    }

    function isInt(n, lo, hi) { return typeof n === 'number' && Math.floor(n) === n && n >= lo && n <= hi; }

    // Returns a clean copy of a saved run, or null if it cannot be trusted.
    function cleanRun(r) {
        var out, seen = {}, i, t;
        if (!r || typeof r !== 'object') { return null; }
        if (!isInt(r.jar, 1, START_LIVES + 5) || !isInt(r.wave, 0, 9999) || !isInt(r.coins, 0, 1000000) || !isInt(r.lives, 1, r.jar)) { return null; }
        if (typeof r.mana !== 'number' || !(r.mana >= 0 && r.mana <= 1000) || (r.wave > WAVES.length && !r.endless)) { return null; }
        if (Object.prototype.toString.call(r.towers) !== '[object Array]' || r.towers.length > PADS.length) { return null; }
        out = { wave: r.wave, coins: r.coins, lives: r.lives, jar: r.jar, mana: r.mana, endless: r.endless === true, towers: [] };
        for (i = 0; i < r.towers.length; i++) {
            t = r.towers[i];
            if (!t || !isInt(t.pad, 0, PADS.length - 1) || seen[t.pad] || ROLES.indexOf(t.role) < 0 || !isInt(t.level, 1, MAX_LEVEL)) { return null; }
            seen[t.pad] = true;
            out.towers.push({ id: i + 1, pad: t.pad, role: t.role, level: t.level, skin: typeof t.skin === 'string' ? t.skin.slice(0, 40) : '' });
        }
        if (r.towers.every(function (x) { var ok = isInt(x.id, 1, 1000000000) && !seen['id' + x.id]; seen['id' + x.id] = true; return ok; })) {
            out.towers.forEach(function (x, k) { x.id = r.towers[k].id; });
        }
        return out;
    }

    function Game(run, mods) {
        this.mods = mods || noMods();
        var r = cleanRun(run) || newRun(this.mods);
        this.wave = r.wave;            // rounds finished
        this.coins = r.coins;
        this.lives = r.lives;
        this.jar = r.jar;
        this.mana = r.mana;
        this.endless = r.endless;
        this.towers = r.towers.map(function (t) { return { id: t.id, pad: t.pad, role: t.role, level: t.level, skin: t.skin, wait: 0 }; });
        this.nextId = this.towers.reduce(function (n, t) { return Math.max(n, t.id); }, 0) + 1;
        this.enemies = [];
        this.queue = [];
        this.effects = [];             // short lived shots, for drawing
        this.spawnWait = 0;
        this.spawned = 0;
        this.golden = -1;
        this.nap = 0;
        this.hustle = 0;
        this.phase = (!this.endless && this.wave >= WAVES.length) ? 'won' : 'build';
    }

    Game.prototype.snapshot = function () {
        return {
            wave: this.wave, coins: this.coins, lives: this.lives, jar: this.jar, mana: this.mana, endless: this.endless,
            towers: this.towers.map(function (t) { return { id: t.id, pad: t.pad, role: t.role, level: t.level, skin: t.skin }; })
        };
    };

    Game.prototype.manaMax = function () { return MANA_MAX + this.mods.mana; };

    Game.prototype.towerAt = function (pad) {
        var i;
        for (i = 0; i < this.towers.length; i++) {
            if (this.towers[i].pad === pad) { return this.towers[i]; }
        }
        return null;
    };

    Game.prototype.over = function () { return this.phase === 'won' || this.phase === 'lost'; };

    function priceFor(role, level) { return Math.round(TOWERS[role].cost * COST_SHARE[level - 1]); }

    function upgradeCost(t) { return t.level >= MAX_LEVEL ? 0 : priceFor(t.role, t.level + 1); }

    Game.prototype.build = function (pad, role) {
        if (this.over() || !isInt(pad, 0, PADS.length - 1) || ROLES.indexOf(role) < 0) { return false; }
        if (this.towerAt(pad) || this.coins < TOWERS[role].cost) { return false; }
        this.coins -= TOWERS[role].cost;
        this.towers.push({ id: this.nextId++, pad: pad, role: role, level: 1, skin: '', wait: 0 });
        return true;
    };

    Game.prototype.upgrade = function (pad) {
        var t = this.towerAt(pad), cost;
        if (this.over() || !t || t.level >= MAX_LEVEL) { return false; }
        cost = upgradeCost(t);
        if (this.coins < cost) { return false; }
        this.coins -= cost;
        t.level += 1;
        return true;
    };

    function refundFor(t) {
        var spent = 0, n;
        for (n = 1; n <= t.level; n++) { spent += priceFor(t.role, n); }
        return Math.floor(spent * REFUND);
    }

    Game.prototype.remove = function (pad) {
        var t = this.towerAt(pad);
        if (this.over() || !t) { return false; }
        this.coins += refundFor(t);
        this.towers.splice(this.towers.indexOf(t), 1);
        return true;
    };

    // Move a helper to an empty spot. Free between rounds, costs magic during one.
    Game.prototype.hopCost = function () { return this.phase === 'wave' ? HOP_COST : 0; };

    Game.prototype.hop = function (from, to) {
        var t = this.towerAt(from), cost = this.hopCost();
        if (this.over() || !t || !isInt(to, 0, PADS.length - 1) || this.towerAt(to) || this.mana < cost) { return false; }
        this.mana -= cost;
        t.pad = to;
        return true;
    };

    function near(a, b) {
        var dx = PADS[a][0] - PADS[b][0], dy = PADS[a][1] - PADS[b][1];
        return dx * dx + dy * dy <= LINK_REACH * LINK_REACH;
    }

    // Every active link as { buddy, a, b } where a and b are pad numbers.
    Game.prototype.links = function () {
        var out = [], towers = this.towers;
        towers.forEach(function (a, i) {
            towers.slice(i + 1).forEach(function (b) {
                if (a.role === b.role || !near(a.pad, b.pad)) { return; }
                BUDDIES.forEach(function (k) {
                    if (k.roles.indexOf(a.role) >= 0 && k.roles.indexOf(b.role) >= 0) { out.push({ buddy: k, a: a.pad, b: b.pad }); }
                });
            });
        });
        return out;
    };

    // The buddy bonuses one helper has. Each kind counts once.
    Game.prototype.buddiesOf = function (pad) {
        var out = [];
        this.links().forEach(function (l) {
            if ((l.a === pad || l.b === pad) && out.indexOf(l.buddy) < 0) { out.push(l.buddy); }
        });
        return out;
    };

    Game.prototype.stats = function (t) {
        var base = TOWERS[t.role], boost = this.mods.power[t.role];
        var s = {
            range: base.range + (t.level - 1) * 0.25,
            rate: base.rate,
            power: base.power * POWER_AT[t.level - 1] * boost,
            slow: base.slow || 0,
            slowTime: (base.slowTime || 0) * (t.role === 'slower' ? boost : 1)
        };
        this.buddiesOf(t.pad).forEach(function (k) {
            s.power *= k.power || 1;
            s.rate *= k.rate || 1;
            s.range += k.range || 0;
        });
        s.range *= CELL;
        return s;
    };

    Game.prototype.startWave = function () {
        var groups, i, k;
        if (this.phase !== 'build') { return false; }
        groups = waveGroups(this.wave);
        this.queue = [];
        for (i = 0; i < groups.length; i++) {
            for (k = 0; k < groups[i][1]; k++) { this.queue.push(groups[i][0]); }
        }
        // From round 2 one visitor in each round is golden.
        this.golden = this.wave ? (this.wave * 7) % this.queue.length : -1;
        this.spawned = 0;
        this.spawnWait = 0;
        this.nap = 0;
        this.hustle = 0;
        this.phase = 'wave';
        return true;
    };

    Game.prototype.spawn = function (type) {
        var gold = this.spawned === this.golden;
        var late = Math.max(0, this.wave - WAVES.length + 1);
        var hp = Math.round(ENEMIES[type].hp * (1 + 0.12 * this.wave) * (1 + 0.12 * late) * (gold ? 1.5 : 1));
        this.spawned += 1;
        this.enemies.push({ type: type, gold: gold, hp: hp, max: hp, dist: 0, slow: 0, slowLeft: 0, x: points[0].x, y: points[0].y });
    };

    // Use a magic ability. playerLevel decides which are unlocked.
    Game.prototype.cast = function (id, playerLevel) {
        var a = ABILITIES.filter(function (x) { return x.id === id; })[0], wave = this.wave;
        if (!a || this.phase !== 'wave' || playerLevel < a.level || this.mana < a.cost) { return false; }
        this.mana -= a.cost;
        if (id === 'nap') {
            this.nap = 2.5;
        } else if (id === 'hustle') {
            this.hustle = 5;
        } else {
            this.enemies.forEach(function (e) { e.hp -= 25 * (1 + 0.1 * wave); });
        }
        return true;
    };

    function inRange(t, range, e) {
        var p = padPoint(t.pad), dx = e.x - p.x, dy = e.y - p.y;
        return e.dist > 0 && dx * dx + dy * dy <= range * range;
    }

    Game.prototype.fire = function (t) {
        var s = this.stats(t), targets = [], best = null, i, e;
        for (i = 0; i < this.enemies.length; i++) {
            e = this.enemies[i];
            if (e.hp > 0 && inRange(t, s.range, e)) {
                targets.push(e);
                if (!best || e.dist > best.dist) { best = e; }
            }
        }
        if (!best) { return false; }
        if (t.role !== 'splash') { targets = [best]; }
        for (i = 0; i < targets.length; i++) {
            targets[i].hp -= s.power;
            if (s.slow) {
                targets[i].slow = s.slow;
                targets[i].slowLeft = s.slowTime;
            }
        }
        this.effects.push({ pad: t.pad, role: t.role, skin: t.skin, x: best.x, y: best.y, range: s.range, age: 0 });
        return true;
    };

    // Advance the game by dt seconds. Only does something while a round runs.
    Game.prototype.step = function (dt) {
        var i, e, t, speed, p;
        for (i = this.effects.length - 1; i >= 0; i--) {
            this.effects[i].age += dt;
            if (this.effects[i].age > 0.3) { this.effects.splice(i, 1); }
        }
        if (this.phase !== 'wave') { return; }

        this.mana = Math.min(this.manaMax(), this.mana + MANA_REGEN * this.mods.flow * dt);
        this.nap = Math.max(0, this.nap - dt);
        this.hustle = Math.max(0, this.hustle - dt);

        this.spawnWait -= dt;
        if (this.queue.length && this.spawnWait <= 0) {
            this.spawn(this.queue.shift());
            this.spawnWait = 0.9;
        }

        for (i = 0; i < this.enemies.length; i++) {
            e = this.enemies[i];
            speed = ENEMIES[e.type].speed * CELL;
            if (e.slowLeft > 0) {
                speed *= 1 - e.slow;
                e.slowLeft -= dt;
            }
            if (this.nap > 0) { speed = 0; }
            e.dist += speed * dt;
            p = pointAt(e.dist);
            e.x = p.x;
            e.y = p.y;
        }

        for (i = 0; i < this.towers.length; i++) {
            t = this.towers[i];
            t.wait -= dt * (this.hustle > 0 ? 2 : 1);
            if (t.wait <= 0 && this.fire(t)) { t.wait = this.stats(t).rate; }
        }

        for (i = this.enemies.length - 1; i >= 0; i--) {
            e = this.enemies[i];
            if (e.hp <= 0) {
                this.coins += ENEMIES[e.type].reward * (e.gold ? 3 : 1);
                this.mana = Math.min(this.manaMax(), this.mana + (e.gold ? 25 : 1));
                this.enemies.splice(i, 1);
            } else if (e.dist >= pathLength) {
                this.lives = Math.max(0, this.lives - ENEMIES[e.type].bite);
                this.enemies.splice(i, 1);
            }
        }

        if (this.lives <= 0) {
            this.phase = 'lost';
            this.enemies = [];
            this.queue = [];
        } else if (!this.queue.length && !this.enemies.length) {
            this.wave += 1;
            this.coins += 20;
            this.phase = (!this.endless && this.wave >= WAVES.length) ? 'won' : 'build';
        }
    };

    // After winning, rounds can carry on for as long as the jar holds.
    Game.prototype.keepGoing = function () {
        if (this.phase !== 'won') { return false; }
        this.endless = true;
        this.phase = 'build';
        return true;
    };

    TD.engine = {
        CELL: CELL, COLS: COLS, ROWS: ROWS, CORNERS: CORNERS, PADS: PADS,
        TOWERS: TOWERS, ROLES: ROLES, ENEMIES: ENEMIES, WAVES: WAVES,
        ABILITIES: ABILITIES, BUDDIES: BUDDIES, MAX_LEVEL: MAX_LEVEL,
        points: points, pathLength: pathLength, pointAt: pointAt, padPoint: padPoint,
        waveGroups: waveGroups, newRun: newRun, cleanRun: cleanRun, refundFor: refundFor, upgradeCost: upgradeCost, Game: Game
    };
}(typeof window !== 'undefined' ? window : this));
