/* ==========================================================
   EFEITOS: brilho que acompanha o mouse, entrada ao rolar,
   confete. Nada aqui é necessário para o site funcionar.
   ========================================================== */
(function () {
  "use strict";

  var reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- brilho que segue o ponteiro ---------- */
  var ALVOS = ".sexta, .turno, .trilha__etapa, .minha, .painel-peca";
  document.addEventListener("pointermove", function (ev) {
    if (reduzir || !ev.target.closest) return;
    var alvo = ev.target.closest(ALVOS);
    if (!alvo) return;
    var r = alvo.getBoundingClientRect();
    alvo.style.setProperty("--mx", (ev.clientX - r.left) + "px");
    alvo.style.setProperty("--my", (ev.clientY - r.top) + "px");
  }, { passive: true });

  /* ---------- entrada suave ao rolar ---------- */
  function iniciarRevelar() {
    if (reduzir || !("IntersectionObserver" in window)) return;
    var itens = document.querySelectorAll(".secao__cab, .trilha__etapa, .explorador, .pecas li, .quiz");
    if (!itens.length) return;
    document.documentElement.classList.add("js-revelar");
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visivel");
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    itens.forEach(function (el) { el.classList.add("revelar"); obs.observe(el); });
  }

  /* ---------- confete ---------- */
  function confete() {
    if (reduzir) return;
    var canvas = document.createElement("canvas");
    canvas.className = "confete";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.width = window.innerWidth * dpr;
    var h = canvas.height = window.innerHeight * dpr;

    var cores = ["#f4c21f", "#3fcf99", "#58a6ff", "#e9f2ed", "#ff8a80"];
    var pecas = [];
    for (var i = 0; i < 110; i++) {
      pecas.push({
        x: w / 2 + (Math.random() - .5) * w * .25,
        y: h * .45,
        vx: (Math.random() - .5) * 16 * dpr,
        vy: (-Math.random() * 15 - 4) * dpr,
        g: (.32 + Math.random() * .2) * dpr,
        t: (5 + Math.random() * 7) * dpr,
        r: Math.random() * 6.28,
        vr: (Math.random() - .5) * .4,
        c: cores[i % cores.length]
      });
    }

    var inicio = null;
    function quadro(ts) {
      if (inicio === null) inicio = ts;
      var dt = ts - inicio;
      ctx.clearRect(0, 0, w, h);
      pecas.forEach(function (p) {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .99;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - dt / 2600);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
        ctx.restore();
      });
      if (dt < 2600) requestAnimationFrame(quadro);
      else if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    requestAnimationFrame(quadro);
  }

  iniciarRevelar();
  window.Efeitos = { confete: confete };
})();
