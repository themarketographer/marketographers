// Categorías y reglas de conteo de los MarketAwards.
// Lo usan la función del servidor (netlify/functions/gala.mjs) y el modo de prueba del navegador.
export const EVENTO = { titulo: 'MarketAwards 2026', fecha: '', firma: { nombre: '', cargo: '' } };

export const CATEGORIAS = [
  ['wifi-de-hotel', 'Ronda 1: en clase', 'Wifi de hotel', 'Aparece conectado, pero no responde'],
  ['la-suegra', 'Ronda 1: en clase', 'La suegra', 'Llega sin avisar y opina de todo'],
  ['diarrea', 'Ronda 1: en clase', 'Diarrea', 'Cuando empieza, no hay quien la pare'],
  ['modo-incognito', 'Ronda 1: en clase', 'Modo incógnito', 'Entra, mira todo y no deja rastro'],
  ['el-tio-borracho', 'Ronda 1: en clase', 'El tío borracho', 'Nadie le pidió un discurso y ya tiene el micrófono'],
  ['la-cuenta-del-restaurante', 'Ronda 1: en clase', 'La cuenta del restaurante', 'Llega al final y todos se quedan callados'],
  ['viagra', 'Ronda 2: en la comunidad', 'Viagra', 'Levanta hasta al más caído'],
  ['examen-de-prostata', 'Ronda 2: en la comunidad', 'Examen de próstata', 'Incomoda, pero alguien tenía que decírtelo a tiempo'],
  ['papel-higienico', 'Ronda 2: en la comunidad', 'Papel higiénico', 'Nadie lo valora hasta que falta'],
  ['el-apendice', 'Ronda 2: en la comunidad', 'El apéndice', 'Lleva años adentro y nadie sabe qué hace'],
  ['alarma-de-auto', 'Ronda 2: en la comunidad', 'Alarma de auto', 'Suena a las 3 de la mañana y nadie le hace caso'],
  ['donante-de-organos', 'Ronda 2: en la comunidad', 'Donante de órganos', 'Da todo de sí y no cobra ni un peso'],
  ['la-funeraria', 'Ronda 3: en el negocio', 'La funeraria', 'Tarde o temprano todos terminan siendo sus clientes'],
  ['el-motel', 'Ronda 3: en el negocio', 'El motel', 'Cobra por hora y nadie sale quejándose'],
  ['el-divorcio', 'Ronda 3: en el negocio', 'El divorcio', 'Sale caro, pero vale cada peso'],
  ['tinder', 'Ronda 3: en el negocio', 'Tinder', 'Muchos mensajes y nadie llega a la cita'],
  ['el-dealer', 'Ronda 3: en el negocio', 'El dealer', 'La primera te la regala y después ya no puedes dejar de pagarle'],
  ['condon-de-billetera', 'Ronda 3: en el negocio', 'Condón de billetera', 'Lleva años guardado esperando su momento'],
  ['el-ginecologo', 'Ronda 3: en el negocio', 'El ginecólogo', 'Trabaja donde los demás se divierten'],
  ['kamasutra-de-soltero', 'Ronda 4: el año de cada uno', 'Kamasutra de soltero', 'Se sabe toda la teoría y le falta la práctica'],
  ['tramite-publico', 'Ronda 4: el año de cada uno', 'Trámite público', 'Lleva meses casi listo y siempre le falta un papelito'],
  ['eyaculacion-precoz', 'Ronda 4: el año de cada uno', 'Eyaculación precoz', 'Termina cuando los demás recién están empezando'],
  ['embarazo-de-ocho-meses', 'Ronda 4: el año de cada uno', 'Embarazo de ocho meses', 'Creció tanto este año que ya no lo puede esconder'],
  ['zombi', 'Ronda 4: el año de cada uno', 'Zombi', 'Lo dábamos por muerto y un día volvió'],
  ['la-primera-vez', 'Ronda 4: el año de cada uno', 'La primera vez', 'Llegó con nervios y ya le agarró el gusto'],
  ['el-cunado-nuevo', 'Ronda 4: el año de cada uno', 'El cuñado nuevo', 'Acaba de llegar y ya abre el refri sin pedir permiso'],
].map(([id, grupo, nombre, frase]) => ({ id, grupo, nombre, frase, activa: true }));

