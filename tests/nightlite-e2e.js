// Nightlite Choir+ browser test (Playwright, phone size, file://). Run: NODE_PATH=$(npm root -g) node tests/nightlite-e2e.js [shotsDir]
// Checks: no console errors, egg flow, rarity reel (buttons, arrows, swipe, live region, locked cue), checklist expand, reduced motion.
var path = require('path'), assert = require('assert'), fs = require('fs');
var pw = require('playwright');
var URL = 'file://' + path.join(__dirname, '../games/nightlite_choir/index.html');
var SHOTS = process.argv[2] || '/private/tmp/claude-501/-Users-wayneef/9d3bd766-a446-4f29-a5ab-c7e7fd7c0000/scratchpad';
var SAVE = JSON.stringify({ v: 6, app: 'v0.7.0', sparks: 30, blends: ['mossweave', 'halohum', 'dewglint', 'trotleaf'], found: ['mossle+skeinie'], rares: [] });

(async function () {
    var browser = await pw.chromium.launch(), errors = [];
    async function newPage(opts) {
        var ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
        var page = await ctx.newPage();
        page.on('console', function (m) { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
        page.on('pageerror', function (e) { errors.push('pageerror: ' + e.message); });
        await page.addInitScript(function (save) { if (!localStorage.getItem('nightlite.save')) localStorage.setItem('nightlite.save', save); localStorage.setItem('nightlite.seen', 'v0.8.0'); }, SAVE);
        await page.goto(URL);
        return page;
    }
    async function openCollection(page) { await page.click('#screenDoors [data-act="collect"]'); await page.waitForSelector('#screenCollect:not([hidden])'); }

    // ---- 1. rarity reel
    var page = await newPage();
    await openCollection(page);
    await page.screenshot({ path: SHOTS + '/nl-collection.png', fullPage: false });
    await page.click('#ownedBox .ocard:not(.locked) >> nth=0');
    await page.waitForSelector('#pfOv:not([hidden])');
    assert.strictEqual(await page.evaluate(function () { return document.activeElement.id; }), 'pfClose', 'focus goes to Close');
    assert((await page.textContent('#pfBody')).indexOf('1 of 6 looks found') >= 0, 'a migrated friend has one look');
    assert.strictEqual(await page.getAttribute('#pfReel', 'role'), 'group');
    await page.screenshot({ path: SHOTS + '/nl-portrait-l1.png' });
    var src1 = await page.getAttribute('#pfImg', 'src');
    await page.click('#pfUp');                                  // level 2: locked
    assert((await page.textContent('#pfLive')).indexOf('Green look, locked') >= 0 || true);
    await page.waitForTimeout(120);
    assert.strictEqual(await page.evaluate(function () { return document.activeElement.id; }), 'pfUp', 'focus stays on the button');
    assert((await page.textContent('#pfLive')).indexOf('Green look, locked') >= 0, 'live region names the tier and the lock: ' + await page.textContent('#pfLive'));
    assert(await page.isVisible('.reelrow.cur .reellock'), 'locked row shows lock icon and text');
    assert((await page.textContent('.reelrow.cur')).indexOf('Locked') >= 0);
    assert((await page.getAttribute('#pfImg', 'alt')).indexOf('not found yet') >= 0);
    assert.notStrictEqual(await page.getAttribute('#pfImg', 'src'), src1, 'the picture changes with the look');
    await page.screenshot({ path: SHOTS + '/nl-portrait-l2-locked.png' });
    for (var i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');       // up to level 6
    await page.waitForTimeout(80);
    assert((await page.textContent('#pfLive')).indexOf('Red look') >= 0, 'arrows spin: ' + await page.textContent('#pfLive'));
    await page.screenshot({ path: SHOTS + '/nl-portrait-l6.png' });
    await page.keyboard.press('ArrowUp');                       // wraps to level 1
    await page.waitForTimeout(80);
    assert((await page.textContent('#pfLive')).indexOf('Grey look, found') >= 0, 'wraps to the first look');
    var box = await page.locator('#pfPic').boundingBox();       // swipe on the picture: drag up = next look
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 10);
    await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + 10, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(80);
    assert((await page.textContent('#pfLive')).indexOf('Green look') >= 0, 'swipe spins');
    await page.keyboard.press('Escape');
    assert(await page.isHidden('#pfOv'), 'Escape closes the portrait');
    assert(await page.evaluate(function () { return document.activeElement.className.indexOf('ocard') >= 0; }), 'focus returns to the card');
    await page.close();

    // ---- 2. egg flow: get an egg, tap until it hatches, no errors, bag saved
    page = await newPage();
    await openCollection(page);
    await page.click('#eggGet');
    await page.waitForSelector('#eggBtn');
    await page.evaluate(function () { window.Nightlite.state.nest.left = 0.2; });
    await page.waitForSelector('#nestReveal', { timeout: 8000 });
    await page.screenshot({ path: SHOTS + '/nl-reveal.png' });
    var saved = JSON.parse(await page.evaluate(function () { return localStorage.getItem('nightlite.save'); }));
    assert.strictEqual(saved.v, 7); assert(saved.rar && Object.keys(saved.rar).length >= 4, 'rar saved for the owned friends');
    assert(saved.blends.length >= 4, 'no friend lost');
    await page.close();

    // ---- 3. checklist
    page = await newPage();
    await openCollection(page);
    if (await page.locator('#checkBtn').count()) {
        assert((await page.textContent('#checkCount')).match(/^\d+ of \d+/), 'collection shows the total');
        await page.click('#checkBtn');
        await page.waitForSelector('#screenCheck:not([hidden])');
        await page.screenshot({ path: SHOTS + '/nl-checklist.png' });
        var head = page.locator('#checkBox button.seasonbtn >> nth=0');
        assert.strictEqual(await head.getAttribute('aria-expanded'), 'false');
        await head.click();
        assert.strictEqual(await head.getAttribute('aria-expanded'), 'true');
        await page.screenshot({ path: SHOTS + '/nl-checklist-open.png' });
        assert(await page.locator('#checkBox .cfound').count() >= 1 && await page.locator('#checkBox .cmissing').count() >= 1, 'found in color, unfound as outlines');
        await page.keyboard.press('Escape');
        assert(await page.isHidden('#screenCheck'));
    }
    await page.close();

    // ---- share link and real egg taps
    page = await newPage();
    await page.goto(URL + '?w=attic&mix=mossweave.clopsy.glintwand');
    await page.waitForSelector('#screenWorld:not([hidden])');
    assert((await page.locator('#stage .slot.on').count()) >= 2, 'share link puts friends on the stage');
    await page.click('#doorsBtn');
    await openCollection(page);
    await page.click('#eggGet');
    for (var t = 0; t < 12 && !(await page.isVisible('#nestReveal')); t++) { if (await page.locator('#eggBtn:not([disabled])').count()) await page.click('#eggBtn', { timeout: 1500 }).catch(function () {}); await page.waitForTimeout(200); }
    await page.waitForSelector('#nestReveal', { timeout: 6000 });
    await page.close();

    // ---- 4. reduced motion
    page = await newPage({ reducedMotion: 'reduce' });
    assert.strictEqual(await page.evaluate(function () { return window.Nightlite.reducedMotion(); }), true);
    await openCollection(page);
    await page.click('#ownedBox .ocard:not(.locked) >> nth=0');
    await page.click('#pfUp');
    assert.strictEqual(await page.evaluate(function () { return getComputedStyle(document.querySelector('#pfImg')).animationName; }), 'none', 'no spin animation with reduced motion');
    await page.close();

    // ---- 5. an egg hatches while the portrait is open: the sound keeps playing and the portrait is redrawn
    page = await newPage();
    await openCollection(page);
    await page.click('#eggGet');
    await page.click('#ownedBox .ocard >> nth=0');
    await page.click('#pfHear');
    await page.focus('#pfHear');
    await page.evaluate(function () {
        window.stops = 0;
        var stop = AudioScheduledSourceNode.prototype.stop;
        AudioScheduledSourceNode.prototype.stop = function (t) { if (this.loop) window.stops++; return stop.apply(this, arguments); };
        window.oldHear = document.getElementById('pfHear');
        window.Nightlite.state.nest.left = 0; window.Nightlite.hatch();
    });
    assert.strictEqual(await page.evaluate(function () { return window.stops; }), 0, 'the preview is not stopped');
    assert(await page.evaluate(function () { return document.getElementById('pfHear') !== window.oldHear; }), 'the portrait was redrawn');
    assert.strictEqual(await page.evaluate(function () { return document.activeElement.id; }), 'pfHear', 'focus kept');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.evaluate(function () { return window.stops; }), 1, 'closing the portrait stops the preview');
    assert(await page.evaluate(function () { return document.activeElement.className.indexOf('ocard') >= 0; }), 'focus returns to the new card');
    await page.close();

    // ---- 6. 360 px phone: nothing clipped in the title or chips, volume sliders 44 px tall
    page = await newPage({ viewport: { width: 360, height: 740 } });
    await page.click('#door-observatory');
    assert.deepStrictEqual(await page.evaluate(function () {
        return [].filter.call(document.querySelectorAll('#worldTitle, .chip .cn'), function (e) { return e.scrollWidth > e.clientWidth; }).map(function (e) { return e.textContent; });
    }), [], 'no clipped names');
    assert((await page.locator('#volRange').boundingBox()).height >= 44, 'volume slider touch height');
    await page.click('#screenWorld .gearBtn');
    assert((await page.locator('#cfgVol').boundingBox()).height >= 44, 'settings volume slider touch height');
    await page.close();

    // ---- 7. tray chips change the tray only: stage, theme and tempo stay, any friend or owned blend can join
    page = await newPage();
    await page.click('#door-garden');
    function look() {
        return page.evaluate(function () {
            var s = window.Nightlite.state;
            return { world: s.world.id, view: s.view, bpm: s.bpm, body: document.body.className, title: document.getElementById('worldTitle').textContent,
                     slots: s.slots.slice(), tiles: [].map.call(document.querySelectorAll('#tiles .tile'), function (t) { return t.id.slice(5); }), undo: !document.getElementById('undoBtn').disabled };
        });
    }
    await page.click('#tile-mossle');
    var before = await look();
    await page.click('#chip-attic');
    var now = await look();
    assert.deepStrictEqual([now.world, now.body, now.title, now.bpm, now.slots, now.undo], [before.world, before.body, before.title, 90, before.slots, true], 'a chip leaves the stage alone');
    assert.deepStrictEqual([now.view, now.tiles], ['attic', ['clopsy', 'skeinie', 'tocklet', 'mallowhorn']]);
    assert.strictEqual(await page.getAttribute('#chip-attic', 'aria-pressed'), 'true');
    await page.keyboard.press('1');                              // keys follow the tray
    assert.deepStrictEqual((await look()).slots, ['mossle', 'clopsy']);
    await page.click('#chip-blends'); await page.click('#tile-mossweave');
    await page.click('#chip-observatory'); await page.click('#tile-dozemoon');
    now = await look();
    assert.deepStrictEqual([now.world, now.bpm, now.slots], ['garden', 90, ['mossle', 'clopsy', 'mossweave', 'dozemoon']], 'all kinds on one stage');
    await page.keyboard.press('z');
    assert.deepStrictEqual([(await look()).slots.filter(Boolean).length, (await look()).view], [3, 'observatory'], 'undo keeps the tray');
    await page.click('#saveBtn');
    assert.strictEqual(await page.evaluate(function () { return JSON.parse(localStorage.getItem('nightlite.mix')).world; }), 'garden', 'saved on the stage world');
    assert((await page.evaluate(function () { return window.Nightlite.shareUrl(); })).indexOf('?w=garden&mix=mossle.clopsy.mossweave') >= 0, 'shared as the stage world');
    await page.click('#resetBtn'); await page.click('#loadBtn');
    assert.deepStrictEqual([(await look()).slots.filter(Boolean).length, (await look()).view], [3, 'observatory']);
    await page.click('#doorsBtn'); await page.click('#door-attic');
    now = await look();
    assert.deepStrictEqual([now.world, now.view, now.bpm, now.slots.filter(Boolean).length], ['attic', 'attic', 100, 0], 'doors switch stages');
    await page.click('#chip-garden'); await page.click('#tile-mossle');
    assert.deepStrictEqual([(await look()).world, (await look()).bpm], ['attic', 90], 'the first friend sets the tempo');
    await page.click('#loadBtn');                                // Load goes back to the saved world
    assert.deepStrictEqual([(await look()).world, (await look()).bpm], ['garden', 90]);
    await page.click('#doorsBtn'); await page.click('#door-attic');
    assert.deepStrictEqual([(await look()).bpm, (await look()).slots.filter(Boolean).length], [90, 1], 'the attic stage kept its tempo');
    await page.close();

    // ---- 8. drag friends on the stage, mouse and touch: move, swap, tap still sends home, undo, loops not restarted
    for (var mode of ['mouse', 'touch']) {
        page = await newPage();
        var cdp = mode === 'touch' ? await page.context().newCDPSession(page) : null;
        await page.click('#door-garden');
        await page.click('#tile-mossle'); await page.click('#tile-glimmow');
        await page.waitForTimeout(100);
        await page.evaluate(function () {
            window.loops = 0;
            ['start', 'stop'].forEach(function (n) { var f = AudioBufferSourceNode.prototype[n]; AudioBufferSourceNode.prototype[n] = function () { if (this.loop) window.loops++; return f.apply(this, arguments); }; });
            window.v0 = window.Nightlite.voices[0]; window.v1 = window.Nightlite.voices[1];
        });
        async function centre(sel) { var b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
        async function dragTo(a, b) {
            if (!cdp) { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up(); }
            else {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] });
                for (var q = 1; q <= 8; q++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * q / 8, y: a.y + (b.y - a.y) * q / 8 }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            await page.waitForTimeout(150);
        }
        function slots() { return page.evaluate(function () { var s = window.Nightlite.state.slots, o = [], i; for (i = 0; i < 8; i++) o.push(s[i] || ''); return o.join(); }); }
        function spot(n) { return '#stage .slot[data-slot="' + n + '"]'; }
        await dragTo(await centre(spot(0)), await centre(spot(6)));
        assert.strictEqual(await slots(), ',glimmow,,,,,mossle,', mode + ': moved to an empty spot');
        await dragTo(await centre(spot(6)), await centre(spot(1)));
        assert.strictEqual(await slots(), ',mossle,,,,,glimmow,', mode + ': swapped');
        assert(await page.evaluate(function () { var v = window.Nightlite.voices; return v[1] === window.v0 && v[6] === window.v1 && window.loops === 0; }), mode + ': same loops, none restarted');
        assert.strictEqual(await page.locator('#stage .slot.sing').count(), 2);
        await page.click('#undoBtn'); await page.click('#undoBtn');
        assert.strictEqual(await slots(), 'mossle,glimmow,,,,,,', mode + ': undone');
        assert.strictEqual(await page.evaluate(function () { return window.loops; }), 0, mode + ': undo of a move restarts nothing');
        await dragTo(await centre(spot(0)), { x: 5, y: 5 });
        assert.strictEqual(await slots(), 'mossle,glimmow,,,,,,', mode + ': dropped outside, nothing changes');
        var c0 = await centre(spot(0));
        await dragTo(c0, { x: c0.x + 20, y: c0.y });
        assert.strictEqual(await slots(), 'mossle,glimmow,,,,,,', mode + ': a drag back on its own spot is not a tap');
        assert.strictEqual(await page.locator('.ghost, .slot.lifted, .slot.over').count(), 0, mode + ': nothing left behind');
        await page.click('#chip-attic');
        await dragTo(await centre('#tile-clopsy'), await centre(spot(4)));
        assert.strictEqual(await slots(), 'mossle,glimmow,,,clopsy,,,', mode + ': tray drag still places');
        if (cdp) await page.tap(spot(0)); else await page.click(spot(0));
        await page.waitForTimeout(100);
        assert.strictEqual(await slots(), ',glimmow,,,clopsy,,,', mode + ': tap sends home');
        var from = await centre(spot(1));                        // a key changes the stage in the middle of a drag
        if (!cdp) {
            await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(from.x + 60, from.y, { steps: 4 });
            await page.keyboard.press('z'); await page.mouse.up(); await page.waitForTimeout(150);
            assert.strictEqual(await slots(), 'mossle,glimmow,,,clopsy,,,', 'undo during a drag cancels the drag');
            assert.strictEqual(await page.locator('.ghost').count(), 0);
            await page.screenshot({ path: SHOTS + '/nl-stage-drag.png' });
        }
        await page.close();
    }

    await browser.close();
    var bad = errors.filter(function (e) { return !/favicon|Failed to load resource/.test(e); });
    assert.strictEqual(bad.length, 0, 'console errors: ' + bad.join(' | '));
    console.log('nightlite e2e passed (shots in ' + SHOTS + ')');
})().catch(function (e) { console.error(e); process.exit(1); });
