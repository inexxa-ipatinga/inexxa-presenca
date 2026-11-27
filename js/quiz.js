/* ==========================================================
   TESTE RÁPIDO DE HARDWARE (5 perguntas)
   O resultado sugere o nível no formulário de presença.
   ========================================================== */
(function () {
  "use strict";
  var area = document.getElementById("quiz-area");
  if (!area) return;

  var PERGUNTAS = [
    {
      q: "Qual peça é o “cérebro” do computador, responsável por processar as instruções?",
      certa: "Processador (CPU)",
      erradas: ["Memória RAM", "Fonte de alimentação", "Cooler"],
      e: "A CPU executa as instruções dos programas. Ela encaixa no soquete da placa-mãe e precisa de um cooler para não superaquecer."
    },
    {
      q: "Para que serve a memória RAM?",
      certa: "Guardar temporariamente o que está em uso",
      erradas: ["Guardar arquivos para sempre", "Gerar energia para as peças", "Resfriar o processador"],
      e: "A RAM é rápida, mas esvazia quando o computador desliga. Quem guarda os arquivos é o SSD ou o HD."
    },
    {
      q: "Antes de pegar nas peças, qual cuidado evita danos por eletricidade estática?",
      certa: "Tocar em uma parte metálica aterrada ou usar pulseira antiestática",
      erradas: ["Passar um pano úmido nas peças", "Soprar nos contatos com a boca", "Nenhum, as peças não sofrem com estática"],
      e: "Uma descarga que você nem sente pode queimar um chip. Descarregue o corpo e segure as peças pelas bordas."
    },
    {
      q: "Na formatação com BIOS moderna (UEFI), qual estilo de partição se usa no SSD?",
      certa: "GPT",
      erradas: ["MBR", "FAT32", "ISO"],
      e: "UEFI trabalha com GPT. O MBR é o padrão antigo, usado em BIOS legada."
    },
    {
      q: "O PC liga, os coolers giram, mas não aparece imagem. Qual a primeira peça a conferir?",
      certa: "Memória RAM (encaixe e contatos)",
      erradas: ["Cabo de rede", "Mouse", "Gabinete"],
      e: "Mau contato da RAM é uma das causas mais comuns de falta de vídeo ao ligar."
    }
  ];

  var NIVEIS = [
    { ate: 1, valor: "iniciante", titulo: "Você está começando, e tudo bem",
      texto: "A aula parte do zero. Venha com curiosidade que o resto a gente ensina." },
    { ate: 3, valor: "basico", titulo: "Você já conhece o básico",
      texto: "Você sabe o essencial. Nas aulas vai ligar os pontos e ganhar confiança para montar." },
    { ate: 5, valor: "intermediario", titulo: "Você manda bem",
      texto: "Já domina boa parte da teoria. Aproveite para praticar montagem, formatação e diagnóstico." }
  ];

  var indice = 0;
  var acertos = 0;
  var XP_POR_ACERTO = 20;

  function embaralhar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function mostrarPergunta() {
    var p = PERGUNTAS[indice];
    area.innerHTML = "";

    var topo = el("div", "quiz__topo");
    var linha = el("div", "quiz__linha");
    linha.appendChild(el("p", "quiz__contador", "Pergunta " + (indice + 1) + " de " + PERGUNTAS.length));
    linha.appendChild(el("span", "quiz__xp", acertos * XP_POR_ACERTO + " XP"));
    topo.appendChild(linha);
    var barra = el("div", "quiz__barra");
    var enche = el("span");
    enche.style.width = (indice / PERGUNTAS.length * 100) + "%";
    barra.appendChild(enche);
    topo.appendChild(barra);
    area.appendChild(topo);

    area.appendChild(el("h3", "quiz__pergunta", p.q));

    var lista = el("div", "quiz__opcoes");
    var retorno = el("div", "quiz__retorno");
    retorno.setAttribute("aria-live", "polite");

    embaralhar([p.certa].concat(p.erradas)).forEach(function (texto) {
      var b = el("button", "quiz__opcao", texto);
      b.type = "button";
      b.addEventListener("click", function () { responder(b, texto, p, lista, retorno); });
      lista.appendChild(b);
    });

    area.appendChild(lista);
    area.appendChild(retorno);
  }

  function responder(botao, texto, p, lista, retorno) {
    var acertou = texto === p.certa;
    if (acertou) acertos++;

    Array.prototype.forEach.call(lista.children, function (b) {
      b.disabled = true;
      if (b.textContent === p.certa) b.classList.add("is-certa");
    });
    if (!acertou) botao.classList.add("is-errada");

    retorno.innerHTML = "";
    retorno.appendChild(el("p", "quiz__explicacao",
      (acertou ? "Certo! +" + XP_POR_ACERTO + " XP. " : "A resposta é: " + p.certa + ". ") + p.e));

    var ultima = indice === PERGUNTAS.length - 1;
    var prox = el("button", "botao botao--principal", ultima ? "Ver meu resultado" : "Próxima pergunta");
    prox.type = "button";
    prox.addEventListener("click", function () {
      indice++;
      if (indice < PERGUNTAS.length) mostrarPergunta(); else mostrarResultado();
    });
    retorno.appendChild(prox);
    prox.focus();
  }

  function mostrarResultado() {
    var nivel = NIVEIS.filter(function (n) { return acertos <= n.ate; })[0];
    area.innerHTML = "";

    area.appendChild(el("p", "quiz__contador", "Resultado"));
    area.appendChild(el("p", "quiz__placar", acertos * XP_POR_ACERTO + " XP"));
    area.appendChild(el("p", "quiz__contador", acertos + " de " + PERGUNTAS.length + " acertos"));
    area.appendChild(el("h3", "quiz__pergunta", nivel.titulo));
    area.appendChild(el("p", "quiz__explicacao", nivel.texto));

    var acoes = el("div", "quiz__acoes");

    var usar = el("button", "botao botao--principal", "Usar no formulário de presença");
    usar.type = "button";
    usar.addEventListener("click", function () {
      var campo = document.getElementById("campo-nivel");
      if (campo) campo.value = nivel.valor;
      var alvo = document.getElementById("presenca");
      if (alvo) alvo.scrollIntoView({ behavior: "smooth" });
    });
    acoes.appendChild(usar);

    var refazer = el("button", "botao botao--contorno", "Refazer o teste");
    refazer.type = "button";
    refazer.addEventListener("click", function () {
      indice = 0; acertos = 0; mostrarPergunta();
    });
    acoes.appendChild(refazer);

    area.appendChild(acoes);
  }

  mostrarPergunta();
})();
