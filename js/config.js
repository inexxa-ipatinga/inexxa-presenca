/* ==========================================================
   CONFIGURAÇÕES DO SITE
   Quase tudo que você vai querer mudar está neste arquivo.
   ========================================================== */
window.INEXXA_CONFIG = {
  escola: "INEXXA",
  subtitulo: "Ensino de Educação Profissional",
  curso: "Manutenção e Montagem de Computadores",
  professores: ["Prof. Patrick", "Prof. Matheus"],

  // Quantas sextas aparecem para o aluno escolher.
  sextasVisiveis: 6,

  // (Opcional) Primeira sexta de aula, no formato "AAAA-MM-DD".
  // Deixe null para começar na próxima sexta a partir de hoje.
  inicioCurso: null,

  // Sextas sem aula. Elas aparecem bloqueadas, com o motivo.
  datasBloqueadas: {
    "2026-12-25": "Natal",
    "2027-01-01": "Ano-Novo"
  },

  // Vagas por horário. No modo Firebase, o limite também está em
  // firebase/firestore.rules (função idValido). Mude nos dois lugares.
  vagasPorTurno: 12,

  // A partir de 2027-01-01 o turno da tarde passa a ser 15:00 às 17:00.
  horarioTardePorData: function (dataISO) {
    if (dataISO && String(dataISO) >= "2027-01-01") {
      return { inicio: "15:00", fim: "17:00" };
    }
    return { inicio: "13:00", fim: "15:00" };
  },

  turnos: [
    { id: "manha", nome: "Manhã", inicio: "09:00", fim: "11:00" },
    { id: "tarde", nome: "Tarde", inicio: "13:00", fim: "15:00" }
  ],

  niveis: {
    iniciante: "Nunca abri um computador",
    basico: "Já abri, mas nunca montei",
    intermediario: "Já montei ou formatei um PC"
  },

  // Senha do painel do professor NO MODO LOCAL (só para testar).
  // No modo Firebase o login é por e-mail e senha, e esta senha não é usada.
  pinProfessor: "",

  // MODO COMPARTILHADO (recomendado em produção).
  // Com ativo: false, os dados ficam só no navegador de quem preencheu.
  // Para os alunos enxergarem a mesma lista, siga o README (Firebase).
  firebase: {
    ativo: true,
    config: {
      apiKey: "AIzaSyAd_RdCLRBA3bn7NEqzmIDTNJA3BajVfI0",
      authDomain: "inexxa-presenca.firebaseapp.com",
      projectId: "inexxa-presenca",
      storageBucket: "inexxa-presenca.firebasestorage.app",
      messagingSenderId: "751338285072",
      appId: "1:751338285072:web:f9896ea9f7366ace10c295"
    }
  }
};
