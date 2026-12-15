/* Marketographers V3 · comportamiento. Sin dependencias. Respeta reduced motion. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var fine = matchMedia('(pointer:fine)').matches;
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

  // revelado al entrar en pantalla
  var rv = $$('.rv');
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -5% 0px'});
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
      var p = Math.min(1,Math.max(0,(h*.85 - r.top)/(h*.45 + r.height*.5)));
      var n = Math.round(p*o.w.length);
      o.w.forEach(function(w,i){w.classList.toggle('on',i<n)});
    });
  }
  if(reduce) wls.forEach(function(o){o.w.forEach(function(w){w.classList.add('on')})});

  // barra de compra fija en móvil: aparece al pasar el hero
  var sb = $('.sticky-buy'), hero = $('.hero');
  function sticky(){ if(sb && hero) sb.classList.toggle('show', hero.getBoundingClientRect().bottom < 0) }

  var tick=false;
  function onScroll(){ if(tick) return; tick=true; requestAnimationFrame(function(){tick=false;lightUp();sticky()}) }
  addEventListener('scroll',onScroll,{passive:true}); addEventListener('resize',onScroll);
  lightUp(); sticky();

  // carruseles: flechas, barra de avance y arrastre con el mouse
  $$('[data-rail]').forEach(function(w){
    var r = $('.rail',w), prev = $('.prev',w), next = $('.next',w), bar = $('.bar i',w);
    function upd(){
      var max = r.scrollWidth - r.clientWidth;
      w.classList.toggle('nofit', max < 6);
      if(prev) prev.disabled = r.scrollLeft < 6;
      if(next) next.disabled = r.scrollLeft > max - 6;
      if(bar) bar.style.width = Math.min(100,(r.scrollLeft + r.clientWidth) / r.scrollWidth * 100) + '%';
    }
    function step(d){ var c = r.firstElementChild; r.scrollBy({left:d * (c.getBoundingClientRect().width + 14), behavior: reduce ? 'auto' : 'smooth'}) }
    if(prev) prev.addEventListener('click',function(){step(-1)});
    if(next) next.addEventListener('click',function(){step(1)});
    r.addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});
    addEventListener('resize',upd); upd();
    var down=false, sx=0, sl=0, moved=0;
    r.addEventListener('pointerdown',function(e){ if(e.pointerType!=='mouse'||e.button) return; down=true; moved=0; sx=e.clientX; sl=r.scrollLeft });
    addEventListener('pointermove',function(e){ if(!down) return; var dx=e.clientX-sx; moved=Math.max(moved,Math.abs(dx)); if(moved>6){r.classList.add('drag'); r.scrollLeft=sl-dx} });
    addEventListener('pointerup',function(){ if(!down) return; down=false; r.classList.remove('drag') });
    r.addEventListener('click',function(e){ if(moved>6){e.preventDefault();e.stopPropagation();moved=0} },true);
  });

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

  // cámara: el brillo del lente sigue al cursor, el toque dispara el flash
  var cam = $('.cam3');
  if(cam){
    var lens = $('.lens',cam), fig = $('.fig',cam), cnum = $('.ro b',cam), n = 0;
    if(fine && !reduce){
      cam.addEventListener('pointermove',function(e){
        var r = cam.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
        lens.style.setProperty('--gx',(18+x*64).toFixed(1)+'%'); lens.style.setProperty('--gy',(14+y*60).toFixed(1)+'%');
        fig.style.transform='rotate('+((x-.5)*2).toFixed(2)+'deg)';
      });
      cam.addEventListener('pointerleave',function(){fig.style.transform=''});
    }
    var fl = document.createElement('div'); fl.className='flash'; document.body.appendChild(fl);
    cam.addEventListener('click',function(){
      fl.classList.remove('go'); void fl.offsetWidth; if(!reduce) fl.classList.add('go');
      n++; cam.classList.add('shot'); if(cnum) cnum.textContent = String(n).padStart(2,'0');
    });
  }

  // foco de luz en tarjetas
  if(fine && !reduce) $$('.pcard,.tc,.cc,.sc,.rc').forEach(function(c){
    c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')});
  });

  // portada del curso con inclinación suave
  var cv = $('.cover');
  if(cv && fine && !reduce){
    cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      cv.style.setProperty('--ry',(x*7).toFixed(2)+'deg');cv.style.setProperty('--rx',(-y*5).toFixed(2)+'deg');cv.style.setProperty('--sx',((x+.5)*100)+'%');cv.style.setProperty('--sy',((y+.5)*100)+'%')});
    cv.addEventListener('pointerleave',function(){cv.style.setProperty('--rx','0deg');cv.style.setProperty('--ry','0deg')});
  }

  // video: se carga al tocar
  $$('[data-yt]').forEach(function(b){
    b.addEventListener('click',function(){
      var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.getAttribute('data-yt')+'?autoplay=1&rel=0';
      f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.title='Video de Pablo';f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0';
      b.replaceWith(f);
    });
  });
})();
