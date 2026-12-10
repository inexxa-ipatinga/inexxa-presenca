/* ==========================================================
   DADOS: presenças, cancelamentos, feedbacks e área do professor
   Dois modos com a mesma interface (window.Dados):
- local:    guarda no navegador (localStorage). Serve para testar.
- firebase: guarda no Firestore. Todos os alunos veem a mesma lista.
   ========================================================== */
(function () {
  "use strict";
  var C = window.INEXXA_CONFIG;
  var usaFirebase = !!(C.firebase && C.firebase.ativo);

  /* ---------- utilidades ---------- */

  function lerLS(chave, padrao) {
    try {
      var v = JSON.parse(localStorage.getItem(chave));
      return v === null || v === undefined ? padrao : v;
    } catch (e) { return padrao; }
  }
  function gravarLS(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* bloqueado */ }
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function gerarCodigo() {
    var letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var bytes = new Uint8Array(5);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    var c = "INX-";
    for (var i = 0; i < 5; i++) c += letras.charAt(bytes[i] % letras.length);
    return c;
  }

  function limparTexto(s) {
    return String(s || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
  }
  function soDigitos(s) { return String(s || "").replace(/\D/g, ""); }

  function erro(msg, codigo) {
    var e = new Error(msg);
    e.codigo = codigo || "validacao";
    return e;
  }

  /* ---------- validação (igual nos dois modos) ---------- */

  function validar(d) {
    if (!window.Datas.ehSexta(d.data)) throw erro("Escolha uma sexta-feira válida.");
    if (C.datasBloqueadas && C.datasBloqueadas[d.data]) throw erro("Não haverá aula nesta sexta: " + C.datasBloqueadas[d.data] + ".");
    var turno = window.Datas.turnoPorId(d.turno);
    if (!turno) throw erro("Escolha o horário da aula.");
    if (window.Datas.turnoEncerrado(d.data, turno)) throw erro("Este horário já terminou. Escolha outro.");

    var nome = limparTexto(d.nome);
    if (!/^[\p{L}][\p{L}\s'.\-]{2,69}$/u.test(nome) || nome.indexOf(" ") === -1) {
      throw erro("Escreva seu nome completo, com nome e sobrenome.");
    }
    var turma = limparTexto(d.turma).toUpperCase();
    if (turma.length < 2 || turma.length > 30) {
      throw erro("Informe sua turma (exemplo: INFO-01). Não sabe? Pergunte ao professor ou à coordenação.");
    }
    var ctr = limparTexto(d.ctr);
    if (ctr.length < 2 || ctr.length > 30) {
      throw erro("Informe seu CTR, o usuário que você usa na escola. Não sabe? Pergunte ao professor ou à coordenação.");
    }

    var zap = soDigitos(d.whatsapp);
    var ddd = Number(zap.slice(0, 2));
    var okTam = zap.length === 10 || (zap.length === 11 && zap.charAt(2) === "9");
    if (!okTam || ddd < 11 || /^(\d)\1+$/.test(zap)) {
      throw erro("WhatsApp inválido. Use DDD e número, por exemplo (31) 99999-9999.");
    }
    if (!window.INEXXA_CONFIG.niveis[d.nivel]) throw erro("Conte como é sua experiência com computadores.");

    return { data: d.data, turno: d.turno, nome: nome, turma: turma, ctr: ctr, whatsapp: zap, nivel: d.nivel };
  }

  function validarCancelamento(motivo, justificativa) {
    var m = limparTexto(motivo);
    var j = limparTexto(justificativa);
    if (!m) throw erro("Escolha o motivo do cancelamento.");
    if (j.length < 8) throw erro("Explique o motivo em pelo menos 8 letras para o professor entender.");
    return { motivo: m, justificativa: j.slice(0, 220) };
  }

  /* ---------- "minhas presenças" (neste aparelho) ---------- */

  var CHAVE_MINHAS = "inexxa.v5.minhas";
  var minhas = {
    listar: function () { return lerLS(CHAVE_MINHAS, []); },
    adicionar: function (r) {
      var l = lerLS(CHAVE_MINHAS, []);
      l.push(r);
      gravarLS(CHAVE_MINHAS, l);
    },
    remover: function (id) {
      gravarLS(CHAVE_MINHAS, lerLS(CHAVE_MINHAS, []).filter(function (m) { return m.id !== id; }));
    },
    sincronizar: function (idsExistentes) {
      var hoje = window.Datas.hojeISO();
      gravarLS(CHAVE_MINHAS, lerLS(CHAVE_MINHAS, []).filter(function (m) {
        return m.data >= hoje && idsExistentes.indexOf(m.id) !== -1;
      }));
    }
  };

  var CHAVE_PERFIL = "inexxa.v5.perfil";
  var perfil = {
    ler: function () { return lerLS(CHAVE_PERFIL, {}); },
    salvar: function (p) { gravarLS(CHAVE_PERFIL, p); }
  };

  /* ==========================================================
     MODO LOCAL
     ========================================================== */
  var CHAVE_RES = "inexxa.v5.reservas";
  var CHAVE_CANC = "inexxa.v5.cancelamentos";
  var CHAVE_FEED = "inexxa.v5.feedbacks";
  var CHAVE_PROF = "inexxa.v5.prof";
  var ouvintesLocais = [];

  function avisarLocais() { ouvintesLocais.forEach(function (f) { f(); }); }

  window.addEventListener("storage", function (ev) {
    if (ev.key === CHAVE_RES || ev.key === CHAVE_CANC || ev.key === CHAVE_FEED) avisarLocais();
  });

  function publico(r) {
    return {
      id: r.id, data: r.data, turno: r.turno, slot: r.slot, nome: r.nome,
      turma: r.turma, nivel: r.nivel, codigo: r.codigo, presente: !!r.presente
    };
  }

  var modoLocal = {
    modo: "local",

    iniciar: function () { return Promise.resolve(); },

    observar: function (cb) {
      var f = function () { cb(lerLS(CHAVE_RES, []).map(publico)); };
      ouvintesLocais.push(f);
      f();
      return function () { ouvintesLocais = ouvintesLocais.filter(function (x) { return x !== f; }); };
    },

    reservar: function (dados) {
      return new Promise(function (ok, falha) {
        try {
          var d = validar(dados);
          var todas = lerLS(CHAVE_RES, []);
          var doTurno = todas.filter(function (r) { return r.data === d.data && r.turno === d.turno; });

          if (doTurno.length >= C.vagasPorTurno) throw erro("As vagas deste horário acabaram.", "lotado");
          if (doTurno.some(function (r) { return soDigitos(r.whatsapp) === d.whatsapp; })) {
            throw erro("Este WhatsApp já está na lista deste horário.", "duplicado");
          }
          var mesmaData = todas.some(function (r) {
            return r.data === d.data && (soDigitos(r.whatsapp) === d.whatsapp ||
              String(r.ctr || "").toLowerCase() === d.ctr.toLowerCase());
          });
          if (mesmaData) throw erro("Você já tem presença confirmada nesta sexta, em outro horário. Cancele aquela antes de trocar.", "duplicado");

          var usados = doTurno.map(function (r) { return r.slot; });
          var slot = 1;
          while (usados.indexOf(slot) !== -1) slot++;

          var reg = {
            id: d.data + "_" + d.turno + "_" + pad2(slot),
            data: d.data, turno: d.turno, slot: slot,
            nome: d.nome, turma: d.turma, ctr: d.ctr, nivel: d.nivel, whatsapp: d.whatsapp,
            codigo: gerarCodigo(), presente: false, criadoEm: new Date().toISOString()
          };
          todas.push(reg);
          gravarLS(CHAVE_RES, todas);
          avisarLocais();
          ok(reg);
        } catch (e) { falha(e); }
      });
    },

    cancelar: function (reg, motivo, justificativa) {
      return new Promise(function (ok, falha) {
        try {
          var c = validarCancelamento(motivo, justificativa);
          var todas = lerLS(CHAVE_RES, []);
          var alvo = todas.filter(function (r) { return r.id === reg.id; })[0];
          if (!alvo) throw erro("Esta presença não existe mais.", "inexistente");
          gravarLS(CHAVE_RES, todas.filter(function (r) { return r.id !== reg.id; }));
          var canc = lerLS(CHAVE_CANC, []);
          canc.push({
            id: "c" + Date.now(), data: alvo.data, turno: alvo.turno, nome: alvo.nome,
            turma: alvo.turma, ctr: alvo.ctr || "", whatsapp: alvo.whatsapp, codigo: alvo.codigo,
            motivo: c.motivo, justificativa: c.justificativa, criadoEm: new Date().toISOString()
          });
          gravarLS(CHAVE_CANC, canc);
          avisarLocais();
          ok();
        } catch (e) { falha(e); }
      });
    },

    enviarFeedback: function (dados) {
      return new Promise(function (ok, falha) {
        try {
          var tipo = limparTexto(dados.tipo);
          var msg = limparTexto(dados.mensagem);
          if (msg.length < 5) throw erro("Escreva uma mensagem com pelo menos 5 letras.");
          var lista = lerLS(CHAVE_FEED, []);
          lista.push({
            id: "fb" + Date.now(),
            tipo: tipo || "Sugestão",
            mensagem: msg.slice(0, 500),
            nome: limparTexto(dados.nome).slice(0, 70),
            turma: limparTexto(dados.turma).toUpperCase().slice(0, 30),
            criadoEm: new Date().toISOString()
          });
          gravarLS(CHAVE_FEED, lista);
          avisarLocais();
          ok();
        } catch (e) { falha(e); }
      });
    },

    /* ----- professor ----- */
    prof: {
      logado: function () {
        try { return sessionStorage.getItem(CHAVE_PROF) === "1"; } catch (e) { return false; }
      },
      entrar: function (cred) {
        return new Promise(function (ok, falha) {
          if (String(cred.senha || "") !== C.pinProfessor) return falha(erro("Senha incorreta.", "auth"));
          try { sessionStorage.setItem(CHAVE_PROF, "1"); } catch (e) { /* ignora */ }
          ok();
        });
      },
      sair: function () {
        try { sessionStorage.removeItem(CHAVE_PROF); } catch (e) { /* ignora */ }
        return Promise.resolve();
      },
      observar: function (cb) {
        var f = function () {
          cb({
            reservas: lerLS(CHAVE_RES, []),
            cancelamentos: lerLS(CHAVE_CANC, []),
            feedbacks: lerLS(CHAVE_FEED, [])
          });
        };
        ouvintesLocais.push(f);
        f();
        return function () { ouvintesLocais = ouvintesLocais.filter(function (x) { return x !== f; }); };
      },
      marcarPresenca: function (id, valor) {
        var l = lerLS(CHAVE_RES, []);
        l.forEach(function (r) { if (r.id === id) r.presente = !!valor; });
        gravarLS(CHAVE_RES, l);
        avisarLocais();
        return Promise.resolve();
      },
      remover: function (reg) {
        gravarLS(CHAVE_RES, lerLS(CHAVE_RES, []).filter(function (r) { return r.id !== reg.id; }));
        avisarLocais();
        return Promise.resolve();
      },
      removerFeedback: function (id) {
        gravarLS(CHAVE_FEED, lerLS(CHAVE_FEED, []).filter(function (f) { return f.id !== id; }));
        avisarLocais();
        return Promise.resolve();
      }
    }
  };

  /* ==========================================================
     MODO FIREBASE (Firestore + login anônimo para alunos)
     ========================================================== */
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var fb = null;
  var ultimaLista = [];

  function carregarScript(src) {
    return new Promise(function (ok, falha) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = function () { falha(erro("Não foi possível carregar o Firebase. Confira sua internet.", "rede")); };
      document.head.appendChild(s);
    });
  }

  function iniciarFirebase(somenteProfessor) {
    if (fb) return Promise.resolve();
    var cfg = C.firebase.config;
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
      return Promise.reject(erro("Preencha firebase.config em js/config.js (veja o README).", "config"));
    }
    return carregarScript(SDK + "firebase-app-compat.js")
      .then(function () { return carregarScript(SDK + "firebase-auth-compat.js"); })
      .then(function () { return carregarScript(SDK + "firebase-firestore-compat.js"); })
      .then(function () {
        window.firebase.initializeApp(cfg);
        fb = {
          auth: window.firebase.auth(),
          db: window.firebase.firestore(),
          ts: window.firebase.firestore.FieldValue.serverTimestamp
        };
        return new Promise(function (ok) {
          var parar = fb.auth.onAuthStateChanged(function (u) { parar(); ok(u); });
        });
      })
      .then(function (usuario) {
        if (somenteProfessor) return;
        if (!usuario) return fb.auth.signInAnonymously();
      });
  }

  function traduzirErroFirebase(e) {
    if (e && e.codigo) return e;
    var c = e && e.code ? e.code : "";
    if (c === "auth/invalid-credential" || c === "auth/wrong-password" || c === "auth/user-not-found" || c === "auth/invalid-email") {
      return erro("E-mail ou senha incorretos.", "auth");
    }
    if (c === "auth/too-many-requests") return erro("Muitas tentativas. Aguarde alguns minutos e tente de novo.", "auth");
    if (c === "auth/operation-not-allowed" || c === "auth/admin-restricted-operation") {
      return erro("Ative o login Anônimo e o login por E-mail/senha no Firebase (veja o README).", "config");
    }
    if (c === "permission-denied") return erro("O banco recusou a operação. Confira as regras (firebase/firestore.rules).", "permissao");
    if (c === "unavailable" || c === "auth/network-request-failed") return erro("Sem conexão com o servidor. Tente de novo.", "rede");
    return erro("Algo deu errado (" + (c || "erro desconhecido") + ").", "outro");
  }

  function docPublico(snap) {
    var d = snap.data();
    var partes = snap.id.split("_");
    return {
      id: snap.id, data: d.data, turno: d.turno, slot: Number(partes[2]),
      nome: d.nome, turma: d.turma, nivel: d.nivel, codigo: d.codigo, presente: !!d.presente, uid: d.uid
    };
  }

  var modoFirebase = {
    modo: "firebase",

    iniciar: function () {
      var soProf = /professor\.html$/i.test(location.pathname);
      return iniciarFirebase(soProf).catch(function (e) { throw traduzirErroFirebase(e); });
    },

    observar: function (cb) {
      var hoje = window.Datas.hojeISO();
      return fb.db.collection("presencas").where("data", ">=", hoje).onSnapshot(function (snap) {
        ultimaLista = snap.docs.map(docPublico);
        cb(ultimaLista, snap.metadata.fromCache);
      }, function (e) { console.error(e); });
    },

    reservar: function (dados) {
      var d;
      try { d = validar(dados); } catch (e) { return Promise.reject(e); }
      var uid = fb.auth.currentUser && fb.auth.currentUser.uid;
      if (!uid) return Promise.reject(erro("Não foi possível identificar este aparelho. Recarregue a página.", "auth"));

      var doTurno = ultimaLista.filter(function (r) { return r.data === d.data && r.turno === d.turno; });
      if (doTurno.length >= C.vagasPorTurno) return Promise.reject(erro("As vagas deste horário acabaram.", "lotado"));
      var jaNaData = ultimaLista.some(function (r) { return r.data === d.data && r.uid === uid; });
      if (jaNaData) return Promise.reject(erro("Você já tem presença confirmada nesta sexta. Cancele aquela antes de trocar.", "duplicado"));
      var mesmoNome = doTurno.some(function (r) { return r.nome.toLowerCase() === d.nome.toLowerCase(); });
      if (mesmoNome) return Promise.reject(erro("Já existe alguém com este nome neste horário. Se for você, a presença já está confirmada.", "duplicado"));

      var codigo = gerarCodigo();

      function tentar(slot) {
        if (slot > C.vagasPorTurno) return Promise.reject(erro("As vagas deste horário acabaram.", "lotado"));
        var id = d.data + "_" + d.turno + "_" + pad2(slot);
        if (ultimaLista.some(function (r) { return r.id === id; })) return tentar(slot + 1);

        var batch = fb.db.batch();
        batch.set(fb.db.collection("presencas").doc(id), {
          data: d.data, turno: d.turno, nome: d.nome, turma: d.turma, nivel: d.nivel,
          codigo: codigo, presente: false, uid: uid, criadoEm: fb.ts()
        });
        batch.set(fb.db.collection("contatos").doc(id), {
          uid: uid, whatsapp: d.whatsapp, ctr: d.ctr, nome: d.nome, turma: d.turma, data: d.data, turno: d.turno
        });
        return batch.commit().then(function () {
          return {
            id: id, data: d.data, turno: d.turno, slot: slot, nome: d.nome, turma: d.turma,
            ctr: d.ctr, nivel: d.nivel, whatsapp: d.whatsapp, codigo: codigo, presente: false
          };
        }).catch(function (e) {
          if (e && e.code === "permission-denied") return tentar(slot + 1);
          throw e;
        });
      }
      return tentar(1).catch(function (e) { throw traduzirErroFirebase(e); });
    },

    cancelar: function (reg, motivo, justificativa) {
      var c;
      try { c = validarCancelamento(motivo, justificativa); } catch (e) { return Promise.reject(e); }
      var uid = fb.auth.currentUser && fb.auth.currentUser.uid;
      var batch = fb.db.batch();
      batch.delete(fb.db.collection("presencas").doc(reg.id));
      batch.delete(fb.db.collection("contatos").doc(reg.id));
      batch.set(fb.db.collection("cancelamentos").doc(), {
        uid: uid, data: reg.data, turno: reg.turno, nome: reg.nome, turma: reg.turma,
        whatsapp: reg.whatsapp, ctr: reg.ctr || "", codigo: reg.codigo, motivo: c.motivo,
        justificativa: c.justificativa, criadoEm: fb.ts()
      });
      return batch.commit().catch(function (e) { throw traduzirErroFirebase(e); });
    },

    enviarFeedback: function (dados) {
      var tipo = limparTexto(dados.tipo) || "Sugestão";
      var msg = limparTexto(dados.mensagem);
      if (msg.length < 5) return Promise.reject(erro("Escreva uma mensagem com pelo menos 5 letras."));
      return fb.db.collection("feedbacks").add({
        tipo: tipo.slice(0, 60),
        mensagem: msg.slice(0, 500),
        nome: limparTexto(dados.nome).slice(0, 70),
        turma: limparTexto(dados.turma).toUpperCase().slice(0, 30),
        criadoEm: fb.ts()
      }).catch(function (e) { throw traduzirErroFirebase(e); });
    },

    prof: {
      logado: function () {
        var u = fb && fb.auth.currentUser;
        return !!(u && !u.isAnonymous);
      },
      entrar: function (cred) {
        return fb.auth.signInWithEmailAndPassword(String(cred.email || "").trim(), String(cred.senha || ""))
          .then(function () { /* ok */ })
          .catch(function (e) { throw traduzirErroFirebase(e); });
      },
      sair: function () { return fb.auth.signOut(); },
      observar: function (cb) {
        var hoje = window.Datas.hojeISO();
        var pres = [], cont = {}, canc = [], feeds = [];
        function emitir() {
          cb({
            reservas: pres.map(function (r) {
              var c = cont[r.id] || {};
              return Object.assign({}, r, { whatsapp: c.whatsapp || "", ctr: c.ctr || "" });
            }),
            cancelamentos: canc,
            feedbacks: feeds
          });
        }
        var db = fb.db;
        var u1 = db.collection("presencas").where("data", ">=", hoje).onSnapshot(function (s) { pres = s.docs.map(docPublico); emitir(); }, console.error);
        var u2 = db.collection("contatos").where("data", ">=", hoje).onSnapshot(function (s) {
          cont = {};
          s.docs.forEach(function (d) { cont[d.id] = d.data(); });
          emitir();
        }, console.error);
        var u3 = db.collection("cancelamentos").where("data", ">=", hoje).onSnapshot(function (s) {
          canc = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          emitir();
        }, console.error);
        var u4 = db.collection("feedbacks").onSnapshot(function (s) {
          feeds = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          emitir();
        }, console.error);
        return function () { u1(); u2(); u3(); u4(); };
      },
      marcarPresenca: function (id, valor) {
        return fb.db.collection("presencas").doc(id).update({ presente: !!valor })
          .catch(function (e) { throw traduzirErroFirebase(e); });
      },
      remover: function (reg) {
        var batch = fb.db.batch();
        batch.delete(fb.db.collection("presencas").doc(reg.id));
        batch.delete(fb.db.collection("contatos").doc(reg.id));
        return batch.commit().catch(function (e) { throw traduzirErroFirebase(e); });
      },
      removerFeedback: function (id) {
        return fb.db.collection("feedbacks").doc(id).delete()
          .catch(function (e) { throw traduzirErroFirebase(e); });
      }
    }
  };

  window.Dados = Object.assign({}, usaFirebase ? modoFirebase : modoLocal, {
    minhas: minhas,
    perfil: perfil,
    limparTexto: limparTexto,
    soDigitos: soDigitos
  });
})();
