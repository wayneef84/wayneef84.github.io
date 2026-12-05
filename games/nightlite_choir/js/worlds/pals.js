/* Shy friends. Data only, same look and sound specs as the world files. A shy friend is not a blend: no recipe, no egg,
   no rarity. It peeks from the side of the stage and joins for good once three friends are on it (js/friends.js).
   90 BPM, C major pentatonic. */
(function (w) {
    var N = null;
    w.NightlitePals = [
        { id: 'peekaloom', name: 'Peekaloom', season: 2, role: 'hum', bpm: 90,
          art: { body: 'drop', color: '#c8a6ec', eyes: 'big', mouth: 'smile', acc: 'scarfarms', accColor: '#f2a9c4', cheeks: true },
          synth: { kind: 'tone', wave: 'tri', a: 0.03, d: 0.6, lp: 1500, vib: 1, amp: 0.5,
                   seq: [[67, 2], N, N, N, [69, 2], N, [72, 2], N, N, N, [74, 2], N, [72, 4], N, N, N] } }
    ];
})(window);
