// The rules: rolling, popping, flipping, tricks, landing, scoring. No graphics in here.
(function () {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // secs: how long a trick takes. pts: what it's worth
  const TRICKS = { whip: { name: 'Tailwhip', secs: .72, pts: 350 }, bars: { name: 'Barspin', secs: .48, pts: 200 }, superman: { name: 'Superman', secs: .78, pts: 300 }, spin: { name: '360', secs: .82, pts: 400 }, nohands: { name: 'No-hander', secs: .55, pts: 250 }, table: { name: 'Tabletop', secs: .66, pts: 300 } };
  // mixes with a name of their own. Each pays extra the first time you land it in a take
  const COMBOS = [['Truckdriver', 'spin', 'bars'], ['Cork 3', 'back', 'spin'], ['Flipwhip', 'back', 'whip'], ['Front Flipwhip', 'front', 'whip'], ['3-Whip', 'spin', 'whip'], ['Superflip', 'back', 'superman'], ['Look Ma', 'back', 'nohands'], ['Lawn Dart', 'front', 'superman'], ['Flat Spin', 'spin', 'table'], ['Turntable', 'whip', 'table'], ['Juggler', 'bars', 'nohands'], ['Blind Faith', 'front', 'nohands']].map(([name, ...set]) => ({ name, set }));
  const FEEL = { flip: 7.4, perfect: .24, good: .6, sketchy: 1.0, finish: .8 }; // flip: turning speed. The rest are landing angles, in radians
  // how springy your legs are after holding a tuck for this long: best around half a second to a second, then they burn out
  const legs = h => h < .3 ? .35 + h / .3 * .65 : h < 1.05 ? 1 : Math.max(.12, 1 - (h - 1.05) / .75);
  function create(C) { return { C, x: 4, y: C.h(4), v: 7, vx: 7, vy: 0, air: false, airT: 0, pitch: C.slope(4), w: 0, crouch: 0, held: false, pop: 0, trick: null, did: [], next: 0, mult: 1, score: 0, over: null, seen: {}, past: null, names: null, call: null, mixes: {}, count: 0, style: 0, best: '', t: 0, wasHeld: 0, bike: 0, swap: null, tapped: 9 }; }
  // in: { hold, flip (-1 front .. 1 back), trick }. Returns a list of things that happened, for sound and pictures
  function step(R, inp, dt) {
    const C = R.C, ev = []; if (R.over) return ev; R.t += dt; const J = C.jumps[R.next];
    if (!R.air) {
      R.tapped = inp.hold && !R.held ? 0 : R.tapped + dt; const X = C.swap; if (!R.bike && !R.swap && R.x >= X.from) { R.swap = { t: 0, phase: 'roll', u: 0 }; ev.push(['slow']); }
      if (R.swap) { change(R, X, inp, dt, ev); return ev; }
      if (R.final || R.x >= C.finish.from) { finale(R, C.finish, dt, ev); return ev; }
      const top = J ? J.v : 9, down = !!inp.hold; R.v += (top * (down && J ? 1.3 : .9) - R.v) * Math.min(1, dt * (down ? .95 : 2)); R.crouch += ((down ? 1 : 0) - R.crouch) * Math.min(1, dt * 12);
      // tucked: faster and faster
      if (down) { R.wasHeld += dt; R.rel = 0; } else if (R.held) { R.rel = 1e-6; R.charge = legs(R.wasHeld); R.wasHeld = 0; } else if (R.rel) R.rel += dt; R.held = down;
      const a = C.slope(R.x); R.x += Math.cos(a) * R.v * dt; R.y = C.h(R.x); R.pitch += wrap(a - R.pitch) * Math.min(1, dt * 22); R.w = 0;
      if (J && R.x >= J.x) { // off the lip: let go just before it for the biggest pop
        const late = R.held ? .5 : R.rel || 9, snap = Math.max(0, Math.min(1, 1 - (late - .05) / .4)), lift = snap * (R.held ? .3 : R.charge || 0), q = lift > .86 ? 3 : lift > .5 ? 2 : lift > .1 ? 1 : 0, V = Math.max(J.v * .9, Math.min(J.v * 1.27, R.v)); R.tired = R.held ? R.wasHeld > 1.4 : R.charge < .6 && R.rel > 0 && R.rel < 1; R.lift = lift; R.how = R.held ? 'held' : !R.rel || R.rel > 1 ? 'none' : R.tired ? 'tired' : R.rel > .19 ? 'early' : 'good'; R.air = true; R.airT = 0; R.vx = V * Math.cos(J.a); R.vy = V * Math.sin(J.a) + lift * Course.POP; R.y = J.y; R.x = J.x; R.pitch = J.a; R.did = []; R.trick = null; R.popped = q; R.held = false; R.rel = 0; R.wasHeld = 0; ev.push(['pop', q, J]);
      }
      return ev;
    }
    R.airT += dt; R.crouch *= 1 - Math.min(1, dt * 6); R.vy -= C.G * dt; R.x += R.vx * dt; R.y += R.vy * dt; const path = Math.atan2(R.vy, R.vx), goal = R.vy > 0 ? path * .9 : path * .9 + (J.phi - path * .9) * Math.min(1, -R.vy / 7), err = wrap(goal - R.pitch), dizzy = 1 + 1.5 * Math.max(0, Math.abs(R.pitch - J.a) / (Math.PI * 2) - 1.9); // on a third flip the bike helps less and less: you have to stop the spin yourself
    if (inp.flip) R.w += (inp.flip * FEEL.flip * (R.bike ? 1.12 : 1) - R.w) * Math.min(1, dt * 10); else if (Math.abs(err) < 1.2 / dizzy) R.w += (err * 5.5 / dizzy - R.w) * Math.min(1, dt * 11 / dizzy); else R.w *= 1 - Math.min(1, dt * .9); // hands off: the bike settles toward the landing once it's close
    R.pitch += R.w * dt;
    if (R.trick) { R.trick.p += dt / TRICKS[R.trick.id].secs; if (R.trick.p >= 1) { R.did.push(R.trick.id); ev.push(['did', R.trick.id]); R.trick = null; } } else if (inp.trick) { R.trick = { id: inp.trick, p: 0 }; ev.push(['start', inp.trick]); }
    if (R.y <= C.h(R.x) && R.x > J.x + .3) land(R, J, ev);
    return ev;
  }
  // the bike swap: roll to a stop on the ledge, step across, run the new bike off the edge and climb on in midair
  // the ending: a long skid to the edge of the bluff, then time to look at the view
  const SKID = 2.1, LINGER = 8.2;
  function finale(R, F, dt, ev) {
    if (!R.final) { R.final = { t: 0, yaw: 0, u: 0, v0: R.v }; ev.push(['finale']); } const S = R.final, C = R.C; S.t += dt; R.crouch *= 1 - Math.min(1, dt * 4); const q = Math.min(1, S.t / SKID), pow = Math.max(1.6, S.v0 * SKID / (F.stop - F.from)); R.x = F.from + (F.stop - F.from) * (1 - (1 - q) ** pow); R.v = (F.stop - F.from) * pow / SKID * (1 - q) ** (pow - 1); R.y = C.h(R.x); R.pitch += wrap(C.slope(Math.min(R.x, F.x - 1)) - R.pitch) * Math.min(1, dt * 12);
    const y = Math.max(0, Math.min(1, (q - .3) / .6)); S.yaw = y * y * (3 - 2 * y) * .5; S.u = q < 1 ? q : 1 + (S.t - SKID) / 3; S.rest = Math.max(0, Math.min(1, (S.t - SKID + .25) / .6));
    if (q >= 1 && !S.done) { S.done = true; R.count = Object.keys(R.seen).length; R.style = R.count * R.count * 100; R.score += R.style; ev.push(['stopped']); } if (S.t > SKID + LINGER) { R.over = 'wrap'; ev.push(['wrap']); }
  }
  const ROLL = 1.55, STEP = 1.25, RUN = .5;
  function change(R, X, inp, dt, ev) {
    const S = R.swap, C = R.C; S.t += dt; R.held = !!inp.hold; const e = q => q * q * (3 - 2 * q); R.crouch *= 1 - Math.min(1, dt * 5); S.u = Math.min(1, S.t / (ROLL + STEP + RUN));
    if (S.t < ROLL) { const q = S.t / ROLL, k = 1 - (1 - q) * (1 - q); R.v = 2 * (X.stop - X.from) / ROLL * (1 - q); R.x = X.from + (X.stop - X.from) * k; R.y = C.h(R.x); R.pitch += wrap(C.slope(R.x) - R.pitch) * Math.min(1, dt * 14); S.p = q; return; }
    if (S.phase === 'roll') { S.phase = 'step'; ev.push(['step']); }
    if (S.t < ROLL + STEP) { S.p = (S.t - ROLL) / STEP; R.v = 0; R.x = X.stop + (X.bike - X.stop) * e(S.p); R.y = C.h(R.x); R.pitch = C.slope(X.bike); return; }
    if (S.t < ROLL + STEP + RUN) { S.phase = 'run'; S.p = (S.t - ROLL - STEP) / RUN; R.x = X.bike + (X.x - .05 - X.bike) * S.p * S.p; R.v = 4; R.y = C.h(R.x); R.pitch = C.slope(X.bike); return; }
    if (S.phase !== 'drop') { S.phase = 'drop'; S.a = 0; S.ok = R.tapped < .55; R.vx = 6.4; R.vy = 1.7; R.x = X.x + .15; R.y = X.y; R.pitch = 0; ev.push(['leap', S.ok]); }
    S.a += dt; S.p = Math.min(1, S.a / .95); R.vy -= C.G * dt; R.x += R.vx * dt; R.y += R.vy * dt; R.pitch += wrap(Math.atan2(R.vy, R.vx) * .75 - R.pitch) * Math.min(1, dt * 5);
    if (R.y <= C.h(R.x)) { const pts = S.ok ? 1000 * R.mult : 0; R.score += pts; if (pts) R.mult = Math.min(12, R.mult + 1); R.bike = 1; R.y = C.h(R.x); R.v = 9.5; R.swap = null; R.crouch = .9; ev.push(['swapped', S.ok, pts]); }
  }
  function land(R, J, ev) {
    const C = R.C, a = C.slope(R.x), off = Math.abs(wrap(R.pitch - a)); if (R.trick && R.trick.p >= FEEL.finish) { R.did.push(R.trick.id); R.trick = null; }
    R.y = C.h(R.x); const cased = R.x < J.kx - .4; if (R.trick || off > FEEL.sketchy) { R.over = 'cut'; ev.push(['crash', R.trick ? 'Ran out of air' : wrap(R.pitch - a) > 0 ? 'Too far back' : 'Over the front']); return; }
    const turns = Math.round((R.pitch - a) / (Math.PI * 2)), n = Math.abs(turns), words = [], times = ['', '', 'Double ', 'Triple ', 'Quad '], els = {}; let pts = 0, count = n; if (n) { els[turns > 0 ? 'back' : 'front'] = n; words.push(times[Math.min(4, n)] + (turns > 0 ? 'Backflip' : 'Frontflip')); pts += [0, 600, 1700, 3200, 5000][Math.min(4, n)] * (turns < 0 ? 1.2 : 1); }
    for (const id in TRICKS) { const c = R.did.filter(d => d === id).length; if (!c) continue; els[id] = c; count += c; words.push(times[Math.min(4, c)] + TRICKS[id].name); pts += TRICKS[id].pts * c * (1 + (c - 1) * .35); }
    const deep = R.x > J.last; if (R.x > J.last + 7) { R.over = 'cut'; ev.push(['crash', 'Way too fast']); return; } const tight = Math.max(.6, 1 - .18 * Math.max(0, n - 1)), q = cased || deep || off > FEEL.good * tight ? 0 : off > FEEL.perfect * tight ? 1 : 2, name = words.join(' + '), kinds = Object.keys(els).length, again = R.seen[name] || 0; pts *= 1 + Math.max(0, kinds - 1) * .5; if (R.popped === 3) pts += 100;
    // fresh ideas pay. The same trick again pays half, then a quarter, then next to nothing, and stops raising your multiplier
    const old = R.past && R.past[R.next] || [], tag = !name ? '' : again ? 'again' : old.length && old[old.length - 1] === name ? 'same' : old.length > 1 && !old.includes(name) ? 'new' : '', twice = old.length > 1 && old[old.length - 2] === name; pts *= again ? [1, .5, .25, .1][Math.min(3, again)] : tag === 'new' ? 1.3 : tag === 'same' ? twice ? .6 : .8 : 1;
    const mix = COMBOS.find(m => !R.mixes[m.name] && m.set.every(k => els[k])); if (mix && q) { R.mixes[mix.name] = 1; if (!again) pts *= 1.3; } if (name) R.seen[name] = again + 1; pts = Math.round(pts * [.6, 1, 1.5][q] / 10) * 10 * R.mult;
    let called = 0; if (R.call && !R.call.done && q && R.call.set.every(k => els[k])) { R.call.done = true; called = 2000 * R.mult; } const own = R.names && R.names[name], label = own || (mix && q && count <= 2 ? mix.name : name);
    R.score += pts + called; if (pts > (R.top || 0) && name) { R.top = pts; R.best = label; } if (name) R.mult = q ? Math.min(12, R.mult + (again ? 0 : q === 2 ? 1 : .5)) : Math.max(1, Math.floor(R.mult / 2)); else if (!q) R.mult = Math.max(1, R.mult - 1);
    R.pitch = wrap(R.pitch); R.air = false; R.v = Math.min(J.v * 1.12, Math.hypot(R.vx, R.vy) * Math.cos(Math.atan2(R.vy, R.vx) - a)); R.next++; R.did = []; R.w = 0; ev.push(['land', q, label, pts, tag, deep, { key: name, els, count, called, mix: mix && q ? mix.name : '', own: !!own }]);
  }
  // the computer rider: runs the title screen, and doubles as a test
  const SMALL = [['bars'], ['whip'], ['nohands'], ['bars']], MID = [['spin'], ['superman'], ['F'], ['table']], HUGE = [['F', 'bars'], ['whip', 'bars'], ['F'], ['f']];
  function auto(R) {
    const J = R.C.jumps[R.next], o = { hold: false, flip: 0, trick: null }; if (!J) return o; if (!R.air) { if (R.swap) { o.hold = R.swap.phase === 'run' && R.swap.p > .3; return o; } const s = (J.x - R.x) / Math.max(6, R.v); o.hold = s < .6 && s > .05; return o; }
    const plan = J.t > 2.3 ? ['F', 'F', 'superman'] : (J.t < 1.36 ? SMALL : J.t < 1.62 ? MID : HUGE)[R.next % 4], turns = plan.filter(p => p === 'F' || p === 'f').length, dir = plan.includes('f') ? -1 : 1, tricks = plan.filter(p => TRICKS[p]); if (turns) { const turned = (R.pitch - J.a) * dir, need = turns * Math.PI * 2 - (dir > 0 ? J.a - J.phi : J.phi - J.a) - .75; if (turned < need) o.flip = dir; }
    if (!R.trick && R.did.length < tricks.length && R.airT > .08) o.trick = tricks[R.did.length]; return o;
  }
  window.Ride = { COMBOS, legs, create, step, auto, TRICKS, FEEL, wrap };
})();
