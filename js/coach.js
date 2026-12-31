// The director: remembers how you ride (only on this device), then asks for something different.
(function () {
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('oneshot-' + k)); localStorage.setItem('oneshot-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const blank = () => ({ takes: 0, by: {}, pops: [], els: [], ever: {}, last: [], names: {}, calls: [], notes: [] }), had = store('coach'), D = had ? Object.assign(blank(), had) : blank();
  // it used to remember by place in line. Now jumps move around, so it remembers each one by name
  if (D.jumps) { Course.PIECES.slice(0, 11).concat(Course.ONE).forEach((p, i) => { if (D.jumps[i] && !D.by[p.id]) D.by[p.id] = D.jumps[i]; }); delete D.jumps; }
  const J4 = id => D.by[id] = D.by[id] || { names: [], falls: [] };
  const keep = (list, v, n) => { list.push(v); while (list.length > n) list.shift(); }, A = ['Flying', 'Sneaky', 'Turbo', 'Golden', 'Midnight', 'Wobbly', 'Dizzy', 'Sideways', 'Screaming', 'Lazy', 'Electric', 'Upside-Down', 'Salty', 'Haunted', 'Cosmic', 'Grumpy'], B = ['Pickle', 'Oyster', 'Eagle', 'Taco', 'Cow', 'Pelican', 'Pancake', 'Tornado', 'Squid', 'Burrito', 'Goose', 'Comet', 'Noodle', 'Lobster', 'Waffle', 'Yeti'];
  const SAY = { back: 'backflip', front: 'frontflip', whip: 'tailwhip', bars: 'barspin', superman: 'superman', spin: '360', nohands: 'no-hander', table: 'tabletop' }, an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w, falls = id => J4(id).falls.reduce((a, b) => a + b, 0);
  let made = null, run = [];
  // how the next hillside should be built: kinder where you keep falling, wilder where you never do
  const tune = () => { const T = { ease: {}, wild: {} }; for (const id in D.by) { const f = falls(id); T.ease[id] = f >= 3 ? 1 : f === 2 ? .4 : 0; T.wild[id] = f >= 2 ? .6 : D.by[id].names.length >= 3 && !f ? 1.5 : 1; } return T; };
  // the request for this take: something you haven't been doing
  function call() {
    const easy = Object.keys(SAY).map(k => ({ set: [k], name: SAY[k][0].toUpperCase() + SAY[k].slice(1) })), all = D.takes < 3 ? easy : Ride.COMBOS.concat(easy.filter(c => !D.ever[c.set[0]])), left = all.filter(c => !D.calls.includes(c.name)), pool = left.length ? left : all, weigh = c => c.set.reduce((s, k) => s + (D.ever[k] ? 1 : 2) / (1 + D.els.filter(e => e === k).length / 4), 0) / c.set.length;
    let sum = pool.reduce((s, c) => s + weigh(c), 0) * Math.random(), pick = pool[pool.length - 1]; for (const c of pool) if ((sum -= weigh(c)) <= 0) { pick = c; break; } keep(D.calls, pick.name, 6); return { set: pick.set, name: pick.name, how: pick.set.length > 1 ? pick.set.map(k => SAY[k]).join(' + ') : '', done: false };
  }
  const start = K => { made = null; run = []; const c = call(); return { past: K.jumps.map(J => J4(J.id).names), names: D.names, call: c }; };
  const pop = how => keep(D.pops, how, 14);
  function landed(id, key, els, count, q) { const J = J4(id); keep(J.falls, 0, 5); if (!key) return; keep(J.names, key, 4); run.push(key); for (const e in els) { keep(D.els, e, 24); D.ever[e] = (D.ever[e] || 0) + 1; } if (q && count >= 3 && Object.keys(els).length > 1 && !D.names[key] && (!made || count > made.count)) made = { key, count }; }
  const fell = id => keep(J4(id).falls, 1, 5);
  // one useful thing to say on the slate
  function note(R, K) {
    D.takes++; const out = [], n = k => D.pops.filter(p => p === k).length, P = D.pops.length, at = K.jumps[R.next], add = (id, s) => out.push([id, s]);
    if (R.over === 'cut' && at && falls(at.id) >= 3) add('fall' + at.id, `${at.name} has caught you ${falls(at.id)} of the last ${J4(at.id).falls.length} times, so next time it turns up it hangs a little longer.`);
    const by = {}; D.els.forEach(e => by[e] = (by[e] || 0) + 1); const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0], never = Object.keys(SAY).filter(k => !D.ever[k]); if (top && D.els.length >= 10 && by[top] / D.els.length > .42) add('rut', `You love ${an(SAY[top])}: ${by[top]} of your last ${D.els.length} tricks. Swap one out and see what it pays.`);
    if (P >= 8) { if (n('early') / P > .4) add('early', `You let go early on ${n('early')} of your last ${P} jumps. Wait for the white line.`); if (n('held') / P > .3) add('held', `You were still holding at the lip on ${n('held')} of your last ${P} jumps. Let go just before the line.`); if (n('tired') / P > .3) add('tired', `Tired legs on ${n('tired')} of your last ${P} jumps. Start your tuck later.`); if (n('none') / P > .5) add('none', `You rolled off ${n('none')} of your last ${P} jumps without a tuck. Hold, then let go at the line, for big air.`); if (n('good') / P > .8) add('sharp', `Clean takeoffs on ${n('good')} of your last ${P} jumps. You've got the air for something new.`); }
    if (never.length && D.takes > 2) add('never', `You've never landed ${an(SAY[never[D.takes % never.length]])}. First one's on camera.`);
    if (run.length >= 4 && run.filter(k => D.last.includes(k)).length / run.length > .7) add('same', 'Most of that was last take again. Tricks you haven\'t done on a jump pay 30% more.');
    if (D.takes % 3 === 0 || !out.length) add('tip' + D.takes % 3, ['Mix three or more moves and land it clean, and you get to name the trick.', 'New jumps every take. Read the ramp: a stubby one gives you less time than a long one.', 'Finish all twelve with twelve different tricks for the biggest style bonus.'][D.takes % 3]);
    const pick = out.find(o => !D.notes.includes(o[0])) || out[0]; keep(D.notes, pick[0], 3); D.last = run.slice(); store('coach', D); return pick[1];
  }
  window.Coach = { tune, start, pop, landed, fell, note, get made() { return made; }, A, B, christen(key, name) { D.names[key] = name; made = null; store('coach', D); }, data: D };
})();
