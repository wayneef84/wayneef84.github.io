/**
 * FongGameSaves: export and import saved progress for each game, kept in this browser only.
 * High scores stay in FongScores. Look, cheer and play options stay in FongTheme, FongCheer and FongPrefs.
 * A static manifest lists each game and the localStorage keys that hold its progress, so the homepage
 * can list games before they are ever opened. Games can also call register() at run time.
 * Only keys named in the manifest are ever written. Values are raw strings. Keys marked json must parse.
 * Strict ES5. No network. Every storage call is wrapped in try/catch. Docs: docs/GAMESAVES.md
 */
(function (w) {
    'use strict';

    var has = Object.prototype.hasOwnProperty;
    var MAX_CHARS = 600000;        // whole file
    var MAX_VALUE = 200000;        // one stored value
    var FORMAT_ONE = 'fong-game-save';
    var FORMAT_ALL = 'fong-game-saves';

    var MAX_PREFIXED = 200;   // most prefix-matched keys one game may export or import
    var KEY_OK = /^[A-Za-z0-9_.:-]{1,120}$/;   // a key found by prefix must look like this

    // id -> { id, name, keys: [], prefixes: [], json: { key or prefix: true } }
    var games = {};
    var order = [];

    function isArr(a) { return Object.prototype.toString.call(a) === '[object Array]'; }

    function badName(k) { return k === '__proto__' || k === 'constructor' || k === 'prototype'; }

    function badKey(o, depth) {
        if (depth > 30) { return true; }
        if (!o || typeof o !== 'object') { return false; }
        var ks = Object.keys(o);
        for (var i = 0; i < ks.length; i++) {
            if (badName(ks[i])) { return true; }
            if (badKey(o[ks[i]], depth + 1)) { return true; }
        }
        return false;
    }

    function readKey(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
    function removeKey(k) { try { w.localStorage.removeItem(k); return true; } catch (e) { return false; } }
    function writeKey(k, v) { try { w.localStorage.setItem(k, v); return true; } catch (e) { return false; } }

    function register(id, info) {
        if (typeof id !== 'string' || !id || badName(id) || !info) { return false; }
        var g = has.call(games, id) ? games[id] : null;
        if (!g) {
            g = games[id] = { id: id, name: id, keys: [], prefixes: [], json: {} };
            order.push(id);
        }
        if (typeof info.name === 'string' && info.name) { g.name = info.name; }
        var i, k;
        var keys = isArr(info.keys) ? info.keys : [];
        for (i = 0; i < keys.length; i++) {
            k = keys[i];
            if (typeof k === 'string' && k && !badName(k) && g.keys.indexOf(k) < 0) { g.keys.push(k); }
        }
        var pf = isArr(info.prefixes) ? info.prefixes : [];
        for (i = 0; i < pf.length; i++) {
            k = pf[i];
            if (typeof k === 'string' && k && !badName(k) && KEY_OK.test(k) && g.prefixes.indexOf(k) < 0) { g.prefixes.push(k); }
        }
        var js = isArr(info.json) ? info.json : [];
        for (i = 0; i < js.length; i++) {
            if (typeof js[i] === 'string' && (g.keys.indexOf(js[i]) >= 0 || g.prefixes.indexOf(js[i]) >= 0)) { g.json[js[i]] = true; }
        }
        return true;
    }

    // ---- manifest ------------------------------------------------------
    register('nightlite-choir', { name: 'Nightlite Choir+', keys: ['nightlite.save', 'nightlite.mix', 'nightlite.vol', 'nightlite.rare'], json: ['nightlite.save', 'nightlite.mix'] });
    // games/j and games/j_v1 share these keys. J Quiz keeps its own Export and Import buttons too.
    register('j-quiz', { name: 'J Quiz', keys: ['j_muted', 'j_category_order'], prefixes: ['j_history_', 'j_score_', 'j_best_'], json: ['j_category_order', 'j_history_', 'j_score_', 'j_best_'] });
    register('s4k-mixer-v2', { name: 'S4K Mixer v2', keys: ['sprunkiV2.slots', 'sprunkiV2.pack', 'sprunkiV2.vol', 'sprunkiV2.saves', 'sprunkiV2.saveNum'], json: ['sprunkiV2.saves'] });
    register('s4k-mixer', { name: 'S4K Mixer (custom characters)', keys: ['s4k_custom_chars'], json: ['s4k_custom_chars'] });
    register('slots', { name: 'Slots', keys: ['fong.slots.v4'], json: ['fong.slots.v4'] });
    register('jigsaw', { name: 'Jigsaw', keys: ['fong.jigsaw.v2'], json: ['fong.jigsaw.v2'] });
    register('sudoku', { name: 'Sudoku (game in progress)', keys: ['sudoku_autosave'], json: ['sudoku_autosave'] });
    register('xtc-ball', { name: 'XTC Ball (custom balls)', keys: ['oracle_custom_balls'], json: ['oracle_custom_balls'] });
    register('tower-defense', { name: 'Tower Defense', keys: ['fong.towerdefense.save'], json: ['fong.towerdefense.save'] });
    register('big2', { name: 'Big 2', keys: ['fong.big2.opts'], json: ['fong.big2.opts'] });
    register('card-games', { name: 'Card games (balance and War history)', keys: ['family_arcade_balance', 'war_history', 'war_match_history'], json: ['war_history', 'war_match_history'] });
    register('13card', { name: '13 Card', keys: ['fong.13card.save'], json: ['fong.13card.save'] });
    register('tracing-words', { name: 'Trace Words', keys: ['fong_custom_words', 'fong_word_category'], json: ['fong_custom_words'] });
    register('tracing-chinese', { name: 'Trace Chinese', keys: ['chinese-settings', 'chinese-completed', 'chinese-daily'], json: ['chinese-settings', 'chinese-completed', 'chinese-daily'] });
    register('tracing-sentences', { name: 'Trace Sentences', keys: ['sentences-settings', 'sentences-saved', 'sentences-completed', 'sentences-unlocked'], json: ['sentences-settings', 'sentences-saved', 'sentences-completed', 'sentences-unlocked'] });

    // A key is accepted if it is an exact registered key, or starts with a registered prefix and has a safe shape.
    function keyAllowed(g, k) {
        if (g.keys.indexOf(k) >= 0) { return true; }
        if (typeof k !== 'string' || !KEY_OK.test(k) || badName(k)) { return false; }
        for (var i = 0; i < g.prefixes.length; i++) {
            if (k.length > g.prefixes[i].length && k.indexOf(g.prefixes[i]) === 0) { return true; }
        }
        return false;
    }

    // True if the value under this key must parse as JSON (declared key, or under a declared json prefix).
    function keyIsJson(g, k) {
        if (has.call(g.json, k)) { return true; }
        for (var i = 0; i < g.prefixes.length; i++) {
            if (has.call(g.json, g.prefixes[i]) && k.indexOf(g.prefixes[i]) === 0) { return true; }
        }
        return false;
    }

    function startsWithPrefix(g, k) {
        for (var i = 0; i < g.prefixes.length; i++) { if (k.length > g.prefixes[i].length && k.indexOf(g.prefixes[i]) === 0) { return true; } }
        return false;
    }

    // Keys under a registered prefix. A key import would refuse (odd characters, over 120 characters) or more than
    // MAX_PREFIXED of them is reported through warnings instead of silently dropped.
    function prefixedKeys(g, warnings) {
        var out = [], n = 0, i, k, bad = 0;
        try { n = w.localStorage.length; } catch (e) { return out; }
        for (i = 0; i < n; i++) {
            try { k = w.localStorage.key(i); } catch (e2) { k = null; }
            if (typeof k !== 'string' || g.keys.indexOf(k) >= 0 || !startsWithPrefix(g, k)) { continue; }
            if (keyAllowed(g, k)) { out.push(k); } else { bad++; }
        }
        out.sort();
        if (warnings) {
            if (bad) { warnings.push(g.name + ': ' + bad + ' saved item' + (bad === 1 ? ' has' : 's have') + ' a name that cannot be restored (odd characters or too long). ' + (bad === 1 ? 'It is' : 'They are') + ' left out.'); }
            if (out.length > MAX_PREFIXED) { warnings.push(g.name + ': ' + out.length + ' saved items is more than the ' + MAX_PREFIXED + ' that can be restored. Only the first ' + MAX_PREFIXED + ' would come back.'); }
        }
        return out;
    }

    // ---- reading -------------------------------------------------------

    function gameData(g, warnings) {
        var out = {}, any = false, i, v, all = g.keys;
        if (g.prefixes.length) { all = g.keys.concat(prefixedKeys(g, warnings)); }
        for (i = 0; i < all.length; i++) {
            v = readKey(all[i]);
            if (typeof v === 'string') { out[all[i]] = v; any = true; }
        }
        return any ? out : null;
    }

    function list() {
        var out = [], i, g;
        for (i = 0; i < order.length; i++) {
            g = games[order[i]];
            out.push({ id: g.id, name: g.name, keys: g.keys.slice(), prefixes: g.prefixes.slice(), hasData: !!gameData(g) });
        }
        return out;
    }

    // Warnings for anything import would refuse: a value over MAX_VALUE or a file over MAX_CHARS.
    function sizeWarnings(g, data, warnings) {
        var ks = Object.keys(data), i;
        for (i = 0; i < ks.length; i++) {
            if (data[ks[i]].length > MAX_VALUE) {
                warnings.push(g.name + ': ' + ks[i] + ' is too big to import again (' + data[ks[i]].length + ' characters, the limit is ' + MAX_VALUE + '). It will be skipped on import.');
            }
        }
    }

    function fileWarning(text, warnings) {
        if (text.length > MAX_CHARS) {
            warnings.push('This file is ' + text.length + ' characters, over the ' + MAX_CHARS + ' limit, so it cannot be imported as one file.');
        }
    }

    // Returns {text, warnings}. text is '' for an unknown game.
    function exportGame(id) {
        var warnings = [];
        if (typeof id !== 'string' || !has.call(games, id)) { return { text: '', warnings: ['Unknown game.'] }; }
        var g = games[id], data = gameData(g, warnings) || {};
        sizeWarnings(g, data, warnings);
        var text = JSON.stringify({ format: FORMAT_ONE, version: 1, game: g.id, name: g.name, saved: new Date().toISOString(), data: data }, null, 2);
        fileWarning(text, warnings);
        return { text: text, warnings: warnings };
    }

    function exportObject(warnings) {
        var out = {}, i, g, d;
        for (i = 0; i < order.length; i++) {
            g = games[order[i]];
            d = gameData(g, warnings);
            if (d) { out[g.id] = { name: g.name, data: d }; }
        }
        return out;
    }

    // Returns {text, warnings}.
    function exportAll() {
        var warnings = [], obj = exportObject(warnings), ids = Object.keys(obj), i;
        for (i = 0; i < ids.length; i++) { sizeWarnings(games[ids[i]], obj[ids[i]].data, warnings); }
        var text = JSON.stringify({ format: FORMAT_ALL, version: 1, saved: new Date().toISOString(), games: obj }, null, 2);
        fileWarning(text, warnings);
        return { text: text, warnings: warnings };
    }

    // Warnings for the games part of the everything file (the caller checks the whole file length).
    function exportWarnings() {
        var warnings = [], obj = exportObject(warnings), ids = Object.keys(obj), i;
        for (i = 0; i < ids.length; i++) { sizeWarnings(games[ids[i]], obj[ids[i]].data, warnings); }
        return warnings;
    }

    // Cheap list of the manifest (no stored data is read). For callers that poll.
    function manifest() {
        var out = [], i, g;
        for (i = 0; i < order.length; i++) { g = games[order[i]]; out.push({ id: g.id, name: g.name, keys: g.keys.slice(), prefixes: g.prefixes.slice() }); }
        return out;
    }

    // One-step undo support for callers that replace a game's data. snapshot() copies every stored key of the game,
    // rollback() puts exactly that back (keys that did not exist before are removed). Nothing here is exported.
    function snapshot(id) {
        if (typeof id !== 'string' || !has.call(games, id)) { return null; }
        return { game: id, data: gameData(games[id]) || {} };
    }
    function rollback(snap) {
        if (!snap || typeof snap.game !== 'string' || !has.call(games, snap.game) || !snap.data || typeof snap.data !== 'object') { return false; }
        var g = games[snap.game], now = gameData(g) || {}, ks = Object.keys(now), i, ok = true, k;
        for (i = 0; i < ks.length; i++) { if (!has.call(snap.data, ks[i])) { removeKey(ks[i]); } }
        ks = Object.keys(snap.data);
        for (i = 0; i < ks.length; i++) {
            k = ks[i];
            if (!keyAllowed(g, k) || typeof snap.data[k] !== 'string') { continue; }
            if (!writeKey(k, snap.data[k])) { ok = false; }
        }
        return ok;
    }

    // ---- importing -----------------------------------------------------

    // Checks one game's data object. Returns { writes: {key: value}, skipped: n }.
    function plan(g, data, mode, notes) {
        var writes = {}, skipped = 0, ks = Object.keys(data), i, k, v, n = 0, kept = 0, pre = 0;
        for (i = 0; i < ks.length; i++) {
            k = ks[i]; v = data[k];
            if (!keyAllowed(g, k)) { continue; }   // unknown keys are dropped quietly
            if (g.keys.indexOf(k) < 0 && ++pre > MAX_PREFIXED) {   // too many prefix keys: keep the first MAX_PREFIXED
                skipped++; if (pre === MAX_PREFIXED + 1) { notes.push(g.name + ': more than ' + MAX_PREFIXED + ' saved items, the rest were skipped.'); }
                continue;
            }
            if (typeof v !== 'string') { skipped++; notes.push(g.name + ': skipped ' + k + ' (not text).'); continue; }
            if (v.length > MAX_VALUE) { skipped++; notes.push(g.name + ': skipped ' + k + ' (too big).'); continue; }
            if (keyIsJson(g, k)) {
                var p;
                try { p = JSON.parse(v); } catch (e) { skipped++; notes.push(g.name + ': skipped ' + k + ' (not valid JSON).'); continue; }
                if (badKey(p, 0)) { skipped++; notes.push(g.name + ': skipped ' + k + ' (keys not allowed).'); continue; }
            }
            if (mode === 'merge' && readKey(k) !== null) { skipped++; kept++; continue; }
            writes[k] = v; n++;
        }
        return { writes: writes, skipped: skipped, count: n, kept: kept };
    }

    function importJSON(text, opts) {
        opts = opts || {};
        var mode = opts.mode === 'replace' ? 'replace' : 'merge';
        var dry = !!opts.dryRun;
        var only = isArr(opts.only) ? opts.only : null;
        var res = { ok: false, errors: [], games: [], applied: 0, skipped: 0, notes: [] };
        if (typeof text !== 'string' || !text) { res.errors.push('Nothing to read.'); return res; }
        if (text.length > MAX_CHARS) { res.errors.push('That file is too big.'); return res; }
        var d;
        try { d = JSON.parse(text); } catch (e) { res.errors.push('That file is not valid JSON.'); return res; }
        if (!d || typeof d !== 'object' || Array.isArray(d) || d.version !== 1 || (d.format !== FORMAT_ONE && d.format !== FORMAT_ALL)) {
            res.errors.push('That is not a Fong game save file.'); return res;
        }
        if (badKey(d, 0)) { res.errors.push('That file has keys that are not allowed.'); return res; }

        var items = [], ids, i;   // [{id, data}]
        if (d.format === FORMAT_ONE) {
            if (typeof d.game !== 'string' || !d.data || typeof d.data !== 'object' || Array.isArray(d.data)) { res.errors.push('That save file is missing its data.'); return res; }
            items.push({ id: d.game, data: d.data });
        } else {
            if (!d.games || typeof d.games !== 'object' || Array.isArray(d.games)) { res.errors.push('That save file is missing its games.'); return res; }
            ids = Object.keys(d.games);
            for (i = 0; i < ids.length; i++) {
                var e2 = d.games[ids[i]];
                if (e2 && typeof e2 === 'object' && e2.data && typeof e2.data === 'object' && !Array.isArray(e2.data)) { items.push({ id: ids[i], data: e2.data }); }
                else { res.skipped++; res.notes.push('Skipped ' + ids[i] + ' (no data).'); }
            }
        }

        var plans = [], j, it, g, p, kept = 0;
        for (i = 0; i < items.length; i++) {
            it = items[i];
            if (only && only.indexOf(it.id) < 0) { continue; }
            if (!has.call(games, it.id)) { res.skipped++; res.notes.push('Skipped a game this arcade does not know.'); continue; }
            g = games[it.id];
            p = plan(g, it.data, mode, res.notes);
            res.skipped += p.skipped;
            kept += p.kept;
            if (p.count > 0) { plans.push({ g: g, p: p }); }
        }
        if (!plans.length) {
            if (kept > 0) { res.alreadyHave = true; res.errors.push('You already have saves here. Use Replace to load the file.'); }
            else { res.errors.push('Nothing in that file can be added to your games.'); }
            return res;
        }

        for (i = 0; i < plans.length; i++) {
            res.games.push({ id: plans[i].g.id, name: plans[i].g.name, keys: plans[i].p.count });
        }
        if (!dry) {
            // Snapshot every key about to change. If any write fails, put everything back and report nothing applied.
            var todo = [], prev = {}, ks, done = [];
            for (i = 0; i < plans.length; i++) {
                ks = Object.keys(plans[i].p.writes);
                for (j = 0; j < ks.length; j++) { todo.push([ks[j], plans[i].p.writes[ks[j]]]); prev[ks[j]] = readKey(ks[j]); }
            }
            for (i = 0; i < todo.length; i++) {
                if (writeKey(todo[i][0], todo[i][1])) { done.push(todo[i][0]); continue; }
                for (j = 0; j < done.length; j++) {
                    if (prev[done[j]] === null) { removeKey(done[j]); } else { writeKey(done[j], prev[done[j]]); }
                }
                res.ok = false; res.applied = 0; res.games = [];
                res.errors.push('Could not save (the browser blocked storage or it is full). Nothing was changed.');
                return res;
            }
            res.applied = done.length;
        }
        if (dry) { res.applied = 0; }
        res.ok = true;
        return res;
    }

    var api = {
        register: register,
        list: list,
        manifest: manifest,
        snapshot: snapshot,
        rollback: rollback,
        exportGame: exportGame,
        exportAll: exportAll,
        exportObject: exportObject,
        exportWarnings: exportWarnings,
        MAX_CHARS: MAX_CHARS,
        MAX_PREFIXED: MAX_PREFIXED,
        MAX_VALUE: MAX_VALUE
    };
    api.importJSON = importJSON;
    w.FongGameSaves = api;
})(window);
