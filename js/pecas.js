/* ==========================================================
   EXPLORADOR DE PEÇAS (placa-mãe interativa)
   Os botões funcionam sempre. Clicar direto no desenho funciona
   quando o site roda por servidor (Live Server, GitHub Pages).
   ========================================================== */
(function () {
  "use strict";
  var painel = document.getElementById("painel-peca");
  if (!painel) return;

  var PECAS = {
    cpu: {
      nome: "Processador (CPU)",
      texto: "É o cérebro do computador. Faz todas as contas e executa tudo o que você pede, dos jogos aos programas.",
      dica: "Alinhe o triângulo marcado no chip com o triângulo do soquete. Ele só entra de um jeito, sem forçar.",
      aula: "Você coloca o processador e aplica a pasta térmica na aula de montagem."
    },
    ram: {
      nome: "Memória RAM",
      texto: "É a mesa de trabalho do PC: guarda o que está aberto agora. Quanto mais RAM, mais coisas ao mesmo tempo sem travar.",
      dica: "Use dois pentes nos slots indicados no manual da placa (geralmente A2 e B2). Isso ativa o dual channel e deixa o PC mais rápido.",
      aula: "Você encaixa os pentes até ouvir o clique das travas."
    },
    gpu: {
      nome: "Placa de vídeo (GPU)",
      texto: "Desenha as imagens e os jogos na tela. Faz o trabalho pesado de gráficos para aliviar o processador.",
      dica: "Encaixe no slot PCIe mais comprido, de cima. Muitos modelos pedem um cabo extra da fonte, então confira antes de fechar o gabinete.",
      aula: "Você instala a placa de vídeo e liga o cabo de energia dela."
    },
    ssd: {
      nome: "SSD M.2",
      texto: "Guarda o sistema, os programas e seus arquivos. É muito mais rápido que um HD e do tamanho de um chiclete.",
      dica: "O M.2 entra inclinado, num ângulo de uns 30 graus, e depois é pressionado e preso com um parafusinho.",
      aula: "Você instala o SSD e usa ele na formatação completa."
    },
    fonte: {
      nome: "Fonte e conector de 24 pinos",
      texto: "A fonte transforma a energia da tomada na energia que as peças usam. O cabo de 24 pinos leva essa energia para a placa-mãe.",
      dica: "O conector só entra de um jeito. Se você precisa forçar muito, algo está errado: confira o lado da trava.",
      aula: "Você liga os cabos e organiza tudo para o ar circular bem."
    }
  };
  var TOTAL = Object.keys(PECAS).length;
  var vistas = {};
  var atual = null;

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function marcarAtivo(id) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-peca]"), function (n) {
      var ativo = n.getAttribute("data-peca") === id;
      n.classList.toggle("is-ativa", ativo);
      if (ativo) n.classList.add("is-vista");
      n.setAttribute("aria-pressed", String(ativo));
    });
  }

  function mostrar(id) {
    var d = PECAS[id];
    if (!d) return;
    atual = id;
    painel.innerHTML = "";
    painel.appendChild(el("h4", null, d.nome));
    painel.appendChild(el("p", null, d.texto));
    var dica = el("p", "painel-peca__dica");
    dica.appendChild(el("b", null, "Dica de montagem: "));
    dica.appendChild(document.createTextNode(d.dica));
    painel.appendChild(dica);
    painel.appendChild(el("p", "painel-peca__aula", d.aula));
    painel.classList.remove("is-nova");
    void painel.offsetWidth;
    painel.classList.add("is-nova");

    marcarAtivo(id);

    if (!vistas[id]) {
      vistas[id] = true;
      var n = Object.keys(vistas).length;
      document.getElementById("expl-contagem").textContent = String(n);
      document.getElementById("expl-barra").style.width = (n / TOTAL * 100) + "%";
      if (n === TOTAL) {
        document.getElementById("expl-selo").hidden = false;
        if (window.Efeitos) window.Efeitos.confete();
      }
    }
  }

  // Botões
  Array.prototype.forEach.call(document.querySelectorAll(".chip[data-peca]"), function (b) {
    b.addEventListener("click", function () { mostrar(b.getAttribute("data-peca")); });
  });

  // Desenho interativo: troca a imagem por SVG em linha, se o navegador deixar.
  function ativarDesenho() {
    var fig = document.getElementById("placa-figura");
    var img = fig && fig.querySelector("img");
    if (!img || !window.fetch) return;
    fetch(img.getAttribute("src")).then(function (r) {
      if (!r.ok) throw new Error("falhou");
      return r.text();
    }).then(function (texto) {
      if (texto.indexOf("<svg") === -1) throw new Error("não é svg");
      fig.innerHTML = texto;
      var svg = fig.querySelector("svg");
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      Array.prototype.forEach.call(svg.querySelectorAll("[data-peca]"), function (g) {
        var id = g.getAttribute("data-peca");
        g.addEventListener("click", function () { mostrar(id); });
        g.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); mostrar(id); }
        });
      });
      if (atual) marcarAtivo(atual);
      Object.keys(vistas).forEach(function (id) {
        var g = svg.querySelector('[data-peca="' + id + '"]');
        if (g) g.classList.add("is-vista");
      });
    }).catch(function () { /* mantém a imagem; os botões continuam funcionando */ });
  }

  ativarDesenho();
})();
