/** F.O.N.G. Tower Defense screen: canvas drawing, taps, panels and saving. Strict ES5. */
(function (w) {
    'use strict';

    var TD = w.FongTD, E = TD.engine, S = TD.skins, P = TD.progress;
    var doc = w.document;
    var KEY = 'fong.towerdefense.save';
    var WIDTH = E.COLS * E.CELL, HEIGHT = E.ROWS * E.CELL;

    var prefs = { theme: 'cookies', towers: {}, visitors: '' };
    var collection = {};           // theme pieces found. Kept when a new game starts
    var news = [];                 // things just found or earned
    var profile = P.fresh();       // player level, star perks and Buddy Book
    var hopping = -1;              // spot of the helper waiting to hop
    var fast = false;
    var checkpoint = E.newRun();   // run as it stood before the current round
    var game, abilityButtons = [], selected = -1, paused = false, lastTime = 0, shownPhase = '', panelKey = '';
    var canvas, ctx, padButtons = [];

    function $(id) { return doc.getElementById(id); }

    function readSave() {
        var raw, data, run, i, role;
        try { raw = w.localStorage.getItem(KEY); } catch (e) { return; }
        try { data = JSON.parse(raw); } catch (e2) { return; }
        if (!data || data.v !== 1) { return; }
        if (data.prefs && typeof data.prefs.theme === 'string') { prefs.theme = S.theme(data.prefs.theme).id; }
        for (i = 0; i < E.ROLES.length; i++) {
            role = E.ROLES[i];
            if (data.prefs && data.prefs.towers && typeof data.prefs.towers[role] === 'string') { prefs.towers[role] = data.prefs.towers[role]; }
        }
        if (data.prefs && typeof data.prefs.visitors === 'string') { prefs.visitors = data.prefs.visitors; }
        collection = S.cleanCollection(data.pieces);
        profile = P.clean(data.profile);
        run = E.cleanRun(data.run);
        checkpoint = run || E.newRun(P.mods(profile));
    }

    // A bad save must never stop the game from opening.
    function load() {
        try {
            readSave();
        } catch (e) {
            prefs = { theme: 'cookies', towers: {}, visitors: '' };
            collection = {};
            profile = P.fresh();
            checkpoint = E.newRun();
        }
    }

    function save() {
        try { w.localStorage.setItem(KEY, JSON.stringify({ v: 1, prefs: prefs, pieces: collection, profile: profile, run: checkpoint })); } catch (e) { /* storage full or blocked: keep playing */ }
    }

    function el(tag, cls, text) {
        var n = doc.createElement(tag);
        if (cls) { n.className = cls; }
        if (text !== undefined) { n.textContent = text; }
        return n;
    }

    function button(label, cls, onClick, disabled) {
        var b = el('button', 'btn' + (cls ? ' ' + cls : ''), label);
        b.type = 'button';
        b.disabled = !!disabled;
        b.addEventListener('click', onClick);
        return b;
    }

    // A small picture of a tower skin, used on buttons.
    function preview(skin) {
        var c = doc.createElement('canvas');
        c.width = 80;
        c.height = 80;
        c.className = 'preview';
        c.setAttribute('aria-hidden', 'true');
        var g = c.getContext('2d');
        g.translate(40, 42);
        g.scale(2, 2);
        skin.draw(g);
        return c;
    }

    function skinButton(skin, line, cls, onClick, disabled) {
        var b = button('', 'card' + (cls ? ' ' + cls : ''), onClick, disabled);
        b.appendChild(preview(skin));
        b.appendChild(el('span', 'name', skin.name));
        if (line) { b.appendChild(el('span', 'line', line)); }
        return b;
    }

    // ---- drawing --------------------------------------------------------
    function drawBoard(theme) {
        var col, row, i, c = theme.colors;
        ctx.fillStyle = c.ground;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = c.tile;
        for (row = 0; row < E.ROWS; row++) {
            for (col = row % 2; col < E.COLS; col += 2) { ctx.fillRect(col * E.CELL, row * E.CELL, E.CELL, E.CELL); }
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(E.points[0].x, E.points[0].y);
        for (i = 1; i < E.points.length; i++) { ctx.lineTo(E.points[i].x, E.points[i].y); }
        ctx.strokeStyle = c.pathEdge;
        ctx.lineWidth = 38;
        ctx.stroke();
        ctx.strokeStyle = c.path;
        ctx.lineWidth = 30;
        ctx.stroke();
    }

    // Dashed lines between helpers that are buddies.
    function drawLinks() {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        game.links().forEach(function (l) {
            var a = E.padPoint(l.a), b = E.padPoint(l.b);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        });
        ctx.restore();
    }

    function draw() {
        var theme = S.theme(prefs.theme), c = theme.colors, i, p, t, e, fx, end;
        drawBoard(theme);
        drawLinks();

        for (i = 0; i < E.PADS.length; i++) {
            p = E.padPoint(i);
            t = game.towerAt(i);
            TD.draw.circle(ctx, p.x, p.y, 20, c.pad);
            TD.draw.ring(ctx, p.x, p.y, 20, i === selected ? '#1d3557' : c.padEdge, i === selected ? 4 : 2);
            if (hopping >= 0 && !t) { TD.draw.ring(ctx, p.x, p.y, 24, '#8338ec', 3); }
            if (!t) {
                TD.draw.box(ctx, p.x - 7, p.y - 1.5, 14, 3, c.padEdge);
                TD.draw.box(ctx, p.x - 1.5, p.y - 7, 3, 14, c.padEdge);
                continue;
            }
            ctx.save();
            ctx.translate(p.x, p.y);
            S.resolve(prefs, t.role, t.skin).draw(ctx);
            ctx.restore();
            if (t.level > 1) {
                TD.draw.circle(ctx, p.x - 15, p.y - 15, 7, '#ffd60a');
                ctx.fillStyle = '#3d2b00';
                ctx.font = 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(t.level), p.x - 15, p.y - 14.5);
            }
        }

        if (selected >= 0 && game.towerAt(selected)) {
            p = E.padPoint(selected);
            TD.draw.circle(ctx, p.x, p.y, game.stats(game.towerAt(selected)).range, 'rgba(29,53,87,0.12)');
        }

        end = E.points[E.points.length - 1];
        ctx.save();
        ctx.translate(end.x, end.y);
        theme.goal(ctx, game.lives / game.jar);
        ctx.restore();

        for (i = 0; i < game.enemies.length; i++) {
            e = game.enemies[i];
            ctx.save();
            ctx.translate(e.x, e.y);
            if (e.gold) {
                TD.draw.circle(ctx, 0, 0, 21, 'rgba(255,214,10,0.55)');
                TD.draw.ring(ctx, 0, 0, 21, '#e09f00', 2);
            }
            S.enemies(prefs, collection)[e.type].draw(ctx);
            ctx.restore();
            TD.draw.box(ctx, e.x - 15, e.y - 25, 30, 5, 'rgba(0,0,0,0.25)');
            // The bar fills up as the visitor gets full.
            TD.draw.box(ctx, e.x - 15, e.y - 25, 30 * Math.min(1, 1 - e.hp / e.max), 5, '#2a9d8f');
            if (game.nap > 0) { TD.draw.circle(ctx, e.x + 16, e.y - 14, 5, 'rgba(131,56,236,0.8)'); }
            if (e.slowLeft > 0) { TD.draw.ring(ctx, e.x, e.y, 19, 'rgba(58,134,255,0.8)', 2); }
        }

        for (i = 0; i < game.effects.length; i++) {
            fx = game.effects[i];
            t = game.towerAt(fx.pad);
            S.resolve(prefs, fx.role, t ? t.skin : fx.skin).shot(ctx, E.padPoint(fx.pad), fx, Math.min(1, fx.age / 0.25), fx.range);
        }
    }

    // ---- panels ---------------------------------------------------------
    function select(pad) {
        if (hopping >= 0 && !game.towerAt(pad)) {
            if (game.hop(hopping, pad)) {
                hopping = -1;
                selected = pad;
                changed();
                return;
            }
        }
        hopping = -1;
        selected = selected === pad ? -1 : pad;
        panelKey = '';
        refresh();
    }

    // Skin picked for one placed tower. Also kept on the checkpoint so a retry remembers it.
    function setTowerSkin(pad, id) {
        var t = game.towerAt(pad), i;
        if (!t) { return; }
        t.skin = id;
        for (i = 0; i < checkpoint.towers.length; i++) {
            if (checkpoint.towers[i].id === t.id && checkpoint.towers[i].role === t.role) { checkpoint.towers[i].skin = id; }
        }
        save();
    }

    function nextLook(pad) {
        var t = game.towerAt(pad);
        var list = S.towerSkinsFor(t.role);
        var now = list.indexOf(S.resolve(prefs, t.role, t.skin));
        setTowerSkin(pad, list[(now + 1) % list.length].id);
        panelKey = '';
        refresh();
    }

    function noteBuddies() {
        game.links().forEach(function (l) {
            if (profile.book.indexOf(l.buddy.id) < 0) {
                profile.book.push(l.buddy.id);
                news.push('\uD83E\uDD1D New buddies: ' + l.buddy.name + '! +15 XP');
                earn(15);
            }
        });
    }

    function earn(xp) {
        var before = P.level(profile.xp).level, after;
        profile.xp += xp;
        after = P.level(profile.xp).level;
        if (after > before) {
            news.push('\u2B50 You are level ' + after + '! Spend your new star.');
            E.ABILITIES.forEach(function (k) {
                if (k.level > before && k.level <= after) { news.push('New magic: ' + k.name); }
            });
        }
    }

    // Anything done between rounds is saved at once.
    function changed() {
        noteBuddies();
        if (game.phase === 'build') { checkpoint = game.snapshot(); }
        save();
        panelKey = '';
        refresh();
    }

    function nextPreview(theme) {
        var looks = S.enemies(prefs, collection);
        var text = E.waveGroups(game.wave).map(function (grp) { return looks[grp[0]].name + ' \u00D7' + grp[1]; }).join(', ');
        return 'Next ' + theme.words.wave.toLowerCase() + ': ' + text + (game.wave ? ', 1 golden' : '');
    }

    function fillPanel(theme) {
        var panel = $('panel'), t = selected >= 0 ? game.towerAt(selected) : null, row, cost, skin, buddies;
        panel.textContent = '';
        if ($('announce').textContent !== news.join('. ')) { $('announce').textContent = news.join('. '); }
        if (news.length && game.phase !== 'wave' && selected < 0) { panel.appendChild(el('p', 'news', news.join(' \u00B7 '))); }
        if (game.over()) {
            panel.appendChild(el('p', 'message', game.phase === 'won' ? theme.words.win : theme.words.lose));
            row = el('div', 'row');
            if (game.phase === 'lost') {
                row.appendChild(button('Try that round again', 'primary', retry));
            } else {
                row.appendChild(button('Endless rounds', 'primary', function () {
                    if (game.keepGoing()) { shownPhase = game.phase; changed(); }
                }));
            }
            row.appendChild(button('New game', '', function () {
                if (askNewGame()) { restart(); }
            }));
            panel.appendChild(row);
            return;
        }
        if (hopping >= 0) {
            panel.appendChild(el('p', 'message', 'Tap a ringed spot to hop there' + (game.hopCost() ? ' (' + game.hopCost() + ' magic).' : '.')));
            panel.appendChild(button('Stay here', 'wide', function () { hopping = -1; panelKey = ''; refresh(); }));
            return;
        }
        if (selected >= 0 && !t) {
            row = el('div', 'row');
            E.ROLES.forEach(function (role) {
                var look = S.resolve(prefs, role, '');
                cost = E.TOWERS[role].cost;
                row.appendChild(skinButton(look, cost + ' ' + theme.words.coins, '', function () {
                    if (game.build(selected, role)) { selected = -1; changed(); }
                }, game.coins < cost));
            });
            panel.appendChild(row);
            return;
        }
        if (t) {
            skin = S.resolve(prefs, t.role, t.skin);
            buddies = game.buddiesOf(t.pad).map(function (k) { return k.name; });
            panel.appendChild(el('p', 'message', skin.name + ' \u00B7 level ' + t.level + (buddies.length ? ' \u00B7 \uD83E\uDD1D ' + buddies.join(', ') : '')));
            row = el('div', 'row tight');
            cost = E.upgradeCost(t);
            row.appendChild(button(cost ? 'Grow ' + cost : 'Best level', 'primary', function () {
                if (game.upgrade(selected)) { changed(); }
            }, !cost || game.coins < cost));
            row.appendChild(button('Hop', '', function () { hopping = selected; panelKey = ''; refresh(); },
                game.mana < game.hopCost() || game.towers.length >= E.PADS.length));
            row.appendChild(button('Costume', '', function () { nextLook(selected); }));
            row.appendChild(button('Sell +' + E.refundFor(t), '', function () {
                if (game.remove(selected)) { selected = -1; changed(); }
            }));
            panel.appendChild(row);
            return;
        }
        if (game.phase === 'build') {
            cost = game.coins >= E.TOWERS.thrower.cost;
            panel.appendChild(el('p', 'message', !game.towers.length ? 'Tap a plus to add your first helper.' :
                (cost && game.towers.length < 2 ? 'You can add another helper! ' : '') + nextPreview(theme)));
            panel.appendChild(button(theme.words.start, 'primary wide', startWave, !game.towers.length && cost));
        } else {
            panel.appendChild(el('p', 'message', 'Here they come! You can still add helpers.'));
            row = el('div', 'row');
            row.appendChild(button(paused ? 'Resume' : 'Pause', '', function () {
                paused = !paused;
                panelKey = '';
                refresh();
            }));
            row.appendChild(button(fast ? 'Normal speed' : 'Fast 2x', fast ? 'on' : '', function () {
                fast = !fast;
                panelKey = '';
                refresh();
            }));
            panel.appendChild(row);
        }
    }

    function makeAbilities() {
        E.ABILITIES.forEach(function (k) {
            var b = button('', 'magic', function () {
                if (!paused && game.cast(k.id, P.level(profile.xp).level)) { refresh(); }
            });
            $('abilities').appendChild(b);
            abilityButtons.push(b);
        });
    }

    function refreshAbilities() {
        var mine = P.level(profile.xp).level;
        $('manaFill').style.width = Math.round(game.mana / game.manaMax() * 100) + '%';
        $('manaText').textContent = 'Magic ' + Math.floor(game.mana) + ' / ' + game.manaMax();
        E.ABILITIES.forEach(function (k, i) {
            var b = abilityButtons[i], locked = mine < k.level;
            var text = locked ? '\uD83D\uDD12 Lv ' + k.level : k.icon + ' ' + k.cost;
            if (b.getAttribute('data-text') !== text) {
                b.setAttribute('data-text', text);
                b.textContent = '';
                b.appendChild(el('span', '', text));
                b.appendChild(el('span', 'tiny', k.name));
            }
            b.setAttribute('aria-label', k.name + (locked ? ', unlocks at level ' + k.level : ', costs ' + k.cost + ' magic'));
            b.title = k.name;
            b.disabled = locked || game.phase !== 'wave' || paused || game.mana < k.cost;
        });
    }

    // Rebuild the panel only when something it shows has changed.
    function refresh() {
        var theme = S.theme(prefs.theme), t = selected >= 0 ? game.towerAt(selected) : null, key, afford, round;
        $('coins').textContent = theme.words.coins + ' ' + game.coins;
        $('lives').textContent = theme.words.lives + ' ' + game.lives;
        round = game.endless ? String(game.wave + 1) : Math.min(game.wave + 1, E.WAVES.length) + '/' + E.WAVES.length;
        $('wave').textContent = 'Round ' + round;
        $('meBtn').textContent = '\u2B50 Lv ' + P.level(profile.xp).level;
        $('meBtn').className = 'btn' + (P.starsFree(profile) > 0 ? ' spend' : '');
        $('meBtn').setAttribute('aria-label', 'My player, level ' + P.level(profile.xp).level + (P.starsFree(profile) > 0 ? ', stars to spend' : ''));
        afford = E.ROLES.map(function (r) { return game.coins >= E.TOWERS[r].cost ? 1 : 0; }).join('');
        afford += t ? [game.coins >= E.upgradeCost(t), game.mana >= game.hopCost()].join('') : '';
        key = [game.phase, selected, hopping, t ? t.role + t.level + t.skin : '', afford, paused, fast, prefs.theme, news.length].join('|');
        if (key !== panelKey) {
            panelKey = key;
            fillPanel(theme);
        }
        refreshAbilities();
        padButtons.forEach(function (b, i) {
            var tw = game.towerAt(i);
            b.setAttribute('aria-label', 'Spot ' + (i + 1) + ': ' + (tw ? S.resolve(prefs, tw.role, tw.skin).name : 'empty'));
            b.setAttribute('aria-pressed', i === selected ? 'true' : 'false');
        });
    }

    function startWave() {
        checkpoint = game.snapshot();
        save();
        selected = -1;
        hopping = -1;
        paused = false;
        news = [];
        game.startWave();
        shownPhase = game.phase;
        panelKey = '';
        refresh();
    }

    function retry() {
        game = new E.Game(checkpoint, P.mods(profile));
        shownPhase = game.phase;
        selected = -1;
        hopping = -1;
        paused = false;
        panelKey = '';
        refresh();
    }

    function askNewGame() {
        return w.confirm('Start a new game? Your level, stars, pieces and skins stay.');
    }

    function restart() {
        checkpoint = E.newRun(P.mods(profile));
        news = [];
        save();
        retry();
    }

    // A round was just cleared.
    function cleared() {
        findPiece(game.wave);
        earn(10 + Math.min(game.wave, 20) + (game.phase === 'won' ? 30 : 0));
        checkpoint = game.snapshot();
        save();
    }

    // ---- player dialog --------------------------------------------------
    function fillMe() {
        var body = $('meBody'), lv = P.level(profile.xp), list;
        body.textContent = '';
        body.appendChild(el('h3', '', 'Level ' + lv.level + ' \u00B7 ' + lv.into + ' / ' + lv.need + ' XP'));
        body.appendChild(el('p', 'note', 'Stars to spend: ' + P.starsFree(profile) + '. Starting coins and jar size count from your next new game.'));
        P.PERKS.forEach(function (k) {
            var line = el('div', 'perk'), words = el('div', 'words');
            words.appendChild(el('strong', '', k.name + ' ' + P.rank(profile, k.id) + '/' + k.max));
            words.appendChild(el('span', 'note', k.text));
            line.appendChild(words);
            var b = button('+ \u2B50', 'primary', function () {
                if (P.buy(profile, k.id)) { applyPerks(); }
            }, P.starsFree(profile) < 1 || P.rank(profile, k.id) >= k.max);
            b.setAttribute('aria-label', 'Add a star to ' + k.name);
            line.appendChild(b);
            body.appendChild(line);
        });
        if (gameBegun()) { body.appendChild(el('p', 'note', 'Pocket money and Bigger jar stars can be taken back at the start of a new game.')); }
        body.appendChild(button('Take back stars', 'wide', function () {
            P.takeBack(profile, gameBegun());
            applyPerks();
        }));

        body.appendChild(el('h3', '', 'Buddy Book ' + profile.book.length + '/' + E.BUDDIES.length));
        list = el('ul', 'book');
        E.BUDDIES.forEach(function (k) {
            var found = profile.book.indexOf(k.id) >= 0;
            list.appendChild(el('li', 'note', found ? '\uD83E\uDD1D ' + k.name + ': ' + k.text : '??? Put two different helpers side by side'));
        });
        body.appendChild(list);

        body.appendChild(button('New game', 'wide', function () {
            if (askNewGame()) {
                restart();
                showDialog('me', false);
            }
        }));
    }

    function gameBegun() {
        return !(game.phase === 'build' && game.wave === 0 && !game.towers.length);
    }

    function applyPerks() {
        game.mods = P.mods(profile);
        game.mana = Math.min(game.mana, game.manaMax());
        // Before the first round of a fresh game the starting perks can apply at once.
        if (!gameBegun()) {
            checkpoint = E.newRun(game.mods);
            game = new E.Game(checkpoint, game.mods);
        }
        save();
        panelKey = '';
        refresh();
        keepFocus('meBody', fillMe);
    }

    function findPiece(round) {
        var got = S.award(collection, S.theme(prefs.theme).id, round);
        if (!got) { return; }
        news.push(got.piece.icon + ' Found: ' + got.piece.name + ' (' + got.have + ' of ' + got.of + ')');
        got.opened.forEach(function (v) { news.push('New visitors: ' + v.name + '!'); });
    }

    // ---- skins dialog ---------------------------------------------------
    function fillCollection(body) {
        var row;
        body.appendChild(el('h3', '', 'Pieces found'));
        S.themes().forEach(function (th) {
            var have = S.owned(collection, th.id);
            body.appendChild(el('p', 'note', th.name + ': ' + have.length + ' of ' + th.pieces.length));
            row = el('ul', 'pieces');
            th.pieces.forEach(function (piece, i) {
                var got = have.indexOf(i) >= 0;
                var item = el('li', got ? 'got' : '', got ? piece.icon : '?');
                item.setAttribute('aria-label', got ? piece.name : 'Not found yet. Clear round ' + S.PIECE_ROUNDS[i]);
                item.title = item.getAttribute('aria-label');
                row.appendChild(item);
            });
            body.appendChild(row);
        });
        body.appendChild(el('p', 'note', 'Clear rounds ' + S.PIECE_ROUNDS.join(', ') + ' in a theme to find its pieces.'));
    }

    function visitorButton(set, id, name, line, on, locked) {
        var b = skinButton({ name: name, draw: set.basic.draw }, line, on ? 'on' : '', function () {
            prefs.visitors = id;
            applySkins();
        }, locked);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        return b;
    }

    function fillVisitors(body) {
        var row = el('div', 'row wrap'), sets = S.visitorSets();
        var using = sets.filter(function (v) { return v.id === prefs.visitors && S.unlocked(v, collection); })[0];
        body.appendChild(el('h3', '', 'Visitors'));
        row.appendChild(visitorButton(S.theme(prefs.theme).enemies, '', 'Match theme', '', !using, false));
        sets.forEach(function (v) {
            var open = S.unlocked(v, collection);
            var line = open ? '' : S.owned(collection, v.unlock.theme).length + ' of ' + v.unlock.count + ' ' + S.theme(v.unlock.theme).name + ' pieces';
            row.appendChild(visitorButton(v.enemies, v.id, (open ? '' : '\uD83D\uDD12 ') + v.name, line, using === v, !open));
        });
        body.appendChild(row);
    }

    function fillSkins() {
        var body = $('skinsBody'), row;
        body.textContent = '';
        body.appendChild(el('h3', '', 'Theme'));
        row = el('div', 'row wrap');
        S.themes().forEach(function (th) {
            var on = th.id === S.theme(prefs.theme).id;
            var b = button(th.icon + ' ' + th.name, on ? 'on' : '', function () {
                prefs.theme = th.id;
                applySkins();
            });
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            row.appendChild(b);
        });
        body.appendChild(row);

        E.ROLES.forEach(function (role, n) {
            var current = S.resolve(prefs, role, '');
            body.appendChild(el('h3', '', ['Tossing helper', 'Slowing helper', 'All-around helper'][n]));
            row = el('div', 'row wrap');
            S.towerSkinsFor(role).forEach(function (skin) {
                var b = skinButton(skin, '', skin === current ? 'on' : '', function () {
                    prefs.towers[role] = skin.id;
                    applySkins();
                });
                b.setAttribute('aria-pressed', skin === current ? 'true' : 'false');
                row.appendChild(b);
            });
            body.appendChild(row);
        });

        fillVisitors(body);
        fillCollection(body);

        body.appendChild(button('Match the theme again', 'wide', function () {
            prefs.towers = {};
            prefs.visitors = '';
            game.towers.concat(checkpoint.towers).forEach(function (t) { t.skin = ''; });
            applySkins();
        }));
    }

    function applySkins() {
        save();
        panelKey = '';
        refresh();
        keepFocus('skinsBody', fillSkins);
    }

    // Rebuild a dialog and put focus back on the same button.
    function keepFocus(bodyId, fill) {
        var at = Array.prototype.indexOf.call($(bodyId).querySelectorAll('button'), doc.activeElement), list;
        fill();
        list = $(bodyId).querySelectorAll('button');
        if (at < 0 || !list.length) { return; }
        list = list[Math.min(at, list.length - 1)];
        if (list.disabled) { list = $(bodyId.replace('Body', 'Close')); }
        list.focus();
    }

    // Keyboard focus stays inside an open dialog.
    function holdFocus(ev) {
        ['skins', 'me'].forEach(function (id) {
            if (!$(id).hidden && !$(id).contains(ev.target)) { $(id + 'Close').focus(); }
        });
    }

    function showDialog(id, open) {
        $(id).hidden = !open;
        if (open) {
            if (id === 'me') { fillMe(); } else { fillSkins(); }
            $(id + 'Close').focus();
        } else {
            $(id + 'Btn').focus();
        }
    }

    // ---- setup ----------------------------------------------------------
    function makePads() {
        var holder = $('pads');
        E.PADS.forEach(function (pad, i) {
            var b = el('button', 'pad');
            b.type = 'button';
            b.style.left = ((pad[0] + 0.5) / E.COLS * 100) + '%';
            b.style.top = ((pad[1] + 0.5) / E.ROWS * 100) + '%';
            b.addEventListener('click', function () {
                if (!game.over()) { select(i); }
            });
            holder.appendChild(b);
            padButtons.push(b);
        });
    }

    // Largest board that fits the space left between the bars.
    function fit() {
        var wrap = $('boardWrap'), board = $('board'), ratio = Math.min(w.devicePixelRatio || 1, 3);
        var scale = Math.min(wrap.clientWidth / WIDTH, wrap.clientHeight / HEIGHT);
        if (!(scale > 0)) { return; }
        board.style.width = Math.floor(WIDTH * scale) + 'px';
        board.style.height = Math.floor(HEIGHT * scale) + 'px';
        canvas.width = Math.round(WIDTH * scale * ratio);
        canvas.height = Math.round(HEIGHT * scale * ratio);
        ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
    }

    function frame(now) {
        var dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0;
        lastTime = now;
        if (!paused && $('skins').hidden && $('me').hidden) {
            game.step(dt);
            if (fast) { game.step(dt); }
            if (game.phase !== shownPhase) {
                shownPhase = game.phase;
                if (game.phase === 'build' || game.phase === 'won') { cleared(); }
                if (game.over()) { selected = -1; hopping = -1; }
                panelKey = '';
            }
            refresh();
        }
        draw();
        w.requestAnimationFrame(frame);
    }

    function init() {
        canvas = $('canvas');
        ctx = canvas.getContext('2d');
        load();
        game = new E.Game(checkpoint, P.mods(profile));
        shownPhase = game.phase;
        makePads();
        makeAbilities();
        doc.addEventListener('focus', holdFocus, true);
        ['skins', 'me'].forEach(function (id) {
            $(id + 'Btn').addEventListener('click', function () { showDialog(id, true); });
            $(id + 'Close').addEventListener('click', function () { showDialog(id, false); });
        });
        doc.addEventListener('keydown', function (ev) {
            if (ev.keyCode !== 27) { return; }
            ['skins', 'me'].forEach(function (id) {
                if (!$(id).hidden) { showDialog(id, false); }
            });
        });
        doc.addEventListener('visibilitychange', function () {
            if (doc.hidden && game.phase === 'wave') {
                paused = true;
                panelKey = '';
                refresh();
            }
            lastTime = 0;
        });
        w.addEventListener('resize', fit);
        refresh();
        fit();
        w.requestAnimationFrame(frame);
    }

    TD.app = { state: function () { return game; } };
    init();
}(window));
