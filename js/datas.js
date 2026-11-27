/* ==========================================================
   DATAS: só sextas-feiras
   Tudo em horário local do navegador.
   ========================================================== */
(function () {
  "use strict";
  var C = window.INEXXA_CONFIG;

  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun",
    "jul", "ago", "set", "out", "nov", "dez"];

  function pad(n) { return String(n).padStart(2, "0"); }

  function paraISO(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  // Meio-dia evita problemas de horário de verão ao somar dias.
  function deISO(iso) {
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  }

  function ehSexta(iso) {
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && deISO(iso).getDay() === 5;
  }

  function hojeISO() { return paraISO(new Date()); }

  function minutosDe(hhmm) {
    var p = hhmm.split(":").map(Number);
    return p[0] * 60 + p[1];
  }

  // "09:00" -> "9h" | "09:30" -> "9h30"
  function hora(txt) {
    var p = txt.split(":");
    return Number(p[0]) + "h" + (p[1] === "00" ? "" : p[1]);
  }

  function faixa(turno) {
    return hora(turno.inicio) + " às " + hora(turno.fim);
  }

  function turnoPorId(id) {
    return C.turnos.filter(function (t) { return t.id === id; })[0] || null;
  }

  // O turno já acabou? (dia passado, ou hoje depois do horário final)
  function turnoEncerrado(iso, turno) {
    var hoje = hojeISO();
    if (iso < hoje) return true;
    if (iso > hoje) return false;
    var agora = new Date();
    return agora.getHours() * 60 + agora.getMinutes() >= minutosDe(turno.fim);
  }

  function temTurnoAberto(iso) {
    return C.turnos.some(function (t) { return !turnoEncerrado(iso, t); });
  }

  // As próximas sextas, já com o motivo quando a data está bloqueada.
  function proximasSextas() {
    var lista = [];
    var d = new Date();
    d.setHours(12, 0, 0, 0);

    if (C.inicioCurso && /^\d{4}-\d{2}-\d{2}$/.test(C.inicioCurso)) {
      var inicio = deISO(C.inicioCurso);
      if (inicio > d) d = inicio;
    }
    while (d.getDay() !== 5) d.setDate(d.getDate() + 1);

    var guarda = 0;
    while (lista.length < C.sextasVisiveis && guarda < 120) {
      var iso = paraISO(d);
      var bloqueio = C.datasBloqueadas && C.datasBloqueadas[iso];
      if (bloqueio) {
        lista.push({ data: iso, bloqueada: true, motivo: bloqueio });
      } else if (temTurnoAberto(iso)) {
        lista.push({ data: iso, bloqueada: false });
      }
      d.setDate(d.getDate() + 7);
      guarda++;
    }
    return lista;
  }

  function partes(iso) {
    var d = deISO(iso);
    return {
      dia: pad(d.getDate()),
      mes: pad(d.getMonth() + 1),
      mesNome: MESES[d.getMonth()],
      mesCurto: MESES_CURTOS[d.getMonth()],
      ano: d.getFullYear()
    };
  }

  function formatarCurta(iso) {
    var p = partes(iso);
    return p.dia + "/" + p.mes;
  }

  function formatarLonga(iso) {
    var p = partes(iso);
    return "sexta-feira, " + Number(p.dia) + " de " + p.mesNome + " de " + p.ano;
  }

  function formatarBR(iso) {
    var p = partes(iso);
    return p.dia + "/" + p.mes + "/" + p.ano;
  }

  window.Datas = {
    paraISO: paraISO, deISO: deISO, hojeISO: hojeISO, ehSexta: ehSexta,
    hora: hora, faixa: faixa, turnoPorId: turnoPorId,
    turnoEncerrado: turnoEncerrado, temTurnoAberto: temTurnoAberto,
    proximasSextas: proximasSextas, partes: partes,
    formatarCurta: formatarCurta, formatarLonga: formatarLonga, formatarBR: formatarBR
  };
})();
