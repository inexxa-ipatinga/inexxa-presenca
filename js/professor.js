/* ==========================================================
   ÁREA DO PROFESSOR (professor.html)
   ========================================================== */
(function () {
  "use strict";
  var C = window.INEXXA_CONFIG;
  var D = window.Datas;
  var Dados = window.Dados;
  var usaFirebase = !!(C.firebase && C.firebase.ativo);

  var NIVEL_CURTO = { iniciante: "Iniciante", basico: "Básico", intermediario: "Intermediário" };

  var estado = {
    reservas: [],
    cancelamentos: [],
    feedbacks: [],
    ranking: [],
    data: null,
    turno: null,
    historicoChave: null,
    modoImpressaoHistorico: false,
    parar: null,
    pararRank: null
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  }

  var tempoToast = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(tempoToast);
    tempoToast = setTimeout(function () { t.hidden = true; }, 3500);
  }

  function aviso(caixa, msg) { caixa.textContent = msg; caixa.hidden = !msg; }

  /* ---------- horário dinâmico por data (13h-15h até 2026; 15h-17h a partir de 2027-01-01) ---------- */
  function faixaTurnoNaData(turnoId, dataISO) {
    var t = D.turnoPorId(turnoId);
    if (!t) return "";
    if (turnoId === "tarde" && typeof C.horarioTardePorData === "function") {
      var h = C.horarioTardePorData(dataISO);
      return h.inicio + " \u2013 " + h.fim;
    }
    return D.faixa(t);
  }

  /* ---------- controle de lembretes enviados no WhatsApp ---------- */
  var CHAVE_LEMBRETES = "inexxa.prof.lembretes";
  function lerLembretes() {
    try { return JSON.parse(localStorage.getItem(CHAVE_LEMBRETES)) || {}; } catch (e) { return {}; }
  }
  function marcarLembreteEnviado(idReserva) {
    var l = lerLembretes();
    l[idReserva] = true;
    try { localStorage.setItem(CHAVE_LEMBRETES, JSON.stringify(l)); } catch (e) { /* ignora */ }
  }

  /* ---------- filtros ---------- */
  function datasDisponiveis() {
    var mapa = {};
    D.proximasSextas().forEach(function (s) { if (!s.bloqueada) mapa[s.data] = true; });
    estado.reservas.forEach(function (r) { mapa[r.data] = true; });
    estado.cancelamentos.forEach(function (c) { mapa[c.data] = true; });
    var hoje = D.hojeISO();
    if (D.ehSexta(hoje)) mapa[hoje] = true;
    return Object.keys(mapa).filter(D.ehSexta).sort();
  }

  function montarFiltros() {
    var selData = $("filtro-data");
    var datas = datasDisponiveis();
    var anterior = estado.data;
    selData.innerHTML = "";
    datas.forEach(function (d) {
      var o = el("option", null, D.formatarBR(d));
      o.value = d;
      selData.appendChild(o);
    });
    if (anterior && datas.indexOf(anterior) !== -1) estado.data = anterior;
    else {
      var hoje = D.hojeISO();
      estado.data = datas.filter(function (d) { return d >= hoje; })[0] || datas[datas.length - 1] || null;
    }
    if (estado.data) selData.value = estado.data;

    var selTurno = $("filtro-turno");
    if (!selTurno.options.length) {
      C.turnos.forEach(function (t) {
        var o = el("option", null, t.nome + " (" + faixaTurnoNaData(t.id, estado.data) + ")");
        o.value = t.id;
        selTurno.appendChild(o);
      });
      estado.turno = C.turnos[0].id;
      var agora = new Date().getHours() * 60 + new Date().getMinutes();
      C.turnos.forEach(function (t) {
        var fim = Number(t.fim.split(":")[0]) * 60 + Number(t.fim.split(":")[1]);
        if (D.hojeISO() === estado.data && agora >= fim) {
          var idx = C.turnos.indexOf(t) + 1;
          if (C.turnos[idx]) estado.turno = C.turnos[idx].id;
        }
      });
      selTurno.value = estado.turno;
    } else {
      Array.prototype.forEach.call(selTurno.options, function (opt) {
        var t = D.turnoPorId(opt.value);
        if (t) opt.textContent = t.nome + " (" + faixaTurnoNaData(t.id, estado.data) + ")";
      });
    }
  }

  /* ---------- seleção atual ---------- */
  function daSessao(lista) {
    return lista.filter(function (x) { return x.data === estado.data && x.turno === estado.turno; });
  }
  function confirmados() { return daSessao(estado.reservas).sort(function (a, b) { return a.slot - b.slot; }); }
  function paraData(v) {
    var d = v && v.toDate ? v.toDate() : (v ? new Date(v) : null);
    return d && !isNaN(d) ? d : null;
  }

  function cancelados() {
    return daSessao(estado.cancelamentos).sort(function (a, b) {
      var da = paraData(a.criadoEm), db = paraData(b.criadoEm);
      return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
    });
  }

  function formatarQuando(v) {
    var d = paraData(v);
    if (!d) return "";
    return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function formatarZap(digitos) {
    var d = Dados.soDigitos(digitos);
    if (d.length === 11) return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    if (d.length === 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return digitos || "—";
  }

  function linkLembreteZap(r) {
    var primeiroNome = String(r.nome || "").trim().split(" ")[0] || "aluno";
    var dataTxt = D.formatarCurta(r.data);
    var horaTxt = faixaTurnoNaData(r.turno, r.data);
    var msg = "Fala, " + primeiroNome + "! Tudo certo? Aqui é o professor da INEXXA. Passando para lembrar da nossa aula prática de Montagem e Manutenção de Computadores na sexta (" + dataTxt + "), das " + horaTxt + ". Sua vaga #" + r.slot + " está confirmada! Se não puder ir, lembre-se de cancelar no site para liberar a bancada para um colega.";
    return "https://wa.me/55" + Dados.soDigitos(r.whatsapp) + "?text=" + encodeURIComponent(msg);
  }

  /* ---------- aulas dadas (histórico de datas anteriores a hoje) ---------- */
  function listarAulasPassadas() {
    var hoje = D.hojeISO();
    var grupos = {};

    estado.reservas.forEach(function (r) {
      if (!r.data || !r.turno || r.data >= hoje) return;
      var chave = r.data + "|" + r.turno;
      if (!grupos[chave]) {
        grupos[chave] = { chave: chave, data: r.data, turno: r.turno, alunos: [] };
      }
      grupos[chave].alunos.push(r);
    });

    return Object.keys(grupos).sort(function (a, b) {
      return b.localeCompare(a);
    }).map(function (k) {
      grupos[k].alunos.sort(function (x, y) { return (x.slot || 0) - (y.slot || 0); });
      return grupos[k];
    });
  }

  function aulaPassadaSelecionada() {
    var aulas = listarAulasPassadas();
    if (!aulas.length) return null;
    if (!estado.historicoChave) estado.historicoChave = aulas[0].chave;
    var achada = aulas.filter(function (a) { return a.chave === estado.historicoChave; })[0];
    if (!achada) {
      achada = aulas[0];
      estado.historicoChave = achada.chave;
    }
    return achada;
  }

  function renderAulasDadas() {
    var aulas = listarAulasPassadas();
    if ($("contagem-aulas-dadas")) $("contagem-aulas-dadas").textContent = aulas.length;

    var sel = $("historico-sessao");
    var corpo = $("corpo-aulas-dadas");
    var resumo = $("historico-resumo");
    if (!sel || !corpo || !resumo) return;

    sel.innerHTML = "";
    corpo.innerHTML = "";

    if (!aulas.length) {
      resumo.textContent = "Nenhuma aula passada registrada até o momento.";
      var trVazio = el("tr");
      var tdVazio = el("td", "vazio", "As aulas de sextas anteriores a hoje aparecerão aqui com a lista de quem confirmou e quem veio.");
      tdVazio.colSpan = 7;
      trVazio.appendChild(tdVazio);
      corpo.appendChild(trVazio);
      return;
    }

    aulas.forEach(function (a) {
      var t = D.turnoPorId(a.turno);
      var nomeTurno = t ? t.nome : a.turno;
      var faixaTxt = faixaTurnoNaData(a.turno, a.data);
      var presentesQtd = a.alunos.filter(function (x) { return !!x.presente; }).length;
      var opt = el("option", null, D.formatarBR(a.data) + " — " + nomeTurno + " (" + faixaTxt + ") · " + presentesQtd + "/" + a.alunos.length + " vieram");
      opt.value = a.chave;
      sel.appendChild(opt);
    });

    var atual = aulaPassadaSelecionada();
    sel.value = atual.chave;

    var totalConfirmados = atual.alunos.length;
    var totalVieram = atual.alunos.filter(function (x) { return !!x.presente; }).length;
    var totalFaltaram = totalConfirmados - totalVieram;
    resumo.textContent = "Confirmados: " + totalConfirmados + " · Vieram: " + totalVieram + " · Faltaram: " + totalFaltaram;

    atual.alunos.forEach(function (r) {
      var tr = el("tr", r.presente ? "is-presente" : "");
      tr.appendChild(el("td", null, String(r.slot || "—")));
      tr.appendChild(el("td", "nome", r.nome));
      tr.appendChild(el("td", null, r.turma));
      tr.appendChild(el("td", null, r.ctr || "\u2014"));
      tr.appendChild(el("td", null, formatarZap(r.whatsapp)));

      var tdVeio = el("td");
      tdVeio.appendChild(el("span", r.presente ? "status-sim" : "status-nao", r.presente ? "Presente" : "Faltou"));
      tr.appendChild(tdVeio);

      var tdCod = el("td");
      tdCod.appendChild(el("code", null, r.codigo || ""));
      tr.appendChild(tdCod);

      corpo.appendChild(tr);
    });
  }

  /* ---------- render ---------- */
  function render() {
    var lista = confirmados();
    var canc = cancelados();
    var lembretes = lerLembretes();

    $("res-confirmados").textContent = lista.length;
    $("res-presentes").textContent = lista.filter(function (r) { return r.presente; }).length;
    $("res-livres").textContent = Math.max(0, C.vagasPorTurno - lista.length);
    $("res-cancelados").textContent = canc.length;

    var corpo = $("corpo-chamada");
    corpo.innerHTML = "";
    if (!lista.length) {
      var tr = el("tr");
      var td = el("td", "vazio", "Ninguém confirmou neste horário ainda.");
      td.colSpan = 9;
      tr.appendChild(td);
      corpo.appendChild(tr);
    }
    lista.forEach(function (r) {
      var tr = el("tr", r.presente ? "is-presente" : "");

      var tdP = el("td");
      var chk = el("input");
      chk.type = "checkbox";
      chk.checked = !!r.presente;
      chk.setAttribute("aria-label", "Marcar " + r.nome + " como presente");
      chk.addEventListener("change", function () {
        Dados.prof.marcarPresenca(r.id, chk.checked).catch(function (e) {
          chk.checked = !chk.checked;
          toast(e.message);
        });
      });
      tdP.appendChild(chk);
      tr.appendChild(tdP);

      tr.appendChild(el("td", null, String(r.slot)));
      tr.appendChild(el("td", "nome", r.nome));
      tr.appendChild(el("td", null, r.turma));
      tr.appendChild(el("td", null, r.ctr || "\u2014"));
      tr.appendChild(el("td", null, NIVEL_CURTO[r.nivel] || ""));

      var tdZ = el("td");
      if (r.whatsapp) {
        var jaEnviado = !!lembretes[r.id];
        var a = el("a", null, (jaEnviado ? "✅ " : "💬 ") + formatarZap(r.whatsapp));
        a.href = linkLembreteZap(r);
        a.title = jaEnviado ? "Lembrete já clicado (clique para enviar novamente)" : "Enviar lembrete no WhatsApp com mensagem pronta";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.addEventListener("click", function () {
          marcarLembreteEnviado(r.id);
          a.textContent = "✅ " + formatarZap(r.whatsapp);
        });
        tdZ.appendChild(a);
      } else tdZ.textContent = "—";
      tr.appendChild(tdZ);

      var tdC = el("td");
      tdC.appendChild(el("code", null, r.codigo || ""));
      tr.appendChild(tdC);

      var tdA = el("td", "nao-imprimir");
      var rem = el("button", "botao botao--perigo-contorno botao--pequeno", "Remover");
      rem.type = "button";
      rem.addEventListener("click", function () {
        if (!window.confirm("Remover " + r.nome + " da lista? A vaga volta a ficar livre.")) return;
        Dados.prof.remover(r).then(function () { toast("Aluno removido."); })
          .catch(function (e) { toast(e.message); });
      });
      tdA.appendChild(rem);
      tr.appendChild(tdA);

      corpo.appendChild(tr);
    });

    var cc = $("corpo-cancelamentos");
    cc.innerHTML = "";
    if (!canc.length) {
      var tr2 = el("tr");
      var td2 = el("td", "vazio", "Nenhum cancelamento neste horário.");
      td2.colSpan = 6;
      tr2.appendChild(td2);
      cc.appendChild(tr2);
    }
    canc.forEach(function (c) {
      var tr = el("tr");
      tr.appendChild(el("td", "nome", c.nome));
      tr.appendChild(el("td", null, c.turma));
      tr.appendChild(el("td", null, c.ctr || "\u2014"));
      tr.appendChild(el("td", null, formatarZap(c.whatsapp)));
      var tdM = el("td");
      tdM.appendChild(el("span", "motivo-cat", c.motivo));
      tdM.appendChild(document.createTextNode(c.justificativa));
      tr.appendChild(tdM);
      tr.appendChild(el("td", null, formatarQuando(c.criadoEm)));
      cc.appendChild(tr);
    });

    var feeds = estado.feedbacks.slice().sort(function (a, b) {
      var da = paraData(a.criadoEm), db = paraData(b.criadoEm);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });
    if ($("contagem-feedbacks")) $("contagem-feedbacks").textContent = feeds.length;

    var cf = $("corpo-feedbacks");
    if (cf) {
      cf.innerHTML = "";
      if (!feeds.length) {
        var tr3 = el("tr");
        var td3 = el("td", "vazio", "Nenhum feedback ou sugestão enviado ainda.");
        td3.colSpan = 6;
        tr3.appendChild(td3);
        cf.appendChild(tr3);
      }
      feeds.forEach(function (f) {
        var tr = el("tr");
        var tdTipo = el("td");
        tdTipo.appendChild(el("span", "motivo-cat", f.tipo || "Sugestão"));
        tr.appendChild(tdTipo);

        tr.appendChild(el("td", null, f.mensagem));
        tr.appendChild(el("td", "nome", f.nome || "Anônimo"));
        tr.appendChild(el("td", null, f.turma || "—"));
        tr.appendChild(el("td", null, formatarQuando(f.criadoEm)));

        var tdAcao = el("td", "nao-imprimir");
        var btnDel = el("button", "botao botao--perigo-contorno botao--pequeno", "Excluir");
        btnDel.type = "button";
        btnDel.addEventListener("click", function () {
          if (!window.confirm("Excluir este feedback?")) return;
          Dados.prof.removerFeedback(f.id).then(function () { toast("Feedback excluído."); })
            .catch(function (e) { toast(e.message); });
        });
        tdAcao.appendChild(btnDel);
        tr.appendChild(tdAcao);

        cf.appendChild(tr);
      });
    }

    var cr = $("corpo-ranking");
    if (cr) {
      cr.innerHTML = "";
      var rankOrdenado = estado.ranking.slice().sort(function (a, b) { return (b.xp || 0) - (a.xp || 0); });
      if (!rankOrdenado.length) {
        var tr4 = el("tr");
        var td4 = el("td", "vazio", "Nenhum aluno pontuou na Arena este mês ainda.");
        td4.colSpan = 6;
        tr4.appendChild(td4);
        cr.appendChild(tr4);
      }
      rankOrdenado.forEach(function (rk, idx) {
        var tr = el("tr");
        tr.appendChild(el("td", null, "#" + (idx + 1)));
        tr.appendChild(el("td", "nome", rk.nome));
        tr.appendChild(el("td", null, rk.turma || "—"));
        tr.appendChild(el("td", null, rk.patente || "—"));
        tr.appendChild(el("td", null, (rk.xp || 0) + " XP"));

        var tdMod = el("td", "nao-imprimir");
        var btnRemRk = el("button", "botao botao--perigo-contorno botao--pequeno", "Remover");
        btnRemRk.type = "button";
        btnRemRk.addEventListener("click", function () {
          if (!window.confirm("Remover " + rk.nome + " do Ranking da Arena?")) return;
          if (window.firebase && window.firebase.apps && window.firebase.apps.length) {
            window.firebase.firestore().collection("ranking").doc(rk.id).delete()
              .then(function () { toast("Registro removido do ranking."); })
              .catch(function (e) { toast(e.message); });
          }
        });
        tdMod.appendChild(btnRemRk);
        tr.appendChild(tdMod);

        cr.appendChild(tr);
      });
    }

    renderAulasDadas();
  }

  /* ---------- folha de assinaturas / controle de aula passada (impressão / PDF) ---------- */
  function montarFolhaHistorico(aula) {
    var folha = $("folha");
    folha.innerHTML = "";
    var t = D.turnoPorId(aula.turno);
    var nomeTurno = t ? t.nome : aula.turno;
    var faixaTxt = faixaTurnoNaData(aula.turno, aula.data);
    var vieramQtd = aula.alunos.filter(function (r) { return !!r.presente; }).length;

    var cab = el("div", "folha__cab");
    var logo = el("img");
    logo.src = "img/logo.svg";
    logo.alt = "INEXXA";
    cab.appendChild(logo);
    cab.appendChild(el("h1", null, "Controle de Aula Dada"));
    folha.appendChild(cab);

    var info = el("div", "folha__info");
    [
      ["Curso", C.curso],
      ["Data da aula", D.formatarLonga(aula.data)],
      ["Turno / Horário", nomeTurno + " (" + faixaTxt + ")"],
      ["Resumo", vieramQtd + " presentes de " + aula.alunos.length + " confirmados"]
    ].forEach(function (par) {
      var linha = el("p");
      linha.appendChild(el("b", null, par[0] + ": "));
      linha.appendChild(document.createTextNode(par[1]));
      info.appendChild(linha);
    });
    folha.appendChild(info);

    var tabela = el("table", "folha__tabela");
    var cabTab = el("thead");
    var trh = el("tr");
    [["Vaga", "col-n"], ["Aluno confirmado", ""], ["Turma", "col-turma"], ["CTR", "col-ctr"], ["Veio?", "col-assin"]].forEach(function (c) {
      trh.appendChild(el("th", c[1], c[0]));
    });
    cabTab.appendChild(trh);
    tabela.appendChild(cabTab);

    var corpo = el("tbody");
    aula.alunos.forEach(function (r) {
      var tr = el("tr");
      tr.appendChild(el("td", "col-n", String(r.slot || "—")));
      tr.appendChild(el("td", null, r.nome));
      tr.appendChild(el("td", "col-turma", r.turma));
      tr.appendChild(el("td", "col-ctr", r.ctr || ""));
      tr.appendChild(el("td", "col-assin", r.presente ? "Presente" : "Faltou"));
      corpo.appendChild(tr);
    });
    tabela.appendChild(corpo);
    folha.appendChild(tabela);

    var rodape = el("div", "folha__rodape");
    var esq = el("div");
    esq.appendChild(el("p", "folha__linha", "Professor(a): " + (C.professores && C.professores.length ? C.professores.join(" / ") : "")));
    var dir = el("div", "folha__total");
    dir.appendChild(el("p", null, "Presentes: " + vieramQtd + "   Ausentes: " + (aula.alunos.length - vieramQtd)));
    dir.appendChild(el("p", "folha__linha", "Assinatura do professor"));
    rodape.appendChild(esq);
    rodape.appendChild(dir);
    folha.appendChild(rodape);
  }

  function montarFolha() {
    if (estado.modoImpressaoHistorico) {
      var aula = aulaPassadaSelecionada();
      if (aula) {
        montarFolhaHistorico(aula);
        return;
      }
    }

    var folha = $("folha");
    folha.innerHTML = "";
    if (!estado.data || !estado.turno) return;

    var t = D.turnoPorId(estado.turno);
    var lista = confirmados();

    var cab = el("div", "folha__cab");
    var logo = el("img");
    logo.src = "img/logo.svg";
    logo.alt = "INEXXA";
    cab.appendChild(logo);
    cab.appendChild(el("h1", null, "Lista de presença"));
    folha.appendChild(cab);

    var info = el("div", "folha__info");
    [
      ["Curso", C.curso],
      ["Data", D.formatarLonga(estado.data)],
      ["Horário", faixaTurnoNaData(estado.turno, estado.data) + " (" + t.nome.toLowerCase() + ")"],
      ["Confirmados", lista.length + " de " + C.vagasPorTurno + " vagas"]
    ].forEach(function (par) {
      var linha = el("p");
      linha.appendChild(el("b", null, par[0] + ": "));
      linha.appendChild(document.createTextNode(par[1]));
      info.appendChild(linha);
    });
    folha.appendChild(info);

    var tabela = el("table", "folha__tabela");
    var cabTab = el("thead");
    var trh = el("tr");
    [["Nº", "col-n"], ["Nome do aluno", ""], ["Turma", "col-turma"], ["CTR", "col-ctr"], ["Assinatura", "col-assin"]].forEach(function (c) {
      trh.appendChild(el("th", c[1], c[0]));
    });
    cabTab.appendChild(trh);
    tabela.appendChild(cabTab);

    var corpo = el("tbody");
    var total = Math.max(C.vagasPorTurno, lista.length);
    for (var i = 0; i < total; i++) {
      var r = lista[i];
      var tr = el("tr");
      tr.appendChild(el("td", "col-n", String(i + 1)));
      tr.appendChild(el("td", null, r ? r.nome : ""));
      tr.appendChild(el("td", "col-turma", r ? r.turma : ""));
      tr.appendChild(el("td", "col-ctr", r ? (r.ctr || "") : ""));
      tr.appendChild(el("td", "col-assin", ""));
      corpo.appendChild(tr);
    }
    tabela.appendChild(corpo);
    folha.appendChild(tabela);

    var rodape = el("div", "folha__rodape");
    var esq = el("div");
    esq.appendChild(el("p", "folha__linha", "Professor(a): " + (C.professores && C.professores.length ? C.professores.join(" / ") : "")));
    var dir = el("div", "folha__total");
    dir.appendChild(el("p", null, "Presentes: ______   Ausentes: ______"));
    dir.appendChild(el("p", "folha__linha", "Assinatura do professor"));
    rodape.appendChild(esq);
    rodape.appendChild(dir);
    folha.appendChild(rodape);
  }

  /* ---------- exportar e ações em lote ---------- */
  function marcarTodosPresentes() {
    var lista = confirmados().filter(function (r) { return !r.presente; });
    if (!lista.length) return toast("Todos os alunos já estão marcados como presentes.");
    if (!window.confirm("Marcar todos os " + lista.length + " alunos restantes como presentes?")) return;
    Promise.all(lista.map(function (r) { return Dados.prof.marcarPresenca(r.id, true); }))
      .then(function () { toast("Todos marcados como presentes!"); })
      .catch(function (e) { toast(e.message || "Erro ao marcar presenças."); });
  }

  function celulaCSV(v) {
    var s = String(v === undefined || v === null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function baixarCSV() {
    var lista = confirmados();
    var canc = cancelados();
    if (!lista.length && !canc.length) return toast("Não há registros neste horário.");
    var horaTxt = faixaTurnoNaData(estado.turno, estado.data);
    var linhas = [["Situação", "Vaga", "Nome", "Turma", "CTR", "Experiência", "WhatsApp", "Código", "Data", "Horário", "Presente", "Motivo"]];
    lista.forEach(function (r) {
      linhas.push(["Confirmado", r.slot, r.nome, r.turma, r.ctr || "", NIVEL_CURTO[r.nivel] || "", formatarZap(r.whatsapp),
        r.codigo, D.formatarBR(r.data), horaTxt, r.presente ? "Sim" : "Não", ""]);
    });
    canc.forEach(function (c) {
      linhas.push(["Cancelado", "", c.nome, c.turma, c.ctr || "", "", formatarZap(c.whatsapp), c.codigo,
        D.formatarBR(c.data), horaTxt, "", c.motivo + ": " + c.justificativa]);
    });
    var csv = "\uFEFF" + linhas.map(function (l) { return l.map(celulaCSV).join(";"); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "chamada-inexxa-" + estado.data + "-" + estado.turno + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function baixarHistoricoCSV() {
    var aula = aulaPassadaSelecionada();
    if (!aula || !aula.alunos.length) return toast("Não há alunos nesta aula passada.");
    var t = D.turnoPorId(aula.turno);
    var nomeTurno = t ? t.nome : aula.turno;
    var horaTxt = faixaTurnoNaData(aula.turno, aula.data);

    var linhas = [["Data da Aula", "Turno", "Horário", "Vaga", "Aluno", "Turma", "CTR", "WhatsApp", "Veio na Aula", "Código"]];
    aula.alunos.forEach(function (r) {
      linhas.push([
        D.formatarBR(aula.data),
        nomeTurno,
        horaTxt,
        r.slot || "",
        r.nome,
        r.turma,
        r.ctr || "",
        formatarZap(r.whatsapp),
        r.presente ? "Sim" : "Não",
        r.codigo || ""
      ]);
    });

    var csv = "\uFEFF" + linhas.map(function (l) { return l.map(celulaCSV).join(";"); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "controle-aula-dada-" + aula.data + "-" + aula.turno + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function copiarLista() {
    var lista = confirmados();
    var horaTxt = faixaTurnoNaData(estado.turno, estado.data);
    var txt = "Lista de presença | INEXXA\n" + C.curso + "\n" +
      D.formatarLonga(estado.data) + ", " + horaTxt + "\n" +
      "Confirmados: " + lista.length + "/" + C.vagasPorTurno + "\n\n";
    if (!lista.length) txt += "Ninguém confirmou ainda.\n";
    lista.forEach(function (r, i) {
      txt += (i + 1) + ". " + r.nome + " (" + r.turma + ")" + (r.presente ? " [presente]" : "") + "\n";
    });
    var ok = function () { toast("Lista copiada."); };
    var falha = function () { window.prompt("Copie a lista:", txt); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, falha);
    else falha();
  }

  /* ---------- abas ---------- */
  function trocarAba(qual) {
    var cham = qual === "chamada";
    var canc = qual === "cancelamentos";
    var feed = qual === "feedbacks";
    var rank = qual === "ranking";
    var dadas = qual === "aulas-dadas";

    $("aba-chamada").classList.toggle("is-ativa", cham);
    $("aba-chamada").setAttribute("aria-selected", String(cham));
    $("aba-cancelamentos").classList.toggle("is-ativa", canc);
    $("aba-cancelamentos").setAttribute("aria-selected", String(canc));
    $("aba-feedbacks").classList.toggle("is-ativa", feed);
    $("aba-feedbacks").setAttribute("aria-selected", String(feed));
    $("aba-ranking").classList.toggle("is-ativa", rank);
    $("aba-ranking").setAttribute("aria-selected", String(rank));
    $("aba-aulas-dadas").classList.toggle("is-ativa", dadas);
    $("aba-aulas-dadas").setAttribute("aria-selected", String(dadas));

    $("painel-chamada").hidden = !cham;
    $("painel-cancelamentos").hidden = !canc;
    $("painel-feedbacks").hidden = !feed;
    $("painel-ranking").hidden = !rank;
    $("painel-aulas-dadas").hidden = !dadas;
  }

  /* ---------- login / painel ---------- */
  function mostrarPainel() {
    $("tela-login").hidden = true;
    $("tela-painel").hidden = false;
    $("btn-sair").hidden = false;
    if (estado.parar) estado.parar();
    estado.parar = Dados.prof.observar(function (dados) {
      estado.reservas = dados.reservas;
      estado.cancelamentos = dados.cancelamentos;
      estado.feedbacks = dados.feedbacks || [];
      montarFiltros();
      render();
    });

    if (estado.pararRank) estado.pararRank();
    if (usaFirebase && window.firebase && window.firebase.apps && window.firebase.apps.length) {
      var d = new Date();
      var mes = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      estado.pararRank = window.firebase.firestore().collection("ranking").where("mes", "==", mes)
        .onSnapshot(function (snap) {
          estado.ranking = snap.docs.map(function (doc) {
            var obj = doc.data();
            obj.id = doc.id;
            return obj;
          });
          render();
        }, console.error);
    }
  }

  function mostrarLogin() {
    if (estado.parar) { estado.parar(); estado.parar = null; }
    if (estado.pararRank) { estado.pararRank(); estado.pararRank = null; }
    $("tela-painel").hidden = true;
    $("tela-login").hidden = false;
    $("btn-sair").hidden = true;
    $("login-senha").value = "";
  }

  function iniciar() {
    if (!usaFirebase) $("aviso-modo").hidden = false;
    $("campo-email").hidden = !usaFirebase;

    $("filtro-data").addEventListener("change", function (e) {
      estado.data = e.target.value;
      montarFiltros();
      render();
    });
    $("filtro-turno").addEventListener("change", function (e) { estado.turno = e.target.value; render(); });
    $("aba-chamada").addEventListener("click", function () { trocarAba("chamada"); });
    $("aba-cancelamentos").addEventListener("click", function () { trocarAba("cancelamentos"); });
    $("aba-feedbacks").addEventListener("click", function () { trocarAba("feedbacks"); });
    $("aba-ranking").addEventListener("click", function () { trocarAba("ranking"); });
    $("aba-aulas-dadas").addEventListener("click", function () { trocarAba("aulas-dadas"); });

    $("historico-sessao").addEventListener("change", function (e) {
      estado.historicoChave = e.target.value;
      renderAulasDadas();
    });
    $("btn-historico-csv").addEventListener("click", baixarHistoricoCSV);
    $("btn-historico-pdf").addEventListener("click", function () {
      if (!aulaPassadaSelecionada()) return toast("Nenhuma aula passada selecionada.");
      estado.modoImpressaoHistorico = true;
      montarFolha();
      window.print();
      setTimeout(function () { estado.modoImpressaoHistorico = false; }, 300);
    });

    $("btn-todos-presentes").addEventListener("click", marcarTodosPresentes);
    $("btn-csv").addEventListener("click", baixarCSV);
    $("btn-zap").addEventListener("click", copiarLista);
    $("btn-imprimir").addEventListener("click", function () {
      estado.modoImpressaoHistorico = false;
      montarFolha();
      window.print();
    });
    window.addEventListener("beforeprint", montarFolha);

    $("btn-sair").addEventListener("click", function () {
      Dados.prof.sair().then(mostrarLogin);
    });

    var tentativas = 0;
    $("form-login").addEventListener("submit", function (ev) {
      ev.preventDefault();
      aviso($("aviso-login"), "");
      if (tentativas >= 5) {
        return aviso($("aviso-login"), "Muitas tentativas. Recarregue a página e tente de novo.");
      }
      var botao = $("btn-entrar");
      botao.disabled = true;
      Dados.prof.entrar({ email: $("login-email").value, senha: $("login-senha").value })
        .then(mostrarPainel)
        .catch(function (e) {
          tentativas++;
          aviso($("aviso-login"), e.message || "Não foi possível entrar.");
        })
        .then(function () { botao.disabled = false; });
    });

    Dados.iniciar().then(function () {
      if (Dados.prof.logado()) mostrarPainel(); else mostrarLogin();
    }).catch(function (e) {
      aviso($("aviso-login"), e.message || "Não foi possível conectar.");
      $("btn-entrar").disabled = true;
    });
  }

  iniciar();
})();
