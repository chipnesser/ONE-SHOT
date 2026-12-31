// The mountainside for Free Ride: one wide bowl you can ride anywhere, with a trail down the middle. No graphics in here.
// x is downhill, z is to the right, y is up. All in metres
(function () {
  const END = 440, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
  // three big swings. Each one is a berm: a banked wall on the outside of the turn
  const swing = x => 22 * Math.sin((x - 60) * Math.PI * 2 / 120) * ease((x - 48) / 30) * (1 - ease((x - 226) / 34));
  const RAMPS = [ // x: where it starts, off: metres right of the trail, len, high, wide. Each is a wooden kicker with a dirt landing. land: how far past the lip the landing's top is
    { x: 294, off: 0, len: 5.6, high: 2, wide: 3.6, land: 9, up: 1.1 }, { x: 354, off: 0, len: 8.5, high: 3.3, wide: 4, land: 14, up: 1.9 },
    { x: 112, off: 15, len: 4.2, high: 1.3, wide: 3, land: 6, up: .6 }, { x: 304, off: -15, len: 4.2, high: 1.4, wide: 3, land: 7, up: .7 } // two side hits, for exploring
  ];
  const N = 1000, DX = .5, S = [], T = [], C = []; for (let i = 0; i <= N; i++) S.push(swing(i * DX)); for (let i = 0; i <= N; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(N, i + 1)], t = (b - a) / (2 * DX); T.push(t); C.push((b - 2 * S[i] + a) / (DX * DX) / (1 + t * t) ** 1.5); }
  const at = A => x => { const f = clamp(x / DX, 0, N - 1.001), i = Math.floor(f); return A[i] + (A[i + 1] - A[i]) * (f - i); }, trail = at(S), lean = at(T), curve = at(C);
  for (const R of RAMPS) R.z = trail(R.x) + R.off;
  const wild = (x, z) => Math.sin(x * .09 + z * .13) * .5 + Math.sin(x * .21 - z * .17 + 2) * .28 + Math.sin(z * .31 + x * .05) * .22;
  function dirt(x, z) {
    const t = lean(x), d = (z - trail(x)) / Math.sqrt(1 + t * t), a = Math.abs(d), k = curve(x), bend = ease(Math.abs(k) / .05), o = -d * Math.sign(k);
    let y = -.165 * x - 5 * ease((x - 60) / 190) + wild(x, z) * ease((a - 2.5) / 7) + (w => w < 30 ? w * w * .006 : 5.4 + (w - 30) * .22)(Math.max(0, Math.abs(z) - 34));
    if (x < 60 && x > 12) y += .42 * (1 - Math.cos((x - 12) * Math.PI * 2 / 12)) / 2 * (1 - ease((a - 2.5) / 3)); // rollers, for learning to pump
    if (o > .4) y += bend * (o < 6 ? 3 * ((o - .4) / 5.6) ** 2 : 3 * (1 - ease((o - 6.4) / 7))); else y -= bend * .25 * ease((.4 - o) / 2) * (1 - ease((-o - 3) / 4));
    for (const R of RAMPS) { const q = x - R.x - R.len - R.land, w = 1 - ease((Math.abs(z - R.z) - R.wide * .8) / 2.4); if (q > -4 && q < 16 && w > 0) y += R.up * w * (q < 0 ? ease((q + 4) / 4) : 1 - ease(q / 16)); }
    return y - Math.max(0, x - END - 14) ** 2 * .06; // the end: the hill rolls off toward the sea
  }
  const ramp = (x, z) => RAMPS.find(R => x >= R.x && x <= R.x + R.len && Math.abs(z - R.z) <= R.wide / 2), rise = (R, x) => R.high * ((x - R.x) / R.len) ** 1.9;
  // what's under the wheels. A ramp only counts if you're on top of it
  function ground(x, z, y = 1e9) { const g = dirt(x, z), R = ramp(x, z); if (!R) return g; const top = g + rise(R, x); return y > top - .5 ? top : g; }
  // trees, well off the trail and never in front of a ramp
  let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, trees = []; while (trees.length < 150) { const x = 10 + rnd() * (END - 10), z = (rnd() - .5) * 120, d = Math.abs(z - trail(x)); if (d < 11 || RAMPS.some(R => x > R.x - 25 && x < R.x + R.len + 34 && Math.abs(z - R.z) < 5) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; trees.push({ x, z, s: .8 + rnd() * .7 }); }
  window.Hills = Object.assign(window.Hills || {}, { test: { id: 'test', name: 'Test hill', lost: (x, z) => Math.abs(z) > 62 || x < -6, END, RAMPS, trees, trail, lean, curve, dirt, ground, ramp, rise, ease, clamp } });
})();
