// Lo que cada persona ve en el celular durante los juegos.
import { cara, el } from '/gala/assets/api.mjs';
import { BINGO, NUNCA, carton, linea } from '/gala/assets/juegos-datos.mjs';

export const pedirF = async (cuerpo, clave) => {
  const r = await fetch('/api/fiesta', { method: 'POST', headers: { 'content-type': 'application/json', ...(clave != null ? { 'x-gala-clave': clave } : {}) }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'red'), { codigo: d.error || 'red' }); return d;
};
const hoja = (...n) => el('div', { class: 'hoja' }, n);
const titulo = (h, p) => el('div', { class: 'pregunta' }, el('h1', {}, h), p ? el('p', { class: 'suave' }, p) : '');
const ESCRIBIR = {
  confesion: ['Confiésate', 'Cuenta algo vergonzoso que te pasó con un cliente este año. Sale en la pantalla sin tu nombre, los demás adivinan de quién es y al final se revela.', 'Me confundí de iglesia y le hice media sesión a otra novia', 'Cuenta la historia corta, sin detalles que te delaten al toque.', 200],
  funeral: ['¿Qué entierras del 2026?', 'Una costumbre, un precio, un cliente, un miedo. Sale en una lápida, sin tu nombre.', 'Contestar mensajes a las 11 de la noche', 'Corto, que tiene que entrar en una lápida.', 70],
  propositos: ['¿Qué prometes para el 2027?', 'Sale en la pantalla con tu nombre y se guarda hasta diciembre. Con un número es más difícil hacerse el loco después.', 'Cobrar 300 dólares la sesión y no bajar de ahí', 'Una sola promesa.', 110],
};

