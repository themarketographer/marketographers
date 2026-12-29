// MarketAwards: nominaciones, votos y resultados de marketographers.com/gala
// Cada papeleta va en su propia clave ("nom/<miembro>", "voto/<miembro>") para que dos personas
// votando a la vez nunca se pisen. Los totales se cuentan al leer.
import { getStore } from '@netlify/blobs';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { CATEGORIAS, EVENTO, MEMORIA, VIDENTE, completar, contar, elegibles, elegirQuiniela, finalistas, fraseVidente, resultados, tablaQuiniela } from '../../gala/assets/datos.mjs';

// Huella de la clave del panel. La clave es aleatoria y larga, y no está en el repo.
const HUELLA = '6e39f53635837a436fb3c684ca36572c3a2d5dbc1325455e6326046f0a0d6f66';
const FASES = ['nominar', 'votar', 'gala', 'final'];
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const json = (code, body) => new Response(JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const slug = (s) => texto(s, 60).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const nuevoCodigo = (usados) => { let c; do { c = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''); } while (usados.has(c)); usados.add(c); return c; };
const esAdmin = (req) => {
  const h = createHash('sha256').update((req.headers.get('x-gala-clave') || '').trim()).digest();
  return timingSafeEqual(h, Buffer.from(HUELLA, 'hex'));
};
const unico = (base, usados) => { let id = base, n = 2; while (usados.has(id)) id = `${base}-${n++}`; usados.add(id); return id; };

async function leer(st) {
  const [cfg, miembros] = await Promise.all([st.get('config', { type: 'json' }), st.get('miembros', { type: 'json' })]);
  const c = { fase: 'nominar', evento: EVENTO, categorias: CATEGORIAS, finalistas: {}, resultados: null, memoria: MEMORIA, quiniela: null, ...(cfg || {}) };
  if (c.fase === 'nominar') c.categorias = completar(c.categorias);
  return { cfg: c, miembros: miembros || [] };
}
async function papeletas(st, tipo) {
  const { blobs } = await st.list({ prefix: tipo + '/' });
  return Object.fromEntries(await Promise.all(blobs.map(async (b) => [b.key.slice(tipo.length + 1), (await st.get(b.key, { type: 'json' })) || {}])));
}
const publico = (m) => ({ id: m.id, nombre: m.nombre, foto: m.foto || '', nuevo: !!m.nuevo });

