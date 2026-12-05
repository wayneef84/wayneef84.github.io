/** Extra tower skins that belong to no theme. Pick them per tower type or per tower. Strict ES5. */
(function (w) {
    'use strict';

    var TD = w.FongTD, d = TD.draw;

    TD.skins.addTower({
        id: 'robot-pal', role: 'thrower', name: 'Robot Pal',
        draw: function (c) {
            d.box(c, -12, -8, 24, 22, '#8d99ae');
            d.box(c, -1, -15, 2, 7, '#5c677d');
            d.circle(c, 0, -16, 3, '#ef233c');
            d.eyes(c, -1, 5.5, 3.6);
            d.box(c, -7, 7, 14, 3, '#2b2d42');
        },
        shot: function (c, from, to, f) {
            var x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
            d.box(c, x - 4, y - 4, 8, 8, '#4cc9f0');
        }
    });

    TD.skins.addTower({
        id: 'music-box', role: 'splash', name: 'Music Box',
        draw: function (c) {
            d.box(c, -13, -4, 26, 19, '#7b2cbf');
            d.box(c, -13, -10, 26, 7, '#9d4edd');
            d.circle(c, 8, -14, 3.5, '#2b2b2b');
            d.box(c, 10, -23, 2, 9, '#2b2b2b');
            d.eyes(c, 4, 5.5, 3.2);
        },
        shot: function (c, from, to, f, range) {
            d.ring(c, from.x, from.y, range * f, 'rgba(157,78,221,' + (1 - f * 0.6) + ')', 3);
            d.ring(c, from.x, from.y, range * f * 0.7, 'rgba(255,143,177,' + (1 - f * 0.6) + ')', 3);
        }
    });
}(typeof window !== 'undefined' ? window : this));
