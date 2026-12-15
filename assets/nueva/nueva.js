/* Cuarto oscuro · comportamiento. Sin dependencias. Respeta reduced motion. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var fine = matchMedia('(pointer:fine)').matches;
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

  // revelado
  var rv = $$('.rv');
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.14,rootMargin:'0px 0px -6% 0px'});
    rv.forEach(function(el){io.observe(el)});
  } else rv.forEach(function(el){el.classList.add('in')});

  // frase que se enciende palabra por palabra
  var wls = $$('.wl').map(function(el){
    var txt = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = txt.map(function(w){return '<span class="wd" aria-hidden="true">'+w.replace(/</g,'&lt;')+'</span>'}).join(' ');
    return {el:el, w:$$('.wd',el)};
  });
  function lightUp(){
    var h = innerHeight;
    wls.forEach(function(o){
      var r = o.el.getBoundingClientRect();
      var p = Math.min(1,Math.max(0,(h*.82 - r.top)/(h*.52 + r.height*.5)));
      var n = Math.round(p*o.w.length);
      o.w.forEach(function(w,i){w.classList.toggle('on',i<n)});
    });
  }
  if(reduce) wls.forEach(function(o){o.w.forEach(function(w){w.classList.add('on')})});

  // ruta de módulos: barra que avanza y nodos que se encienden
  var mods = $('.mods');
  function ruta(){
    if(!mods) return;
    var r = mods.getBoundingClientRect(), h = innerHeight;
    var p = Math.min(1,Math.max(0,(h*.6 - r.top)/r.height));
    mods.style.setProperty('--ruta',p.toFixed(3));
    $$('.mod',mods).forEach(function(m){m.classList.toggle('on', m.getBoundingClientRect().top < h*.62)});
  }

  var tick=false;
  function onScroll(){ if(tick) return; tick=true; requestAnimationFrame(function(){tick=false;lightUp();ruta()}) }
  addEventListener('scroll',onScroll,{passive:true}); addEventListener('resize',onScroll);
  lightUp(); ruta();

  // contadores
  var cnt = $$('[data-count]');
  if(cnt.length && 'IntersectionObserver' in window && !reduce){
    var co = new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting) return; co.unobserve(e.target);
      var el=e.target, to=parseFloat(el.getAttribute('data-count')), pre=el.getAttribute('data-pre')||'', suf=el.getAttribute('data-suf')||'', t0=performance.now(), d=1100;
      (function f(t){var k=Math.min(1,(t-t0)/d), v=to*(1-Math.pow(1-k,4)); el.textContent=pre+Math.round(v)+suf; if(k<1) requestAnimationFrame(f)})(t0);
    })},{threshold:.6});
    cnt.forEach(function(el){co.observe(el)});
  }

  // cámara: el brillo del lente sigue al cursor, el clic dispara el flash
  var slab = $('.slab');
  if(slab){
    var lens = $('.lens',slab), fig = $('.fig',slab);
    if(fine && !reduce){
      slab.addEventListener('pointermove',function(e){
        var r = slab.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
        lens.style.setProperty('--gx',(18+x*64).toFixed(1)+'%'); lens.style.setProperty('--gy',(14+y*60).toFixed(1)+'%');
        fig.style.transform='translateX(-50%) rotate('+((x-.5)*2.2).toFixed(2)+'deg)';
      });
      slab.addEventListener('pointerleave',function(){fig.style.transform=''});
    }
    var fl = document.createElement('div'); fl.className='flash'; document.body.appendChild(fl);
    var cnum = $('.ro b',slab), n = 0;
    function shoot(){
      fl.classList.remove('go'); void fl.offsetWidth; if(!reduce) fl.classList.add('go');
      n++; if(cnum) cnum.textContent = String(n).padStart(2,'0');
    }
    slab.addEventListener('click',shoot);
    slab.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();shoot()}});
  }

  // tarjeta de precio con foco de luz
  $$('.pcard,.tc,.cc,.sc').forEach(function(c){
    if(!fine||reduce) return;
    c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')});
  });

  // portada de curso con inclinación suave
  var cv = $('.cover');
  if(cv && fine && !reduce){
    cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      cv.style.setProperty('--ry',(x*7).toFixed(2)+'deg');cv.style.setProperty('--rx',(-y*5).toFixed(2)+'deg');cv.style.setProperty('--sx',((x+.5)*100)+'%');cv.style.setProperty('--sy',((y+.5)*100)+'%')});
    cv.addEventListener('pointerleave',function(){cv.style.setProperty('--rx','0deg');cv.style.setProperty('--ry','0deg')});
  }

  // botones magnéticos (solo los grandes)
  if(fine && !reduce) $$('.btn.lg').forEach(function(b){
    b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+(((e.clientX-r.left)/r.width-.5)*8).toFixed(1)+'px,'+(((e.clientY-r.top)/r.height-.5)*6-2).toFixed(1)+'px)'});
    b.addEventListener('pointerleave',function(){b.style.transform=''});
  });

  // video de la home: se carga al tocar
  $$('[data-yt]').forEach(function(b){
    b.addEventListener('click',function(){
      var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.getAttribute('data-yt')+'?autoplay=1&rel=0';
      f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.title='Video de Pablo';f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0';
      b.replaceWith(f);
    });
  });
})();
