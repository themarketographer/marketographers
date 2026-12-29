// Categorías y reglas de conteo de los MarketAwards.
// Lo usan la función del servidor (netlify/functions/gala.mjs) y el modo de prueba del navegador.
export const EVENTO = { titulo: 'MarketAwards 2026', fecha: '', firma: { nombre: '', cargo: '' } };

export const CATEGORIAS = [
  ['camara-de-seguridad', 'En clase', 'Cámara de seguridad', 'Siempre está mirando y nadie la ha escuchado hablar'],
  ['licuadora', 'En clase', 'Licuadora', 'Prende el micrófono y ya nadie escucha la clase'],
  ['senal-de-ascensor', 'En clase', 'Señal de ascensor', 'Se corta justo cuando iba a decir lo importante'],
  ['refri-a-medianoche', 'En clase', 'Refri a medianoche', 'Abre la clase, mira qué hay y se va'],
  ['guardia-nocturno', 'En clase', 'Guardia nocturno', 'Sigue conectado cuando ya todos se fueron a dormir'],
  ['repeticion-de-novela', 'En clase', 'Repetición de novela', 'Pregunta lo que se explicó hace cinco minutos'],
  ['restaurante-de-carretera', 'En clase', 'Restaurante de carretera', 'A la hora que entres, está comiendo'],
  ['audio-de-8-minutos', 'En el grupo', 'Audio de 8 minutos', 'La duda era de una línea, pero primero te presenta a la familia'],
  ['visto-azul', 'En el grupo', 'Visto azul', 'Lee todo y no contesta nada'],
  ['terminos-y-condiciones', 'En el grupo', 'Términos y condiciones', 'Dice cosas importantes que nadie leyó completas'],
  ['tupper-de-mama', 'En el grupo', 'Tupper de mamá', 'Ayudó a todos y nadie le devolvió nada'],
  ['google-maps', 'En el grupo', 'Google Maps', 'Le preguntas cualquier cosa y te dice por dónde ir'],
  ['black-friday', 'En el negocio', 'Black Friday', 'Da descuentos todo el año sin que se los pidan'],
  ['dentista', 'En el negocio', 'Dentista', 'Duele cuando te cobra, pero sales sonriendo'],
  ['taximetro', 'En el negocio', 'Taxímetro', 'Empieza a cobrar desde que lo saludas'],
  ['tarjeta-de-credito', 'En el negocio', 'Tarjeta de crédito', 'Compra el lente hoy y después ve cómo lo paga'],
  ['carrito-abandonado', 'En el negocio', 'Carrito abandonado', 'Lleva meses a punto de lanzar su página'],
  ['cuarenta-pestanas', 'En el negocio', 'Navegador con 40 pestañas', 'Tiene mil proyectos abiertos y uno está sonando'],
  ['gimnasio-en-enero', 'En el negocio', 'Gimnasio en enero', 'Empezó el reto con todo y en febrero ya no lo vimos'],
  ['microondas', 'En el negocio', 'Microondas', 'Quiere resultados en 30 segundos'],
  ['olla-a-presion', 'En el negocio', 'Olla a presión', 'Calladito todo el año hasta que explotó de clientes'],
  ['colado-de-boda', 'Recién llegados', 'Colado de boda', 'Llegó hace poco y ya está bailando con la tía'],
  ['fotocopiadora', 'Recién llegados', 'Fotocopiadora', 'Aplica la clase tal cual y le funciona'],
  ['auto-nuevo', 'Recién llegados', 'Auto nuevo', 'Todavía huele a recién salido y ya lo quieren manejar todos'],
].map(([id, grupo, nombre, frase]) => ({ id, grupo, nombre, frase, activa: true }));

// En las categorías de recién llegados solo se puede elegir a miembros nuevos (si hay alguno marcado).
export const GRUPO_NUEVOS = 'Recién llegados';
export const elegibles = (c, miembros) => { const n = miembros.filter((m) => m.nuevo); return c.grupo === GRUPO_NUEVOS && n.length > 1 ? n : miembros; };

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

export function fraseExtra(m, cat, veces = 0) {
  if (!m && veces) return `Recibió ${veces} ${veces === 1 ? 'nominación' : 'nominaciones'} y se quedó en la puerta de la final`;
  if (!m) return 'Terminó el año sin una sola nominación, o sea que nadie le guarda rencor';
  if (m.dif <= 0) return `Empató en ${cat} y perdió en el desempate`;
  return `Perdió ${cat} por ${m.dif} ${m.dif === 1 ? 'voto' : 'votos'}`;
}
