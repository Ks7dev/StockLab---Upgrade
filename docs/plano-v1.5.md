# StockLab v1.5 — Plano da primeira entrega

**Objetivo da versão (1 frase):** reduzir inconsistências e riscos operacionais na gestão do estoque, garantindo que saldo, valor em estoque, preço e histórico de movimentações estejam sempre corretos.

> Observação: a atividade pede 3 demandas na 1ª entrega. O autor optou por planejar as 5 demandas priorizadas; se o prazo apertar, o corte recomendado é descartar os cartões 4 e 5 (ver "Plano B").

**Situação em 2026-11-30:** as 5 demandas estão integradas em `develop` (último merge de demanda: 85a1e89, PR #33). Depois entraram o plano (PR #34), o roteiro de regressão automatizado (PR #35) e o LEIA-ME/CHANGELOG (PR #36, 6e9bfe9). O Plano B não foi acionado. Status, decisões, estimado × realizado, riscos remanescentes e próximas versões estão nas seções 8 a 11. Em 2026-12-01 entraram o documento da entrega (cartão 10, PR #37, 6e11f45) e o login com perfis (cartão 28, PR #38, 6d9ec8f), que passou para a v1.5 por pedido do cliente.

## 1. Escopo

**Entra (5 demandas):**

| # | Demanda | Tipo | Prioridade | Responsável | Estimativa |
|---|---|---|---|---|---|
| 1 | Saída de estoque não reduz o saldo | Correção | Alta | Kauan Sousa | 4 h |
| 2 | Corrigir cálculo do "Valor em estoque" | Correção | Alta | Kauan Sousa | 2 h |
| 3 | Edição de produto não salva o preço | Correção | Alta | Kauan Sousa | 3 h |
| 4 | Exclusão de produto sem confirmação | Correção | Alta | Kauan Sousa | 3 h |
| 5 | Movimentação deve referenciar o produto pelo id | Correção / Migração | Alta | Kauan Sousa | 6 h |

**Fica fora:** migração para Node.js e `data/dados.js`; função de estoque mínimo; reestruturação do CSS e acessibilidade; SKU único; busca sem acento/maiúsculas; melhorias do CSV; padronização de textos; login e perfis. Motivo: são mudanças de arquitetura ou dependem de respostas do cliente, e migrar antes de corrigir os cálculos levaria regras erradas para o novo back-end.

## 2. Sequência e dependências

```
Atividade A (fundação + cálculos)   →   Atividade B (dados e exclusão)   →   Atividade C (validação e entrega)
 formatar app.js                         #3 edição de preço                    testes de regressão
 #1 saída reduz saldo                    #4 exclusão com confirmação           LEIA-ME / notas da versão
 #2 valor em estoque (após #1)           #5 movimentação por id (após #1)      documento + demo de 3 min
```

- **#2 depende de #1** para ser validado com saídas reais.
- **#5 depende de #1**, porque ambos alteram `saveMovement`.
- **#3 e #4** são independentes e podem andar em paralelo.
- Ordem de merge: #1 → #2 → #3 → #4 → #5, uma branch por cartão.

| Atividade | Conteúdo | Responsável | Estimativa |
|---|---|---|---|
| A | Formatar `app.js` (Prettier, commit separado), #1, #2 | Kauan Sousa | 8 h |
| B | #3, #4, #5 | Kauan Sousa | 12 h |
| C | Testes de regressão, LEIA-ME, documento e apresentação | Kauan Sousa | 7 h |

## 3. Detalhamento por demanda

### #1 Saída de estoque não reduz o saldo (Kauan Sousa, 4 h)
- **Fato:** em `saveMovement`, só `entrada` altera `stock`; `saida` entra no histórico e o saldo não muda.
- **Impacto:** saldo maior que o real, alertas de estoque baixo não disparam, saídas acima do saldo nunca são bloqueadas.
- **Tarefas:** extrair `aplicarMovimentacao(produto, tipo, quantidade)`; subtrair em saída; bloquear saída maior que o saldo com mensagem específica; validar inteiro > 0.
- **Pronto quando:** saída de 2 un. do Mouse (saldo 3) deixa saldo 1; nova saída de 2 un. é bloqueada com mensagem; histórico e saldo batem.
- **Pendência ao cliente:** pode a saída deixar o saldo negativo? (padrão adotado: não).

### #2 Valor em estoque (Kauan Sousa, 2 h)
- **Fato:** o card soma só `price` (R$ 4.382,10). Pelo cálculo preço × quantidade, os dados de exemplo dão R$ 25.072,00.
- **Tarefas:** criar `calcularValorEmEstoque(produtos)`; usar no card; ajustar a legenda se necessário.
- **Pronto quando:** com os dados de exemplo o card mostra R$ 25.072,00 e muda após entrada e saída.

### #3 Edição não salva o preço (Kauan Sousa, 3 h)
- **Fato:** o bloco de edição atualiza nome, SKU, categoria e estoque, mas não o preço.
- **Tarefas:** gravar `price`; validar preço > 0; mostrar "Produto atualizado" só se o produto existir, senão "Produto não encontrado".
- **Pronto quando:** alterar o preço de R$ 89,90 para R$ 99,90 persiste após recarregar a página e reflete no card de valor e no CSV.

### #4 Exclusão sem confirmação (Kauan Sousa, 3 h)
- **Fato:** "Excluir" apaga na hora, sem confirmação, e deixa movimentações órfãs.
- **Tarefas:** diálogo de confirmação com nome e SKU; aviso quando o produto tem movimentações; botão destrutivo.
- **Pronto quando:** cancelar não apaga nada; confirmar apaga e mostra aviso.
- **Pendência ao cliente:** excluir ou inativar produtos com histórico?

### #5 Movimentação por id (Kauan Sousa, 6 h)
- **Fato:** a movimentação guarda o nome do produto; renomear ou excluir quebra o histórico e nomes repetidos se confundem.
- **Tarefas:** novo modelo com `produtoId`; função de migração que converte nome → id; nova chave de armazenamento `stocklab.demo.v15`; exibir "Produto removido" quando o id não existir.
- **Pronto quando:** renomear um produto atualiza o nome no histórico; os dados da v1.4 são migrados sem perda.

## 4. Riscos e prevenção

| Risco | Prevenção |
|---|---|
| **Principal:** dados já gravados no navegador (chave `stocklab.demo.v14`, saldos "inflados" e movimentações por nome) ficam inconsistentes após as correções | Migração explícita v14 → v15 (a chave v14 fica como cópia); testar com dados antigos e novos; o LEIA-ME e o CHANGELOG orientam fechar as abas da v1.4 e conferir os saldos, sem usar "Restaurar dados" depois de atualizar (ele apaga o que foi cadastrado) |
| `app.js` minificado em poucas linhas gera conflito de merge entre 4 pessoas | Formatar com Prettier num commit separado antes de tudo; uma branch por cartão; merge em ordem |
| Cliente não responder as perguntas pendentes | Adotar o padrão mais seguro (bloquear saldo negativo; confirmar antes de excluir) e registrar como premissa |
| Cinco demandas não caberem no prazo | Plano B abaixo |

**Plano B:** se faltar tempo, #4 e #5 voltam para *Ideias/pendências* e a entrega fica com #1, #2 e #3.

**Situação:** não acionado — #4 e #5 integradas (PR #32 e #33).

**Situação dos riscos (2026-11-30):**
- **Dados antigos no navegador (risco principal):** tratado pela migração automática v14 → v15 da #5. A cópia `stocklab.demo.v14` é preservada e nunca apagada (ver `LEIA-ME.txt`, seção "HISTORICO POR PRODUTO E MIGRACAO DOS DADOS").
- **`app.js` em poucas linhas:** formatado com Prettier em commit separado (3d65f94, primeiro commit da branch da #1), como previsto.
- **Cliente sem resposta:** premissas adotadas e registradas; as perguntas ainda não foram enviadas (issue #10).
- **Prazo:** o Plano B não foi necessário.

## 5. Recursos
1 autor (projeto individual); Chrome/Edge com DevTools; VS Code; Git (uma branch por cartão); Trello; Prettier; LEIA-ME e dados de exemplo da v1.4 como massa de teste. Armazenamento: `localStorage` do navegador (sem banco, sem servidor).

**Usados de fato na execução:** Node.js 22+ (`node --test`), Playwright + Chromium headless para os testes e2e, Prettier 3.10.1, GitHub (issues, PRs, milestones e etiquetas) e agentes de IA (Claude Code) na implementação e na validação.

## 6. Esforço por atividade

| Atividade | Conteúdo | Responsável | Horas |
|---|---|---|---|
| Planejamento | Planejamento, Trello e apresentação | Kauan Sousa | 8 h |
| A | Formatar `app.js` (2 h) + #1 (4 h) + #2 (2 h) | Kauan Sousa | 8 h |
| B | #3 (3 h) + #4 (3 h) + #5 (6 h) | Kauan Sousa | 12 h |
| C | Testes de regressão (3 h) + LEIA-ME, documento e demo (4 h) | Kauan Sousa | 7 h |
| **Total** | | | **35 h** |

Premissa de custo (opcional): 35 h × R$ 40/h = R$ 1.400 (valor ilustrativo de hora de estágio/júnior).

## 7. Definition of Done (por cartão)
- Mudança implementada no arquivo correto.
- **Testes automatizados passando** (`npm test`: unitários + e2e).
- **Teste que prova a correção:** fica vermelho quando o defeito é reintroduzido (mutantes).
- **Validação independente** antes de abrir o PR e repetida na `develop` após o merge: critérios de aceite, regressão acumulada dos cartões anteriores e ataques de segurança.
- Documentação atualizada (LEIA-ME/docs).
- **Revisão do autor** registrada (projeto individual): o autor confere e faz o merge do PR e registra a validação em comentário na issue (a partir do cartão 07; ver [fluxo-de-trabalho.md](fluxo-de-trabalho.md), passo 6).
- Demonstração validada pelo autor.

Para cartões só de documentação, "testes automatizados passando" significa que `npm test` continua verde.

## 8. Status das demandas 1–5 (2026-11-30)

Datas e horas do GitHub em UTC. A coluna de testes mostra a suíte da `develop` logo após cada merge (unitários · e2e).

| Demanda | Issue | Branch | PR | Merge (UTC, commit) | Testes na `develop` após o merge (unit · e2e) | Pendências |
|---|---|---|---|---|---|---|
| 1 Saída reduz o saldo | #1 | `fix/1-saida-reduz-saldo` | #6 (aberto 2026-11-27 23:49) | 2026-11-28 00:42, 521398e | 42 · 17 | Firefox e celular real; demonstração pelo autor |
| 2 Valor em estoque | #2 | `fix/2-valor-em-estoque` | #7 (aberto 2026-11-28 01:03) | 2026-11-30 12:18, 2f673b0 | 58 · 36 | Firefox e celular real; demonstração pelo autor |
| 3 Edição salva o preço | #3 | `fix/3-edicao-salva-preco` | #31 (aberto 2026-11-30 12:46) | 2026-11-30 14:24, 36be054 | 67 · 61 | Firefox e celular real; demonstração pelo autor |
| 4 Exclusão com confirmação | #4 | `feat/4-confirmar-exclusao` | #32 (aberto 2026-11-30 17:00) | 2026-11-30 17:25, 019c08e | 76 · 80 | Firefox e celular real; leitor de tela; demonstração pelo autor |
| 5 Movimentação por id | #5 | `fix/5-movimentacao-por-id` | #33 (aberto 2026-11-30 18:22) | 2026-11-30 18:42, 85a1e89 | 103 · 96 | Firefox e celular real; migração com dados reais de um usuário e fechar as abas da v1.4 antes de abrir a v1.5; demonstração pelo autor |

Houve validação independente antes de cada PR e de novo após cada merge (scripts de navegador, regressão acumulada dos cartões anteriores e ataques de segurança). O resultado após cada merge está no comentário "Validação do cartão" da issue; o de antes do PR, na seção "Como a equipe conferiu o resultado" do PR. Os 17/17 de segurança e a regressão acumulada aparecem nas #4 e #5 e no PR #31. Todas as issues registram mutantes (defeito reintroduzido, testes falham). A revisão de segurança da #1 teve 3 achados, corrigidos antes do merge (ver [revisao-seguranca-issue-1.md](revisao-seguranca-issue-1.md)).

Nenhum PR (#6 a #38) tem review formal registrado no GitHub: o projeto é individual e o GitHub não permite aprovar o próprio PR. Nos PRs #6, #7, #31, #32 e #33 a aprovação foi feita fora do GitHub. A partir do cartão 07 vale a revisão do autor: ele confere, faz o merge e registra a validação em comentário na issue (ver [fluxo-de-trabalho.md](fluxo-de-trabalho.md), passo 6). Os PRs #34 a #38 foram mergeados pelo autor (Ks7dev).

### 8.1 Decisões tomadas na execução

- **Saldo nunca negativo:** saída maior que o saldo é bloqueada (`aplicarMovimentacao`, `regras.js`). É a premissa da pergunta 1 da issue #10, a confirmar com o cliente.
- **Teto de saldo e leitura antes de gravar:** entrada é recusada se o novo saldo passar do maior inteiro seguro (`regras.js`), e `saveMovement` relê o `localStorage` antes de decidir (`app.js`). Corrigem os achados 1 e 2 da revisão de segurança (issue #1).
- **Preço:** maior que zero, até R$ 1.000.000,00 e no máximo 2 casas decimais (`regras.js`, `validarPreco`); preço com 3 casas é recusado, não arredondado. Teto e número de casas a confirmar com o cliente (issue #3). Quando o produto some em outra aba, aparece "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." (`app.js`).
- **Card "Valor em estoque":** soma preço × quantidade; legenda "Soma de preço × quantidade em estoque." (`index.html`).
- **Exclusão:** diálogo com foco inicial em Cancelar; Esc cancela; quando há movimentações, aparece um aviso e o botão passa a "Excluir mesmo assim" (`app.js`). O produto é excluído, não inativado — premissa da pergunta 8 da issue #10, a confirmar. O texto do aviso mudou na #5 (ver `testes-v1.5.md`, linha T4).
- **Histórico por id:** a movimentação guarda `produtoId`; os dados passam para a chave `stocklab.demo.v15`; a migração da v1.4 é automática, única e mostra um aviso; a cópia `stocklab.demo.v14` é mantida; dados ilegíveis vão para `stocklab.demo.v15.corrompido`; movimentação sem produto aparece como "Produto removido" ou "Produto não identificado"; ids não são reaproveitados (`regras.js`, `app.js`, `LEIA-ME.txt`).
- **Campos da movimentação:** os nomes da v1.4 foram mantidos (`type`, `quantity`, `note`, `date`), mais `produtoId` e `produtoNome` (usado na migração). Gravar `saldoApos` **não** foi implementado. Nomes de campos e `saldoApos` aguardam decisão do PO (issue #5).

### 8.2 Atividade C e cartão 28 (2026-11-30 a 2026-12-01)

| Cartão | Issue | Branch | PR | Merge (UTC, commit) | Pendências |
|---|---|---|---|---|---|
| 07 Plano da v1.5 | #9 (fechada) | `docs/07-plano-v15` | #34 (aberto 21:42) | 21:58, 3d6b4d0 | — |
| 09 Testes de regressão | #11 (aberta) | `docs/09-testes-regressao` | #35 (aberto 22:41) | 22:50, e12b25a | Execução manual: Chrome real, Firefox, celular real e leitor de tela |
| 17 LEIA-ME e CHANGELOG | #19 (aberta) | `docs/17-leia-me-changelog` | #36 (aberto 23:08) | 23:43, 6e9bfe9 | — (revisão do autor registrada: PR #36 aprovado e mergeado pelo autor) |
| 10 Documento e apresentação | #12 (aberta) | `docs/10-documento-entrega` | #37 (aberto 2026-12-01 00:08) | 2026-12-01 01:05, 6e11f45 | Pendências do autor (ver `entrega-v1.5.md`, seção 8.3) |
| 28 Login e perfis | #30 (fechada) | `feat/28-login-perfis-permissoes` | #38 (aberto 2026-12-01 04:39) | 2026-12-01 09:42, 6d9ec8f | — |

Após o PR #35, a suíte tem 103 testes unitários e 112 e2e, todos passando (registro em [testes-v1.5.md](testes-v1.5.md), código e66b1f9). Conferida de novo em 6e9bfe9 no cartão 10: 103/103 e 112/112. Depois do cartão 28 (PR #38), a suíte tem 129 testes unitários e 136 e2e, todos passando na `develop` 6d9ec8f (2026-12-01).

## 9. Estimado × realizado

| Item | Estimado | Realizado |
|---|---|---|
| Esforço total | 35 h | não medido |
| Planejamento, Trello e apresentação (Kauan Sousa) | 8 h | — (a preencher pelo autor) |
| Atividade A: formatar `app.js` + #1 + #2 (Kauan Sousa) | 8 h | — (a preencher pelo autor) |
| Atividade B: #3 + #4 + #5 (Kauan Sousa) | 12 h | — (a preencher pelo autor) |
| Atividade C: testes de regressão, LEIA-ME, documento e apresentação (Kauan Sousa) | 7 h | — (a preencher pelo autor). PRs #34 (07), #35 (09) e #36 (17) integrados em 2026-11-30 e #37 (10) em 2026-12-01; o 09 aguarda a execução manual |
| Prazo | cronograma sugerido de 3 semanas | PRs abertos a partir de 2026-11-27 (PR #6, 23:49 UTC); demandas 1–5 integradas entre 2026-11-28 (merge do PR #6, 00:42 UTC) e 2026-11-30 (merge do PR #33, 18:42 UTC), cerca de 3 dias corridos |

As horas reais não foram registradas. Como a implementação teve apoio de agentes de IA, o prazo realizado não serve de base para estimar trabalho manual. O autor deve preencher a coluna com as horas reais antes da entrega (cartão 10). O cartão 28 (login e perfis), incluído na v1.5 em 2026-12-01, não faz parte das 35 h estimadas.

## 10. Riscos remanescentes

| Risco | Situação / mitigação |
|---|---|
| Firefox e celular real não testados | Só há Chromium no ambiente de testes. Execução manual prevista no cartão 09 (issue #11) |
| Leitor de tela não testado (#4) | Diálogo usa `role="alertdialog"`; falta teste manual com leitor de tela |
| Migração não testada com dados reais de usuário | Testada com uso real da v1.4 em Chromium (issue #5); falta um usuário real |
| Aba da v1.4 aberta continua gravando na chave v14 | Fechar as abas antigas antes de abrir a v1.5 (aviso no `LEIA-ME.txt`) |
| Decisões sem confirmação do cliente | As 14 perguntas ainda não foram enviadas (issue #10); valem as premissas adotadas |
| Aprovações sem review no GitHub; `develop` sem proteção de branch | A API retorna 404 "Branch not protected" para `develop`. Projeto individual: o GitHub não permite aprovar o próprio PR, então a revisão é do autor, registrada no merge e no comentário de validação da issue (PRs #34 a #38). Uma proteção que exija aprovação bloquearia o único autor; não foi adotada |
| `docs/entrega-v1.5.pdf` | Regenerado no cartão 10 (issue #12) a partir de `docs/entrega-v1.5.md`, com a imagem do quadro; precisa ser regenerado se o documento mudar (por exemplo, com as horas reais) |
| Remanescentes da revisão de segurança | Sem Content-Security-Policy no `index.html`. A validação de carga do `localStorage` cobre só a forma mínima dos dados (ver comentário de `regras.js`); demais itens em [revisao-seguranca-issue-1.md](revisao-seguranca-issue-1.md) |

## 11. Próximas versões

Só títulos e issues, sem detalhar. A ordem segue o plano do backlog. Cada item: cartão — issue — título da issue.

### v1.5 — Entrega e documentação (restante)
Objetivo: fechar a v1.5 com plano, testes de regressão, LEIA-ME/CHANGELOG, documento e apresentação; concluída em 01/12/2026, com a `develop` integrada em `master` (PR #42, `a0326ba`).

1. cartão 07 — issue #9 — 07 - Doc - Plano da versão 1.5: escopo, atividades, riscos e esforço *(concluído: PR #34, issue fechada)*
2. cartão 09 — issue #11 — 09 - QA - Testes de regressão da 1ª entrega: roteiro e execução *(concluído: PR #35; issue fechada no lançamento; execução manual como pendência conhecida)*
3. cartão 17 — issue #19 — 17 - Doc - LEIA-ME e CHANGELOG: atualizar para a v1.5 *(PR #36 integrado e mergeado pelo autor, com a revisão do autor registrada; issue fechada)*
4. cartão 10 — issue #12 — 10 - Doc - Documento da entrega e apresentação de 3 minutos *(concluído: PR #37; issue fechada no lançamento; horas reais e ensaio com o autor)*
5. cartão 28 — issue #30 — 28 - Front - Login e perfis: tela de login, admin, configuração de perfil e permissões *(concluído: PR #38, merge 6d9ec8f em 2026-12-01, issue fechada; saiu da v2.0 para a v1.5 por pedido do cliente)*
6. Release `develop` → `master` *(feito: PRs #41 e #42 em 2026-12-01; milestones da v1.5 fechadas)*.

Em paralelo: cartão 08 — issue #10 — 08 - Doc - Perguntas pendentes ao cliente: 14 dúvidas de requisito.

### v1.6 — Qualidade, UX e acessibilidade
Objetivo: ainda no navegador (`localStorage`), refatorar o `app.js`, validar o cadastro, calcular o estoque mínimo, melhorar busca, CSV, mensagens e textos, e cuidar do CSS (tokens, acessibilidade, responsivo).

1. cartão 27 — issue #29 — 27 - Front - Refatoração do app.js: eliminar código duplicado e separar regra da tela
2. cartão 21 — issue #23 — 21 - Back - Cadastro de produto: SKU único e validações
3. cartão 11 — issue #13 — 11 - Back - Estoque mínimo: calcular por consumo médio e prazo de reposição
4. cartão 23 — issue #25 — 23 - Front - Busca de produtos: ignorar maiúsculas e acentos
5. cartão 25 — issue #27 — 25 - UX - Mensagens de erro: específicas por campo e sem sobrescrever o aviso
6. cartão 24 — issue #26 — 24 - Back - Exportação CSV: formato pt-BR, respeitar filtros e evitar injeção de fórmula
7. cartão 22 — issue #24 — 22 - Back - Ajuste de quantidade: editar o estoque gera movimentação de ajuste *(bloqueado: pergunta 9)* — **Atualização (04/12/2026):** premissa adotada pelo dono do projeto: o estoque só muda por movimentação ou ajuste; a edição do produto não altera a quantidade.
8. cartão 26 — issue #28 — 26 - UX - Glossário: padronizar textos e botões por aba *(bloqueado: perguntas 6 e 14)*
9. cartão 18 — issue #20 — 18 - UI - Estrutura do CSS: organizar seções, tokens e nomenclatura
10. cartão 19 — issue #21 — 19 - UI - Acessibilidade do CSS: contraste, foco visível e status além da cor
11. cartão 20 — issue #22 — 20 - UI - CSS responsivo: abordagem mobile-first e tabela no celular

### v2.0 — Node.js com dados em arquivo
Objetivo: migrar para Node.js sem banco: decisão e formato do arquivo de dados, back-end em camadas, API REST, front via `fetch` e README técnico.

1. cartão 12 — issue #14 — 12 - Back - Dados em arquivo: registrar a decisão de usar data/dados.js sem banco
2. cartão 13 — issue #15 — 13 - Back - Back-end Node.js: estruturar em camadas (rotas, serviços e repositório)
3. cartão 14 — issue #16 — 14 - Back - API REST: definir e implementar os endpoints
4. cartão 15 — issue #17 — 15 - Front - Integração com a API: trocar o armazenamento local por fetch
5. cartão 16 — issue #18 — 16 - Doc - README técnico: instalar e rodar com Node.js

O cartão 28 (login e perfis) saiu da v2.0: foi concluído na v1.5 (ver acima).