export async function jugar({ codigo, pintar, foco, salir }) {
  let d; try { d = await pedirF({ op: 'ver', codigo }); } catch (e) { return e.codigo === 'codigo' ? salir() : pintar(hoja(titulo('Se cortó la conexión', 'Revisa tu internet. Esto se reintenta solo.'))), false; }
  const J = d.juego; if (!J) return salir();
  const p = J.pub, mandar = (x) => pedirF({ op: 'responder', codigo, run: J.run, paso: J.paso, ...x });
  const est = el('p', { class: 'aviso chico suave', role: 'status' });
  const intentar = async (x, ok) => { est.className = 'aviso chico suave'; est.textContent = 'Guardando'; try { await mandar(x); est.textContent = ok; } catch (e) { est.className = 'aviso chico mal'; est.textContent = e.codigo === 'paso' ? 'Ya se cerró esta parte.' : 'No se guardó. Prueba otra vez.'; } };
  const mira = (h, t) => { pintar(hoja(titulo(h, t || 'Mira la pantalla de Zoom.'))); foco(); };

  if (J.estado === 'escribir') {
    const [h, t, ph, ayuda, max] = ESCRIBIR[J.tipo], a = el('textarea', { rows: 4, maxlength: max, placeholder: ph }), b = el('button', { class: 'btn', type: 'button' }, d.texto ? 'Cambiar' : 'Mandar');
    a.value = d.texto; let r, ult = d.texto;
    const guardar = async () => { clearTimeout(r); if (a.value.trim() === ult) return; ult = a.value.trim(); await intentar({ texto: ult }, ult ? 'Guardado. Lo puedes cambiar hasta que Pablo siga.' : 'Listo, lo borramos.'); b.textContent = ult ? 'Cambiar' : 'Mandar'; };
    a.oninput = () => { clearTimeout(r); r = setTimeout(guardar, 2500); }; a.onblur = guardar; b.onclick = () => { if (a.value.trim() === ult && ult) est.textContent = 'Ya está guardado.'; guardar(); };
    if (d.texto) est.textContent = 'Guardado. Lo puedes cambiar hasta que Pablo siga.';
    pintar(hoja(titulo(h, t), el('label', { class: 'campo' }, ayuda, a), est, b)); return foco();
  }

  if (J.tipo === 'nunca') {
    const f = NUNCA[J.paso] || p.frase;
    if (J.estado !== 'votar') return mira(f, d.v === 'si' ? 'Dijiste que sí. Tu nombre ya está en la pantalla.' : d.v === 'no' ? 'Dijiste que nunca. A ver si te creen.' : 'No contestaste, y eso también dice algo.');
    const bs = [['si', 'Yo sí'], ['no', 'Yo nunca']].map(([v, t]) => el('button', { class: 'btn grande' + (d.v === v ? '' : ' sec'), type: 'button', 'aria-pressed': String(d.v === v), onclick: () => { bs.forEach((x, i) => { const on = (i ? 'no' : 'si') === v; x.className = 'btn grande' + (on ? '' : ' sec'); x.setAttribute('aria-pressed', String(on)); }); intentar({ v }, 'Listo.'); } }, t));
    pintar(hoja(titulo(f), el('div', { class: 'dos' }, bs), est, el('p', { class: 'chico suave' }, 'Si dices que sí, tu nombre sale en la pantalla.'))); return foco();
  }

  if (J.tipo === 'confesion') {
    if (J.estado === 'ver') { if (!p.autor) return mira('Se acabaron las confesiones', 'Lo que pasó acá queda en la grabación.'); return mira(d.mio ? 'Te descubrieron' : d.v === p.autor.id ? 'Adivinaste' : `Era de ${p.autor.nombre}`, d.mio ? 'Ya puedes contar la versión larga.' : d.v ? '' : 'Esta vez no votaste.'); }
    if (d.mio) return mira('Esta es tuya', 'Pon cara de que no sabes nada.');
    const ops = (p.ops || []).map((m) => { const i = el('input', { type: 'radio', name: 'op', value: m.id }); i.checked = d.v === m.id; i.onchange = () => intentar({ v: m.id }, 'Listo, lo puedes cambiar.'); return el('label', { class: 'op' }, i, cara(m), el('span', {}, m.nombre)); });
    pintar(hoja(titulo('¿De quién es?', p.texto), el('fieldset', { 'aria-label': 'Opciones' }, el('div', { class: 'lista cuatro' }, ops)), est)); return foco();
  }

  if (J.tipo === 'funeral') {
    if (J.estado !== 'votar') return p.fin ? mira('Que en paz descuenten', 'Nadie tiene permiso de desenterrar nada en enero.') : mira('Silencio, por favor', d.texto ? `Tu muerto: ${d.texto}` : 'Mira la pantalla de Zoom.');
    const b = el('button', { class: 'btn grande', type: 'button', disabled: d.v === 'tierra', onclick: async () => { b.disabled = true; await intentar({ v: 'tierra' }, 'Descansa bajo tierra.'); if (est.classList.contains('mal')) b.disabled = false; } }, 'Echar tierra');
    pintar(hoja(titulo('Unas últimas palabras', d.texto ? `Hoy despedimos a "${d.texto}". Si ya te despediste, échale tierra.` : 'No enterraste nada, pero puedes ayudar con la pala.'), b, est)); return foco();
  }

  if (J.tipo === 'bingo') {
    const c = carton(d.yo.id); let m = d.v?.m || [], hecho = !!d.v?.b;
    const cel = c.map((k) => el('button', { class: 'cas', type: 'button', 'aria-pressed': String(m.includes(k)), disabled: J.estado !== 'votar', onclick: () => {
      m = m.includes(k) ? m.filter((x) => x !== k) : [...m, k]; cel[c.indexOf(k)].setAttribute('aria-pressed', String(m.includes(k))); ver(); clearTimeout(r); r = setTimeout(() => intentar({ v: { m, b: !!linea(c, m) } }, ''), 700);
    } }, BINGO[k]));
    let r; const g = el('p', { class: 'linea', role: 'status' });
    const ver = () => { const l = linea(c, m); cel.forEach((x, i) => x.classList.toggle('gana', !!l?.includes(i))); if (l) hecho = true; g.textContent = l ? '¡Bingo! Prende el micrófono, te toca contar.' : hecho ? 'Ya hiciste bingo.' : ''; };
    pintar(hoja(titulo('Tu cartón del 2026', 'Toca lo que sí te pasó este año. Con 4 en línea haces bingo.'), el('div', { class: 'carton' }, cel), g, est)); ver(); return foco();
  }

  if (J.tipo === 'propositos') {
    if (!d.texto) return mira('La cápsula ya se cerró', 'No dejaste ninguna promesa. Todavía puedes decirla en voz alta.');
    const b = el('button', { class: 'btn', type: 'button', onclick: async () => { const { promesa, descargar } = await import('/gala/assets/certificado.mjs'); b.disabled = true; await descargar(await promesa({ nombre: d.yo.nombre, texto: d.texto, testigos: p.testigos }), `Promesa 2027 ${d.yo.nombre}`); b.disabled = false; } }, 'Imagen para historias');
    pintar(hoja(titulo('Tu promesa quedó guardada', d.texto), el('p', { class: 'suave', style: 'margin-bottom:24px' }, 'Se lee otra vez en la última clase del 2027, delante de los mismos testigos.'), b)); return foco();
  }
  return mira(p.nombre ? `Le toca a ${p.nombre}` : 'La ruleta', p.reto || 'Reza para que no salga tu nombre.');
}
