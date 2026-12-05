// Unit tests for games/cards/poker/13card/fx.js. Run: node tests/13card-fx.test.js
var assert = require('assert'), path = require('path');
var X = require(path.join(__dirname, '../games/cards/poker/13card/fx.js'));

assert.strictEqual(X.stackLevel(-50), 0);
assert.strictEqual(X.stackLevel(0), 0);
assert.strictEqual(X.stackLevel(NaN), 0);
assert.strictEqual(X.stackLevel(1), 1);
assert.strictEqual(X.stackLevel(39), 1);
assert.strictEqual(X.stackLevel(40), 2);
assert.strictEqual(X.stackLevel(100), 3);
assert.strictEqual(X.stackLevel(140), 4);
assert.strictEqual(X.stackLevel(219), 4);
assert.strictEqual(X.stackLevel(220), 5);
assert.strictEqual(X.stackLevel(1e9), 5);
// never decreases as the balance grows
var prev = 0;
for (var b = -10; b < 400; b++) { var lv = X.stackLevel(b); assert.ok(lv >= prev); prev = lv; }

assert.strictEqual(X.easeOutCubic(0), 0);
assert.strictEqual(X.easeOutCubic(1), 1);
assert.strictEqual(X.easeOutCubic(-1), 0);
assert.strictEqual(X.easeOutCubic(5), 1);
assert.strictEqual(X.easeOutCubic(NaN), 0);
assert.strictEqual(X.easeOutCubic(0.5), 0.875);

assert.strictEqual(X.countValue(100, 94, 0), 100);
assert.strictEqual(X.countValue(100, 94, 1), 94);
assert.strictEqual(X.countValue(100, 94, 2), 94);
assert.strictEqual(X.countValue(100, 94, 0.5), 95);
assert.strictEqual(X.countValue(-5, 7, 0.5), 6);
assert.strictEqual(X.countValue(NaN, 7, 0.2) <= 7, true);

assert.strictEqual(X.arcOffset(0, -24), 0);
assert.strictEqual(X.arcOffset(1, -24), 0);
assert.strictEqual(X.arcOffset(0.5, -24), -24);
assert.strictEqual(X.arcOffset(NaN, -24), 0);
assert.strictEqual(X.shadowAlpha(0, 0.2, 0.8), 0.2);
assert.strictEqual(X.shadowAlpha(0.5, 0.2, 0.8), 0.8);
assert.strictEqual(X.shadowAlpha(1, 0.2, 0.8), 0.2);
console.log('13card-fx tests passed');
