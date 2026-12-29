// Dibuja el certificado sobre la misma plantilla del año pasado. Lo usan la gala y la descarga.
const aqui = (f) => new URL(f, import.meta.url).href;
const TINTA = '#6f4e1a';
let listo;
function preparar() {
  return (listo ||= (async () => {
    const f = [['Firma', 'firma.woff2'], ['Sanchez', 'sanchez.woff2'], ['Young Serif', 'youngserif.woff2']].map(([n, u]) => new FontFace(n, `url(${aqui(u)})`));
    await Promise.all(f.map(async (x) => document.fonts.add(await x.load())));
    const img = new Image(); img.src = aqui('certificado.webp'); await img.decode();
    return img;
  })());
}
function ajustar(x, t, fuente, max, ancho) { let s = max; do { x.font = `${s}px "${fuente}"`; s -= 2; } while (x.measureText(t).width > ancho && s > 18); }
function lineas(x, t, ancho) {
  if (x.measureText(t).width <= ancho) return [t];
  const p = t.split(' '); let mejor = [t], dif = Infinity;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), wa = x.measureText(a).width, wb = x.measureText(b).width;
    if (Math.max(wa, wb) <= ancho && Math.abs(wa - wb) < dif) { dif = Math.abs(wa - wb); mejor = [a, b]; }
  }
  return mejor;
}
export async function certificado({ nombre, categoria, frase, extra = false, firma }) {
  const img = await preparar();
  const c = document.createElement('canvas'); c.width = 2000; c.height = 1414;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, 2000, 1414);
  x.fillStyle = TINTA; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if ('letterSpacing' in x) x.letterSpacing = '2px';
  x.font = '50px "Sanchez"'; x.fillText(extra ? 'DE RECONTRA CONSOLACIÓN' : 'DE RECONTRA RECONOCIMIENTO', 1000, 383);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  ajustar(x, nombre, 'Firma', 190, 900); x.fillText(nombre, 1000, 728);
  ajustar(x, categoria, 'Young Serif', 62, 1050); x.fillText(categoria, 1000, 876);
  x.font = '37px "Sanchez"'; lineas(x, frase, 1080).forEach((l, i) => x.fillText(l, 1000, 926 + i * 46));
  if (firma?.nombre) {
    x.fillRect(1183, 1137, 380, 2.5);
    ajustar(x, firma.nombre, 'Firma', 84, 340); x.fillText(firma.nombre, 1373, 1122);
    ajustar(x, firma.nombre, 'Sanchez', 38, 380); x.fillText(firma.nombre, 1373, 1196);
    ajustar(x, firma.cargo || '', 'Sanchez', 25, 380); x.fillText(firma.cargo || '', 1373, 1235);
  }
  return c;
}
// Imagen vertical (1080 x 1920) para historias. Deja libres las franjas que tapa Instagram arriba y abajo.
export async function historia(cert, { titulo, categoria }) {
  const est = new Image(); est.src = aqui('estatuilla.webp');
  await Promise.all([est.decode(), document.fonts.load('60px Working'), document.fonts.load('600 34px Poppins')]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const x = c.getContext('2d'); x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 1080, 1920);
  const luz = x.createRadialGradient(540, 1250, 60, 540, 1250, 900); luz.addColorStop(0, '#5a4217'); luz.addColorStop(.55, '#231b0c'); luz.addColorStop(1, '#0c0c0c');
  x.fillStyle = luz; x.fillRect(0, 0, 1080, 1920);
  x.textAlign = 'center'; x.fillStyle = '#f8f8f8'; x.font = '600 34px Poppins, sans-serif'; x.fillText(`En los ${titulo} me gané`, 540, 330);
  x.fillStyle = '#fddc5b'; let s = 104; do { x.font = `${s}px Working, Poppins, sans-serif`; s -= 4; } while (lineas(x, categoria, 900).some((l) => x.measureText(l).width > 900) && s > 50);
  const L = lineas(x, categoria, 900); L.forEach((l, i) => x.fillText(l, 540, 450 + i * (s + 12)));
  const y = 450 + (L.length - 1) * (s + 12) + 60;
  const h = 1240, w = h * est.width / est.height; x.drawImage(est, 540 - w / 2, y - 20, w, h);
  x.save(); x.translate(540, y + 770); x.rotate(-.035); x.shadowColor = '#000b'; x.shadowBlur = 50; x.shadowOffsetY = 20; x.drawImage(cert, -480, -340, 960, 679); x.restore();
  return c;
}
export async function promesa({ nombre, texto, testigos }) {
  const est = new Image(); est.src = aqui('estatuilla.webp');
  await Promise.all([est.decode(), document.fonts.load('60px Working'), document.fonts.load('600 34px Poppins')]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
  const luz = x.createRadialGradient(540, 1500, 60, 540, 1500, 1000); luz.addColorStop(0, '#5a4217'); luz.addColorStop(.55, '#231b0c'); luz.addColorStop(1, '#0c0c0c');
  x.fillStyle = luz; x.fillRect(0, 0, 1080, 1920); x.textAlign = 'center';
  x.fillStyle = '#f8f8f8'; x.font = '600 34px Poppins, sans-serif'; x.fillText('Mi promesa para el 2027', 540, 330);
  let s = 92, L; const cortar = () => { x.font = `${s}px Working, Poppins, sans-serif`; L = ['']; for (const w of texto.split(' ')) { const t = (L.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > 880) L.push(w); else L[L.length - 1] = t; } };
  for (cortar(); L.length * s * 1.14 > 520 && s > 40; s -= 4) cortar(); cortar();
  x.fillStyle = '#fddc5b'; L.forEach((l, i) => x.fillText(l, 540, 440 + i * s * 1.14));
  let y = 440 + (L.length - 1) * s * 1.14 + 84; x.fillStyle = '#b9b9b9'; x.font = '400 32px Poppins, sans-serif'; x.fillText(testigos > 1 ? `${nombre}, con ${testigos} testigos` : nombre, 540, y);
  const h = 1920 - y - 60, H = Math.max(h, 900), w = H * est.width / est.height; x.drawImage(est, 540 - w / 2, y + 60, w, H); return c;
}
export async function descargar(canvas, nombre) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  const archivo = new File([blob], `${nombre}.jpg`, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
