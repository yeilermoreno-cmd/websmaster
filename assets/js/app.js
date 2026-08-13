/* ============================================================
   WEBSMASTER — Interfaz e interacción
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     CONFIGURACIÓN — cambia estos datos por los reales
     --------------------------------------------------------- */
  var CONFIG = {
    phone: '+57 310 870 6807',   // se muestra tal cual en la página
    whatsapp: '573108706807',    // solo dígitos, con indicativo país
    email: 'websmaster@gmail.com',
    city: 'Llanogrande, Rionegro'
  };

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia &&
    window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  var COP = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP',
    minimumFractionDigits: 0, maximumFractionDigits: 0
  });

  /* =========================================================
     1. PRELOADER
     ========================================================= */
  (function loader() {
    var bar = $('#loaderBar'), pct = $('#loaderPct');
    if (!bar) return;
    var v = 0, done = false;

    var tick = setInterval(function () {
      v = Math.min(done ? 100 : 92, v + Math.random() * 11);
      bar.style.width = v + '%';
      pct.textContent = Math.round(v) + '%';
      if (v >= 100) clearInterval(tick);
    }, 110);

    function finish() {
      done = true; v = 100;
      bar.style.width = '100%';
      pct.textContent = '100%';
      clearInterval(tick);
      document.body.classList.add('gl-ready');
      document.body.classList.remove('is-loading');
    }

    if (window.WM_SCENE && window.WM_SCENE.available) {
      window.WM_SCENE.onReady(finish);
      setTimeout(finish, 6000); // red de seguridad
    } else {
      setTimeout(finish, 900);
    }
  })();

  /* =========================================================
     2. CURSOR PERSONALIZADO
     ========================================================= */
  (function cursor() {
    if (!fine || reduced) return;
    var el = $('#cursor');
    if (!el) return;
    var dot = $('.cursor__dot', el),
        ring = $('.cursor__ring', el),
        txt = $('.cursor__text', el);

    document.body.classList.add('cursor-on');

    var x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;

    addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    }, { passive: true });

    (function loop() {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();

    var hot = 'a,button,input,textarea,label,[data-cursor],.tilt';
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest ? e.target.closest(hot) : null;
      if (!t) return;
      var lbl = t.getAttribute('data-cursor') ||
                (t.closest('[data-cursor]') && t.closest('[data-cursor]').getAttribute('data-cursor'));
      el.classList.add('is-hot');
      txt.textContent = lbl || '';
    });
    document.addEventListener('mouseout', function (e) {
      var t = e.target.closest ? e.target.closest(hot) : null;
      if (!t) return;
      if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(hot)) return;
      el.classList.remove('is-hot');
      txt.textContent = '';
    });
  })();

  /* =========================================================
     3. NAVEGACIÓN + PROGRESO
     ========================================================= */
  (function nav() {
    var bar = $('#progressBar'), header = $('#nav'),
        burger = $('#burger'), links = $('#navLinks'),
        veil = $('#veil');

    function upd() {
      var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (bar) bar.style.width = (scrollY / max * 100) + '%';
      if (header) header.classList.toggle('is-stuck', scrollY > 30);
      /* el velo sube al salir del hero: contenido legible, escena viva detrás */
      if (veil) {
        var r = Math.min(1, scrollY / (innerHeight * 0.85));
        veil.style.opacity = (r * r * (3 - 2 * r) * 0.80).toFixed(3);
      }
    }
    addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd, { passive: true });
    upd();

    if (burger && links) {
      burger.addEventListener('click', function () {
        var open = document.body.classList.toggle('nav-open');
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      });
      $$('a', links).forEach(function (a) {
        a.addEventListener('click', function () {
          document.body.classList.remove('nav-open');
          burger.setAttribute('aria-expanded', 'false');
        });
      });
    }

    $$('[data-scroll-top]').forEach(function (b) {
      b.addEventListener('click', function () {
        scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });
    });

    var y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  })();

  /* =========================================================
     4. REVEAL AL SCROLL
     ========================================================= */
  (function reveal() {
    var pending = $$('.reveal');
    if (!pending.length) return;

    function show(el, i) {
      if (el.classList.contains('is-in')) return;
      el.style.transitionDelay = (reduced ? 0 : Math.min(i * 70, 280)) + 'ms';
      el.classList.add('is-in');
      var k = pending.indexOf(el);
      if (k > -1) pending.splice(k, 1);
    }

    /* Vía principal: IntersectionObserver. */
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en, i) {
          if (!en.isIntersecting) return;
          show(en.target, i);
          io.unobserve(en.target);
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
      pending.forEach(function (el) { io.observe(el); });
    }

    /* Red de seguridad: si el observador se retrasa o no existe, un barrido
       por scroll garantiza que nada quede invisible. */
    var lastSweep = 0;
    function sweep(force) {
      if (!pending.length) return;
      var now = performance.now();
      if (!force && now - lastSweep < 180) return;
      lastSweep = now;

      var h = innerHeight, i = 0;
      pending.slice().forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < h * 0.94 && r.bottom > 0) {
          if (io) io.unobserve(el);
          show(el, i++);
        }
      });
    }

    addEventListener('scroll', function () { sweep(false); }, { passive: true });
    addEventListener('resize', function () { sweep(false); }, { passive: true });
    addEventListener('load', function () { sweep(true); });
    sweep(true);
  })();

  /* =========================================================
     5. CONTADORES
     ========================================================= */
  (function counters() {
    var els = $$('[data-count]');
    if (!els.length || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var target = parseFloat(el.getAttribute('data-count')) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        var t0 = performance.now(), dur = 1400;
        (function step(now) {
          var p = Math.min((now - t0) / dur, 1);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * e) + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(t0);
        io.unobserve(el);
      });
    }, { threshold: 0.5 });
    els.forEach(function (e) { io.observe(e); });
  })();

  /* =========================================================
     6. TILT 3D + BRILLO
     ========================================================= */
  (function tilt() {
    if (!fine || reduced) return;
    $$('.tilt').forEach(function (card) {
      card.style.transformStyle = 'preserve-3d';

      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
        card.style.transform =
          'perspective(900px) rotateX(' + ((0.5 - py) * 9).toFixed(2) + 'deg)' +
          ' rotateY(' + ((px - 0.5) * 11).toFixed(2) + 'deg)' +
          ' translateY(-5px) scale(1.012)';
      });

      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });
  })();

  /* =========================================================
     7. BOTONES MAGNÉTICOS
     ========================================================= */
  (function magnetic() {
    if (!fine || reduced) return;
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = 'translate(' + dx * 0.22 + 'px,' + dy * 0.32 + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  })();

  /* =========================================================
     8. CONTROLES DEL MOTOR 3D
     ========================================================= */
  (function engine() {
    function paint(input) {
      var min = +input.min || 0, max = +input.max || 100;
      input.style.setProperty('--fill', ((input.value - min) / (max - min) * 100) + '%');
    }
    $$('input[type=range]').forEach(function (i) {
      paint(i);
      i.addEventListener('input', function () { paint(i); });
    });

    var S = window.WM_SCENE;
    var pairs = [
      ['#cRough', '#oRough', 'rough'],
      ['#cGlow',  '#oGlow',  'glow'],
      ['#cHue',   '#oHue',   'hue']
    ];

    pairs.forEach(function (p) {
      var input = $(p[0]), out = $(p[1]);
      if (!input) return;
      function apply() {
        var v = input.value / 100;
        if (out) out.textContent = v.toFixed(2);
        if (S) S.set(p[2], v);
      }
      input.addEventListener('input', apply);
      apply();
    });

    $$('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var on = btn.classList.toggle('is-on');
        if (S) S.set(btn.getAttribute('data-toggle'), on ? 1 : 0);
      });
    });

    var fpsEl = $('#statFps'), resEl = $('#statRes'), stEl = $('#statSteps');
    if (S) {
      S.onStats(function (s) {
        if (fpsEl) fpsEl.textContent = s.fps;
        if (resEl) resEl.textContent = Math.round(s.scale * 100) + '%';
        if (stEl) stEl.textContent = s.steps;
      });
    } else if (fpsEl) {
      fpsEl.textContent = 'n/d'; resEl.textContent = 'n/d'; stEl.textContent = 'n/d';
    }
  })();

  /* =========================================================
     9. COTIZADOR EN VIVO
     ========================================================= */
  var quote = { base: 1000000, kind: 'Landing', pages: 1, extras: [], total: 1000000 };

  (function cotizador() {
    var totalEl = $('#qTotal'), breakEl = $('#qBreak'),
        pages = $('#qPages'), pagesVal = $('#qPagesVal'),
        segs = $$('.seg__btn'), opts = $$('.opt input');
    if (!totalEl) return;

    var PAGE_COST = 180000;
    var shown = 1000000;
    var raf = null;

    function compute() {
      var on = segs.filter(function (b) { return b.classList.contains('is-on'); })[0] || segs[0];
      quote.base = +on.getAttribute('data-base');
      quote.kind = on.textContent.trim();
      quote.pages = +pages.value;

      var extraPages = Math.max(0, quote.pages - 1) * PAGE_COST;
      quote.extras = opts.filter(function (o) { return o.checked; }).map(function (o) {
        return {
          name: o.parentNode.querySelector('span').textContent.trim(),
          cost: +o.getAttribute('data-add')
        };
      });

      var addons = quote.extras.reduce(function (a, e) { return a + e.cost; }, 0);
      quote.total = quote.base + extraPages + addons;

      /* desglose */
      var rows = [
        ['Base · ' + quote.kind, quote.base],
        ['Secciones adicionales (' + Math.max(0, quote.pages - 1) + ')', extraPages]
      ].concat(quote.extras.map(function (e) { return [e.name, e.cost]; }));

      breakEl.innerHTML = rows
        .filter(function (r) { return r[1] > 0; })
        .map(function (r) {
          return '<li><span>' + r[0] + '</span><b>' + COP.format(r[1]) + '</b></li>';
        }).join('');

      if (pagesVal) pagesVal.textContent = quote.pages;
      animate(quote.total);
    }

    function animate(to) {
      if (reduced) { shown = to; totalEl.textContent = COP.format(to); return; }
      cancelAnimationFrame(raf);
      var from = shown, t0 = performance.now(), dur = 520;
      (function step(now) {
        var p = Math.min((now - t0) / dur, 1);
        var e = 1 - Math.pow(1 - p, 3);
        shown = from + (to - from) * e;
        totalEl.textContent = COP.format(Math.round(shown / 1000) * 1000);
        if (p < 1) raf = requestAnimationFrame(step);
        else { shown = to; totalEl.textContent = COP.format(to); }
      })(t0);
    }

    segs.forEach(function (b) {
      b.addEventListener('click', function () {
        segs.forEach(function (o) { o.classList.remove('is-on'); });
        b.classList.add('is-on');
        if (b.textContent.trim() === 'Landing' && +pages.value > 3) pages.value = 3;
        compute();
        if (window.WM_SCENE) window.WM_SCENE.pulse();
      });
    });
    if (pages) pages.addEventListener('input', compute);
    opts.forEach(function (o) { o.addEventListener('change', compute); });

    compute();

    var cta = $('#qCta');
    if (cta) {
      cta.addEventListener('click', function () {
        var msg = $('#fMsg');
        if (!msg) return;
        var lines = [
          'Hola Websmaster, me interesa una propuesta.',
          '',
          'Proyecto: ' + quote.kind,
          'Secciones: ' + quote.pages,
          'Extras: ' + (quote.extras.length
            ? quote.extras.map(function (e) { return e.name; }).join(', ')
            : 'ninguno'),
          'Estimado: ' + COP.format(quote.total)
        ];
        msg.value = lines.join('\n');
        msg.dispatchEvent(new Event('input'));
      });
    }
  })();

  /* =========================================================
     10. CONTACTO
     ========================================================= */
  (function contacto() {
    $$('[data-slot=phone]').forEach(function (e) { e.textContent = CONFIG.phone; });
    $$('[data-slot=email]').forEach(function (e) { e.textContent = CONFIG.email; });

    var wa = $('[data-contact=wa]');
    if (wa) {
      wa.href = 'https://wa.me/' + CONFIG.whatsapp +
        '?text=' + encodeURIComponent('Hola Websmaster, vi su página y quiero cotizar un sitio web.');
      wa.target = '_blank';
      wa.rel = 'noopener';
    }
    var mail = $('[data-contact=mail]');
    if (mail) mail.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent('Cotización de página web');

    var form = $('#form'), out = $('#formMsg');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = false;

      ['#fName', '#fMail', '#fMsg'].forEach(function (sel) {
        var el = $(sel), field = el.parentNode;
        var ok = el.value.trim().length > 1 &&
          (el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()));
        field.classList.toggle('is-bad', !ok);
        if (!ok) bad = true;
      });

      if (bad) {
        out.textContent = 'Revisa los campos marcados, por favor.';
        out.className = 'form__msg is-bad';
        return;
      }

      var body = [
        'Nombre: ' + $('#fName').value.trim(),
        'Negocio: ' + ($('#fBiz').value.trim() || '—'),
        'Correo: ' + $('#fMail').value.trim(),
        'Teléfono: ' + ($('#fPhone').value.trim() || '—'),
        '',
        $('#fMsg').value.trim(),
        '',
        '— Enviado desde websmaster.co (' + CONFIG.city + ')'
      ].join('\n');

      out.textContent = 'Abriendo tu correo… si no se abre, escríbenos a ' + CONFIG.email;
      out.className = 'form__msg is-ok';

      window.location.href = 'mailto:' + CONFIG.email +
        '?subject=' + encodeURIComponent('Nuevo proyecto web — ' + $('#fName').value.trim()) +
        '&body=' + encodeURIComponent(body);
    });

    $$('#form input, #form textarea').forEach(function (el) {
      el.addEventListener('input', function () { el.parentNode.classList.remove('is-bad'); });
    });
  })();

  /* =========================================================
     11. ANCLAS SUAVES
     ========================================================= */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = t.getBoundingClientRect().top + scrollY - 70;
      scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });
})();
