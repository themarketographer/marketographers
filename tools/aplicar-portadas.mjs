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
const P = '/cursos/assets/portadas/';
const tema = (slug) => TEMAS[slug] || DEFECTO;
const tieneImg = (slug) => fs.existsSync(path.join(OUT, `cursos/assets/portadas/${slug}.webp`));

// Los cursos llevan su propio tema fijo: el interruptor claro/oscuro del sitio no los toca.
const FIJO = '<script id="tema-fijo">document.documentElement.setAttribute("data-fixed-theme","1");document.documentElement.removeAttribute("data-theme")</script>';
const FIJO_FIN = '<script id="tema-fijo-fin">document.documentElement.removeAttribute("data-theme")</script>';
const TILT = `<script id="portada-js">(function(){var f=document.querySelector('.portada');if(!f||matchMedia('(prefers-reduced-motion:reduce)').matches||!matchMedia('(pointer:fine)').matches)return;
var rx=0,ry=0,tx=0,ty=0,raf=0;function loop(){rx+=(tx-rx)*.12;ry+=(ty-ry)*.12;f.style.setProperty('--rx',rx.toFixed(2)+'deg');f.style.setProperty('--ry',ry.toFixed(2)+'deg');raf=(Math.abs(tx-rx)>.01||Math.abs(ty-ry)>.01)?requestAnimationFrame(loop):0}
function go(){if(!raf)raf=requestAnimationFrame(loop)}
f.addEventListener('pointermove',function(e){var r=f.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;ty=x*7;tx=-y*5;f.style.setProperty('--sx',(x+.5)*100+'%');go()});
f.addEventListener('pointerleave',function(){tx=0;ty=0;go()})})()</script>`;

function base(html) {
  html = html.replace(/<span class="blobs"[^>]*>(<i><\/i>)+<\/span>/g, '').replace(/<div class="hub-blobs"[^>]*>(<i><\/i>)+<\/div>/g, '');
  if (!html.includes('cursos-portadas.css'))
    html = html.replace('<link rel="stylesheet" href="/cursos/assets/cursos.css">',
      '<link rel="stylesheet" href="/cursos/assets/cursos.css"><link rel="stylesheet" href="/cursos/assets/cursos-portadas.css">');
  // Quitar el script que aplica el tema global guardado y fijar el del curso
  html = html.replace(/<script>try\{if\(localStorage\.getItem\("mk-theme"\)==="light"\)[^<]*<\/script>/, '');
  if (!html.includes('id="tema-fijo"')) html = html.replace('</head>', FIJO + '</head>');
  if (!html.includes('id="tema-fijo-fin"')) html = html.replace('</body>', FIJO_FIN + '</body>');
  return html;
}
function curso(html, slug, nombre) {
  const [t] = tema(slug);
  html = base(html);
  html = html.replace(/<body( class="[^"]*")?>/, `<body class="tema ${t}${CLAROS.has(slug) ? ' claro' : ''}">`);
  if (tieneImg(slug)) {
    const fig = `<div class="fade-in portada-wrap"><figure class="portada"><img src="${P}${slug}.webp" width="1920" height="1080" alt="Portada del curso ${nombre.replace(/"/g, '&quot;')}" fetchpriority="high"></figure></div>`;
    html = html.replace(/<div class="fade-in d2 stage"[^>]*>[\s\S]*?<\/div>(?=\s*<\/div>\s*<\/section>)/, fig);
    html = html.replace(/<div class="fade-in portada-wrap">[\s\S]*?<\/figure><\/div>/, fig);
    html = html.replace(/<div class="fade-in d2"><div class="cv[^"]*">[\s\S]*?<\/div><\/div>/, fig);
  }
  if (!html.includes('id="portada-js"')) html = html.replace('</body>', TILT + '</body>');
  return html;
}
function hub(html, data) {
  html = base(html);
  html = html.replace(/<body( class="[^"]*")?>/, '<body class="hub-page">');
  html = html.replace(/<div class="hub-objs"[^>]*>(?:<img[^>]*>)+<\/div>/g, '').replace(/<div class="hub-fan"[^>]*>[\s\S]*?<\/div>(?=\s*<\/div>\s*<\/section>)/, '');
  const fan = `<div class="hub-fan" aria-hidden="true">` +
    ['fotografia-de-novato-a-pro', 'meta-ads-para-creativos', 'agenda-automatica-cal-iphone'].map(s => `<figure><img src="${P}${s}.webp" alt="" width="1920" height="1080" decoding="async"></figure>`).join('') + `</div>`;
  html = html.replace(/(<section class="c-hero hub-hero">[\s\S]*?<div class="wrap[^"]*">[\s\S]*?<div class="cat-nav">[\s\S]*?<\/div>)/, `$1${fan}`);
  html = html.replace(/<a class="ccard card-glass[^"]*"([^>]*?)data-curso="([^"]+)">\s*<div class="(?:cv|board)[\s\S]*?<\/div>\s*(<div class="ccard-body">)/g,
    (m, pre, slug, body) => {
      const [t] = tema(slug);
      const nombre = (data.find(c => c.slug === slug) || {}).nombre || slug;
      const cover = tieneImg(slug)
        ? `<div class="cover"><img src="${P}${slug}.webp" alt="Portada del curso ${nombre.replace(/"/g, '&quot;')}" width="1920" height="1080" loading="lazy" decoding="async"></div>`
        : `<div class="cover"></div>`;
      return `<a class="ccard card-glass ${t}"${pre}data-curso="${slug}">${cover}${body}`;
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
  if (d.isDirectory() && fs.existsSync(f)) escribir(f, curso(fs.readFileSync(f, 'utf8'), d.name, (data.find(c => c.slug === d.name) || {}).nombre || d.name));
}
