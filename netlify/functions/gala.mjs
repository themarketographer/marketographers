// MarketAwards: nominaciones, votos y resultados de marketographers.com/gala
// Cada papeleta va en su propia clave ("nom/<miembro>", "voto/<miembro>") para que dos personas
// votando a la vez nunca se pisen. Los totales se cuentan al leer.
import { getStore } from '@netlify/blobs';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { CATEGORIAS, EVENTO, MEMORIA, VIDENTE, completar, contar, disponibles, elegibles, elegirQuiniela, finalistas, fraseExtra, fraseVidente, resultados, rondasDe, tablaQuiniela } from '../../gala/assets/datos.mjs';

// Huella de la clave del panel. La clave es aleatoria y larga, y no está en el repo.
const HUELLA = '6e39f53635837a436fb3c684ca36572c3a2d5dbc1325455e6326046f0a0d6f66';
const FASES = ['nominar', 'votar', 'gala', 'vivo', 'final'];
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const json = (code, body) => new Response(JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const slug = (s) => texto(s, 60).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const nuevoCodigo = (usados) => { let c; do { c = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''); } while (usados.has(c)); usados.add(c); return c; };
export const esAdmin = (req) => {
  const h = createHash('sha256').update((req.headers.get('x-gala-clave') || '').trim()).digest();
  return timingSafeEqual(h, Buffer.from(HUELLA, 'hex'));
};
const unico = (base, usados) => { let id = base, n = 2; while (usados.has(id)) id = `${base}-${n++}`; usados.add(id); return id; };

async function leer(st) {
  const [cfg, miembros] = await Promise.all([st.get('config', { type: 'json' }), st.get('miembros', { type: 'json' })]);
  const c = { fase: 'nominar', evento: EVENTO, categorias: CATEGORIAS, finalistas: {}, resultados: null, memoria: MEMORIA, quiniela: null, vivo: null, ...(cfg || {}) };
  if (c.fase === 'nominar') c.categorias = completar(c.categorias);
  return { cfg: c, miembros: miembros || [] };
}
async function papeletas(st, tipo) {
  const { blobs } = await st.list({ prefix: tipo + '/' });
  return Object.fromEntries(await Promise.all(blobs.map(async (b) => [b.key.slice(tipo.length + 1), (await st.get(b.key, { type: 'json' })) || {}])));
}
export const publico = (m) => ({ id: m.id, nombre: m.nombre, foto: m.foto || '', nuevo: !!m.nuevo });

// Lo que cambia mientras corre la gala en vivo
const enVivo = (cfg) => {
  const rondas = rondasDe(cfg.categorias), v = cfg.vivo || {};
  return { ronda: v.ronda ?? -1, estado: v.estado || 'espera', de: rondas.length, nombre: rondas[v.ronda] || '' };
};
const listaVivo = (cfg, miembros) => {
  const cats = cfg.categorias.filter((c) => c.activa && c.grupo === rondasDe(cfg.categorias)[cfg.vivo.ronda]);
  return { cats, gente: disponibles(miembros, cfg.resultados?.ganadores || [], cats.length) };
};

// Si hay un juego abierto, el celular lo muestra en lugar de la gala. La firma cambia con cada paso.
const firmaJuego = async (st) => { const j = await st.get('juego', { type: 'json' }); return j ? `${j.run}.${j.paso}.${j.estado}${j.pub?.fin ? '.fin' : ''}` : ''; };

