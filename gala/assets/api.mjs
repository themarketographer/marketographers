// Pide y guarda datos. Con ?demo en la dirección usa gente inventada y no toca nada real.
import { CATEGORIAS, EVENTO, MEMORIA, contar, elegirQuiniela, finalistas, resultados, tablaQuiniela } from './datos.mjs';
const q = new URLSearchParams(location.search);
export const DEMO = q.has('demo');

export async function pedir(cuerpo, clave) {
  if (DEMO) return demo(cuerpo);
  const r = await fetch('/api/gala', { method: 'POST', headers: { 'content-type': 'application/json', ...(clave != null ? { 'x-gala-clave': clave } : {}) }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'red'), { codigo: d.error || (r.status === 429 ? 'mucho' : 'red'), fase: d.fase });
  return d;
}

export const inicial = (n) => n.split(' ').filter((p) => /^[\p{L}\d]/u.test(p)).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
export function cara(m, clase = 'cara') {
  const s = document.createElement('span'); s.className = clase; s.textContent = inicial(m.nombre); s.setAttribute('aria-hidden', 'true');
  if (m.foto) { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.referrerPolicy = 'no-referrer'; i.onload = () => { s.textContent = ''; s.append(i); }; i.src = m.foto; }
  return s;
}
export const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) n[k] = v; else if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...hijos.flat(Infinity).filter((h) => h != null && h !== false)); return n;
};

