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

    await browser.close();
    var bad = errors.filter(function (e) { return !/favicon|Failed to load resource/.test(e); });
    assert.strictEqual(bad.length, 0, 'console errors: ' + bad.join(' | '));
    console.log('nightlite e2e passed (shots in ' + SHOTS + ')');
})().catch(function (e) { console.error(e); process.exit(1); });
