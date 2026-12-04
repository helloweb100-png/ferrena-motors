/* ==========================================================================
   FERRENA MOTORS · script.js
   «Tablero Ferrena»: motor de scroll, revelados, hero vivo, catálogo y WhatsApp.
   ========================================================================== */

/* ---------------------------------------------------------------------------
   DATOS DEL CLIENTE (edita solo este bloque)
   --------------------------------------------------------------------------- */

// Número de WhatsApp en formato internacional sin "+" ni espacios (52 + 10 dígitos).
// Es el ÚNICO lugar donde vive el número. Si lo dejas vacío (""), se ocultan
// con elegancia el botón flotante, los CTA de WhatsApp y los envíos de formulario.
const WHATSAPP = "524765866238";

// Opcional: URL de un JSON público (p. ej. una hoja de Google publicada como JSON)
// con un arreglo de unidades con el mismo esquema de INVENTARIO. Si se llena, reemplaza/une.
const INVENTARIO_URL = "";

// Inventario del catálogo. Cada unidad:
// {
//   id: "fm-001",                       // único
//   tipo: "auto" | "camioneta" | "moto",
//   marca: "…", modelo: "…", anio: 2020,
//   precio: 250000,                     // MXN; omitir para "Consultar precio"
//   km: 45000,
//   transmision: "Manual" | "Automática",
//   combustible: "Gasolina",
//   color: "Gris",
//   estado: "disponible" | "apartado" | "vendido",   // "vendido" no se muestra
//   fotos: ["assets/img/fm-001.jpg"],   // la primera es la portada
//   descripcion: "Texto corto opcional"
// }
const INVENTARIO = [];