async function miembro(st, b) {
  const { cfg, miembros } = await leer(st);
  const cod = texto(b.codigo, 12).toUpperCase();
  const yo = cod && miembros.find((m) => m.codigo === cod);
  if (!yo) return json(401, { error: 'codigo' });
  const cats = cfg.categorias.filter((c) => c.activa);
  const tipo = cfg.fase === 'nominar' ? 'nom' : 'voto';
  const Q = cfg.quiniela, sobres = cfg.fase === 'gala' && Q ? Q.cats : [];
  const limpiarQ = (mapa) => Object.fromEntries(sobres.filter((c) => (cfg.finalistas[c] || []).includes((mapa || {})[c])).map((c) => [c, mapa[c]]));

  // Una respuesta vale si la persona sigue en la lista y, al votar, si sigue siendo finalista.
  const limpiar = (mapa) => {
    const limpio = {};
    for (const c of cats) {
      const id = (mapa || {})[c.id];
      if (!id || id === yo.id || !elegibles(c, miembros).some((m) => m.id === id)) continue;
      if (cfg.fase === 'votar' && !(cfg.finalistas[c.id] || []).includes(id)) continue;
      limpio[c.id] = id;
    }
    return limpio;
  };

  if (b.op === 'memoria') {
    if (!['nominar', 'votar'].includes(cfg.fase)) return json(409, { error: 'fase', fase: cfg.fase });
    const t = texto(b.texto, 90);
    if (t) await st.setJSON(`mem/${yo.id}`, { t }); else await st.delete(`mem/${yo.id}`);
    return json(200, { ok: true });
  }
  if (b.op === 'guardar' && b.fase === 'gala') {
    if (cfg.fase !== 'gala' || !Q?.abierta) return json(409, { error: 'fase', fase: cfg.fase });
    await st.setJSON(`quin/${yo.id}`, { mapa: limpiarQ(b.mapa), t: Date.now() });
    return json(200, { ok: true });
  }
  if (b.op === 'guardar') {
    if (cfg.fase !== b.fase || !['nominar', 'votar'].includes(cfg.fase)) return json(409, { error: 'fase', fase: cfg.fase });
    const limpio = limpiar(b.mapa);
    await st.setJSON(`${tipo}/${yo.id}`, limpio);
    return json(200, { ok: true, n: Object.keys(limpio).length });
  }

  const base = { yo: publico(yo), fase: cfg.fase, evento: cfg.evento };
  if (cfg.fase === 'gala') {
    if (!Q) return json(200, base);
    const porId = Object.fromEntries(cfg.categorias.map((c) => [c.id, c]));
    return json(200, {
      ...base, abierta: Q.abierta, categorias: sobres.map((id) => porId[id]).filter(Boolean),
      finalistas: Object.fromEntries(sobres.map((id) => [id, cfg.finalistas[id]])),
      miembros: miembros.map(publico), mapa: limpiarQ((await st.get(`quin/${yo.id}`, { type: 'json' }))?.mapa),
    });
  }
  if (cfg.fase === 'final') {
    const r = cfg.resultados || { ganadores: [], extras: [] };
    const nom = Object.fromEntries(miembros.map((m) => [m.id, m.nombre]));
    const porId = Object.fromEntries(cfg.categorias.map((c) => [c.id, c]));
    const tq = Q && cfg.resultados ? tablaQuiniela(await papeletas(st, 'quin'), Q.cats, r, miembros).tabla : [];
    const mio = tq.findIndex((x) => x.id === yo.id);
    return json(200, {
      ...base,
      quiniela: mio < 0 ? null : { bien: tq[mio].bien, de: Q.cats.length, puesto: mio + 1, jugaron: tq.length },
      vidente: mio === 0 && tq[0].bien ? { categoria: VIDENTE, frase: fraseVidente(tq[0].bien, Q.cats.length) } : null,
      ganadores: r.ganadores.map((g) => ({ id: g.id, nombre: nom[g.id] || '', categoria: porId[g.cat]?.nombre, frase: porId[g.cat]?.frase })),
      extra: r.extras.find((e) => e.id === yo.id) || null,
    });
  }
  return json(200, {
    ...base,
    categorias: cfg.fase === 'votar' ? cats.filter((c) => (cfg.finalistas[c.id] || []).length) : cats,
    finalistas: cfg.fase === 'votar' ? cfg.finalistas : null,
    miembros: miembros.map(publico),
    mapa: limpiar(await st.get(`${tipo}/${yo.id}`, { type: 'json' })),
    memoria: (await st.get(`mem/${yo.id}`, { type: 'json' }))?.t || '',
  });
}

