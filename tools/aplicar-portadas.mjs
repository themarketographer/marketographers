// Aplica la identidad de las portadas a /cursos/ y a cada curso.
// Uso (desde la raíz del repo):  node tools/aplicar-portadas.mjs [carpeta_de_salida]
// Lee los HTML generados por el panel, les agrega tema, manchas y objetos, y los
// escribe en la carpeta de salida (por defecto los sobreescribe en el repo).
// Es idempotente: correrlo dos veces no duplica nada.
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2] || '.';
const O = '/cursos/assets/objetos/';
const TEMAS = {
  'fotografia-de-novato-a-pro':           ['t-brown',  'camara',     ['celular','etiqueta']],
  'marketing-para-fotografos':            ['t-red',    'megafono',   ['diana','etiqueta']],
  'meta-ads-para-creativos':              ['t-purple', 'diana',      ['megafono','laptop']],
  'landing-pages-con-ia':                 ['t-indigo', 'ventana',    ['laptop','engranajes']],
  'zoom-coach':                           ['t-navy',   'laptop',     ['megafono','etiqueta']],
  'fotografia-con-iphone':                ['t-orange', 'celular',    ['camara','etiqueta']],
  'agenda-automatica-cal-iphone':         ['t-blue',   'engranajes', ['celular','laptop']],
  'shortcuts-iphone':                     ['t-slate',  'celular',    ['engranajes','ventana']],
  'fotografia-con-iphone-para-restaurantes': ['t-magenta','camara',  ['etiqueta','celular']],
};
// Cursos con fondo blanco (el resto va en negro)
const CLAROS = new Set(['fotografia-con-iphone','landing-pages-con-ia','agenda-automatica-cal-iphone','shortcuts-iphone']);
const DEFECTO = ['t-slate', 'ventana', ['engranajes', 'laptop']];
const BLOBS = ''; // sin manchas difuminadas: era una de las marcas típicas de web hecha con IA
const sinManchas = (h) => h.replace(/<span class="blobs"[^>]*>(<i><\/i>)+<\/span>/g, '').replace(/<div class="hub-blobs"[^>]*>(<i><\/i>)+<\/div>/g, '');
const img = (n, c) => `<img class="obj ${c}" src="${O}${n}.webp" alt="" decoding="async">`;
const tema = (slug) => TEMAS[slug] || DEFECTO;

function base(html) {
  if (!html.includes('cursos-portadas.css'))
    html = html.replace('<link rel="stylesheet" href="/cursos/assets/cursos.css">',
      '<link rel="stylesheet" href="/cursos/assets/cursos.css"><link rel="stylesheet" href="/cursos/assets/cursos-portadas.css">');
  return html;
}
function curso(html, slug) {
  const [t, main, sats] = tema(slug);
  html = sinManchas(base(html));
  html = html.replace(/<body( class="[^"]*")?>/, `<body class="tema ${t}${CLAROS.has(slug) ? ' claro' : ''}">`);
  if (!html.includes('class="stage"')) {
    html = html.replace(/<div class="fade-in d2"><div class="cv[^"]*">[\s\S]*?<\/div><\/div>/,
      `<div class="fade-in d2 stage" aria-hidden="true">${img(main,'o-main')}${img(sats[0],'o-a')}${img(sats[1],'o-b')}</div>`);
    html = html.replace(/(<section class="c-hero">)/, `$1${BLOBS}`);
  }
  return html;
}
function hub(html, data) {
  html = sinManchas(base(html));
  html = html.replace(/<body( class="[^"]*")?>/, '<body class="hub-page">');
  // Collage de objetos dentro del contenedor del hero (se rehace cada vez)
  html = html.replace(/<div class="hub-objs"[^>]*>(?:<img[^>]*>)+<\/div>/g, '');
  const objs = `<div class="hub-objs" aria-hidden="true">` +
    ['camara','megafono','celular','diana'].map((n,i)=>img(n,'h'+(i+1))).join('') + `</div>`;
  html = html.replace(/(<section class="c-hero hub-hero">[\s\S]*?<div class="wrap[^"]*">[\s\S]*?<div class="cat-nav">[\s\S]*?<\/div>)/, `$1${objs}`);
  html = html.replace(/<a class="ccard card-glass"([^>]*?)data-curso="([^"]+)">\s*<div class="cv[^"]*">[\s\S]*?<\/div>\s*(<div class="ccard-body">)/g,
    (m, pre, slug, body) => {
      const [t, main, sats] = tema(slug);
      const nombre = (data.find(c => c.slug === slug) || {}).nombre || slug;
      const board = `<div class="board" aria-hidden="true">${BLOBS}${img(sats[0],'o-a')}${img(sats[1],'o-b')}${img(main,'o-main')}` +
        `<span class="bpill">Curso online</span><span class="btitle">${nombre}</span></div>`;
      return `<a class="ccard card-glass ${t}"${pre}data-curso="${slug}">${board}${body}`;
    });
  return html;
}
function escribir(rel, contenido) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, contenido);
  console.log('ok', rel);
}

const src = fs.readFileSync('cursos/cursos-data.js', 'utf8');
const data = new Function(src + ';return cursos;')();
escribir('cursos/index.html', hub(fs.readFileSync('cursos/index.html', 'utf8'), data));
for (const d of fs.readdirSync('cursos', { withFileTypes: true })) {
  const f = `cursos/${d.name}/index.html`;
  if (d.isDirectory() && fs.existsSync(f)) escribir(f, curso(fs.readFileSync(f, 'utf8'), d.name));
}