/* =========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("booted");

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* ---------- WhatsApp ---------- */
  function waLink(text) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(text || "");
  }
  function applyWa(el) {
    if (!WHATSAPP) return;
    el.setAttribute("href", waLink(el.getAttribute("data-msg") || "Hola Ferrena Motors"));
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener");
  }
  if (!WHATSAPP) doc.classList.add("no-wa");
  $$("[data-wa]").forEach(applyWa);
  function openWa(text) {
    if (!WHATSAPP) return;
    window.open(waLink(text), "_blank", "noopener");
  }

  /* ---------- Lenis (scroll suave, opcional) ---------- */
  var lenis = null;
  if (!reduced && window.Lenis) {
    try { lenis = new window.Lenis({ duration: 1.15 }); } catch (e) { lenis = null; }
  }
  function goTo(el) {
    if (!el) return;
    closeMenu(true);
    if (lenis) lenis.scrollTo(el, { offset: -4 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }
  function stopScroll() { if (lenis) lenis.stop(); }
  function startScroll() { if (lenis) lenis.start(); }

  /* ---------- Cargador «Encendido» ---------- */
  var loader = $("#loader");
  var loaderT0 = performance.now();
  var loaderClosed = false;
  (function loaderCounter() {
    var out = $("#ld-rpm");
    if (!loader || !out) return;
    var dur = 1600;
    (function step(now) {
      var t = clamp((now - loaderT0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - t, 3);
      out.textContent = String(Math.round(7800 * e)).padStart(4, "0");
      if (t < 1 && !loaderClosed) requestAnimationFrame(step);
    })(loaderT0);
  })();
  function closeLoader() {
    if (loaderClosed) return;
    loaderClosed = true;
    var txt = $("#ld-txt"), rpm = $("#ld-rpm");
    if (rpm) rpm.textContent = "7800";
    if (txt) txt.textContent = "LISTO";
    setTimeout(function () {
      if (loader) loader.classList.add("open");
      doc.classList.add("ready");
      setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 700);
    }, reduced ? 0 : 150);
  }
  if (!loader) doc.classList.add("ready");
  else {
    setTimeout(closeLoader, 1650);
    window.addEventListener("load", function () {
      var left = Math.max(0, 1400 - (performance.now() - loaderT0));
      setTimeout(closeLoader, left);
    });
  }

  /* ---------- Titulares h2 por palabras ---------- */
  function splitWords(node, counter) {
    Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
      if (ch.nodeType === 3) {
        var frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          var wd = document.createElement("span"); wd.className = "wd";
          var inner = document.createElement("span");
          inner.style.setProperty("--i", counter.n++);
          inner.textContent = part; wd.appendChild(inner); frag.appendChild(wd);
        });
        node.replaceChild(frag, ch);
      } else if (ch.nodeType === 1) splitWords(ch, counter);
    });
  }
  $$('h2[data-rv="words"]').forEach(function (h) {
    splitWords(h, { n: 0 });
    h.classList.add("sw");
  });

  /* ---------- Declaración: palabras que se encienden ---------- */
  var decl = $("#decl");
  var declWords = [];
  if (decl) {
    (function wrap(node, hot) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span"); s.className = "w" + (hot ? " hotw" : "");
            s.textContent = part; frag.appendChild(s); declWords.push(s);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) wrap(ch, hot || ch.classList.contains("hot"));
      });
    })(decl, false);
    if (!reduced) decl.classList.add("armed");
  }
  var declLit = -1;

  /* ---------- Tacómetro (marcas, números, zona roja) ---------- */
  (function buildTach() {
    var g = $("#tach-g");
    if (!g) return;
    var NS = "http://www.w3.org/2000/svg";
    var cx = 200, cy = 200;
    function pt(r, a) { var rad = a * Math.PI / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]; }
    var html = "";
    for (var i = 0; i <= 40; i++) {
      var a = 135 + i * 6.75, mj = i % 5 === 0;
      var p1 = pt(mj ? 168 : 177, a), p2 = pt(188, a);
      html += '<line class="tk' + (mj ? " mj" : "") + '" x1="' + p1[0].toFixed(2) + '" y1="' + p1[1].toFixed(2) + '" x2="' + p2[0].toFixed(2) + '" y2="' + p2[1].toFixed(2) + '"/>';
      if (mj) {
        var pn = pt(148, a);
        html += '<text class="tn" x="' + pn[0].toFixed(2) + '" y="' + pn[1].toFixed(2) + '">' + (i / 5) + "</text>";
      }
    }
    var s = pt(160, 135 + 6.5 * 33.75), e = pt(160, 135 + 8 * 33.75);
    html += '<path class="t-red" d="M' + s[0].toFixed(2) + " " + s[1].toFixed(2) + " A160 160 0 0 1 " + e[0].toFixed(2) + " " + e[1].toFixed(2) + '"/>';
    g.innerHTML = html;
    void NS;
  })();

  /* ---------- Revelados con IO + respaldo por geometría ---------- */
  var rvPending = new Set($$("[data-rv]"));
  function countUp(el) {
    var end = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduced) { el.textContent = end; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var t = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function reveal(el) {
    if (!rvPending.has(el)) return;
    rvPending.delete(el);
    el.classList.add("in");
    $$("[data-count]", el).forEach(countUp);
  }
  $$("[data-count]").forEach(function (b) { if (!reduced) b.textContent = "0"; });
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rvPending.forEach(function (el) { io.observe(el); });
  }
  function checkReveals() {
    var vh = window.innerHeight, vw = window.innerWidth;
    rvPending.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0 && r.left < vw && r.right > 0) reveal(el);
    });
  }
  var revRaf = 0;
  function queueReveal() {
    if (revRaf) return;
    revRaf = requestAnimationFrame(function () { revRaf = 0; checkReveals(); });
  }
  window.addEventListener("scroll", queueReveal, { passive: true });
  window.addEventListener("resize", queueReveal);
  window.addEventListener("load", function () {
    checkReveals();
    setTimeout(checkReveals, 2000);
    setTimeout(checkReveals, 4500);
  });
  setTimeout(checkReveals, 2000);
  if (reduced) rvPending.forEach(reveal);

  /* ---------- Motor de scroll único ---------- */
  var steps = $$(".step");
  steps.forEach(function (s) { s.setAttribute("data-scrub", "rail"); });
  var scrubs = $$("[data-scrub]").map(function (el) {
    var ranges = [];
    (el.getAttribute("data-ranges") || "").split(";").forEach(function (r) {
      var m = r.match(/^\s*(\w+):\s*(-?[\d.]+)-(-?[\d.]+)/);
      if (m) ranges.push({ name: "--" + m[1], a: parseFloat(m[2]), b: parseFloat(m[3]) });
    });
    return { el: el, mode: el.getAttribute("data-scrub"), ranges: ranges, last: -1 };
  });
  var heroEl = $("#inicio");
  var tiposWrap = $(".tipos-wrap");
  var tiposN = $("#tipos-n");
  var tiposIdx = -1;
  var panels = $$(".panel");
  var gearSections = $$("[data-gear]");
  var gearEls = $$(".gears li");
  var gearChip = $("#gear-chip");
  var odo = $("#odo");
  var curGear = "";
  var lastOdo = -1;
  var bars = $(".bar");
  var bandRows = $$(".band-row").map(function (el) { return { el: el, dir: parseFloat(el.getAttribute("data-dir")) || -1, x: 0, half: 0, init: false }; });
  var aptGrid = $("#apt-grid");
  var lastY = window.scrollY, vel = 0, lastT = performance.now(), frame = 0;
  var hdrHidden = false;
  var tiltT = { x: 0, y: 0 }, tiltC = { x: 0, y: 0 };
  var tiltEl = $("#tilt");
  var cursorEl = $(".cursor");
  var curT = { x: -100, y: -100 }, curC = { x: -100, y: -100 };

  function computeP(s, r, vh) {
    switch (s.mode) {
      case "pin": var h = r.height - vh; return h > 0 ? clamp(-r.top / h, 0, 1) : 0;
      case "out": return clamp(-r.top / r.height, 0, 1);
      case "rail": return clamp((vh * 0.7 - r.top) / r.height, 0, 1);
      default: return clamp((vh - r.top) / (vh + r.height), 0, 1);
    }
  }

  /* ---------- Teléfono / pasos de apartado ---------- */
  var bubbles = $$(".phone .b");
  var typing = $("#typing");
  var aptTarget = 0, aptRevealed = 0, aptTimer = null, aptStep = 0;
  function aptRun() {
    if (aptTimer) return;
    if (aptRevealed >= aptTarget) { if (typing) typing.classList.remove("on"); return; }
    var b = bubbles[aptRevealed];
    if (!b) return;
    if (b.classList.contains("in") && typing) {
      typing.classList.add("on");
      aptTimer = setTimeout(function () {
        aptTimer = null; typing.classList.remove("on");
        b.classList.add("on"); aptRevealed++; aptRun();
      }, 900);
    } else { b.classList.add("on"); aptRevealed++; aptRun(); }
  }
  function setStep(n) {
    if (n === aptStep) return;
    aptStep = n; aptTarget = n;
    if (aptGrid) aptGrid.setAttribute("data-step", n);
    if (n < aptRevealed) {
      if (aptTimer) { clearTimeout(aptTimer); aptTimer = null; }
      bubbles.forEach(function (b, i) { b.classList.toggle("on", i < n); });
      aptRevealed = n;
      if (typing) typing.classList.remove("on");
    } else aptRun();
  }

  function tick(now) {
    var dt = clamp((now - lastT) / 1000, 0.001, 0.05);
    lastT = now; frame++;
    if (lenis) lenis.raf(now);
    var y = window.scrollY, vh = window.innerHeight, vw = window.innerWidth;
    var dy = y - lastY; lastY = y;
    vel = lerp(vel, Math.min(Math.abs(dy), 90), 0.12);

    // progreso general y odómetro
    var maxS = Math.max(1, doc.scrollHeight - vh);
    if (bars) bars.style.setProperty("--scroll", (y / maxS).toFixed(4));
    var km = Math.round(y / 6);
    if (odo && km !== lastOdo) { lastOdo = km; odo.textContent = String(km).padStart(5, "0"); }

    // encabezado: se oculta al bajar, vuelve al subir
    if (y > 240 && dy > 5 && !hdrHidden) { hdrHidden = true; doc.classList.add("hdr-hide"); }
    else if ((dy < -5 || y < 120) && hdrHidden) { hdrHidden = false; doc.classList.remove("hdr-hide"); }

    // variables --p
    for (var i = 0; i < scrubs.length; i++) {
      var s = scrubs[i], r = s.el.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 && s.last === 1) continue;
      if (r.top > vh * 1.5 && s.last === 0) continue;
      var p = computeP(s, r, vh);
      if (Math.abs(p - s.last) > 0.0004) {
        s.last = p;
        s.el.style.setProperty("--p", p.toFixed(4));
        for (var k = 0; k < s.ranges.length; k++) {
          var rg = s.ranges[k];
          s.el.style.setProperty(rg.name, clamp((p - rg.a) / (rg.b - rg.a), 0, 1).toFixed(4));
        }
        if (s.el === decl || (decl && s.el.contains(decl))) updateDecl(p);
        if (s.el === tiposWrap && tiposN) {
          var idx = Math.min(2, Math.floor(p * 3));
          if (idx !== tiposIdx) { tiposIdx = idx; tiposN.textContent = "0" + (idx + 1) + " / 03"; }
        }
      }
    }

    // tipos en móvil: la carta anterior se achica al cubrirla la siguiente
    if (vw < 1024 && panels.length) {
      for (var j = 0; j < panels.length - 1; j++) {
        var nr = panels[j + 1].getBoundingClientRect();
        var stick = 90 + (j + 1) * 14;
        var cp = clamp((vh * 0.9 - nr.top) / (vh * 0.9 - stick), 0, 1);
        panels[j].style.setProperty("--cp", cp.toFixed(3));
      }
    }

    // marchas por sección
    var cur = "N", mid = vh * 0.45;
    for (var g = 0; g < gearSections.length; g++) {
      var gr = gearSections[g].getBoundingClientRect();
      if (gr.top <= mid && gr.bottom > mid) cur = gearSections[g].getAttribute("data-gear");
    }
    if (y < 40) cur = "N";
    if (cur !== curGear) {
      curGear = cur;
      gearEls.forEach(function (li) { li.classList.toggle("on", li.getAttribute("data-g") === cur); });
      if (gearChip) gearChip.textContent = cur;
    }

    // apartado: paso activo + tarjetas vistas
    if (aptGrid) {
      var ar = aptGrid.getBoundingClientRect();
      if (ar.top < vh * 0.8 && ar.bottom > 0) {
        var best = 1, bd = 1e9;
        steps.forEach(function (st, n) {
          var sr = st.getBoundingClientRect();
          var d = Math.abs(sr.top + sr.height / 2 - vh * 0.5);
          if (d < bd) { bd = d; best = n + 1; }
        });
        if (vw >= 900) setStep(best);
      }
      steps.forEach(function (st) {
        if (!st.classList.contains("seen") && st.getBoundingClientRect().top < vh * 0.88) st.classList.add("seen");
      });
    }

    // cinta de marca (la velocidad sube con el scroll)
    for (var b = 0; b < bandRows.length; b++) {
      var row = bandRows[b], br = row.el.getBoundingClientRect();
      if (!row.init) { row.half = row.el.scrollWidth / 2; row.x = row.dir < 0 ? 0 : -row.half; row.init = true; }
      if (br.bottom < -50 || br.top > vh + 50 || reduced) continue;
      row.x += row.dir * (0.7 + vel * 0.45);
      if (row.dir < 0 && row.x <= -row.half) row.x += row.half;
      if (row.dir > 0 && row.x >= 0) row.x -= row.half;
      row.el.style.transform = "translate3d(" + row.x.toFixed(1) + "px,0,0)";
    }

    // inclinación 3D del escudo
    if (tiltEl) {
      tiltC.x = lerp(tiltC.x, tiltT.x, 0.08); tiltC.y = lerp(tiltC.y, tiltT.y, 0.08);
      tiltEl.style.transform = "rotateX(" + tiltC.y.toFixed(2) + "deg) rotateY(" + tiltC.x.toFixed(2) + "deg)";
    }

    // cursor
    if (cursorEl && finePointer) {
      curC.x = lerp(curC.x, curT.x, 0.2); curC.y = lerp(curC.y, curT.y, 0.2);
      cursorEl.style.transform = "translate3d(" + curC.x.toFixed(1) + "px," + curC.y.toFixed(1) + "px,0)";
    }

    // canvas warp (solo con el hero a la vista)
    if (warp && y < (heroEl ? heroEl.offsetHeight : vh) + vh * 0.2) warpFrame(dt);

    requestAnimationFrame(tick);
  }

  function updateDecl(p) {
    if (!declWords.length || reduced) return;
    var n = declWords.length;
    var count = Math.round(clamp((p - 0.06) / 0.8, 0, 1) * n);
    if (count === declLit) return;
    declLit = count;
    for (var i = 0; i < n; i++) declWords[i].classList.toggle("lit", i < count);
  }

  /* ---------- Hero: «velocidad de la luz» en canvas ---------- */
  var warp = $("#warp");
  var wctx = warp && warp.getContext ? warp.getContext("2d") : null;
  if (!wctx) warp = null;
  var wW = 0, wH = 0, parts = [];
  function resizeWarp() {
    if (!warp) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    wW = warp.clientWidth; wH = warp.clientHeight;
    warp.width = Math.round(wW * dpr); warp.height = Math.round(wH * dpr);
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = window.innerWidth < 700 ? 90 : 170;
    parts = [];
    for (var i = 0; i < n; i++) {
      parts.push({ a: Math.random() * Math.PI * 2, r: Math.random(), s: 0.4 + Math.random() * 0.8, c: Math.random() < 0.62 ? "255,42,54" : "205,210,220" });
    }
    if (reduced) { warpFrame(0.016, true); }
  }
  function warpFrame(dt, still) {
    if (!warp) return;
    wctx.clearRect(0, 0, wW, wH);
    var vx = wW / 2, vy = wH * 0.58, R = Math.hypot(wW, wH) * 0.62;
    var boost = 0.35 + (vel / 30) * 1.6;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!still) {
        p.r += dt * boost * p.s * (0.12 + p.r * 0.9);
        if (p.r > 1) { p.r = Math.random() * 0.04; p.a = Math.random() * Math.PI * 2; p.s = 0.4 + Math.random() * 0.8; }
      }
      var d = p.r * p.r * R;
      var tail = clamp(p.r - (0.03 + p.r * 0.2 * (1 + vel * 0.04)), 0, 1);
      var d2 = tail * tail * R;
      var ca = Math.cos(p.a), sa = Math.sin(p.a);
      var alpha = clamp(p.r * 1.7, 0, 1) * 0.9;
      wctx.strokeStyle = "rgba(" + p.c + "," + alpha.toFixed(3) + ")";
      wctx.lineWidth = 0.5 + p.r * 2.2;
      wctx.beginPath();
      wctx.moveTo(vx + ca * d2, vy + sa * d2);
      wctx.lineTo(vx + ca * d, vy + sa * d);
      wctx.stroke();
    }
  }
  if (warp) {
    resizeWarp();
    window.addEventListener("resize", resizeWarp);
  }

  /* ---------- Punteros: tilt, cursor, luz, imán ---------- */
  if (finePointer && !reduced) {
    window.addEventListener("pointermove", function (e) {
      tiltT.x = (e.clientX / window.innerWidth - 0.5) * 20;
      tiltT.y = -(e.clientY / window.innerHeight - 0.5) * 20;
      curT.x = e.clientX; curT.y = e.clientY;
      if (cursorEl) cursorEl.classList.add("show");
      var t = e.target;
      if (t && t.closest) {
        cursorEl && cursorEl.classList.toggle("big", !!t.closest("a,button,summary,.opt,.chip-f,select,input,textarea,label"));
        var gl = t.closest(".glow");
        if (gl) {
          var r = gl.getBoundingClientRect();
          gl.style.setProperty("--mx", (e.clientX - r.left) + "px");
          gl.style.setProperty("--my", (e.clientY - r.top) + "px");
          if (gl.classList.contains("unit")) {
            var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
            gl.style.transform = "perspective(800px) rotateX(" + (-py * 6).toFixed(2) + "deg) rotateY(" + (px * 8).toFixed(2) + "deg)";
          }
        }
        var bt = t.closest(".btn");
        if (bt) {
          var br = bt.getBoundingClientRect();
          var mx = clamp((e.clientX - (br.left + br.width / 2)) / (br.width / 2), -1, 1) * 8;
          var my = clamp((e.clientY - (br.top + br.height / 2)) / (br.height / 2), -1, 1) * 8;
          bt.style.transform = "translate(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px)";
        }
      }
    }, { passive: true });
    document.addEventListener("pointerout", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var bt = t.closest(".btn");
      if (bt && !bt.contains(e.relatedTarget)) bt.style.transform = "";
      var un = t.closest(".unit");
      if (un && !un.contains(e.relatedTarget)) un.style.transform = "";
    });
    document.addEventListener("pointerleave", function () { if (cursorEl) cursorEl.classList.remove("show"); });
  }
  window.addEventListener("deviceorientation", function (e) {
    if (finePointer || reduced || e.gamma == null) return;
    tiltT.x = clamp(e.gamma, -30, 30) / 3;
    tiltT.y = clamp((e.beta || 0) - 45, -30, 30) / -3;
  }, { passive: true });

  /* ---------- Menú móvil ---------- */
  var burger = $("#burger"), menu = $("#menu"), menuTimer = null;
  function openMenu() {
    if (!menu) return;
    clearTimeout(menuTimer);
    menu.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.add("menu-open"); }); });
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Cerrar menú");
    stopScroll();
  }
  function closeMenu(instant) {
    if (!menu || !doc.classList.contains("menu-open")) return;
    doc.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Abrir menú");
    startScroll();
    menuTimer = setTimeout(function () { menu.hidden = true; }, instant ? 50 : 420);
  }
  if (burger) burger.addEventListener("click", function () {
    if (doc.classList.contains("menu-open")) closeMenu(); else openMenu();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Anclas ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#" || id.length < 2) return;
    if (id === "#admin") { e.preventDefault(); openAdmin(); return; }
    var tgt = document.getElementById(id.slice(1));
    if (!tgt) return;
    e.preventDefault();
    var f = a.getAttribute("data-filter");
    if (f) setFilter(f);
    if (a.hasAttribute("data-wa") && WHATSAPP) return;
    goTo(tgt);
  });
  var upBtn = $("#up");
  if (upBtn) upBtn.addEventListener("click", function () {
    if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  /* ---------- WhatsApp flotante: etiqueta ---------- */
  var waFloat = $(".wa-float");
  if (waFloat && !reduced) {
    setTimeout(function () { waFloat.classList.add("show-lab"); }, 4000);
    setTimeout(function () { waFloat.classList.remove("show-lab"); }, 9500);
  }

  /* ---------- Catálogo ---------- */
  var LS_KEY = "ferrena_inventario_v1";
  var nfMoney = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  var nfNum = new Intl.NumberFormat("es-MX");
  var grid = $("#cat-grid");
  var ghosts = grid ? $$(".ghost", grid) : [];
  var note = $("#cat-note");
  var countEl = $("#cat-count");
  var remote = [];
  var state = { f: "todos", q: "", sort: "rec" };
  var TIPO_TXT = { auto: "Automóviles", camioneta: "Camionetas", moto: "Motocicletas" };
  var BP = { auto: "#v-auto", camioneta: "#v-suv", moto: "#v-moto" };

  function readLocal() { try { var v = JSON.parse(localStorage.getItem(LS_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function writeLocal(a) { try { localStorage.setItem(LS_KEY, JSON.stringify(a)); } catch (e) { /* almacenamiento lleno o bloqueado */ } }
  function merged() {
    var map = new Map();
    INVENTARIO.concat(remote).forEach(function (u) { if (u && u.id != null) map.set(String(u.id), u); });
    readLocal().forEach(function (u) { map.set(String(u.id), u); });
    return Array.from(map.values());
  }
  function unitTitle(u) { return [u.anio, u.marca, u.modelo].filter(Boolean).join(" ").trim(); }

  function cardHTML(u, i) {
    var ap = u.estado === "apartado";
    var foto = u.fotos && u.fotos[0];
    var ph = foto
      ? '<img src="' + esc(foto) + '" alt="' + esc(unitTitle(u)) + '" loading="lazy" width="800" height="600">'
      : '<svg viewBox="0 0 600 240" aria-hidden="true"><use href="' + (BP[u.tipo] || "#v-auto") + '"/></svg>';
    var chips = [];
    if (u.km != null && u.km !== "") chips.push(nfNum.format(u.km) + " km");
    if (u.transmision) chips.push(u.transmision);
    if (u.combustible) chips.push(u.combustible);
    if (u.color) chips.push(u.color);
    var precio = u.precio ? nfMoney.format(u.precio) : "Consultar precio";
    var msg = "Hola Ferrena Motors, me interesa: " + unitTitle(u) + " (ID " + u.id + "). ¿Sigue disponible?";
    return '<article class="unit glow" style="--i:' + Math.min(i, 12) + '" data-id="' + esc(u.id) + '">' +
      '<div class="u-ph">' + ph + '<span class="u-badge' + (ap ? " ap" : "") + '">' + (ap ? "Apartado" : "Disponible") + "</span></div>" +
      '<div class="u-body"><h3 class="u-title">' + esc(unitTitle(u)) + "</h3>" +
      (chips.length ? '<div class="u-chips">' + chips.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("") + "</div>" : "") +
      (u.descripcion ? '<p class="u-desc">' + esc(u.descripcion) + "</p>" : "") +
      '<p class="u-price">' + esc(precio) + "</p>" +
      '<div class="u-act"><button type="button" class="btn btn-p btn-sm" data-act="' + (ap ? "aviso" : "apartar") + '" data-wa data-id="' + esc(u.id) + '"><span>' + (ap ? "Avísame si se libera" : "Apartar mi unidad") + "</span></button>" +
      '<a class="btn btn-s btn-sm" data-wa href="' + (WHATSAPP ? esc(waLink(msg)) : "#contacto") + '" target="_blank" rel="noopener"><span>Preguntar por WhatsApp</span></a></div>' +
      "</div></article>";
  }

  function render() {
    if (!grid) return;
    var all = merged().filter(function (u) { return u.estado !== "vendido"; });
    var counts = { todos: all.length, auto: 0, camioneta: 0, moto: 0 };
    all.forEach(function (u) { if (counts[u.tipo] != null) counts[u.tipo]++; });
    Object.keys(counts).forEach(function (k) { var e = $("#n-" + k); if (e) e.textContent = counts[k]; });
    $$(".chip-f").forEach(function (c) {
      var on = c.getAttribute("data-f") === state.f;
      c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false");
    });

    if (!all.length) {
      var gs = ghosts.filter(function (g) { return state.f === "todos" || g.getAttribute("data-tipo") === state.f; });
      gs.forEach(function (g, i) { g.style.animation = "none"; void g.offsetWidth; g.style.animation = ""; g.style.animationDelay = (i * 80) + "ms"; });
      grid.replaceChildren.apply(grid, gs);
      if (note) note.hidden = false;
      if (countEl) countEl.textContent = "Sin unidades por ahora";
      return;
    }
    if (note) note.hidden = true;
    var q = state.q.trim().toLowerCase();
    var list = all.filter(function (u) {
      if (state.f !== "todos" && u.tipo !== state.f) return false;
      if (!q) return true;
      return [u.marca, u.modelo, u.anio, u.color, u.tipo, TIPO_TXT[u.tipo]].join(" ").toLowerCase().indexOf(q) > -1;
    });
    if (state.sort === "pa") list.sort(function (a, b) { return (a.precio || 1e12) - (b.precio || 1e12); });
    else if (state.sort === "pd") list.sort(function (a, b) { return (b.precio || 0) - (a.precio || 0); });
    else if (state.sort === "anio") list.sort(function (a, b) { return (b.anio || 0) - (a.anio || 0); });
    else list.reverse();
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : '<p class="cat-empty">No encontramos unidades con ese filtro. Pregúntanos por WhatsApp y te decimos qué viene en camino.</p>';
    if (countEl) countEl.textContent = list.length + (list.length === 1 ? " unidad" : " unidades");
    $$("[data-wa]", grid).forEach(function (el) { if (el.tagName === "A" && !WHATSAPP) el.hidden = true; });
  }
  function setFilter(f) { state.f = f || "todos"; render(); }

  $$(".chip-f").forEach(function (c) { c.addEventListener("click", function () { setFilter(c.getAttribute("data-f")); }); });
  var qIn = $("#cat-q"), sIn = $("#cat-sort");
  if (qIn) qIn.addEventListener("input", function () { state.q = qIn.value; render(); });
  if (sIn) sIn.addEventListener("change", function () { state.sort = sIn.value; render(); });

  if (INVENTARIO_URL) {
    fetch(INVENTARIO_URL).then(function (r) { return r.json(); }).then(function (d) {
      if (Array.isArray(d)) { remote = d; render(); }
    }).catch(function () { /* sin conexión: se usa el inventario local */ });
  }

  /* Modal de apartado */
  var dlgApt = $("#dlg-apartar"), aptForm = $("#apt-form"), curUnit = null, curMode = "apartar";
  function openDlg(d) {
    if (!d) return;
    stopScroll();
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  $$("dialog").forEach(function (d) {
    d.addEventListener("close", startScroll);
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    $$("[data-close]", d).forEach(function (b) { b.addEventListener("click", function () { d.close(); }); });
  });
  if (grid) grid.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button[data-act]");
    if (!b) return;
    var u = merged().filter(function (x) { return String(x.id) === b.getAttribute("data-id"); })[0];
    if (!u) return;
    curUnit = u; curMode = b.getAttribute("data-act");
    $("#dlg-t").textContent = curMode === "aviso" ? "Avísame si se libera" : "Apartar mi unidad";
    $("#a-btn").textContent = curMode === "aviso" ? "Avisarme por WhatsApp" : "Apartar por WhatsApp";
    $("#dlg-unit").textContent = unitTitle(u) + " · ID " + u.id;
    $("#a-err").textContent = "";
    openDlg(dlgApt);
    setTimeout(function () { var n = $("#a-nombre"); if (n) n.focus(); }, 60);
  });
  if (aptForm) aptForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var nombre = $("#a-nombre").value.trim();
    if (nombre.length < 2) { $("#a-err").textContent = "Escribe tu nombre para continuar."; $("#a-nombre").focus(); return; }
    $("#a-err").textContent = "";
    var cuando = $("#a-cuando").value, com = $("#a-com").value.trim();
    var t = curMode === "aviso"
      ? "Hola Ferrena Motors, soy " + nombre + ". Avísame si se libera: " + unitTitle(curUnit) + " (ID " + curUnit.id + ")." + (com ? " " + com : "")
      : "Hola Ferrena Motors, soy " + nombre + ". Quiero apartar: " + unitTitle(curUnit) + " (ID " + curUnit.id + "). Puedo ir: " + cuando + "." + (com ? " " + com : "");
    openWa(t);
    dlgApt.close();
  });

  /* Panel de inventario del dueño */
  var dlgAdm = $("#dlg-admin"), admList = $("#adm-list"), admMsg = $("#adm-msg");
  function openAdmin() { renderAdmin(); openDlg(dlgAdm); }
  function say(t) { if (admMsg) { admMsg.textContent = t; setTimeout(function () { admMsg.textContent = ""; }, 3500); } }
  function upsertLocal(u) {
    var loc = readLocal(), k = loc.findIndex(function (x) { return String(x.id) === String(u.id); });
    if (k > -1) loc[k] = u; else loc.push(u);
    writeLocal(loc);
  }
  function renderAdmin() {
    if (!admList) return;
    var all = merged();
    admList.innerHTML = all.length ? all.map(function (u) {
      return '<li data-id="' + esc(u.id) + '"><b>' + esc(unitTitle(u) || u.id) + '</b>' +
        '<select data-est aria-label="Estado"><option value="disponible"' + (u.estado === "disponible" ? " selected" : "") + '>Disponible</option><option value="apartado"' + (u.estado === "apartado" ? " selected" : "") + '>Apartado</option><option value="vendido"' + (u.estado === "vendido" ? " selected" : "") + '>Vendido</option></select>' +
        '<button type="button" data-del>Borrar</button></li>';
    }).join("") : '<li>Aún no hay unidades guardadas.</li>';
  }
  if (admList) {
    admList.addEventListener("change", function (e) {
      var sel = e.target.closest && e.target.closest("[data-est]"); if (!sel) return;
      var id = sel.closest("li").getAttribute("data-id");
      var u = merged().filter(function (x) { return String(x.id) === id; })[0];
      if (u) { upsertLocal(Object.assign({}, u, { estado: sel.value })); render(); say("Estado actualizado."); }
    });
    admList.addEventListener("click", function (e) {
      var del = e.target.closest && e.target.closest("[data-del]"); if (!del) return;
      var id = del.closest("li").getAttribute("data-id");
      var isBase = INVENTARIO.concat(remote).some(function (x) { return String(x.id) === id; });
      if (isBase) { var u = merged().filter(function (x) { return String(x.id) === id; })[0]; upsertLocal(Object.assign({}, u, { estado: "vendido" })); }
      else writeLocal(readLocal().filter(function (x) { return String(x.id) !== id; }));
      renderAdmin(); render(); say("Unidad eliminada.");
    });
  }
  var admForm = $("#adm-form"), pendingFoto = "";
  var xFile = $("#x-file");
  if (xFile) xFile.addEventListener("change", function () {
    var f = xFile.files && xFile.files[0]; if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 900 / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        pendingFoto = c.toDataURL("image/jpeg", 0.7); say("Foto lista (reducida a 900 px).");
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(f);
  });
  if (admForm) admForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var marca = $("#x-marca").value.trim(), modelo = $("#x-modelo").value.trim(), err = $("#x-err");
    if (!marca || !modelo) { err.textContent = "Marca y modelo son obligatorios."; return; }
    err.textContent = "";
    var foto = pendingFoto || $("#x-foto").value.trim();
    var num = function (id) { var v = $(id).value; return v === "" ? null : Number(v); };
    var u = {
      id: "fm-" + Date.now().toString(36), tipo: $("#x-tipo").value, marca: marca, modelo: modelo,
      anio: num("#x-anio"), precio: num("#x-precio"), km: num("#x-km"),
      transmision: $("#x-trans").value.trim(), combustible: $("#x-comb").value.trim(), color: $("#x-color").value.trim(),
      estado: $("#x-estado").value, fotos: foto ? [foto] : [], descripcion: $("#x-desc").value.trim()
    };
    upsertLocal(u); pendingFoto = ""; admForm.reset(); renderAdmin(); render(); say("Unidad agregada.");
  });
  function inventoryJSON() { return JSON.stringify(merged(), null, 2); }
  var cp = $("#adm-copy"), dl = $("#adm-dl");
  if (cp) cp.addEventListener("click", function () {
    var txt = inventoryJSON();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { say("JSON copiado."); }, function () { say("No se pudo copiar."); });
    else say("Tu navegador no permite copiar; usa Descargar.");
  });
  if (dl) dl.addEventListener("click", function () {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([inventoryJSON()], { type: "application/json" }));
    a.download = "inventario.json"; document.body.appendChild(a); a.click(); a.remove();
  });
  $$("[data-admin-trigger]").forEach(function (el) {
    var n = 0, t = 0;
    el.addEventListener("click", function () {
      var now = Date.now(); n = now - t < 650 ? n + 1 : 1; t = now;
      if (n >= 3) { n = 0; openAdmin(); }
    });
  });
  function hashAdmin() { if (location.hash === "#admin") openAdmin(); }
  window.addEventListener("hashchange", hashAdmin);
  render();
  hashAdmin();

  /* ---------- Quiz «Tu match» ---------- */
  var quiz = $("#quiz");
  if (quiz) {
    var qs = $$(".q-step", quiz), qArc = $("#q-arc"), qNum = $("#q-num"), qBack = $("#q-back");
    var ans = { tipo: null, tipoL: "", uso: "", pres: "" }, qCur = 1;
    var offs = { 1: 67, 2: 34, 3: 0, 4: 0 };
    var showQ = function (n) {
      var prev = qs.filter(function (s) { return s.classList.contains("on"); })[0];
      var next = qs.filter(function (s) { return s.getAttribute("data-q") === String(n); })[0];
      if (prev === next) return;
      var go = function () {
        if (prev) prev.classList.remove("on", "out");
        next.classList.add("on");
        qCur = n;
        if (qArc) qArc.style.strokeDashoffset = offs[n];
        if (qNum) qNum.textContent = n < 4 ? n + " / 3" : "Listo";
        if (qBack) qBack.hidden = n === 1;
      };
      if (prev && !reduced) { prev.classList.add("out"); setTimeout(go, 280); } else go();
    };
    quiz.addEventListener("click", function (e) {
      var o = e.target.closest && e.target.closest(".opt");
      if (o) {
        var k = o.getAttribute("data-k");
        if (k === "tipo") { ans.tipo = o.getAttribute("data-v"); ans.tipoL = o.getAttribute("data-l"); }
        else ans[k] = o.getAttribute("data-l");
        if (k === "pres") {
          var perfil = ans.tipoL + " · " + ans.uso + " · " + ans.pres;
          $("#res-p").textContent = perfil;
          var wa = $("#res-wa");
          wa.setAttribute("data-msg", "Hola Ferrena Motors, quiero ayuda para elegir. Mi perfil: " + perfil + ". ¿Cuál me conviene?");
          applyWa(wa);
          var rc = $("#res-cat");
          rc.setAttribute("data-filter", ans.tipo);
          rc.querySelector("span").textContent = "Ver " + (TIPO_TXT[ans.tipo] || "unidades").toLowerCase() + " en el catálogo";
          showQ(4);
          setTimeout(function () { var r = $(".q-res"); if (r) r.classList.add("on"); }, 320);
        } else showQ(qCur + 1);
        return;
      }
      if (e.target.closest("#q-reset")) { ans = { tipo: null, tipoL: "", uso: "", pres: "" }; var rr = $(".q-res"); if (rr) rr.classList.remove("on"); showQ(1); }
    });
    if (qBack) qBack.addEventListener("click", function () { var rr = $(".q-res"); if (rr) rr.classList.remove("on"); showQ(Math.max(1, qCur - 1)); });
    if (qArc) qArc.style.strokeDashoffset = offs[1];
  }

  /* ---------- FAQ (acordeón con animación) ---------- */
  var acc = $("#acc");
  if (acc) {
    var dets = $$("details", acc);
    dets.forEach(function (d) { if (d.open) d.classList.add("op"); });
    dets.forEach(function (d) {
      var sm = $("summary", d);
      sm.addEventListener("click", function (e) {
        e.preventDefault();
        if (d.classList.contains("op")) { closeDet(d); return; }
        dets.forEach(function (o) { if (o !== d) closeDet(o); });
        d.open = true;
        requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add("op"); }); });
      });
    });
    var closeDet = function (d) {
      if (!d.classList.contains("op")) return;
      d.classList.remove("op");
      setTimeout(function () { if (!d.classList.contains("op")) d.open = false; }, 420);
    };
  }

  /* ---------- Formulario de contacto ---------- */
  var cForm = $("#con-form");
  if (cForm) cForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var n = $("#c-nombre"), err = $("#c-err"), ok = $("#c-ok");
    ok.textContent = "";
    var fld = n.closest(".f");
    if (n.value.trim().length < 2) {
      err.textContent = "Cuéntanos tu nombre para poder atenderte mejor.";
      if (fld) fld.classList.add("bad");
      n.focus(); return;
    }
    err.textContent = ""; if (fld) fld.classList.remove("bad");
    var msg = $("#c-msg").value.trim();
    var t = "Hola Ferrena Motors, soy " + n.value.trim() + ". Busco: " + $("#c-tipo").value + "." + (msg ? " " + msg : "");
    ok.textContent = "Abriendo WhatsApp…";
    openWa(t);
    setTimeout(function () { ok.textContent = ""; }, 4000);
  });

  /* ---------- Movimiento reducido: pausar SVG animados ---------- */
  if (reduced) {
    $$("svg").forEach(function (s) { if (s.pauseAnimations) { try { s.pauseAnimations(); } catch (e) { /* sin SMIL */ } } });
  }

  /* ---------- Arranque ---------- */
  window.addEventListener("resize", function () {
    bandRows.forEach(function (r) { r.init = false; });
  });
  requestAnimationFrame(function (t) { lastT = t; tick(t); });
})();
