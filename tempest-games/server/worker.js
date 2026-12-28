// Leaderboards for the Tempest games. Each game has its own, and they never mix.
// It keeps initials, scores and the day they were set, plus a count of how often each game is played. No accounts, no names.
import { DurableObject } from 'cloudflare:workers';
const GAMES = { 'fishrun': 200000, 'fishrun-whole': 400000, 'gulp': 1000000 }; // the most a score can sensibly be. Add a line here for a new game
const okOrigin = o => /^https:\/\/(chipnesser\.github\.io|([a-z0-9-]+\.)?tempestoysterbar\.com)$/.test(o || '') || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || '');
const RUDE = ['ASS', 'FUK', 'FUC', 'FUX', 'FCK', 'CUM', 'TIT', 'SEX', 'FAG', 'KKK', 'NIG', 'DIK', 'DIC', 'COK', 'KYS', 'CNT'];
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin'), h = { 'Access-Control-Allow-Origin': okOrigin(o) ? o : 'https://chipnesser.github.io', 'Vary': 'Origin', 'Cache-Control': 'no-store' }, reply = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...h, 'Access-Control-Allow-Methods': 'GET, POST' } });
    const room = g => env.BOARDS.get(env.BOARDS.idFromName(g)), [, game, what] = new URL(req.url).pathname.split('/');
    if (req.method === 'GET' && game === 'plays') return reply(Object.fromEntries(await Promise.all(Object.keys(GAMES).map(async g => [g, await room(g).plays()]))));
    if (!Object.hasOwn(GAMES, game)) return reply({ games: Object.keys(GAMES) }, game ? 404 : 200);
    if (req.method === 'GET') return what === 'top' ? reply(await room(game).top()) : reply({ no: 'not here' }, 404);
    if (req.method !== 'POST' || !okOrigin(o)) return reply({ no: 'not allowed' }, 403);
    const text = await req.text(); if (text.length > 300) return reply({ no: 'too long' }, 413); let b; try { b = JSON.parse(text); } catch (e) { return reply({ no: 'bad' }, 400); } if (!b || typeof b !== 'object') return reply({ no: 'bad' }, 400);
    const ip = req.headers.get('CF-Connecting-IP') || '', r = what === 'score' ? await room(game).score(b, GAMES[game], ip) : what === 'run' ? await room(game).run(b) : null; return r ? reply(r) : reply({ no: 'slow down' }, 429);
  }
};
export class Boards extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.seen = new Map(); } // only in memory, to stop one player flooding a board. A whole bar can share one address, so it's gentle
  async list() { return (await this.ctx.storage.get('top')) || []; }
  async top() { return { top: (await this.list()).slice(0, 25).map(({ n, s }) => ({ n, s })) }; }
  async score(b, most, ip) {
    const n = String(b.n || ''), s = Math.floor(Number(b.s)) || 0; if (!/^[A-Z]{3}$/.test(n) || s < 1 || s > most) return { no: 'bad', ...(await this.top()) };
    const t = await this.list(); if (t.some(e => e.s === s && (e.n === n || e.n === 'COD'))) return this.top(); const now = Date.now(), was = (this.seen.get(ip) || []).filter(q => now - q < 10000); if (was.length >= 6) return null; if (this.seen.size > 500) this.seen.clear(); this.seen.set(ip, [...was, now]);
    t.push({ n: RUDE.includes(n) ? 'COD' : n, s, d: new Date().toISOString().slice(0, 10) }); t.sort((a, c) => c.s - a.s); await this.ctx.storage.put('top', t.slice(0, 200)); return this.top();
  }
  async run(b) { const p = await this.plays(); p.played++; if (b.done) p.finished++; await this.ctx.storage.put('plays', p); return { ok: true }; }
  async plays() { return (await this.ctx.storage.get('plays')) || { played: 0, finished: 0 }; }
}
