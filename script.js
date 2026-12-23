/* ==========================================================
   CIAJEM · «El expediente vivo» — script.js
   Sin librerías externas. Todo el movimiento es JS + CSS propios.
   Principio: el contenido es visible por defecto; el JS solo lo mejora.
   ========================================================== */

/* Número de WhatsApp (10 dígitos, sin +52). Si queda vacío se ocultan el botón flotante y el envío del formulario. */
const WHATSAPP_NUMERO = "5551544338";

(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var raf = window.requestAnimationFrame.bind(window);

  root.classList.add('ready');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mqDesk = window.matchMedia('(min-width: 1024px)');
  var mqTab = window.matchMedia('(min-width: 768px)');

  var vw = window.innerWidth, vh = window.innerHeight;
  var scrollY = window.pageYOffset;

  var hero = $('#inicio');
  var hdr = $('#hdr');

  /* ---------------------------------------------------------
     0. Palabras del H1 (índice para el escalonado)
     --------------------------------------------------------- */
  $$('.hero h1 .w').forEach(function (w, i) { w.style.setProperty('--wi', i); });

  var heroIsIn = false;
  function heroIn() {
    if (heroIsIn || !hero) return;
    heroIsIn = true;
    hero.classList.add('is-in');
  }

  /* ---------------------------------------------------------
     1. Cargador (≤ 2.3 s, con respaldo CSS)
     --------------------------------------------------------- */
  var loader = $('#loader');
  var loaderDone = false;

  function endLoader() {
    if (loaderDone) return;
    loaderDone = true;
    root.classList.remove('loading');
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    heroIn();
  }

  function startLoader() {
    if (!loader) { heroIn(); return; }
    root.classList.add('loading');
    var num = $('#loaderNum'), arc = $('#loaderArc'), msg = $('#loaderMsg'), veil = $('#loaderVeil');
    var msgs = [[0, 'Midiendo el territorio…'], [700, 'Integrando el marco jurídico…'], [1400, 'Expediente listo']];
    var D = reduce ? 500 : 1700;
    var t0 = performance.now();
    var lastMsg = -1;

    function openVeil() {
      loader.classList.add('out');
      var maxR = Math.hypot(vw, vh) / 2 + 6;
      var s = performance.now();
      var dur = reduce ? 80 : 520;
      setTimeout(heroIn, reduce ? 0 : 160);
      (function grow(now) {
        var p = clamp((now - s) / dur);
        var e = p * p * (3 - 2 * p);
        if (veil) veil.style.setProperty('--r', (e * maxR).toFixed(1) + 'px');
        if (p < 1) raf(grow); else endLoader();
      })(s);
    }

    (function step(now) {
      var el = now - t0;
      var p = clamp(el / D);
      var e = 1 - Math.pow(1 - p, 2);
      if (num) num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (arc) arc.setAttribute('stroke-dashoffset', String(100 - e * 100));
      var idx = 0;
      for (var i = 0; i < msgs.length; i++) if (el * (1700 / D) >= msgs[i][0]) idx = i;
      if (idx !== lastMsg && msg) { msg.textContent = msgs[idx][1]; lastMsg = idx; }
      if (p < 1) raf(step); else setTimeout(openVeil, 80);
    })(t0);

    /* Respaldo: pase lo que pase, a los 3 s el cargador ya no estorba. */
    setTimeout(endLoader, 3000);
  }

  /* ---------------------------------------------------------
     2. Menú móvil
     --------------------------------------------------------- */
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    hdr.classList.toggle('menu-open', open);
    root.style.overflow = open ? 'hidden' : '';
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    mqDesk.addEventListener && mqDesk.addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------------------------------------------------------
     3. Revelados (IntersectionObserver + respaldo por geometría)
     --------------------------------------------------------- */
  var revealTargets = $$('.reveal');
  var foot = $('#footWord');
  if (foot) revealTargets.push(foot);

  function showEl(el) {
    el.classList.add('in');
    if (io) io.unobserve(el);
  }
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) showEl(en.target); });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    revealTargets.forEach(function (el) { io.observe(el); });
  }
  function revealGeo() {
    revealTargets.forEach(function (el) {
      if (el.classList.contains('in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.95 && r.bottom > 0 && r.left < vw && r.right > 0) showEl(el);
    });
  }
  /* Si no hay IntersectionObserver, se revela todo. */
  if (!io) revealTargets.forEach(function (el) { el.classList.add('in'); });

  /* ---------------------------------------------------------
     4. Manifiesto: palabras que se encienden con el scroll
     --------------------------------------------------------- */
  var manif = $('#manifiesto');
  var mWords = [];
  var mTxt = $('[data-split]');
  if (mTxt) {
    var walker = document.createTreeWalker(mTxt, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var parts = n.textContent.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var s = document.createElement('span');
        s.className = 'mw';
        s.textContent = p;
        frag.appendChild(s);
      });
      n.parentNode.replaceChild(frag, n);
    });
    mWords = $$('.mw', mTxt);
  }

  /* ---------------------------------------------------------
     5. Elementos con scroll ligado
     --------------------------------------------------------- */
  var cartas = $$('.carta');
  var abre = $('#territorio');
  var abreT1 = $('.abre__t1'), abreT2 = $('.abre__t2');
  var abreBottom = $('#abreBottom');
  var counted = false;
  var proc = $('#proceso'), procTrack = $('#procTrack');
  var duo = $('#duo');
  var escena = $('#escena'), orbita = $('#orbita');
  var ajoImg = $('#ajoImg');
  var parallax = $$('[data-speed]').map(function (el) { return { el: el, y: 0, s: parseFloat(el.getAttribute('data-speed')) || 0 }; });
  var progressBar = $('#progress');
  var navLinks = $$('[data-nav]');
  var navSecs = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  var pitems = $$('.pitem');
  var presSec = $('#presencia');
  var medallon = $('#medallon');
  var cvContornos = $('#contornos');
  var lastActive = '';

  function countUp() {
    $$('[data-count]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var suf = el.getAttribute('data-suffix') || '';
      if (reduce || isNaN(target)) { el.textContent = target + suf; return; }
      var s = performance.now(), D = 1500;
      (function tick(now) {
        var p = clamp((now - s) / D);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(e * target) + suf;
        if (p < 1) raf(tick);
      })(s);
    });
  }

  function update() {
    scrollY = window.pageYOffset;
    var docH = document.documentElement.scrollHeight - vh;

    /* progreso de lectura */
    if (progressBar) progressBar.style.setProperty('--sp', docH > 0 ? (scrollY / docH).toFixed(4) : 0);

    /* encabezado */
    if (hero && hdr) hdr.classList.toggle('solid', scrollY > hero.offsetHeight - 90);

    /* hero: el medallón crece y se desvanece; el canvas se desplaza */
    if (hero && !reduce) {
      var hp = clamp(scrollY / (hero.offsetHeight * 0.9));
      if (medallon) {
        medallon.style.setProperty('--ms', (1 + 0.25 * hp).toFixed(3));
        medallon.style.setProperty('--mo', clamp(1 - hp * 1.15).toFixed(3));
      }
      if (cvContornos && scrollY < hero.offsetHeight) cvContornos.style.transform = 'translate3d(0,' + (hp * hero.offsetHeight * 0.3).toFixed(1) + 'px,0)';
    }

    /* manifiesto */
    if (manif && mWords.length && !reduce) {
      var mr = manif.getBoundingClientRect();
      var mp = clamp(-mr.top / Math.max(1, mr.height - vh));
      var cnt = Math.round(clamp(mp * 1.15) * mWords.length);
      for (var i = 0; i < mWords.length; i++) mWords[i].classList.toggle('on', i < cnt);
    } else if (mWords.length) {
      mWords.forEach(function (w) { w.classList.add('on'); });
    }

    /* cartas apiladas */
    var stack = mqTab.matches && !reduce;
    cartas.forEach(function (c, i) {
      if (!stack || i >= cartas.length - 1) { c.style.removeProperty('--cs'); c.style.removeProperty('--co'); return; }
      var nt = cartas[i + 1].getBoundingClientRect().top;
      var end = 96 + (i + 1) * 18;
      var p = clamp((vh - nt) / (vh - end));
      c.style.setProperty('--cs', (1 - 0.06 * p).toFixed(4));
      c.style.setProperty('--co', (1 - 0.4 * p).toFixed(3));
    });

    /* la imagen que se abre */
    if (abre) {
      var ar = abre.getBoundingClientRect();
      var ap = clamp(-ar.top / Math.max(1, ar.height - vh));
      var open = reduce ? 1 : clamp(ap / 0.5);
      var eased = open * open * (3 - 2 * open);
      abre.style.setProperty('--ap', eased.toFixed(4));
      if (abreT1 && abreT2 && !reduce) {
        abreT1.classList.toggle('on', ap < 0.5);
        abreT2.classList.toggle('on', ap >= 0.55);
      }
      if (abreBottom && !reduce) {
        var show = ap > 0.8;
        abreBottom.classList.toggle('show', show);
        if (show && !counted) { counted = true; countUp(); }
      }
    }

    /* proceso */
    if (proc && procTrack) {
      var pr = proc.getBoundingClientRect();
      var pin = mqDesk.matches && !reduce && root.classList.contains('js');
      if (pin) {
        var pp = clamp(-pr.top / Math.max(1, pr.height - vh));
        var shift = Math.max(0, procTrack.scrollWidth - vw);
        procTrack.style.transform = 'translate3d(' + (-pp * shift).toFixed(1) + 'px,0,0)';
        proc.style.setProperty('--hf', pp.toFixed(4));
      } else {
        procTrack.style.transform = '';
        var view = procTrack.parentElement.getBoundingClientRect();
        proc.style.setProperty('--vf', clamp((vh * 0.65 - view.top) / Math.max(1, view.height)).toFixed(4));
      }
    }

    /* equipo: las tarjetas convergen */
    if (duo) {
      var dr = duo.getBoundingClientRect();
      duo.style.setProperty('--dc', (reduce ? 1 : clamp((vh - dr.top) / (vh * 0.65))).toFixed(3));
    }

    /* presencia: lista activa */
    if (presSec && pitems.length) {
      var sr = presSec.getBoundingClientRect();
      if (sr.top < vh && sr.bottom > 0) {
        var line = mqDesk.matches ? vh * 0.5 : vh * 0.72;
        var best = null, bd = 1e9;
        pitems.forEach(function (it) {
          var r = it.getBoundingClientRect();
          var d = Math.abs(r.top + r.height / 2 - line);
          if (d < bd) { bd = d; best = it; }
        });
        var id = best ? best.getAttribute('data-node') : '';
        if (id !== lastActive) {
          lastActive = id;
          pitems.forEach(function (it) { it.classList.toggle('act', it === best); });
          $$('.m-node').forEach(function (n) { n.classList.toggle('act', n.getAttribute('data-id') === id); });
        }
      }
    }

    /* marco legal: rotación sumada al giro */
    if (orbita && escena) {
      var er = escena.getBoundingClientRect();
      if (er.top < vh && er.bottom > 0) orbita.style.setProperty('--scroll-rot', ((scrollY * 0.06) % 360).toFixed(2) + 'deg');
    }

    /* ajolote */
    if (ajoImg && !reduce) ajoImg.style.setProperty('--ar', (scrollY * 0.04).toFixed(2) + 'deg');

    /* parallax */
    if (!reduce) {
      parallax.forEach(function (p) {
        var r = p.el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var center = r.top + r.height / 2 - p.y;
        p.y = (center - vh / 2) * p.s;
        p.el.style.transform = 'translate3d(0,' + p.y.toFixed(1) + 'px,0)';
      });
    }

    /* navegación activa */
    var cur = -1;
    navSecs.forEach(function (s, i) {
      if (!s) return;
      var r = s.getBoundingClientRect();
      if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) cur = i;
    });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === cur); });

    revealGeo();
  }

  var ticking = false;
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    raf(function () { ticking = false; update(); });
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });

  /* ---------------------------------------------------------
     6. Botones magnéticos y tilt 3D (solo puntero fino)
     --------------------------------------------------------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.16, -9, 9);
        var dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.2, -7, 7);
        b.style.setProperty('--mx', dx.toFixed(1) + 'px');
        b.style.setProperty('--my', dy.toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
    $$('.tile').forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        t.style.setProperty('--ty', (px * 12).toFixed(2) + 'deg');
        t.style.setProperty('--tx', (-py * 12).toFixed(2) + 'deg');
      });
      t.addEventListener('pointerleave', function () { t.style.setProperty('--tx', '0deg'); t.style.setProperty('--ty', '0deg'); });
    });
  }

  /* ---------------------------------------------------------
     7. Diccionario del trámite (un panel, uno abierto a la vez)
     --------------------------------------------------------- */
  var tiles = $$('.tile'), panel = $('#tramPanel');
  var openIdx = -1;
  function colsNow() { return mqDesk.matches ? 4 : 2; }
  function rowEnd(i) { var c = colsNow(); return Math.min(tiles.length - 1, i - (i % c) + c - 1); }
  function fillPanel(t) {
    $('.tpanel__n', panel).textContent = t.getAttribute('data-n') || '';
    $('.tpanel__t', panel).textContent = t.getAttribute('data-t') || '';
    $('.tpanel__d', panel).textContent = t.getAttribute('data-d') || '';
  }
  function placePanel(i) { tiles[rowEnd(i)].insertAdjacentElement('afterend', panel); }
  function toggleTile(i) {
    if (!panel) return;
    if (openIdx === i) {
      panel.classList.remove('open');
      tiles[i].setAttribute('aria-expanded', 'false');
      openIdx = -1;
      return;
    }
    var was = openIdx >= 0;
    tiles.forEach(function (t, k) { t.setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    openIdx = i;
    var go = function () {
      fillPanel(tiles[i]);
      placePanel(i);
      void panel.offsetHeight;
      panel.classList.add('open');
    };
    if (was && panel.classList.contains('open')) {
      panel.classList.remove('open');
      setTimeout(go, reduce ? 0 : 340);
    } else go();
  }
  tiles.forEach(function (t, i) { t.addEventListener('click', function () { toggleTile(i); }); });
  window.addEventListener('resize', function () { if (openIdx >= 0) placePanel(openIdx); });

  /* ---------------------------------------------------------
     8. Equipo: tarjetas que giran
     --------------------------------------------------------- */
  $$('.card3d__in').forEach(function (c) {
    c.addEventListener('click', function () { if (!fine) c.classList.toggle('flip'); });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.classList.toggle('flip'); }
    });
    c.addEventListener('blur', function () { c.classList.remove('flip'); });
  });

  /* ---------------------------------------------------------
     9. Mapa esquemático de México
     --------------------------------------------------------- */
  (function buildMap() {
    var svg = $('#mapSvg');
    if (!svg) return;
    var W = 640, H = 380, NS = 'http://www.w3.org/2000/svg';
    var P = function (lat, lon) { return [(lon + 118) / 32 * W, (33 - lat) / 19 * H]; };
    var el = function (n, a, parent) {
      var e = document.createElementNS(NS, n);
      for (var k in a) e.setAttribute(k, a[k]);
      if (parent) parent.appendChild(e);
      return e;
    };
    var outline = [[32.5, -117.1], [32.5, -114.8], [31.8, -111.1], [31.3, -108.2], [31.8, -106.5], [29.8, -104.4], [29.0, -103.1], [28.0, -100.0], [25.9, -97.2], [23.8, -97.7], [20.9, -97.3], [19.2, -96.1], [18.2, -94.6], [18.6, -92.0], [20.9, -90.4], [21.5, -88.5], [21.4, -87.0], [18.4, -87.8], [17.9, -89.1], [17.8, -90.9], [16.1, -90.7], [15.7, -92.2], [14.5, -92.2], [15.8, -95.0], [16.5, -98.5], [18.2, -102.6], [20.7, -105.5], [23.2, -106.5], [25.5, -109.0], [27.0, -110.6], [28.8, -112.3], [31.3, -113.1], [31.7, -114.7], [30.0, -114.7], [28.0, -114.1], [24.1, -110.3], [22.9, -109.9], [24.2, -112.2], [26.5, -113.5], [28.0, -115.0], [30.0, -116.0]];
    var d = outline.map(function (p, i) { var q = P(p[0], p[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + ' Z';

    var defs = el('defs', {}, svg);
    var pat = el('pattern', { id: 'mdots', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, defs);
    el('circle', { cx: 2, cy: 2, r: 1.1, fill: 'rgba(169,215,127,.55)' }, pat);
    var cp = el('clipPath', { id: 'mclip' }, defs);
    el('path', { d: d }, cp);

    var grid = el('g', { 'class': 'm-grid' }, svg);
    for (var lon = -118; lon <= -86; lon += 4) { var a = P(33, lon), b = P(14, lon); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, grid); }
    for (var lat = 14; lat <= 33; lat += 4) { var c = P(lat, -118), e = P(lat, -86); el('line', { x1: c[0], y1: c[1], x2: e[0], y2: e[1] }, grid); }

    el('path', { d: d, 'class': 'm-fill' }, svg);
    el('path', { d: d, fill: 'url(#mdots)' }, svg);

    var topo = el('g', { 'class': 'm-topo', 'clip-path': 'url(#mclip)' }, svg);
    for (var t = 0; t < 7; t++) {
      var y0 = 40 + t * 52, pth = 'M-20 ' + y0;
      for (var x = 0; x <= 680; x += 40) pth += ' L' + x + ' ' + (y0 + Math.sin(x * 0.02 + t) * 14 + Math.sin(x * 0.045 + t * 2) * 7).toFixed(1);
      el('path', { d: pth }, topo);
    }

    var nodes = [
      ['tijuana', 'Tijuana', 32.0, -116.8], ['sonora', 'Costera Sonora', 29.0, -111.5], ['sonora', '', 29.9, -112.7],
      ['tamazula', 'Tamazula', 24.97, -106.97], ['culiacan', 'Culiacán–Mazatlán', 24.0, -106.9], ['vallarta', 'Puerto Vallarta', 20.65, -105.23],
      ['acatlan', 'Acatlán', 20.42, -103.59], ['saltillo', 'Saltillo–Nuevo Laredo', 26.5, -100.2], ['tuxpan', '', 20.96, -97.40],
      ['valle', 'Valle Nacional', 17.80, -96.31], ['comitan', 'Trinitaria–Comitán', 16.2, -92.1], ['halacho', 'Halachó', 20.48, -90.08],
      ['texcoco', '', 19.51, -98.88], ['apizaco', '', 19.41, -98.14]
    ];
    var hq = P(19.43, -99.13);
    var arcs = el('g', {}, svg);
    nodes.forEach(function (n, i) {
      var q = P(n[2], n[3]);
      var mx = (hq[0] + q[0]) / 2, dist = Math.hypot(q[0] - hq[0], q[1] - hq[1]);
      var my = Math.min(hq[1], q[1]) - dist * 0.32;
      var arc = el('path', { 'class': 'm-arc', pathLength: 1, d: 'M' + hq[0].toFixed(1) + ' ' + hq[1].toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) }, arcs);
      arc.style.setProperty('--ad', (i * 0.12).toFixed(2) + 's');
    });
    var ng = el('g', {}, svg);
    nodes.concat([['cdmx', 'Ciudad de México', 19.43, -99.13]]).forEach(function (n, i) {
      var q = P(n[2], n[3]);
      var g = el('g', { 'class': 'm-node' + (n[0] === 'cdmx' ? ' m-hq' : ''), 'data-id': n[0] }, ng);
      var w = el('circle', { 'class': 'm-wave', cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: 4 }, g);
      w.style.setProperty('--wd', ((i % 5) * 0.55).toFixed(2) + 's');
      el('circle', { 'class': 'm-dot', cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: n[0] === 'cdmx' ? 4.6 : 3.4 }, g);
      if (n[1]) {
        var tx = el('text', { 'class': 'm-lbl', x: Math.min(q[0] + 8, W - 90).toFixed(1), y: (q[1] - 8).toFixed(1) }, g);
        tx.textContent = n[1];
      }
    });
  })();

  /* ---------------------------------------------------------
     10. Contacto: validación y envío por WhatsApp
     --------------------------------------------------------- */
  var numero = String(WHATSAPP_NUMERO || '').replace(/\D/g, '');
  var waFull = numero ? (numero.length === 12 && numero.indexOf('52') === 0 ? numero : '52' + numero) : '';
  var wa = $('#wa'), waBtn = $('#waBtn'), waBubble = $('#waBubble');
  var form = $('#form'), formBtn = $('#formBtn'), formNote = $('#formNote');

  if (waFull) {
    if (wa) wa.hidden = false;
    if (waBtn) waBtn.href = 'https://wa.me/' + waFull + '?text=' + encodeURIComponent('Hola, quiero información sobre una consultoría ambiental para mi proyecto.');
    setTimeout(function () {
      if (!wa) return;
      wa.classList.add('show-b');
      setTimeout(function () { wa.classList.remove('show-b'); }, 7000);
    }, 6000);
  } else {
    if (wa) wa.hidden = true;
    if (formBtn) formBtn.hidden = true;
    if (formNote) formNote.textContent = 'Escríbanos por teléfono o correo y con gusto le atendemos.';
  }

  function setErr(input, text) {
    var box = input.closest('.field');
    var err = box && $('.err', box);
    if (box) box.classList.toggle('bad', !!text);
    if (err) err.textContent = text || '';
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
  }
  function validName() {
    var n = $('#f-nombre');
    if (n.value.trim().length < 2) { setErr(n, 'Escriba su nombre para poder responderle.'); return false; }
    setErr(n, ''); return true;
  }
  function validTel() {
    var t = $('#f-tel'), d = t.value.replace(/\D/g, '');
    if (t.value.trim() && d.length < 8) { setErr(t, 'Revise el teléfono: parece incompleto.'); return false; }
    setErr(t, ''); return true;
  }
  if (form) {
    $('#f-nombre').addEventListener('blur', validName);
    $('#f-nombre').addEventListener('input', function () { if ($('#f-nombre').getAttribute('aria-invalid') === 'true') validName(); });
    $('#f-tel').addEventListener('blur', validTel);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = validName() & validTel();
      if (!ok) { var bad = $('.field.bad input', form); if (bad) bad.focus(); return; }
      if (!waFull) return;
      var nombre = $('#f-nombre').value.trim(), empresa = $('#f-empresa').value.trim(), tel = $('#f-tel').value.trim();
      var tramite = $('#f-tramite').value, ubic = $('#f-ubic').value.trim(), msg = $('#f-msg').value.trim();
      var texto = 'Hola, soy ' + nombre + (empresa ? ' (' + empresa + ')' : '') + '. Me interesa: ' + tramite + '.';
      if (ubic) texto += ' Mi proyecto está en ' + ubic + '.';
      if (msg) texto += ' ' + msg + (/[.!?…]$/.test(msg) ? '' : '.');
      if (tel) texto += ' Mi teléfono: ' + tel + '.';
      var url = 'https://wa.me/' + waFull + '?text=' + encodeURIComponent(texto);
      var a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      if (formNote) formNote.textContent = 'Listo: se abrió WhatsApp con su mensaje. Solo falta enviarlo.';
    });
  }

  /* ---------------------------------------------------------
     11. Canvas: curvas de nivel y esporas
     --------------------------------------------------------- */
  var DPR = function () { return Math.min(window.devicePixelRatio || 1, 2); };

  function Contours(canvas, opt) {
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0;
    var n = opt.lines;
    var lines = [];
    for (var i = 0; i < n; i++) lines.push({ y: (i + 0.5) / n, k: 0.75 + 0.5 * Math.abs(Math.sin(i * 1.7)), ph: i * 0.55 });
    var mid = Math.floor(n / 2);

    function resize() {
      var d = DPR();
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    function yAt(l, x, t) {
      var nx = x / w, env = 0.5 + 0.5 * Math.sin(nx * Math.PI);
      var A0 = h * 0.035 * l.k, A1 = h * 0.02 * l.k, A2 = h * 0.011 * l.k;
      return l.y * h + (0.35 + 0.65 * env) * (
        A0 * Math.sin(nx * 5.2 + t * 0.35 + l.ph) +
        A1 * Math.sin(nx * 11.4 - t * 0.5 + l.ph * 1.7) +
        A2 * Math.sin(nx * 22 + t * 0.8 + l.ph * 0.6));
    }
    function draw(t) {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      var step = Math.max(6, w / 150);
      ctx.lineJoin = 'round';
      for (var i = 0; i < n; i++) {
        var l = lines[i];
        var a = (opt.amin + (opt.amax - opt.amin) * (i / (n - 1))) * opt.scale;
        var isMid = i === mid && opt.coral;
        ctx.beginPath();
        for (var x = 0; x <= w + step; x += step) {
          var y = yAt(l, x, t);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isMid ? 'rgba(225,130,63,' + Math.min(0.85, a * 2.6).toFixed(3) + ')' : 'rgba(169,215,127,' + a.toFixed(3) + ')';
        ctx.lineWidth = isMid ? 2 : 1;
        ctx.stroke();
      }
      if (opt.coral) {
        var prog = ((t % 7) / 7);
        var px = prog * w, py = yAt(lines[mid], px, t);
        var g = ctx.createRadialGradient(px, py, 0, px, py, 34);
        g.addColorStop(0, 'rgba(242,176,127,.95)');
        g.addColorStop(0.25, 'rgba(225,130,63,.5)');
        g.addColorStop(1, 'rgba(225,130,63,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - 36, py - 36, 72, 72);
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, 6.2832); ctx.fillStyle = '#FFE3CC'; ctx.fill();
      }
    }
    return { resize: resize, draw: draw };
  }

  function Spores(canvas) {
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, parts = [];
    var ptr = { x: -999, y: -999 };
    var cols = ['169,215,127', '225,130,63', '246,221,211'];
    function build() {
      var cnt = w < 768 ? 34 : 70;
      parts = [];
      for (var i = 0; i < cnt; i++) {
        parts.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2, vy: 0.15 + Math.random() * 0.4, ph: Math.random() * 6.28, amp: 8 + Math.random() * 18, c: cols[i % 3], ox: 0, oy: 0, a: 0.35 + Math.random() * 0.5 });
      }
    }
    function resize() {
      var d = DPR();
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
      build();
    }
    function draw(now, dt) {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      var k = dt * 60, links = w >= 1024;
      var pos = [];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.vy * k;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        var bx = p.x + Math.sin(now * 0.0007 + p.ph) * p.amp, by = p.y;
        var dx = bx + p.ox - ptr.x, dy = by + p.oy - ptr.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0.1) { var f = (120 - d) / 120; p.ox += dx / d * f * 3.2; p.oy += dy / d * f * 3.2; }
        p.ox *= 0.92; p.oy *= 0.92;
        var x = bx + p.ox, y = by + p.oy;
        pos.push(x, y);
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.2832);
        ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')'; ctx.fill();
      }
      if (links) {
        ctx.lineWidth = 1;
        for (var a = 0; a < pos.length; a += 2) {
          for (var b = a + 2; b < pos.length; b += 2) {
            var ddx = pos[a] - pos[b], ddy = pos[a + 1] - pos[b + 1];
            if (ddx > 90 || ddx < -90 || ddy > 90 || ddy < -90) continue;
            var dd = ddx * ddx + ddy * ddy;
            if (dd < 8100) {
              ctx.strokeStyle = 'rgba(169,215,127,' + (0.12 * (1 - dd / 8100)).toFixed(3) + ')';
              ctx.beginPath(); ctx.moveTo(pos[a], pos[a + 1]); ctx.lineTo(pos[b], pos[b + 1]); ctx.stroke();
            }
          }
        }
      }
    }
    function setPtr(x, y) { ptr.x = x; ptr.y = y; }
    return { resize: resize, draw: draw, setPtr: setPtr };
  }

  var cH = cvContornos ? Contours(cvContornos, { lines: 22, amin: 0.07, amax: 0.34, scale: 1, coral: true }) : null;
  var cvEsp = $('#esporas');
  var sp = cvEsp ? Spores(cvEsp) : null;
  var cvCont = $('#contCv');
  var cC = cvCont ? Contours(cvCont, { lines: 13, amin: 0.07, amax: 0.3, scale: 0.8, coral: false }) : null;

  function resizeCanvases() {
    if (cH) cH.resize();
    if (sp) sp.resize();
    if (cC) cC.resize();
  }

  var vis = { hero: true, cont: false };
  if ('IntersectionObserver' in window) {
    if (hero) new IntersectionObserver(function (es) { vis.hero = es[0].isIntersecting; }, { rootMargin: '80px' }).observe(hero);
    var contSec = $('#contacto');
    if (contSec) new IntersectionObserver(function (es) { vis.cont = es[0].isIntersecting; }, { rootMargin: '80px' }).observe(contSec);
  }

  /* Inclinación del medallón según el puntero (o balanceo automático) */
  var tilt = { rx: 0, ry: 0, tx: 0, ty: 0, last: 0 };
  var medLogo = $('#medLogo');
  if (hero) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      if (sp) sp.setPtr(e.clientX - r.left, e.clientY - r.top);
      if (fine) {
        tilt.tx = -((e.clientY / vh) - 0.5) * 20;
        tilt.ty = ((e.clientX / vw) - 0.5) * 20;
        tilt.last = performance.now();
      }
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { if (sp) sp.setPtr(-999, -999); });
  }

  var prevT = performance.now();
  function loop(now) {
    raf(loop);
    var dt = Math.min(0.1, (now - prevT) / 1000);
    prevT = now;
    if (document.hidden) return;
    var t = now / 1000;
    if (vis.hero) {
      if (cH) cH.draw(t);
      if (sp) sp.draw(now, dt);
      if (medLogo) {
        if (!fine || now - tilt.last > 3000) { tilt.tx = Math.sin(now * 0.0006) * 6; tilt.ty = Math.sin(now * 0.0008) * 8; }
        tilt.rx += (tilt.tx - tilt.rx) * 0.08;
        tilt.ry += (tilt.ty - tilt.ry) * 0.08;
        medLogo.style.setProperty('--rx', tilt.rx.toFixed(2) + 'deg');
        medLogo.style.setProperty('--ry', tilt.ry.toFixed(2) + 'deg');
      }
    }
    if (vis.cont && cC) cC.draw(t);
  }

  /* ---------------------------------------------------------
     12. Arranque
     --------------------------------------------------------- */
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      vw = window.innerWidth; vh = window.innerHeight;
      resizeCanvases();
      if (reduce) { if (cH) cH.draw(0); if (cC) cC.draw(0); }
      requestUpdate();
    }, 120);
  });

  resizeCanvases();
  if (reduce) {
    if (cH) cH.draw(2); if (cC) cC.draw(2); if (sp) sp.draw(0, 0.016);
  } else {
    raf(loop);
  }

  update();
  startLoader();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resizeCanvases(); update(); });
  window.addEventListener('load', function () { resizeCanvases(); update(); setTimeout(function () { update(); revealGeo(); }, 2000); });
  setTimeout(revealGeo, 2000);
})();
