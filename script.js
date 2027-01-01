/* ==========================================================
   CIAJEM · script.js (interacciones del prototipo del cliente)
   Sin librerías externas. El contenido es visible por defecto;
   el JS solo lo mejora (cabecera, menú, servicios, filtros, fichas y formulario).
   ========================================================== */

/* Número de WhatsApp (10 dígitos, sin +52). */
const WHATSAPP_NUMERO = "5551544338";
/* Correo que recibe una copia de cada mensaje del formulario (vía FormSubmit, sin servidor propio). */
const CORREO_COPIA = "ciajemconsultora@gmail.com";

(function () {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  document.documentElement.classList.add('ready');

  /* ---------- Cabecera, barra de avance y menú ---------- */
  const header = $('#header'), toggle = $('#menuToggle'), nav = $('#navigation'), progress = $('#progress');

  function updateScroll() {
    const pos = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle('scrolled', pos > 45);
    progress.style.width = (total > 0 ? Math.min(100, pos / total * 100) : 0) + '%';
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();

  function closeMenu() {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('open', open);
  });
  $$('.nav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); toggle.focus(); }
  });
  document.addEventListener('click', e => { if (!header.contains(e.target)) closeMenu(); });
  header.addEventListener('focusout', e => { if (e.relatedTarget && !header.contains(e.relatedTarget)) closeMenu(); });

  /* ---------- Aparición al desplazarse ---------- */
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: .07, rootMargin: '0px 0px -35px 0px' });
    $$('.reveal').forEach(el => observer.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('visible'));
  }

  /* ---------- Servicios (acordeón con foto) ---------- */
  const serviceAssets = [
    { title: 'Gestión ambiental', url: "linear-gradient(0deg,#07201688,transparent),url('assets/gestion.jpg')" },
    { title: 'Flora, fauna y biodiversidad', url: "linear-gradient(0deg,#07201688,transparent),url('assets/rescate-flora-brigada.jpg')" },
    { title: 'Monitoreo ambiental', url: "linear-gradient(0deg,#07201688,transparent),url('assets/agua-brigada-monitoreo.jpg')" },
    { title: 'Proyectos ejecutivos', url: "linear-gradient(0deg,#07201688,transparent),url('assets/infraestructura.jpg')" },
    { title: 'Asesoría jurídica', url: "linear-gradient(0deg,#07201688,transparent),url('assets/territorio.jpg')" }
  ];
  const servicePhoto = $('#servicePhoto');

  function selectService(num) {
    $$('.service-item').forEach((item, i) => {
      const active = i === num;
      item.classList.toggle('is-active', active);
      $('.service-trigger', item).setAttribute('aria-expanded', String(active));
    });
    const a = serviceAssets[num];
    servicePhoto.style.backgroundImage = a.url;
    $('#servicePhotoTitle').textContent = a.title;
    $('#servicePhotoLabel').textContent = 'ÁREA DE ESPECIALIDAD / 0' + (num + 1);
  }
  $$('.service-trigger').forEach((btn, i) => btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-expanded') === 'true') {
      btn.closest('article').classList.remove('is-active');
      btn.setAttribute('aria-expanded', 'false');
    } else {
      selectService(i);
    }
  }));
  selectService(0);

  /* ---------- Proyectos: filtros y ficha ---------- */
  const cards = $$('.project');
  const countEl = $('.filter-count');
  if (countEl) countEl.textContent = '(' + String(cards.length).padStart(2, '0') + ')';

  $$('.filter-btn').forEach(button => button.addEventListener('click', () => {
    const type = button.dataset.filter;
    $$('.filter-btn').forEach(b => {
      b.classList.toggle('active', b === button);
      b.setAttribute('aria-pressed', String(b === button));
    });
    cards.forEach(card => { card.hidden = type !== 'todos' && card.dataset.kind !== type; });
  }));

  const dialog = $('#projectDialog'), closeBtn = $('#dialogClose');
  $$('.project-hit').forEach(btn => btn.addEventListener('click', () => {
    const card = btn.closest('.project');
    const data = card.dataset;
    const img = $('img', card);
    const big = $('#dialogImg');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    $('#dialogTitle').textContent = data.title;
    $('#dialogDescription').textContent = data.description;
    $('#dialogTag').textContent = 'CIAJEM / ' + data.tag;
    /* Especie: nombre común (si la tarjeta lo trae) y nombre científico en cursiva. */
    const especie = $('#dialogSpecies');
    especie.textContent = '';
    if (data.scientific) {
      if (data.common) especie.appendChild(document.createTextNode(data.common + ' · '));
      const sci = document.createElement('em');
      sci.textContent = data.scientific;
      especie.appendChild(sci);
      especie.hidden = false;
    } else {
      especie.hidden = true;
    }
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  }));
  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  /* ---------- Formulario: arma el mensaje y lo manda por WhatsApp ---------- */
  const numero = String(WHATSAPP_NUMERO || '').replace(/\D/g, '');
  const waFull = numero ? (numero.length === 12 && numero.indexOf('52') === 0 ? numero : '52' + numero) : '';
  const form = $('#contactForm'), statusEl = $('#formStatus');

  function setStatus(text, url) {
    statusEl.textContent = text;
    if (url) {
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'Toca aquí para abrir WhatsApp';
      statusEl.appendChild(document.createTextNode(' '));
      statusEl.appendChild(a);
    }
  }
  function limpio(v) { return String(v || '').replace(/\s+/g, ' ').trim(); }
  function conPunto(t) { return /[.!?…]$/.test(t) ? t : t + '.'; }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) { setStatus('Revisa los campos marcados para poder enviar tu solicitud.'); return; }
    if (!waFull) { setStatus('Por ahora escríbenos por teléfono o correo: los datos están en esta misma sección.'); return; }
    const d = new FormData(form);
    const partes = ['Hola, soy ' + limpio(d.get('nombre')) + '. Me interesa: ' + limpio(d.get('servicio')) + '.'];
    const ubic = limpio(d.get('ubicacion')), tel = limpio(d.get('telefono'));
    if (ubic) partes.push('Mi proyecto está en ' + ubic + '.');
    partes.push(conPunto(limpio(d.get('mensaje'))));
    partes.push('Mi correo: ' + limpio(d.get('email')) + '.');
    if (tel) partes.push('Mi teléfono: ' + tel + '.');
    const url = 'https://wa.me/' + waFull + '?text=' + encodeURIComponent(partes.join(' '));
    setStatus('Abriendo WhatsApp con tu mensaje…', url);
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);

    /* Copia por correo: se manda en segundo plano; si falla, el WhatsApp ya se abrió y el cliente no lo nota. */
    if (CORREO_COPIA) {
      try {
        fetch('https://formsubmit.co/ajax/' + CORREO_COPIA, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            _subject: 'Nuevo mensaje desde la página de CIAJEM',
            _template: 'table',
            _captcha: 'false',
            Nombre: limpio(d.get('nombre')),
            email: limpio(d.get('email')),
            Teléfono: tel || 'No indicó',
            'Ubicación del proyecto': ubic || 'No indicó',
            'Servicio de interés': limpio(d.get('servicio')),
            Mensaje: limpio(d.get('mensaje'))
          }),
          keepalive: true
        }).catch(function () {});
      } catch (err) { /* sin conexión: el mensaje de WhatsApp ya salió */ }
    }
  });
  form.addEventListener('input', () => { statusEl.textContent = ''; });

  /* ---------- Año del pie ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
