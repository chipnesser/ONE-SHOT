// How the bike rides in Free Ride: grip, sliding, pumping, air and landing. No graphics in here. Feel numbers are at the top.
(function () {
  const G = 9.8, FEEL = {
    pedal: 2.4, top: 13.5,  // pedalling helps up to about here. The rest of your speed comes from the hill
    brake: 5.5, drag: .0062, roll: .25,
    grip: .74,              // sideways hold on flat dirt, in Gs. Berms add to it
    loose: .58,             // how much of that hold hard braking takes away: this is the drift
    swing: 1.1,             // how much further the back end comes round while braking
    twist: 2.6,             // turning in the air
    pump: 2.6, hop: 1.1, pop: 2.4, hard: 11.5
  };
  const TRICKS = { back: ['Backflip', .95], front: ['Frontflip', .95], spin: ['360', .85], whip: ['Tailwhip', .7], bars: ['Barspin', .5], superman: ['Superman', .78], nohands: ['No-hander', .55], table: ['Tabletop', .66] };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), { clamp } = Hill, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function normal(x, z, y) { const e = .28, a = (Hill.ground(x + e, z, y) - Hill.ground(x - e, z, y)) / (2 * e), b = (Hill.ground(x, z + e, y) - Hill.ground(x, z - e, y)) / (2 * e), k = Math.hypot(a, 1, b); return [-a / k, 1 / k, -b / k]; }
  // on a ramp the lip is a cliff edge, so take the slope from just behind it
  function surface(x, z, y) { const R = Hill.ramp(x, z); if (R) { const b = R.x + R.len - .3; if (x > b) x = b; if (x < R.x + .3) x = R.x + .3; const q = R.wide / 2 - .3; z = clamp(z, R.z - q, R.z + q); } return normal(x, z, y); }
  // how long until you come down. Small hops are too short for tricks, so they aren't offered
  function hangtime(B) { let x = B.x, y = B.y, z = B.z, vy = B.v[1], t = 0; while (t < 5) { t += .04; vy -= G * .04; x += B.v[0] * .04; y += vy * .04; z += B.v[2] * .04; if (t > .06 && y <= Hill.ground(x, z, y + .3)) break; } return t; }
  function create(x = 2) { const z = Hill.trail(x), h = Math.atan(Hill.lean(x)); return { x, z, y: Hill.ground(x, z), v: [Math.cos(h) * 5, (Hill.dirt(x + .5, z) - Hill.dirt(x - .5, z)) * 5, Math.sin(h) * 5], h, yaw: 0, air: false, airT: 0, hang: 0, load: 1, slip: 0, slide: 0, speed: 5, pitch: 0, bank: 0, lean: 0, squat: 0, held: 0, down: false, charge: 0, trick: null, did: [], t: 0, over: null, safe: x, n: [0, 1, 0] }; }
  // in: { steer -1..1, go -1 (hard brake) .. 1 (full pedal), pump, trick }
  function step(B, I, dt) {
    const ev = []; if (B.over) return ev; B.t += dt; const v = B.v, steer = clamp(I.steer || 0, -1, 1), brake = Math.max(0, -I.go), pedal = Math.max(0, I.go);
    B.squat += ((I.pump ? 1 : 0) - B.squat) * Math.min(1, dt * 14); if (I.pump) B.held += dt; const let_go = B.down && !I.pump; B.down = !!I.pump;
    if (!B.air) {
      const n = B.n = surface(B.x, B.z, B.y), c = Math.cos(B.h), s = Math.sin(B.h), fy = -(n[0] * c + n[2] * s) / n[1], k = Math.hypot(1, fy), f = [c / k, fy / k, s / k], r = [f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]];
      v[1] -= G * dt; let u = dot(v, f), w = dot(v, r), up = dot(v, n); B.load += (clamp(-up / dt / G, 0, 4) - B.load) * Math.min(1, dt * 12);
      if (pedal) u += FEEL.pedal * pedal * clamp((FEEL.top - u) / 3, 0, 1) * dt; u -= (FEEL.drag * u * Math.abs(u) + Math.sign(u) * FEEL.roll) * dt; if (brake) u -= Math.sign(u) * Math.min(Math.abs(u) / dt, FEEL.brake * brake * brake) * dt;
      const tip = n[2] * c - n[0] * s, into = Math.max(0, tip * (Math.abs(steer) > .08 ? Math.sign(steer) : -Math.sign(w))), fast = Math.max(1, Math.abs(u)), tight = Math.min(.24, 12.5 / (fast * fast)) * (1 + 1.3 * into), sa = Math.atan2(w, Math.max(.5, u));
      let turn = u * tight * steer * (1 + FEEL.swing * brake); if (Math.abs(sa) > .75 && Math.sign(turn) === -Math.sign(sa)) turn *= Math.max(0, 1 - (Math.abs(sa) - .75) / .45); turn += sa * 3.4 * (1 - .8 * Math.abs(steer)); B.yaw += (turn - B.yaw) * Math.min(1, dt * 9); B.h += B.yaw * dt;
      const hold = G * (FEEL.grip * (1 - FEEL.loose * brake) + 1.5 * into) * clamp(B.load, .4, 1.6); w -= clamp(w * 10, -hold, hold) * dt; B.slip = sa; B.slide = clamp((Math.abs(w) - .9) / 3, 0, 1); u *= 1 - Math.min(.7, Math.abs(sa)) * .38 * dt;
      // pumping: squat while the ground is pushing up at you, let go, and it gives you speed. On a ramp, or on the flat, you hop instead
      const R = Hill.ramp(B.x, B.z), onRamp = (R && B.y > Hill.dirt(B.x, B.z) + .05) || (Hill.lip && Hill.lip(B.x, B.z)); if (I.pump) B.charge = Math.min(1, B.charge + Math.max(0, B.load - 1.12) * dt * 2.4);
      let hop = 0; if (let_go) { const legs = B.held < .3 ? .35 + B.held / .3 * .65 : B.held < 1.2 ? 1 : Math.max(.3, 1 - (B.held - 1.2)); if (onRamp) hop = FEEL.hop + FEEL.pop * legs; else if (B.charge > .22) { u += FEEL.pump * B.charge; ev.push(['pump', B.charge]); } else hop = FEEL.hop + .9 * legs; B.held = 0; B.charge = 0; }
      const away = up > .045 ? up : 0; for (let i = 0; i < 3; i++) v[i] = f[i] * u + r[i] * w + n[i] * (away + hop); B.speed = u;
      B.x += v[0] * dt; B.y += v[1] * dt; B.z += v[2] * dt; const g = Hill.ground(B.x, B.z, B.y + .3), gap = B.y - g; if (hop || away || gap > .14) { B.air = true; B.airT = 0; B.did = []; B.trick = null; B.spun = 0; B.hang = hangtime(B); ev.push(['off', hop, onRamp]); } else B.y = g;
      const want = Math.atan2(f[1], Math.hypot(f[0], f[2])); B.pitch += (want - B.pitch) * Math.min(1, dt * 18); B.bank += (Math.asin(clamp(tip, -1, 1)) - B.bank) * Math.min(1, dt * 8); B.lean += (clamp(Math.atan(u * B.yaw / G) , -.95, .95) - B.lean) * Math.min(1, dt * 7);
      if (B.x > B.safe + 14 && Math.abs(B.z - Hill.trail(B.x)) < 9) B.safe = B.x;
    } else {
      B.airT += dt; B.slide = 0; B.load *= 1 - Math.min(1, dt * 8); if (let_go) { B.held = 0; B.charge = 0; } v[1] -= G * dt; B.x += v[0] * dt; B.y += v[1] * dt; B.z += v[2] * dt; B.yaw += (steer * FEEL.twist - B.yaw) * Math.min(1, dt * 7); B.h += B.yaw * dt; B.spun += B.yaw * dt; B.lean += (steer * .35 - B.lean) * Math.min(1, dt * 5); B.bank *= 1 - Math.min(1, dt * 2);
      const flat = Math.hypot(v[0], v[2]); B.pitch += (Math.atan2(v[1], flat) * .8 - B.pitch) * Math.min(1, dt * 4); B.speed = flat;
      if (B.trick) { B.trick.p += dt / TRICKS[B.trick.id][1]; if (B.trick.p >= 1) { B.did.push(B.trick.id); ev.push(['did', B.trick.id]); B.trick = null; } } else if (I.trick && B.hang - B.airT > TRICKS[I.trick][1] * .6) { B.trick = { id: I.trick, p: 0 }; ev.push(['start', I.trick]); }
      const g = Hill.ground(B.x, B.z, B.y - v[1] * dt + .3); if (B.y <= g) land(B, g, ev);
    }
    if (Math.hypot(B.x - (B.wasX || 0), B.z - (B.wasZ || 0)) > 6) { B.wasX = B.x; B.wasZ = B.z; B.stall = 0; } else if (!brake) B.stall = (B.stall || 0) + dt; if (B.stall > 5) { B.safe = B.x + 14; crash(B, ev, 'Bogged down'); } // stuck in a dip: put him back on the trail just past it
    const T = Hill.trees.find(t => Math.abs(t.x - B.x) < .2 + (t.r || .4) && Math.abs(t.z - B.z) < .2 + (t.r || .4) && B.y - Hill.dirt(t.x, t.z) < 3.2); if (T && Math.hypot(v[0], v[2]) > 2.5) crash(B, ev, 'Tree!'); else if (Hill.lost(B.x, B.z)) crash(B, ev, 'Lost the trail');
    if (B.x > Hill.END && !B.over) { B.over = 'done'; ev.push(['done']); } return ev;
  }
  const crash = (B, ev, why) => { if (!B.over) { B.over = 'crash'; ev.push(['crash', why]); } };
  function land(B, g, ev) {
    const v = B.v, n = surface(B.x, B.z, g), hit = -dot(v, n), sa = wrap(Math.atan2(v[2], v[0]) - B.h), flat = Math.hypot(v[0], v[2]); B.y = g; if (B.trick && B.trick.p > .82) { B.did.push(B.trick.id); B.trick = null; }
    if (B.trick && B.trick.p < .2) B.trick = null; if (B.trick) return crash(B, ev, 'Ran out of air'); if (hit > FEEL.hard) return crash(B, ev, 'Landed flat'); if (Math.abs(sa) > 1.3 && flat > 4) return crash(B, ev, 'Landed sideways');
    for (let i = 0; i < 3; i++) v[i] += n[i] * Math.max(0, hit); B.air = false; B.n = n; B.load = 1; const q = hit < 6 && Math.abs(sa) < .4 ? 2 : hit < 9 && Math.abs(sa) < .8 ? 1 : 0; ev.push(['land', q, B.did.slice(), B.airT, hit]); B.did = [];
  }
  // the computer rider follows the trail. Used for the title screen and as a test. brakeIn: slows for berms instead of trusting them
  function auto(B, o = {}) { const L = 5 + Math.hypot(B.v[0], B.v[2]) * .55, x = B.x + L * .8, z = Hill.trail(x) + (o.off == null ? Hill.line ? Hill.line(x) : 0 : o.off * (Hill.line(x) / 1.5)) * Math.sqrt(1 + Hill.lean(x) ** 2) + (o.wide || 0) * -Math.sign(Hill.curve(B.x + 3)) * Hill.ease(Math.abs(Hill.curve(B.x + 3)) / .04), a = wrap(Math.atan2(z - B.z, x - B.x) - B.h); return { steer: B.air ? 0 : clamp(a * 2.2, -1, 1), go: o.go == null ? .6 : o.go, pump: false, trick: null }; }
  window.Bike = { create, step, auto, TRICKS, FEEL, wrap };
})();