/* Modo de prueba */
let D;
function crearDemo() {
  const gente = ['Beto Bokeh', 'Clara Obturador', 'Iso Pérez', 'Trini Pode', 'Flash Gómez', 'Nikonor Paz', 'Sony Quispe', 'Lente Ramírez', 'Raw Mamani', 'Zoe Zoom', 'Dina Rango', 'Félix Filtro', 'Paty Parasol', 'Teo Tele', 'Macro Antonio', 'Luz Marina Softbox', 'Enzo Encuadre', 'Vera Viñeta', 'Hugo Histograma', 'Rita Retoque', 'Gil Gimbal', 'Nora Nitidez', 'Leo Lightroom', 'Mía Montura', 'Paco Pixel', 'Sara Sensor', 'Tito Trípode', 'Ema Exposición', 'Rolo Rollo', 'Ada Apertura'].map((n, i) => ({ id: 'd' + i, nombre: n, foto: '', codigo: 'PRUEBA', tel: '', nuevo: i > 21 }));
  let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const papel = (op) => Object.fromEntries(gente.map((g) => [g.id, Object.fromEntries(CATEGORIAS.map((c, i) => [c.id, op(c, i)]).filter(([, v]) => v && v !== g.id))]));
  const nom = contar(papel((c, i) => 'd' + ((i * 5 + Math.floor(azar() ** 1.7 * 7)) % gente.length)), CATEGORIAS, gente);
  const fin = finalistas(nom);
  const res = resultados(contar(papel((c) => fin[c.id][Math.floor(azar() ** 1.5 * fin[c.id].length)]), CATEGORIAS, gente), fin, CATEGORIAS, gente, nom);
  const cats = elegirQuiniela(res, fin), juego = Object.fromEntries(gente.slice(0, 22).map((g, k) => [g.id, { t: k, mapa: Object.fromEntries(cats.map((c) => [c, fin[c][Math.floor(azar() ** 1.6 * fin[c].length)]])) }]));
  const quin = { cats, abierta: true, ...tablaQuiniela(juego, cats, res, gente) };
  return { quin, memoria: MEMORIA, gente, nom, fin, res, mapa: {}, fase: q.get('demo') || 'nominar', evento: { ...EVENTO, fecha: 'jueves a las 8 pm (fecha de prueba)' } };
}
async function demo(b) {
  D ||= Object.assign(crearDemo(), { vistos: { ganadores: [], desiertas: [], extras: [] }, enVivo: location.pathname.includes('escenario') ? { sala: 'DEMO', ronda: -1, estado: 'espera', dentro: [], votaron: 0 } : null });
  const base = { yo: D.gente[0], fase: D.fase, evento: D.evento };
  if (b.op === 'guardar') { D.mapa = b.mapa; return { ok: true }; }
  const listas = () => [...new Set(CATEGORIAS.map((c) => c.grupo))];
  if (b.op === 'estado') return { fase: D.fase, ronda: 0, estado: 'votando' };
  if (b.op === 'sala') return { evento: D.evento, miembros: D.gente.map((g, i) => ({ ...g, ocupado: i % 4 === 1 })) };
  if (b.op === 'tomar') return { codigo: 'PRUEBA' };
  if (b.op === 'entrar' && D.fase === 'vivo') return { ...base, ronda: 0, estado: 'votando', de: 4, categorias: CATEGORIAS.filter((c) => c.grupo === listas()[0]), miembros: D.gente, mapa: D.mapa };
  // Ensayo del escenario: la gente entra y vota sola
  if (D.enVivo && (b.op === 'vivo' || b.op === 'escenario')) {
    const v = D.enVivo;
    if (b.que === 'abrir' && b.ronda === v.ronda + 1) Object.assign(v, { ronda: b.ronda, estado: 'votando', votaron: 0 });
    if (b.que === 'cerrar' && v.estado === 'votando') { v.estado = 'cerrada'; const ids = new Set(CATEGORIAS.filter((c) => c.grupo === listas()[b.ronda]).map((c) => c.id)); D.vistos.ganadores.push(...D.res.ganadores.filter((g) => ids.has(g.cat))); if (b.ronda === 3) D.vistos.extras = D.res.extras; }
    if (b.op === 'escenario') { if (v.dentro.length < 21) v.dentro.push(...D.gente.slice(v.dentro.length, v.dentro.length + 3).map((g) => g.id)); if (v.estado === 'votando') v.votaron = Math.min(21, v.votaron + 4); }
    return { fase: 'vivo', evento: D.evento, categorias: CATEGORIAS, finalistas: D.fin, resultados: structuredClone(D.vistos), miembros: D.gente, memoria: D.memoria, quiniela: null, vivo: structuredClone(v) };
  }
  if (b.op === 'entrar') {
    if (D.fase === 'final') return { ...base, ganadores: D.res.ganadores.map((g) => { const c = CATEGORIAS.find((x) => x.id === g.cat); return { id: g.id, nombre: D.gente.find((m) => m.id === g.id).nombre, categoria: c.nombre, frase: c.frase }; }), extra: D.res.extras.find((e) => e.id === 'd0'), quiniela: { bien: 6, de: 10, puesto: 3, jugaron: 22 }, vidente: null };
    if (D.fase === 'gala') return { ...base, abierta: D.quin.abierta, categorias: D.quin.cats.map((i) => CATEGORIAS.find((c) => c.id === i)), finalistas: D.fin, miembros: D.gente, mapa: D.mapa };
    return { ...base, categorias: CATEGORIAS, finalistas: D.fase === 'votar' ? D.fin : null, miembros: D.gente, mapa: D.mapa, memoria: '' };
  }
  if (b.op === 'memoria') return { ok: true };
  if (b.op === 'quiniela') D.quin.abierta = b.abierta;
  if (b.op === 'memorial') D.memoria = b.lista;
  if (b.op === 'fase') D.fase = b.fase;
  if (b.op === 'evento') D.evento = { titulo: b.titulo, fecha: b.fecha, firma: b.firma };
  const todo = { fase: D.fase, evento: D.evento, categorias: CATEGORIAS, finalistas: D.fin, resultados: D.res, miembros: D.gente, memoria: D.memoria, quiniela: D.quin };
  return b.op === 'escenario' || b.escena ? todo : { ...todo, quiniela: D.fase === 'gala' ? { abierta: D.quin.abierta, jugaron: D.quin.tabla.map((x) => x.id), total: 10 } : null, propuestas: ['Mi paciencia con los clientes de último minuto'], avance: { nominar: Object.fromEntries(D.gente.slice(0, 19).map((g, i) => [g.id, i % 5 ? CATEGORIAS.length : 11])), votar: {} }, nominaciones: D.nom };
}
