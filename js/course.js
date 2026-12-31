// The line: one ridge, twelve jumps, dealt fresh from PIECES every take. Add to that list to add a jump. No graphics in here.
// v: speed at the lip (metres a second), lip: how steep the takeoff is (degrees), t: seconds in the air
(function () {
  const G = 9.8, RAD = Math.PI / 180, SLOPE = -9 * RAD, DX = .25, POP = 2.3; // POP: the extra lift from a perfect release
  // The pieces. Every take deals ten different ones from this list, then saves The One for last.
  // R: how long the ramp is for its height (small is a stubby kicker, big is a long smooth one). wood: a built ramp. The rest are dirt
  const PIECES = [
    { id: 'warm', v: 12, lip: 26, t: 1.1, name: 'Warm-up' }, { id: 'fence', v: 13, lip: 30, t: 1.3, name: 'Fence Line' }, { id: 'cow', v: 13, lip: 31, t: 1.4, name: 'Cow Hop' }, { id: 'down', v: 13, lip: 24, t: 1.65, name: 'Step-down', deep: 1 },
    { id: 'golden', v: 14, lip: 35, t: 1.65, name: 'Golden Gap' }, { id: 'twin1', v: 14, lip: 35, t: 1.7, name: 'Twin One' }, { id: 'twin2', v: 14, lip: 35, t: 1.7, name: 'Twin Two' }, { id: 'sea', v: 14.5, lip: 37, t: 1.8, name: 'Sea Breeze' },
    { id: 'quick', v: 13.5, lip: 31, t: 1.5, name: 'Quick Hit' }, { id: 'pelican', v: 15, lip: 39, t: 1.95, name: 'Pelican' }, { id: 'last', v: 15, lip: 38, t: 1.95, name: 'Last Light' },
    { id: 'gopher', v: 12, lip: 25, t: .98, R: 7, name: 'Gopher Hole' }, { id: 'upper', v: 14, lip: 41, t: 1.3, R: 9, name: 'Upstairs' },
    { id: 'crate', v: 12, lip: 34, t: 1.1, R: 5, wood: 1, name: 'Milk Crate' }, { id: 'coop', v: 12.5, lip: 31, t: 1.2, R: 7, wood: 1, name: 'Chicken Coop' }, { id: 'loft', v: 14, lip: 42, t: 1.35, R: 7.5, wood: 1, name: 'Hay Loft' }, { id: 'crib', v: 13, lip: 36, t: 1.5, R: 8, wood: 1, name: 'Corn Crib' },
    { id: 'cellar', v: 13, lip: 20, t: 1.5, R: 10, wood: 1, deep: 1, name: 'Cellar Door' }, { id: 'long', v: 15, lip: 31, t: 1.65, R: 19, wood: 1, name: 'Long Board' }, { id: 'silo', v: 15, lip: 40, t: 2, R: 13, wood: 1, name: 'The Silo' }
  ];
  const ONE = { id: 'one', v: 17, lip: 43, t: 2.5, name: 'The One', deep: 1, big: true };
  // the lucky one: a giant wooden booter that turns up near the end of about 1 take in 15
  const RARE = { id: 'barn', v: 17.5, lip: 45, t: 2.75, R: 15, wood: 1, deep: 1, big: true, rare: true, name: 'Barn Burner' }, LUCK = 1 / 15;
  const size = J => J.t < 1.36 ? 0 : J.t < 1.62 ? 1 : 2, piece = id => PIECES.find(p => p.id === id), CLASSIC = PIECES.slice(0, 11).concat(ONE);
  // deal a take: easy ones first, a mix of small and big, wood and dirt, and never three alike in a row
  function deal(rnd) {
    for (let go = 0; go < 5000; go++) {
      const bag = PIECES.slice(), out = []; while (out.length < 11) out.push(bag.splice(Math.floor(rnd() * bag.length), 1)[0]);
      const n = s => out.filter(J => size(J) === s).length, w = out.filter(J => J.wood).length;
      if (size(out[0]) || size(out[1]) > 1 || n(0) < 2 || n(0) > 4 || n(2) < 3 || n(2) > 5 || w < 4 || w > 6) continue;
      if (out.some((J, i) => i > 1 && ((size(J) === size(out[i - 1]) && size(J) === size(out[i - 2])) || (!J.wood === !out[i - 1].wood && !J.wood === !out[i - 2].wood && i > 2 && !J.wood === !out[i - 3].wood)))) continue;
      return out.concat(ONE);
    }
    return CLASSIC.slice();
  }
  // seed: every take gets its own version of the ridge. 0 is the original twelve
  // tune: what coach.js has noticed about each piece. ease (0 to 1) gives a jump more hang time, wild (about .6 to 1.5) is how much it's allowed to change
  // force: for testing. { rare: true } always brings out the big one
  function build(seed = 0, tune = {}, force = {}) {
    let r = (seed * 48271 + 7) % 2147483647; const vary = k => { if (!seed) return 0; r = (r * 16807) % 2147483647; return (r / 2147483647 * 2 - 1) * k; }, rnd = () => (vary(1) + 1) / 2; for (let i = 0; i < 4; i++) vary(1);
    const w1 = vary(.32), w2 = vary(.3), s1 = 1 + vary(.12), s2 = 1 + vary(.12), bend = x => Math.sin(x * .0165 + .4 + w1) * 15 * s1 + Math.sin(x * .0071 + 1.2 + w2) * 17 * s2, turn = x => Math.atan2(bend(x + .5) - bend(x - .5), 1);
    const lucky = seed && (rnd() < LUCK || force.rare), where = 8 + Math.floor(rnd() * 3); let set = seed ? deal(rnd) : CLASSIC.slice(); if (lucky) set[where] = RARE;
    // what's on the ground between jumps: nothing, rollers, or a boardwalk over a gully
    let was = ''; const LINE = set.map((J, i) => { const k = (tune.wild || {})[J.id] || 1, e = (tune.ease || {})[J.id] || 0, f = rnd(), way = !seed || !i || J.big ? '' : f < .34 ? 'rollers' : f < .67 ? 'bridge' : '', feature = way === was ? '' : way; was = feature; const from = i ? set[i - 1].v : J.v;
      return Object.assign({ R: 9 }, J, { v: J.v * (1 + vary(.035) * k - .02 * e), lip: J.lip + vary(2.2) * k, t: J.t * (1 + vary(.05) * k + .08 * e), run: seed ? Math.max(feature ? 0 : -4, vary(3) * k) + Math.max(0, from - J.v) * 1.6 : 0, feature }); });
    // same length of film every take: work out how long this line is, then share the difference among the run-ups
    if (seed) { const over = lay(LINE, bend, turn, seed).finish.x - LENGTH, room = J => J.big ? 0 : 1, n = LINE.reduce((s, J) => s + room(J), 0); for (const J of LINE) if (room(J)) J.run = Math.max(J.feature ? -1 : -4, J.run - over / n); }
    return lay(LINE, bend, turn, seed);
  }
  function lay(LINE, bend, turn, seed) {
    const P = [[0, 0]]; let x = 0, y = 0; const to = (a, b) => { P.push([x = a, y = b]); };
    const line = (len, a) => { for (let s = 0; s < len; s += .5) to(x + Math.cos(a) * .5, y + Math.sin(a) * .5); };
    const arc = (a, b, R) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) * R / .4)); for (let i = 1; i <= n; i++) { const q = a + (b - a) * (i - .5) / n, d = Math.abs(b - a) * R / n; to(x + Math.cos(q) * d, y + Math.sin(q) * d); } };
    const jumps = []; let swap = null; line(26, SLOPE); const decks = [], gullies = [];
    for (const J of LINE) {
      const a = J.lip * RAD, flat = (J.big ? 26 : 13) + J.run;
      if (J.feature === 'rollers') { const n = Math.max(2, Math.round((flat - 2) / 4.6)), len = (flat - 2) / n, x0 = x, y0 = y; for (let i = 1; i <= n * 14; i++) { const d = i / 14 * len; to(x0 + Math.cos(SLOPE) * d, y0 + Math.sin(SLOPE) * d + .21 * (1 - Math.cos(i / 14 * Math.PI * 2))); } line(2, SLOPE); }
      else if (J.feature === 'bridge') { const x0 = x + .8; line(flat - 1.5, SLOPE); gullies.push([x0, x]); decks.push({ from: x0 - .5, to: x + .5, bridge: 1 }); line(1.5, SLOPE); }
      else line(flat, SLOPE);
      const foot = x, footY = y; arc(SLOPE, a, J.R); const lx = x, ly = y, lazy = J.v * .9, vx = lazy * Math.cos(a), vy = lazy * Math.sin(a), X = lx + vx * J.t, Y = ly + vy * J.t - G / 2 * J.t * J.t, phi = Math.atan2(vy - G * J.t, vx) * .74, back = 2.6, kx = X - back, ky = Y - Math.tan(phi) * back;
      // a lazy takeoff just reaches the landing; a good pop sails further down it. Now drop off the back of the lip, across the gap, up to the top of the landing
      const dip = Math.min(ly, ky) - (J.deep ? 3 : 1.7), wide = kx - lx; to(lx + .5, ly - .35); to(lx + 1.5, ly - 1.3); for (let i = 1; i < 12; i++) { const f = i / 12, e = f * f * (3 - 2 * f), px = lx + 1.5 + (wide - 1.5) * f, top = ly - 1.3 + (ky - ly + 1.3) * e; to(px, top + (dip - top) * Math.sin(f * Math.PI) * .75); } to(kx, ky);
      if (J.wood) decks.push({ from: foot, to: lx, y: footY, kx }); jumps.push(Object.assign({ x: lx, y: ly, a, kx, land: X, phi }, J)); { // the landing is long enough for a perfect pop at a sensible speed. Come in too hot and you'll sail past it
        const V = J.v * 1.1, ux = V * Math.cos(a), uy = V * Math.sin(a) + POP; let t = J.t, far = X; while (t < 6) { const px = lx + ux * t, py = ly + uy * t - G / 2 * t * t; if (py <= Y + Math.tan(phi) * (px - X)) { far = px; break; } t += .01; } line(back + (far - X) / Math.cos(phi) + 2.5, phi); jumps[jumps.length - 1].last = x; jumps[jumps.length - 1].best = t; } arc(phi, SLOPE, 15);
      if (jumps.length === 6) { // halfway: a ledge with the second bike waiting at the edge, and a steep drop below it
        line(12, SLOPE); arc(SLOPE, -.02, 12); line(11, -.02); swap = { x, y, from: x - 12, stop: x - 2.6, bike: x - 1.15 }; to(x + .12, y - 3.3); line(17, -.47); arc(-.47, SLOPE, 20); line(8, SLOPE); }
    }
    // the end of the ridge: a flat bluff, then nothing but air and ocean
    line(20, SLOPE); arc(SLOPE, .015, 22); line(17, .015); const finish = { x, y, from: x - 19, stop: x - 2.4 }; to(x + .5, y - 5); to(x + 2.5, y - 17); to(x + 9, y - 36); line(34, -.22); const L = x, n = Math.floor(L / DX), h = new Float64Array(n + 1); let j = 0; for (let i = 0; i <= n; i++) { const q = i * DX; while (j < P.length - 2 && P[j + 1][0] < q) j++; const A = P[j], B = P[j + 1]; h[i] = A[1] + (B[1] - A[1]) * Math.max(0, Math.min(1, (q - A[0]) / (B[0] - A[0] || 1))); }
    // the natural hillside under the dirt: never above the trail
    const lo = new Float64Array(n + 1), base = new Float64Array(n + 1), W = 44; for (let i = 0; i <= n; i++) { let m = 1e9; for (let k = -W; k <= W; k += 2) m = Math.min(m, h[Math.max(0, Math.min(n, i + k))]); lo[i] = m; } for (let i = 0; i <= n; i++) { let t = 0, c = 0; for (let k = -W; k <= W; k += 2) { t += lo[Math.max(0, Math.min(n, i + k))]; c++; } base[i] = Math.min(h[i], t / c); }
    // under a wooden ramp the hill just carries on, so the ramp stands on legs. Under a boardwalk there's a gully
    const dirt = Float64Array.from(h), gully = new Float64Array(n + 1), ease = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); };
    for (const D of decks) if (!D.bridge) { const mid = D.to + (D.kx - D.to) * .55; for (let i = Math.max(0, Math.floor(D.from / DX)); i <= n && i * DX < mid; i++) { const q = i * DX, hill = D.y + Math.tan(SLOPE) * (q - D.from) - .12 * ease((q - D.from) / 1.2), f = ease((q - D.to - .6) / (mid - D.to - .6)); dirt[i] = Math.min(h[i], Math.max(base[i], hill * (1 - f) + h[i] * f)); } }
    for (const [a, b] of gullies) for (let i = Math.floor(a / DX); i <= b / DX && i <= n; i++) gully[i] = 1.5 * ease(Math.min(i * DX - a, b - i * DX) / 2.6);
    const at = arr => q => { const f = Math.max(0, Math.min(n - 1.001, q / DX)), i = Math.floor(f); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); }, H = at(h);
    return { seed, L, finish, bend, turn, swap, end: finish.stop, jumps, h: H, base: at(base), dirt: at(dirt), gully: at(gully), decks, planks: q => decks.some(D => q >= D.from && q <= D.to), slope: q => Math.atan2(H(q + .3) - H(q - .3), .6), G };
  }
  const LENGTH = build(0).finish.x;
  window.Course = { build, POP, PIECES, ONE, RARE };
})();
