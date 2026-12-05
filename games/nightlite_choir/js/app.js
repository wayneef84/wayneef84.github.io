/**
 * Nightlite Choir+ - app logic (strict ES5, no libraries, works from file://).
 * Engine forked from the S4K Mixer v2 app (tray, drag, undo, save, volume, audio context), adapted here.
 * Two screens: the door screen (world select) and a world (Night Garden, Toy Attic or Star Observatory).
 * Worlds register themselves in window.NightliteWorlds (see js/worlds/*.js).
 * One stage per world (Garden 8, Attic 9, Observatory 10, see js/layout.js): creatures from any world can stand on it. Tempo comes from the first creature placed.
 * Milestone 3: free sparks, eggs in a nest, a Mixing pot, a Discovery book and 6 blend creatures (js/worlds/blends.js).
 * v0.6.0: cheaper eggs (3 sparks), faster sparks, hatch animation, repeats refund, Collection preview, pot empties after a mix.
 * v0.5.0: recipes of 2 to 5 friends (blends can be ingredients), pot suggestions, extra blend sets (js/worlds/blends_*.js), rare friends.
 * Recipe rules live in js/recipes.js (no DOM, tested by tests/nightlite.test.js).
 */
(function (w) {
    var d = document;
    var L = w.NightliteLayout;     // js/layout.js: per-world stage capacity and scene spots (garden 8, attic 9, observatory 10)
    var MASTER_CAP = 0.6;          // slider 100% = this gain at most: nothing sudden or loud
    var FADE_IN = 0.35;            // seconds. Creatures fade in softly on the next bar line.

    var DOORS = [
        { id: 'garden', name: 'The Night Garden', where: 'the window', c1: '#1d4a62', c2: '#14305a', acc: '#9bd27a', art: 'window' },
        { id: 'attic', name: 'The Toy Attic', where: 'the hatch', c1: '#6a4a3a', c2: '#3e2f4a', acc: '#e0b27a', art: 'hatch' },
        { id: 'observatory', name: 'The Star Observatory', where: 'the skylight', c1: '#3a3070', c2: '#1a1a48', acc: '#b9a8ff', art: 'skylight' }
    ];

    // Sparks: a free in-game number. Nothing is bought, nothing can be missed or lost.
    var SPARK_CAP = 99;            // the jar holds at most 99
    var SPARK_EVERY = 8;           // +1 spark per 8 seconds of real play (2+ friends on the stage, page visible)
    var WISH_GIVES = 6;            // "Wish on a star": free at any time, no timer
    var EGG_COST = 3;              // an egg costs 3 sparks
    var HATCH_SECS = 12;           // an egg hatches in about 12 seconds of looking at the game
    // Each tap on the egg rolls a grade (Perfect, Great, Good, Nice) in js/eggs.js (TAP_GRADES). Every grade takes time off, none adds any.
    var OWNED_PER = 12;            // My blends: cards shown per page (v0.9.0)
    var BOOK_PER = 5;              // Discovery book: recipes shown per page (v0.9.0, keeps the Collection short)
    var HATCH_ANIM_MS = 1500;      // crack and pop before the reveal
    var GAME_VERSION = 'v0.10.0';   // the game version, written into every save as "app" (keep in step with js/catalog.js and INFO.md)
    var WHATS_NEW = [
        { v: 'v0.6.0', date: '2026-11-02', items: ['Each world has its own bigger stage with friends arranged on a scene.', 'Sparks come faster and Wish on a star gives 6.', 'Eggs cost 3 sparks and hatch in about 12 seconds. Tap to warm them: sparkles and a rising note. Hatching is animated.',
            'Every friend now has a color tier: grey, green, blue, purple, gold and red. Eggs roll a tier first, so gold and red are special.',
            'Selling a repeat gives your sparks back and banks luck for the next egg, more for a rarer friend. The bonus shows under the friend.',
            'Eggs come in random colors. Pattern, sparkle, rainbow and golden eggs carry a luck bonus. Find them all in Eggs found.',
            'Lots of new friends to find in the Mixing pot and eggs.',
            'Collection: blends and shimmering friends are on top, tap one to hear it. The Discovery book moved to the bottom.', 'The Mixing pot empties after a good mix.',
            'Share a stage with a link. Friends you have not found show as outlines.', 'Saves now carry the game version, and this history lives in Settings.'] },
        { v: 'v0.5.0', date: '2026-11-01', items: ['Mixing pot takes 2 to 5 friends, with Match my stage and What can I make?', '21 blends and shimmering rare friends.'] }
    ];
    if (w.NightliteChangelog) WHATS_NEW = w.NightliteChangelog.whatsNew();   // js/changelog.js is the full history (newest first); the list above is the fallback
    var SAVE_VERSION = 8;           // 8 adds pals: [ids] of shy friends who joined. 7 adds rar: per-creature rarity levels and ticket bag. 6 adds luck, eggs found and the egg look in the nest (older saves load with none)          // 5 adds rares: [ids]. Older saves load as they are (rares start empty), see loadProgress
    var DATA_KEY = 'nightlite.save';
    var DATA_FIELDS = ['v', 'app', 'sparks', 'blends', 'found', 'rares', 'luck', 'eggs', 'rar', 'nest', 'pals'];   // top-level fields this version writes
    var SEEN_KEY = 'nightlite.seen';   // the game version whose What is new the child or parent has opened
    var RARE_KEY = 'nightlite.rare';   // '1' or '0': the Rare friends toggle (default on)
    var POT_SLOTS = 5;
    var SAVE_LIST_CAP = 200;           // most entries read from each saved list (blends, found, rares)
    var R = w.NightliteRecipes;
    var E = w.NightliteEggs;
    var DR = w.NightliteDrops;       // js/drops.js: pickTier('bag', ...), one ticket bag per creature
    var RAR_STRATEGY = 'bag';
    var F = w.NightliteFriends;      // js/friends.js: neighbor hellos and the shy friend

    var S = { world: null, slots: [], vol: 0.7, muted: false, screen: 'doors', bpm: 90,
              sparks: 0, sparkHold: 0, luck: 0, eggsSeen: {}, owned: {}, rar: {}, keepRar: {}, found: {}, rares: {}, rareOn: true, nest: null, playSecs: 0, hatching: false, saveApp: null, saveNewer: false, saveV: SAVE_VERSION, keep: { blends: [], found: [], rares: [], eggs: [], pals: [] }, keepTop: {},
              pals: {}, palWait: 0, helloWait: 0, helloLast: -1, helloWant: -1,
              view: 'garden', checkOpen: {}, back: [], pot: [null, null, null, null, null], reveal: null, suggest: [], showSuggest: false, bookPage: 1, bookAt: 0, ownedAt: 0 };
    S.stages = { garden: [], attic: [], observatory: [] };     // one stage per world, kept while the page is open
    S.slots = S.stages.garden;                                 // alias of the active world's stage array (set in enterWorld)
    S.tempos = {};                                             // world id -> tempo of that stage (S.bpm is the active one)
    var history = [];
    var ctx = null, mix = null, master = null;
    var voices = {};            // slot index -> { src, gain }
    var buffers = {};           // creature id -> AudioBuffer
    var t0 = null;              // transport start time
    var toastTimer = null, drag = null, suppressClick = false, memMix = null;
    var charById = {};
    // ids from links, saves and snapshots are untrusted: 'constructor' or '__proto__' must never find a friend
    function chOf(id) { return (typeof id === 'string' && Object.prototype.hasOwnProperty.call(charById, id)) ? charById[id] : null; }
    // Seasons: every creature has a whole number `season` (all current friends are Season 1). A small plain badge "S1" shows it,
    // with the accessible name "Season 1". `parts` is reserved for a later stage-animation phase (per-character sprite parts).
    function seasonOf(ch) { var n = ch && ch.season; return (typeof n === 'number' && n >= 1 && n === Math.floor(n)) ? n : 1; }
    function seasonText(ch) { return 'Season ' + seasonOf(ch); }
    function seasonBadge(ch) {
        var s = el('span', 'sbadge', 'S' + seasonOf(ch));
        s.setAttribute('role', 'img'); s.setAttribute('aria-label', seasonText(ch));
        return s;
    }
    var blendById = {};         // blend id -> creature
    var recipeByKey = {};       // sorted ids joined with '+' -> blend id (2 to 5 ingredients)
    var model = null;           // recipe tables and rules (js/recipes.js)
    var WORLD_ORDER = ['garden', 'attic', 'observatory'];

    function $(id) { return d.getElementById(id); }
    function el(tag, cls, text) {
        var e = d.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function store(key, val) {
        try {
            if (val === undefined) return w.localStorage.getItem(key);
            w.localStorage.setItem(key, val);
        } catch (e) { return null; }
        return null;
    }

    // ---------------------------------------------------------------- progress save (sparks, blends, recipes, nest)
    // One JSON under nightlite.save: { v, sparks, blends: [ids], found: ['a+b', ...], rares: ['id_rare', ...], nest: { left } | null }.
    // v5 added rares. A v1 to v4 save has none and loads unchanged (nothing is dropped). found keys are sorted ids, so old 'a+b' keys still match.
    // Older v0.1.0 to v0.3.0 saves have no such key and simply start with zero sparks. Storage blocked: everything stays in memory.
    function raresList() {
        var out = [], k;
        for (k in S.rares) if (S.rares.hasOwnProperty(k) && S.rares[k]) out.push(k);
        return out;
    }
    function ownedList() {
        var out = [], k;
        for (k in S.owned) if (S.owned.hasOwnProperty(k) && S.owned[k]) out.push(k);
        return out;
    }
    function foundList() {
        var out = [], k;
        for (k in S.found) if (S.found.hasOwnProperty(k) && S.found[k]) out.push(k);
        return out;
    }
    function eggsSeenList() {
        var out = [], k;
        for (k in S.eggsSeen) if (S.eggsSeen.hasOwnProperty(k) && S.eggsSeen[k]) out.push(k);
        return out;
    }
    // ---- rarity levels (v0.8.0). Each owned blend has levels 1 to 6 it has unlocked and ONE ticket bag (js/drops.js 'bag').
    // S.rar[id] = drops state { have: [0|1 x6], miss, bag: [x6] }. Saved as rar: { id: { l: [levels], b: [6 counts], m: miss } }.
    // An owned blend always has at least level 1 after a load or a pot mix (v0.7.0 saves had no levels, so they get level 1).
    function rarOf(id) { return Object.prototype.hasOwnProperty.call(S.rar, id) ? S.rar[id] : null; }
    function grantLevel1(id) { if (!rarOf(id)) S.rar[id] = DR.stateWith([1]); }
    function haveLevel(id, lv) { var r = rarOf(id); return !!(r && r.have[lv - 1]); }
    function topLevel(id) { var r = rarOf(id), i; if (r) for (i = 5; i >= 0; i--) if (r.have[i]) return i + 1; return 1; }
    function rarData() {
        var out = {}, k, r;
        for (k in S.rar) if (S.rar.hasOwnProperty(k)) { r = S.rar[k]; out[k] = { l: DR.owned(r), b: r.bag.slice(), m: r.miss }; }
        for (k in S.keepRar) if (S.keepRar.hasOwnProperty(k) && !out.hasOwnProperty(k)) out[k] = S.keepRar[k];
        return out;
    }
    function loadRar(map) {
        var k, v, st, i, n = 0, bag, ok;
        if (!map || typeof map !== 'object' || Array.isArray(map)) return;
        for (k in map) {
            if (!Object.prototype.hasOwnProperty.call(map, k) || ++n > SAVE_LIST_CAP) continue;
            v = map[k];
            if (!/^[a-z0-9_]{1,40}$/.test(k) || !v || typeof v !== 'object') continue;
            if (!blendById.hasOwnProperty(k)) {                                    // a blend this game does not know: keep it as text (newer saves only)
                if (S.saveNewer && JSON.stringify(v).length < 200) S.keepRar[k] = v;
                continue;
            }
            st = DR.newState(RAR_STRATEGY);
            if (Array.isArray(v.l)) for (i = 0; i < v.l.length && i < 12; i++) if (v.l[i] >= 1 && v.l[i] <= 6 && v.l[i] === Math.floor(v.l[i])) st.have[v.l[i] - 1] = 1;
            if (Array.isArray(v.b) && v.b.length === 6) {
                bag = []; ok = true;
                for (i = 0; i < 6; i++) { if (!(v.b[i] >= 0 && v.b[i] <= 5000)) ok = false; bag.push(Math.floor(v.b[i])); }
                if (ok) st.bag = bag;                                              // a bad bag is replaced by a fresh one, levels are kept
            }
            st.miss = (v.m >= 0 && v.m < 1e6) ? Math.floor(v.m) : 0;
            S.rar[k] = st;
        }
    }
    var loadingSave = false;      // true while a save import is reloading the page, so old memory never overwrites it
    function saveProgress() {
        if (loadingSave) return;
        // Entries and top-level fields this version does not know (from a newer game) are kept and written back, and the newer
        // "app" and "v" stamps stay, so the next load still knows the save is newer. Loading and playing here erases nothing.
        var data = {}, k;
        for (k in S.keepTop) if (Object.prototype.hasOwnProperty.call(S.keepTop, k)) data[k] = S.keepTop[k];
        data.v = S.saveV;
        data.app = (S.saveNewer && S.saveApp) ? S.saveApp : GAME_VERSION;
        data.sparks = S.sparks;
        data.blends = ownedList().concat(S.keep.blends);
        data.found = foundList().concat(S.keep.found);
        data.rares = raresList().concat(S.keep.rares);
        data.luck = Math.round(S.luck * 10) / 10;
        data.eggs = eggsSeenList().concat(S.keep.eggs);
        data.rar = rarData();
        data.pals = Object.keys(S.pals).concat(S.keep.pals);
        data.nest = S.nest ? { left: Math.round(S.nest.left * 10) / 10, kind: S.nest.kind || 'plain', color: S.nest.color || 0, pattern: S.nest.pattern || 0 } : null;
        store(DATA_KEY, JSON.stringify(data));
    }
    // Only for a save from a NEWER game version: ids and keys this game has no blend for are kept as plain text (safe characters only).
    function keepUnknown(list, v) {
        if (!S.saveNewer || typeof v !== 'string' || !/^[a-z0-9_+]{1,200}$/.test(v)) return;
        if (list === 'rares' && blendById.hasOwnProperty(R.baseId(v))) return;        // a rare of a blend this game knows but you do not own: not kept
        if (S.keep[list].length < SAVE_LIST_CAP && S.keep[list].indexOf(v) < 0) S.keep[list].push(v);
    }
    function loadProgress() {
        var raw = store(DATA_KEY), data = null, i, id, key, n;
        if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
        if (!data || typeof data !== 'object') return;
        n = parseInt(data.sparks, 10);
        S.sparks = (n >= 0) ? Math.min(SPARK_CAP, n) : 0;
        S.saveApp = (typeof data.app === 'string' && R.parseVersion(data.app)) ? data.app : null;
        S.saveV = (typeof data.v === 'number' && data.v > SAVE_VERSION && data.v < 1e6) ? data.v : SAVE_VERSION;
        S.saveNewer = S.saveV > SAVE_VERSION || (!!S.saveApp && R.compareVersions(S.saveApp, GAME_VERSION) > 0);
        S.keep = { blends: [], found: [], rares: [], eggs: [], pals: [] };
        S.keepTop = {};
        if (S.saveNewer) for (key in data) if (Object.prototype.hasOwnProperty.call(data, key) && key !== '__proto__' && DATA_FIELDS.indexOf(key) < 0) S.keepTop[key] = data[key];
        // A save file can be edited by hand: ids are looked up with hasOwnProperty (so "constructor" means nothing),
        // each list is capped, and a rare only counts when its blend is already owned.
        if (Array.isArray(data.blends)) {
            for (i = 0; i < data.blends.length && i < SAVE_LIST_CAP; i++) {
                id = data.blends[i];
                if (typeof id === 'string' && blendById.hasOwnProperty(id)) S.owned[id] = true;
                else keepUnknown('blends', id);
            }
        }
        if (Array.isArray(data.found)) {
            for (i = 0; i < data.found.length && i < SAVE_LIST_CAP; i++) {
                key = data.found[i];
                if (typeof key === 'string' && !recipeByKey.hasOwnProperty(key)) keepUnknown('found', key);
                if (typeof key !== 'string' || !recipeByKey.hasOwnProperty(key)) continue;
                S.found[key] = true; S.owned[recipeByKey[key]] = true;     // a found recipe always means the blend is owned
            }
        }
        if (Array.isArray(data.rares)) {
            for (i = 0; i < data.rares.length && i < SAVE_LIST_CAP; i++) {
                id = data.rares[i];
                if (typeof id === 'string' && R.isRareId(id) && blendById.hasOwnProperty(R.baseId(id)) && S.owned[R.baseId(id)]) S.rares[id] = true;
                else keepUnknown('rares', id);
            }
        }
        if (Array.isArray(data.pals)) {
            for (i = 0; i < data.pals.length && i < SAVE_LIST_CAP; i++) {
                id = data.pals[i];
                if (chOf(id) && chOf(id).isPal) S.pals[id] = true;
                else keepUnknown('pals', id);
            }
        }
        if (data.nest && typeof data.nest === 'object') {
            n = parseFloat(data.nest.left);
            S.nest = { left: (n >= 0 && n <= HATCH_SECS) ? n : HATCH_SECS,
                       kind: (typeof data.nest.kind === 'string' && E.isKind(data.nest.kind)) ? data.nest.kind : 'plain',
                       color: (data.nest.color >= 0 && data.nest.color < E.EGG_COLORS.length) ? Math.floor(data.nest.color) : 0,
                       pattern: (data.nest.pattern >= 0 && data.nest.pattern < E.EGG_PATTERNS) ? Math.floor(data.nest.pattern) : 0 };
            S.eggsSeen[S.nest.kind] = true;
        }
        S.rar = {}; S.keepRar = {};
        loadRar(data.rar);
        for (id in S.owned) if (S.owned.hasOwnProperty(id) && S.owned[id]) {      // migration: every owned blend keeps at least one look (v0.7.0 saves get the plain one)
            grantLevel1(id);
            if (!DR.owned(S.rar[id]).length) S.rar[id].have[0] = 1;
        }
        n = parseFloat(data.luck);
        S.luck = (n >= 0) ? Math.min(E.LUCK_CAP, n) : 0;
        if (Array.isArray(data.eggs)) {
            for (i = 0; i < data.eggs.length && i < SAVE_LIST_CAP; i++) {
                if (typeof data.eggs[i] === 'string' && E.isKind(data.eggs[i])) S.eggsSeen[data.eggs[i]] = true;
                else keepUnknown('eggs', data.eggs[i]);
            }
        }
    }

    // ---------------------------------------------------------------- sparks
    function updateSparkUI() {
        var nodes = d.querySelectorAll('[data-spark]'), i;
        for (i = 0; i < nodes.length; i++) nodes[i].textContent = String(Math.max(0, S.sparks - S.sparkHold));
        var pills = d.querySelectorAll('.sparkpill');
        for (i = 0; i < pills.length; i++) pills[i].setAttribute('aria-label', Math.max(0, S.sparks - S.sparkHold) + ' sparks');
    }
    function addSparks(n) {
        var before = S.sparks;
        S.sparks = Math.max(0, Math.min(SPARK_CAP, S.sparks + n));
        if (S.sparks !== before) { updateSparkUI(); saveProgress(); }
        return S.sparks - before;
    }
    function pulseSparks() {
        var pills = d.querySelectorAll('.sparkpill'), i;
        for (i = 0; i < pills.length; i++) {
            (function (p) { p.classList.remove('pulse'); void p.offsetWidth; p.classList.add('pulse'); })(pills[i]);
        }
    }
    // Wish (v0.9.0): every tap gives WISH_GIVES. Fast taps (js/wishes.js) add a bonus that doubles every second of fast
    // tapping (1, 2, 4, 8, 16, capped at 32) and throw more stars. The jar cap still applies. The tap state is never saved.
    var WISH_NOTES = [84, 86, 88, 91, 93, 96, 98];   // one note per boost level, rising, C pentatonic
    var wishSt = null;
    function wish(btn) {
        ensureCtx();
        var WM = w.NightliteWish, t = WM ? WM.tap(wishSt, Date.now()) : { fast: false, level: 0, bonus: 0, stars: 1 }, got;
        if (WM) wishSt = t.state;
        got = addSparks(WISH_GIVES + t.bonus);
        pulseSparks();
        if (got > 0) {
            wishStars(btn, t.stars, '+' + got);
            if (t.fast) { toast('Fast wishes! +' + got + ' sparks' + (t.bonus >= (WM ? WM.BONUS_CAP : 32) ? ' (top speed!)' : '') + '. Jar: ' + S.sparks); chime([WISH_NOTES[Math.min(t.level, WISH_NOTES.length - 1)]]); }
            else { toast('You wished on a star. +' + got + ' sparks!'); chime([84, 88, 91]); }
        }
        else toast('Your spark jar is full. Time to make an egg or mix a pair!');
    }
    // Little stars that pop out of the Wish button (more when tapping fast) and a floating "+N". Skipped with reduced motion.
    function wishStars(btn, n, label) {
        if (!btn || !btn.getBoundingClientRect || reducedMotion()) return;
        var r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, i, s, a, dist, tag;
        for (i = 0; i < n; i++) {
            s = el('i', 'wstar');
            a = (-90 + (i - (n - 1) / 2) * (150 / Math.max(1, n))) * Math.PI / 180 + (Math.random() - 0.5) * 0.3;
            dist = 40 + Math.random() * 30 + n * 4;
            s.style.left = cx + 'px'; s.style.top = cy + 'px';
            s.style.setProperty('--dx', Math.round(Math.cos(a) * dist) + 'px');
            s.style.setProperty('--dy', Math.round(Math.sin(a) * dist) + 'px');
            s.setAttribute('aria-hidden', 'true');
            d.body.appendChild(s);
            (function (x) { w.setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 750); })(s);
        }
        tag = el('span', 'wplus', label);
        tag.setAttribute('aria-hidden', 'true');
        tag.style.left = cx + 'px'; tag.style.top = (r.top - 4) + 'px';
        d.body.appendChild(tag);
        w.setTimeout(function () { if (tag.parentNode) tag.parentNode.removeChild(tag); }, 800);
    }
    // The active world's stage: its capacity, and swapping the stage array (S.slots always points at S.stages[world id])
    function worldId() { return S.world && L.isWorld(S.world.id) ? S.world.id : 'garden'; }
    function cap() { return L.cap(worldId()); }
    function setSlots(arr) { S.stages[worldId()] = arr; S.slots = arr; }
    function stageCount() {
        var i, n = 0;
        for (i = 0; i < cap(); i++) if (S.slots[i] && haveChar(chOf(S.slots[i]))) n++;
        return n;
    }
    // Called once a second with the seconds that really passed (at most 2). Sparks only trickle in while the child is
    // actually playing: a world screen, at least two friends on the stage, page visible. Nothing happens in the background.
    function tick(dt) {
        if (d.hidden) return;
        var changed = false;
        if (S.screen === 'world' && stageCount() >= 2 && S.sparks < SPARK_CAP) {
            S.playSecs += dt;
            while (S.playSecs >= SPARK_EVERY && S.sparks < SPARK_CAP) {
                S.playSecs -= SPARK_EVERY;
                S.sparks++;
                changed = true;
            }
            if (S.sparks >= SPARK_CAP) S.playSecs = 0;
        }
        if (changed) { updateSparkUI(); pulseSparks(); saveProgress(); }
        if (S.nest) nestTick(dt);
        if (S.screen === 'world') { palTick(dt); helloTick(dt); }
    }

    // ---------------------------------------------------------------- shy friends: peek closer, then join for good
    function waitingPal() {
        var list = w.NightlitePals || [], i;
        for (i = 0; i < list.length; i++) if (!S.pals[list[i].id] && chOf(list[i].id) === list[i]) return list[i];
        return null;
    }
    function joinedPals() {
        return (w.NightlitePals || []).filter(function (p) { return !!S.pals[p.id]; });
    }
    function palTick(dt) {
        var p = waitingPal();
        if (!p || stageCount() < F.JOIN_AT) { S.palWait = 0; return; }
        S.palWait += dt;
        if (S.palWait >= F.JOIN_SECS) palJoin(p);
    }
    // The friend is saved first, so it stays even if the stage is full. No undo entry: Undo never takes a friend away.
    function palJoin(p) {
        var idx = onStageIdx(p.id);
        S.pals[p.id] = true;
        S.palWait = 0;
        saveProgress();
        if (idx < 0) { idx = firstEmpty(); if (idx >= 0) S.slots[idx] = p.id; }
        afterChange();
        if (idx >= 0) { S.helloWant = idx; startVoice(idx); }
        chime([76, 79, 84]);
        toast(p.name + ' felt brave and joined your friends!');
    }
    function peekNode(p) {
        var n = stageCount(), b = el('button', 'peek peek' + F.peekStep(n)), im = el('img'), dots = el('span', 'pdots'), i;
        b.type = 'button';
        im.src = imgSrc(p); im.alt = ''; im.draggable = false;
        b.appendChild(im);
        dots.setAttribute('aria-hidden', 'true');
        for (i = 0; i < F.JOIN_AT; i++) dots.appendChild(el('i', i < n ? 'lit' : ''));
        b.appendChild(dots);
        b.setAttribute('aria-label', 'A shy friend is peeking. ' + Math.min(F.JOIN_AT, n) + ' of ' + F.JOIN_AT + ' friends are on the stage.');
        b.onclick = function () { chime([79, 84]); toast('Someone shy is peeking. Three friends on stage will help!'); };
        return b;
    }

    // ---------------------------------------------------------------- neighbor hellos
    function singingAt(i) { return !!(voices[i] && S.slots[i]); }
    function helloTick(dt) {
        if (reducedMotion()) return;
        S.helloWait += dt;
        if (S.helloWait < (S.helloWant >= 0 ? 2 : F.HELLO_EVERY)) return;
        var h = F.nextHello(L.pairs(worldId()), singingAt, S.helloLast, S.helloWant);
        if (!h) return;
        S.helloWait = 0; S.helloWant = -1; S.helloLast = h.at;
        sayHello(h.pair);
    }
    // Starts on the next beat of the music, lasts two beats
    function sayHello(pair) {
        var beat = 60 / S.bpm, wait = 0, world = worldId(), ids = [S.slots[pair[0]], S.slots[pair[1]]];
        if (ctx && t0 !== null) wait = (beat - ((((ctx.currentTime - t0) % beat) + beat) % beat)) % beat;
        w.setTimeout(function () {
            if (S.screen !== 'world' || worldId() !== world || S.slots[pair[0]] !== ids[0] || S.slots[pair[1]] !== ids[1]) return;
            var st = $('stage'), a = st.querySelector('.slot[data-slot="' + pair[0] + '"]'), b = st.querySelector('.slot[data-slot="' + pair[1] + '"]'), sp = L.spots(world), s;
            if (!a || !b) return;
            a.classList.add('hi-l'); b.classList.add('hi-r');
            s = el('span', 'hello', '\u2665');
            s.setAttribute('aria-hidden', 'true');
            s.style.left = ((sp[pair[0]].x + sp[pair[1]].x) / 2) + '%';
            s.style.top = ((sp[pair[0]].y + sp[pair[1]].y) / 2) + '%';
            st.appendChild(s);
            w.setTimeout(function () {
                a.classList.remove('hi-l'); b.classList.remove('hi-r');
                if (s.parentNode) s.parentNode.removeChild(s);
            }, Math.round(beat * 2000));
        }, Math.round(wait * 1000));
    }
    var nestSaveAcc = 0;
    function nestTick(dt) {
        if (!S.nest || S.hatching) return;
        S.nest.left -= dt;
        nestSaveAcc += dt;
        if (S.nest.left <= 0) { startHatch(); return; }
        if (nestSaveAcc >= 5) { nestSaveAcc = 0; saveProgress(); }
        updateNestLive();
    }

    // ---------------------------------------------------------------- audio
    function barLen() { return 8 * 60 / S.bpm; }
    function ensureCtx() {
        if (!ctx) {
            var AC = w.AudioContext || w.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            mix = ctx.createGain();
            var comp = ctx.createDynamicsCompressor();
            master = ctx.createGain();
            mix.connect(comp); comp.connect(master); master.connect(ctx.destination);
            applyVolume(true);
        }
        if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
        return ctx;
    }
    function applyVolume(instant) {
        if (!ctx) return;
        var v = S.muted ? 0 : S.vol * MASTER_CAP;
        if (instant) master.gain.value = v; else master.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
    }
    function hashSeed(s) {
        var h = 7, i;
        for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
        return h + 1;
    }
    function getBuffer(ch, cb) { getBufferAt(ch, S.bpm, cb); }
    function getBufferAt(ch, bpm, cb) {
        var key = ch.id + '@' + bpm;
        if (buffers[key]) { cb(buffers[key]); return; }
        var r = w.NightliteSynth.render(ch.synth, bpm, hashSeed(ch.id));
        var b = ctx.createBuffer(1, r.data.length, r.rate);
        b.getChannelData(0).set(r.data);
        buffers[key] = b;
        cb(b);
    }
    // Preview: tap a friend in the Collection to hear its loop (a few repeats, at its own tempo). Tap again to stop.
    var preview = null;         // { id, src, gain, timer }
    function stopPreview() {
        var p = preview, cards, i;
        preview = null;
        cards = d.querySelectorAll('.ocard.playing');
        for (i = 0; i < cards.length; i++) cards[i].classList.remove('playing');
        if (!p) return;
        w.clearTimeout(p.timer);
        try { var t = ctx.currentTime; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setTargetAtTime(0, t, 0.05); p.src.stop(t + 0.4); } catch (e) {}
    }
    function previewChar(ch, card) {
        if (!ch || !ensureCtx()) return;
        var same = preview && preview.id === ch.id;
        stopPreview();
        if (same) return;
        getBufferAt(ch, ch.bpm || 90, function (buf) {
            if (!buf) return;
            var src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.03, rec;
            src.buffer = buf; src.loop = true;
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.1);
            src.connect(g); g.connect(mix);
            src.start(t);
            rec = { id: ch.id, src: src, gain: g, timer: null };
            rec.timer = w.setTimeout(function () { if (preview === rec) stopPreview(); }, Math.min(9000, Math.max(3000, buf.duration * 2000)));
            preview = rec;
            if (card) card.classList.add('playing');
        });
    }
    function anyVoice() {
        var k;
        for (k in voices) if (voices.hasOwnProperty(k)) return true;
        return false;
    }
    function nextBoundary() {
        var now = ctx.currentTime, L = barLen();
        if (t0 === null || !anyVoice()) { t0 = now + 0.06; return t0; }
        var n = Math.ceil((now - t0) / L), when = t0 + n * L;
        if (when - now < 0.04) when += L;
        return when;
    }
    // The glow pulse on a friend only runs while its voice plays
    function markSing(i, on) {
        var st = $('stage'), b = st ? st.querySelector('.slot[data-slot="' + i + '"]') : null;
        if (!b) return;
        if (on) b.classList.add('sing'); else b.classList.remove('sing');
    }
    function stopVoice(i) {
        var v = voices[i];
        if (!v) return;
        delete voices[i];
        markSing(i, false);
        try {
            var t = ctx.currentTime;
            v.gain.gain.cancelScheduledValues(t);
            v.gain.gain.setTargetAtTime(0, t, 0.05);
            v.src.stop(t + 0.4);
        } catch (e) {}
    }
    function startVoice(i) {
        var id = S.slots[i];
        if (!id || !haveChar(chOf(id)) || !ensureCtx()) return;      // an outline (a friend you have not found) stays silent
        var ch = chOf(id);
        getBuffer(ch, function (buf) {
            if (!buf || S.slots[i] !== id) return;
            stopVoice(i);
            var src = ctx.createBufferSource(), g = ctx.createGain();
            src.buffer = buf;
            src.loop = true;
            src.connect(g); g.connect(mix);
            var when = nextBoundary();
            g.gain.setValueAtTime(0, when);
            g.gain.linearRampToValueAtTime(1, when + FADE_IN);
            src.start(when);
            voices[i] = { src: src, gain: g };
            markSing(i, true);
        });
    }
    function stopAllVoices() {
        var k;
        for (k in voices) if (voices.hasOwnProperty(k)) stopVoice(k);
        t0 = null;
    }

    // A tiny happy twinkle for wishes, hatching and the pot (pentatonic notes, soft, goes through the same master volume).
    function chime(notes) {
        if (!ensureCtx()) return;
        try {
            var t = ctx.currentTime + 0.02, i, o, g;
            for (i = 0; i < notes.length; i++) {
                o = ctx.createOscillator(); g = ctx.createGain();
                o.type = 'sine';
                o.frequency.value = 440 * Math.pow(2, (notes[i] - 69) / 12);
                g.gain.setValueAtTime(0, t + i * 0.11);
                g.gain.linearRampToValueAtTime(0.22, t + i * 0.11 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.7);
                o.connect(g); g.connect(mix);
                o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.8);
            }
        } catch (e) {}
    }

    // ---------------------------------------------------------------- stage
    // level (1 to 6, optional): draw that rarity look. The extras come from the creature's tierFx data row when it has one.
    function imgSrc(ch, level) {
        var fx = level ? ((ch.tierFx && ch.tierFx[level - 1]) || level) : null;
        return w.NightliteArt.dataUri(w.NightliteArt.make(ch.art, false, fx));
    }
    function onStageIdx(id) {
        var i;
        for (i = 0; i < cap(); i++) if (S.slots[i] === id) return i;
        return -1;
    }
    function firstEmpty() {
        var i;
        for (i = 0; i < cap(); i++) if (!S.slots[i]) return i;
        return -1;
    }
    // Friends stand on a scene: each spot is placed by percent (js/layout.js), back spots are smaller and higher.
    // Every friend gets a fixed small phase so the group does not bop in lockstep (no random numbers: tests stay seeded).
    function phaseOf(idx) { return ((idx * 0.618 + 0.17) % 1); }
    function renderStage() {
        var st = $('stage'), i, spots = L.spots(worldId()), sh = L.shelves(worldId());
        cancelDrag();       // the spots are rebuilt: a drag that is still going has nothing to drop from
        st.innerHTML = '';
        for (i = 0; i < sh.length; i++) {
            var pl = el('span', 'plank'); pl.style.top = sh[i] + '%'; pl.setAttribute('aria-hidden', 'true');
            st.appendChild(pl);
        }
        for (i = 0; i < spots.length; i++) {
            (function (idx) {
                var id = S.slots[idx], ch = id ? chOf(id) : null, ghost = !!id && !haveChar(ch), sp = spots[idx];
                var b = el('button', 'slot' + (ch && !ghost ? ' on' : '') + (ghost ? ' outline' : '') + (ch && !ghost && voices[idx] ? ' sing' : ''));
                b.type = 'button';
                b.setAttribute('data-slot', idx);
                b.style.left = sp.x + '%'; b.style.top = sp.y + '%';
                b.style.width = (L.SIZE_PCT * sp.s) + '%';
                b.style.zIndex = Math.round(sp.y * 10);
                b.style.setProperty('--ph', phaseOf(idx).toFixed(2));
                b.style.setProperty('--np', ((idx * 0.37 + 0.31) % 1).toFixed(2));
                if (ghost) {
                    if (ch) { var gi = el('img'); gi.src = imgSrc(ch); gi.alt = ''; gi.draggable = false; b.appendChild(gi); }
                    b.appendChild(el('span', 'gq', '?'));
                    b.appendChild(el('span', 'x', '×'));
                    b.setAttribute('aria-label', 'A friend you have not found yet, spot ' + (idx + 1) + '. Tap to remove, drag to move.');
                } else if (ch) {
                    var im = el('img');
                    im.src = imgSrc(ch); im.alt = ch.name; im.draggable = false;
                    b.appendChild(im);
                    b.appendChild(el('span', 'nm', ch.name));
                    b.appendChild(el('span', 'x', '×'));
                    if (ch.rare) b.appendChild(el('span', 'rstar', '★'));
                    b.appendChild(seasonBadge(ch));
                    b.setAttribute('aria-label', ch.name + (ch.rare ? ' (rare)' : '') + ', ' + seasonText(ch) + ', on spot ' + (idx + 1) + '. Tap to remove, drag to move.');
                } else {
                    b.appendChild(el('span', 'plus', '+'));
                    b.setAttribute('aria-label', 'Empty spot ' + (idx + 1));
                }
                b.onclick = function () {
                    if (suppressClick || !S.slots[idx]) return;
                    if (!haveChar(chOf(S.slots[idx]))) toast(chOf(S.slots[idx]) && chOf(S.slots[idx]).isPal ? 'That friend is shy. Put three friends on a stage to meet them!' : 'That friend is not in your Collection yet. Try an egg or the Mixing pot!');
                    removeAt(idx);
                };
                if (id) bindDrag(b, ch, idx);
                st.appendChild(b);
            })(i);
        }
        if (waitingPal()) st.appendChild(peekNode(waitingPal()));
        drawConstellation();
    }
    // Observatory only: soft lines join the filled spots like a star map, over a faint orbit. Decoration, never receives taps.
    var SVGNS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) {
        var e = d.createElementNS(SVGNS, tag), k;
        for (k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
        return e;
    }
    function drawConstellation() {
        var st = $('stage'), old = st.querySelector('.stars-map'), i, pts = [], sr, svg, a, b, dx, dy, len, ux, uy, cols = ['#f7bde0', '#cdbcff'], spots, W, H;
        if (old) st.removeChild(old);
        if (!S.world || S.world.id !== 'observatory') return;
        sr = st.getBoundingClientRect();
        if (!sr.width) return;
        W = sr.width; H = sr.height;
        spots = L.spots('observatory');
        for (i = 0; i < spots.length; i++) {
            if (!S.slots[i]) continue;
            pts.push({ x: spots[i].x * W / 100, y: spots[i].y * H / 100 });
        }
        svg = svgEl('svg', { 'class': 'stars-map', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
        svg.appendChild(svgEl('ellipse', { cx: W / 2, cy: H / 2, rx: W * 0.36, ry: H * 0.32, fill: 'none', stroke: '#cdbcff', 'stroke-width': 1, 'stroke-dasharray': '1 9', 'stroke-linecap': 'round', opacity: 0.35 }));
        for (i = 0; i + 1 < pts.length; i++) {
            a = pts[i]; b = pts[i + 1];
            dx = b.x - a.x; dy = b.y - a.y; len = Math.sqrt(dx * dx + dy * dy) || 1;
            ux = dx / len; uy = dy / len;
            svg.appendChild(svgEl('line', { x1: a.x + ux * 14, y1: a.y + uy * 14, x2: b.x - ux * 14, y2: b.y - uy * 14, stroke: cols[i % 2], 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-dasharray': '2 7', opacity: 0.9 }));
            svg.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: cols[i % 2], 'stroke-width': 1, opacity: 0.35 }));
        }
        for (i = 0; i < pts.length; i++) {
            svg.appendChild(svgEl('circle', { cx: pts[i].x, cy: pts[i].y - 30 + (i % 2) * 6, r: 3.2, fill: cols[i % 2], 'class': 'tw' }));
        }
        st.insertBefore(svg, st.firstChild);
    }
    function renderChips() {
        var box = $('worldChips'), i;
        box.innerHTML = '';
        for (i = 0; i < WORLD_ORDER.length; i++) {
            (function (wd) {
                if (!wd) return;
                var on = (wd.id === S.view);
                var b = el('button', 'chip' + (on ? ' on' : ''));
                b.type = 'button';
                b.id = 'chip-' + wd.id;
                b.appendChild(el('span', 'ci', wd.icon || ''));
                b.appendChild(el('span', 'cn', wd.chip || wd.short));
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.setAttribute('aria-label', 'Show friends from ' + wd.label);
                b.onclick = function () { if (wd.id !== S.view) { S.view = wd.id; renderTiles(); } };     // the tray only: stages change at the doors
                box.appendChild(b);
            })(w.NightliteWorlds[WORLD_ORDER[i]]);
        }
        var bb = el('button', 'chip' + (S.view === 'blends' ? ' on' : ''));
        bb.type = 'button';
        bb.id = 'chip-blends';
        bb.appendChild(el('span', 'ci', w.NightliteBlends.icon));
        bb.appendChild(el('span', 'cn', w.NightliteBlends.chip));
        bb.setAttribute('aria-pressed', S.view === 'blends' ? 'true' : 'false');
        bb.setAttribute('aria-label', 'Show your blend friends');
        bb.onclick = function () { if (S.view !== 'blends') { S.view = 'blends'; renderTiles(); } };
        box.appendChild(bb);
    }
    // The friends shown in the tray: one world's four (any world, whatever stage you are on), or the blends you own
    function viewList() {
        var base = (S.view === 'blends') ? ownedBlendChars() : ((L.isWorld(S.view) && w.NightliteWorlds[S.view]) ? w.NightliteWorlds[S.view].chars : S.world.chars);
        return base.concat(joinedPals());
    }
    function blendList() { return (model && model.valid) || []; }       // the one list of blends: tray, pot, eggs, book and counts
    function ownedBlendChars() {
        var out = [], i, bl = blendList();
        for (i = 0; i < bl.length; i++) {
            if (S.owned[bl[i].id]) out.push(bl[i]);
            if (S.rares[R.rareId(bl[i].id)]) out.push(charById[R.rareId(bl[i].id)]);
        }
        return out;
    }
    // Is this friend on hand? Base friends always, a blend once owned, a rare once found.
    function haveChar(ch) {
        if (!ch) return false;
        if (ch.rare) return !!S.rares[ch.id];
        if (ch.isPal) return !!S.pals[ch.id];
        return !ch.isBlend || !!S.owned[ch.id];
    }
    function renderTiles() {
        var box = $('tiles'), list = viewList(), isBl = (S.view === 'blends'), note = $('trayNote');
        renderChips();
        box.className = 'tiles' + (isBl ? ' six' : (list.length > 4 ? ' five' : ''));
        fillTiles(box, list, 1);
        if (isBl && !ownedBlendChars().length) {
            note.textContent = 'Blends you find show up here. Try the Mixing pot or an egg!';
            note.hidden = false;
        } else { note.hidden = true; }
    }
    function fillTiles(box, list, firstNum) {
        var i;
        box.innerHTML = '';
        for (i = 0; i < list.length; i++) {
            (function (ch, num) {
                var used = onStageIdx(ch.id) >= 0;
                var b = el('button', 'tile' + (used ? ' used' : ''));
                b.type = 'button';
                b.id = 'tile-' + ch.id;
                var im = el('img');
                im.src = imgSrc(ch); im.alt = ''; im.draggable = false;
                b.appendChild(im);
                b.appendChild(el('span', 'nm', ch.name));
                b.appendChild(el('span', 'key', String(num)));
                if (ch.rare) b.appendChild(el('span', 'rstar', '\u2605'));
                b.appendChild(seasonBadge(ch));
                b.setAttribute('aria-pressed', used ? 'true' : 'false');
                b.setAttribute('aria-label', ch.name + (ch.rare ? ' (rare)' : '') + ', ' + seasonText(ch) + (used ? ', on stage. Tap to remove.' : '. Tap to add.'));
                b.onclick = function () {
                    if (suppressClick) return;
                    tileAction(ch);
                };
                bindDrag(b, ch);
                box.appendChild(b);
            })(list[i], firstNum + i);
        }
    }
    function tileAction(ch) {
        var idx = onStageIdx(ch.id);
        if (idx >= 0) removeAt(idx); else addChar(ch);
    }
    function afterChange() { renderStage(); renderTiles(); updateButtons(); }

    // ---------------------------------------------------------------- history / actions
    function snapshot() { return { v: SAVE_VERSION, world: S.world.id, bpm: S.bpm, slots: S.slots.slice(0, cap()) }; }
    function setBpm(b) {
        S.bpm = b;
        S.tempos[worldId()] = b;
        d.documentElement.style.setProperty('--beat', (60 / b) + 's');
    }
    function pushHistory() {
        history.push(snapshot());
        if (history.length > 40) history.shift();
        updateButtons();
    }
    function updateButtons() { $('undoBtn').disabled = history.length === 0; }

    function addChar(ch, slotIdx) {
        if (onStageIdx(ch.id) >= 0) return;
        if (!haveChar(ch)) return;
        var idx = (slotIdx === undefined || slotIdx === null) ? firstEmpty() : slotIdx;
        if (idx < 0) {
            var st = $('stage'); st.classList.add('shake');
            w.setTimeout(function () { st.classList.remove('shake'); }, 400);
            toast('The stage is full. Tap a friend to send them home.');
            return;
        }
        ensureCtx();
        pushHistory();
        if (!firstFilled()) setBpm(ch.bpm);     // stage tempo comes from the first creature placed
        if (S.slots[idx]) stopVoice(idx);
        S.slots[idx] = ch.id;
        S.helloWant = idx;
        afterChange();
        startVoice(idx);
    }
    function removeAt(idx) {
        if (!S.slots[idx]) return;
        pushHistory();
        stopVoice(idx);
        S.slots[idx] = null;
        if (!anyVoice()) t0 = null;
        afterChange();
    }
    // Move the friend on spot `from` to spot `to`. A friend already there swaps places with it.
    // The playing loops are only re-labelled with their new spot, never restarted, so they stay in time.
    function moveSlot(from, to) {
        if (from === to || !(to >= 0 && to < cap()) || !S.slots[from]) return;
        var next = S.slots.slice(0, cap());
        next[to] = S.slots[from];
        next[from] = S.slots[to] || null;
        pushHistory();
        moveVoices(next);
        S.slots[from] = next[from];
        S.slots[to] = next[to];
        afterChange();
    }
    // Give each playing voice the spot its friend has in `next` (call before S.slots changes). `next` holds the same friends.
    function moveVoices(next) {
        var playing = {}, i, k;
        for (k in voices) if (voices.hasOwnProperty(k)) { playing['id:' + S.slots[k]] = voices[k]; delete voices[k]; }
        for (i = 0; i < cap(); i++) if (next[i] && playing.hasOwnProperty('id:' + next[i])) voices[i] = playing['id:' + next[i]];
    }
    function friendsOf(slots) { return slots.slice(0, cap()).filter(function (id) { return !!id; }).sort().join(); }
    function clearAll() {
        if (!firstFilled()) { toast('The stage is already empty.'); return; }
        pushHistory();
        stopAllVoices();
        setSlots([]);
        afterChange();
        toast('Stage cleared. Tap Undo to bring it back.');
    }
    function firstFilled() {
        var i;
        for (i = 0; i < cap(); i++) if (S.slots[i]) return true;
        return false;
    }
    function restore(snap) {
        var next = snap.slots.slice(0, cap()), bpm = snap.bpm > 0 ? snap.bpm : S.world.bpm, i;
        for (i = 0; i < next.length; i++) if (next[i] && next.indexOf(next[i]) < i) next[i] = null;     // one of each friend per stage
        if (bpm === S.bpm && friendsOf(next) === friendsOf(S.slots)) moveVoices(next); else stopAllVoices();     // same friends (a move undone): keep singing
        setSlots(next);
        setBpm(bpm);
        afterChange();
        for (i = 0; i < cap(); i++) if (S.slots[i] && chOf(S.slots[i])) { if (!voices[i]) startVoice(i); } else if (!(typeof S.slots[i] === 'string' && /^[a-z0-9_]{1,40}$/.test(S.slots[i]) && S.slots[i] !== '__proto__')) S.slots[i] = null;     // an outline (unknown id) stays
    }
    function undo() {
        if (!history.length) { toast('Nothing to undo.'); return; }
        restore(history.pop());
        updateButtons();
    }

    // ---------------------------------------------------------------- save / load (one mix)
    var SAVE_KEY = 'nightlite.mix';
    function saveMix() {
        if (!firstFilled()) { toast('Add some friends first, then save.'); return; }
        var snap = snapshot();
        memMix = snap;
        store(SAVE_KEY, JSON.stringify(snap));
        toast('Mix saved.');
    }
    function loadMix() {
        var raw = store(SAVE_KEY), snap = null, i;
        if (raw) { try { snap = JSON.parse(raw); } catch (e) { snap = null; } }
        if (!snap || !(snap.slots instanceof Array)) snap = memMix;
        if (!snap) { toast('No saved mix yet. Make one and tap Save.'); return; }
        for (i = 0; i < snap.slots.length; i++) {
            if (snap.slots[i] && !haveChar(chOf(snap.slots[i]))) snap.slots[i] = null;
        }
        if (!(snap.bpm > 0)) {
            snap.bpm = S.world.bpm;       // older saves have no tempo: use the tempo of the first creature
            for (i = 0; i < snap.slots.length; i++) if (snap.slots[i]) { snap.bpm = chOf(snap.slots[i]).bpm; break; }
        }
        if (typeof snap.world === 'string' && L.isWorld(snap.world) && w.NightliteWorlds[snap.world] && snap.world !== worldId()) {
            enterWorld(snap.world);       // the mix goes on THAT world's stage (this also clears undo)
        }
        ensureCtx();
        pushHistory();
        restore(snap);
        toast('Mix loaded.');
    }

    // ---------------------------------------------------------------- share a stage by link
    // https://.../index.html?w=garden&mix=mossle.glimmow..hedgey  (see recipes.js encodeMix). w is the world id (default garden).
    // Friends the visitor does not have show as outlines.
    function shareUrl() { return (w.location ? w.location.href : 'index.html').split('#')[0].split('?')[0] + '?w=' + worldId() + '&mix=' + R.encodeMix(S.slots.slice(0, cap())); }
    function shareMix() {
        var url, nav = w.navigator;
        if (!firstFilled()) { toast('Add some friends first, then share.'); return; }
        url = shareUrl();
        if (nav && nav.clipboard && nav.clipboard.writeText) {
            nav.clipboard.writeText(url).then(function () { toast('Link copied. Send it to a friend!'); }, function () { w.prompt('Copy this link to share your stage:', url); });
        } else { w.prompt('Copy this link to share your stage:', url); }
    }
    function loadSharedMix() {
        var q = (w.location && w.location.search) || '', m = /[?&]mix=([^&#]*)/.exec(q), wm = /[?&]w=([^&#]*)/.exec(q), text, ids, i, first = null, world = 'garden', ghosts = 0, ch;
        if (!m) return;
        try { text = decodeURIComponent(m[1]); } catch (e) { return; }
        if (wm && L.isWorld(wm[1]) && w.NightliteWorlds[wm[1]]) world = wm[1];      // anything else falls back to the garden
        ids = R.decodeMix(text, L.cap(world));
        if (!ids) { toast('That shared link did not look right, so the stage is empty.'); return; }
        for (i = 0; i < ids.length; i++) {
            ch = ids[i] ? chOf(ids[i]) : null;
            if (ids[i] && !haveChar(ch)) ghosts++;
            if (ch && haveChar(ch) && !first) first = ch;
        }
        enterWorld(world);
        setSlots([]);
        for (i = 0; i < cap(); i++) S.slots.push(ids[i] || null);
        setBpm(first ? first.bpm : S.world.bpm);
        afterChange();
        toast(ghosts ? 'Shared stage loaded. ' + ghosts + ' friend' + (ghosts === 1 ? ' is' : 's are') + ' not in your Collection yet, so they show as outlines.' : 'Shared stage loaded. Tap anywhere to hear it.');
        // browsers keep sound off until the first tap: start the friends on it
        var go = function () {
            d.removeEventListener('pointerdown', go, true); d.removeEventListener('keydown', go, true);
            var k;
            if (!ensureCtx()) return;
            for (k = 0; k < cap(); k++) if (S.slots[k] && !voices[k]) startVoice(k);
        };
        d.addEventListener('pointerdown', go, true); d.addEventListener('keydown', go, true);
    }

    function setMuted(m) {
        S.muted = m;
        $('muteBtn').querySelector('.ico').textContent = m ? '🔇' : '🔊';
        $('muteBtn').querySelector('.lbl').textContent = m ? 'Unmute' : 'Mute';
        $('muteBtn').setAttribute('aria-pressed', m ? 'true' : 'false');
        syncCfg();
        applyVolume();
    }
    function toast(msg) {
        var t = $('toast');
        t.textContent = msg;
        t.className = 'toast show';
        if (toastTimer) w.clearTimeout(toastTimer);
        toastTimer = w.setTimeout(function () { t.className = 'toast'; }, 2800);
    }

    // ---------------------------------------------------------------- drag from the tray, or from spot to spot on the stage
    function slotAt(x, y) {
        var e = d.elementFromPoint(x, y);
        while (e && e !== d.body) {
            if (e.className && typeof e.className === 'string' && (' ' + e.className + ' ').indexOf(' slot ') >= 0) return e;
            e = e.parentNode;
        }
        return null;
    }
    function clearHover() {
        var s = d.querySelectorAll('.slot.over'), i;
        for (i = 0; i < s.length; i++) s[i].classList.remove('over');
    }
    function dropGhost(dr) {
        if (dr.ghost && dr.ghost.parentNode) dr.ghost.parentNode.removeChild(dr.ghost);
        dr.ghost = null;
        if (dr.node) dr.node.classList.remove('lifted');
        clearHover();
    }
    // The stage or the screen changed under a drag: nothing will be dropped (the release is still swallowed, not read as a tap).
    function cancelDrag() {
        if (!drag) return;
        drag.dead = true;
        dropGhost(drag);
    }
    // from: the stage spot being dragged. Left out for a tray tile. ch may be missing for an outline of an unknown friend.
    function bindDrag(node, ch, from) {
        if (!w.PointerEvent) return;
        var onStage = (from !== undefined);
        node.addEventListener('pointerdown', function (e) {
            if ((e.button && e.button > 0) || (!onStage && onStageIdx(ch.id) >= 0)) return;
            if (drag && drag.moved && !drag.dead) return;          // one drag at a time: a second finger does not take over
            drag = { ch: ch, node: node, x: e.clientX, y: e.clientY, moved: false, dead: false, ghost: null, id: e.pointerId };
            try { node.setPointerCapture(e.pointerId); } catch (err) {}
        });
        node.addEventListener('pointermove', function (e) {
            if (!drag || drag.id !== e.pointerId || drag.dead) return;
            var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (!drag.moved && Math.sqrt(dx * dx + dy * dy) > 12) {
                drag.moved = true;
                if (ch) { drag.ghost = el('img', 'ghost' + (haveChar(ch) ? '' : ' unknown')); drag.ghost.src = imgSrc(ch); }
                else drag.ghost = el('span', 'ghost unknown', '?');
                d.body.appendChild(drag.ghost);
                if (onStage) node.classList.add('lifted');
            }
            if (drag.moved) {
                drag.ghost.style.left = e.clientX + 'px';
                drag.ghost.style.top = e.clientY + 'px';
                clearHover();
                var s = slotAt(e.clientX, e.clientY);
                if (s && s !== node) s.classList.add('over');
            }
        });
        function end(e, drop) {
            if (!drag || drag.id !== e.pointerId) return;
            var dr = drag; drag = null;
            dropGhost(dr);
            if (dr.moved) {
                suppressClick = true;
                w.setTimeout(function () { suppressClick = false; }, 60);
                if (drop && !dr.dead) {
                    var s = slotAt(e.clientX, e.clientY), to;
                    if (!s) return;                                // dropped away from every spot: nothing changes
                    to = parseInt(s.getAttribute('data-slot'), 10);
                    if (onStage) moveSlot(from, to); else addChar(dr.ch, to);
                }
            }
        }
        node.addEventListener('pointerup', function (e) { end(e, true); });
        node.addEventListener('pointercancel', function (e) { end(e, false); });
    }

    // ---------------------------------------------------------------- theme / glow dots
    function applyTheme(t) {
        var r = d.documentElement.style;
        r.setProperty('--bg1', t.bg1); r.setProperty('--bg2', t.bg2); r.setProperty('--panel', t.panel);
        r.setProperty('--text', t.text); r.setProperty('--accent', t.accent); r.setProperty('--slot', t.slot);
        r.setProperty('--onaccent', t.onaccent || '#10200c');
    }
    function buildGlow(n, kind) {
        var fx = $('fx'), i, p, s, dust = (kind === 'dust'), sky = (kind === 'stars');
        fx.innerHTML = '';
        fx.className = 'fx' + (dust ? ' dust' : '') + (sky ? ' sky' : '');
        if (dust) fx.appendChild(el('div', 'beam'));     // a sunbeam from the attic window
        if (sky) { buildSky(fx, n); return; }
        for (i = 0; i < n; i++) {
            s = dust ? 3 + Math.random() * 6 : 6 + Math.random() * 12;
            p = el('div', 'p');
            if (dust) {
                p.style.left = (28 + Math.random() * 70) + '%';
                p.style.top = (4 + Math.random() * 88) + '%';
            } else {
                p.style.left = (Math.random() * 96) + '%';
            }
            p.style.width = s + 'px'; p.style.height = s + 'px';
            p.style.animationDuration = (dust ? 16 + Math.random() * 14 : 14 + Math.random() * 14) + 's';
            p.style.animationDelay = (-Math.random() * 24) + 's';
            fx.appendChild(p);
        }
    }

    // Observatory sky: skylight frame, telescope silhouette, twinkling stars, a few slow shooting stars
    function buildSky(fx, n) {
        var i, p, s, cols = ['#fff6d8', '#ffd3ec', '#d8ccff'], holder = el('div', 'scope');
        holder.innerHTML = '<svg viewBox="0 0 400 800" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">' +
            '<path d="M60 0 L30 190 H370 L340 0" fill="none" stroke="#120e36" stroke-width="14" stroke-linejoin="round"/>' +
            '<path d="M200 0 V190 M130 0 L115 190 M270 0 L285 190" stroke="#120e36" stroke-width="7"/>' +
            '<g fill="#0d0a2a" transform="translate(100 -20) scale(0.6)"><path d="M226 540 L330 330 L352 344 L252 552Z"/><rect x="316" y="316" width="46" height="22" rx="6" transform="rotate(32 339 327)"/>' +
            '<path d="M236 548 L196 780 H214 L248 600 L282 780 H300 L262 556Z"/><circle cx="244" cy="552" r="14"/></g></svg>';
        fx.appendChild(holder);
        for (i = 0; i < n; i++) {
            s = 2 + Math.random() * 3.5;
            p = el('div', 'star');
            p.style.left = (Math.random() * 98) + '%';
            p.style.top = (Math.random() * 94) + '%';
            p.style.width = s + 'px'; p.style.height = s + 'px';
            p.style.background = cols[i % 3];
            p.style.animationDuration = (3 + Math.random() * 5) + 's';
            p.style.animationDelay = (-Math.random() * 8) + 's';
            fx.appendChild(p);
        }
        for (i = 0; i < 3; i++) {
            p = el('div', 'shoot');
            p.style.left = (45 + Math.random() * 50) + '%';
            p.style.top = (2 + Math.random() * 30) + '%';
            p.style.animationDuration = (22 + i * 9) + 's';
            p.style.animationDelay = (-i * 8 - 3) + 's';
            fx.appendChild(p);
        }
    }

    // ---------------------------------------------------------------- doors / screens
    function doorSvg(kind, acc) {
        var s = '<svg viewBox="0 0 84 84" aria-hidden="true" focusable="false">';
        if (kind === 'window') {
            s += '<rect x="12" y="8" width="60" height="68" rx="10" fill="#0c1b3a" stroke="' + acc + '" stroke-width="4"/>' +
                '<path d="M42 8 V76 M12 42 H72" stroke="' + acc + '" stroke-width="3"/>' +
                '<circle cx="56" cy="24" r="6" fill="#ffe98a"/><circle cx="26" cy="58" r="2.5" fill="#fff6c4"/><circle cx="58" cy="60" r="2" fill="#fff6c4"/>' +
                '<path d="M12 76 Q27 62 42 76 Z" fill="#4c8a3c" opacity="0.8"/>';
        } else if (kind === 'hatch') {
            s += '<rect x="10" y="14" width="64" height="56" rx="8" fill="#5a3f2e" stroke="' + acc + '" stroke-width="4"/>' +
                '<path d="M10 35 H74 M10 52 H74" stroke="#3e2b20" stroke-width="3"/><circle cx="42" cy="44" r="7" fill="none" stroke="' + acc + '" stroke-width="4"/>';
        } else {
            s += '<path d="M10 70 L26 14 H58 L74 70 Z" fill="#14143a" stroke="' + acc + '" stroke-width="4" stroke-linejoin="round"/>' +
                '<path d="M42 14 V70" stroke="' + acc + '" stroke-width="2.5"/>' +
                '<circle cx="34" cy="34" r="2.5" fill="#fff"/><circle cx="52" cy="28" r="2" fill="#fff"/><circle cx="48" cy="52" r="3" fill="#fff"/><circle cx="30" cy="58" r="2" fill="#fff"/>';
        }
        return s + '</svg>';
    }
    function renderDoors() {
        var box = $('doors'), i;
        box.innerHTML = '';
        for (i = 0; i < DOORS.length; i++) {
            (function (dr) {
                var b = el('button', 'door');
                b.type = 'button';
                b.id = 'door-' + dr.id;
                b.style.setProperty('--dc1', dr.c1); b.style.setProperty('--dc2', dr.c2); b.style.setProperty('--dacc', dr.acc);
                var ic = el('span'); ic.innerHTML = doorSvg(dr.art, dr.acc);
                b.appendChild(ic.firstChild);
                var t = el('span', 'dt');
                t.appendChild(el('span', 'dn', dr.name));
                t.appendChild(el('span', 'dw', 'Through ' + dr.where));
                b.appendChild(t);
                b.setAttribute('aria-label', dr.name + ', through ' + dr.where);
                b.onclick = function () { enterWorld(dr.id); };
                box.appendChild(b);
            })(DOORS[i]);
        }
    }
    // ---------------------------------------------------------------- settings overlay (gear button on every screen)
    // Volume and Mute share the world screen's state. Export and Import use FongGameSaves (id nightlite-choir).
    // Replace and Restore are behind a parent question (times table), then a tap-twice confirm.
    var SAVE_ID = 'nightlite-choir';
    var UNDO_KEY = 'nightlite.undo';          // one-level undo, deliberately not in the FongGameSaves manifest
    var cfgOpen = false, cfgFrom = null, cfgText = '', cfgArmed = '', cfgUnlocked = false, cfgGate = null, cfgHidden = [];
    function setVolume(val) {
        if (loadingSave) { syncCfg(); return; }      // no writes while an import is reloading the page
        S.vol = val / 100;
        if (S.muted && S.vol > 0) setMuted(false); else applyVolume();
        store('nightlite.vol', String(val));
        $('volRange').value = val;
        syncCfg();
    }
    function cfgVersionText() {
        var t = 'Nightlite Choir+ ' + GAME_VERSION + '. The save on this device was made with ' + (S.saveApp || (S.saveNewer ? 'a newer version' : 'an older version')) + '.';
        if (S.saveNewer) t += ' That is NEWER than this game. Everything is kept, but new things from it may not show up until the game is updated.';
        return t;
    }
    function renderWhatsNew() {
        var box = $('cfgNew'), hist = $('cfgHist'), i, j, h, ul, target;
        if (!box) return;
        box.innerHTML = '';
        if (hist) hist.innerHTML = '';
        for (i = 0; i < WHATS_NEW.length; i++) {
            target = (i === 0 || !hist) ? box : hist;
            h = el('h4', '', WHATS_NEW[i].v + (WHATS_NEW[i].date ? ' (' + WHATS_NEW[i].date + ')' : '')); ul = el('ul');
            for (j = 0; j < WHATS_NEW[i].items.length; j++) ul.appendChild(el('li', '', WHATS_NEW[i].items[j]));
            target.appendChild(h); target.appendChild(ul);
        }
    }
    function syncCfg() {
        var r = $('volRange'), c = $('cfgVol'), b = $('cfgMute'), v = $('cfgVer');
        if (v) v.textContent = cfgVersionText();
        if (c && r) c.value = r.value;
        if (b) {
            b.querySelector('.ico').textContent = S.muted ? '🔇' : '🔊';
            b.querySelector('.lbl').textContent = S.muted ? 'Unmute' : 'Mute';
            b.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
        }
    }
    function cfgMsg(text, bad) {
        var m = $('cfgMsg');
        m.textContent = text;
        m.className = bad ? 'cfg-msg bad' : 'cfg-msg';
    }
    function cfgDisarm() {
        cfgArmed = '';
        $('cfgReplace').querySelector('.lbl').textContent = 'Replace my saves';
        $('cfgRestore').querySelector('.lbl').textContent = 'Restore previous';
    }
    function hasUndo() { return !!store(UNDO_KEY); }
    function syncUndo() { $('cfgRestore').hidden = !hasUndo(); }
    function cfgFocusables() {
        var list = $('cfgOv').querySelectorAll('button, a[href], input, textarea'), out = [], i;
        for (i = 0; i < list.length; i++) if (!list[i].disabled && !list[i].hidden && !(list[i].parentNode && list[i].parentNode.hidden)) out.push(list[i]);
        return out;
    }
    // Hide the rest of the page from taps, focus and screen readers while the overlay is open.
    function hideRest(on) {
        var i, kids, n;
        if (on) {
            cfgHidden = [];
            kids = d.body.children;
            for (i = 0; i < kids.length; i++) {
                n = kids[i];
                if (n.id === 'cfgOv' || n.id === 'clOv' || n.id === 'pfOv' || n.id === 'toast' || n.tagName === 'SCRIPT') continue;
                cfgHidden.push({ node: n, inert: n.hasAttribute('inert'), aria: n.getAttribute('aria-hidden') });
                n.setAttribute('inert', '');
                n.setAttribute('aria-hidden', 'true');
            }
        } else {
            for (i = 0; i < cfgHidden.length; i++) {
                n = cfgHidden[i];
                if (!n.inert) n.node.removeAttribute('inert');
                if (n.aria === null) n.node.removeAttribute('aria-hidden'); else n.node.setAttribute('aria-hidden', n.aria);
            }
            cfgHidden = [];
        }
    }
    function openConfig(from) {
        cfgFrom = from || d.activeElement;
        cfgOpen = true;
        cfgText = ''; $('cfgText').value = ''; $('cfgText').readOnly = false; $('cfgFile').value = '';
        cfgUnlocked = false;
        $('cfgGate').hidden = true;
        cfgDisarm(); cfgMsg('');
        syncCfg(); syncUndo(); syncDrive(); cfgDList(null);
        hideRest(true);
        d.body.className += ' cfg-lock';
        $('cfgOv').hidden = false;
        $('cfgClose').focus();
    }
    function closeConfig() {
        if (!cfgOpen) return;
        cfgOpen = false;
        $('cfgOv').hidden = true;
        hideRest(false);
        d.body.className = d.body.className.replace(/ ?cfg-lock/g, '');
        cfgDisarm();
        cfgUnlocked = false; cfgGate = null; cfgText = ''; $('cfgText').value = ''; cfgDMeta = null; cfgDList(null);
        var D2 = w.FongGDrive, A2 = w.FongGDriveAuto;
        if (D2 && D2.isConnected() && !(A2 && A2.isAuto())) D2.disconnect(function () {});   // no autosave: do not keep the sign-in
        if (cfgFrom && cfgFrom.focus) { try { cfgFrom.focus(); } catch (e) {} }
    }
    function cfgExport() {
        var G = w.FongGameSaves;
        if (!G) { cfgMsg('Saving to a file is not available here.', true); return; }
        var r = G.exportGame(SAVE_ID), text = r.text, ok = false;
        try {
            var url = w.URL.createObjectURL(new w.Blob([text], { type: 'application/json' }));
            var a = d.createElement('a');
            a.href = url; a.download = 'fong-save-' + SAVE_ID + '.json'; a.style.display = 'none';
            d.body.appendChild(a); a.click();
            w.setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); w.URL.revokeObjectURL(url); }, 1000);
            ok = true;
        } catch (e) { ok = false; }
        var warn = r.warnings.length ? ' Warning: ' + r.warnings[0] : '';
        if (ok) { cfgMsg('Saved a file called fong-save-' + SAVE_ID + '.json.' + warn, r.warnings.length > 0); }
        else { $('cfgText').value = text; cfgText = text; cfgMsg('Could not download. Copy the text in the box and keep it somewhere safe.' + warn, true); }
    }
    // Ask the grown-up question before anything that replaces saves. Returns true when already unlocked.
    function cfgNeedGate(then, note) {
        if (cfgUnlocked) return true;
        var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
        cfgGate = { answer: a * b, then: then, note: note || '' };
        $('cfgQ').textContent = 'Grown-ups only. What is ' + a + ' × ' + b + '?';
        $('cfgAns').value = '';
        $('cfgGate').hidden = false;
        cfgMsg('Grown-ups only. Answering the question unlocks Drive and Replace for this panel.');
        $('cfgAns').focus();
        return false;
    }
    function cfgUnlock() {
        if (!cfgGate) return;
        if (parseInt($('cfgAns').value, 10) === cfgGate.answer) {
            cfgUnlocked = true;
            $('cfgGate').hidden = true;
            cfgMsg(cfgGate.note || 'Unlocked for this panel. Tap the button again, then tap once more to confirm.');
            var f = cfgGate.then;
            cfgGate = null;
            if (f && $(f)) $(f).focus();
        } else {
            $('cfgAns').value = '';
            cfgMsg('Not quite. Ask a grown-up to help.', true);
        }
    }
    // Stash what is stored now, so one Restore can bring it back.
    function cfgStash() {
        var snap = { save: store(DATA_KEY), mix: store(SAVE_KEY), vol: store('nightlite.vol'), rare: store(RARE_KEY) };
        store(UNDO_KEY, JSON.stringify(snap));
        return store(UNDO_KEY) !== null;
    }
    function cfgReload(failMsg) {
        loadingSave = true;                                 // stop any save from overwriting the data while the page reloads
        w.setTimeout(function () { try { w.location.reload(); } catch (e) { loadingSave = false; cfgMsg(failMsg, true); } }, 900);
        w.setTimeout(function () { loadingSave = false; }, 4000);   // reload did not happen: let the game save again
    }
    function cfgImport(mode) {
        var G = w.FongGameSaves;
        if (loadingSave) return;
        if (!G) { cfgMsg('Loading saves is not available here.', true); return; }
        var text = cfgText;
        var chk = G.importJSON(text, { mode: mode, dryRun: true, only: [SAVE_ID] });
        if (!chk.ok) { cfgDisarm(); cfgMsg(chk.errors[0] || 'That file cannot be used.', true); return; }
        if (mode === 'replace') {
            if (!cfgNeedGate('cfgReplace')) return;
            if (cfgArmed !== 'replace') {
                cfgDisarm(); cfgArmed = 'replace';
                $('cfgReplace').querySelector('.lbl').textContent = 'Tap again to confirm';
                cfgMsg('This replaces your saves. Tap again to confirm.', true);
                return;
            }
        }
        cfgDisarm();
        if (!cfgStash()) { cfgMsg('Could not keep a copy of your current saves, so nothing was changed.', true); return; }
        loadingSave = true;                                 // no save or volume write while we import
        var r = G.importJSON(text, { mode: mode, only: [SAVE_ID] });
        if (!r.ok) {                                        // includes a storage failure: the import rolled back
            loadingSave = false;
            try { w.localStorage.removeItem(UNDO_KEY); } catch (e) {}
            syncUndo();
            cfgMsg(r.errors[0] || 'That file cannot be used.', true);
            return;
        }
        if (w.FongGDriveAuto) { if (cfgDMeta) { w.FongGDriveAuto.markLoaded(SAVE_ID, cfgDMeta, mode); cfgDMeta = null; } else { w.FongGDriveAuto.afterRestore([SAVE_ID]); } }
        syncUndo();
        cfgMsg('Done. Loading your saves...');
        cfgReload('Imported, but the page could not reload. Reload it to see your saves.');
    }
    function cfgRestore() {
        if (loadingSave) return;
        var raw = store(UNDO_KEY), snap = null;
        if (raw) { try { snap = JSON.parse(raw); } catch (e) { snap = null; } }
        if (!snap || typeof snap !== 'object') { syncUndo(); cfgMsg('There is nothing to restore.', true); return; }
        if (!cfgNeedGate('cfgRestore')) return;
        if (cfgArmed !== 'restore') {
            cfgDisarm(); cfgArmed = 'restore';
            $('cfgRestore').querySelector('.lbl').textContent = 'Tap again to confirm';
            cfgMsg('This puts back the saves you had before the last import. Tap again to confirm.', true);
            return;
        }
        cfgDisarm();
        var keys = [['nightlite.save', snap.save], ['nightlite.mix', snap.mix], ['nightlite.vol', snap.vol]], i, now = {}, ok = true, k;
        if (snap.hasOwnProperty('rare')) keys.push([RARE_KEY, snap.rare]);      // an older undo copy has no rare field: leave it as it is
        loadingSave = true;
        for (i = 0; i < keys.length; i++) now[keys[i][0]] = store(keys[i][0]);
        try {
            for (i = 0; i < keys.length; i++) {
                k = keys[i][0];
                if (typeof keys[i][1] === 'string') w.localStorage.setItem(k, keys[i][1]); else w.localStorage.removeItem(k);
            }
        } catch (e) { ok = false; }
        if (!ok) {                                          // put back what was there and say so
            try {
                for (i = 0; i < keys.length; i++) {
                    k = keys[i][0];
                    if (typeof now[k] === 'string') w.localStorage.setItem(k, now[k]); else w.localStorage.removeItem(k);
                }
            } catch (e2) {}
            loadingSave = false;
            cfgMsg('Could not restore (storage is blocked or full). Nothing was changed.', true);
            return;
        }
        try { w.localStorage.removeItem(UNDO_KEY); } catch (e3) {}
        syncUndo();
        cfgMsg('Restored. Loading your saves...');
        cfgReload('Restored, but the page could not reload. Reload it to see your saves.');
    }
    // ---- optional Google Drive copy (js/gdrive-backup.js). Restore only loads the text into the box below the file
    // controls: Add missing and Replace then run the exact same checks, gate, confirm and undo stash as a file import.
    var cfgDBusy = false, cfgDMeta = null, cfgDFade = 0, cfgDSeq = -1;
    function syncDrive() {
        var D = w.FongGDrive, on = !!(D && D.isConfigured()), st = $('cfgDStatus');
        $('cfgDBackup').disabled = !on || cfgDBusy;
        $('cfgDRestore').disabled = !on || cfgDBusy;
        $('cfgDAuto').disabled = !on || !w.FongGDriveAuto;
        var ae = d.activeElement;
        if (ae && ae.disabled && $('cfgOv').contains(ae)) $('cfgMsg').focus();   // a focused button went away: keep focus inside the panel
        if (!D) st.textContent = 'Not available on this page.';
        else if (!on) st.textContent = D.NOT_SET_UP;
        else st.textContent = D.isConnected() ? 'Connected to Google Drive for this visit.' : 'Not connected. Each button asks Google to sign in first.';
    }
    function cfgDList(items) {
        var box = $('cfgDList');
        while (box.firstChild) box.removeChild(box.firstChild);
        box.hidden = !items;
        if (!items) return;
        if (!items.length) { box.appendChild(d.createElement('p')).textContent = 'No backups of this game in Drive yet.'; return; }
        var i;
        for (i = 0; i < items.length && i < 8; i++) {
            (function (it) {
                var b = d.createElement('button'), t = new Date(it.savedAt || it.time);
                b.type = 'button'; b.className = 'btn wide';
                var lbl = d.createElement('span'); lbl.className = 'lbl';
                lbl.textContent = (it.label ? it.label + ', ' : '') + (it.type === 'auto' ? 'Auto, ' : (it.type === 'daily' ? 'Daily, ' : '')) + (it.scope === 'all' ? 'Everything, ' : 'This game, ') + 'Saved at: ' + (isNaN(t.getTime()) ? 'unknown' : t.toLocaleString());
                b.appendChild(lbl);
                b.onclick = function () { cfgDriveLoad(it); };
                box.appendChild(b);
            })(items[i]);
        }
    }
    // Calls then() once connected. First tap asks the grown-up question, second tap opens Google sign-in (it needs a tap).
    function cfgDriveEnsure(then, who) {
        var D = w.FongGDrive;
        if (loadingSave || cfgDBusy) return;
        if (!D || !D.isConfigured()) { syncDrive(); cfgMsg(D ? D.NOT_SET_UP : 'Google Drive is not available here.', true); return; }
        if (!cfgNeedGate(who, D.isConnected() ? 'Unlocked for this panel. Tap the Drive button again.' : 'Unlocked for this panel. Tap the Drive button again to sign in with Google.')) return;
        if (D.isConnected()) { then(); return; }
        cfgDBusy = true; syncDrive(); cfgMsg('Opening Google sign-in...');
        D.connect(function (e) {
            cfgDBusy = false; syncDrive();
            if (e) { cfgMsg(e.message, true); return; }
            cfgMsg('Connected.');
            then();
        });
    }
    // ---- Drive status (dot on each gear, one line, auto switch, newer-backup card) ----
    var G_WORD = { off: 'Drive backup off', connecting: 'Drive backup connecting', connected: 'Drive backup connected', backedup: 'Drive backup saved', another: 'Drive backup running in another window',
        reconnect: 'Drive backup needs you to reconnect', paused: 'Drive backup paused for a game', error: 'Drive backup problem' };
    var G_MARK = { connected: '\u2713', backedup: '\u2713', error: '!', paused: '\u23F8', reconnect: '!', another: '\u2026', connecting: '\u2026', off: '' };
    function gdotLook(dt, phase) {   // not colour alone: a mark inside, a title and a spoken label
        dt.className = 'gdot ' + (phase === 'error' ? 'bad' : (phase === 'backedup' || phase === 'connected' ? 'ok' : (phase === 'off' ? 'off' : 'wait')));
        dt.textContent = G_MARK.hasOwnProperty(phase) ? G_MARK[phase] : '';
        dt.setAttribute('title', G_WORD[phase] || 'Drive backup');
        dt.setAttribute('aria-label', G_WORD[phase] || 'Drive backup');
        dt.setAttribute('role', 'img');
    }
    function cfgOnStatus(s) {
        var gd = d.querySelectorAll('.gearBtn .gdot'), i, line = $('cfgDLine'), A = w.FongGDriveAuto;
        for (i = 0; i < gd.length; i++) gdotLook(gd[i], s.phase);
        if (s.seq !== cfgDSeq) {
            cfgDSeq = s.seq;
            w.clearTimeout(cfgDFade);
            line.className = 'hint cfg-dline';
            line.textContent = s.text;
            if (s.text && !s.sticky) {
                cfgDFade = w.setTimeout(function () {
                    var calm = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    if (calm) { line.textContent = ''; return; }
                    line.className = 'hint cfg-dline fade';
                    cfgDFade = w.setTimeout(function () { line.textContent = ''; line.className = 'hint cfg-dline'; }, 500);
                }, 4000);
            }
        }
        $('cfgDAuto').checked = s.auto;
        $('cfgDReconnect').hidden = s.phase !== 'reconnect';
        var lt = A ? A.lastTimes() : [], mine = null;
        for (i = 0; i < lt.length; i++) if (lt[i].id === SAVE_ID) mine = lt[i];
        $('cfgDLast').textContent = mine ? 'Last auto backup of this game: ' + new Date(mine.time).toLocaleString() : '';
        var pr = null, ps = s.prompts;
        for (i = 0; i < ps.length; i++) if (ps[i].game === SAVE_ID) pr = ps[i];
        $('cfgDPrompt').hidden = !pr;
        if (pr) {
            $('cfgDPromptText').textContent = 'Drive has a newer save for ' + pr.name + '.';
            $('cfgDPromptTimes').textContent = 'Saved at: ' + (pr.driveTime ? new Date(pr.driveTime).toLocaleString() : 'unknown') + ' on Drive, ' + (pr.deviceTime ? new Date(pr.deviceTime).toLocaleString() + ' on this device. ' : 'nothing saved on this device. ') +
                (pr.later ? 'Decide later: auto backup for this game stays paused until you decide or the page closes.' : 'Auto backup for this game is paused until you decide.');
        }
    }
    function cfgDriveKeep() {
        var A = w.FongGDriveAuto;
        if (loadingSave || cfgDBusy || !A) return;
        if (!cfgUnlocked) { cfgNeedGate('cfgDKeep', 'Unlocked for this panel. Tap Keep this device again.'); return; }
        cfgDBusy = true; syncDrive(); cfgMsg('Saving this device to Drive...');
        A.keepDevice(SAVE_ID, function (e) {
            cfgDBusy = false; syncDrive();
            if (e) { cfgMsg(e.message, true); return; }
            cfgMsg('Drive now has this device\'s save. Auto backup is on again for this game.');
        });
    }
    function cfgDriveLoadNewer() {
        var A = w.FongGDriveAuto, G = w.FongGameSaves;
        if (loadingSave || cfgDBusy || !A) return;
        if (!cfgUnlocked) { cfgNeedGate('cfgDLoadNew', 'Unlocked for this panel. Tap Load again.'); return; }
        cfgDBusy = true; syncDrive(); cfgMsg('Getting the newer backup...');
        A.load(SAVE_ID, function (e, text, meta) {
            cfgDBusy = false; syncDrive();
            if (e) { cfgMsg(e.message, true); return; }
            cfgDisarm();
            cfgText = text; $('cfgText').readOnly = text.length > 5000;
            $('cfgText').value = text.length > 5000 ? text.substr(0, 5000) + '\n...' : text;
            var chk = G.importJSON(text, { mode: 'replace', dryRun: true, only: [SAVE_ID] });
            if (!chk.ok) { cfgMsg(chk.errors[0] || 'That backup cannot be used.', true); return; }
            cfgDMeta = meta;
            cfgMsg('Backup loaded. Choose Add missing or Replace my saves.');
        });
    }
    function cfgDriveBackup() {
        cfgDriveEnsure(function () {
            var D = w.FongGDrive;
            cfgDBusy = true; syncDrive(); cfgMsg('Backing up...');
            D.backupNow(SAVE_ID, function (e) {
                cfgDBusy = false; syncDrive();
                if (e) { cfgMsg(e.message, true); return; }
                $('cfgDLabel').value = '';
                cfgMsg('Saved a save point to Google Drive.');
            }, { label: D.cleanLabel($('cfgDLabel').value) });
        }, 'cfgDBackup');
    }
    function cfgDriveRestore() {
        cfgDriveEnsure(function () {
            var D = w.FongGDrive;
            cfgDBusy = true; syncDrive(); cfgMsg('Looking for backups...');
            D.list(function (e, items) {
                cfgDBusy = false; syncDrive();
                if (e) { cfgMsg(e.message, true); return; }
                var mine = [], i;
                for (i = 0; i < items.length; i++) if (items[i].scope === SAVE_ID || (items[i].scope === 'all' && items[i].type === 'manual')) mine.push(items[i]);
                cfgDList(mine);
                cfgMsg(mine.length ? 'Pick a backup. It loads into the box above so you can check it first.' : 'No backups of this game in Drive yet.');
            });
        }, 'cfgDRestore');
    }
    function cfgDriveLoad(it) {
        var D = w.FongGDrive, G = w.FongGameSaves;
        if (loadingSave || cfgDBusy) return;
        if (!cfgUnlocked) { cfgDList(null); cfgNeedGate('cfgDRestore', 'Unlocked for this panel. Tap Restore from Drive again.'); return; }
        cfgDBusy = true; syncDrive(); cfgMsg('Getting that backup...');
        D.restore(it.id, function (e, text) {
            cfgDBusy = false; syncDrive();
            if (e) { cfgMsg(e.message, true); return; }
            cfgDisarm();
            cfgText = text; $('cfgText').value = text.length > 5000 ? text.substr(0, 5000) + '\n...' : text;
            if (text.length > 5000) { $('cfgText').readOnly = true; } else { $('cfgText').readOnly = false; }
            var chk = G ? G.importJSON(text, { mode: 'merge', dryRun: true, only: [SAVE_ID] }) : { ok: false, errors: ['Loading saves is not available here.'] };
            var chk2 = G && !chk.ok ? G.importJSON(text, { mode: 'replace', dryRun: true, only: [SAVE_ID] }) : chk;
            if (!chk2.ok) { cfgMsg(chk2.errors[0] || 'That backup cannot be used.', true); return; }
            cfgDList(null); cfgDMeta = null;
            cfgMsg('Backup loaded. Choose Add missing or Replace my saves.');
        });
    }
    // ---------------------------------------------------------------- Changelog dialog (data: js/changelog.js)
    var clOpen = false, clFrom = null;
    function clFocusables() {
        var list = $('clOv').querySelectorAll('button, summary'), out = [], i;
        for (i = 0; i < list.length; i++) if (!list[i].disabled) out.push(list[i]);
        return out;
    }
    // A small friend: art if the child has it (all base friends always), otherwise a dark silhouette with no name
    function clFriend(id) {
        var ch = chOf(id), li = el('li', 'cl-fr'), have = !!ch && haveChar(ch), im;
        if (!ch) return null;
        im = el('img'); im.alt = ''; im.draggable = false; im.src = imgSrc(ch);
        if (!have) im.className = 'sil';
        li.appendChild(im);
        li.appendChild(el('span', 'cl-nm', have ? ch.name : '?'));
        if (have) li.appendChild(seasonBadge(ch));
        li.setAttribute('aria-label', have ? ch.name + ', ' + seasonText(ch) : 'A friend you have not found yet');
        return li;
    }
    function clFriends(ids) {
        var ul = el('ul', 'cl-friends'), i, li;
        for (i = 0; i < ids.length; i++) { li = clFriend(ids[i]); if (li) ul.appendChild(li); }
        return ul;
    }
    function renderChangelog() {
        var box = $('clBody'), CL = w.NightliteChangelog, i, j, r, sec, ul, ss, sd, sm, n, found;
        box.innerHTML = '';
        if (!CL) { box.appendChild(el('p', 'hint', 'No changelog in this build.')); return; }
        ss = CL.seasons();
        for (i = 0; i < ss.length; i++) {
            sd = el('details', 'cl-season');
            n = CL.seasonIds(ss[i]); found = 0;
            for (j = 0; j < n.length; j++) if (chOf(n[j]) && haveChar(chOf(n[j]))) found++;
            sm = el('summary', '', 'Season ' + ss[i] + ' friends (' + found + ' of ' + n.length + ' found)');
            sd.appendChild(sm);
            sd.appendChild(clFriends(n));
            box.appendChild(sd);
        }
        for (i = 0; i < CL.releases.length; i++) {
            r = CL.releases[i];
            sec = el('section', 'cl-rel');
            sec.appendChild(el('h3', '', 'v' + r.version + ' \u00B7 Season ' + r.season + ' \u00B7 ' + r.date));
            ul = el('ul', 'cl-notes');
            for (j = 0; j < r.notes.length; j++) ul.appendChild(el('li', '', r.notes[j]));
            sec.appendChild(ul);
            if (r.newCreatures.length) {
                sec.appendChild(el('p', 'cl-newl', 'New friends (' + r.newCreatures.length + ')'));
                sec.appendChild(clFriends(r.newCreatures));
            }
            box.appendChild(sec);
        }
    }
    function openChangelog(from) {
        if (clOpen) return;
        clFrom = from || d.activeElement;
        if (cfgOpen) { clFrom = cfgFrom; closeConfig(); }   // opened from Settings: close it, come back to where Settings was opened
        clOpen = true;
        renderChangelog();
        hideRest(true);
        d.body.className += ' cfg-lock';
        $('clOv').hidden = false;
        $('clBody').scrollTop = 0;
        $('clClose').focus();
    }
    function closeChangelog() {
        if (!clOpen) return;
        clOpen = false;
        $('clOv').hidden = true;
        hideRest(false);
        d.body.className = d.body.className.replace(/ ?cfg-lock/g, '');
        if (clFrom && clFrom.focus) { try { clFrom.focus(); } catch (e) {} }
    }
    function initChangelog() {
        var btns = d.querySelectorAll('[data-changelog]'), i;
        for (i = 0; i < btns.length; i++) (function (b) { b.onclick = function () { openChangelog(b); }; })(btns[i]);
        $('clClose').onclick = closeChangelog;
        $('clOv').addEventListener('click', function (e) { if (e.target === $('clOv')) closeChangelog(); });
        $('clOv').addEventListener('keydown', function (e) {       // Escape is handled at document level (onKey)
            if (e.key !== 'Tab') return;
            var f = clFocusables(), first = f[0], last = f[f.length - 1];
            if (e.shiftKey && (d.activeElement === first || !$('clOv').contains(d.activeElement))) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (d.activeElement === last || !$('clOv').contains(d.activeElement))) { e.preventDefault(); first.focus(); }
        });
    }
    function initConfig() {
        renderWhatsNew();
        var gears = d.querySelectorAll('.gearBtn'), i;
        for (i = 0; i < gears.length; i++) {
            (function (g) { g.onclick = function () { openConfig(g); }; })(gears[i]);
        }
        $('cfgVol').value = $('volRange').value;
        $('cfgVol').oninput = function () { setVolume(this.value); };
        $('cfgMute').onclick = function () { if (!loadingSave) setMuted(!S.muted); };
        $('cfgClose').onclick = closeConfig;
        $('cfgOv').addEventListener('click', function (e) { if (e.target === $('cfgOv')) closeConfig(); });
        $('cfgOv').addEventListener('keydown', function (e) {       // Escape is handled once, at document level (onKey)
            if (e.key !== 'Tab') return;
            var f = cfgFocusables(), first = f[0], last = f[f.length - 1];
            if (e.shiftKey && (d.activeElement === first || !$('cfgOv').contains(d.activeElement))) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (d.activeElement === last || !$('cfgOv').contains(d.activeElement))) { e.preventDefault(); first.focus(); }
        });
        $('cfgExport').onclick = cfgExport;
        $('cfgAdd').onclick = function () { cfgImport('merge'); };
        $('cfgReplace').onclick = function () { cfgImport('replace'); };
        $('cfgRestore').onclick = cfgRestore;
        $('cfgDBackup').onclick = cfgDriveBackup;
        if (w.FongGDriveAuto) {
            var A3 = w.FongGDriveAuto, gs = d.querySelectorAll('.gearBtn'), gi, dt;
            for (gi = 0; gi < gs.length; gi++) { dt = d.createElement('span'); gdotLook(dt, 'off'); gs[gi].appendChild(dt); }
            $('cfgDAuto').onchange = function () {
                if (!cfgUnlocked) { this.checked = A3.isAuto(); cfgNeedGate('cfgDAuto', 'Unlocked for this panel. Tap the Auto backup switch again.'); return; }
                A3.setAuto(this.checked);
                cfgMsg(this.checked ? 'Auto backup on. This page stays signed in until it is closed.' : 'Auto backup off. The sign-in ends when you close this panel.');
            };
            $('cfgDReconnect').onclick = function () { cfgDriveEnsure(function () { cfgMsg('Connected.'); }, 'cfgDReconnect'); };
            $('cfgDLoadNew').onclick = cfgDriveLoadNewer;
            $('cfgDKeep').onclick = cfgDriveKeep;
            $('cfgDNotNow').onclick = function () { A3.dismiss(SAVE_ID); };
            A3.onStatus(cfgOnStatus);
            cfgOnStatus(A3.getStatus());
        } else { $('cfgDAuto').disabled = true; }
        $('cfgDRestore').onclick = cfgDriveRestore;
        $('cfgUnlock').onclick = cfgUnlock;
        $('cfgAns').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cfgUnlock(); } });
        $('cfgText').oninput = function () { cfgText = this.value; cfgDMeta = null; cfgDisarm(); };   // the box always holds the whole text
        $('cfgFile').onchange = function () {
            var f = this.files && this.files[0];
            cfgDisarm(); cfgDMeta = null;
            if (!f) return;
            var lim = (w.FongGameSaves && w.FongGameSaves.MAX_CHARS) || 600000;
            if (f.size > lim) { cfgMsg('That file is too big.', true); return; }
            var fr = new w.FileReader();
            fr.onload = function () { cfgText = String(fr.result); $('cfgText').readOnly = false; $('cfgText').value = cfgText; cfgMsg('File loaded. Choose Add missing or Replace.'); };
            fr.onerror = function () { cfgMsg('Could not read that file.', true); };
            fr.readAsText(f);
        };
    }

    function showScreen(name) {
        var isWorld = !(name === 'doors' || name === 'collect' || name === 'pot' || name === 'check');
        S.screen = isWorld ? 'world' : name;
        $('screenDoors').hidden = (name !== 'doors');
        $('screenWorld').hidden = !isWorld;
        $('screenCollect').hidden = (name !== 'collect');
        $('screenPot').hidden = (name !== 'pot');
        $('screenCheck').hidden = (name !== 'check');
        d.body.className = isWorld ? 'screen-world world-' + name : 'screen-' + name;
        $('toast').className = 'toast';
        stopPreview();
        cancelDrag();
        w.scrollTo(0, 0);
    }
    // Show a world's look, stage and friends (doors, Load, shared links, coming back). Each world has its own stage:
    // switching to another world's stage stops the old voices and clears undo (the old stage stays in memory).
    // Same world: sound and history untouched. The caller starts the stage's voices. The tray chips never come here.
    function setWorldView(world) {
        S.world = world;
        S.view = world.id;
        if (L.isWorld(world.id) && S.slots !== S.stages[world.id]) {
            stopAllVoices(); history = []; S.slots = S.stages[world.id];
        }
        setBpm(firstFilled() && S.tempos[worldId()] ? S.tempos[worldId()] : world.bpm);      // a stage that already has creatures gets its own tempo back
        applyTheme(world.theme);
        buildGlow(world.glow ? world.glow.count : 12, world.glow ? world.glow.kind : '');
        $('worldTitle').textContent = world.short || world.label;
        $('screenWorld').setAttribute('aria-label', world.label);
        d.body.className = 'screen-world world-' + world.id;
        afterChange();
    }
    function startStage() {
        var i;
        if (ctx) for (i = 0; i < cap(); i++) if (S.slots[i]) startVoice(i);
    }
    function enterWorld(id) {
        var world = w.NightliteWorlds[id];
        if (!world) return;
        S.screen = 'world';
        showScreen(id);
        S.back = [];
        history = [];
        setWorldView(world);
        startStage();
    }
    function ensureCtxIfRunning() { return !!ctx; }
    function leaveWorld() {
        stopAllVoices();      // stage is kept, it restarts when you come back
        S.back = [];
        applyTheme(DOOR_THEME);
        buildGlow(10);
        showScreen('doors');
    }
    var DOOR_THEME = { bg1: '#1a2447', bg2: '#0a1026', panel: '#1b2c52', text: '#eef3ff', accent: '#f2d57e', slot: '#243a66' };

    // ---------------------------------------------------------------- keyboard
    function onKey(e) {
        if (pfOpen) { if (e.key === 'Escape') closePortrait(); return; }     // the portrait dialog: Escape closes it (arrows are handled in the dialog)
        if (clOpen) { if (e.key === 'Escape') closeChangelog(); return; }   // the Changelog dialog: Escape closes it
        if (cfgOpen) { if (e.key === 'Escape') closeConfig(); return; }   // overlay open: Escape closes it, nothing else runs
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        var k = e.key, tag = d.activeElement ? d.activeElement.tagName : '';
        if (tag === 'INPUT' && k !== 'Escape') return;
        if (S.screen === 'collect' || S.screen === 'pot' || S.screen === 'check') { if (k === 'Escape') goBack(); return; }
        if (S.screen !== 'world') return;
        var lk = k.toLowerCase(), n;
        if (k === 'Escape') leaveWorld();
        else if (lk === 'm') setMuted(!S.muted);
        else if (lk === 'z') undo();
        else if (lk === 'r') clearAll();
        else if (lk === 's') saveMix();
        else if (lk === 'l') loadMix();
        else if (k >= '1' && k <= '6') {
            n = parseInt(k, 10) - 1;
            var vl = viewList();
            if (vl[n]) tileAction(vl[n]);
        }
    }

    // ---------------------------------------------------------------- screens: Collection and Mixing pot
    function openScreen(name) {
        var from = S.screen;
        if (from === name) return;
        if (from === 'collect') S.reveal = null;
        S.back.push(from);
        if (from === 'world') stopAllVoices();      // like leaving a world: the stage is kept, the sound pauses
        if (from === 'world' || from === 'doors') { applyTheme(DOOR_THEME); buildGlow(10); }
        showScreen(name);
        if (name === 'collect') renderCollect(); else if (name === 'check') renderCheck(); else renderPot();
    }
    function resumeWorld() {
        showScreen(S.world.id);
        setWorldView(S.world);
        startStage();
    }
    function goBack() {
        var to = S.back.pop() || 'doors';
        S.reveal = null;
        if (to === 'world') { resumeWorld(); return; }
        if (to === 'doors') { showScreen('doors'); return; }
        showScreen(to);
        if (to === 'collect') renderCollect(); else if (to === 'check') renderCheck(); else renderPot();
    }
    function doAct(act, btn) {
        if (act === 'wish') { wish(btn); if (S.screen === 'collect') renderNest(); }
        else if (act === 'collect') openScreen('collect');
        else if (act === 'pot') openScreen('pot');
        else if (act === 'check') openScreen('check');
        else if (act === 'cheers') { if (w.FongCheer) w.FongCheer.openSettings(); }
    }

    function burst(host) {
        var b = el('span', 'burst'), i, p, a, r;
        for (i = 0; i < 14; i++) {
            p = el('i');
            a = (i / 14) * 6.2832; r = 50 + (i % 3) * 22;
            p.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
            p.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
            p.style.animationDelay = ((i % 4) * 0.05) + 's';
            b.appendChild(p);
        }
        host.appendChild(b);
        w.setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 1700);
    }

    // ---- Mixing pot: pick 2 to 5 friends (base friends or blends you own), tap Mix. Friends are never used up.
    function baseChars() {
        var out = [], i, j, wd;
        for (i = 0; i < WORLD_ORDER.length; i++) {
            wd = w.NightliteWorlds[WORLD_ORDER[i]];
            for (j = 0; j < wd.chars.length; j++) out.push(wd.chars[j]);
        }
        return out;
    }
    function potIds() {
        var out = [], i;
        for (i = 0; i < POT_SLOTS; i++) if (S.pot[i]) out.push(S.pot[i]);
        return out;
    }
    function setPot(ids) {
        var i;
        S.pot = [];
        for (i = 0; i < POT_SLOTS; i++) S.pot.push(ids[i] || null);
    }
    function potSlot(idx) {
        var id = S.pot[idx], b = $('potS' + idx), ch = id ? charById[id] : null;
        b.innerHTML = '';
        b.className = 'pslot' + (ch ? ' has' : '');
        if (ch) {
            var im = el('img'); im.src = imgSrc(ch); im.alt = ch.name; im.draggable = false;
            b.appendChild(im);
            b.setAttribute('aria-label', 'Spot ' + (idx + 1) + ': ' + ch.name + '. Tap to take out.');
        } else {
            b.appendChild(el('span', 'q', '?'));
            b.setAttribute('aria-label', 'Spot ' + (idx + 1) + ', empty');
        }
    }
    function potOut(blend, isNew, isRare) {
        var o = $('potOut');
        o.innerHTML = '';
        o.className = 'pslot bowl';
        if (blend) {
            var im = el('img'); im.src = imgSrc(isRare ? charById[R.rareId(blend.id)] : blend); im.alt = blend.name;
            o.appendChild(im);
            if (isRare) o.appendChild(el('span', 'rstar', '★'));
            void o.offsetWidth;
            o.classList.add('made');
            burst(o);
        } else {
            o.appendChild(el('span', 'q', '?'));
        }
    }
    function potMsg(t) { $('potMsg').textContent = t; }
    function hintText(h) {
        if (!h) return '';
        if (h.kind === 'almost') return 'Almost! Add ' + h.n + ' more friend' + (h.n === 1 ? '' : 's') + '.';
        return 'That is a lot of friends. Try fewer.';
    }
    // The pot tray: the 12 base friends, then the blends you own
    function potChoices() {
        var list = baseChars(), bl = blendList(), i;
        for (i = 0; i < bl.length; i++) if (S.owned[bl[i].id]) list.push(bl[i]);
        return list;
    }
    function renderPot() {
        var box = $('potTiles'), list = potChoices(), i, n = potIds().length;
        for (i = 0; i < POT_SLOTS; i++) potSlot(i);
        $('mixBtn').disabled = n < R.MIN;
        syncRareBtn();
        box.innerHTML = '';
        for (i = 0; i < list.length; i++) {
            (function (ch) {
                var on = S.pot.indexOf(ch.id) >= 0;
                var b = el('button', 'ptile' + (on ? ' picked' : '') + (ch.isBlend ? ' blendtile' : ''));
                b.type = 'button';
                b.id = 'ptile-' + ch.id;
                var im = el('img'); im.src = imgSrc(ch); im.alt = ''; im.draggable = false;
                b.appendChild(im);
                b.appendChild(el('span', 'nm', ch.name));
                if (S.rares[R.rareId(ch.id)]) b.appendChild(el('span', 'rstar', '★'));     // you have the rare version of this friend
                b.appendChild(seasonBadge(ch));
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.setAttribute('aria-label', ch.name + ', ' + seasonText(ch) + (on ? ', in the pot. Tap to take out.' : '. Tap to put in the pot.'));
                b.onclick = function () { potPick(ch.id); };
                box.appendChild(b);
            })(list[i]);
        }
        renderSuggest();
    }
    function potPick(id) {
        var k = S.pot.indexOf(id), ids;
        if (k >= 0) S.pot[k] = null;
        else {
            ids = potIds();
            if (ids.length >= POT_SLOTS) { ids.shift(); ids.push(id); setPot(ids); }     // full: the oldest friend steps out
            else S.pot[S.pot.indexOf(null)] = id;
        }
        potOut(null);
        potStatus();
        renderPot();
    }
    // The message under the pot: ready, closeness hint, or what to do next
    function potStatus() {
        var ids = potIds(), h;
        if (ids.length < R.MIN) { potMsg(ids.length ? 'Pick one more friend.' : 'Nothing is used up. Try 2 to 5 friends!'); return; }
        if (model.match(ids)) { potMsg('Ready. Tap Mix!'); return; }
        h = model.hint(ids, S.owned, S.found);
        potMsg(h ? hintText(h) : 'Not sure about that group. Try Mix and see.');
    }
    function mixPot() {
        var ids = potIds(), id, blend, isNew, key, rare = false, newRare = false, h;
        if (ids.length < R.MIN) { potMsg('Pick at least 2 friends first. They always stay with you.'); return; }
        ensureCtx();
        id = model.match(ids);
        if (!id) {
            var o = $('potOut');
            o.classList.remove('nope'); void o.offsetWidth; o.classList.add('nope');
            h = model.hint(ids, S.owned, S.found);
            setPot([]);             // v0.9.0: the pot empties after every mix, a match or not, so the next try starts clean
            S.showSuggest = false;
            renderPot();
            potMsg('Not this time. Nothing was lost, the pot is empty again.' + (h ? ' Tip for those friends: ' + hintText(h) : ' Try another group!'));
            chime([76, 74]);
            return;
        }
        key = R.keyOf(ids);
        blend = blendById[id];
        isNew = !S.owned[id];
        S.owned[id] = true;
        grantLevel1(id);            // the pot is the sure way in: it gives the plain look (level 1). Eggs bring the other looks
        S.found[key] = true;
        rare = R.roll(w.Math.random, S.rareOn);
        if (rare && !S.rares[R.rareId(id)]) { S.rares[R.rareId(id)] = true; newRare = true; }
        saveProgress();
        S.showSuggest = false;
        setPot([]);                 // the pot empties, ready for the next mix. The made friend stays in the bowl until you pick again.
        renderPot();
        potOut(blend, isNew, rare);
        if ((isNew || newRare) && w.FongCheer) w.FongCheer.cheer('big');
        chime(rare ? [84, 88, 91, 96, 100, 103] : [84, 88, 91, 96]);
        potMsg((rare ? 'A shimmering RARE ' + blend.name + ' appeared! ' : '') +
               (isNew ? 'You made ' + blend.name + '! It joined your Collection.' : 'You made ' + blend.name + ' again. It is already in your Collection.') + ' The pot is empty for your next mix.');
    }
    // Empty pot button (v0.9.0): takes every friend out and clears the bowl. Friends are never used up, so nothing is lost.
    function resetPot() {
        setPot([]);
        S.showSuggest = false;
        potOut(null);
        renderPot();
        potMsg('The pot is empty. Pick 2 to 5 friends!');
    }
    function stageIds() {
        var ids = [], i;
        for (i = 0; i < cap(); i++) if (S.slots[i] && haveChar(chOf(S.slots[i]))) ids.push(S.slots[i]);
        return ids;
    }
    // Match my stage: fill the pot from the friends standing on the stage
    function matchStage() {
        var ids = stageIds(), picked;
        if (!ids.length) { potMsg('The stage is empty. Put friends on a stage first, or pick from below.'); return; }
        picked = model.fromStage(ids, S.owned, S.found);
        if (!picked.length) { potMsg('Those friends cannot go in the pot. Pick from below.'); return; }
        setPot(picked);
        potOut(null);
        S.showSuggest = false;
        renderPot();
        if (picked.length < R.MIN) potMsg('Only one friend is on the stage. Pick one more.'); else potStatus();
    }
    // What can I make?: big cards for recipes made of what is on the stage (or containing your picks)
    function showSuggestions() {
        S.showSuggest = true;
        renderSuggest();
        var box = $('potSuggest');
        if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    }
    function renderSuggest() {
        var box = $('potSuggest'), i, list;
        box.innerHTML = '';
        if (!S.showSuggest) { box.hidden = true; return; }
        S.suggest = list = model.suggest(stageIds(), potIds(), S.owned, S.found, 12);
        box.hidden = false;
        if (!list.length) {
            box.appendChild(el('p', 'hint', potIds().length ? 'No ideas for those friends yet. Try adding or taking out a friend.' : 'No ideas yet. Put 2 or more friends on the stage, or pick some from below.'));
            return;
        }
        for (i = 0; i < list.length; i++) {
            (function (rec) {
                var done = !!S.found[rec.key], blend = blendById[rec.id], b = el('button', 'scard' + (done ? ' known' : ' unknown')), row = el('span', 'srow'), j, f;
                b.type = 'button';
                for (j = 0; j < rec.ing.length; j++) {
                    f = el('img'); f.src = imgSrc(charById[rec.ing[j]]); f.alt = ''; f.draggable = false;
                    row.appendChild(f);
                }
                row.appendChild(el('span', 'sop', '='));
                if (done) { f = el('img'); f.src = imgSrc(blend); f.alt = ''; f.draggable = false; row.appendChild(f); }
                else row.appendChild(el('span', 'sq', '?'));
                b.appendChild(row);
                b.appendChild(el('span', 'sname', done ? blend.name : (blend.clue || 'These friends sing well together.')));
                b.setAttribute('aria-label', done ? blend.name + '. Tap to put the friends in the pot.' : 'A new friend to find. ' + (blend.clue || '') + ' Tap to put the friends in the pot.');
                b.onclick = function () {
                    setPot(rec.ing);
                    potOut(null);
                    S.showSuggest = false;
                    renderPot();
                    potMsg('Ready. Tap Mix!');
                };
                box.appendChild(b);
            })(list[i]);
        }
    }
    function syncRareBtn() {
        var b = $('rareBtn');
        b.querySelector('.lbl').textContent = 'Rare friends: ' + (S.rareOn ? 'On' : 'Off');
        b.setAttribute('aria-pressed', S.rareOn ? 'true' : 'false');
        b.className = 'btn wide' + (S.rareOn ? ' on' : '');
    }
    function toggleRare() {
        S.rareOn = !S.rareOn;
        if (!loadingSave) store(RARE_KEY, S.rareOn ? '1' : '0');
        syncRareBtn();
        potMsg(S.rareOn ? 'Rare friends are on. A shimmering one might show up!' : 'Rare friends are off. No shimmer surprises.');
    }

    // ---- Collection: nest, Discovery book, blends you own
    // The nest holds one egg at a time. An egg costs EGG_COST sparks. It hatches by itself after about HATCH_SECS
    // seconds while the game is open and visible, and every tap on it warms it up (a few seconds sooner, by tap grade). Waiting is optional.
    function unownedBlends() {
        var out = [], i, bl = blendList();
        for (i = 0; i < bl.length; i++) if (!S.owned[bl[i].id]) out.push(bl[i]);
        return out;
    }
    var EGG_PATH = 'M50 8 C78 8 90 54 90 78 C90 100 72 114 50 114 C28 114 10 100 10 78 C10 54 22 8 50 8Z';
    function eggLook() { return S.nest && S.nest.kind ? S.nest : { kind: 'plain', color: 0, pattern: 0 }; }
    // The egg picture. look = { kind, color, pattern }: plain (random color), spots (pattern), sparkle, rainbow, golden.
    var eggUid = 0;
    function eggSvg(warm, emptyNest, look) {
        var uid = 'e' + (++eggUid), s = '<svg viewBox="0 0 100 132" aria-hidden="true" focusable="false">' +
            '<defs><clipPath id="' + uid + 'c"><path d="' + EGG_PATH + '"/></clipPath>' +
            '<linearGradient id="' + uid + 'r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a8a"/><stop offset="0.2" stop-color="#ffc872"/><stop offset="0.4" stop-color="#fff29a"/><stop offset="0.6" stop-color="#8fe0a0"/><stop offset="0.8" stop-color="#7fb8ff"/><stop offset="1" stop-color="#c79bff"/></linearGradient>' +
            '<linearGradient id="' + uid + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#f2b73c"/><stop offset="1" stop-color="#fff0a0"/></linearGradient></defs>' +
            '<ellipse cx="50" cy="116" rx="46" ry="13" fill="#7a5a3a"/><path d="M8 114 Q50 136 92 114" fill="none" stroke="#a98458" stroke-width="5" stroke-linecap="round"/>' +
            '<path d="M14 108 Q30 120 50 120 Q72 120 88 106" fill="none" stroke="#c9a672" stroke-width="3" stroke-linecap="round"/>';
        var E = w.NightliteEggs, k, fill, pat = '', i, glow;
        if (emptyNest) return s.replace('viewBox="0 0 100 132"', 'viewBox="0 96 100 40"') + '</svg>';
        look = look || eggLook();
        k = look.kind || 'plain';
        fill = k === 'rainbow' ? 'url(#' + uid + 'r)' : (k === 'golden' ? 'url(#' + uid + 'g)' : E.EGG_COLORS[look.color % E.EGG_COLORS.length]);
        glow = (k === 'golden' ? '#ffe27a' : (k === 'rainbow' ? '#e8d8ff' : '#ffe9a0'));
        if (warm > 0.1) s += '<ellipse cx="50" cy="66" rx="' + (42 + warm * 14) + '" ry="' + (52 + warm * 14) + '" fill="' + glow + '" opacity="' + (0.18 + warm * 0.5).toFixed(2) + '"/>';
        s += '<path d="' + EGG_PATH + '" fill="' + fill + '" stroke="' + (k === 'golden' ? '#c98f1e' : '#d9b98a') + '" stroke-width="3"/>';
        if (k === 'plain') {
            pat = '<circle cx="34" cy="62" r="6" fill="#c9b6f2"/><circle cx="64" cy="48" r="5" fill="#f4b6cc"/><circle cx="58" cy="86" r="7" fill="#a8dcc4"/><circle cx="30" cy="92" r="4" fill="#f4b6cc"/><circle cx="72" cy="72" r="3.5" fill="#c9b6f2"/>';
        } else if (k === 'spots') {
            if (look.pattern % 3 === 0) pat = '<circle cx="34" cy="48" r="8" fill="#e58aa8"/><circle cx="66" cy="42" r="6" fill="#7a9ae0"/><circle cx="58" cy="70" r="9" fill="#e58aa8"/><circle cx="30" cy="84" r="7" fill="#7a9ae0"/><circle cx="68" cy="96" r="6" fill="#e58aa8"/>';
            else if (look.pattern % 3 === 1) pat = '<rect x="0" y="38" width="100" height="10" fill="#7a9ae0" opacity="0.7"/><rect x="0" y="62" width="100" height="10" fill="#e58aa8" opacity="0.7"/><rect x="0" y="86" width="100" height="10" fill="#7a9ae0" opacity="0.7"/>';
            else pat = '<polyline points="0,50 14,38 28,50 42,38 56,50 70,38 84,50 100,38" fill="none" stroke="#e58aa8" stroke-width="6"/><polyline points="0,80 14,68 28,80 42,68 56,80 70,68 84,80 100,68" fill="none" stroke="#7a9ae0" stroke-width="6"/>';
        } else if (k === 'sparkle') {
            pat = '<circle cx="36" cy="64" r="4" fill="#c9b6f2"/><circle cx="62" cy="88" r="4" fill="#f4b6cc"/>';
            for (i = 0; i < 5; i++) {
                var sx = [30, 66, 50, 74, 36][i], sy = [40, 52, 74, 90, 96][i], sr = [8, 6, 9, 5, 6][i];
                pat += '<path d="M' + sx + ' ' + (sy - sr) + ' L' + (sx + sr * 0.3) + ' ' + (sy - sr * 0.3) + ' L' + (sx + sr) + ' ' + sy + ' L' + (sx + sr * 0.3) + ' ' + (sy + sr * 0.3) + ' L' + sx + ' ' + (sy + sr) + ' L' + (sx - sr * 0.3) + ' ' + (sy + sr * 0.3) + ' L' + (sx - sr) + ' ' + sy + ' L' + (sx - sr * 0.3) + ' ' + (sy - sr * 0.3) + 'Z" fill="#fffbe0" stroke="#f2b73c" stroke-width="1"/>';
            }
        } else if (k === 'golden') {
            pat = '<path d="M20 70 Q50 50 80 70" fill="none" stroke="#fff6c8" stroke-width="3" opacity="0.8"/><path d="M18 90 Q50 72 82 90" fill="none" stroke="#fff6c8" stroke-width="3" opacity="0.6"/>';
        }
        if (pat) s += '<g clip-path="url(#' + uid + 'c)">' + pat + '</g>';
        s += '<ellipse cx="38" cy="36" rx="7" ry="11" fill="#fff" opacity="0.5" transform="rotate(18 38 36)"/>';
        if (warm > 0.35) s += '<path d="M30 62 L40 70 L46 60 L54 72 L62 62 L70 70" fill="none" stroke="#b8905c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
        if (warm > 0.65) s += '<path d="M40 70 L38 82 M54 72 L58 84" stroke="#b8905c" stroke-width="2.2" stroke-linecap="round"/>';
        return s + '</svg>';
    }
    function nestWarmth() { return S.nest ? Math.max(0, Math.min(1, 1 - S.nest.left / HATCH_SECS)) : 0; }
    function nestText() {
        var n = Math.max(1, Math.ceil(S.nest.left));
        return S.hatching ? 'It is hatching!' : 'Tap the egg to warm it and it hatches sooner. Or just wait, about ' + n + ' second' + (n === 1 ? '' : 's') + '.';
    }
    function updateNestLive() {
        if (S.screen !== 'collect' || !S.nest) return;
        var f = $('nestFill'), t = $('nestText');
        if (f) f.style.width = Math.round(nestWarmth() * 100) + '%';
        if (t) t.textContent = nestText();
    }
    // "Sparkle egg: +12% luck" and the luck banked from repeats
    function luckLine(hasEgg) {
        var k = hasEgg && S.nest ? E.kindById(S.nest.kind) : null, parts = [], p;
        if (k && k.boost > 0) parts.push(k.name + ': +' + pct(k.boost) + '% luck');
        if (S.luck > 0) parts.push('Banked luck: +' + pct(S.luck) + '%');
        p = el('p', 'luckline', parts.join('. ') || '');
        p.hidden = !parts.length;
        return p;
    }
    function renderNest() {
        var box = $('nestBox'), r, e, m, f, b, first;
        box.innerHTML = '';
        if (S.reveal) {
            r = el('div', 'reveal');
            r.id = 'nestReveal';
            first = !S.reveal.shown;
            S.reveal.shown = true;
            if (S.reveal.id) {
                var rc = S.reveal.rare ? charById[R.rareId(S.reveal.id)] : charById[S.reveal.id], bc = charById[S.reveal.id], rn = bc.name, tr = S.reveal.tier || 1, pips = el('span', 'pips', '');
                var im = el('img'), pic = el('div', 'revpic'), card = el('div', 'namecard'), k, tw;
                im.src = imgSrc(rc, S.reveal.rare ? 0 : S.reveal.level); im.alt = '';
                r.className = 'reveal t' + tr + (S.reveal.rare ? ' rare' : '') + (first ? (S.reveal.isNew || S.reveal.rare ? ' newfx' : ' repeatfx') : '');
                for (k = 0; k < 4; k++) { tw = el('span', 'tw tw' + k, '\u2726'); tw.setAttribute('aria-hidden', 'true'); pic.appendChild(tw); }
                pic.appendChild(im);
                r.appendChild(pic);
                if (S.reveal.isNew || S.reveal.rare) card.appendChild(el('span', 'ribbon', S.reveal.rare ? '\u2605 Shimmering friend!' : 'New friend!'));
                card.appendChild(el('span', 'cname', rn));
                var meta = el('span', 'cmeta');
                meta.appendChild(seasonBadge(bc));
                pips.textContent = new Array(tr + 1).join('\u25CF');
                pips.style.color = E.TIER_COLORS[tr - 1];
                pips.setAttribute('aria-label', E.TIER_NAMES[tr - 1] + ' friend');
                meta.appendChild(pips);
                card.appendChild(meta);
                r.appendChild(card);
                r.appendChild(el('span', 'msg', (S.reveal.rare ? '\u2605 A shimmering ' + rn + '!' : (S.reveal.isNew ? 'You hatched ' + rn + '!' : (S.reveal.newLevel ? rn + ' again, with a new look!' : 'It is ' + rn + ' again!')))));
                if (S.reveal.refund) {
                    r.appendChild(el('span', 'sold', 'Repeat sold: +' + pct(S.reveal.sold) + '% luck for your next egg'));
                    r.appendChild(el('span', 'hint', 'Your ' + EGG_COST + ' sparks fly back to the jar. Try another egg!'));
                } else r.appendChild(el('span', 'hint', S.reveal.rare && !S.reveal.isNew ? 'A new shimmering twin for your Collection.' : 'Find it under Blends on any stage.'));
                if (S.reveal.newLevel) r.appendChild(el('span', 'hint lvlnote', 'New look unlocked: ' + E.TIER_NAMES[S.reveal.level - 1] + '. Open ' + rn + ' in your Collection to see it.'));
                if (S.reveal.used > 0) r.appendChild(el('span', 'hint', 'That egg had +' + pct(S.reveal.used) + '% luck.'));
            } else {
                r.appendChild(el('span', 'msg', 'Twinkle! You already have every blend, so your sparks came back.'));
            }
            box.appendChild(r);
            if (S.reveal.id && first && (S.reveal.isNew || S.reveal.rare)) { burst(r); w.setTimeout(function () { burst(r); }, 280); }
        }
        if (S.nest) {
            e = el('button', 'egg warm');
            e.type = 'button'; e.id = 'eggBtn';
            e.innerHTML = eggSvg(nestWarmth());
            e.setAttribute('aria-label', 'Warm the egg');
            e.onclick = warmEgg;
            box.appendChild(e);
            m = el('div', 'meter'); f = el('div', 'fill'); f.id = 'nestFill';
            f.style.width = Math.round(nestWarmth() * 100) + '%';
            m.appendChild(f);
            box.appendChild(m);
            var t = el('p', 'hint', nestText()); t.id = 'nestText';
            box.appendChild(t);
            box.appendChild(luckLine(true));
        } else {
            e = el('div', 'egg empty');
            e.innerHTML = eggSvg(0, true);
            box.appendChild(e);
            b = el('button', 'btn primary wide' + (S.sparks < EGG_COST ? ' soft' : ''));
            b.type = 'button'; b.id = 'eggGet';
            b.appendChild(el('span', 'ico', '\uD83E\uDD5A'));
            var lb = el('span', 'lbl', 'Egg (' + EGG_COST + ' ');
            lb.appendChild(el('span', 'sico', '')); lb.appendChild(el('span', '', ')'));
            b.appendChild(lb);
            b.setAttribute('aria-label', 'Get an egg for ' + EGG_COST + ' sparks');
            b.onclick = getEgg;
            box.appendChild(b);
            box.appendChild(luckLine(false));
            box.appendChild(el('p', 'hint', S.sparks < EGG_COST ? 'An egg costs ' + EGG_COST + ' sparks. Wish on a star for more, it is free.' : 'Put an egg in the nest. Eggs can hatch a shimmering rare, and a repeat gives your sparks back.'));
        }
    }
    function getEgg() {
        if (S.nest) return;
        if (S.sparks < EGG_COST) { toast('An egg costs ' + EGG_COST + ' sparks. Wish on a star for more, it is free!'); return; }
        ensureCtx();
        S.reveal = null;
        S.sparks -= EGG_COST;
        S.nest = { left: HATCH_SECS };
        var look = E.rollEgg(w.Math.random);
        S.nest.kind = look.kind; S.nest.color = look.color; S.nest.pattern = look.pattern;
        S.eggsSeen[look.kind] = true;
        nestSaveAcc = 0;
        chime([72, 76]);
        updateSparkUI(); saveProgress(); renderNest();
    }
    // Screen reader announcement (polite live region next to the nest)
    function announce(text) {
        var n = $('nestLive');
        if (n) { n.textContent = ''; w.setTimeout(function () { n.textContent = text; }, 30); }
    }
    var TAP_NOTES = { nice: [72], good: [76, 79], great: [79, 83, 86], perfect: [84, 88, 91, 96, 100, 103] };
    var TAP_BURST = { nice: 6, good: 8, great: 12, perfect: 18 };
    // The floating label, sound and look of one tap, all by grade
    function tapFx(g, host) {
        var box = $('nestBox'), lab = el('span', 'tapfx g-' + g.id, g.label);
        lab.setAttribute('aria-hidden', 'true');
        if (box) {
            box.appendChild(lab);
            w.setTimeout(function () { if (lab.parentNode) lab.parentNode.removeChild(lab); }, 1300);
        }
        var bump = Math.round(nestWarmth() * 12);
        chime(g.id === 'perfect' ? TAP_NOTES.perfect : TAP_NOTES[g.id].map(function (n) { return n + bump; }));
        if (host) miniBurst(host, TAP_BURST[g.id], g.id);
    }
    function warmEgg() {
        var g, e;
        if (!S.nest || S.hatching) return;
        ensureCtx();
        g = E.rollTap(w.Math.random);
        e = $('eggBtn');
        if (e) { e.classList.remove('tapped', 'tap-nice', 'tap-good', 'tap-great', 'tap-perfect'); void e.offsetWidth; e.classList.add('tapped', 'tap-' + g.id); }
        tapFx(g, e);
        if (g.instant) {
            S.nest.left = 0;
            announce('Perfect! The egg hatches right now.');
            startHatch(true);
            return;
        }
        S.nest.left = Math.max(0, S.nest.left - g.shave);
        announce(g.label.replace('!', '') + '. ' + g.shave + ' seconds sooner.');
        if (S.nest.left <= 0) { startHatch(true); return; }
        if (e) {
            var cls = e.className;
            e.innerHTML = eggSvg(nestWarmth());
            e.className = cls;
        }
        updateNestLive();
        saveProgress();
    }
    // A few sparkles from the egg on every warm tap
    function miniBurst(host, n, grade) {
        var b = el('span', 'burst small' + (grade ? ' g-' + grade : '')), i, p, a;
        n = n || 6;
        for (i = 0; i < n; i++) {
            p = el('i');
            a = (i / n) * 6.2832 + w.Math.random();
            p.style.setProperty('--dx', Math.round(Math.cos(a) * 46) + 'px');
            p.style.setProperty('--dy', Math.round(Math.sin(a) * 46 - 10) + 'px');
            b.appendChild(p);
        }
        host.appendChild(b);
        w.setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 800);
    }
    // Hatching: the egg shakes and glows, splits in two, sparkles fly, then the new friend is revealed.
    // Away from the Collection screen (or when it cannot be shown) it just hatches.
    function startHatch(quiet) {
        var e = S.screen === 'collect' ? $('eggBtn') : null, box;
        if (S.hatching || !S.nest) return;
        if (!e) { hatch(); return; }
        S.hatching = true;
        S.nest.left = 0;
        saveProgress();
        e.innerHTML = eggSvg(1, false, eggLook());
        e.className = 'egg hatching';
        e.disabled = true;
        if (!quiet) chime([76, 79, 83]);
        w.setTimeout(function () {
            box = $('nestBox');
            if (S.screen === 'collect' && box && $('eggBtn') === e) {
                var top = el('span', 'shell top'), bot = el('span', 'shell bot');
                top.innerHTML = eggSvg(1); bot.innerHTML = eggSvg(1);
                e.innerHTML = '';
                e.className = 'egg split';
                e.appendChild(top); e.appendChild(bot);
                burst(e);
            }
        }, Math.round(HATCH_ANIM_MS * 0.6));
        w.setTimeout(hatch, HATCH_ANIM_MS);
    }
    function reducedMotion() { try { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    // A repeat is sold for sparks: the friend dissolves, a star flies to the sparks counter, the counter ticks up and pulses.
    // The sparks are already added in S.sparks. S.sparkHold only holds the SHOWN number back until the star lands.
    function releaseHold() {
        var step;
        S.sparkHold = Math.max(0, S.sparkHold);
        step = function () {
            if (S.sparkHold <= 0) { updateSparkUI(); return; }
            S.sparkHold--;
            updateSparkUI(); pulseSparks();
            chime([96 + (EGG_COST - S.sparkHold) * 2]);
            w.setTimeout(step, 150);
        };
        step();
    }
    function playSparkReturn() {
        var rv = $('nestReveal'), img = rv ? rv.querySelector('.revpic img') : null, pill = $('screenCollect').querySelector('.sparkpill'), star, a, b, dx, dy;
        if (!rv || !pill || reducedMotion()) { S.sparkHold = 0; updateSparkUI(); pulseSparks(); return; }
        a = (img || rv).getBoundingClientRect();
        b = pill.getBoundingClientRect();
        w.setTimeout(function () {
            if (img) img.classList.add('dissolve');
            star = el('span', 'sico flystar', '');
            star.setAttribute('aria-hidden', 'true');
            star.style.left = Math.round(a.left + a.width / 2 - 16) + 'px';
            star.style.top = Math.round(a.top + a.height / 2 - 16) + 'px';
            d.body.appendChild(star);
            w.setTimeout(function () {
                var pb = pill.getBoundingClientRect();
                dx = Math.round(pb.left + pb.width / 2 - (a.left + a.width / 2)); dy = Math.round(pb.top + pb.height / 2 - (a.top + a.height / 2));
                star.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(0.7) rotate(300deg)';
                star.className += ' go';
            }, 650);
            w.setTimeout(function () { if (star.parentNode) star.parentNode.removeChild(star); releaseHold(); }, 650 + 800);
        }, 900);
    }
    function tierOfId(id) { return E.tierOf(id, w.NightliteTiers); }
    function pct(v) { return String(Math.round(v * 10) / 10); }
    // The egg rolls a tier first (see js/eggs.js), then a blend of that tier. A repeat is "sold": the sparks come back and it
    // banks luck (more for a rarer tier) that the next egg spends.
    function hatch() {
        var bl = blendList(), pick, rare = false, newRare = false, refund = false, i, items = [], look = S.nest, boost, used, sold = 0, kind, draw;
        if (!S.nest) { S.hatching = false; return; }       // nothing in the nest (already hatched): never roll a free friend
        var fx = S.screen === 'collect' && !reducedMotion();
        S.nest = null;
        S.hatching = false;
        if (!bl.length) {
            S.sparks = Math.min(SPARK_CAP, S.sparks + EGG_COST);
            S.reveal = { id: null };
            if (fx) S.sparkHold = EGG_COST;
        } else {
            kind = E.kindById(look && look.kind);
            boost = kind.boost;
            used = Math.min(E.LUCK_CAP, S.luck + boost);
            for (i = 0; i < bl.length; i++) items.push({ id: bl[i].id, tier: tierOfId(bl[i].id), owned: !!S.owned[bl[i].id] });
            pick = E.rollBlend(w.Math.random, items, S.luck, boost);
            S.luck = 0;                                       // the luck was spent on this egg
            S.owned[pick.id] = true;
            // One draw from THIS creature's ticket bag decides its look (rarity level). A level it did not have is unlocked, a level
            // it already had is a duplicate. No lower levels are given for free.
            draw = DR.pickTier(RAR_STRATEGY, rarOf(pick.id) || DR.newState(RAR_STRATEGY), w.Math.random);
            S.rar[pick.id] = draw.state;
            rare = R.roll(w.Math.random, S.rareOn);
            if (rare && !S.rares[R.rareId(pick.id)]) { S.rares[R.rareId(pick.id)] = true; newRare = true; }
            refund = !pick.isNew && !newRare && !draw.fresh.length;
            if (refund) { S.sparks = Math.min(SPARK_CAP, S.sparks + EGG_COST); sold = E.sellLuck(pick.tier); S.luck = E.addLuck(0, sold); if (fx) S.sparkHold = EGG_COST; }
            S.reveal = { id: pick.id, rare: rare, isNew: pick.isNew, refund: refund, tier: pick.tier, sold: sold, used: used, level: draw.tier, newLevel: draw.fresh.length > 0 };
            toast(refund ? 'Same friend again, ' + charById[pick.id].name + '. Sparks back and +' + pct(sold) + '% luck!' : 'Your egg hatched: ' + (rare ? 'a shimmering ' : '') + charById[pick.id].name + '!');
        }
        if (refund || !pick) chime([84, 88]);                                              // a repeat: a soft two note chime, the star chimes on arrival
        else chime(rare || pick.tier >= 4 ? [76, 79, 84, 88, 91, 96, 100, 103] : [76, 79, 84, 88, 91, 96]);   // a new friend: a happy run up
        if (w.FongCheer && pick && (pick.isNew || newRare)) w.FongCheer.cheer('big');
        updateSparkUI(); saveProgress();
        if (S.screen === 'collect') {
            renderCollect();
            if (pfOpen) refreshPortrait();
            announce(!pick ? 'Twinkle. You have every blend, so the sparks come back.' : (refund ? charById[pick.id].name + ' again. ' + EGG_COST + ' sparks come back.' : (rare ? 'A shimmering ' : 'New friend! ') + charById[pick.id].name + ', ' + seasonText(charById[pick.id]) + '.'));
            if (S.sparkHold) playSparkReturn();
        }
        else if (S.screen === 'world') renderTiles();
        else if (S.screen === 'pot') renderPot();       // the new blend joins the pot tray
    }
    function renderCollect() {
        renderNest();
        renderBook();
        renderOwned();
        renderEggBook();
        renderCheckTotal();
        updateSparkUI();
    }
    // ---- Checklist (v0.8.0): its own screen. Collection keeps only the total and a button. Data: js/checklist.js, seasons from each creature.
    function checkChars() {
        var out = [], id;
        for (id in charById) if (charById.hasOwnProperty(id) && !charById[id].rare) out.push(charById[id]);
        return out;
    }
    function checkData() { return w.NightliteChecklist.checklist(checkChars(), haveChar); }
    function renderCheckTotal() {
        var c = checkData(), n = $('checkCount');
        if (n) n.textContent = c.found + ' of ' + c.total;
    }
    function renderCheck() {
        var c = checkData(), box = $('checkBox'), i;
        $('checkAll').textContent = c.found + ' of ' + c.total + ' found';
        box.innerHTML = '';
        for (i = 0; i < c.seasons.length; i++) {
            (function (sr) {
                var open = !!S.checkOpen[sr.season], sec = el('section', 'cseason'), pid = 'checkPanel' + sr.season, hb, ul2, panel, j, it, ch, im, li, have;
                hb = el('button', 'seasonbtn');
                hb.type = 'button'; hb.id = 'checkHead' + sr.season;
                hb.setAttribute('aria-expanded', open ? 'true' : 'false');
                hb.setAttribute('aria-controls', pid);
                hb.appendChild(el('span', 'sname', 'Season ' + sr.season + ': ' + sr.found + ' of ' + sr.total));
                hb.appendChild(el('span', 'chev', open ? '\u25B2' : '\u25BC')).setAttribute('aria-hidden', 'true');
                panel = el('div', 'checkpanel'); panel.id = pid; panel.hidden = !open;
                panel.setAttribute('role', 'region'); panel.setAttribute('aria-labelledby', hb.id);
                ul2 = el('ul', 'checklist');
                for (j = 0; j < sr.items.length; j++) {
                    it = sr.items[j]; ch = chOf(it.id); have = it.have;
                    li = el('li', 'citem ' + (have ? 'cfound' : 'cmissing'));
                    im = el('img'); im.alt = ''; im.draggable = false; im.src = imgSrc(ch, have && ch.isBlend ? topLevel(ch.id) : 0);
                    li.appendChild(im);
                    if (!have) li.appendChild(el('span', 'cq', '?'));
                    li.appendChild(el('span', 'cname', have ? ch.name : 'Not found yet'));
                    li.setAttribute('aria-label', have ? ch.name + ', found' : 'A friend not found yet');
                    ul2.appendChild(li);
                }
                panel.appendChild(ul2);
                hb.onclick = function () {
                    var now = hb.getAttribute('aria-expanded') !== 'true';
                    S.checkOpen[sr.season] = now;
                    hb.setAttribute('aria-expanded', now ? 'true' : 'false');
                    hb.lastChild.textContent = now ? '\u25B2' : '\u25BC';
                    panel.hidden = !now;
                };
                sec.appendChild(hb); sec.appendChild(panel);
                box.appendChild(sec);
            })(c.seasons[i]);
        }
    }
    // Eggs found: every kind of egg. A kind you have not seen is a "?". A found one shows its look and its luck bonus.
    function renderEggBook() {
        var box = $('eggBox'), i, k, c, n = 0, svg;
        if (!box) return;
        box.innerHTML = '';
        for (i = 0; i < E.EGG_KINDS.length; i++) {
            k = E.EGG_KINDS[i];
            c = el('div', 'eggcard' + (S.eggsSeen[k.id] ? ' found' : ''));
            if (S.eggsSeen[k.id]) {
                n++;
                svg = el('span', 'eggpic'); svg.innerHTML = eggSvg(0, false, { kind: k.id, color: 2, pattern: i % E.EGG_PATTERNS });
                c.appendChild(svg);
                c.appendChild(el('span', 'nm', k.name));
                c.appendChild(el('span', 'bonus', k.boost ? '+' + pct(k.boost) + '% luck' : 'No bonus'));
                c.setAttribute('aria-label', k.name + (k.boost ? ', plus ' + pct(k.boost) + ' percent luck' : ', no bonus'));
            } else {
                c.appendChild(el('span', 'qm', '?'));
                c.appendChild(el('span', 'nm', 'A special egg'));
                c.setAttribute('aria-label', 'An egg not found yet');
            }
            box.appendChild(c);
        }
        $('eggCount').textContent = n + ' of ' + E.EGG_KINDS.length;
    }
    function faceCard(ch, star) {
        var f = el('span', 'face');
        if (ch) {
            var im = el('img'); im.src = imgSrc(ch); im.alt = ''; im.draggable = false;
            f.appendChild(im);
            if (star) f.appendChild(el('span', 'rstar', '\u2605'));
            f.appendChild(el('span', 'fn', ch.name));
        } else {
            f.appendChild(el('span', 'qm', '?'));
            f.appendChild(el('span', 'fn', '?'));
        }
        return f;
    }
    // Discovery book: page 1 = recipes of base friends only, page 2 = recipes that use a blend. Found recipes show every face,
    // unfound ones show "?" faces (one per ingredient) and the one-line clue.
    function bookBlends(page) {
        var out = [], i, r;
        for (i = 0; i < model.recipes.length; i++) {
            r = model.recipes[i];
            if (r.tier === page) out.push(r);
        }
        return out;
    }
    // Back / Page X of Y / Next row (v0.9.0), used by the Discovery book and My blends so the Collection stays short.
    function pagerEl(at, pages, what, go) {
        var pager = el('div', 'bookpager'), prev = el('button', 'btn', '\u2039'), next = el('button', 'btn', '\u203A'), pn = el('span', 'pnum', 'Page ' + (at + 1) + ' of ' + pages);
        prev.type = next.type = 'button';
        prev.setAttribute('aria-label', 'Previous ' + what); next.setAttribute('aria-label', 'Next ' + what);
        prev.disabled = at === 0; next.disabled = at === pages - 1;
        pn.setAttribute('aria-live', 'polite');
        prev.onclick = function () { go(at - 1); };
        next.onclick = function () { go(at + 1); };
        pager.appendChild(prev); pager.appendChild(pn); pager.appendChild(next);
        return pager;
    }
    function renderBook() {
        var box = $('bookBox'), i, j, r, ch, found, row, list, tabs, page = S.bookPage, n = 0, p;
        box.innerHTML = '';
        for (i = 0; i < model.recipes.length; i++) if (S.found[model.recipes[i].key]) n++;
        $('bookCount').textContent = n + ' of ' + model.recipes.length;
        tabs = el('div', 'booktabs');
        for (p = 1; p <= 2; p++) {
            (function (pg) {
                var t = el('button', 'btn' + (page === pg ? ' primary' : ''), pg === 1 ? 'First friends' : 'With blends');
                t.type = 'button';
                t.setAttribute('aria-pressed', page === pg ? 'true' : 'false');
                t.setAttribute('aria-label', pg === 1 ? 'Book tab 1, recipes of the first friends' : 'Book tab 2, recipes that use a blend');
                t.onclick = function () { if (S.bookPage !== pg) { S.bookPage = pg; S.bookAt = 0; } renderBook(); };
                tabs.appendChild(t);
            })(p);
        }
        box.appendChild(tabs);
        list = bookBlends(page);
        // v0.9.0: a few recipes at a time with Back and Next, so the Collection page stays short (the pager sits on top so it never moves)
        var pages = Math.max(1, Math.ceil(list.length / BOOK_PER)), at = Math.max(0, Math.min(pages - 1, S.bookAt || 0)), start, end;
        S.bookAt = at; start = at * BOOK_PER; end = Math.min(list.length, start + BOOK_PER);
        if (pages > 1) box.appendChild(pagerEl(at, pages, 'book page', function (to) { S.bookAt = to; renderBook(); }));
        for (i = start; i < end; i++) {
            r = list[i];
            ch = blendById[r.id];
            found = !!S.found[r.key];
            row = el('div', 'recipe' + (found ? ' known' : ' unknown'));
            row.setAttribute('data-blend', ch.id);
            for (j = 0; j < r.ing.length; j++) {
                if (j) row.appendChild(el('span', 'op', '+'));
                row.appendChild(faceCard(found ? charById[r.ing[j]] : null));
            }
            row.appendChild(el('span', 'op', '='));
            row.appendChild(faceCard((found || S.owned[ch.id]) ? ch : null, S.rares[R.rareId(ch.id)] && (found || S.owned[ch.id])));
            if (!found) row.appendChild(el('span', 'clue', ch.clue || 'These friends sing well together.'));
            else row.setAttribute('aria-label', 'Recipe found: ' + ch.name);
            if (!found) row.setAttribute('aria-label', 'A recipe not found yet. ' + (ch.clue || ''));
            box.appendChild(row);
        }
    }
    function ownedCard(ch, shown, rare) {
        var c = el('button', 'ocard t' + tierOfId(ch.id) + (rare ? ' rare' : '')), im = el('img'), lv = rare ? 0 : topLevel(ch.id);
        c.type = 'button';
        c.setAttribute('data-id', shown.id);
        im.src = imgSrc(shown, lv); im.alt = ''; im.draggable = false;
        c.appendChild(im);
        c.appendChild(el('span', 'nm', ch.name));
        c.appendChild(el('span', 'hear', '\u25B6'));
        if (rare) c.appendChild(el('span', 'rstar', '\u2605'));
        c.appendChild(seasonBadge(ch));
        c.setAttribute('aria-label', ch.name + (rare ? ' (rare)' : '') + ', ' + seasonText(ch) + '. Tap to see its portrait and hear it.');
        c.onclick = function () { openPortrait(ch, shown, rare, c); };
        return c;
    }
    // My blends (v0.9.0): only the friends you own, OWNED_PER at a time. Friends not found yet are counted in one line;
    // the Checklist shows them as outlines. This keeps the Collection short with 54 blends.
    function renderOwned() {
        var box = $('ownedBox'), rbox = $('rareBox'), bl = blendList(), i, ch, n = 0, nr = 0, mine = [], pages, at, more, left;
        if (!pfOpen) stopPreview();       // the portrait's "Hear it" keeps playing when the Collection redraws behind it
        box.innerHTML = '';
        rbox.innerHTML = '';
        for (i = 0; i < bl.length; i++) {
            ch = bl[i];
            if (S.owned[ch.id]) { n++; mine.push(ch); }
            if (S.rares[R.rareId(ch.id)]) {
                nr++;
                rbox.appendChild(ownedCard(ch, charById[R.rareId(ch.id)], true));
            }
        }
        pages = Math.max(1, Math.ceil(mine.length / OWNED_PER));
        if (pfOpen && !pf.rare && mine.indexOf(pf.ch) >= 0) S.ownedAt = Math.floor(mine.indexOf(pf.ch) / OWNED_PER);   // keep the open friend's card on screen
        at = Math.max(0, Math.min(pages - 1, S.ownedAt || 0)); S.ownedAt = at;
        more = $('ownedMore');
        if (box.previousSibling && box.previousSibling.className === 'bookpager') box.parentNode.removeChild(box.previousSibling);
        if (pages > 1) box.parentNode.insertBefore(pagerEl(at, pages, 'page of my blends', function (to) { S.ownedAt = to; renderOwned(); }), box);
        for (i = at * OWNED_PER; i < Math.min(mine.length, (at + 1) * OWNED_PER); i++) box.appendChild(ownedCard(mine[i], mine[i], false));
        left = bl.length - n;
        more.textContent = !n ? 'No blends yet. Mix friends in the pot or hatch an egg to find one. ' + left + ' to find.' : (left ? left + ' more to find. The Checklist shows who is still hiding.' : 'You found every blend!');
        $('ownedCount').textContent = n + ' of ' + bl.length;
        $('rareCount').textContent = nr + ' of ' + bl.length;
        $('rareCard').hidden = nr === 0;
    }

    // ---------------------------------------------------------------- Portrait dialog with the rarity reel (v0.8.0)
    // Opened from a Collection card. The reel spins through the 6 looks (rarity levels) of a blend: swipe up or down, the two buttons,
    // or the Up and Down arrow keys. A look the friend has not unlocked is shown dimmed, with a lock icon AND the words "Locked", so color is never the only cue.
    var pfOpen = false, pfFrom = null, pf = null;       // pf = { ch, shown, rare, level }
    var LOCK_SVG = '<svg class="lockic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5 V7.5 a4 4 0 0 1 8 0 V10.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    function lookName(lv) { var n = E.TIER_NAMES[lv - 1] || 'grey'; return n.charAt(0).toUpperCase() + n.slice(1); }
    function lookCount(id) { return DR.owned(rarOf(id)).length; }
    function reelRow(lv, cls) {
        var r = el('div', 'reelrow ' + cls + (haveLevel(pf.ch.id, lv) ? '' : ' locked')), dots = el('span', 'reeldots', new Array(lv + 1).join('●'));
        dots.style.color = E.TIER_COLORS[lv - 1];
        dots.setAttribute('aria-hidden', 'true');
        r.appendChild(dots);
        r.appendChild(el('span', 'reelname', lookName(lv)));
        if (!haveLevel(pf.ch.id, lv)) { var lk = el('span', 'reellock'); lk.innerHTML = LOCK_SVG + '<span>Locked</span>'; r.appendChild(lk); }
        return r;
    }
    function renderPortrait(announceIt) {
        var body = $('pfBody'), pic, im, meta, reel, mid, lv = pf.level, unlocked = pf.rare || haveLevel(pf.ch.id, lv), up, dn, nxt, prv, txt;
        body.innerHTML = '';
        $('pfTitle').textContent = pf.ch.name + (pf.rare ? ' (shimmering)' : '');
        pic = el('div', 'pf-pic' + (unlocked ? '' : ' locked'));
        pic.id = 'pfPic';
        im = el('img'); im.id = 'pfImg'; im.draggable = false; im.src = imgSrc(pf.shown, pf.rare ? 0 : lv);
        im.alt = pf.ch.name + (pf.rare ? ', shimmering' : ', ' + lookName(lv).toLowerCase() + ' look' + (unlocked ? '' : ', not found yet'));
        pic.appendChild(im);
        if (!unlocked) { var lb = el('span', 'pf-lockbadge'); lb.innerHTML = LOCK_SVG + '<span>Not found yet</span>'; pic.appendChild(lb); }
        body.appendChild(pic);
        meta = el('p', 'pf-meta');
        meta.appendChild(seasonBadge(pf.ch));
        meta.appendChild(el('span', '', pf.rare ? ' A shimmering twin. It sings a brighter song.' : ' ' + lookCount(pf.ch.id) + ' of 6 looks found'));
        body.appendChild(meta);
        if (!pf.rare) {
            reel = el('div', 'reel'); reel.id = 'pfReel'; reel.tabIndex = 0;
            reel.setAttribute('role', 'group');
            reel.setAttribute('aria-label', 'Rarity reel, showing the ' + lookName(pf.level).toLowerCase() + ' look, ' + (unlocked ? 'found' : 'locked') + '. Press the up or down arrow, swipe, or use the buttons to spin through the looks.');
            up = el('button', 'btn reelbtn', '▲'); up.type = 'button'; up.id = 'pfUp'; up.setAttribute('aria-label', 'Spin up to the next look');
            dn = el('button', 'btn reelbtn', '▼'); dn.type = 'button'; dn.id = 'pfDown'; dn.setAttribute('aria-label', 'Spin down to the previous look');
            up.onclick = function () { spinReel(1); }; dn.onclick = function () { spinReel(-1); };
            nxt = pf.level % 6 + 1; prv = (pf.level + 4) % 6 + 1;
            mid = reelRow(pf.level, 'cur');
            mid.setAttribute('aria-hidden', 'true');
            reel.appendChild(up);
            reel.appendChild(reelRow(nxt, 'near up')); reel.lastChild.setAttribute('aria-hidden', 'true');
            reel.appendChild(mid);
            reel.appendChild(reelRow(prv, 'near down')); reel.lastChild.setAttribute('aria-hidden', 'true');
            reel.appendChild(dn);
            body.appendChild(reel);
            txt = lookName(lv) + ' look, ' + (unlocked ? 'found' : 'locked, not found yet') + '. ' + lookCount(pf.ch.id) + ' of 6 looks found.';
            var live = el('p', 'sr'); live.id = 'pfLive'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
            body.appendChild(live);
            if (announceIt) { live.textContent = ''; w.setTimeout(function () { live.textContent = txt; }, 30); }
            bindReelSwipe(pic); bindReelSwipe(reel);
        }
        var hear = el('button', 'btn primary wide', '▶ Hear it'); hear.type = 'button'; hear.id = 'pfHear';
        hear.setAttribute('aria-label', 'Hear ' + pf.ch.name);
        hear.onclick = function () { previewChar(pf.shown, null); };
        body.appendChild(hear);
    }
    // The Collection was redrawn behind the open portrait (an egg hatched): draw the portrait again, keep the focus,
    // and point "focus goes back here" at the friend's new card.
    function refreshPortrait() {
        var had = d.activeElement && d.activeElement.id, card;
        renderPortrait(false);
        if (had && $(had)) $(had).focus();
        card = d.querySelector('#screenCollect .ocard[data-id="' + pf.shown.id + '"]');
        if (card) pfFrom = card;
    }
    function spinReel(dir) {
        if (!pfOpen || !pf || pf.rare) return;
        var hadFocus = d.activeElement && d.activeElement.id;
        pf.level = (pf.level - 1 + (dir > 0 ? 1 : 5)) % 6 + 1;
        renderPortrait(true);
        var pic = $('pfPic');
        if (pic && !reducedMotion()) { pic.className += dir > 0 ? ' spin-up' : ' spin-down'; }
        if (hadFocus && $(hadFocus)) $(hadFocus).focus(); else if ($('pfReel')) $('pfReel').focus();
        if (haveLevel(pf.ch.id, pf.level)) chime([72 + pf.level * 2]);
    }
    function bindReelSwipe(node) {
        var y0 = null, x0 = 0;
        node.style.touchAction = 'none';
        node.addEventListener('pointerdown', function (e) { y0 = e.clientY; x0 = e.clientX; });
        node.addEventListener('pointerup', function (e) {
            if (y0 === null) return;
            var dy = e.clientY - y0, dx = e.clientX - x0; y0 = null;
            if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) spinReel(dy < 0 ? 1 : -1);
        });
        node.addEventListener('pointercancel', function () { y0 = null; });
    }
    function pfFocusables() {
        var list = $('pfOv').querySelectorAll('button, [tabindex="0"]'), out = [], i;
        for (i = 0; i < list.length; i++) if (!list[i].disabled) out.push(list[i]);
        return out;
    }
    function openPortrait(ch, shown, rare, from) {
        if (pfOpen) return;
        pfFrom = from || d.activeElement;
        pfOpen = true;
        pf = { ch: ch, shown: shown, rare: !!rare, level: rare ? 1 : topLevel(ch.id) };
        renderPortrait(false);
        hideRest(true);
        d.body.className += ' cfg-lock';
        $('pfOv').hidden = false;
        $('pfClose').focus();
    }
    function closePortrait() {
        if (!pfOpen) return;
        pfOpen = false;
        stopPreview();
        $('pfOv').hidden = true;
        hideRest(false);
        d.body.className = d.body.className.replace(/ ?cfg-lock/g, '');
        if (pfFrom && pfFrom.focus && d.contains(pfFrom)) { try { pfFrom.focus(); } catch (e) {} }
        pf = null;
    }
    function initPortrait() {
        $('pfClose').onclick = closePortrait;
        $('pfOv').addEventListener('click', function (e) { if (e.target === $('pfOv')) closePortrait(); });
        $('pfOv').addEventListener('keydown', function (e) {
            if (e.key === 'ArrowUp') { e.preventDefault(); spinReel(1); return; }
            if (e.key === 'ArrowDown') { e.preventDefault(); spinReel(-1); return; }
            if (e.key !== 'Tab') return;
            var f = pfFocusables(), first = f[0], last = f[f.length - 1];
            if (e.shiftKey && (d.activeElement === first || !$('pfOv').contains(d.activeElement))) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (d.activeElement === last || !$('pfOv').contains(d.activeElement))) { e.preventDefault(); first.focus(); }
        });
    }

    // ---------------------------------------------------------------- init
    function init() {
        var id, j, worlds = w.NightliteWorlds || {};
        for (id in worlds) if (worlds.hasOwnProperty(id)) {
            for (j = 0; j < worlds[id].chars.length; j++) {
                worlds[id].chars[j].world = id;
                worlds[id].chars[j].bpm = worlds[id].bpm;
                charById[worlds[id].chars[j].id] = worlds[id].chars[j];
            }
        }
        var all = R.collectBlends(w), bl, bases = [], rc, ei;        // old blends plus every NightliteBlendsExtra_* set
        for (id in charById) if (charById.hasOwnProperty(id)) bases.push(charById[id]);
        model = R.build(bases, all);
        bl = model.valid;                                  // only blends that have a working recipe exist in the game
        if (w.NightliteBlends) w.NightliteBlends.chars = bl;
        for (ei = 0; ei < model.errors.length; ei++) { try { if (w.console && w.console.warn) w.console.warn('Nightlite blend left out: ' + model.errors[ei]); } catch (e) {} }
        for (j = 0; j < bl.length; j++) {
            bl[j].world = 'blends';
            bl[j].isBlend = true;
            bl[j].clue = bl[j].clue || 'These friends sing well together.';
            charById[bl[j].id] = bl[j];
            blendById[bl[j].id] = bl[j];
        }
        recipeByKey = model.recipeByKey;
        var pals = w.NightlitePals || [];                  // added after the recipes are built: a shy friend is never an ingredient
        for (j = 0; j < pals.length; j++) { pals[j].world = 'pals'; pals[j].isPal = true; charById[pals[j].id] = pals[j]; }
        for (j = 0; j < bl.length; j++) {
            bl[j].bpm = model.tempo(bl[j].id, 90);          // tempo of the first ingredient's world, down through blends
            rc = {};                                        // the rare twin: same creature, shimmer colors and a brighter sound
            for (id in bl[j]) if (bl[j].hasOwnProperty(id)) rc[id] = bl[j][id];
            rc.id = R.rareId(bl[j].id); rc.rare = true; rc.baseId = bl[j].id;
            rc.art = w.NightliteArt.rareSpec(bl[j].art);
            rc.synth = R.rareSynth(bl[j].synth);
            charById[rc.id] = rc;
        }
        for (id in charById) if (charById.hasOwnProperty(id) && (charById[id].isBlend || charById[id].rare)) charById[id].tierFx = w.NightliteArt.fxList();   // data for the looks, reusable by a later animated stage
        for (id in charById) if (charById.hasOwnProperty(id)) { charById[id].season = seasonOf(charById[id]); if (!charById[id].parts) charById[id].parts = null; }
        S.rareOn = store(RARE_KEY) !== '0';
        loadProgress();
        updateSparkUI();
        var vol = parseInt(store('nightlite.vol'), 10);
        if (vol >= 0 && vol <= 100) { S.vol = vol / 100; $('volRange').value = vol; } else { S.vol = 0.7; }
        initConfig();
        initChangelog();
        initPortrait();
        applyTheme(DOOR_THEME);
        buildGlow(10);
        renderDoors();
        showScreen('doors');
        if (store(SEEN_KEY) !== GAME_VERSION) {
            $('newBanner').hidden = false;
            $('newBannerText').textContent = 'What is new in ' + GAME_VERSION;
            $('newBanner').onclick = function () {
                $('newBanner').hidden = true;
                store(SEEN_KEY, GAME_VERSION);
                var g = d.querySelector('.gearBtn');
                if (g) g.click();
                var nb = $('cfgNewBox'); if (nb) nb.open = true;
            };
        }
        if (S.saveNewer) toast('This save is from a newer version of the game' + (S.saveApp ? ' (' + S.saveApp + ')' : '') + '. It is kept safe.');

        $('doorsBtn').onclick = leaveWorld;
        $('backBtn3').onclick = goBack;
        $('backBtn4').onclick = goBack;
        $('backBtn5').onclick = goBack;
        $('mixBtn').onclick = mixPot;
        $('matchBtn').onclick = matchStage;
        $('potResetBtn').onclick = resetPot;
        $('canBtn').onclick = showSuggestions;
        $('rareBtn').onclick = toggleRare;
        var ps;
        for (ps = 0; ps < POT_SLOTS; ps++) {
            (function (n) { $('potS' + n).onclick = function () { if (S.pot[n]) potPick(S.pot[n]); }; })(ps);
        }
        $('muteBtn').onclick = function () { setMuted(!S.muted); };
        $('volRange').oninput = function () { setVolume(this.value); };
        $('undoBtn').onclick = undo;
        $('resetBtn').onclick = clearAll;
        $('saveBtn').onclick = saveMix;
        $('loadBtn').onclick = loadMix;
        $('shareBtn').onclick = shareMix;
        var acts = d.querySelectorAll('[data-act]'), ai;
        for (ai = 0; ai < acts.length; ai++) {
            (function (b) {
                var act = b.getAttribute('data-act');
                b.onclick = function () { doAct(act, b); };
            })(acts[ai]);
        }
        var lastTick = Date.now();
        w.setInterval(function () {
            var now = Date.now(), dt = (now - lastTick) / 1000;
            lastTick = now;
            tick(Math.max(0, Math.min(2, dt)));
        }, 1000);
        d.addEventListener('keydown', onKey);
        w.addEventListener('resize', function () { if (S.screen === 'world') drawConstellation(); });
        d.addEventListener('visibilitychange', function () {
            if (!ctx) return;
            try { if (d.hidden) ctx.suspend(); else if (S.screen === 'world') ctx.resume(); } catch (e) {}
        });
        d.addEventListener('visibilitychange', function () { if (d.hidden) saveProgress(); });

        loadSharedMix();

        // Test/debug hook (not used by the UI).
        w.Nightlite = { state: S, hatch: hatch, saveProgress: saveProgress, loadProgress: loadProgress, worlds: worlds, addChar: addChar, ensureCtx: ensureCtx, voices: voices, enterWorld: enterWorld, tick: tick, charById: charById, model: model, potPick: potPick, mixPot: mixPot, resetPot: resetPot, wish: wish, shareUrl: shareUrl, renderStage: renderStage, loadMix: loadMix, saveMix: saveMix, removeAt: removeAt, moveSlot: moveSlot, undo: undo, clearAll: clearAll, openChangelog: openChangelog, closeChangelog: closeChangelog, openPortrait: openPortrait, closePortrait: closePortrait, spinReel: spinReel, reducedMotion: reducedMotion, warmEgg: warmEgg, getEgg: getEgg, sayHello: sayHello };
    }

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})(window);
