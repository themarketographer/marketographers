// Genera la propuesta "Cuarto oscuro": home, /cursos/ y los cursos publicados.
// Uso (desde la raíz del repo):  node tools/propuesta/build.mjs
// Lee el contenido de cursos/cursos-data.js y toma de la rama main (git show main:...)
// el <head> original de cada página (GA4, Pixel, CAPI, JSON-LD, canonical, og) y los
// enlaces de compra, para no perder tracking. No toca main.
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const fromMain = (p) => sh(`git show main:${p}`);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cursos = new Function(fs.readFileSync('cursos/cursos-data.js', 'utf8') + ';return cursos')();

const ACC = { 'fotografia-de-novato-a-pro': '#c08a5a', 'marketing-para-fotografos': '#ef5b48', 'meta-ads-para-creativos': '#8f78f2', 'zoom-coach': '#4f7cff', 'landing-pages-con-ia': '#5b5be0', 'fotografia-con-iphone': '#f2862e', 'agenda-automatica-cal-iphone': '#2f8cff', 'shortcuts-iphone': '#64748b' };
const CLAROS = new Set(['fotografia-con-iphone', 'landing-pages-con-ia', 'agenda-automatica-cal-iphone', 'shortcuts-iphone']);
const MEMBRESIA = 'https://nas.com/marketographers/join-membership/690025802c8123e0f9b762ef';
const WA = 'https://api.whatsapp.com/send?phone=+59169422335&text=%C2%A1Hola%2C%20Pablo!%20Vi%20la%20p%C3%A1gina%20de%20la%20membres%C3%ADa%20y%20tengo%20una%20pregunta';
const PAB = 'https://res.cloudinary.com/dplhu2z6j/image/upload/q_auto,f_auto,w_900/v1790061651/marketographers/pablo-villarroel-about-marketographers.jpg';
const THUMB = 'https://res.cloudinary.com/dplhu2z6j/image/upload/q_auto,f_auto,w_1400/v1790061642/marketographers/vsl-thumbnail-pablo-marketographers.jpg';
const CLASE = 'https://res.cloudinary.com/dplhu2z6j/image/upload/q_auto:best,f_auto,w_1000/v1771218778/Captura_clase_vzvoyr.jpg';

// ---------- piezas comunes ----------
function headOf(html, { title, desc } = {}) {
  let h = html.slice(0, html.indexOf('</head>'));
  h = h.replace(/<link[^>]*rel="stylesheet"[^>]*(global|cursos|cursos-portadas|fx)\.css"[^>]*>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<script[^>]*id="tema-fijo"[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<script>try\{if\(localStorage\.getItem\("mk-theme"\)[\s\S]*?<\/script>/, '')
    .replace(/<link rel="preload" as="font"[^>]*>/g, '')
    .replace(/<meta name="theme-color"[^>]*>/, '');
  return h + '<meta name="theme-color" content="#0a0a0b">\n<link rel="preload" href="/assets/fonts/Working-500.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="/assets/nueva/nueva.css">\n</head>\n';
}
const WORDMARK = '<a class="mark" href="/" aria-label="The Marketographers">the marketo<i>g</i>raphers</a>';
const nav = (links, cta, ctaAttrs = '', tone = '') => `<header class="nav ${tone}"><div class="w">${WORDMARK}${links.map(([h, t]) => `<a class="l" href="${h}">${t}</a>`).join('')}<a class="btn" href="${cta[0]}" ${ctaAttrs}>${cta[1]}</a></div></header>`;
const footer = `<footer class="ft"><div class="w"><a class="mark" href="/">the marketo<i>g</i>raphers</a><span>© 2026 The Marketographers · <a href="/privacidad/">Privacidad</a></span></div></footer>`;
const wa = `<a class="wa" href="${WA}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.500l1.700-5.100A8.400 8.400 0 1 1 21 11.500Z"/></svg></a>`;
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const camSlab = (extra = '') => `<div class="slab vf" role="button" tabindex="0" aria-label="Tocar para sacar una foto" ${extra}>
  <div class="fig"><img src="/assets/nueva/xt5-senala.webp" width="537" height="1500" alt="Pablo Villarroel con una cámara Fujifilm X-T5 en lugar de cabeza, señalando al lector" fetchpriority="high"><span class="lens" aria-hidden="true"></span></div>
  <span class="ro mono" aria-hidden="true">Fotos <b>00</b> / 36</span></div>`;
const script = '<script src="/assets/nueva/nueva.js" defer></script>';
const sp = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);

