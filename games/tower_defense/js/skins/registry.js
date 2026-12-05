/**
 * FongTD.skins: registry for themes and tower skins. Cosmetic only.
 * A tower skin dresses one role. A theme dresses the whole board and names a
 * default tower skin for each role. Look order for a tower:
 *   1. the skin set on that one tower
 *   2. the player's choice for that role
 *   3. the theme default
 * See ../../README.md for how to add one. Strict ES5.
 */
(function (w) {
    'use strict';

    var TD = w.FongTD = w.FongTD || {};
    var has = Object.prototype.hasOwnProperty;
    var towers = {}, themes = {}, visitorSets = {}, towerOrder = [], themeOrder = [], visitorOrder = [];
    // A theme has one collectible piece for each of these rounds, in order.
    var PIECE_ROUNDS = [1, 3, 5, 7, 9, 10];

    function addTower(skin) {
        if (!skin || !skin.id || !skin.role || !skin.name || typeof skin.draw !== 'function' || typeof skin.shot !== 'function') { return false; }
        if (!has.call(towers, skin.id)) { towerOrder.push(skin.id); }
        towers[skin.id] = skin;
        return true;
    }

    function addTheme(theme) {
        if (!theme || !theme.id || !theme.name || !theme.towers || !theme.enemies || !theme.colors || !theme.words) { return false; }
        if (!theme.pieces || theme.pieces.length !== PIECE_ROUNDS.length) { return false; }
        if (!has.call(themes, theme.id)) { themeOrder.push(theme.id); }
        themes[theme.id] = theme;
        return true;
    }

    function theme(id) { return has.call(themes, id) ? themes[id] : themes[themeOrder[0]]; }

    function towerSkinsFor(role) {
        return towerOrder.filter(function (id) { return towers[id].role === role; }).map(function (id) { return towers[id]; });
    }

    function fits(id, role) { return typeof id === 'string' && has.call(towers, id) && towers[id].role === role; }

    // prefs is { theme: id, towers: { role: skinId } }. instanceSkin may be ''.
    function resolve(prefs, role, instanceSkin) {
        if (fits(instanceSkin, role)) { return towers[instanceSkin]; }
        if (prefs && prefs.towers && fits(prefs.towers[role], role)) { return towers[prefs.towers[role]]; }
        var id = theme(prefs && prefs.theme).towers[role];
        return fits(id, role) ? towers[id] : towerSkinsFor(role)[0];
    }

    // ---- visitor sets (enemy looks) unlocked by collecting pieces ----------
    // set is { id, name, unlock: { theme: themeId, count: X }, enemies: { basic, quick, big } }
    function addVisitors(set) {
        if (!set || !set.id || !set.name || !set.enemies || !set.unlock || !(set.unlock.count >= 1 && set.unlock.count <= PIECE_ROUNDS.length)) { return false; }
        if (!has.call(visitorSets, set.id)) { visitorOrder.push(set.id); }
        visitorSets[set.id] = set;
        return true;
    }

    // collection is { themeId: [piece index, ...] }
    function owned(collection, themeId) {
        var list = collection && has.call(collection, themeId) ? collection[themeId] : null;
        return Object.prototype.toString.call(list) === '[object Array]' ? list : [];
    }

    function unlocked(set, collection) { return owned(collection, set.unlock.theme).length >= set.unlock.count; }

    // Gives the piece for a cleared round. Returns { piece, have, of, opened } or null if nothing new.
    function award(collection, themeId, round) {
        var th = theme(themeId), i = PIECE_ROUNDS.indexOf(round), before, list;
        list = owned(collection, th.id);
        if (i < 0 || list.indexOf(i) >= 0) { return null; }
        before = list.length;
        collection[th.id] = list.concat(i);
        return {
            piece: th.pieces[i], have: before + 1, of: PIECE_ROUNDS.length,
            opened: visitorOrder.map(function (id) { return visitorSets[id]; }).filter(function (v) { return v.unlock.theme === th.id && v.unlock.count === before + 1; })
        };
    }

    // Keeps only real themes and real piece numbers from saved data.
    function cleanCollection(data) {
        var out = {};
        themeOrder.forEach(function (id) {
            var list = owned(data, id).filter(function (n, k, all) { return typeof n === 'number' && PIECE_ROUNDS[n] !== undefined && all.indexOf(n) === k; });
            if (list.length) { out[id] = list; }
        });
        return out;
    }

    // The enemy looks in use: the chosen unlocked set, or else the theme's own.
    function enemies(prefs, collection) {
        var id = prefs && prefs.visitors;
        if (typeof id === 'string' && has.call(visitorSets, id) && unlocked(visitorSets[id], collection)) { return visitorSets[id].enemies; }
        return theme(prefs && prefs.theme).enemies;
    }

    TD.skins = {
        addTower: addTower, addTheme: addTheme, theme: theme, resolve: resolve,
        addVisitors: addVisitors, unlocked: unlocked, owned: owned, award: award,
        cleanCollection: cleanCollection, enemies: enemies, PIECE_ROUNDS: PIECE_ROUNDS,
        visitorSets: function () { return visitorOrder.map(function (id) { return visitorSets[id]; }); },
        towerSkinsFor: towerSkinsFor,
        themes: function () { return themeOrder.map(function (id) { return themes[id]; }); }
    };

    // Small canvas helpers shared by skin files. Drawings are centred on 0,0.
    TD.draw = {
        circle: function (c, x, y, r, fill) {
            c.beginPath();
            c.arc(x, y, r, 0, Math.PI * 2);
            c.fillStyle = fill;
            c.fill();
        },
        ring: function (c, x, y, r, stroke, width) {
            c.beginPath();
            c.arc(x, y, r, 0, Math.PI * 2);
            c.strokeStyle = stroke;
            c.lineWidth = width;
            c.stroke();
        },
        box: function (c, x, y, bw, bh, fill) {
            c.fillStyle = fill;
            c.fillRect(x, y, bw, bh);
        },
        eyes: function (c, y, gap, r) {
            TD.draw.circle(c, -gap, y, r, '#ffffff');
            TD.draw.circle(c, gap, y, r, '#ffffff');
            TD.draw.circle(c, -gap, y, r * 0.55, '#2b2b2b');
            TD.draw.circle(c, gap, y, r * 0.55, '#2b2b2b');
        }
    };
}(typeof window !== 'undefined' ? window : this));