async function miembro(st, b) {
  const { cfg, miembros } = await leer(st);
  if (b.op === 'estado') return json(200, { fase: cfg.fase, juego: cfg.fase === 'vivo' ? await firmaJuego(st) : '', ...enVivo(cfg) });
  if (b.op === 'sala' || b.op === 'tomar') {
    if (cfg.fase !== 'vivo' || texto(b.sala, 8).toUpperCase() !== cfg.vivo?.sala) return json(401, { error: 'sala' });
    if (b.op === 'sala') {
      const { blobs } = await st.list({ prefix: 'dev/' }), ya = new Set(blobs.map((x) => x.key.slice(4)));
      return json(200, { evento: cfg.evento, miembros: miembros.map((m) => ({ ...publico(m), ocupado: ya.has(m.id) })) });
    }
    const m = miembros.find((x) => x.id === b.id);
    if (!m) return json(400, { error: 'miembro' });
    // Solo el primero que toca un nombre se lo queda. Pablo lo puede liberar desde el panel.
    const { modified } = await st.setJSON(`dev/${m.id}`, { t: Date.now() }, { onlyIfNew: true });
    return modified ? json(200, { codigo: m.codigo }) : json(409, { error: 'ocupado' });
  }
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
  if (b.op === 'guardar' && b.fase === 'vivo') {
    if (cfg.fase !== 'vivo' || cfg.vivo.estado !== 'votando' || cfg.vivo.ronda !== b.ronda) return json(409, { error: 'fase', fase: cfg.fase });
    const { cats: rc, gente } = listaVivo(cfg, miembros), limpio = {};
    for (const c of rc) { const id = (b.mapa || {})[c.id]; if (id && id !== yo.id && elegibles(c, gente).some((m) => m.id === id)) limpio[c.id] = id; }
    await st.setJSON(`r${b.ronda}/${yo.id}`, limpio);
    return json(200, { ok: true });
  }
  if (b.op === 'guardar') {
    if (cfg.fase !== b.fase || !['nominar', 'votar'].includes(cfg.fase)) return json(409, { error: 'fase', fase: cfg.fase });
    const limpio = limpiar(b.mapa);
    await st.setJSON(`${tipo}/${yo.id}`, limpio);
    return json(200, { ok: true, n: Object.keys(limpio).length });
  }

  const base = { yo: publico(yo), fase: cfg.fase, evento: cfg.evento };
  if (cfg.fase === 'vivo') {
    if (!(await st.getMetadata(`dev/${yo.id}`))) await st.setJSON(`dev/${yo.id}`, { t: Date.now() });
    const v = { ...enVivo(cfg), juego: await firmaJuego(st) };
    if (v.estado !== 'votando') return json(200, { ...base, ...v });
    const { cats: rc, gente } = listaVivo(cfg, miembros);
    return json(200, { ...base, ...v, categorias: rc, miembros: gente.map(publico), mapa: (await st.get(`r${v.ronda}/${yo.id}`, { type: 'json' })) || {} });
  }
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

// Los que se fueron sin premio, con el sobre que estuvieron más cerca de ganar.
async function extrasVivo(st, cfg, miembros, n) {
  const todo = {};
  for (let i = 0; i < n; i++) for (const [q, mapa] of Object.entries(await papeletas(st, 'r' + i))) todo[q] = { ...todo[q], ...mapa };
  const cuenta = contar(todo, cfg.categorias, miembros), gano = Object.fromEntries(cfg.resultados.ganadores.map((g) => [g.cat, g])), ya = new Set(cfg.resultados.ganadores.map((g) => g.id));
  return miembros.filter((m) => !ya.has(m.id)).map((m) => {
    let mejor = null, total = 0;
    for (const c of cfg.categorias) {
      const v = cuenta[c.id]?.[m.id] || 0; total += v; if (!v || !gano[c.id]) continue;
      const dif = gano[c.id].votos - v; if (!mejor || dif < mejor.dif) mejor = { nombre: c.nombre, dif };
    }
    return { id: m.id, frase: total ? fraseExtra(mejor, mejor?.nombre, total) : 'Terminó la noche sin un solo voto, o sea que nadie le guarda rencor' };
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
    if (b.fase === 'final' && antes === 'vivo') cfg.resultados.extras = await extrasVivo(st, cfg, miembros, rondasDe(cfg.categorias).length);
    if (b.fase === 'final' && cfg.quiniela) cfg.quiniela.abierta = false;
    await guardar();
  } else if (b.op === 'vivo') {
    const rondas = rondasDe(cfg.categorias);
    if (b.que === 'iniciar') {
      await st.delete('juego');
      for (const t of ['dev', ...rondas.map((_, i) => 'r' + i)]) { const { blobs } = await st.list({ prefix: t + '/' }); await Promise.all(blobs.map((x) => st.delete(x.key))); }
      cfg.fase = 'vivo'; cfg.finalistas = {}; cfg.quiniela = null; cfg.resultados = { ganadores: [], desiertas: [], extras: [] };
      cfg.vivo = { sala: Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join(''), ronda: -1, estado: 'espera' };
    } else if (cfg.fase !== 'vivo') return json(409, { error: 'fase' });
    else if (b.que === 'abrir') {
      await st.delete('juego'); // los celulares vuelven a la gala
      // Solo se abre la ronda que sigue: volver atrás en el escenario nunca borra una ronda contada.
      if (b.ronda === cfg.vivo.ronda + 1 && cfg.vivo.estado !== 'votando' && rondas[b.ronda]) cfg.vivo = { ...cfg.vivo, ronda: b.ronda, estado: 'votando' };
    } else if (b.que === 'cerrar') {
      if (b.ronda === cfg.vivo.ronda && cfg.vivo.estado === 'votando') {
        cfg.vivo = { ...cfg.vivo, estado: 'cerrada' }; await guardar();
        const { cats: rc, gente } = listaVivo(cfg, miembros), limpio = {};
        // Los votos de todos cuentan, aunque quien vota ya haya ganado; solo se filtra por quién se vota.
        const ok = new Set(gente.map((m) => m.id)), papel = await papeletas(st, 'r' + b.ronda);
        for (const [q, mapa] of Object.entries(papel)) limpio[q] = Object.fromEntries(Object.entries(mapa).filter(([, id]) => ok.has(id)));
        const n = contar(limpio, rc, miembros), F = finalistas(n), r = resultados(n, F, rc, gente);
        Object.assign(cfg.finalistas, F);
        cfg.resultados.ganadores.push(...r.ganadores); cfg.resultados.desiertas.push(...r.desiertas);
        if (b.ronda === rondas.length - 1) cfg.resultados.extras = await extrasVivo(st, cfg, miembros, rondas.length);
      }
    } else if (b.que === 'liberar') {
      // Código nuevo, para que el teléfono que entró por error deje de votar con ese nombre.
      const m = miembros.find((x) => x.id === b.id);
      if (m) { m.codigo = nuevoCodigo(new Set(miembros.map((x) => x.codigo))); await st.setJSON('miembros', miembros); await st.delete(`dev/${m.id}`); }
    }
    await guardar();
  } else if (b.op === 'quiniela') {
    if (!cfg.quiniela) return json(400, { error: 'quiniela' });
    cfg.quiniela.abierta = !!b.abierta && cfg.fase === 'gala'; await guardar();
  } else if (b.op === 'memorial') {
    cfg.memoria = (Array.isArray(b.lista) ? b.lista : []).slice(0, 20).map((x) => ({ t: texto(x?.t, 90), f: texto(x?.f, 110) })).filter((x) => x.t); await guardar();
  } else if (b.op === 'borrar') {
    if (b.que === 'votos' || b.que === 'todo') for (const t of b.que === 'todo' ? ['nom', 'voto', 'quin', 'mem', 'dev', 'r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'] : ['voto', 'quin']) {
      const { blobs } = await st.list({ prefix: t + '/' });
      await Promise.all(blobs.map((x) => st.delete(x.key)));
    }
    if (b.que === 'todo') { cfg.fase = 'nominar'; cfg.finalistas = {}; cfg.resultados = null; cfg.quiniela = null; cfg.vivo = null; await guardar(); }
  } else if (b.op !== 'panel' && b.op !== 'escenario') return json(400, { error: 'op' });

  const d = ['miembros'].includes(b.op) ? await leer(st) : { cfg, miembros };
  const q = d.cfg.quiniela && d.cfg.resultados ? { ...d.cfg.quiniela, ...tablaQuiniela(await papeletas(st, 'quin'), d.cfg.quiniela.cats, d.cfg.resultados, d.miembros) } : null;
  const dev = d.cfg.fase === 'vivo' ? (await st.list({ prefix: 'dev/' })).blobs.map((x) => x.key.slice(4)) : [];
  if (b.op === 'escenario' || b.escena) {
    const votaron = d.cfg.fase === 'vivo' && d.cfg.vivo.estado === 'votando' ? Object.values(await papeletas(st, 'r' + d.cfg.vivo.ronda)).filter((x) => Object.keys(x).length).length : 0;
    return json(200, { vivo: d.cfg.vivo && { ...d.cfg.vivo, dentro: dev, votaron }, memoria: d.cfg.memoria, quiniela: q, fase: d.cfg.fase, evento: d.cfg.evento, categorias: d.cfg.categorias, finalistas: d.cfg.finalistas, resultados: d.cfg.resultados, miembros: d.miembros.map(publico) });
  }
  const [nom, voto, mem] = await Promise.all([papeletas(st, 'nom'), papeletas(st, 'voto'), papeletas(st, 'mem')]);
  const cuantas = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Object.keys(v).length]));
  return json(200, { ...d.cfg, dentro: dev, quiniela: q && { abierta: q.abierta, jugaron: q.tabla.map((x) => x.id), total: q.cats.length }, propuestas: Object.values(mem).map((x) => x.t).filter(Boolean), miembros: d.miembros, avance: { nominar: cuantas(nom), votar: cuantas(voto) }, nominaciones: contar(nom, d.cfg.categorias, d.miembros) });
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

export const config = { path: '/api/gala', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 300 } };