// ---------- HOME ----------
function home() {
  const src = fromMain('index.html');
  const body = src.slice(src.indexOf('<body'));
  const scripts = [...body.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[0]);
  const trk = scripts.slice(0, 3).join('\n');
  const app = [...body.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)][4][1];
  const grab = (name) => { const i = app.indexOf('const ' + name + ' ='); const st = app.indexOf('[', i); const en = app.indexOf('\n];', st) + 2; return new Function('return ' + app.slice(st, en))(); };
  const tes = grab('testimonios'), incl = grab('includesCards'), faqs = grab('faqs'), feat = grab('pricingFeatures');
  const icons = ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'];

  const dudas = [
    ['“Es caro”', 'Son $33 al mes, menos de $1.10 al día. Con que dejes de rebajar un solo trabajo al mes, ya la recuperaste. Haz la cuenta en la calculadora y me cuentas.'],
    ['“No tengo tiempo”', 'Las clases son en vivo dos veces por semana y quedan grabadas. Si te alcanza el tiempo para editar a las 3 AM, te alcanza para una clase que te devuelva esas horas.'],
    ['“Ya hice cursos y no me sirvieron”', 'Entonces ya conoces el dolor de aprender y no aplicar. Aquí cada clase termina con una tarea para ese mismo día, y si te atoras escribes al grupo y alguien te responde en minutos.'],
    ['“Mi nicho es muy raro”', 'Hay miembros de 17 países y de especialidades que ni sabías que existían. Un cliente que paga busca lo mismo en todos los nichos: que alguien le explique por qué elegirte.'],
    ['“No sé nada de marketing”', 'Mejor. Nadie te enseñó malas mañas todavía. Empezamos desde cero, con un paso a paso con orden, y la primera tarea la haces hoy.'],
  ];

  const html = `<!DOCTYPE html>
<html lang="es">
${headOf(src)}<body>
${nav([['#problema', 'El problema'], ['#incluye', 'Qué incluye'], ['#casos', 'Casos'], ['#planes', 'Precio'], ['#faq', 'Preguntas']], ['#planes', 'Entrar'], 'data-mid="1"', 'on-paper')}
<main>
<section class="band paper grain hero" id="inicio"><div class="w">
  <div>
    <h1 class="d d-xl">Tu cliente ideal ya eligió. <mark>Eligió al fotógrafo que sí sabe venderse.</mark></h1>
    <p class="lead">Dale 90 segundos al video. Si no te interesa, no perdiste nada. Si te interesa, te espero más abajo.</p>
    <div class="acts"><a class="btn lg halo" href="#planes" data-mid="1">Ya estoy listo para entrar <span class="ar">→</span></a><a class="btn lg ghost" href="#video">Ver el video</a></div>
    <div class="facts"><div><strong data-count="500" data-pre="+">+500</strong><span>fotógrafos adentro</span></div><div><strong data-count="17">17</strong><span>países</span></div><div><strong>2 x semana</strong><span>clases en vivo por Zoom</span></div></div>
  </div>
  ${camSlab()}
</div></section>

<section class="band ink grain" id="video"><div class="w">
  <h2 class="d d-m rv">Tu PDF con precios sigue en “leído”. ¿Quieres saber por qué?</h2>
  <div class="vid vf rv"><button type="button" data-yt="FE5oEd88x98" aria-label="Reproducir el video de Pablo"><img src="${THUMB}" alt="Pablo Villarroel frente a la cámara" width="1400" height="788" loading="lazy"><span class="pl"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.500z"/></svg></span></button></div>
  <p class="cap">Con sonido. Sí, digo groserías.</p>
</div></section>

<section class="band yel grain" id="escenas"><div class="w">
  <h2 class="d d-l rv" style="max-width:15ch">Si una de estas escenas te suena, <mark>tu problema se llama ventas.</mark></h2>
  <div class="scenes">
    <article class="sc rv" style="--i:0"><time>Viernes, 10:47 pm</time><div class="bub"><p>Hola, ¿cuánto cobras por una sesión?</p><p class="me">¿$50?</p><p>Uy, otro me cobra $30</p><p class="me">Te la dejo en $35</p><p class="sys">Visto 10:52 pm</p></div><h3>Negociaste contra ti</h3><p class="t">Pusiste el precio mirando al vecino y lo bajaste antes de que te lo pidieran.</p></article>
    <article class="sc rv" style="--i:1"><time>Domingo, 8:15 pm</time><div class="big">2.300</div><div class="bub"><p class="sys">me gusta · 0 consultas</p></div><h3>El reel que se hizo viral</h3><p class="t">Los likes se sienten como aplausos, y los aplausos no pagan el alquiler.</p></article>
    <article class="sc rv" style="--i:2"><time>Lunes, 9:02 am</time><div class="bub"><p>Semana 1: Boda de la prima</p><p>Semana 2: Libre</p><p>Semana 3: Libre</p><p>Semana 4: ¿Alguna recomendación?</p></div><h3>Cada mes es una ruleta</h3><p class="t">Vives del boca a boca, y el boca a boca no responde mensajes.</p></article>
  </div>
  <p class="lead" style="margin-top:34px">Las tres tienen arreglo, y el arreglo se enseña en clase, con tarea para ese mismo día.</p>
</div></section>

<section class="band ink grain" id="problema"><div class="w stat95">
  <div class="big rv" data-count="95" data-suf="%">95%</div>
  <div><h2 class="d d-l rv">de los fotógrafos fracasan en sus primeros 3 años</h2>
  <p class="lead rv" style="margin-top:22px">Nadie les enseñó a vender, a posicionarse ni a crear una marca que atraiga clientes que paguen. Mientras tú editas hasta las 3am, otro está cerrando la venta que debía ser tuya.</p></div>
</div></section>

<section class="band paper grain" id="incluye"><div class="w">
  <h2 class="d d-l rv" style="max-width:16ch">Todo lo que necesitas para <mark>vivir de tu arte</mark></h2>
  <div class="rows">${incl.map((c, i) => `<article class="row rv" style="--i:${i % 3}" tabindex="0"><h3>${esc(c.t)}</h3><p>${esc(c.p)}</p><span class="ic">${icons[0]}</span></article>`).join('')}</div>
  <div class="acts" style="margin-top:44px"><a class="btn lg dark" href="#planes" data-mid="1">Quiero entrar a la comunidad <span class="ar">→</span></a></div>
</div></section>

<section class="band ink grain about" id="pablo"><div class="w">
  <div class="arch vf rv"><img src="${PAB}" alt="Pablo Villarroel" width="600" height="600" loading="lazy"></div>
  <div><h2 class="d d-l rv">¿Quién te está hablando?</h2>
  <p class="lead rv" style="margin-top:24px"><strong>Pablo Villarroel</strong>, @themarketographer. Lic. en Marketing y Publicidad, TEDx speaker, especialista en StorySelling y persuasión.</p>
  <p class="lead rv" style="margin-top:14px">Lo único importante sobre mí es que no voy a dormir hasta que tú consigas dormir tranquilo. Por eso tengo esas ojeras.</p></div>
</div></section>

<section class="band paper grain" id="casos"><div class="w">
  <h2 class="d d-l rv" style="max-width:15ch">Marketographers que ya <mark>la están rompiendo</mark></h2>
  <div class="tes">${tes.map((t, i) => `<article class="tc rv" style="--i:${i % 3}"><div class="who"><img src="${t.img}" alt="${esc(t.n)}" width="48" height="48" loading="lazy"><div><strong>${esc(t.n)}</strong><span>${esc(t.t)}</span></div></div><q>${esc(t.q)}</q></article>`).join('')}</div>
</div></section>

<section class="band ink grain" id="dudas"><div class="w">
  <h2 class="d d-l rv" style="max-width:17ch">Lo que ya te dijiste en la ducha, <mark>con su respuesta</mark></h2>
  <div class="dudas">${dudas.map((d, i) => `<div class="dd rv" style="--i:${i % 2}"><q>${d[0]}</q><p>${d[1]}</p></div>`).join('')}</div>
</div></section>

<section class="band yel grain" id="planes"><div class="w price">
  <div><h2 class="d d-l rv">Una sola decisión. <mark>La que te faltaba tomar.</mark></h2>
  <p class="lead rv" style="margin-top:22px">Cuesta menos que una entrada al cine y tiene mejor función: llenar tu agenda.</p>
  <div class="pimg vf rv" style="margin-top:30px;max-width:420px"><img src="${CLASE}" alt="Captura de una clase en vivo por Zoom con fotógrafos de la comunidad" width="1000" height="1000" loading="lazy"></div></div>
  <div class="pcard rv"><p class="mono" style="opacity:.7">Precio de fundador</p>
    <div style="display:flex;align-items:flex-end;gap:16px;margin-top:10px"><div class="num">$33<small>/mes</small></div><span class="old" style="margin-bottom:.6rem">$49</span></div>
    <ul>${feat.map((f) => `<li><span><strong>${esc(f.t)}.</strong> ${esc(f.p)}</span></li>`).join('')}</ul>
    <a class="btn lg" href="${MEMBRESIA}" target="_blank" rel="noopener" data-membresia="1">Quiero entrar a la comunidad <span class="ar">→</span></a>
    <p class="fine">Menos de $1.10 al día. Cancela cuando quieras. También hay plan anual: $330 una vez al año, pagas 10 meses y recibes 2 gratis.</p></div>
</div></section>

<section class="band paper grain" id="faq"><div class="w faq">
  <h2 class="d d-l rv" style="margin-bottom:40px">Preguntas frecuentes</h2>
  ${faqs.map((f) => `<details class="rv"><summary>${esc(f.q)}</summary><div class="ans"><div><p>${esc(f.a)}</p></div></div></details>`).join('')}
</div></section>

<section class="band yel grain final"><div class="w">
  <div><h2 class="d d-xl rv">¿Vas a seguir editando solito hasta las 3am o vas a <mark>aprender a venderte</mark>?</h2>
  <div class="acts"><a class="btn lg dark" href="#planes" data-mid="1">Únete a la comunidad <span class="ar">→</span></a><a class="btn lg ghost" href="${WA}" target="_blank" rel="noopener">Escríbeme por WhatsApp</a></div>
  <p class="cap">+200 fotógrafos ya están adentro. ¿Y tú?</p></div>
  <div class="cam rv"><img src="/assets/nueva/xt5-senala.webp" alt="" width="537" height="1500" loading="lazy"></div>
</div></section>
</main>
${footer}
${wa}
${trk}
<script>
(function(){
  var ev=function(b,f){try{return mktEventName(b,f)}catch(e){return f}};
  var pl=document.getElementById('planes'),done=false;
  if(pl&&'IntersectionObserver' in window){new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting&&!done){done=true;o.disconnect();trackBoth(ev('Ver planes (scroll a la sección #planes)','ViewContent'))}})},{threshold:.4}).observe(pl)}
  document.addEventListener('click',function(e){
    var a=e.target.closest('a');if(!a)return;var h=a.href||'';
    if(h.indexOf('chat.whatsapp.com')>-1)trackBoth(ev('Unirse a la comunidad gratuita (WhatsApp)','Lead'));
    else if(h.indexOf('api.whatsapp.com')>-1||h.indexOf('wa.me')>-1)trackBoth(ev('Contacto directo por WhatsApp','Contact'));
    else if(a.hasAttribute('data-membresia'))trackBoth(ev('Click a checkout (Nas.io)','ClickCheckoutLanding'));
    else if(a.hasAttribute('data-mid'))trackBoth(ev('Click en "Quiero entrar" (CTA intermedio, antes de llegar al precio)','AddToCart'));
  });
})();
</script>
${script}
</body>
</html>
`;
  fs.writeFileSync('index.html', html);
}

