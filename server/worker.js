// The shared leaderboard for One Shot, plus anonymous counts of what everyone does: which tricks, how they take off, where they crash.
// It keeps initials and scores. No accounts, no names, nothing about who or where anyone is.
import { DurableObject } from 'cloudflare:workers';
const okOrigin = o => /^https:\/\/chipnesser\.github\.io$/.test(o || '') || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || '');
const RUDE = ['ASS', 'FUK', 'FUC', 'FUX', 'FCK', 'CUM', 'TIT', 'SEX', 'FAG', 'KKK', 'NIG', 'DIK', 'DIC', 'COK', 'KYS', 'CNT'], TRICKS = ['back', 'front', 'whip', 'bars', 'superman', 'spin', 'nohands', 'table'], POPS = ['good', 'early', 'held', 'tired', 'none'], MOST = 1500000;
const whole = (v, hi) => Math.max(0, Math.min(hi, Math.floor(Number(v)) || 0));
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin'), h = { 'Access-Control-Allow-Origin': okOrigin(o) ? o : 'https://chipnesser.github.io', 'Vary': 'Origin', 'Cache-Control': 'no-store' }, path = new URL(req.url).pathname, reply = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...h, 'Access-Control-Allow-Methods': 'GET, POST' } });
    const board = env.BOARD.get(env.BOARD.idFromName('main'));
    if (req.method === 'GET') return path === '/top' ? reply(await board.top()) : path === '/habits' ? reply(await board.habits()) : reply({ game: 'One Shot leaderboard' });
    if (req.method !== 'POST' || !okOrigin(o)) return reply({ no: 'not allowed' }, 403);
    const text = await req.text(); if (text.length > 1500) return reply({ no: 'too long' }, 413); let b; try { b = JSON.parse(text); } catch (e) { return reply({ no: 'bad' }, 400); } if (!b || typeof b !== 'object') return reply({ no: 'bad' }, 400);
    const r = path === '/score' ? await board.score(b, req.headers.get('CF-Connecting-IP') || '') : path === '/run' ? await board.run(b, req.headers.get('CF-Connecting-IP') || '') : null; return r ? reply(r) : reply({ no: 'slow down' }, 429);
  }
};
export class Board extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.seen = new Map(); } // seen is only in memory, to stop one player flooding the board
  busy(kind, ip, ms) { const k = kind + ip, now = Date.now(), was = this.seen.get(k) || 0; if (now - was < ms) return true; if (this.seen.size > 500) this.seen.clear(); this.seen.set(k, now); return false; }
  async list() { return (await this.ctx.storage.get('top')) || []; }
  async top() { return { top: (await this.list()).slice(0, 25) }; }
  async score(b, ip) {
    const n = String(b.n || ''), s = whole(b.s, MOST + 1), k = String(b.k || '').replace(/[^\w +'-]/g, '').slice(0, 60); if (!/^[A-Z]{3}$/.test(n) || s < 1 || s > MOST) return { no: 'bad', ...(await this.top()) }; if (this.busy('s', ip, 4000)) return null;
    const t = await this.list(); if (t.some(e => e.s === s && e.k === k && (e.n === n || e.n === 'COW'))) return this.top(); t.push({ n: RUDE.includes(n) ? 'COW' : n, s, k }); t.sort((a, c) => c.s - a.s); await this.ctx.storage.put('top', t.slice(0, 100)); return this.top();
  }
  async run(b, ip) {
    if (this.busy('r', ip, 2000)) return null; const H = (await this.ctx.storage.get('habits')) || { runs: 0, finished: 0, falls: Array(12).fill(0), tricks: {}, pops: {} }; H.runs++; const out = whole(b.out, 12); if (out === 12) H.finished++; else H.falls[out]++;
    for (const [to, from, keys, hi] of [[H.tricks, b.tricks, TRICKS, 60], [H.pops, b.pops, POPS, 12]]) for (const k of keys) { const v = whole(from && from[k], hi); if (v) to[k] = (to[k] || 0) + v; } await this.ctx.storage.put('habits', H); return { ok: true };
  }
  async habits() { return (await this.ctx.storage.get('habits')) || { runs: 0 }; }
}
