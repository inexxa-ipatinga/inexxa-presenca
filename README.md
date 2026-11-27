# INEXXA – Presença nas aulas de sexta

Site para os alunos do curso **Manutenção e Montagem de Computadores** confirmarem presença nas sextas-feiras (9h às 11h e 13h às 15h). HTML, CSS e JavaScript puros, sem instalar nada.

## Rodar no VS Code

1. Abra a pasta `inexxa-presenca` no VS Code.
2. Instale a extensão **Live Server** (o VS Code sugere ao abrir a pasta).
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

Senha do painel em modo de teste: `38276011` (troque em `js/config.js`). No modo local ela fica visível no código, então não serve como proteção de verdade.

## Estrutura

```
index.html          página do aluno
professor.html      painel do professor (chamada, cancelamentos, CSV)
css/                base.css, componentes.css, efeitos.css, professor.css
js/                 config.js (edite aqui), datas.js, armazenamento.js,
                    app.js, quiz.js, pecas.js, efeitos.js, professor.js
img/                logos, placa-mãe interativa (placa-mae.svg), ícones e o GIF da oficina (oficina.gif)
fonts/              fontes locais (o site funciona sem internet)
firebase/           regras do banco de dados
```

## Imprimir a lista de assinaturas

Em `professor.html`, escolha a sexta e o horário e clique em **Imprimir** (ou Ctrl+P). Sai uma folha A4 em fundo branco, com os alunos confirmados, linhas em branco até completar as vagas (para quem aparecer sem confirmar), coluna de assinatura e espaço para a assinatura do professor.

## O que você muda em `js/config.js`

- `sextasVisiveis`: quantas sextas aparecem.
- `inicioCurso`: primeira sexta de aula (ou `null` para começar na próxima).
- `datasBloqueadas`: sextas sem aula (feriados). Aparecem riscadas, com o motivo.
- `vagasPorTurno`, `turnos`, `professores`, `pinProfessor`.

## IMPORTANTE: modo de teste x modo compartilhado

Com `firebase.ativo: false` (padrão), tudo fica salvo **no navegador de quem usa**. Serve para testar e mostrar para a coordenação, mas **cada aluno só vê a própria confirmação**. Para todos verem a mesma lista de vagas e para o professor receber as presenças de todos, ative o Firebase.

### Ativar o Firebase (uns 10 minutos, plano gratuito basta)

1. Em console.firebase.google.com, crie um projeto e adicione um **app Web**. Copie o `firebaseConfig`.
2. Cole os valores em `js/config.js` (`apiKey`, `authDomain`, `projectId`, `appId`) e mude `ativo` para `true`.
3. **Authentication > Método de login**: ative **Anônimo** (usado pelos alunos) e **E-mail/senha** (usado pelos professores).
4. **Authentication > Usuários**: crie o usuário de cada professor (e-mail e senha). Depois, em Configurações, desative o cadastro de novos usuários se a opção existir.
5. **Firestore Database**: crie o banco. Em **Regras**, cole o conteúdo de `firebase/firestore.rules`, troque os e-mails de exemplo pelos dos professores e publique.
6. Em **Authentication > Configurações > Domínios autorizados**, adicione o endereço onde o site vai ficar (por exemplo `seuusuario.github.io`).

Como funciona: a lista pública guarda só nome, turma e nível. O WhatsApp fica em outra coleção que só o professor consegue ler. Cada vaga tem um ID único (`2026-11-27_manha_07`), então o banco impede duas pessoas na mesma vaga e mais de 12 por horário. O aluno cancela pelo mesmo aparelho em que confirmou.

### Limites que você deve conhecer

- O aluno só cancela pelo **mesmo navegador** em que confirmou. Se trocar de celular, peça ao professor para remover a vaga (botão Remover no painel).
- "Só sextas" é validado no site. O banco confere o formato do ID, mas não o dia da semana.
- Qualquer pessoa com o link pode criar presenças falsas (o login anônimo não prova quem é a pessoa). Para uso em sala, com o link só na turma, costuma bastar. Se aparecer abuso, ative o **Firebase App Check**.
- As 12 vagas por horário estão em dois lugares: `vagasPorTurno` em `js/config.js` e a função `idValido` em `firebase/firestore.rules` (`1[0-2]`). Se mudar o número, mude nos dois.
- Eu não consegui testar o modo Firebase contra um projeto real. O modo local foi testado. Teste o Firebase com 2 aparelhos antes de divulgar.

## Publicar no GitHub Pages

1. Suba a pasta para um repositório no GitHub.
2. **Settings > Pages**, escolha a branch `main` e a pasta `/ (root)`.
3. Se usar o Firebase, lembre do passo 6 acima.
