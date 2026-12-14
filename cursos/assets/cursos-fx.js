/* Movimiento de las páginas de curso y del hub. Sin dependencias.
   Respeta prefers-reduced-motion: en ese caso deja todo en su estado final. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var fine = matchMedia('(pointer:fine)').matches;
  var $ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  root.classList.add('fx');
  function once(cb, opt) {
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cb(e.target); o.unobserve(e.target); } });
    }, opt || { threshold: .25 });
    return o;
  }

  // Titulares: las palabras suben una a una
  if (!rm) {
    var ow = once(function (h) { h.classList.add('in'); }, { threshold: .35 });
    $('.tema section:not(.c-hero) h2,.hub-page section h2').forEach(function (h) {
      if (h.children.length || h.closest('.price-card')) return;
      var t = h.textContent.trim(); if (!t) return;
      h.setAttribute('aria-label', t); h.textContent = '';
      t.split(/\s+/).forEach(function (w, i) {
        var a = d.createElement('span'); a.className = 'w'; a.setAttribute('aria-hidden', 'true');
        var b = d.createElement('span'); b.textContent = w; b.style.setProperty('--i', i);
        a.appendChild(b); h.appendChild(a); h.appendChild(d.createTextNode(' '));
      });
      h.classList.add('pal'); ow.observe(h);
    });
  }

  // Cifras que cuentan hasta su valor
  if (!rm) {
    var oc = once(function (el) {
      var n = +el.getAttribute('data-count'), t0 = null;
      function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / 1100), e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = Math.round(n * e);
        if (p < 1) requestAnimationFrame(step);
      }
      el.textContent = '0'; requestAnimationFrame(step);
    }, { threshold: .6 });
    $('[data-count]').forEach(function (el) { oc.observe(el); });
  }

  // Resultados: cada fila se enciende al llegar
  var rows = $('.logros li');
  if (rm) rows.forEach(function (li) { li.classList.add('on'); });
  else { var orow = once(function (li) { li.classList.add('on'); }, { threshold: .6 }); rows.forEach(function (li) { orow.observe(li); }); }
  $('.pc2').forEach(function (el) { if (rm) el.classList.add('in'); else once(function (x) { x.classList.add('in'); }, { threshold: .5 }).observe(el); });

  // Ruta del programa y paralaje de los objetos
  var mods = $('.mods')[0], arts = $('.arte'), tk = false;
  function frame() {
    tk = false; var vh = innerHeight;
    if (mods) {
      var r = mods.getBoundingClientRect();
      mods.style.setProperty('--ruta', rm ? 1 : Math.max(0, Math.min(1, (vh * .62 - r.top) / r.height)).toFixed(3));
      $('.mod', mods).forEach(function (m) { m.classList.toggle('on', rm || m.getBoundingClientRect().top < vh * .62); });
    }
    if (!rm) arts.forEach(function (a) {
      var r2 = a.parentNode.getBoundingClientRect();
      a.style.setProperty('--py', (((r2.top + r2.height / 2 - vh / 2) / vh) * -70).toFixed(1) + 'px');
    });
  }
  function req() { if (!tk) { tk = true; requestAnimationFrame(frame); } }
  if (mods || arts.length) { addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); req(); }

  // Luz que sigue al cursor y botón de compra con imán suave
  if (fine && !rm) {
    $('.price-card,.hub-page .cover').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    $('.btn-gold').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * .12).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .2).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }
})();
