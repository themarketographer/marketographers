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
export async function descargar(canvas, nombre) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  const archivo = new File([blob], `Certificado ${nombre}.jpg`, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