async function admin(st, b) {
  const { cfg, miembros } = await leer(st);
  const guardar = () => st.setJSON('config', cfg);

  if (b.op === 'miembros') {
    const viejos = Object.fromEntries(miembros.map((m) => [m.id, m]));
    const ids = new Set(), cods = new Set(miembros.map((m) => m.codigo));
    const lista = (Array.isArray(b.lista) ? b.lista : []).slice(0, 300).filter((m) => texto(m?.nombre, 60)).map((m) => {
      const v = viejos[m.id] || {};
      const id = unico(v.id || slug(m.nombre), ids);
      const foto = texto(m.foto ?? v.foto, 400);
      return { id, nombre: texto(m.nombre, 60), foto: /^https:\/\//.test(foto) ? foto : '', tel: texto(m.tel ?? v.tel, 24).replace(/\D/g, ''), nuevo: !!(m.nuevo ?? v.nuevo), codigo: v.codigo || nuevoCodigo(cods) };
    });
    await st.setJSON('miembros', lista);
  } else if (b.op === 'evento') {
    cfg.evento = { titulo: texto(b.titulo, 40) || EVENTO.titulo, fecha: texto(b.fecha, 80), firma: { nombre: texto(b.firma?.nombre, 40), cargo: texto(b.firma?.cargo, 40) } };
    await guardar();
  } else if (b.op === 'categorias') {
    const ids = new Set();
    const lista = (Array.isArray(b.lista) ? b.lista : []).slice(0, 60).filter((c) => texto(c?.nombre, 50)).map((c) => ({
      id: unico(cfg.categorias.some((x) => x.id === c.id) ? c.id : slug(c.nombre), ids),
      grupo: texto(c.grupo, 40), nombre: texto(c.nombre, 50), frase: texto(c.frase, 120), activa: c.activa !== false,
    }));
    if (!lista.length) return json(400, { error: 'categorias' });
    cfg.categorias = lista; await guardar();
  } else if (b.op === 'finalistas') {
    const ok = new Set(miembros.map((m) => m.id));
    if (!cfg.categorias.some((c) => c.id === b.cat)) return json(400, { error: 'categoria' });
    cfg.finalistas = { ...cfg.finalistas, [b.cat]: (b.ids || []).filter((i) => ok.has(i)).slice(0, 6) }; await guardar();
  } else if (b.op === 'fase') {
    if (!FASES.includes(b.fase)) return json(400, { error: 'fase' });
    const antes = cfg.fase;
    if (b.fase === 'votar' && antes === 'nominar') cfg.finalistas = finalistas(contar(await papeletas(st, 'nom'), cfg.categorias, miembros));
    cfg.fase = b.fase;
    if (b.fase === 'gala' && antes === 'votar') {
      // Primero se cierra la votación y después se cuenta, para que no entre un voto en el medio.
      cfg.resultados = null; cfg.quiniela = null; await guardar();
      cfg.resultados = resultados(contar(await papeletas(st, 'voto'), cfg.categorias, miembros), cfg.finalistas, cfg.categorias, miembros, contar(await papeletas(st, 'nom'), cfg.categorias, miembros));
      cfg.quiniela = { cats: elegirQuiniela(cfg.resultados, cfg.finalistas), abierta: true };
    }
    if (b.fase === 'votar' || b.fase === 'nominar') { cfg.resultados = null; cfg.quiniela = null; }
    if (b.fase === 'final' && cfg.quiniela) cfg.quiniela.abierta = false;
    await guardar();
  } else if (b.op === 'quiniela') {
    if (!cfg.quiniela) return json(400, { error: 'quiniela' });
    cfg.quiniela.abierta = !!b.abierta && cfg.fase === 'gala'; await guardar();
  } else if (b.op === 'memorial') {
    cfg.memoria = (Array.isArray(b.lista) ? b.lista : []).slice(0, 20).map((x) => ({ t: texto(x?.t, 90), f: texto(x?.f, 110) })).filter((x) => x.t); await guardar();
  } else if (b.op === 'borrar') {
    if (b.que === 'votos' || b.que === 'todo') for (const t of b.que === 'todo' ? ['nom', 'voto', 'quin', 'mem'] : ['voto', 'quin']) {
      const { blobs } = await st.list({ prefix: t + '/' });
      await Promise.all(blobs.map((x) => st.delete(x.key)));
    }
    if (b.que === 'todo') { cfg.fase = 'nominar'; cfg.finalistas = {}; cfg.resultados = null; cfg.quiniela = null; await guardar(); }
  } else if (b.op !== 'panel' && b.op !== 'escenario') return json(400, { error: 'op' });

  const d = ['miembros'].includes(b.op) ? await leer(st) : { cfg, miembros };
  const q = d.cfg.quiniela && d.cfg.resultados ? { ...d.cfg.quiniela, ...tablaQuiniela(await papeletas(st, 'quin'), d.cfg.quiniela.cats, d.cfg.resultados, d.miembros) } : null;
  if (b.op === 'escenario' || b.escena) {
    return json(200, { memoria: d.cfg.memoria, quiniela: q, fase: d.cfg.fase, evento: d.cfg.evento, categorias: d.cfg.categorias, finalistas: d.cfg.finalistas, resultados: d.cfg.resultados, miembros: d.miembros.map(publico) });
  }
  const [nom, voto, mem] = await Promise.all([papeletas(st, 'nom'), papeletas(st, 'voto'), papeletas(st, 'mem')]);
  const cuantas = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Object.keys(v).length]));
  return json(200, { ...d.cfg, quiniela: q && { abierta: q.abierta, jugaron: q.tabla.map((x) => x.id), total: q.cats.length }, propuestas: Object.values(mem).map((x) => x.t).filter(Boolean), miembros: d.miembros, avance: { nominar: cuantas(nom), votar: cuantas(voto) }, nominaciones: contar(nom, d.cfg.categorias, d.miembros) });
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  try {
    const cuerpo = await req.text();
    if (cuerpo.length > 200000) return json(413, { error: 'grande' });
    let b; try { b = JSON.parse(cuerpo || '{}'); } catch { return json(400, { error: 'json' }); }
    const st = getStore({ name: 'gala-2026', consistency: 'strong' });
    if (req.headers.get('x-gala-clave') !== null) return esAdmin(req) ? await admin(st, b) : json(401, { error: 'clave' });
    return await miembro(st, b);
  } catch (e) {
    console.error('gala', e);
    return json(500, { error: 'servidor' });
  }
};

export const config = { path: '/api/gala', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 150 } };
