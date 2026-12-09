// verificare.adamsnest.ro: the band checks the concert list found online.
// GET / serves the page; /api/reviews keeps each person's whole state in KV.
import html from './index.html';

const PEOPLE = ['Răzvan R.', 'Vlad', 'Răzvan M.', 'Andrei', 'Gion'];
const slug = (s) => s.normalize('NFD').replace(/[^\w]/g, '').toLowerCase();
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/reviews') {
      if (req.method === 'POST') {
        const text = await req.text();
        if (text.length > 200_000) return json({ error: 'prea mare' }, 413);
        let body;
        try { body = JSON.parse(text); } catch { return json({ error: 'json' }, 400); }
        if (!body || !PEOPLE.includes(body.by)) return json({ error: 'cine?' }, 400);
        const data = { by: body.by, reviews: body.reviews || {}, added: body.added || [], answers: body.answers || {}, t: Date.now() };
        await env.REVIEWS.put(`p:${slug(body.by)}`, JSON.stringify(data));
        // History, in case someone overwrites by mistake.
        await env.REVIEWS.put(`h:${slug(body.by)}:${data.t}`, JSON.stringify(data), { expirationTtl: 60 * 60 * 24 * 90 });
        return json({ ok: true });
      }
      if (req.method === 'GET') {
        const people = await Promise.all(PEOPLE.map((p) => env.REVIEWS.get(`p:${slug(p)}`, 'json')));
        return json({ people: people.filter(Boolean) });
      }
      return json({ error: 'method' }, 405);
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-robots-tag': 'noindex' } });
    }
    return new Response('Not found', { status: 404 });
  },
};