// Si el panel ya guardó sus categorías, las que se agregan después entran al final de su grupo.
export function completar(lista) {
  const out = [...lista];
  for (const c of CATEGORIAS) {
    if (out.some((x) => x.id === c.id)) continue;
    const i = out.map((x) => x.grupo).lastIndexOf(c.grupo);
    out.splice(i < 0 ? out.length : i + 1, 0, c);
  }
  return out;
}

export const MEMORIA = [
  ['El cliente que dijo "te aviso"', 'Lo seguimos esperando'],
  ['El descuento que nadie pidió', 'Se fue antes de que el cliente abriera la boca'],
  ['El disco duro sin respaldo', 'Se llevó tres bodas con él'],
  ['La página web que salía este mes', 'Eso se dijo en marzo'],
  ['El reel que iba a ser viral', 'Tuvo 43 vistas y 40 eran de su mamá'],
  ['El anticipo que no se cobró', 'Descansa junto al trabajo que sí se entregó'],
  ['El cable que estaba en la mochila', 'Fue visto por última vez en una quinceañera'],
  ['Las ganas de editar', 'Partieron un domingo a las 11 de la noche'],
].map(([t, f]) => ({ t, f }));

// Quiniela: 10 sobres repartidos por toda la gala, para que haya algo en juego hasta el final.
export function elegirQuiniela(res, final, n = 10) {
  const c = res.ganadores.map((g) => g.cat).filter((id) => (final[id] || []).length > 1);
  return c.length <= n ? c : Array.from({ length: n }, (_, i) => c[Math.floor((i + 0.5) * c.length / n)]);
}
// papeletas: { idMiembro: { mapa, t } }. Si empatan, gana quien la terminó primero.
export function tablaQuiniela(papeletas, cats, res, miembros) {
  const gano = Object.fromEntries(res.ganadores.map((g) => [g.cat, g.id])), porCat = Object.fromEntries(cats.map((c) => [c, { bien: 0, de: 0 }])), tabla = [];
  for (const m of miembros) {
    const p = papeletas[m.id]; if (!p) continue;
    let bien = 0, de = 0;
    for (const c of cats) if (p.mapa?.[c]) { de++; porCat[c].de++; if (p.mapa[c] === gano[c]) { bien++; porCat[c].bien++; } }
    if (de) tabla.push({ id: m.id, bien, t: p.t || 0 });
  }
  tabla.sort((a, b) => b.bien - a.bien || a.t - b.t);
  return { tabla: tabla.map(({ id, bien }) => ({ id, bien })), porCat };
}
export const VIDENTE = 'Bola de cristal';
export const fraseVidente = (bien, de) => `Adivinó ${bien} de ${de} sobres y nadie le revisó el teléfono`;

// En las categorías de gente nueva solo se puede elegir a miembros nuevos (si hay alguno marcado).
const PARA_NUEVOS = new Set(['la-primera-vez', 'el-cunado-nuevo']);
export const elegibles = (c, miembros) => { const n = miembros.filter((m) => m.nuevo); return PARA_NUEVOS.has(c.id) && n.length > 1 ? n : miembros; };

// papeletas: { idMiembro: { idCategoria: idElegido } }  ->  { idCategoria: { idElegido: n } }
export function contar(papeletas, categorias, miembros) {
  const vale = new Set(miembros.map((m) => m.id));
  const out = {};
  for (const c of categorias) out[c.id] = {};
  for (const [quien, mapa] of Object.entries(papeletas)) {
    if (!vale.has(quien)) continue;
    for (const [cat, id] of Object.entries(mapa || {})) {
      if (!out[cat] || !vale.has(id) || id === quien) continue;
      out[cat][id] = (out[cat][id] || 0) + 1;
    }
  }
  return out;
}