// ---------- CURSOS ----------
function parseMods(t) {
  const out = []; let cur = null;
  for (const l of sp(t)) {
    if (l.startsWith('#')) { cur = { t: l.replace(/^#\s*/, '').replace(/^M[óo]dulo\s*\d+\s*[·.:-]\s*/i, ''), l: [] }; out.push(cur); } else if (cur) cur.l.push(l);
  }
  return out;
}
function parseFaq(t) {
  return String(t || '').split(/\n\s*\n/).map((b) => sp(b)).filter((b) => b.length > 1).map((b) => ({ q: b[0], a: b.slice(1).join('\n') }));
}
const fmtP = (n) => '$' + (Number(n) % 1 ? Number(n).toFixed(2) : Number(n));

function curso(c) {
  const src = fromMain(`cursos/${c.slug}/index.html`);
  const buy = (src.match(/<a [^>]*href="([^"]+)"[^>]*data-checkout="curso"/) || [])[1];
  if (!buy) throw new Error('sin enlace de compra: ' + c.slug);
  const clara = CLAROS.has(c.slug), acc = ACC[c.slug] || '#fddc5b', tone = clara ? 'paper' : 'ink';
  const mods = parseMods(c.modulos), nl = mods.reduce((a, m) => a + m.l.length, 0);
  const hist = sp(c.historia), res = sp(c.resultados), para = sp(c.paraQuien), faq = parseFaq(c.faq);
  const frase = (c.problemaFrase || '').trim() || hist[0];
  const resto = c.problemaFrase ? hist : hist.slice(1);
  const antes = sp(c.antes), desp = sp(c.despues), P = fmtP(c.precio);
  const reg = c.precioRegular ? `<span class="old">${fmtP(c.precioRegular)}</span>` : '';
  const buyBtn = (cls = '', t = `Quiero el curso · ${P}`) => `<a class="btn lg ${cls}" href="${buy}" target="_blank" rel="noopener" data-checkout="curso">${t} <span class="ar">→</span></a>`;
  const portada = `/cursos/assets/portadas/${c.slug}.webp`;
  const html = `<!DOCTYPE html>
<html lang="es">
${headOf(src)}<body style="--acc:${acc}">
${nav([['/cursos/', 'Todos los cursos'], ['#programa', 'Programa'], ['#precio', 'Precio']], [buy, `Comprar · ${P}`], 'data-checkout="curso"', clara ? 'on-paper' : '')}
<main>
<section class="band ${tone} grain c-hero hero"><div class="w">
  <div>
    <p class="crumb"><a href="/cursos/">Cursos</a><span aria-hidden="true">/</span><span>${esc(c.nombre)}</span></p>
    <h1 class="d">${c.h1}</h1>
    <p class="lead sub">${esc(c.sub)}</p>
    <div class="buy"><div class="pr"><strong>${P}</strong>${reg}<span>USD · pago único</span></div>${buyBtn('halo')}</div>
  </div>
  <div class="coverwrap vf"><div class="cover"><img src="${portada}" alt="Portada del curso ${esc(c.nombre)}" width="1920" height="1080" fetchpriority="high"></div></div>
</div></section>

<section class="band yel grain proof"><div class="w">
  <div><strong data-count="${mods.length}">${mods.length}</strong><span>${mods.length === 1 ? 'módulo' : 'módulos'}</span></div>
  <div><strong data-count="${nl}">${nl}</strong><span>${nl === 1 ? 'clase' : 'clases'}</span></div>
  <div><strong>1 pago</strong><span>sin mensualidades</span></div>
  <div><strong>De por vida</strong><span>queda en tu cuenta de Nas.io</span></div>
</div></section>

<section class="band ink grain story"><div class="w">
  <p class="d statement wl wide">${esc(frase)}</p>
  ${resto.map((p) => `<p class="lead rv" style="margin-top:22px;max-width:62ch">${esc(p)}</p>`).join('')}
  ${antes.length && desp.length ? `<div class="ba"><div class="antes rv"><h3>Antes</h3><ul>${antes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="desp rv" style="--i:1"><h3>Después</h3><ul>${desp.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
</div></section>

<section class="band paper grain"><div class="w">
  <h2 class="d d-l rv" style="max-width:14ch">Al terminar vas a <mark>poder esto</mark></h2>
  <div class="rows">${res.map((r, i) => `<article class="row s rv" style="--i:${i % 3}" tabindex="0"><h3>${esc(r)}</h3><span class="ic">${arrow}</span></article>`).join('')}</div>
  <div class="acts" style="margin-top:40px">${buyBtn('dark')}</div>
</div></section>

<section class="band ink grain" id="programa"><div class="w split2">
  <div class="stk"><h2 class="d d-l rv">Lo que vas a ver, <mark>en orden</mark></h2><p class="lead rv" style="margin-top:20px">${mods.length} ${mods.length === 1 ? 'módulo' : 'módulos'} y ${nl} ${nl === 1 ? 'clase' : 'clases'}. Cada módulo te deja algo que ya puedes aplicar.</p></div>
  <div class="mods"><span class="prog"></span>${mods.map((m) => `<div class="mod"><h3>${esc(m.t)}</h3><ol>${m.l.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div>`).join('')}</div>
</div></section>

${para.length ? `<section class="band paper grain para"><div class="w">
  <h2 class="d d-l rv" style="max-width:16ch">Es para ti <mark>si te pasa esto</mark></h2>
  <ul>${para.map((p, i) => `<li class="rv" style="--i:${i % 3}">${esc(p)}</li>`).join('')}</ul>
</div></section>` : ''}

<section class="band ink grain" id="precio"><div class="w price">
  <div class="pcard"><p class="mono" style="opacity:.7">${esc(c.nombre)}</p>
    <div style="display:flex;align-items:flex-end;gap:16px;margin-top:10px"><div class="num">${P}</div>${reg}</div>
    <ul><li><span>${nl} ${nl === 1 ? 'clase' : 'clases'} en ${mods.length} ${mods.length === 1 ? 'módulo' : 'módulos'}</span></li><li><span>Pago único en dólares, sin mensualidades</span></li><li><span>Acceso de por vida desde tu cuenta de Nas.io</span></li></ul>
    ${buyBtn()}
    <p class="fine">¿Quieres todos los cursos? <a href="${MEMBRESIA}" target="_blank" rel="noopener" data-checkout="motion">La membresía Motion los incluye</a>.</p></div>
  <div class="faq">${faq.length ? `<h2 class="d d-m" style="margin-bottom:26px">Antes de comprar</h2>${faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="ans"><div><p>${esc(f.a)}</p></div></div></details>`).join('')}` : ''}</div>
</div></section>

<section class="band yel grain final"><div class="w">
  <div><h2 class="d d-xl rv">Un pago, y el curso es <mark>tuyo para siempre</mark></h2><div class="acts">${buyBtn('dark')}</div></div>
  <div class="cam rv"><img src="/assets/nueva/xt5-senala.webp" alt="" width="537" height="1500" loading="lazy"></div>
</div></section>
</main>
${footer}
<div class="sticky-buy"><span>${esc(c.corto || c.nombre)} · <strong>${P}</strong></span><a class="btn" href="${buy}" target="_blank" rel="noopener" data-checkout="curso">Comprar</a></div>
${script}
</body>
</html>
`;
  fs.writeFileSync(`cursos/${c.slug}/index.html`, html);
}

// ---------- HUB ----------
function hub(lista) {
  const src = fromMain('cursos/index.html');
  const card = (c) => `<a class="cc rv" href="/cursos/${c.slug}/" data-curso="${c.slug}" style="--acc:${ACC[c.slug] || '#fddc5b'}"><div class="im"><img src="/cursos/assets/portadas/${c.slug}.webp" alt="Portada de ${esc(c.nombre)}" width="1920" height="1080" loading="lazy"></div><div class="bd"><h3>${esc(c.nombre)}</h3><p>${esc(c.corto)}</p><div class="ft2"><span class="pz">${fmtP(c.precio)}</span><span class="go">Ver curso →</span></div></div></a>`;
  const g1 = lista.filter((c) => c.categoria === 'creativos'), g2 = lista.filter((c) => c.categoria !== 'creativos');
  const html = `<!DOCTYPE html>
<html lang="es">
${headOf(src)}<body>
${nav([['#creativos', 'Para creativos'], ['#profesionales', 'Para profesionales']], [MEMBRESIA, 'Membresía Motion'], 'target="_blank" rel="noopener" data-checkout="motion"', 'on-paper')}
<main>
<section class="band paper grain hero hub-h"><div class="w">
  <div><h1 class="d d-xl">Cursos de fotografía, marketing <mark>y herramientas para tu negocio</mark></h1>
  <p class="lead" style="margin-top:8px">Cada curso se compra por separado, con pago único y acceso de por vida. Si eres fotógrafo y quieres todos, la membresía Motion los incluye.</p></div>
  ${camSlab()}
</div></section>
<section class="band paper grain" id="creativos" style="padding-top:0"><div class="w">
  <h2 class="d d-l rv" style="max-width:14ch">Para fotógrafos y creativos</h2><p class="lead rv" style="margin-top:14px">Técnica fotográfica, marketing, anuncios y páginas web.</p>
  <div class="sheet">${g1.map(card).join('')}</div>
</div></section>
<section class="band ink grain" id="profesionales"><div class="w">
  <h2 class="d d-l rv" style="max-width:15ch">Para quienes atienden clientes</h2><p class="lead rv" style="margin-top:14px">Para coaches, profes, psicólogos, tatuadores, médicos y cualquiera que trabaje con citas o videollamadas.</p>
  <div class="sheet">${g2.map(card).join('')}</div>
</div></section>
<section class="band yel grain final"><div class="w">
  <div><h2 class="d d-xl rv">¿Todos los cursos? <mark>La membresía los incluye.</mark></h2><div class="acts"><a class="btn lg dark" href="${MEMBRESIA}" target="_blank" rel="noopener" data-checkout="motion">Ver la membresía Motion <span class="ar">→</span></a><a class="btn lg ghost" href="https://estudiographica.com/precios/" target="_blank" rel="noopener">Planes de Estudio Gráfica</a></div></div>
  <div class="cam rv"><img src="/assets/nueva/xt5-senala.webp" alt="" width="537" height="1500" loading="lazy"></div>
</div></section>
</main>
${footer}
${script}
</body>
</html>
`;
  fs.writeFileSync('cursos/index.html', html);
}

const pub = cursos.filter((c) => c.publicado === 'si');
home();
pub.forEach(curso);
hub(pub);
console.log('ok', pub.length, 'cursos + hub + home');
