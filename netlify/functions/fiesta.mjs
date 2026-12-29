// Juegos de la última clase. Usan la sala y los nombres de la gala, y guardan todo aparte:
// si un juego falla, la gala sigue igual.
import { getStore } from '@netlify/blobs';
import { esAdmin, json, publico, texto } from './gala.mjs';

const TIPOS = ['nunca', 'confesion', 'funeral', 'bingo', 'propositos', 'ruleta'];
const todos = async (st, pre) => {
  const { blobs } = await st.list({ prefix: pre });
  return Object.fromEntries(await Promise.all(blobs.map(async (b) => [b.key.slice(pre.length), await st.get(b.key, { type: 'json' })])));
};

async function miembro(st, b) {
  const [miembros, j] = await Promise.all([st.get('miembros', { type: 'json' }), st.get('juego', { type: 'json' })]);
  const cod = texto(b.codigo, 12).toUpperCase(), yo = cod && (miembros || []).find((m) => m.codigo === cod);
  if (!yo) return json(401, { error: 'codigo' });
  if (!j) return json(200, { juego: null });
  const kT = `j${j.run}/t/${yo.id}`, kV = `j${j.run}/${j.paso}/${yo.id}`;
  if (b.op === 'responder') {
    if (b.run !== j.run || b.paso !== j.paso) return json(409, { error: 'paso' });
    if (j.estado === 'escribir' && 'texto' in b) { const t = texto(b.texto, 220); if (t) await st.setJSON(kT, { t, n: Date.now() }); else await st.delete(kT); return json(200, { ok: true }); }
    if (j.estado === 'votar' && 'v' in b) {
      if (j.tipo === 'confesion' && (j.priv?.autor === yo.id || !(j.pub.ops || []).some((o) => o.id === b.v))) return json(400, { error: 'voto' });
      if (j.tipo === 'bingo') {
        const m = [...new Set((Array.isArray(b.v?.m) ? b.v.m : []).filter((n) => Number.isInteger(n) && n >= 0 && n < 60))].slice(0, 16);
        const antes = await st.get(kV, { type: 'json' });
        await st.setJSON(kV, { v: { m, b: antes?.v?.b || (b.v?.b ? Date.now() : 0) } });
      } else await st.setJSON(kV, { v: texto(b.v, 80) });
      return json(200, { ok: true });
    }
    return json(409, { error: 'paso' });
  }
  const [t, v] = await Promise.all([st.get(kT, { type: 'json' }), st.get(kV, { type: 'json' })]);
  return json(200, { yo: publico(yo), juego: { tipo: j.tipo, run: j.run, paso: j.paso, estado: j.estado, pub: j.pub || {} }, mio: j.priv?.autor === yo.id, texto: t?.t || '', v: v?.v ?? null });
}

async function admin(st, b) {
  let j = await st.get('juego', { type: 'json' });
  if (b.op === 'quitar') { await st.delete('juego'); j = null; }
  else if (b.op === 'poner') {
    if (!TIPOS.includes(b.tipo)) return json(400, { error: 'tipo' });
    const nuevo = b.nuevo || !j || j.tipo !== b.tipo;
    j = { tipo: b.tipo, run: nuevo ? Date.now() : j.run, paso: Number.isInteger(b.paso) ? b.paso : 0, estado: ['escribir', 'votar', 'ver'].includes(b.estado) ? b.estado : 'ver', pub: b.pub || {}, priv: b.priv || {} };
    await st.setJSON('juego', j);
    // Las promesas quedan aparte para leerlas en diciembre del 2027
    if (j.tipo === 'propositos' && j.pub.fin) {
      const [ms, ts] = await Promise.all([st.get('miembros', { type: 'json' }), todos(st, `j${j.run}/t/`)]);
      await st.setJSON('capsula-2027', Object.entries(ts).filter(([, x]) => x?.t).map(([id, x]) => ({ nombre: (ms || []).find((m) => m.id === id)?.nombre || id, promesa: x.t })));
    }
  } else if (b.op !== 'leer') return json(400, { error: 'op' });
  const [miembros, dev, cfg, t, v] = await Promise.all([st.get('miembros', { type: 'json' }), st.list({ prefix: 'dev/' }), st.get('config', { type: 'json' }), j ? todos(st, `j${j.run}/t/`) : {}, j ? todos(st, `j${j.run}/${j.paso}/`) : {}]);
  return json(200, {
    juego: j, sala: cfg?.fase === 'vivo' ? cfg.vivo?.sala : null, miembros: (miembros || []).map(publico), dentro: dev.blobs.map((x) => x.key.slice(4)),
    textos: Object.entries(t).filter(([, x]) => x?.t).sort((a, c) => a[1].n - c[1].n).map(([id, x]) => ({ id, t: x.t })), votos: Object.fromEntries(Object.entries(v).map(([id, x]) => [id, x?.v])),
  });
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  try {
    const cuerpo = await req.text(); if (cuerpo.length > 60000) return json(413, { error: 'grande' });
    let b; try { b = JSON.parse(cuerpo || '{}'); } catch { return json(400, { error: 'json' }); }
    const st = getStore({ name: 'gala-2026', consistency: 'strong' });
    if (req.headers.get('x-gala-clave') !== null) return esAdmin(req) ? await admin(st, b) : json(401, { error: 'clave' });
    return await miembro(st, b);
  } catch (e) { console.error('fiesta', e); return json(500, { error: 'servidor' }); }
};
export const config = { path: '/api/fiesta', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 300 } };
