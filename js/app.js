/* ==========================================================
   PÁGINA DO ALUNO (index.html)
   ========================================================== */
(function () {
  "use strict";
  var C = window.INEXXA_CONFIG;
  var D = window.Datas;
  var Dados = window.Dados;

  var NIVEL_CURTO = { iniciante: "Iniciante", basico: "Básico", intermediario: "Intermediário" };

  var estado = {
    sextas: [],
    data: null,
    turno: null,
    reservas: [],
    busca: "",
    enviando: false,
    pronto: false
  };

  /* ---------- atalhos de DOM ---------- */
  function $(id) { return document.getElementById(id); }

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  }

  function mostrarAviso(caixa, msg) {
    caixa.textContent = msg;
    caixa.hidden = !msg;
  }

  var tempoToast = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(tempoToast);
    tempoToast = setTimeout(function () { t.hidden = true; }, 3800);
  }

  /* ---------- horário dinâmico por data (13:00-15:00 até 2026; 15:00-17:00 a partir de 2027-01-01) ---------- */
  function faixaInicioFim(turno, dataISO) {
    if (!turno) return { inicio: "00:00", fim: "00:00" };
    if (turno.id === "tarde" && C && typeof C.horarioTardePorData === "function") {
      return C.horarioTardePorData(dataISO);
    }
    return { inicio: turno.inicio, fim: turno.fim };
  }

  function textoFaixaTurno(turno, dataISO) {
    if (!turno) return "";
    if (turno.id === "tarde" && C && typeof C.horarioTardePorData === "function") {
      var h = C.horarioTardePorData(dataISO);
      return h.inicio + " \u2013 " + h.fim;
    }
    return D && typeof D.faixa === "function" ? D.faixa(turno) : (turno.inicio + " \u2013 " + turno.fim);
  }

  /* ---------- conquistas do técnico ---------- */
  var CHAVE_CONQUISTAS = "inexxa.v5.conquistas";
  function lerConquistas() {
    try { return JSON.parse(localStorage.getItem(CHAVE_CONQUISTAS)) || {}; } catch (e) { return {}; }
  }
  function desbloquearConquista(chave) {
    var c = lerConquistas();
    if (c[chave]) return;
    c[chave] = true;
    try { localStorage.setItem(CHAVE_CONQUISTAS, JSON.stringify(c)); } catch (e) { /* ignora */ }
    renderConquistas();
  }

  function renderConquistas() {
    var grade = $("conquistas-grade");
    var placar = $("conquistas-placar");
    if (!grade || !placar) return;

    var c = lerConquistas();
    var temReserva = Dados.minhas.listar().length > 0 || !!c.presenca;
    var explorouPecas = !$("expl-selo").hidden || !!c.explorador;
    var fezQuiz = !!c.quiz;
    var baixouComp = !!c.preparado;

    var medalhas = [
      { ok: temReserva, icone: "🎫", titulo: "Presença Garantida", desc: "Confirmou vaga na bancada de sexta-feira." },
      { ok: explorouPecas, icone: "🖥️", titulo: "Explorador de Hardware", desc: "Descobriu todas as 5 peças da placa-mãe." },
      { ok: fezQuiz, icone: "⚡", titulo: "Mente Técnica", desc: "Completou o teste rápido de hardware." },
      { ok: baixouComp, icone: "📅", titulo: "Técnico Preparado", desc: "Copiou o comprovante ou salvou na agenda." }
    ];

    var totalOk = medalhas.filter(function (m) { return m.ok; }).length;
    placar.textContent = totalOk + " / " + medalhas.length + " desbloqueadas";

    grade.innerHTML = "";
    medalhas.forEach(function (m) {
      var card = el("div");
      card.style.cssText = "padding:1rem;border-radius:12px;border:1px solid " +
        (m.ok ? "rgba(245,197,24,.45)" : "rgba(255,255,255,.08)") +
        ";background:" + (m.ok ? "rgba(245,197,24,.08)" : "rgba(0,0,0,.2)") +
        ";opacity:" + (m.ok ? "1" : ".55") + ";transition:all .2s;";

      var topo = el("div");
      topo.style.cssText = "display:flex;align-items:center;gap:.55rem;margin-bottom:.35rem;";
      topo.appendChild(el("span", null, m.ok ? m.icone : "🔒"));
      var tit = el("strong", null, m.titulo);
      tit.style.fontSize = ".95rem";
      topo.appendChild(tit);
      card.appendChild(topo);

      var desc = el("p", null, m.desc);
      desc.style.cssText = "margin:0;font-size:.82rem;opacity:.85;line-height:1.35;";
      card.appendChild(desc);

      grade.appendChild(card);
    });
  }

  function monitorarConquistasAutomaticas() {
    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      if (btn.hasAttribute("data-peca")) {
        setTimeout(function () {
          if ($("expl-selo") && !$("expl-selo").hidden) desbloquearConquista("explorador");
        }, 120);
      }
      if (btn.closest && btn.closest("#quiz-area")) {
        setTimeout(function () {
          var textoQuiz = ($("quiz-area") && $("quiz-area").textContent) || "";
          if (/acertou|nível sugerido|usar este nível|refazer/i.test(textoQuiz)) {
            desbloquearConquista("quiz");
          }
        }, 150);
      }
    });
  }

  /* ---------- contagens ---------- */
  function doTurno(data, turnoId) {
    return estado.reservas
      .filter(function (r) { return r.data === data && r.turno === turnoId; })
      .sort(function (a, b) { return a.slot - b.slot; });
  }

  function vagasLivres(data, turnoId) {
    return Math.max(0, C.vagasPorTurno - doTurno(data, turnoId).length);
  }

  function vagasDaSexta(data) {
    return C.turnos.reduce(function (soma, t) {
      return soma + (D.turnoEncerrado(data, t) ? 0 : vagasLivres(data, t.id));
    }, 0);
  }

  function ehMinha(id) {
    return Dados.minhas.listar().some(function (m) { return m.id === id; });
  }

  function escolherPadroes() {
    var atual = estado.sextas.filter(function (s) { return s.data === estado.data && !s.bloqueada; })[0];
    if (!atual) {
      var primeira = estado.sextas.filter(function (s) { return !s.bloqueada; })[0];
      estado.data = primeira ? primeira.data : null;
    }
    var turnoOk = estado.data && C.turnos.some(function (t) {
      return t.id === estado.turno && !D.turnoEncerrado(estado.data, t);
    });
    if (!turnoOk) {
      var livre = estado.data ? C.turnos.filter(function (t) { return !D.turnoEncerrado(estado.data, t); })[0] : null;
      estado.turno = livre ? livre.id : null;
    }
  }

  /* ---------- sextas ---------- */
  function renderSextas() {
    var box = $("sextas");
    box.innerHTML = "";
    estado.sextas.forEach(function (s) {
      var p = D.partes(s.data);
      var rotulo = el("label", "sexta" + (s.bloqueada ? " sexta--bloqueada" : ""));

      var radio = el("input");
      radio.type = "radio";
      radio.name = "sexta";
      radio.value = s.data;
      radio.checked = s.data === estado.data;
      radio.disabled = s.bloqueada;
      radio.addEventListener("change", function () {
        estado.data = s.data;
        escolherPadroes();
        renderTudo();
      });

      var info;
      if (s.bloqueada) info = "Sem aula: " + s.motivo;
      else {
        var n = vagasDaSexta(s.data);
        info = n === 0 ? "Lotada" : n + (n === 1 ? " vaga" : " vagas");
      }

      rotulo.appendChild(radio);
      rotulo.appendChild(el("span", "sexta__dia", p.dia));
      rotulo.appendChild(el("span", "sexta__mes", p.mesCurto));
      rotulo.appendChild(el("span", "sexta__info", info));
      box.appendChild(rotulo);
    });
    if (!estado.sextas.length) {
      box.appendChild(el("p", "vazio", "Não há sextas abertas no momento. Volte em breve."));
    }
  }

  /* ---------- horários ---------- */
  function renderTurnos() {
    var box = $("turnos");
    box.innerHTML = "";
    C.turnos.forEach(function (t) {
      var encerrado = !estado.data || D.turnoEncerrado(estado.data, t);
      var livres = estado.data ? vagasLivres(estado.data, t.id) : C.vagasPorTurno;
      var ocupadas = C.vagasPorTurno - livres;

      var rotulo = el("label", "turno" + (encerrado ? " turno--off" : ""));
      var radio = el("input");
      radio.type = "radio";
      radio.name = "turno";
      radio.value = t.id;
      radio.checked = t.id === estado.turno;
      radio.disabled = encerrado;
      radio.addEventListener("change", function () {
        estado.turno = t.id;
        renderTudo();
      });

      var texto;
      if (encerrado) texto = "Encerrado";
      else if (livres === 0) texto = "Lotado";
      else texto = livres + (livres === 1 ? " vaga livre" : " vagas livres");

      var barra = el("span", "turno__barra");
      var enche = el("span");
      enche.style.width = Math.round(ocupadas / C.vagasPorTurno * 100) + "%";
      barra.appendChild(enche);

      rotulo.appendChild(radio);
      rotulo.appendChild(el("span", "turno__nome", t.nome));
      rotulo.appendChild(el("span", "turno__hora", textoFaixaTurno(t, estado.data)));
      rotulo.appendChild(barra);
      rotulo.appendChild(el("span", "turno__vagas", texto));
      box.appendChild(rotulo);
    });
  }

  /* ---------- lista de quem vai ---------- */
  function renderLista() {
    var sub = $("lista-sub");
    var itens = $("lista-itens");
    itens.innerHTML = "";
    $("lista-limite").textContent = "/" + C.vagasPorTurno;

    if (!estado.data || !estado.turno) {
      sub.textContent = "Escolha uma sexta e um horário.";
      $("lista-total").textContent = "0";
      $("medidor-barra").style.width = "0%";
      $("lista-status").textContent = "";
      return;
    }

    var turno = D.turnoPorId(estado.turno);
    sub.textContent = D.formatarCurta(estado.data) + " · " + turno.nome.toLowerCase() + ", " + textoFaixaTurno(turno, estado.data);

    var todos = doTurno(estado.data, estado.turno);
    var livres = C.vagasPorTurno - todos.length;
    $("lista-total").textContent = String(todos.length);
    $("medidor-barra").style.width = Math.min(100, Math.round(todos.length / C.vagasPorTurno * 100)) + "%";
    $("lista-status").textContent = livres === 0 ? "Turma lotada."
      : livres + (livres === 1 ? " vaga livre" : " vagas livres");

    var termo = estado.busca.toLowerCase();
    var visiveis = termo ? todos.filter(function (r) {
      return r.nome.toLowerCase().indexOf(termo) !== -1 || r.turma.toLowerCase().indexOf(termo) !== -1;
    }) : todos;

    if (!visiveis.length) {
      var vazio = el("li", "vazio", termo ? "Ninguém encontrado com esse nome ou turma."
        : "Ninguém confirmou ainda. Seja o primeiro e garanta a sua bancada.");
      itens.appendChild(vazio);
      return;
    }

    visiveis.forEach(function (r) {
      var li = el("li", "pessoa");
      li.appendChild(el("span", "pessoa__vaga", String(r.slot)));
      var info = el("div", "pessoa__info");
      var nome = el("span", "pessoa__nome", r.nome);
      if (ehMinha(r.id)) nome.appendChild(el("span", "etiqueta", "Você"));
      info.appendChild(nome);
      info.appendChild(el("span", "pessoa__meta", r.turma + " · " + (NIVEL_CURTO[r.nivel] || "")));
      li.appendChild(info);
      itens.appendChild(li);
    });
  }

  /* ---------- resumo da escolha (acima do botão) ---------- */
  function renderEscolha() {
    var caixa = $("escolha");
    var texto = $("escolha-texto");
    if (!estado.data || !estado.turno) {
      caixa.classList.add("escolha--vazia");
      texto.textContent = "Escolha uma sexta e um horário.";
      return;
    }
    var t = D.turnoPorId(estado.turno);
    var livres = vagasLivres(estado.data, estado.turno);
    caixa.classList.remove("escolha--vazia");
    texto.textContent = "Sexta, " + D.formatarCurta(estado.data) + " · " + t.nome.toLowerCase() +
      " (" + textoFaixaTurno(t, estado.data) + ") · " +
      (livres === 0 ? "sem vagas" : livres + (livres === 1 ? " vaga livre" : " vagas livres"));
  }

  /* ---------- botão de confirmar ---------- */
  function renderBotao() {
    var b = $("botao-confirmar");
    if (!estado.pronto) { b.disabled = true; b.textContent = "Conectando…"; return; }
    if (estado.enviando) { b.disabled = true; b.textContent = "Confirmando…"; return; }
    if (!estado.data || !estado.turno) { b.disabled = true; b.textContent = "Sem horário disponível"; return; }
    if (vagasLivres(estado.data, estado.turno) === 0) {
      b.disabled = true; b.textContent = "Horário lotado, escolha o outro";
      return;
    }
    b.disabled = false;
    b.textContent = "Confirmar presença";
  }

  /* ---------- minhas presenças ---------- */
  function renderMinhas() {
    var box = $("minhas-lista");
    box.innerHTML = "";
    var lista = Dados.minhas.listar().sort(function (a, b) { return a.data < b.data ? -1 : 1; });
    if (!lista.length) {
      box.appendChild(el("p", "vazio", "Você ainda não confirmou nenhuma presença neste aparelho."));
      return;
    }
    lista.forEach(function (m) {
      var t = D.turnoPorId(m.turno);
      var cartao = el("article", "minha");
      var topo = el("div", "minha__dados");
      topo.appendChild(el("h3", null, D.formatarLonga(m.data)));
      topo.appendChild(el("p", null, t.nome + ", " + textoFaixaTurno(t, m.data) + " · vaga " + m.slot));
      topo.appendChild(el("p", "minha__codigo", "Código " + m.codigo));
      cartao.appendChild(topo);

      var acoes = el("div", "minha__acoes");
      var ver = el("button", "botao botao--contorno botao--pequeno", "Ver comprovante");
      ver.type = "button";
      ver.addEventListener("click", function () { abrirComprovante(m); });
      var cancelar = el("button", "botao botao--perigo-contorno botao--pequeno", "Cancelar");
      cancelar.type = "button";
      cancelar.addEventListener("click", function () { abrirCancelar(m); });
      acoes.appendChild(ver);
      acoes.appendChild(cancelar);
      cartao.appendChild(acoes);
      box.appendChild(cartao);
    });
  }

  function renderTudo() {
    renderSextas();
    renderTurnos();
    renderLista();
    renderEscolha();
    renderBotao();
    renderMinhas();
    renderConquistas();
  }

  /* ---------- formulário ---------- */
  function mascaraZap(valor) {
    var v = valor.replace(/\D/g, "").slice(0, 11);
    if (v.length > 7) return "(" + v.slice(0, 2) + ") " + v.slice(2, v.length === 11 ? 7 : 6) + "-" + v.slice(v.length === 11 ? 7 : 6);
    if (v.length > 2) return "(" + v.slice(0, 2) + ") " + v.slice(2);
    if (v.length > 0) return "(" + v;
    return "";
  }

  function iniciarFormulario() {
    var sel = $("campo-nivel");
    Object.keys(C.niveis).forEach(function (k) {
      var o = el("option", null, C.niveis[k]);
      o.value = k;
      sel.appendChild(o);
    });

    var p = Dados.perfil.ler();
    if (p.nome) $("campo-nome").value = p.nome;
    if (p.turma) $("campo-turma").value = p.turma;
    if (p.ctr) $("campo-ctr").value = p.ctr;
    if (p.whatsapp) $("campo-zap").value = mascaraZap(p.whatsapp);
    if (p.nivel) sel.value = p.nivel;

    $("campo-zap").addEventListener("input", function (e) {
      e.target.value = mascaraZap(e.target.value);
    });

    function atualizarCracha() {
      var nome = $("campo-nome").value.trim();
      var n = $("cracha-nome");
      n.textContent = nome || "Seu nome aqui";
      n.classList.toggle("is-vazio", !nome);
      $("cracha-turma").textContent = $("campo-turma").value.trim().toUpperCase() || "\u2014";
      $("cracha-ctr").textContent = $("campo-ctr").value.trim() || "\u2014";
    }
    ["campo-nome", "campo-turma", "campo-ctr"].forEach(function (id) {
      $(id).addEventListener("input", atualizarCracha);
    });
    atualizarCracha();

    $("lista-busca").addEventListener("input", function (e) {
      estado.busca = e.target.value.trim();
      renderLista();
    });

    $("form-presenca").addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (estado.enviando || !estado.pronto) return;
      mostrarAviso($("aviso-form"), "");

      var dados = {
        data: estado.data,
        turno: estado.turno,
        nome: $("campo-nome").value,
        turma: $("campo-turma").value,
        ctr: $("campo-ctr").value,
        whatsapp: $("campo-zap").value,
        nivel: $("campo-nivel").value
      };

      estado.enviando = true;
      renderBotao();
      Dados.reservar(dados).then(function (reg) {
        Dados.minhas.adicionar({
          id: reg.id, data: reg.data, turno: reg.turno, slot: reg.slot, nome: reg.nome,
          turma: reg.turma, ctr: reg.ctr, whatsapp: reg.whatsapp, codigo: reg.codigo
        });
        Dados.perfil.salvar({ nome: reg.nome, turma: reg.turma, ctr: reg.ctr, whatsapp: reg.whatsapp, nivel: reg.nivel });
        desbloquearConquista("presenca");
        estado.enviando = false;
        renderTudo();
        abrirComprovante(reg);
        if (window.Efeitos) window.Efeitos.confete();
      }).catch(function (e) {
        estado.enviando = false;
        renderBotao();
        mostrarAviso($("aviso-form"), e.message || "Não foi possível confirmar. Tente de novo.");
      });
    });
  }

  /* ---------- comprovante ---------- */
  var comprovanteAtual = null;

  function textoComprovante(r) {
    var t = D.turnoPorId(r.turno);
    return "Comprovante de presença | INEXXA\n" +
      "Curso: " + C.curso + "\n" +
      "Aluno: " + r.nome + " (" + r.turma + ")\n" +
      "Data: " + D.formatarLonga(r.data) + "\n" +
      "Horário: " + textoFaixaTurno(t, r.data) + " (" + t.nome.toLowerCase() + ")\n" +
      "Código: " + r.codigo;
  }

  function abrirComprovante(r) {
    comprovanteAtual = r;
    var t = D.turnoPorId(r.turno);
    var dl = $("comp-dados");
    dl.innerHTML = "";
    [
      ["Aluno", r.nome],
      ["Turma", r.turma],
      ["CTR", r.ctr || "\u2014"],
      ["Data", D.formatarLonga(r.data)],
      ["Horário", textoFaixaTurno(t, r.data) + " (" + t.nome.toLowerCase() + ")"],
      ["Vaga", String(r.slot)],
      ["Código", r.codigo]
    ].forEach(function (par) {
      var linha = el("div");
      linha.appendChild(el("dt", null, par[0]));
      linha.appendChild(el("dd", null, par[1]));
      dl.appendChild(linha);
    });
    $("dlg-comprovante").showModal();
  }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto);
    }
    return new Promise(function (ok, falha) {
      var a = document.createElement("textarea");
      a.value = texto;
      a.style.position = "fixed";
      a.style.opacity = "0";
      document.body.appendChild(a);
      a.select();
      var deu = false;
      try { deu = document.execCommand("copy"); } catch (e) { /* ignora */ }
      document.body.removeChild(a);
      deu ? ok() : falha();
    });
  }

  function baixarCalendario(r) {
    var t = D.turnoPorId(r.turno);
    var h = faixaInicioFim(t, r.data);
    var dia = r.data.replace(/-/g, "");
    function hhmm(x) { return x.replace(":", "") + "00"; }
    var linhas = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//INEXXA//Presenca//PT",
      "BEGIN:VEVENT",
      "UID:" + r.codigo + "@inexxa",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""),
      "DTSTART:" + dia + "T" + hhmm(h.inicio),
      "DTEND:" + dia + "T" + hhmm(h.fim),
      "SUMMARY:Aula na INEXXA: Montagem e Manutenção de Computadores",
      "DESCRIPTION:Código " + r.codigo + ". Chegue 10 minutos antes.",
      "END:VEVENT", "END:VCALENDAR"
    ];
    var blob = new Blob([linhas.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "aula-inexxa-" + r.data + ".ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function iniciarComprovante() {
    var dlg = $("dlg-comprovante");
    $("comp-fechar").addEventListener("click", function () { dlg.close(); });
    $("comp-copiar").addEventListener("click", function () {
      desbloquearConquista("preparado");
      copiar(textoComprovante(comprovanteAtual))
        .then(function () { toast("Comprovante copiado."); })
        .catch(function () { toast("Não consegui copiar. Tire um print da tela."); });
    });
    $("comp-agenda").addEventListener("click", function () {
      desbloquearConquista("preparado");
      baixarCalendario(comprovanteAtual);
    });
    fecharAoClicarFora(dlg);
  }

  function fecharAoClicarFora(dlg) {
    dlg.addEventListener("click", function (ev) {
      if (ev.target === dlg) dlg.close();
    });
  }

  /* ---------- cancelamento ---------- */
  var cancelando = null;

  function abrirCancelar(m) {
    cancelando = m;
    var t = D.turnoPorId(m.turno);
    $("canc-resumo").textContent = D.formatarLonga(m.data) + ", " + textoFaixaTurno(t, m.data) + ". A vaga volta para a lista e o professor recebe o seu motivo.";
    $("canc-motivo").value = "";
    $("canc-just").value = "";
    mostrarAviso($("aviso-cancelar"), "");
    $("dlg-cancelar").showModal();
  }

  function iniciarCancelamento() {
    var dlg = $("dlg-cancelar");
    $("canc-voltar").addEventListener("click", function () { dlg.close(); });
    fecharAoClicarFora(dlg);

    $("form-cancelar").addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!cancelando) return;
      var botao = $("canc-enviar");
      botao.disabled = true;
      Dados.cancelar(cancelando, $("canc-motivo").value, $("canc-just").value).then(function () {
        Dados.minhas.remover(cancelando.id);
        dlg.close();
        toast("Presença cancelada. A vaga foi liberada.");
        cancelando = null;
        renderTudo();
      }).catch(function (e) {
        if (e.codigo === "inexistente") { Dados.minhas.remover(cancelando.id); renderTudo(); }
        mostrarAviso($("aviso-cancelar"), e.message || "Não foi possível cancelar.");
      }).then(function () { botao.disabled = false; });
    });
  }

  /* ---------- feedback dos alunos ---------- */
  function iniciarFeedback() {
    var btnAbrir = $("btn-abrir-feedback");
    var dlg = $("dlg-feedback");
    if (!btnAbrir || !dlg) return;

    btnAbrir.addEventListener("click", function () {
      var p = Dados.perfil.ler();
      $("fb-mensagem").value = "";
      $("fb-nome").value = p.nome || "";
      $("fb-turma").value = p.turma || "";
      mostrarAviso($("aviso-feedback"), "");
      dlg.showModal();
    });

    $("fb-voltar").addEventListener("click", function () { dlg.close(); });
    fecharAoClicarFora(dlg);

    $("form-feedback").addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!estado.pronto) return;
      mostrarAviso($("aviso-feedback"), "");
      var botao = $("fb-enviar");
      botao.disabled = true;

      Dados.enviarFeedback({
        tipo: $("fb-tipo").value,
        mensagem: $("fb-mensagem").value,
        nome: $("fb-nome").value,
        turma: $("fb-turma").value
      }).then(function () {
        dlg.close();
        toast("Obrigado! Sua sugestão foi enviada ao professor.");
      }).catch(function (e) {
        mostrarAviso($("aviso-feedback"), e.message || "Não foi possível enviar o feedback.");
      }).then(function () {
        botao.disabled = false;
      });
    });
  }

  /* ---------- contagem regressiva da próxima aula ---------- */
  function proximaAula() {
    var agora = new Date();
    var sextas = D.proximasSextas().filter(function (s) { return !s.bloqueada; });
    for (var i = 0; i < sextas.length; i++) {
      for (var j = 0; j < C.turnos.length; j++) {
        var t = C.turnos[j];
        if (D.turnoEncerrado(sextas[i].data, t)) continue;
        var h = faixaInicioFim(t, sextas[i].data);
        var inicio = D.deISO(sextas[i].data);
        var hm = h.inicio.split(":");
        inicio.setHours(Number(hm[0]), Number(hm[1]), 0, 0);
        return { data: sextas[i].data, turno: t, inicio: inicio, emAndamento: agora >= inicio };
      }
    }
    return null;
  }

  function parte(valor, unidade) {
    var f = document.createDocumentFragment();
    f.appendChild(document.createTextNode(String(valor).padStart(2, "0")));
    f.appendChild(el("small", null, unidade));
    return f;
  }

  function atualizarContagem() {
    var caixa = $("contagem");
    var prox = proximaAula();
    if (!prox) { caixa.hidden = true; return; }
    caixa.hidden = false;

    $("contagem-rotulo").textContent = prox.emAndamento ? "Aula acontecendo agora" : "Próxima aula";
    $("contagem-data").textContent = "Sexta, " + D.formatarCurta(prox.data) + " · " +
      prox.turno.nome.toLowerCase() + ", " + textoFaixaTurno(prox.turno, prox.data);

    var tempo = $("contagem-tempo");
    tempo.innerHTML = "";
    if (prox.emAndamento) {
      tempo.textContent = "Ainda dá tempo!";
      return;
    }
    var resto = Math.max(0, Math.floor((prox.inicio - new Date()) / 1000));
    var d = Math.floor(resto / 86400);
    var h = Math.floor(resto % 86400 / 3600);
    var m = Math.floor(resto % 3600 / 60);
    var s = resto % 60;
    if (d > 0) tempo.appendChild(parte(d, "d"));
    tempo.appendChild(parte(h, "h"));
    tempo.appendChild(parte(m, "min"));
    tempo.appendChild(parte(s, "s"));
  }

  /* ---------- início ---------- */
  function iniciar() {
    if (!C.firebase || !C.firebase.ativo) $("aviso-modo").hidden = false;
    if (C.professores && C.professores.length) {
      $("rodape-prof").textContent = " · " + C.professores.join(" e ");
    }

    estado.sextas = D.proximasSextas();
    escolherPadroes();

    iniciarFormulario();
    iniciarComprovante();
    iniciarCancelamento();
    iniciarFeedback();
    monitorarConquistasAutomaticas();
    renderTudo();

    Dados.iniciar().then(function () {
      estado.pronto = true;
      Dados.observar(function (lista, vemDoCache) {
        estado.reservas = lista;
        if (!vemDoCache) Dados.minhas.sincronizar(lista.map(function (r) { return r.id; }));
        renderTudo();
      });
      renderBotao();
    }).catch(function (e) {
      mostrarAviso($("aviso-form"), e.message || "Não foi possível conectar.");
      $("botao-confirmar").textContent = "Indisponível";
    });

    atualizarContagem();
    setInterval(atualizarContagem, 1000);

    setInterval(function () {
      estado.sextas = D.proximasSextas();
      escolherPadroes();
      renderTudo();
    }, 60000);
  }

  iniciar();
})();
