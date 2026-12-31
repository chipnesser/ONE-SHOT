// Pork Chop at Quarry Ridge, Fitchburg, Wisconsin. Miles's favorite. No graphics in here.
// Real numbers: 2,169 feet long, 115 feet down, downhill only. The bends and the order of the jumps were read off first-person ride videos,
// so they're close, not surveyed. s is metres along the trail, d is metres right of its middle. Change a line below to move something
(function () {
  const LONG = 661, DROP = 35, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
  // which way the trail points: [s, degrees], plus is right
  const WAY = [[0, 6], [10, 6], [26, -20], [44, 2], [60, 6], [100, 0], [118, -6], [136, 14], [152, 4], [196, 0], [216, -36], [238, -50], [268, 36], [292, 32], [350, 29], [394, 21], [410, 36], [438, 4], [470, -14], [520, -8], [578, -4], [598, -12], [624, 46], [646, -16], [661, -6]];
  // the jumps, in order. All dirt, all rollable unless there's a gap. face: ramp length, top: flat bit, h: height. at, w: middle and half width
  const JUMPS = [
    { s: 50, h: .55, face: 3.2, top: 2.5 }, { s: 70, h: .8, face: 3.6, top: 4 }, { s: 93, h: 1, face: 3.8, top: 5, stone: 1 }, // the third has a stone-paved lip
    { s: 160, h: .9, face: 3.8, top: 4.5 }, { s: 183, h: .6, face: 3.2, top: 3 },
    { s: 288, h: 1.7, face: 4.6, top: 8.5, at: -1.6, w: 1.15, gap: 1, name: 'Black side' }, { s: 288, h: .9, face: 4.4, top: 5, at: 1.5, w: 1.15, name: 'Blue side' }, // it splits: left is the big gap, right is the easy way
    { s: 338, h: 1.8, face: 4.8, top: 9, at: -1.6, w: 1.15, gap: 1, name: 'Black side' }, { s: 338, h: 1, face: 4.4, top: 5.5, at: 1.5, w: 1.15, name: 'Blue side' },
    { s: 384, h: .7, face: 3.4, top: 3.5 }, { s: 470, h: 1, face: 3.8, top: 5 }, { s: 498, h: 1.1, face: 4, top: 5.5 }, { s: 548, h: .5, face: 3, top: 2 }, { s: 588, h: .95, face: 3.8, top: 4.5 }
  ];
  // the log ride: a flattened log along the left edge
  const LOG = { s: 520, len: 11, at: -2.3, w: .3, h: .42 };
  const ROCKS = [[24, -3, .9], [46, 1.9, .6], [48, 2.3, .5], [76, 2.4, .55], [78, 2.9, .7], [79.5, 2.2, .4], [163, -2.3, .6], [165, -2.7, .75], [166.5, -2.2, .45], [168, -2.8, .55], [196, 2.1, .4], [556, -3, .8], [585, -2.2, .45], [586, -2.6, .55], [587.5, -2.3, .4]];
  const LOGS = [[60, 6, 7], [128, -5, 6], [352, 5, 8], [500, 5.5, 7], [530, -5, 9], [612, -5.5, 6], [634, 3.6, 8], [640, 4.6, 7], [650, -3, 9], [656, 2.7, 8]];
  // walk the trail once to get a table of where everything is
  const D = .5, NS = Math.round(LONG / D) + 160, X = [0], Z = [0], Y = [0], way = s => { let i = 0; while (i < WAY.length - 2 && WAY[i + 1][0] < s) i++; const [a, p] = WAY[i], [b, q] = WAY[i + 1]; return (p + (q - p) * ease((s - a) / (b - a))) * Math.PI / 180; };
  const steep = s => .045 + .055 * Math.exp(-(((s - 72) / 34) ** 2)) + .06 * Math.exp(-(((s - 252) / 26) ** 2)) + .035 * Math.exp(-(((s - 470) / 40) ** 2)); let sum = 0; for (let s = 0; s < LONG; s += D) sum += steep(s) * D; const fix = DROP / sum;
  for (let i = 1; i <= NS; i++) { const s = (i - .5) * D, h = way(s); X.push(X[i - 1] + Math.cos(h) * D); Z.push(Z[i - 1] + Math.sin(h) * D); Y.push(Y[i - 1] - (s < 10 ? .02 : steep(s)) * fix * D); }
  const DX = .5, N = Math.floor(X[NS] / DX), S = [], T = []; for (let i = 0, j = 0; i <= N; i++) { const x = i * DX; while (j < NS - 1 && X[j + 1] < x) j++; const f = (x - X[j]) / (X[j + 1] - X[j]); S.push(Z[j] + (Z[j + 1] - Z[j]) * f); T.push((j + f) * D); }
  const SL = S.map((_, i) => (S[Math.min(N, i + 1)] - S[Math.max(0, i - 1)]) / ((Math.min(N, i + 1) - Math.max(0, i - 1)) * DX)), CU = S.map((_, i) => { const a = Math.max(1, Math.min(N - 1, i)); return (S[a + 1] - 2 * S[a] + S[a - 1]) / (DX * DX) / (1 + SL[a] ** 2) ** 1.5; }), CS = CU.map((_, i) => { let t = 0, n = 0; for (let k = -5; k <= 5; k++) if (CU[i + k] != null) { t += CU[i + k]; n++; } return t / n; });
  const at = A => x => { const f = clamp(x / DX, 0, N - 1.001), i = Math.floor(f); return A[i] + (A[i + 1] - A[i]) * (f - i); }, trail = at(S), lean = at(SL), curve = at(CS), along = at(T), yAt = s => { const f = clamp(s / D, 0, NS - 1.001), i = Math.floor(f); return Y[i] + (Y[i + 1] - Y[i]) * (f - i); }, xAt = s => { const f = clamp(s / D, 0, NS - 1), i = Math.floor(f); return X[i] + (X[Math.min(NS, i + 1)] - X[i]) * (f - i); };
  const side = (x, z) => (z - trail(x)) / Math.sqrt(1 + lean(x) ** 2), wild = (x, z) => Math.sin(x * .13 + z * .19) * .22 + Math.sin(x * .31 - z * .23 + 2) * .14;
  const half = s => 1.35 + (s < 14 ? 7 * (1 - ease((s - 7) / 7)) : 0) + 1.5 * JUMPS.reduce((m, J) => J.gap ? Math.max(m, ease((s - J.s + 9) / 7) * (1 - ease((s - J.s - J.face - J.top - 9) / 7))) : m, 0);
  const landing = J => J.h * 5 + 1.5, place = (x, z, s = along(x), d = side(x, z)) => ({ s, d });
  // how much a jump adds to the ground here
  function bump(J, s, d) { const q = s - J.s; if (q < 0 || q > J.face + J.top + landing(J)) return 0; const w = J.at == null ? 1 - ease((Math.abs(d) - 1.5) / 1.1) : 1 - ease((Math.abs(d - J.at) - J.w) / .45); if (w <= 0) return 0; const y = q < J.face ? (q / J.face) ** 1.7 : q < J.face + J.top ? 1 - (J.gap ? .85 * Math.sin((q - J.face) / J.top * Math.PI) ** .6 : 0) : 1 - ease((q - J.face - J.top) / landing(J)); return J.h * y * w; }
  function dirt(x, z) {
    const s = along(x) + Math.min(0, x) , d = side(x, z), a = Math.abs(d), k = curve(x), bend = ease((Math.abs(k) - .012) / .045), o = -d * Math.sign(k), h = half(s), off = Math.max(0, a - h - .3);
    let y = yAt(Math.max(0, s)) + wild(x, z) * ease(off / 5) + (d < 0 ? 1 : -1) * (.2 * Math.min(off, 26) + .06 * Math.max(0, off - 26)) * ease(off / 2) * ease((s - 6) / 22); // a side hill: up on your left, down on your right
    if (o > .3) y += bend * (o < 3.9 ? 1.9 * ((o - .3) / 3.6) ** 2 : 1.9 * (1 - ease((o - 4.1) / 4)));
    if (s > 200 && s < 215 || s > 350 && s < 378 || s > 540 && s < 582) y += .13 * (1 - Math.cos(s * Math.PI * 2 / 7)) * (1 - ease((a - 1.5) / 1.5)); // rollers
    for (const J of JUMPS) if (s > J.s && s < J.s + 30) y += bump(J, s, d);
    return y;
  }
  const onLog = (x, z) => { const q = along(x) - LOG.s; return q >= 0 && q <= LOG.len && Math.abs(side(x, z) - LOG.at) <= LOG.w; };
  const ground = (x, z, y = 1e9) => { const g = dirt(x, z); if (!onLog(x, z)) return g; const top = g + LOG.h * Math.min(1, (along(x) - LOG.s) / 1.6); return y > top - .5 ? top : g; };
  const lip = (x, z) => { const s = along(x), d = side(x, z); return JUMPS.some(J => s > J.s + .5 && s < J.s + J.face + .3 && Math.abs(d - (J.at || 0)) < (J.at == null ? 1.6 : J.w + .2)); };
  // the split: which line you took. The computer rider goes for the blue side
  const line = x => { const s = along(x); return JUMPS.reduce((m, J) => J.name === 'Blue side' ? Math.max(m, 1.5 * ease((s - J.s + 9) / 6) * (1 - ease((s - J.s - J.face - J.top - 7) / 8))) : m, 0); }, split = (x, z) => { const s = along(x), J = JUMPS.find(J => J.name && s > J.s && s < J.s + J.face + 1 && Math.abs(side(x, z) - J.at) < J.w + .3); return J ? J.name : ''; };
  // the woods: oaks close to the trail, thicker further out, but not on the outside of a berm or where a jump lands wide
  let r = 41; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, trees = [], END = xAt(LONG - 4), taken = {}; for (let go = 0; trees.length < 520 && go < 9000; go++) { const near = rnd() < .4, i = Math.floor((22 + rnd() * (LONG + 20)) / D), a = near ? 4.1 + rnd() * 5 : 7 + rnd() * 34, x = X[Math.min(NS, i)], z = trail(x) + (rnd() < .5 ? -1 : 1) * a * Math.sqrt(1 + lean(x) ** 2), k = curve(x), o = -side(x, z) * Math.sign(k), s = along(x); if (a < half(s) + 2.8 || (Math.abs(k) > .012 && o > 0 && a < 10) || JUMPS.some(J => J.name && s > J.s && s < J.s + 34 && a < 5.6)) continue; const key = Math.round(x / 2.6) + ',' + Math.round(z / 2.6); if (taken[key]) continue; taken[key] = 1; trees.push({ x, z, s: .75 + rnd() * .7, r: .16 + rnd() * .2 }); }
  window.Hills = Object.assign(window.Hills || {}, { pork: { id: 'pork', name: 'Pork Chop', END, RAMPS: [], JUMPS, LOG, ROCKS, LOGS, trees, trail, lean, curve, along, side, half, dirt, ground, lip, line, split, onLog, xAt, ramp: () => null, rise: () => 0, ease, clamp, LONG, lost: (x, z) => x < -9 || Math.abs(side(x, z)) > 34, path: () => X.map((x, i) => [x, Z[i]]) } });
})();
