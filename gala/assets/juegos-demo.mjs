// Ensayo de los juegos: gente inventada que contesta sola. No guarda ni toca nada real.
import { carton, linea } from '/gala/assets/juegos-datos.mjs';
const N = ['Beto Bokeh', 'Clara Obturador', 'Iso Pérez', 'Trini Pode', 'Flash Gómez', 'Nikonor Paz', 'Sony Quispe', 'Lente Ramírez', 'Raw Mamani', 'Zoe Zoom', 'Dina Rango', 'Félix Filtro', 'Paty Parasol', 'Teo Tele', 'Luz Marina Softbox', 'Enzo Encuadre'];
const T = {
  confesion: ['Me pasé dos horas editando fotos de otro cliente y se las mandé igual', 'Le dije "sonríe" a una señora que ya estaba sonriendo', 'Hice toda la ceremonia con la tapa puesta en la segunda cámara', 'Me comí la torta de utilería', 'Le puse precio de amigo a alguien que no sabía mi nombre', 'Llegué un día antes y les dije que era para conocer el lugar'],
  funeral: ['Contestar mensajes a las 11 de la noche', 'El precio de amigo', 'Decir que sí a todo', 'Editar 800 fotos por el precio de 80', 'El miedo a hablarle a la cámara', 'Los clientes que pagan con exposición', 'Mi disco duro lleno', 'Dejar los reels para mañana', 'Trabajar sin anticipo', 'El "te aviso"'],
  propositos: ['Cobrar 300 dólares la sesión y no bajar de ahí', 'Publicar dos veces por semana todo el año', 'Firmar contrato con todos, incluida mi tía', 'Vender mi primer paquete anual a un restaurante', 'Dejar de trabajar los domingos', 'Tener 10 clientes fijos en junio'],
};
const G = N.map((n, i) => ({ id: 'd' + i, nombre: n, foto: '' })), al = () => Math.random();
let j = null, t = {}, v = {}, desde = 0;
export async function demoF(b) {
  if (b.op === 'quitar') j = null;
  if (b.op === 'poner') {
    if (b.nuevo || !j || j.tipo !== b.tipo) t = {};
    if (!j || b.nuevo || j.paso !== b.paso) v = {};
    j = { tipo: b.tipo, run: b.nuevo || !j ? Date.now() : j.run, paso: b.paso || 0, estado: b.estado, pub: b.pub || {}, priv: b.priv || {} }; desde = Date.now();
  } else if (j) {
    const k = Math.min(G.length, Math.ceil((Date.now() - desde) / 700));
    if (j.estado === 'escribir') T[j.tipo].slice(0, k).forEach((x, i) => (t['d' + (i * 3) % 16] ||= x));
    if (j.estado === 'votar') G.slice(0, k).forEach((g) => {
      if (g.id === j.priv.autor || v[g.id]) return;
      if (j.tipo === 'nunca') v[g.id] = al() < .45 ? 'si' : 'no';
      else if (j.tipo === 'confesion') v[g.id] = j.pub.ops[Math.floor(al() * j.pub.ops.length)].id;
      else if (j.tipo === 'bingo') { const m = carton(g.id).filter(() => al() < .62); v[g.id] = { m, b: linea(carton(g.id), m) ? Date.now() + G.indexOf(g) : 0 }; }
      else v[g.id] = 'tierra';
    });
  }
  return structuredClone({ juego: j, sala: 'DEMO', miembros: G, dentro: G.map((g) => g.id), textos: Object.entries(t).map(([id, x]) => ({ id, t: x })), votos: v });
}
