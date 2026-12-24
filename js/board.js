// The leaderboard. Scores are kept on this device; put an address in ONLINE to share them with everyone (see server/).
(function () {
  const ONLINE = '', test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('board'), url = test || ONLINE, KEEP = 10;
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('oneshot-' + k)); localStorage.setItem('oneshot-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  let mine = (store('board') || []).filter(e => e && e.s > 0).slice(0, KEEP), all = [];
  const ask = async (path, body) => { if (!url) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000); try { const r = await fetch(url + path, body ? { method: 'POST', body: JSON.stringify(body), signal: stop.signal } : { signal: stop.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); } };
  window.Board = {
    online: !!url, get mine() { return mine; }, get all() { return all; }, who: () => store('who') || 'AAA',
    fits: s => s > 0 && (mine.length < KEEP || s > mine[mine.length - 1].s),
    // the next score to beat, from whichever board we have
    next(s) { let t = null; for (const e of mine.concat(all)) if (e.s > s && (!t || e.s < t.s)) t = e; return t; },
    async load() { const r = await ask('/top'); if (r && Array.isArray(r.top)) all = r.top; return !!r; },
    async sign(n, s, k) { const e = { n, s, k: k || '' }; store('who', n); mine = mine.concat(e).sort((a, b) => b.s - a.s).slice(0, KEEP); store('board', mine); const r = await ask('/score', e); if (r && Array.isArray(r.top)) all = r.top; return e; },
    // what everyone tends to do, with no names attached: sent only when the shared board is on
    tell(run) { return ask('/run', run); }
  };
  if (url) Board.load();
})();
