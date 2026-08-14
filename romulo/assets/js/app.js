/* =========================================================
   RÓMULO EJES Y TRAILERS — interacción
   Sin dependencias externas. Todo degrada con gracia.
   ========================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = '573158605403';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     1. Año en el pie
     --------------------------------------------------------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     2. Reveal al hacer scroll
     --------------------------------------------------------- */
  var revealables = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = (e.target.dataset.delay || 0) + 'ms';
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    revealables.forEach(function (el, i) {
      // escalona los hermanos dentro de una misma rejilla
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.dataset.delay = Math.min(sibs, 5) * 70;
      io.observe(el);
    });
  } else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------------------------------------------------
     3. Nav: sticky, menú móvil, sección activa
     --------------------------------------------------------- */
  var nav = $('#nav');
  var burger = $('#burger');
  var navLinks = $('#navLinks');
  var progressBar = $('#progressBar');
  var fab = $('#fab');

  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var open = navLinks.classList.toggle('is-open');
      burger.classList.toggle('is-on', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    // Escape cierra el menú
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !navLinks.classList.contains('is-open')) return;
      navLinks.classList.remove('is-open');
      burger.classList.remove('is-on');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      burger.focus();
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        navLinks.classList.remove('is-open');
        burger.classList.remove('is-on');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  var sections = $$('main section[id]');
  var navAnchors = $$('.nav__links a');

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;

    if (nav) nav.classList.toggle('is-stuck', y > 30);
    if (fab) fab.classList.toggle('is-on', y > 620);

    if (progressBar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }

    // sección activa
    var mid = y + window.innerHeight * 0.34;
    var current = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= mid) current = sections[i].id;
    }
    navAnchors.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
    });
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  var toTop = $('#toTop');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------------------------------------------------------
     4. Contadores del hero
     --------------------------------------------------------- */
  function runCounter(el) {
    var target = parseFloat(el.dataset.count || '0');
    var suffix = el.dataset.suffix || '';
    if (reduced) { el.textContent = fmtInt(target) + suffix; return; }

    var start = performance.now();
    var dur = 1400;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtInt(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  function fmtInt(n) { return n.toLocaleString('es-CO'); }

  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        runCounter(e.target);
        cio.unobserve(e.target);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------------------------------------------------------
     5. Tilt + brillo en tarjetas
     --------------------------------------------------------- */
  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    $$('.tilt, .card').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
        el.style.transform =
          'perspective(900px) rotateX(' + ((0.5 - py) * 5).toFixed(2) + 'deg) rotateY(' +
          ((px - 0.5) * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });

    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * 9).toFixed(1) + 'px,' + (dy * 9).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     6. Filtros de la flota
     --------------------------------------------------------- */
  var filters = $$('.filter');
  var fleetItems = $$('#fleet .tr');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) { b.classList.toggle('is-on', b === btn); });
      var f = btn.dataset.filter;
      fleetItems.forEach(function (item) {
        var tags = (item.dataset.tags || '').split(/\s+/);
        item.classList.toggle('is-hidden', f !== 'all' && tags.indexOf(f) === -1);
      });
    });
  });

  /* ---------------------------------------------------------
     7. Calculadora de alquiler
     --------------------------------------------------------- */
  var IVA = 0.19;
  var segBtns = $$('#segTrailer .seg__btn');
  var daysEl = $('#days');
  var daysVal = $('#daysVal');
  var totalEl = $('#calcTotal');
  var breakEl = $('#calcBreak');
  var waBtn = $('#calcWa');
  var carpaEl = $('#optCarpa');
  var dealHint = $('#dealHint');

  function money(n) {
    return '$' + Math.round(n).toLocaleString('es-CO');
  }

  function currentTrailer() {
    var on = $('#segTrailer .seg__btn.is-on') || segBtns[0];
    if (!on) return null;
    return {
      name: on.dataset.name,
      day: parseInt(on.dataset.day, 10),
      multi: parseInt(on.dataset.multi, 10)
    };
  }

  function updateCalc() {
    var t = currentTrailer();
    if (!t || !daysEl || !totalEl) return;

    var days = parseInt(daysEl.value, 10);
    var rate = days >= 2 ? t.multi : t.day;
    var base = rate * days;
    var extra = (carpaEl && carpaEl.checked) ? parseInt(carpaEl.dataset.add, 10) : 0;
    var sub = base + extra;
    var iva = sub * IVA;
    var total = sub + iva;

    if (daysVal) daysVal.textContent = days;
    totalEl.textContent = money(total);

    if (dealHint) {
      dealHint.textContent = (t.multi < t.day)
        ? (days >= 2
            ? 'Tarifa reducida aplicada: ' + money(t.multi) + ' + IVA por día.'
            : 'Desde el segundo día la tarifa baja a ' + money(t.multi) + ' + IVA por día.')
        : 'Este trailer maneja tarifa única por día.';
    }

    if (breakEl) {
      var rows = [
        ['<span>' + t.name + '</span><b>' + money(rate) + ' / día</b>'],
        ['<span>' + days + (days === 1 ? ' día' : ' días') + '</span><b>' + money(base) + '</b>']
      ];
      if (extra) rows.push(['<span>Carpa larga</span><b>' + money(extra) + '</b>']);
      rows.push(['<span>Subtotal</span><b>' + money(sub) + '</b>']);
      rows.push(['<span>IVA 19%</span><b>' + money(iva) + '</b>']);
      breakEl.innerHTML = rows.map(function (r, i) {
        return '<li' + (i === rows.length - 1 ? ' class="is-total"' : '') + '>' + r[0] + '</li>';
      }).join('');
    }

    if (waBtn) {
      var msg = 'Hola Rómulo, quiero alquilar el ' + t.name + ' por ' + days +
        (days === 1 ? ' día' : ' días') + (extra ? ' con carpa larga' : '') +
        '. El estimado de la página es ' + money(total) + ' con IVA. ¿Tienen disponibilidad?';
      waBtn.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    }
  }

  segBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      segBtns.forEach(function (x) { x.classList.toggle('is-on', x === b); });
      updateCalc();
    });
  });
  if (daysEl) daysEl.addEventListener('input', updateCalc);
  if (carpaEl) carpaEl.addEventListener('change', updateCalc);
  updateCalc();

  /* Botón "Cotizar este trailer" -> preselecciona en la calculadora */
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      var name = a.dataset.pick;
      var match = segBtns.filter(function (b) { return b.dataset.name === name; })[0];
      if (match) {
        segBtns.forEach(function (x) { x.classList.toggle('is-on', x === match); });
        updateCalc();
      }
    });
  });

  /* ---------------------------------------------------------
     8. FAQ — abrir una a la vez
     --------------------------------------------------------- */
  var faqItems = $$('#faqList .faq__i');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------------------------------------------------------
     9. Formulario -> WhatsApp
     --------------------------------------------------------- */
  var form = $('#form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msgEl = $('#formMsg');
      var name = $('#fName').value.trim();
      var phone = $('#fPhone').value.trim();
      var veh = $('#fVeh').value.trim();
      var type = $('#fType').value;
      var text = $('#fMsg').value.trim();

      if (!name || !phone || !text) {
        if (msgEl) msgEl.textContent = 'Completa tu nombre, teléfono y el mensaje.';
        (!name ? $('#fName') : !phone ? $('#fPhone') : $('#fMsg')).focus();
        return;
      }

      var body =
        'Hola Rómulo Ejes y Trailers.\n' +
        'Nombre: ' + name + '\n' +
        'Teléfono: ' + phone + '\n' +
        (veh ? 'Vehículo: ' + veh + '\n' : '') +
        'Servicio: ' + type + '\n' +
        'Mensaje: ' + text;

      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(body), '_blank', 'noopener');
      if (msgEl) msgEl.textContent = 'Abrimos WhatsApp con tu mensaje listo para enviar.';
    });
  }

  /* ---------------------------------------------------------
     10. Fondo del hero: carretera en perspectiva
     --------------------------------------------------------- */
  var canvas = $('#heroCanvas');
  if (canvas && !reduced && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = 1;
    var offset = 0;
    var running = true;
    var mouseX = 0.5;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    canvas.parentElement.addEventListener('pointermove', function (e) {
      mouseX = e.clientX / window.innerWidth;
    });

    // pausa el render cuando el hero sale de pantalla
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        if (running) requestAnimationFrame(draw);
      }, { threshold: 0.02 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && running) requestAnimationFrame(draw);
    });

    function draw() {
      if (!running || document.hidden) return;
      ctx.clearRect(0, 0, w, h);

      var horizon = h * 0.52;
      var cx = w * (0.5 + (mouseX - 0.5) * 0.06);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // líneas que se alejan hacia el punto de fuga
      var rays = 26;
      for (var i = 0; i <= rays; i++) {
        var t = i / rays;
        var spread = (t - 0.5) * 4.4;
        ctx.beginPath();
        ctx.moveTo(cx, horizon);
        ctx.lineTo(cx + spread * w, h + 60);
        ctx.strokeStyle = 'rgba(255,122,24,' + (0.05 + 0.05 * Math.abs(0.5 - t) * 2) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // travesaños que avanzan hacia el espectador
      var bars = 20;
      for (var j = 0; j < bars; j++) {
        var p = ((j + offset) % bars) / bars;          // 0 = horizonte, 1 = cerca
        var z = Math.pow(p, 2.6);                       // perspectiva
        var y = horizon + z * (h - horizon + 90);
        var halfW = z * w * 2.2;
        var a = 0.30 * Math.min(1, p * 1.7) * (1 - p * 0.35);
        ctx.beginPath();
        ctx.moveTo(cx - halfW, y);
        ctx.lineTo(cx + halfW, y);
        ctx.strokeStyle = 'rgba(120,160,210,' + a.toFixed(3) + ')';
        ctx.lineWidth = 0.6 + z * 2.2;
        ctx.stroke();
      }

      // resplandor del horizonte
      var g = ctx.createRadialGradient(cx, horizon, 0, cx, horizon, w * 0.42);
      g.addColorStop(0, 'rgba(255,122,24,.24)');
      g.addColorStop(0.5, 'rgba(255,122,24,.06)');
      g.addColorStop(1, 'rgba(255,122,24,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();

      offset += 0.055;
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

})();
