/**
 * ffa-ui.js - 13 Card free-for-all page logic. Strict ES5. Classic script.
 * Uses FFA (ffa.js), FFAFx (fx.js), FFAFaces (faces.js), CardAnim (shared/card-anim.js), CardAssets (shared/card-assets.js).
 * All text goes in through textContent. Flow: idle -> dealing -> arrange -> reveal -> done.
 */
(function () {
    'use strict';
    var F = window.FFA, A = window.CardAnim, X = window.FFAFx;
    var NS = 'http://www.w3.org/2000/svg';
    var PANEL_MS = 240;                      // matches the CSS slide of the drawer, detail tray and results sheet
    var SUITNAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
    var SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
    var KEYS = F.ROW_NAMES;                  // front, mid, back
    var REVEAL_ORDER = ['back', 'mid', 'front'];
    var ROW_TITLE = { front: 'Front', mid: 'Middle', back: 'Back' };

    function $(id) { return document.getElementById(id); }
    function mk(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) { n.className = cls; }
        if (text !== undefined) { n.textContent = text; }
        return n;
    }
    function clear(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }

    var mem = {};
    var storage = (function () {
        try { var s = window.localStorage; s.getItem('x'); return s; } catch (e) {
            return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
        }
    })();

    var S = F.loadState(storage);
    var R = { resume: null, token: 0, phase: 'idle', players: [], mine: null, sel: null, armed: false, timers: [], detail: null, result: null, deckCards: null };
    var YOU = { id: 'you', name: 'You', human: true, face: { bg: '#bbf7d0', skin: '#f1c27d', hair: '#3b2a1a', style: 'short', glasses: false, hat: 'none', hatColor: '#000000', shirt: '#0ea5e9' } };

    // ---------- helpers ----------
    function save() { F.saveState(storage, S); }
    function wait(ms, fn) {
        var tok = R.token;
        var t = setTimeout(function () { if (tok === R.token) { fn(); } }, A.reduced() ? 0 : ms);
        R.timers.push(t);
    }
    function clearTimers() { for (var i = 0; i < R.timers.length; i++) { clearTimeout(R.timers[i]); } R.timers = []; }
    function banner(t) { var b = $('banner'); if (b.textContent !== t) { b.textContent = t; } }   // only on change, so a status region is not re-announced
    function npcList() { var o = []; for (var i = 0; i < R.players.length; i++) { if (!R.players[i].human) { o.push(R.players[i]); } } return o; }
    function fmtBal(n) { return n < 0 ? 'owes ' + (-n) : String(n); }
    function fmtChg(n) { return n > 0 ? '+' + n : String(n); }

    function roster() {
        var list = [YOU];
        for (var i = 0; i < S.npcs; i++) { list.push(F.NPCS[i]); }
        return list;
    }

    function setChip(p, text, cls) {
        var c = p.human ? $('meChip') : p.el.chip;
        c.textContent = text;
        c.className = 'chip' + (cls ? ' ' + cls : '');
    }
    // value is only passed while a balance is counting up; the saved bankroll is the default
    function setBal(p, value) {
        var v = value === undefined ? S.bank[p.id] : value;
        if (p.human) { $('meBal').textContent = fmtBal(v); $('myBal').textContent = fmtBal(v); setStack($('meStack'), v); setStack($('hdrStack'), v); }
        else { p.el.bal.textContent = fmtBal(v); p.el.bal.className = 'bal' + (v < 0 ? ' owe' : ''); setStack(p.el.stack, v); }
    }
    function countBal(p, from, to) {
        if (from === to || A.reduced() || document.hidden || !window.requestAnimationFrame) { setBal(p, to); return; }
        var tok = R.token, start = null;
        setBal(p, from);
        function step(now) {
            if (tok !== R.token) { return; }
            if (start === null) { start = now; }
            var t = A.reduced() || document.hidden ? 1 : (now - start) / 600;
            setBal(p, X.countValue(from, to, t));
            if (t < 1) { window.requestAnimationFrame(step); }
        }
        window.requestAnimationFrame(step);
    }
    function setChg(p, coins) {
        var n = p.human ? $('meChg') : p.el.chg;
        if (coins === null) { n.textContent = ''; n.className = 'chg'; return; }
        n.textContent = fmtChg(coins);
        n.className = 'chg' + (coins > 0 ? ' pos' : (coins < 0 ? ' neg' : ''));
    }

    // ---------- graphics ----------
    function svgEl(tag, attrs) {
        var n = document.createElementNS(NS, tag);
        for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { n.setAttribute(k, String(attrs[k])); } }
        return n;
    }
    // Five coins are always in the DOM so the stack grows and shrinks without moving anything around it.
    function setStack(box, balance) {
        var i;
        if (!box.firstChild) {
            var svg = svgEl('svg', { viewBox: '0 0 18 20', width: 18, height: 20, 'aria-hidden': 'true' });
            for (i = 0; i < 5; i++) { svg.appendChild(svgEl('ellipse', { 'class': 'cstack-disc', cx: 9, cy: 16.5 - i * 3.2, rx: 7.5, ry: 2.8, fill: '#f59e0b', stroke: '#7c2d12', 'stroke-width': 0.9 })); }
            box.appendChild(svg);
        }
        var discs = box.firstChild.childNodes, level = X.stackLevel(balance);
        for (i = 0; i < discs.length; i++) {
            discs[i].style.opacity = i < level ? '1' : '0';
            discs[i].style.transform = i < level ? 'translate(0px,0px)' : 'translate(0px,-4px)';
        }
    }
    function arrowIcon() {
        var svg = svgEl('svg', { viewBox: '0 0 24 12', width: 24, height: 12, 'aria-hidden': 'true' });
        svg.appendChild(svgEl('path', { d: 'M1 6 H20 M15 1 L21 6 L15 11', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        return svg;
    }
    // Flyers for CardAnim: the wrapper travels, the CSS keyframes inside add the arc and the shadow.
    function flyer(kind, w, h, delay) {
        var wrap = mk('div', 'fly-' + kind + '-wrap');
        wrap.style.opacity = '0';
        wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
        var parts = ['fly-' + kind + '-shadow', kind === 'card' ? 'fly-card-body' : 'fly-coin-disc'];
        for (var i = 0; i < parts.length; i++) { var n = mk('div', parts[i]); n.style.animationDelay = delay + 'ms'; wrap.appendChild(n); }
        return wrap;
    }

    // ---------- sliding panels (drawer, detail tray, results sheet) ----------
    // CSS handles the slide through the .open class. All three overlay the table, so nothing below moves.
    function showPanel(n) {
        clearTimeout(n._hideT);
        if (n.hidden) { n.hidden = false; void n.offsetWidth; }
        n.classList.add('open');
    }
    function hidePanel(n, now) {
        clearTimeout(n._hideT);
        n.classList.remove('open');
        if (now || A.reduced()) { n.hidden = true; return; }
        n._hideT = setTimeout(function () { n.hidden = true; }, PANEL_MS);
    }
    function isOpen(n) { return n.classList.contains('open'); }
    // The calm pref and the Skip toggle must also stop CSS transitions, not only CardAnim.
    function syncCalm() { document.body.classList.toggle('calm', A.reduced()); }

    function openDrawer() {
        var d = $('settingsDrawer');
        d.style.top = Math.max(8, Math.round(document.querySelector('header.top-bar').getBoundingClientRect().bottom) + 4) + 'px';
        showPanel($('drawerBackdrop')); showPanel(d);
        $('btnSettings').setAttribute('aria-expanded', 'true');
        $('btnCloseSettings').focus();
    }
    function closeDrawer() {
        if (!isOpen($('settingsDrawer'))) { return; }
        hidePanel($('drawerBackdrop')); hidePanel($('settingsDrawer'));
        $('btnSettings').setAttribute('aria-expanded', 'false');
        $('btnSettings').focus();
    }
    function setSheet(open) {
        if (open) { showPanel($('settle')); } else { hidePanel($('settle')); }
        $('btnSheetToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
        $('btnSheetToggle').textContent = open ? 'Hide results' : 'Results';
    }
    function dropSheet() {
        hidePanel($('settle'), true); clear($('settle'));
        $('btnSheetToggle').hidden = true;
    }
    function updateStakes() { $('hdrStakes').textContent = 'Ante ' + S.ante + ' \u00b7 ' + S.npcs + (S.npcs === 1 ? ' NPC' : ' NPCs'); }
    // Clear last round's colors from your side of the table (opponent seats are rebuilt).
    function resetMySide() {
        $('meSec').className = 'me';
        for (var k = 0; k < KEYS.length; k++) { $('box-' + KEYS[k]).className = 'row-box'; }
    }
    function showMyCards(show) { for (var k = 0; k < KEYS.length; k++) { $('row-' + KEYS[k]).style.visibility = show ? 'visible' : 'hidden'; } }

    // ---------- tiles ----------
    function fillTile(t, card) {
        clear(t);
        t.className = 'tile up ' + (card.suit === 'H' || card.suit === 'D' ? 'red' : 'blk');
        t.appendChild(mk('span', '', F.rankLabel(card.rank)));
        t.appendChild(mk('span', '', SYM[card.suit]));
    }
    function downTile() { var t = mk('div', 'tile down'); t._card = null; return t; }

    // ---------- seats ----------
    function buildSeats() {
        var opps = $('opps');
        clear(opps);
        opps.className = 'opps n' + S.npcs;
        R.players = roster();
        for (var i = 0; i < R.players.length; i++) {
            var p = R.players[i];
            p.rows = null; p.tiles = null; p.shown = { front: false, mid: false, back: false };
            if (p.human) { resetMySide(); clear($('meAv')); $('meAv').appendChild(window.FFAFaces.make(p.face, 44)); p.el = { av: $('meAv') }; setBal(p); setChg(p, null); setChip(p, 'waiting'); continue; }
            var seat = mk('div', 'seat');
            seat.setAttribute('role', 'button');
            seat.setAttribute('tabindex', '0');
            seat.setAttribute('aria-label', p.name + ', ' + p.personality + '. Tap to see the hand.');
            seat.setAttribute('aria-expanded', 'false');
            var av = mk('div', 'av'); av.appendChild(window.FFAFaces.make(p.face, 44));
            var nm = mk('div', 'nm-line');
            nm.appendChild(mk('span', 'nm', p.name)); nm.appendChild(mk('span', 'pers-tag', p.personality));
            var balWrap = mk('div', 'bal-wrap'), stack = mk('span', 'cstack'), coinLine = mk('span', 'bal');
            stack.setAttribute('aria-hidden', 'true');
            balWrap.appendChild(stack); balWrap.appendChild(coinLine);
            var chg = mk('div', 'chg');
            var chip = mk('div', 'chip', 'waiting');
            var mini = mk('div', 'mini');
            p.el = { seat: seat, av: av, bal: coinLine, stack: stack, chg: chg, chip: chip, mini: mini, rows: {} };
            seat.appendChild(av); seat.appendChild(nm); seat.appendChild(balWrap); seat.appendChild(chg); seat.appendChild(chip); seat.appendChild(mini);
            (function (pp) {
                function toggle() { R.detail = R.detail === pp.id ? null : pp.id; renderDetail(); }
                seat.addEventListener('click', toggle);
                seat.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
            })(p);
            opps.appendChild(seat);
            buildMini(p);
            setBal(p);
        }
        R.detail = null; hidePanel($('detail'), true); renderDetail();
    }

    function buildMini(p) {
        clear(p.el.mini);
        p.tiles = { front: [], mid: [], back: [] };
        var sizes = { front: 3, mid: 5, back: 5 };
        for (var k = 0; k < KEYS.length; k++) {
            var row = mk('div', 'mrow');
            for (var i = 0; i < sizes[KEYS[k]]; i++) { var t = downTile(); p.tiles[KEYS[k]].push(t); row.appendChild(t); }
            p.el.rows[KEYS[k]] = row;
            p.el.mini.appendChild(row);
        }
    }

    function closeDetail(refocus) {
        var p = byId(R.detail);
        R.detail = null; renderDetail();
        if (refocus && p && !p.human) { p.el.seat.focus(); }
    }

    function renderDetail() {
        var d = $('detail'), p = null, i;
        for (i = 0; i < R.players.length; i++) {
            var q = R.players[i];
            if (q.human) { continue; }
            var on = q.id === R.detail;
            if (on) { p = q; }
            if (q.el) { q.el.seat.classList.toggle('active', on); q.el.seat.setAttribute('aria-expanded', on ? 'true' : 'false'); }
        }
        if (!p) { if (!d.hidden) { hidePanel(d); } return; }        // keep the old content while it slides shut
        clear(d);
        var head = mk('div', 'detail-head');
        head.appendChild(mk('div', 'dname', p.name + ' (' + p.personality + ') - ' + p.blurb));
        var x = mk('button', 'btn btn-secondary btn-sm', 'Close');
        x.type = 'button';
        x.addEventListener('click', function () { closeDetail(true); });
        head.appendChild(x);
        d.appendChild(head);
        for (var k = REVEAL_ORDER.length - 1; k >= 0; k--) {
            var key = REVEAL_ORDER[k], row = mk('div', 'mrow');
            var cards = p.rows ? p.rows[key] : null, n = key === 'front' ? 3 : 5;
            for (i = 0; i < n; i++) {
                var t = mk('div', 'tile down');
                if (cards && p.shown[key]) { fillTile(t, cards[i]); }
                row.appendChild(t);
            }
            d.appendChild(row);
        }
        showPanel(d);
    }

    // ---------- human rows ----------
    function makeCanvas(card) {
        var src = window.CardAssets.getAsset(F.rankLabel(card.rank), card.suit);
        var c = document.createElement('canvas');
        c.width = src.width; c.height = src.height;
        c.getContext('2d').drawImage(src, 0, 0);
        return c;
    }

    function sortRows() {
        for (var k = 0; k < KEYS.length; k++) { R.mine[KEYS[k]].sort(function (a, b) { return b.rank - a.rank; }); }
    }

    // Marks the row that is too weak for its place: middle under front, or back under middle.
    function showRowOrder() {
        var bad = { front: false, mid: false, back: false };
        if (R.mine && R.phase !== 'dealing') {
            bad.mid = F.evalRow(R.mine.mid).score < F.evalRow(R.mine.front).score;
            bad.back = F.evalRow(R.mine.back).score < F.evalRow(R.mine.mid).score;
        }
        for (var k = 0; k < KEYS.length; k++) {
            $('foul-' + KEYS[k]).hidden = !bad[KEYS[k]];
            $('box-' + KEYS[k]).classList.toggle('foul-live', bad[KEYS[k]] && R.phase === 'arrange');
        }
        $('banner').classList.toggle('foul-warn', R.phase === 'arrange' && (bad.mid || bad.back));
    }
    function setRank(key, cards) {
        var n = $('ev-' + key), e = cards ? F.evalRow(cards) : null;
        n.textContent = e ? e.name : '-';
        n.className = 'rank-pill' + (e && e.cat >= 3 ? ' strong' : '');
    }

    function renderMine(focusId) {
        if (!R.mine) { for (var z = 0; z < KEYS.length; z++) { clear($('row-' + KEYS[z])); setRank(KEYS[z], null); } showRowOrder(); return; }
        for (var k = 0; k < KEYS.length; k++) {
            var key = KEYS[k], rowEl = $('row-' + key);
            clear(rowEl);
            var cards = R.mine[key];
            for (var i = 0; i < cards.length; i++) {
                var w = mk('div', 'hc');
                var isSel = !!(R.sel && R.sel.key === key && R.sel.pos === i);
                w.setAttribute('role', 'button'); w.setAttribute('tabindex', '0');
                w.setAttribute('aria-pressed', isSel ? 'true' : 'false');
                w.setAttribute('aria-label', F.rankLabel(cards[i].rank) + ' of ' + SUITNAME[cards[i].suit] + ', ' + key + ' row' + (isSel ? ', selected' : ''));
                w.setAttribute('data-row', key); w.setAttribute('data-pos', String(i)); w.setAttribute('data-id', cards[i].id);
                if (isSel) { w.className += ' sel'; }
                w.appendChild(makeCanvas(cards[i]));
                rowEl.appendChild(w);
            }
            setRank(key, R.phase === 'dealing' ? null : cards);
        }
        showRowOrder();
        if (R.phase === 'arrange') {
            if (F.isFoul(R.mine)) { banner('Foul warning: Back must beat Middle, and Middle must beat Front.'); }
            else { banner('Drag or tap two cards to swap them. Then tap Lock.'); }
            $('btnLock').textContent = 'Lock';
        }
        if (focusId) {
            var nodes = $('rows').querySelectorAll('.hc');
            for (var f = 0; f < nodes.length; f++) {
                if (nodes[f].getAttribute('data-id') === focusId) { nodes[f].focus(); break; }
            }
        }
    }

    function slotOf(node) {
        while (node && node !== document.body) {
            if (node.className && typeof node.className === 'string' && /(^| )hc( |$)/.test(node.className)) { return node; }
            node = node.parentNode;
        }
        return null;
    }

    function swapCards(k1, p1, k2, p2) {
        var moved = R.mine[k1][p1].id;   // focus follows the card that was picked up
        var t = R.mine[k1][p1];
        R.mine[k1][p1] = R.mine[k2][p2];
        R.mine[k2][p2] = t;
        var other = R.mine[k1][p1].id;
        sortRows();
        R.sel = null; R.armed = false;
        renderMine(moved);
        pulseCards([moved, other]);
    }

    function pulseCards(ids) {
        var nodes = $('rows').querySelectorAll('.hc');
        for (var i = 0; i < nodes.length; i++) { if (ids.indexOf(nodes[i].getAttribute('data-id')) >= 0) { A.pulse(nodes[i]); } }
    }

    function tap(key, pos) {
        if (R.phase !== 'arrange') { return; }
        var id = R.mine[key][pos].id;
        if (!R.sel) { R.sel = { key: key, pos: pos }; }
        else if (R.sel.key === key && R.sel.pos === pos) { R.sel = null; }
        else { swapCards(R.sel.key, R.sel.pos, key, pos); return; }
        renderMine(id);
    }

    var drag = null;
    var roundNo = 0;
    function onMove(ev) {
        if (!drag || ev.pointerId !== drag.id) { return; }
        var dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
        if (!drag.ghost && Math.abs(dx) + Math.abs(dy) > 8) {
            var g = makeCanvas(R.mine[drag.key][drag.pos]);
            g.style.cssText = 'position:fixed;left:0;top:0;width:52px;height:73px;pointer-events:none;z-index:9999;opacity:0;border-radius:5px;box-shadow:0 6px 14px rgba(0,0,0,0.6)';
            drag.ghost = g;
            drag.w.className += ' drag';
            document.body.appendChild(g);
            g.style.opacity = '0.9';
        }
        if (drag.ghost) { drag.ghost.style.transform = 'translate(' + Math.round(ev.clientX - 26) + 'px,' + Math.round(ev.clientY - 36) + 'px)'; }
    }
    function endDrag(ev, cancelled) {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onCancel);
        var d = drag; drag = null;
        if (!d) { return; }
        if (d.ghost) {
            if (d.ghost.parentNode) { d.ghost.parentNode.removeChild(d.ghost); }
            d.w.className = d.w.className.replace(' drag', '');
            if (cancelled) { return; }
            var slot = slotOf(document.elementFromPoint(ev.clientX, ev.clientY));
            if (slot && slot !== d.w) { swapCards(d.key, d.pos, slot.getAttribute('data-row'), +slot.getAttribute('data-pos')); }
        } else if (!cancelled) { tap(d.key, d.pos); }
    }
    function onUp(ev) { endDrag(ev, false); }
    function onCancel(ev) { endDrag(ev, true); }

    function wireHuman() {
        $('rows').addEventListener('pointerdown', function (ev) {
            if (R.phase !== 'arrange' || drag) { return; }
            var w = slotOf(ev.target);
            if (!w) { return; }
            drag = { w: w, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, ghost: null, key: w.getAttribute('data-row'), pos: +w.getAttribute('data-pos') };
            document.addEventListener('pointermove', onMove);
            document.addEventListener('pointerup', onUp);
            document.addEventListener('pointercancel', onCancel);
        });
        $('rows').addEventListener('keydown', function (ev) {
            var w = slotOf(ev.target);
            if (w && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tap(w.getAttribute('data-row'), +w.getAttribute('data-pos')); }
        });
    }

    // ---------- round flow ----------
    function setControlsLocked(locked) {
        $('selNpc').disabled = locked; $('selAnte').disabled = locked; $('btnReset').disabled = locked;
    }

    function startRound() {
        A.cancelAll();
        R.token++;
        clearTimers();
        syncCalm();
        drag = null;
        R.phase = 'dealing';
        R.result = null; R.sel = null; R.armed = false;
        setControlsLocked(true);
        dropSheet();
        buildSeats();
        var deck = F.shuffle(F.makeDeck());
        var i, p;
        for (i = 0; i < R.players.length; i++) { R.players[i].cards = deck.slice(i * 13, i * 13 + 13); }
        R.mine = F.plainRows(R.players[0].cards);
        // hidden first: containers stay invisible until cards arrive
        var targets = [];
        var rows = $('rows');
        showMyCards(false);              // only the cards hide: the boxes and empty slots stay put
        renderMine();
        var npcs = npcList();
        for (i = 0; i < npcs.length; i++) { npcs[i].el.mini.style.visibility = 'hidden'; setChip(npcs[i], 'dealing'); targets.push(npcs[i].el.mini); }
        setChip(R.players[0], 'dealing');
        targets.push(rows);
        $('btnDeal').hidden = true; $('btnAuto').hidden = true; $('btnLock').hidden = true;
        banner('Dealing...');
        var myRound = ++roundNo;
        function reveal() {
            showMyCards(true);
            for (var n = 0; n < npcs.length; n++) { npcs[n].el.mini.style.visibility = 'visible'; }
        }
        var rounds = 3, step = 70, made = 0;
        R.resume = afterDeal;   // set before the call: with reduced motion done runs synchronously and clears it
        A.deal($('deck'), targets, {
            rounds: rounds, stagger: step, duration: 340, w: 36, h: 50,
            makeFlyer: function (w, h) { return flyer('card', w, h, made++ * step); },      // called in deal order
            onArrive: function (t, idx, r) { if (r !== rounds - 1) { return; } if (t === rows) { showMyCards(true); } else { t.style.visibility = 'visible'; } }
        }, function () { R.resume = null; afterDeal(); });
        function afterDeal() {
            if (R.phase !== 'dealing' || myRound !== roundNo) { return; }
            reveal();
            R.phase = 'arrange';
            setChip(R.players[0], 'arranging', '');
            renderMine();
            $('btnAuto').hidden = false; $('btnLock').hidden = false; $('btnLock').disabled = false;
            startNpcs();
        }
    }

    function npcArrange(p) {
        if (p.rows) { return; }
        var idx = F.arrange(p.cards, p.personality);
        p.rows = F.rowsFromIdx(p.cards, idx);
        for (var k = 0; k < KEYS.length; k++) {
            for (var i = 0; i < p.rows[KEYS[k]].length; i++) { p.tiles[KEYS[k]][i]._card = p.rows[KEYS[k]][i]; }
        }
        setChip(p, 'ready', 'ready');
    }

    function startNpcs() {
        var npcs = npcList();
        for (var i = 0; i < npcs.length; i++) {
            setChip(npcs[i], 'arranging');
            (function (p, n) { wait(500 + n * 450, function () { npcArrange(p); }); })(npcs[i], i);
        }
    }

    function lock() {
        if (R.phase !== 'arrange') { return; }
        if (F.isFoul(R.mine) && !R.armed) {
            R.armed = true;
            $('btnLock').textContent = 'Lock anyway';
            banner('FOUL: this costs 6 points to each opponent. Tap Lock anyway, or fix the rows.');
            return;
        }
        R.phase = 'reveal';
        R.sel = null; renderMine();
        $('btnAuto').hidden = true; $('btnLock').hidden = true;
        setChip(R.players[0], 'ready', 'ready');
        var npcs = npcList(), i;
        for (i = 0; i < npcs.length; i++) { npcArrange(npcs[i]); }
        var plist = [];
        for (i = 0; i < R.players.length; i++) { plist.push({ id: R.players[i].id, rows: R.players[i].human ? R.mine : R.players[i].rows }); }
        R.result = F.scoreRound(plist, S.ante);
        banner('Revealing hands...');
        R.resume = function () {
            for (var q = 0; q < npcs.length; q++) {
                for (var k = 0; k < KEYS.length; k++) { for (var j = 0; j < npcs[q].tiles[KEYS[k]].length; j++) { fillTile(npcs[q].tiles[KEYS[k]][j], npcs[q].tiles[KEYS[k]][j]._card); } }
            }
            finishRound();
        };
        wait(250, function () { revealRow(0); });
    }

    function parallel(n, start, done) {
        if (!n) { done(); return; }
        var left = n;
        function fin() { left--; if (left === 0) { done(); } }
        for (var i = 0; i < n; i++) { start(i, fin); }
    }

    function byId(id) { for (var i = 0; i < R.players.length; i++) { if (R.players[i].id === id) { return R.players[i]; } } return null; }

    function rowEl(p, key) { return p.human ? $('box-' + key) : p.el.rows[key]; }

    function revealRow(step) {
        if (step >= REVEAL_ORDER.length) { R.resume = null; finishRound(); return; }
        var key = REVEAL_ORDER[step], tok = R.token;
        var npcs = npcList(), tiles = [], i, j;
        for (i = 0; i < npcs.length; i++) { for (j = 0; j < npcs[i].tiles[key].length; j++) { tiles.push(npcs[i].tiles[key][j]); } }
        banner(ROW_TITLE[key] + ' row...');
        parallel(tiles.length, function (n, fin) {
            var t = tiles[n];
            if (!A.reduced()) { t.classList.add('flipping'); }
            A.flip(t, function () { t.classList.remove('flipping'); fin(); }, { delay: n * 45, swap: function () { fillTile(t, t._card); } });
        }, function () {
            if (tok !== R.token) { return; }
            for (var q = 0; q < npcs.length; q++) { npcs[q].shown[key] = true; }
            renderDetail();
            flashRow(key);
            var k = KEYS.indexOf(key);
            // winner of this row: highest row total among clean players, must be unique and positive
            var best = null, bestV = 0, tie = false, id;
            for (id in R.result.rowTotals) {
                if (!Object.prototype.hasOwnProperty.call(R.result.rowTotals, id) || R.result.fouls[id]) { continue; }
                var v = R.result.rowTotals[id][k];
                if (v > bestV) { best = id; bestV = v; tie = false; } else if (v === bestV && v > 0) { tie = true; }
            }
            var els = [];
            if (best && !tie) {
                var w = byId(best);
                banner(ROW_TITLE[key] + ' row goes to ' + w.name + '.');
                for (q = 0; q < R.players.length; q++) {
                    var pl = R.players[q];
                    if (pl.id === best || R.result.fouls[pl.id]) { continue; }
                    if (pl.human) { var hs = $('row-' + key).childNodes; for (j = 0; j < hs.length; j++) { els.push(hs[j]); } }
                    else { for (j = 0; j < pl.tiles[key].length; j++) { els.push(pl.tiles[key][j]); } }
                }
                A.sweep(els, w.el.av, function () { if (tok === R.token) { wait(150, function () { revealRow(step + 1); }); } });
            } else {
                banner(ROW_TITLE[key] + ' row: no single winner.');
                wait(450, function () { revealRow(step + 1); });
            }
        });
    }

    function flashRow(key) {
        var k = KEYS.indexOf(key);
        for (var i = 0; i < R.players.length; i++) {
            var p = R.players[i], el = rowEl(p, key), base = p.human ? 'row-box' : 'mrow';
            var cls = '';
            if (R.result.fouls[p.id]) { cls = 'foul'; }
            else { var v = R.result.rowTotals[p.id][k]; cls = v > 0 ? 'win' : (v < 0 ? 'lose' : 'tie'); }
            el.className = base + ' ' + cls;
            A.pulse(p.human ? $('ev-' + key) : el);       // your row box is too wide to scale
        }
    }

    function finishRound() {
        var res = R.result, tok = R.token, i, p, ids = [];
        for (i = 0; i < R.players.length; i++) {
            p = R.players[i]; ids.push(p.id);
            var c = res.coins[p.id];
            S.bank[p.id] += c;
            if (S.bank[p.id] > 1000000000) { S.bank[p.id] = 1000000000; }
            if (S.bank[p.id] < -1000000000) { S.bank[p.id] = -1000000000; }
            setChg(p, c);
            if (res.fouls[p.id]) { setChip(p, 'FOUL', 'foul'); }
            else if (c > 0) { setChip(p, 'won', 'won'); }
            else if (c < 0) { setChip(p, 'lost', 'lost'); }
            else { setChip(p, 'even', 'even'); }
            var side = res.fouls[p.id] ? 'foul' : (c > 0 ? 'won' : (c < 0 ? 'lost' : ''));
            if (side) { (p.human ? $('meSec') : p.el.seat).classList.add(side); }
        }
        S.rounds++;
        save();
        var pay = F.settle(res.coins, ids);
        banner('Coins on the move...');
        R.resume = function () { roundOver(pay); };
        var shown = pay.length > 8 ? 8 : pay.length;        // setBal waits until the coins land
        parallel(shown, function (n, fin) {
            A.fly(A.reduced() ? null : flyer('coin', 22, 22, n * 140), byId(pay[n].from).el.av, byId(pay[n].to).el.av, fin, { delay: n * 140, duration: 520 });
        }, function () {
            if (tok !== R.token) { return; }
            R.resume = null;
            roundOver(pay);
        });
        // safety: if animations are cancelled the round must still end
    }

    function roundOver(pay) {
        R.phase = 'done';
        for (var i = 0; i < R.players.length; i++) {
            var p = R.players[i];
            countBal(p, S.bank[p.id] - R.result.coins[p.id], S.bank[p.id]);
            p.shown = { front: true, mid: true, back: true };
        }
        renderDetail();
        setControlsLocked(false);
        buildSettlement(pay);
        var mine = R.result.coins.you;
        var am = mine < 0 ? -mine : mine;
        banner(mine > 0 ? 'You won ' + am + (am === 1 ? ' coin' : ' coins') + ' this round.' : (mine < 0 ? 'You lost ' + am + (am === 1 ? ' coin' : ' coins') + ' this round.' : 'Even round.'));
        $('btnDeal').textContent = 'Next round'; $('btnDeal').hidden = false;
        $('btnSheetToggle').hidden = false;
        setSheet(true);
    }

    function nameOf(id) { var p = byId(id); return p ? p.name : id; }

    function face(p, size) { return window.FFAFaces.make(p.face, size); }
    function plural(n, word) { return n + ' ' + word + (Math.abs(n) === 1 ? '' : 's'); }
    function list(parent, title, lines, empty) {
        parent.appendChild(mk('h4', '', title));
        var ul = mk('ul');
        if (!lines.length) { ul.appendChild(mk('li', '', empty)); }
        for (var i = 0; i < lines.length; i++) { ul.appendChild(mk('li', '', lines[i])); }
        parent.appendChild(ul);
    }

    function payWho(p) {
        var n = mk('span', 'pay-who');
        n.appendChild(face(p, 20)); n.appendChild(mk('span', '', p.name));
        return n;
    }

    // Results sheet: pictures for the eye, the same facts as plain lists for screen readers.
    function buildSettlement(pay) {
        var res = R.result, s = $('settle'), i;
        clear(s);
        var bar = mk('div', 'settle-bar');
        bar.appendChild(mk('h3', 'settle-title', 'Round ' + S.rounds + ' results (1 point = ' + plural(res.ante, 'coin') + ')'));
        var x = mk('button', 'btn btn-secondary btn-sm', 'Close');
        x.type = 'button';
        x.addEventListener('click', function () { setSheet(false); $('btnSheetToggle').focus(); });
        bar.appendChild(x);
        s.appendChild(bar);

        var strip = mk('div', 'settle-strip'), nets = [];
        strip.setAttribute('aria-hidden', 'true');
        for (i = 0; i < R.players.length; i++) {
            var p = R.players[i], c = res.coins[p.id], tone = c > 0 ? ' pos' : (c < 0 ? ' neg' : '');
            var card = mk('div', 'res-card' + tone), av = mk('div', 'res-av'), info = mk('div', 'res-info');
            av.appendChild(face(p, 34));
            info.appendChild(mk('span', 'res-nm', p.name + (res.fouls[p.id] ? ' (FOUL)' : '')));
            info.appendChild(mk('span', 'res-delta' + tone, fmtChg(c) + (Math.abs(c) === 1 ? ' coin' : ' coins')));
            info.appendChild(mk('span', 'res-newbal', fmtChg(res.points[p.id]) + ' pts, balance ' + fmtBal(S.bank[p.id])));
            card.appendChild(av); card.appendChild(info);
            strip.appendChild(card);
            nets.push(p.name + ' ' + fmtChg(c) + (Math.abs(c) === 1 ? ' coin (' : ' coins (') + fmtChg(res.points[p.id]) + ' points)' + (res.fouls[p.id] ? ' FOUL' : '') + ', balance ' + fmtBal(S.bank[p.id]));
        }
        s.appendChild(strip);

        var arrows = mk('div', 'settle-arrows'), pays = [];
        arrows.setAttribute('aria-hidden', 'true');
        if (!pay.length) { arrows.appendChild(mk('span', 'pay-pill', 'No payments needed.')); }
        for (i = 0; i < pay.length; i++) {
            var pill = mk('span', 'pay-pill'), mid = mk('span', 'pay-arrow');
            mid.appendChild(mk('span', 'coin')); mid.appendChild(mk('span', '', String(pay[i].coins))); mid.appendChild(arrowIcon());
            pill.appendChild(payWho(byId(pay[i].from))); pill.appendChild(mid); pill.appendChild(payWho(byId(pay[i].to)));
            arrows.appendChild(pill);
            pays.push(nameOf(pay[i].from) + ' pays ' + nameOf(pay[i].to) + ' ' + plural(pay[i].coins, 'coin'));
        }
        s.appendChild(arrows);

        var text = mk('div', 'sr-only');
        list(text, 'Net result', nets, '');
        list(text, 'Settle up', pays, 'No payments needed.');
        s.appendChild(text);

        var owes = [];
        for (i = 0; i < res.owes.length; i++) { owes.push(nameOf(res.owes[i].from) + ' to ' + nameOf(res.owes[i].to) + ' ' + res.owes[i].points); }
        var more = mk('details', 'settle-points');
        more.appendChild(mk('summary', '', 'Points by pair'));
        list(more, 'Who won points from whom (loser to winner)', owes, 'Everyone tied. No points moved.');
        s.appendChild(more);
        s.appendChild(mk('div', 'note', 'Balances carry over and can go below zero. Close this to see the table, then tap an opponent to see their hand.'));
    }

    // Back to the table-is-empty state: no old rows, results or settlement panel.
    function toIdle() {
        A.cancelAll(); R.token++; clearTimers();
        R.phase = 'idle'; R.mine = null; R.sel = null; R.armed = false; R.result = null; R.resume = null;
        dropSheet();
        showMyCards(true);
        $('btnDeal').textContent = 'Deal'; $('btnDeal').hidden = false; $('btnAuto').hidden = true; $('btnLock').hidden = true;
        setControlsLocked(false);
        buildSeats();
        renderMine();
        banner('Pick your options, then tap Deal.');
    }

    // ---------- controls ----------
    function init() {
        $('selNpc').value = String(S.npcs);
        $('selAnte').value = String(S.ante);
        $('chkSkip').checked = S.skip;
        A.skip = S.skip;
        syncCalm();
        updateStakes();
        window.CardAssets.init();
        wireHuman();
        buildSeats();
        R.mine = null; renderMine();
        $('selNpc').addEventListener('change', function () { S.npcs = +$('selNpc').value; save(); updateStakes(); toIdle(); });
        $('selAnte').addEventListener('change', function () { S.ante = +$('selAnte').value; save(); updateStakes(); });
        $('chkSkip').addEventListener('change', function () { S.skip = $('chkSkip').checked; A.skip = S.skip; save(); syncCalm(); });
        $('btnSettings').addEventListener('click', function () { if (isOpen($('settingsDrawer'))) { closeDrawer(); } else { openDrawer(); } });
        $('btnCloseSettings').addEventListener('click', closeDrawer);
        $('drawerBackdrop').addEventListener('click', closeDrawer);
        $('btnSheetToggle').addEventListener('click', function () { setSheet(!isOpen($('settle'))); });
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape' && e.key !== 'Esc') { return; }
            if (isOpen($('settingsDrawer'))) { closeDrawer(); }
            else if (isOpen($('detail'))) { closeDetail(true); }
            else if (isOpen($('settle'))) { setSheet(false); $('btnSheetToggle').focus(); }
        });
        $('btnReset').addEventListener('click', function () {
            if (window.confirm('Reset every bankroll back to 100 coins?')) {
                F.resetBanks(S); save(); closeDrawer(); toIdle(); banner('Bankrolls reset to 100 coins.');
            }
        });
        $('btnDeal').addEventListener('click', startRound);
        $('btnLock').addEventListener('click', lock);
        $('btnAuto').addEventListener('click', function () {
            if (R.phase !== 'arrange') { return; }
            R.mine = F.rowsFromIdx(R.players[0].cards, F.arrange(R.players[0].cards, 'balanced'));
            R.sel = null; R.armed = false; renderMine();
        });
        window.addEventListener('pagehide', function () { A.cancelAll(); });
        // Page hidden mid-animation: cancelAll never calls done, so jump to the next stage with final states.
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) { syncCalm(); return; }
            A.cancelAll();
            if (R.phase === 'done') { for (var b = 0; b < R.players.length; b++) { setBal(R.players[b]); } }
            if (R.phase === 'arrange') { var np = npcList(); for (var q = 0; q < np.length; q++) { npcArrange(np[q]); } }   // chips end in 'ready', not 'arranging'
            var f = R.resume;
            if (f) { R.resume = null; R.token++; clearTimers(); f(); }
        });
    }

    init();
})();