const suma = (conteo) => {
  const t = {};
  for (const c of Object.values(conteo)) for (const [id, n] of Object.entries(c)) t[id] = (t[id] || 0) + n;
  return t;
};

// Los 4 más nominados. Si empatan, pasa quien tiene menos nominaciones en total (así entra más gente).
export function finalistas(conteo, max = 4) {
  const total = suma(conteo), out = {};
  for (const [cat, c] of Object.entries(conteo)) {
    out[cat] = Object.keys(c).sort((a, b) => c[b] - c[a] || total[a] - total[b] || a.localeCompare(b)).slice(0, max);
  }
  return out;
}

// Un premio por persona: se reparte empezando por la votación más alta de toda la gala.
export function resultados(conteo, final, categorias, miembros, nominaciones = {}) {
  const cats = categorias.filter((c) => c.activa && (final[c.id] || []).length);
  const total = suma(conteo), pares = [];
  for (const c of cats) for (const id of final[c.id]) {
    const v = (conteo[c.id] || {})[id] || 0;
    if (v) pares.push({ cat: c.id, id, v });
  }
  pares.sort((a, b) => b.v - a.v || total[a.id] - total[b.id] || a.id.localeCompare(b.id) || a.cat.localeCompare(b.cat));
  const gana = {}, yaTiene = new Set();
  for (const p of pares) if (!gana[p.cat] && !yaTiene.has(p.id)) { gana[p.cat] = { ...p }; yaTiene.add(p.id); }
  // Si todos los votados de una categoría ya ganaron otra, se la queda el más votado y repite.
  for (const p of pares) if (!gana[p.cat]) gana[p.cat] = { ...p, repite: true };
  const ganadores = cats.filter((c) => gana[c.id]).map((c) => ({ cat: c.id, id: gana[c.id].id, votos: gana[c.id].v, repite: !!gana[c.id].repite }));
  const desiertas = cats.filter((c) => !gana[c.id]).map((c) => c.id);
  const nombre = Object.fromEntries(categorias.map((c) => [c.id, c.nombre])), veces = suma(nominaciones);
  const extras = miembros.filter((m) => !yaTiene.has(m.id)).map((m) => {
    let mejor = null;
    for (const c of cats) {
      if (!final[c.id].includes(m.id) || !gana[c.id]) continue;
      const v = (conteo[c.id] || {})[m.id] || 0, dif = gana[c.id].v - v;
      if (!mejor || dif < mejor.dif || (dif === mejor.dif && v > mejor.v)) mejor = { cat: c.id, dif, v };
    }
    return { id: m.id, frase: fraseExtra(mejor, mejor && nombre[mejor.cat], veces[m.id] || 0) };
  });
  return { ganadores, desiertas, extras };
}

// Gala en vivo: se vota una ronda (un grupo de categorías) y se abren esos sobres antes de pasar a la siguiente.
export const rondasDe = (cats) => [...new Set(cats.filter((c) => c.activa).map((c) => c.grupo))];
// Quien ya ganó sale de la lista, mientras quede gente suficiente para repartir la ronda.
export function disponibles(miembros, ganadores, cuantas) {
  const ya = new Set(ganadores.map((g) => g.id)), libres = miembros.filter((m) => !ya.has(m.id));
  return libres.length >= cuantas + 3 ? libres : miembros;
}

export function fraseExtra(m, cat, veces = 0) {
  if (!m && veces) return `Recibió ${veces} ${veces === 1 ? 'nominación' : 'nominaciones'} y se quedó en la puerta de la final`;
  if (!m) return 'Terminó el año sin una sola nominación, o sea que nadie le guarda rencor';
  if (m.dif <= 0) return `Empató en ${cat} y perdió en el desempate`;
  return `Perdió ${cat} por ${m.dif} ${m.dif === 1 ? 'voto' : 'votos'}`;
}
