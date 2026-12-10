/* ==========================================================
   ARENA TÉCNICA, RANKING MENSAL & BATALHA PVP 1v1 (arena.html)
   Versão Blindada (sem depender de métodos internos de armazenamento.js)
   ========================================================== */
(function () {
  "use strict";
  var C = window.INEXXA_CONFIG || {};
  var Dados = window.Dados;

  var PATENTES = [
    { min: 0, nome: "Aprendiz de Bancada", icone: "🔧" },
    { min: 150, nome: "Estagiário de Hardware", icone: "🪛" },
    { min: 350, nome: "Montador Júnior", icone: "💻" },
    { min: 650, nome: "Técnico de Manutenção", icone: "⚙️" },
    { min: 1000, nome: "Especialista em BIOS & Boot", icone: "🧬" },
    { min: 1500, nome: "Mestre do Diagnóstico", icone: "🩺" },
    { min: 2200, nome: "Engenheiro de Bancada", icone: "🚀" },
    { min: 3000, nome: "Lenda do Hardware INEXXA", icone: "👑" }
  ];

  var MODULOS = [
    {
      id: "m1", nivel: "Módulo 1 · Fundamentos", titulo: "Arquitetura, Placa-Mãe & Soquetes", xp: 100,
      desc: "Soquetes LGA vs PGA, chipset, VRM, barramentos PCIe e encaixe seguro do processador.",
      perguntas: [
        { q: "Qual componente faz a ponte de comunicação entre processador, memória RAM, SSD e placa de vídeo?", op: ["Fonte ATX", "Placa-mãe (Motherboard)", "Cooler Box", "Cabo SATA"], c: 1 },
        { q: "Em processadores AMD Ryzen AM4 (como o Ryzen 5 5600 ou 5700X), onde ficam os pinos de contato?", op: ["Na placa-mãe (LGA)", "Na base do próprio processador (PGA)", "Na memória RAM", "No cabo de 24 pinos"], c: 1 },
        { q: "Qual é a função principal do VRM (Módulo Regulador de Tensão) ao redor do soquete da CPU?", op: ["Controlar o RGB dos fans", "Converter os 12V da fonte para a tensão exata e estável que o processador precisa", "Armazenar o sistema operacional", "Aumentar a velocidade da internet"], c: 1 },
        { q: "Em qual slot da placa-mãe devemos instalar a placa de vídeo dedicada para máxima largura de banda?", op: ["PCI Express x1", "PCI Express x16 (geralmente o primeiro slot reforçado)", "Slot DDR4", "Conector USB 3.0"], c: 1 },
        { q: "Para que serve a pasta térmica aplicada entre o processador e o dissipador do cooler?", op: ["Colar o cooler para não cair", "Preencher microimperfeições e conduzir calor do processador para o dissipador", "Isolar eletricidade estática", "Lubrificar a ventoinha"], c: 1 }
      ]
    },
    {
      id: "m2", nivel: "Módulo 2 · Memória & Storage", titulo: "Memória RAM, Dual Channel & SSD NVMe", xp: 120,
      desc: "Frequências DDR4/DDR5, perfil XMP/DOCP, instalação em Dual Channel e diferença entre SATA e NVMe.",
      perguntas: [
        { q: "Para ativar o Dual Channel em uma placa-mãe com 4 slots de RAM usando 2 pentes iguais, onde devemos encaixá-los?", op: ["Nos dois primeiros slots colados (A1 e A2)", "Em slots alternados da mesma cor/canal (geralmente A2 e B2)", "Um pente DDR4 e outro DDR3", "Em qualquer slot sem travar"], c: 1 },
        { q: "O que acontece se você comprar memória RAM DDR4 de 3200 MHz e não ativar o perfil XMP / DOCP na BIOS?", op: ["O PC não liga", "Ela roda na frequência padrão básica JEDEC (geralmente 2133 MHz ou 2400 MHz)", "A memória queima por sobrecarga", "O Windows não reconhece o SSD"], c: 1 },
        { q: "Qual tipo de armazenamento atinge velocidades acima de 3.000 MB/s por usar diretamente linhas PCI Express?", op: ["HD mecânico 7200 RPM", "SSD SATA 2.5 polegadas", "SSD M.2 NVMe", "Pendrive USB 2.0"], c: 2 },
        { q: "O que significa dizer que a memória RAM é 'volátil'?", op: ["Ela esquenta muito rápido", "Todo o conteúdo armazenado nela é apagado assim que o computador é desligado", "Ela guarda fotos para sempre", "Ela funciona sem energia"], c: 1 },
        { q: "Qual ferramenta do Windows mostra em tempo real quanto de memória RAM e CPU cada programa está consumindo?", op: ["Bloco de Notas", "Gerenciador de Tarefas (Ctrl + Shift + Esc)", "Paint", "Calculadora"], c: 1 }
      ]
    },
    {
      id: "m3", nivel: "Módulo 3 · Energia", titulo: "Fontes ATX, Cabos & Painel Frontal", xp: 120,
      desc: "Pinos da placa-mãe, cabo CPU 4+4 vs PCIe 6+2, certificação 80 Plus e pinagem POWER SW.",
      perguntas: [
        { q: "Qual cabo da fonte alimenta o circuito principal da placa-mãe?", op: ["Cabo ATX de 24 pinos", "Cabo SATA de dados", "Cabo HDMI", "Cabo P2 de áudio"], c: 0 },
        { q: "Qual o erro grave ao tentar forçar um cabo PCIe (6+2 pinos) da placa de vídeo no conector de energia do processador (4+4 pinos)?", op: ["O PC fica mais rápido", "Pode causar curto-circuito e queimar a placa-mãe ou a fonte, pois as polaridades 12V e Terra são invertidas", "Ativa o modo turbo", "Nada acontece"], c: 1 },
        { q: "Nos pinos do painel frontal (F_PANEL) da placa-mãe, qual conector precisa respeitar obrigatoriamente polaridade (+ e -)?", op: ["POWER SW (botão ligar)", "RESET SW (botão reiniciar)", "POWER LED e HDD LED (luzes indicadoras)", "Nenhum deles"], c: 2 },
        { q: "O que indica o selo '80 Plus' em uma fonte de alimentação de computador?", op: ["Que a fonte tem 80 Watts", "Que a fonte entrega pelo menos 80% de eficiência energética, desperdiçando menos energia em forma de calor", "Que ela tem 80 cabos", "Que só funciona em 220V"], c: 1 },
        { q: "Antes de abrir o gabinete e tocar nas peças na bancada, qual medida de segurança é essencial?", op: ["Deixar o PC ligado na tomada", "Desligar a chave da fonte, tirar o cabo da tomada e descarregar a estática tocando na carcaça metálica", "Jogar água destilada", "Usar luvas de lã"], c: 1 }
      ]
    },
    {
      id: "m4", nivel: "Módulo 4 · Sistema & Boot", titulo: "BIOS/UEFI, Partições GPT/MBR & Formatação", xp: 150,
      desc: "Criação de pendrive bootável, Secure Boot, TPM 2.0, tabela GPT vs MBR e instalação limpa.",
      perguntas: [
        { q: "Para instalar o Windows 11 oficialmente em modo UEFI moderno, qual esquema de partição o pendrive e o SSD devem usar?", op: ["MBR (Master Boot Record)", "GPT (GUID Partition Table)", "FAT16", "EXT2"], c: 1 },
        { q: "Qual programa gratuito é amplamente utilizado na bancada para gravar uma ISO do Windows em um pendrive bootável?", op: ["Rufus ou Media Creation Tool", "WinRAR", "VLC Player", "Audacity"], c: 0 },
        { q: "Quando ligamos o PC com o pendrive bootável conectado e ele vai direto para o Windows antigo sem abrir a instalação, o que devemos ajustar?", op: ["Trocar o monitor", "Entrar na BIOS/UEFI (Del/F2) ou Boot Menu (F8/F11/F12) e colocar o pendrive como 1ª opção de boot", "Trocar a pasta térmica", "Desconectar o mouse"], c: 1 },
        { q: "Para que serve a bateria moeda CR2032 encaixada na placa-mãe?", op: ["Alimentar a placa de vídeo", "Manter o relógio do sistema e as configurações salvas da BIOS/CMOS quando o PC está fora da tomada", "Fazer o cooler girar", "Carregar o celular"], c: 1 },
        { q: "O que significa fazer um 'Clear CMOS' na placa-mãe?", op: ["Apagar todos os jogos do HD", "Resetar as configurações da BIOS para o padrão de fábrica (útil quando uma configuração errada impede o PC de dar vídeo)", "Formatar o pendrive", "Limpar a tela"], c: 1 }
      ]
    },
    {
      id: "m5", nivel: "Módulo 5 · Diagnóstico", titulo: "Bancada: O PC Não Liga ou Não Dá Vídeo", xp: 180,
      desc: "Interpretação de bipes POST, debug LEDs, superaquecimento, tela azul e testes de bancada.",
      perguntas: [
        { q: "O PC liga, os coolers giram, mas não aparece imagem no monitor e a placa-mãe emite bipes contínuos/curtos de erro de memória. Qual o primeiro teste na bancada?", op: ["Formatar o SSD", "Desligar o PC, retirar os pentes de RAM, limpar os contatos dourados e testar um pente por vez", "Trocar a fonte imediatamente", "Reinstalar o Windows"], c: 1 },
        { q: "O aluno montou um PC com Ryzen 7 5700X (sem vídeo integrado) e uma RTX 4060, mas ligou o cabo HDMI na saída da placa-mãe. O que vai acontecer?", op: ["Vai dar vídeo normalmente", "Não vai dar vídeo, pois o cabo deve ser ligado diretamente nas saídas da placa de vídeo (GPU)", "Vai queimar o monitor", "Vai abrir a BIOS em preto e branco"], c: 1 },
        { q: "O computador liga, entra no Windows, mas após 2 minutos de uso pesado desliga sozinho repentinamente. Qual a causa mais provável?", op: ["Falta de espaço no HD", "Superaquecimento do processador (cooler mal encaixado, plástico protetor não removido ou sem pasta térmica)", "Teclado com defeito", "Cabo de rede desconectado"], c: 1 },
        { q: "Você aperta o botão Power do gabinete e absolutamente nada acontece (nem LED, nem cooler gira). Qual ordem lógica de teste?", op: ["Trocar o processador primeiro", "Verificar cabo de força, chave traseira da fonte (I/O), tomada, conector 24 pinos e testar ligar fechando curto nos pinos PWR_SW com a chave", "Formatar o pendrive", "Trocar o cabo HDMI"], c: 1 },
        { q: "O que são os 'EZ Debug LEDs' presentes nas placas-mãe modernas?", op: ["Luzes decorativas gamer", "4 LEDs (CPU, DRAM, VGA, BOOT) que acendem indicando exatamente qual peça travou a inicialização", "Sensores de internet", "Indicadores de volume"], c: 1 }
      ]
    },
    {
      id: "m6", nivel: "Módulo 6 · Especialista", titulo: "Performance, Fluxo de Ar & Redes", xp: 200,
      desc: "Airflow positivo, Resizable BAR, gargalo (bottleneck), cabos de rede RJ45 e otimização.",
      perguntas: [
        { q: "Qual é o fluxo de ar (Airflow) ideal em um gabinete padrão ATX?", op: ["Todos os fans jogando ar para dentro", "Fans frontais/inferiores puxando ar frio para dentro e fans traseiro/superior jogando ar quente para fora", "Todos os fans jogando ar para fora", "Desligar todos os fans para economizar energia"], c: 1 },
        { q: "O que é 'gargalo' (bottleneck) em um computador?", op: ["Um vírus de internet", "Quando um componente muito fraco limita o desempenho máximo de outro componente muito forte (ex: CPU antiga segurando uma GPU potente)", "Falta de cabos SATA", "Monitor desligado"], c: 1 },
        { q: "Qual recurso ativado na BIOS permite que o processador acesse toda a memória VRAM da placa de vídeo de uma vez, aumentando FPS em jogos?", op: ["Modo Avião", "Resizable BAR (Smart Access Memory)", "Wake on LAN", "NumLock"], c: 1 },
        { q: "Qual tipo de cabo de rede garante conexão mais estável, menor latência (ping) e suporte a 1 Gbps na bancada?", op: ["Cabo coaxial antigo", "Cabo par trançado Cat5e ou Cat6 com conector RJ45", "Cabo VGA", "Cabo P2"], c: 1 },
        { q: "Após formatar um PC do zero, qual é o passo obrigatório para que a placa de vídeo e o som funcionem com desempenho total?", op: ["Instalar os drivers oficiais (chipset, placa de vídeo NVIDIA/AMD, áudio e rede)", "Mudar o papel de parede", "Aumentar o brilho do monitor", "Instalar apenas o WinRAR"], c: 0 }
      ]
    }
  ];

  /* ---------- filtro de nomes impróprios ---------- */
  var BLOQUEADOS = /(porra|caralho|puta|merda|bosta|foda|fuder|cuzao|cuzão|viado|arrombado|piranha|buceta|pinto|rola|pau\b|xereca|hitler|nazis)/i;
  function validarNomeJogador(nome, turma) {
    var n = String(nome || "").trim().replace(/\s+/g, " ");
    var t = String(turma || "").trim().replace(/\s+/g, " ");
    if (n.length < 4 || n.indexOf(" ") === -1) {
      return "Informe seu nome e sobrenome (igual ao do agendamento).";
    }
    if (t.length < 2) {
      return "Informe a sua turma (ex.: TQ3).";
    }
    if (BLOQUEADOS.test(n) || BLOQUEADOS.test(t) || /^(teste|admin|professor|anonimo|anônimo|asdf|1234)/i.test(n)) {
      return "Use seu nome real da chamada. Nomes impróprios ou de teste não são permitidos.";
    }
    return "";
  }

  /* ---------- estado do jogador ---------- */
  var CHAVE_ARENA = "inexxa.arena.v1";
  var db = null;
  var uid = null;
  var unsubPvp = null;
  var timerPvp = null;
  var listenerVisibilidade = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* Lê dados salvos pelo agendamento direto do localStorage com segurança total */
  function dadosDoAgendamento() {
    var nome = "";
    var turma = "";
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k === CHAVE_ARENA || k.indexOf("inexxa") === -1) continue;
        var val = JSON.parse(localStorage.getItem(k));
        if (val && typeof val === "object") {
          if (Array.isArray(val) && val.length) {
            var ult = val[val.length - 1];
            if (ult && ult.nome) nome = ult.nome;
            if (ult && ult.turma) turma = ult.turma;
          } else {
            if (val.nome) nome = val.nome;
            if (val.turma) turma = val.turma;
          }
        }
      }
    } catch (e) { /* ignora erro de parse */ }
    return {
      nome: nome,
      turma: turma,
      temAgendamento: !!(nome && turma)
    };
  }

  function lerEstado() {
    var ag = dadosDoAgendamento();
    var salvo = {};
    try { salvo = JSON.parse(localStorage.getItem(CHAVE_ARENA)) || {}; } catch (e) { /* ignora */ }
    return {
      nome: salvo.nome || ag.nome || "",
      turma: salvo.turma || ag.turma || "",
      xp: Number(salvo.xp || 0),
      concluidos: salvo.concluidos || {}
    };
  }

  function salvarEstado(st) {
    try { localStorage.setItem(CHAVE_ARENA, JSON.stringify(st)); } catch (e) { /* ignora */ }
    sincronizarRanking(st);
    renderPerfil();
  }

  function patenteAtual(xp) {
    var atual = PATENTES[0];
    var prox = null;
    for (var i = 0; i < PATENTES.length; i++) {
      if (xp >= PATENTES[i].min) {
        atual = PATENTES[i];
        prox = PATENTES[i + 1] || null;
      }
    }
    return { atual: atual, prox: prox };
  }

  function mesAtualKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }

  function sincronizarRanking(st) {
    if (!db || !uid || !st.nome || st.xp <= 0) return;
    var mes = mesAtualKey();
    var docId = mes + "_" + uid;
    var pat = patenteAtual(st.xp).atual;
    db.collection("ranking").doc(docId).set({
      mes: mes,
      uid: uid,
      nome: st.nome,
      turma: st.turma || "INEXXA",
      xp: Math.round(st.xp),
      patente: pat.icone + " " + pat.nome,
      atualizadoEm: window.firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).catch(console.error);
  }

  function renderPerfil() {
    var st = lerEstado();
    var info = patenteAtual(st.xp);
    if ($("perfil-patente")) $("perfil-patente").textContent = info.atual.icone + " " + info.atual.nome;
    if ($("perfil-nome")) $("perfil-nome").textContent = st.nome || "Clique em 'Editar nome' para entrar no Ranking";
    if ($("perfil-turma")) $("perfil-turma").textContent = st.turma ? "(" + st.turma + ")" : "";

    if (info.prox) {
      var faixa = info.prox.min - info.atual.min;
      var prog = Math.min(100, Math.round(((st.xp - info.atual.min) / faixa) * 100));
      if ($("perfil-barra")) $("perfil-barra").style.width = prog + "%";
      if ($("perfil-xp-texto")) $("perfil-xp-texto").textContent = st.xp + " XP · Faltam " + (info.prox.min - st.xp) + " XP para " + info.prox.nome;
    } else {
      if ($("perfil-barra")) $("perfil-barra").style.width = "100%";
      if ($("perfil-xp-texto")) $("perfil-xp-texto").textContent = st.xp + " XP · Patente Máxima Alcançada!";
    }
    renderPatentes();
  }

  function abrirModalJogador() {
    var st = lerEstado();
    var ag = dadosDoAgendamento();
    $("jog-nome").value = st.nome || ag.nome || "";
    $("jog-turma").value = st.turma || ag.turma || "";
    var avisoVinc = $("jog-vinculo-aviso");
    if (avisoVinc) {
      if (ag.temAgendamento) {
        avisoVinc.textContent = "✓ Dados puxados automaticamente do seu agendamento.";
        avisoVinc.hidden = false;
      } else {
        avisoVinc.hidden = true;
      }
    }
    if ($("aviso-jogador")) $("aviso-jogador").hidden = true;
    var dlg = $("dlg-jogador");
    if (dlg && typeof dlg.showModal === "function") dlg.showModal();
  }

  function exigirPerfil(cb) {
    var st = lerEstado();
    if (st.nome && st.turma && !validarNomeJogador(st.nome, st.turma)) return cb(st);
    abrirModalJogador();
  }

  /* ---------- MÓDULOS DE TREINO ---------- */
  function renderModulos() {
    var st = lerEstado();
    var grid = $("lista-modulos");
    if (!grid) return;
    grid.innerHTML = "";
    MODULOS.forEach(function (m) {
      var feito = !!st.concluidos[m.id];
      var card = el("article", "modulo-card" + (feito ? " is-concluido" : ""));
      var topo = el("div");
      topo.appendChild(el("span", "modulo-tag", m.nivel + " · +" + m.xp + " XP"));
      var h3 = el("h3", null, (feito ? "✅ " : "") + m.titulo);
      h3.style.margin = ".35rem 0";
      topo.appendChild(h3);
      var p = el("p", null, m.desc);
      p.style.cssText = "margin:0;font-size:.9rem;opacity:.82;";
      topo.appendChild(p);
      card.appendChild(topo);

      var btn = el("button", feito ? "botao botao--contorno botao--pequeno" : "botao botao--principal botao--pequeno",
        feito ? "Refazer módulo (treino)" : "Iniciar desafio (+" + m.xp + " XP)");
      btn.type = "button";
      btn.addEventListener("click", function () {
        exigirPerfil(function () { iniciarModulo(m); });
      });
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function iniciarModulo(mod) {
    $("lista-modulos").hidden = true;
    var box = $("box-quiz");
    box.hidden = false;
    var idx = 0;
    var acertos = 0;

    function desenhar() {
      box.innerHTML = "";
      if (idx >= mod.perguntas.length) {
        var passou = acertos >= 4;
        var st = lerEstado();
        var ganhouXp = 0;
        if (passou && !st.concluidos[mod.id]) {
          st.concluidos[mod.id] = true;
          st.xp += mod.xp;
          ganhouXp = mod.xp;
          salvarEstado(st);
        } else if (passou) {
          ganhouXp = 10;
          st.xp += 10;
          salvarEstado(st);
        }
        box.appendChild(el("span", "modulo-tag", mod.titulo));
        box.appendChild(el("h2", null, passou ? "🎉 Módulo Concluído!" : "Quase lá! Tente novamente"));
        box.appendChild(el("p", null, "Você acertou " + acertos + " de " + mod.perguntas.length + " questões." +
          (ganhouXp ? " Você ganhou +" + ganhouXp + " XP!" : " Acerte pelo menos 4 de 5 para conquistar o XP do módulo.")));
        var btnVoltar = el("button", "botao botao--principal", "Voltar aos módulos");
        btnVoltar.type = "button";
        btnVoltar.addEventListener("click", function () {
          box.hidden = true;
          $("lista-modulos").hidden = false;
          renderModulos();
        });
        box.appendChild(btnVoltar);
        return;
      }

      var item = mod.perguntas[idx];
      box.appendChild(el("span", "modulo-tag", mod.titulo + " · Questão " + (idx + 1) + "/" + mod.perguntas.length));
      var h3 = el("h3", null, item.q);
      h3.style.margin = ".6rem 0 1.2rem";
      box.appendChild(h3);

      var travado = false;
      item.op.forEach(function (textoOp, i) {
        var b = el("button", "opcao-btn", textoOp);
        b.type = "button";
        b.addEventListener("click", function () {
          if (travado) return;
          travado = true;
          if (i === item.c) {
            b.classList.add("is-certa");
            acertos++;
          } else {
            b.classList.add("is-errada");
            box.querySelectorAll(".opcao-btn")[item.c].classList.add("is-certa");
          }
          setTimeout(function () { idx++; desenhar(); }, 950);
        });
        box.appendChild(b);
      });
    }
    desenhar();
  }

  /* ==========================================================
     BATALHA PVP 1v1 — CORRIDA 20 QUESTÕES + BARRAS + TIMER 90s + ANTI-CHEAT
     ========================================================== */
  var TOTAL_QUESTOES_PVP = 20;
  var TEMPO_GLOBAL_PVP = 90;

  function codigoSala() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var s = "";
    for (var i = 0; i < 5; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }

  function sortearPerguntasDeTodosQuizzes() {
    var todas = [];
    MODULOS.forEach(function (m) {
      m.perguntas.forEach(function (p) {
        todas.push({
          q: p.q,
          op: p.op.slice(),
          c: p.c,
          modulo: m.nivel
        });
      });
    });
    for (var i = todas.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = todas[i]; todas[i] = todas[j]; todas[j] = tmp;
    }
    return todas.slice(0, TOTAL_QUESTOES_PVP);
  }

  function embaralharOpcoesLocal(qObj) {
    var lista = qObj.op.map(function (texto, idx) {
      return { texto: texto, correta: idx === qObj.c };
    });
    for (var i = lista.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = lista[i]; lista[i] = lista[j]; lista[j] = tmp;
    }
    return lista;
  }

  function limparControlesPvp() {
    if (unsubPvp) { unsubPvp(); unsubPvp = null; }
    clearInterval(timerPvp);
    timerPvp = null;
    if (listenerVisibilidade) {
      document.removeEventListener("visibilitychange", listenerVisibilidade);
      listenerVisibilidade = null;
    }
  }

  function conectarFirebase(cb) {
    if (db && uid) return cb();
    var prom = (Dados && typeof Dados.iniciar === "function") ? Dados.iniciar() : Promise.resolve();
    prom.then(function () {
      if (window.firebase && window.firebase.apps && window.firebase.apps.length) {
        db = window.firebase.firestore();
        var auth = window.firebase.auth();
        if (auth.currentUser) {
          uid = auth.currentUser.uid;
          return cb();
        }
        return auth.signInAnonymously().then(function (cred) {
          uid = cred.user.uid;
          cb();
        });
      }
      toast("Firebase não conectado. Verifique js/config.js.");
    }).catch(function (err) {
      console.error(err);
      toast("Erro ao conectar ao servidor.");
    });
  }

  function criarSalaPvp(st) {
    conectarFirebase(function () {
      var code = codigoSala();
      var perguntas = sortearPerguntasDeTodosQuizzes();
      var ref = db.collection("batalhas").doc(code);
      ref.set({
        status: "esperando",
        perguntas: perguntas,
        inicioTs: null,
        p1: { uid: uid, nome: st.nome, turma: st.turma, idx: 0, acertos: 0, pontos: 0, terminouEm: 0 },
        p2: null,
        criadoEm: window.firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        entrarNaEscutaSala(code, "p1");
      }).catch(function (err) {
        console.error(err);
        toast("Não foi possível criar a sala.");
      });
    });
  }

  function entrarSalaPvp(st, code) {
    conectarFirebase(function () {
      code = String(code || "").trim().toUpperCase();
      if (code.length < 4) return toast("Digite o código de 5 letras da sala.");
      var ref = db.collection("batalhas").doc(code);
      ref.get().then(function (snap) {
        if (!snap.exists) return toast("Sala não encontrada. Confira o código.");
        var d = snap.data();
        if (d.p1 && d.p1.uid === uid) {
          return toast("Você não pode duelar contra si mesmo no mesmo navegador!");
        }
        if (d.p2 && d.p2.uid === uid) return entrarNaEscutaSala(code, "p2");
        if (d.status !== "esperando" || d.p2) return toast("Esta sala já está cheia ou encerrada.");

        return ref.update({
          status: "jogando",
          inicioTs: Date.now(),
          p2: { uid: uid, nome: st.nome, turma: st.turma, idx: 0, acertos: 0, pontos: 0, terminouEm: 0 }
        }).then(function () {
          entrarNaEscutaSala(code, "p2");
        });
      }).catch(function (err) {
        console.error(err);
        toast("Erro ao entrar na sala.");
      });
    });
  }

  function entrarNaEscutaSala(code, meuLado) {
    limparControlesPvp();
    $("pvp-lobby").hidden = true;
    var arena = $("pvp-arena");
    arena.hidden = false;

    var ladoAdv = meuLado === "p1" ? "p2" : "p1";
    var minhaQuestaoRenderizada = -1;
    var recompensaDada = false;
    var penalidadesAba = 0;
    var inicioLocal = 0;

    listenerVisibilidade = function () {
      if (document.hidden && inicioLocal > 0 && !recompensaDada) {
        penalidadesAba++;
        toast("⚠️ Anti-cola: Não saia da aba durante o duelo! (-50 pts)");
      }
    };
    document.addEventListener("visibilitychange", listenerVisibilidade);

    unsubPvp = db.collection("batalhas").doc(code).onSnapshot(function (snap) {
      if (!snap.exists) {
        limparControlesPvp();
        arena.hidden = true;
        $("pvp-lobby").hidden = false;
        toast("A sala foi cancelada.");
        return;
      }

      var d = snap.data();
      var eu = d[meuLado];
      var adv = d[ladoAdv];
      var totalQ = (d.perguntas && d.perguntas.length) || TOTAL_QUESTOES_PVP;

      if (d.status === "esperando" || !adv) {
        arena.innerHTML = "";
        arena.appendChild(el("span", "modulo-tag", "Sala Aberta · Aguardando Oponente"));
        var h2 = el("h2", null, "Código: " + code);
        h2.style.cssText = "font-size:2.1rem;letter-spacing:.14em;color:var(--amarelo,#f5c518);margin:.5rem 0;";
        arena.appendChild(h2);
        arena.appendChild(el("p", null, "Passe este código para seu colega entrar. Assim que ele conectar, o nome dele aparece aqui e a corrida de 20 questões começa na hora!"));

        var btnSair = el("button", "botao botao--contorno botao--pequeno", "Cancelar sala");
        btnSair.type = "button";
        btnSair.addEventListener("click", function () {
          limparControlesPvp();
          db.collection("batalhas").doc(code).delete();
          arena.hidden = true;
          $("pvp-lobby").hidden = false;
        });
        arena.appendChild(btnSair);
        return;
      }

      if (!inicioLocal) {
        inicioLocal = Date.now();
        toast("⚔️ Oponente conectado: " + adv.nome + "! Valendo!");
        timerPvp = setInterval(function () {
          var decorrido = Math.floor((Date.now() - inicioLocal) / 1000);
          var restante = Math.max(0, TEMPO_GLOBAL_PVP - decorrido);
          var elCron = $("pvp-cron");
          if (elCron) {
            elCron.textContent = restante + "s";
            if (restante <= 15) elCron.style.color = "#ef4444";
          }
          if (restante <= 0) {
            clearInterval(timerPvp);
            if (eu.idx < totalQ) {
              var updFim = {};
              updFim[meuLado + ".idx"] = totalQ;
              updFim[meuLado + ".terminouEm"] = Date.now();
              db.collection("batalhas").doc(code).update(updFim).catch(console.error);
            }
          }
        }, 500);
      }

      function atualizarBarras(pEu, pAdv) {
        var bEu = $("barra-eu");
        var bAdv = $("barra-adv");
        var txtEu = $("prog-eu-txt");
        var txtAdv = $("prog-adv-txt");
        if (bEu) bEu.style.width = Math.min(100, Math.round((pEu.idx / totalQ) * 100)) + "%";
        if (bAdv) bAdv.style.width = Math.min(100, Math.round((pAdv.idx / totalQ) * 100)) + "%";
        if (txtEu) txtEu.textContent = pEu.idx + "/" + totalQ + " (" + pEu.acertos + " acertos)";
        if (txtAdv) txtAdv.textContent = pAdv.idx + "/" + totalQ + " (" + pAdv.acertos + " acertos)";
      }

      var ambosTerminaram = eu.idx >= totalQ && adv.idx >= totalQ;
      if (ambosTerminaram) {
        limparControlesPvp();

        var meusPtsFinal = Math.max(0, eu.pontos - (penalidadesAba * 50));
        var advPtsFinal = adv.pontos;

        var ganhei = meusPtsFinal > advPtsFinal;
        var empate = meusPtsFinal === advPtsFinal;
        var xpGanho = ganhei ? 50 : (empate ? 25 : 10);

        if (!recompensaDada) {
          recompensaDada = true;
          var st = lerEstado();
          st.xp += xpGanho;
          salvarEstado(st);
        }

        arena.innerHTML = "";
        arena.appendChild(el("span", "modulo-tag", "Resultado do Duelo 1v1 · 20 Questões"));
        arena.appendChild(el("h2", null, ganhei ? "🏆 Vitória na Bancada! (+" + xpGanho + " XP)" :
          (empate ? "🤝 Empate Técnico! (+" + xpGanho + " XP)" : "💪 Bom Duelo! (+" + xpGanho + " XP)")));

        var resumo = el("div", null, "");
        resumo.style.cssText = "background:rgba(0,0,0,.3);padding:1rem;border-radius:12px;margin:1rem 0;line-height:1.6;";
        resumo.innerHTML =
          "<div><strong>" + eu.nome + " (" + (eu.turma || "") + "):</strong> " + eu.acertos + "/" + totalQ + " acertos · <strong>" + meusPtsFinal + " pts</strong></div>" +
          "<div><strong>" + adv.nome + " (" + (adv.turma || "") + "):</strong> " + adv.acertos + "/" + totalQ + " acertos · <strong>" + advPtsFinal + " pts</strong></div>" +
          (penalidadesAba > 0 ? "<div style='color:#ef4444;font-size:.85rem;margin-top:.4rem;'>Penalidade anti-cola aplicada: -" + (penalidadesAba * 50) + " pts</div>" : "");
        arena.appendChild(resumo);

        var btnNovo = el("button", "botao botao--principal", "Voltar ao Lobby");
        btnNovo.type = "button";
        btnNovo.addEventListener("click", function () {
          arena.hidden = true;
          $("pvp-lobby").hidden = false;
        });
        arena.appendChild(btnNovo);
        return;
      }

      if (eu.idx >= totalQ) {
        if (minhaQuestaoRenderizada !== 999) {
          minhaQuestaoRenderizada = 999;
          arena.innerHTML = "";
          arena.appendChild(el("span", "modulo-tag", "Você completou as " + totalQ + " perguntas!"));
          arena.appendChild(el("h2", null, "🏁 Linha de chegada cruzada!"));
          arena.appendChild(el("p", null, "Aguardando " + adv.nome + " terminar ou o cronômetro encerrar para calcular o vencedor..."));

          var boxBarras = el("div");
          boxBarras.style.marginTop = "1rem";
          boxBarras.innerHTML =
            "<div style='margin-bottom:.75rem;'><div style='display:flex;justify-content:space-between;font-size:.88rem;'><strong>" + eu.nome + " (Você)</strong><span id='prog-eu-txt'></span></div><div class='xp-barra'><span id='barra-eu' style='width:100%'></span></div></div>" +
            "<div><div style='display:flex;justify-content:space-between;font-size:.88rem;'><strong>" + adv.nome + "</strong><span id='prog-adv-txt'></span></div><div class='xp-barra'><span id='barra-adv' style='width:0%;background:#ef4444;'></span></div></div>";
          arena.appendChild(boxBarras);
        }
        atualizarBarras(eu, adv);
        return;
      }

      if (minhaQuestaoRenderizada === eu.idx) {
        atualizarBarras(eu, adv);
        return;
      }
      minhaQuestaoRenderizada = eu.idx;

      var qObj = d.perguntas[eu.idx];
      var opcoesEmbaralhadas = embaralharOpcoesLocal(qObj);
      var decorridoAtual = Math.floor((Date.now() - inicioLocal) / 1000);
      var restanteAtual = Math.max(0, TEMPO_GLOBAL_PVP - decorridoAtual);

      arena.innerHTML = "";

      var topoCorrida = el("div");
      topoCorrida.style.cssText = "background:rgba(0,0,0,.35);padding:1rem;border-radius:12px;margin-bottom:1.25rem;";
      topoCorrida.innerHTML =
        "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem;'>" +
          "<span style='font-size:.85rem;font-weight:700;opacity:.85;'>⚔️ CORRIDA AO VIVO · " + totalQ + " QUESTÕES</span>" +
          "<span class='pvp-timer' id='pvp-cron'>" + restanteAtual + "s</span>" +
        "</div>" +
        "<div style='margin-bottom:.6rem;'>" +
          "<div style='display:flex;justify-content:space-between;font-size:.85rem;'><strong>🟢 " + eu.nome + " (" + (eu.turma || "") + ")</strong><span id='prog-eu-txt'></span></div>" +
          "<div class='xp-barra'><span id='barra-eu' style='width:0%'></span></div>" +
        "</div>" +
        "<div>" +
          "<div style='display:flex;justify-content:space-between;font-size:.85rem;'><strong>🔴 " + adv.nome + " (" + (adv.turma || "") + ")</strong><span id='prog-adv-txt'></span></div>" +
          "<div class='xp-barra'><span id='barra-adv' style='width:0%;background:linear-gradient(90deg,#f97316,#ef4444);'></span></div>" +
        "</div>";
      arena.appendChild(topoCorrida);
      atualizarBarras(eu, adv);

      arena.appendChild(el("span", "modulo-tag", "Questão " + (eu.idx + 1) + " de " + totalQ + (qObj.modulo ? " · " + qObj.modulo : "")));
      var h3 = el("h3", null, qObj.q);
      h3.style.margin = ".5rem 0 1.1rem";
      arena.appendChild(h3);

      var clicado = false;
      opcoesEmbaralhadas.forEach(function (opItem) {
        var b = el("button", "opcao-btn", opItem.texto);
        b.type = "button";
        b.addEventListener("click", function () {
          if (clicado) return;
          clicado = true;

          var btns = arena.querySelectorAll(".opcao-btn");
          btns.forEach(function (btnEl) { btnEl.disabled = true; });
          b.classList.add(opItem.correta ? "is-certa" : "is-errada");

          var proxIdx = eu.idx + 1;
          var novosAcertos = eu.acertos + (opItem.correta ? 1 : 0);
          var ganhoPts = opItem.correta ? 100 : 0;
          var terminouAgora = proxIdx >= totalQ;
          var bonusVelocidade = (terminouAgora && adv.idx < totalQ) ? 250 : 0;

          var upd = {};
          upd[meuLado + ".idx"] = proxIdx;
          upd[meuLado + ".acertos"] = novosAcertos;
          upd[meuLado + ".pontos"] = eu.pontos + ganhoPts + bonusVelocidade;
          if (terminouAgora) upd[meuLado + ".terminouEm"] = Date.now();

          setTimeout(function () {
            db.collection("batalhas").doc(code).update(upd).catch(console.error);
          }, 260);
        });
        arena.appendChild(b);
      });
    }, function (err) {
      console.error(err);
      toast("Erro ao sincronizar duelo.");
    });
  }

  /* ---------- RANKING MENSAL ---------- */
  function observarRanking() {
    if (!db) return;
    var mes = mesAtualKey();
    if ($("ranking-mes-label")) {
      $("ranking-mes-label").textContent = "Temporada " + mes.split("-").reverse().join("/") + " · Top 15 da INEXXA";
    }
    db.collection("ranking").where("mes", "==", mes).onSnapshot(function (snap) {
      var lista = snap.docs.map(function (d) { return d.data(); })
        .sort(function (a, b) { return b.xp - a.xp; })
        .slice(0, 15);

      var box = $("lista-ranking");
      if (!box) return;
      box.innerHTML = "";
      if (!lista.length) {
        box.appendChild(el("p", "vazio", "Ninguém pontuou neste mês ainda. Complete um módulo para estrear o pódio!"));
        return;
      }
      lista.forEach(function (item, idx) {
        var pos = idx + 1;
        var medalha = pos === 1 ? "🥇" : (pos === 2 ? "🥈" : (pos === 3 ? "🥉" : "#" + pos));
        var row = el("div", "rank-item" + (pos <= 3 ? " top" + pos : ""));
        var colPos = el("strong", null, medalha);
        colPos.style.fontSize = pos <= 3 ? "1.35rem" : "1rem";
        row.appendChild(colPos);

        var colInfo = el("div");
        var tit = el("strong", null, item.nome + (item.uid === uid ? " (Você)" : ""));
        colInfo.appendChild(tit);
        var sub = el("div", null, (item.turma || "") + " · " + (item.patente || ""));
        sub.style.cssText = "font-size:.83rem;opacity:.8;";
        colInfo.appendChild(sub);
        row.appendChild(colInfo);

        var colXp = el("strong", null, item.xp + " XP");
        colXp.style.color = "var(--amarelo,#f5c518)";
        row.appendChild(colXp);

        box.appendChild(row);
      });
    }, console.error);
  }

  /* ---------- PATENTES ---------- */
  function renderPatentes() {
    var st = lerEstado();
    var info = patenteAtual(st.xp).atual;
    var box = $("lista-patentes");
    if (!box) return;
    box.innerHTML = "";
    PATENTES.forEach(function (p) {
      var card = el("div", "patente-item" + (p.nome === info.nome ? " is-atual" : ""));
      card.appendChild(el("strong", null, p.icone + " " + p.nome));
      var sub = el("p", null, "A partir de " + p.min + " XP");
      sub.style.cssText = "margin:.25rem 0 0;font-size:.85rem;opacity:.8;";
      card.appendChild(sub);
      box.appendChild(card);
    });
  }

  /* ---------- NAVEGAÇÃO E INÍCIO ---------- */
  function trocarAba(tab) {
    document.querySelectorAll(".arena-aba").forEach(function (b) {
      b.classList.toggle("is-ativa", b.getAttribute("data-tab") === tab);
    });
    ["modulos", "pvp", "ranking", "patentes"].forEach(function (id) {
      var sec = $("sec-" + id);
      if (sec) sec.hidden = id !== tab;
    });
  }

  function iniciar() {
    document.querySelectorAll(".arena-aba").forEach(function (b) {
      b.addEventListener("click", function () { trocarAba(b.getAttribute("data-tab")); });
    });

    if ($("btn-editar-jogador")) {
      $("btn-editar-jogador").addEventListener("click", abrirModalJogador);
    }

    if ($("jog-cancelar")) {
      $("jog-cancelar").addEventListener("click", function () {
        var dlg = $("dlg-jogador");
        if (dlg && typeof dlg.close === "function") dlg.close();
      });
    }

    if ($("form-jogador")) {
      $("form-jogador").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var nomeLimpo = $("jog-nome").value.trim().replace(/\s+/g, " ");
        var turmaLimpa = $("jog-turma").value.trim().toUpperCase();
        var erro = validarNomeJogador(nomeLimpo, turmaLimpa);
        var caixaErro = $("aviso-jogador");
        if (erro) {
          if (caixaErro) {
            caixaErro.textContent = erro;
            caixaErro.hidden = false;
          }
          return;
        }
        if (caixaErro) caixaErro.hidden = true;
        var st = lerEstado();
        st.nome = nomeLimpo;
        st.turma = turmaLimpa;
        salvarEstado(st);
        var dlg = $("dlg-jogador");
        if (dlg && typeof dlg.close === "function") dlg.close();
        toast("Perfil atualizado!");
      });
    }

    if ($("btn-criar-sala")) {
      $("btn-criar-sala").addEventListener("click", function () {
        exigirPerfil(function (st) { criarSalaPvp(st); });
      });
    }

    if ($("btn-entrar-sala")) {
      $("btn-entrar-sala").addEventListener("click", function () {
        exigirPerfil(function (st) { entrarSalaPvp(st, $("input-codigo-sala").value); });
      });
    }

    renderPerfil();
    renderModulos();

    conectarFirebase(function () {
      observarRanking();
      sincronizarRanking(lerEstado());
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
