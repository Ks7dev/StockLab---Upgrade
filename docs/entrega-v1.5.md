# StockLab — Plano de evolução da versão 1.5

**Unidade:** Projetos de Software · Técnico em Desenvolvimento de Sistemas (SENAI-SP)  
**Cenário:** sistema fictício de controle de estoque, herdado de uma empresa anterior (versão 1.4)  
**Autor:** Kauan Sousa (projeto individual)  
**Quadro de backlog (Trello):** https://trello.com/b/t4hgfb1b/stocklab-upgrade  
**Protótipo (Figma):** https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/Sem-t%C3%ADtulo  

> **Pendente (autor):** preencher as horas realizadas, executar os testes manuais e ensaiar a apresentação com cronômetro. A lista completa está na seção 8.3.

**Itens pedidos pela atividade (etapa 6 do roteiro) e onde estão neste documento:**

| Item | Onde |
|---|---|
| (1) Identificação e resumo do software | Seção 1 |
| (2) Funcionalidades existentes | Seção 2 |
| (3) Usuários e necessidades | Seção 3 |
| (4) Pelo menos cinco demandas justificadas | Seção 4 |
| (5) Link ou captura do backlog | Seção 5 |
| (6) Proposta da primeira versão, cronograma, recursos e risco | Seção 6 |
| (7) Perguntas pendentes para o cliente | Seção 7 |
| Resultado da entrega (issues, PRs, testes, pendências) | Seção 8 |
| Apresentação de 3 minutos | "Roteiro da apresentação" e [`apresentacao-v1.5.md`](apresentacao-v1.5.md) |

---

## 1. Identificação e resumo do software

O **StockLab 1.4** é um sistema web de controle de estoque para uma loja. Roda direto no navegador (HTML, CSS e JavaScript puros), sem servidor, sem banco e sem login. Os dados ficam no `localStorage` (chave `stocklab.demo.v14`). A empresa que o desenvolveu encerrou o contrato; o autor foi contratado para entender a solução e propor uma próxima versão **mais confiável e fácil de usar**.

**Problema de negócio:** o sistema mostra números que o usuário não pode confiar. A saída de mercadoria não baixa o saldo, o "Valor em estoque" está errado e a edição de preço não é gravada. Quem decide reposição e compra com base nesses números toma decisões erradas.

**Diagnóstico revisado (fato → impacto → dúvida):**

| Fato observado | Impacto | Dúvida / hipótese |
|---|---|---|
| A saída aparece no histórico, mas o saldo não muda (`app.js` L53) | O operador confia num saldo maior que o real | A regra de atualização está incompleta; uma saída pode deixar o saldo negativo? |
| "Valor em estoque" soma só os preços: R$ 4.382,10 em vez de R$ 25.072,00 (L38) | O gestor vê um valor ~6× menor que o real | O indicador deveria ser preço × quantidade? |
| Editar o preço mostra "Produto atualizado", mas o preço antigo permanece (L50) | Perda silenciosa de dado | — |
| "Excluir" apaga na hora, sem confirmação (L51) | Um clique errado perde o produto | Produto com histórico deve ser excluído ou inativado? |
| A movimentação guarda o *nome* do produto, não o id (L53) | Renomear ou excluir quebra o histórico | — |

*Linhas do `app.js` da v1.4 (antes da formatação do commit 3d65f94).*

---

## 2. Funcionalidades existentes (v1.4)

| # | Funcionalidade | O que está claro | O que gera dúvida |
|---|---|---|---|
| 1 | **Visão geral** com 4 indicadores, "Estoque em atenção" e "Últimas movimentações" | Mostra produtos cadastrados e unidades | "Valor em estoque" está errado; "nível recomendado" nunca é definido (o limite é um 5 fixo no código) |
| 2 | **Cadastro, edição e exclusão de produtos** (nome, SKU, categoria, preço, quantidade) | Formulário simples com validação básica | A edição não salva o preço; a exclusão não pede confirmação; SKU pode se repetir |
| 3 | **Registro de movimentações** (entrada/saída, quantidade, observação) | Entrada soma ao estoque | Saída não reduz o saldo; erro aparece como aviso genérico que some |
| 4 | **Busca e filtro por categoria** | Filtra por nome ou SKU | Diferencia maiúsculas e acentos ("mouse" não acha "Mouse") |
| 5 | **Exportar CSV e restaurar dados de exemplo** | Baixa a lista filtrada | Preço sai com ponto decimal; não fica claro que respeita os filtros |

**Situações que dificultam o trabalho de quem usa o sistema:** saldo que não confere com o histórico; indicador financeiro errado; produto apagado sem aviso; textos diferentes para o mesmo conceito ("alerta", "atenção", "estoque baixo"; "Quantidade", "Em estoque"); botões "Novo produto" e "Restaurar dados" aparecem também em telas onde não servem; textos cinza claros de 10–11 px difíceis de ler e sem indicação de foco no teclado.

---

## 3. Usuários e necessidades

| Perfil | Tarefas | Necessidades |
|---|---|---|
| **Operador de estoque** | Cadastra e edita produtos, registra entradas e saídas, consulta saldo | Saldo sempre correto; mensagens de erro claras; não apagar produto por engano |
| **Gestor da loja** | Acompanha os indicadores, decide reposição, exporta CSV | Valor em estoque confiável; saber quais itens repor e quanto (estoque mínimo); CSV que abre bem no Excel |
| **Equipe de manutenção** (interna) | Evolui o código | Código legível e separado em camadas; documentação; critérios de teste |

---

## 4. Demandas justificadas

O backlog completo tem **28 cartões** no Trello, todos com contexto, tipo, prioridade, proposta e responsável pela análise. Abaixo, as cinco da 1ª entrega e as demais mais relevantes.

### 4.1 Demandas da 1ª entrega (v1.5)

| # | Título | Contexto e impacto | Tipo | Prioridade e motivo | Proposta |
|---|---|---|---|---|---|
| 1 | Saída de estoque não reduz o saldo | Em `saveMovement` só a *entrada* altera o estoque. Afeta operador (saldo errado) e gestor (decisão de compra errada); alertas de estoque baixo não disparam | Correção | **Alta** — é a função central; gera divergência entre histórico e saldo; é pré-requisito do estoque mínimo | Subtrair na saída; bloquear saída maior que o saldo com mensagem específica; isolar a regra em `aplicarMovimentacao()` |
| 2 | Corrigir o cálculo do "Valor em estoque" | O card soma só `price` (R$ 4.382,10) em vez de `price × stock` (R$ 25.072,00). Gestor vê valor ~6× menor | Correção | **Alta** — indicador financeiro errado leva a decisão errada; correção pequena e de alto impacto | Criar `calcularValorEmEstoque(produtos)` = Σ preço × quantidade |
| 3 | Edição de produto não salva o preço | A edição ignora o campo preço e mostra "Produto atualizado" mesmo assim. Perda silenciosa de dado | Correção | **Alta** — o sistema confirma algo que não aconteceu e afeta o indicador do cartão 2 | Gravar o preço; validar preço > 0; avisar quando o produto não existe mais |
| 4 | Exclusão de produto sem confirmação | "Excluir" apaga na hora e deixa movimentações órfãs. Operador pode perder dados por engano | Correção | **Alta** — risco de perda de dados | Diálogo de confirmação com nome e SKU; aviso quando há movimentações |
| 5 | Movimentação deve referenciar o produto pelo id | O histórico guarda o nome; renomear ou excluir o produto o deixa órfão ou ambíguo | Correção | **Alta** — base do histórico e do consumo médio do estoque mínimo | Novo modelo com `produtoId`; migração nome → id; mostrar "Produto removido" |

### 4.2 Demais demandas (backlog)

| Título | Tipo | Prioridade | Motivo / pergunta ao cliente |
|---|---|---|---|
| Função para calcular o estoque mínimo do produto | Melhoria | Alta | Substitui o 5 fixo por `ceil(consumo médio diário × prazo de reposição + estoque de segurança)`; sem histórico usa o valor manual do produto. **Depende da demanda 1** |
| Decisão: dados em `data/dados.js` sem banco | Migração Node.js | Alta | Carregar na inicialização, gravar o arquivo inteiro a cada alteração (com backup); `.json` como alternativa |
| Estrutura do back-end em camadas (rotas, serviços, repositório) | Migração Node.js | Alta | Separar regra de negócio da leitura/gravação do arquivo |
| Endpoints REST da API | Migração Node.js | Alta | `GET/POST/PUT/DELETE /api/produtos`, `/api/movimentacoes`, `/api/resumo`, CSV |
| SKU duplicado e validações do cadastro | Correção | Alta | SKU deve ser único? Nome também? |
| Estrutura do CSS: seções, tokens e nomenclatura | Melhoria | Média | 60+ cores soltas, 4 variáveis sem uso, nomes misturando português e inglês |
| CSS: contraste, foco visível e status além da cor | Correção | Média | Vários textos abaixo de 4,5:1; sem foco no teclado; `outline:none` na busca |
| Busca ignorando maiúsculas e acentos | Correção | Média | Busca precisa achar "mouse" em "Mouse sem fio Pro" |
| CSV em formato brasileiro e protegido contra fórmulas | Correção | Média | Separador `;`, vírgula decimal; células iniciadas por `=`, `+`, `-`, `@` |
| Mensagens genéricas e aviso de erro sobrescrito | Correção | Média | Mensagem por campo; o erro de gravação some sob o aviso de sucesso |
| Editar a quantidade deve gerar movimentação de ajuste | Correção | Média | Hoje o estoque muda sem deixar rastro |
| Glossário, textos e botões por aba | Melhoria | Baixa | Padronizar "alerta/atenção/estoque baixo" |
| Avaliar login e permissões por perfil | Dúvida de requisito | Baixa | Implementado na v1.5 por pedido do cliente (Aula 4): cartão 28, issue [#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30) |

---

## 5. Backlog

**Link:** https://trello.com/b/t4hgfb1b/stocklab-upgrade — colunas *Ideias/pendências → Planejado → Em andamento → Concluído*. O quadro tem também a lista *repo*, com um único cartão que guarda o link do repositório (https://github.com/Ks7dev/StockLab---Upgrade). Não há coluna *Priorizado* (recomendada no roteiro da atividade): a prioridade fica nas etiquetas Alta, Média e Baixa.

Situação em 30/11/2026 (28 cartões de trabalho):

| Coluna | Cartões | Conteúdo |
|---|---|---|
| Ideias/pendências | 17 | Cartões 11 a 16 e 18 a 28: demandas das próximas versões (v1.6 e v2.0; ver `docs/plano-v1.5.md`, seção 11) |
| Planejado | 1 | 08 — perguntas pendentes ao cliente (ainda não enviadas, issue #10) |
| Em andamento | 3 | 09 — testes de regressão e 17 — LEIA-ME e CHANGELOG (PRs #35 e #36 integrados; falta a parte do autor, seção 8); 10 — este documento |
| Concluído | 7 | 01 a 05 (as 5 demandas da v1.5), 06 (análise da v1.4) e 07 (plano da v1.5) |

Os cartões usam as etiquetas **Correção, Melhoria, Dúvida de requisito e Documentação** (tipo) e **Alta, Média e Baixa** (prioridade).

![Quadro Trello StockLab - Upgrade em 30/11/2026: Ideias/pendências (17), Planejado (1), Em andamento (3) e Concluído (7)](img/quadro-trello-2026-11-30.png)

*Imagem gerada a partir dos dados do quadro via API do Trello em 30/11/2026; substituir por captura de tela se o autor preferir. Depois da imagem, o cartão 28 (login e perfis, issue #30) passou para a v1.5 por pedido do cliente e foi concluído em 01/12/2026 (PR #38, merge `6d9ec8f`). No lançamento da v1.5 (01/12/2026), os cartões 08, 09, 10 e 17 também foram para Concluído.*

---

## 6. Proposta da versão 1.5

**Objetivo (uma frase):** reduzir inconsistências e riscos operacionais na gestão do estoque, garantindo que saldo, valor em estoque, preço e histórico de movimentações estejam sempre corretos.

**Escopo — entra:** as demandas 1 a 5 da seção 4.1, mais testes de regressão e atualização do LEIA-ME.

**Escopo — fica fora desta entrega:** migração para Node.js com `data/dados.js`; função de estoque mínimo; reestruturação do CSS e acessibilidade; SKU único; busca sem acento; melhorias do CSV; login multiusuário (entrou depois, por pedido do cliente: cartão 28); aplicativo para celular; migração imediata para nuvem.
*Por que ficaram de fora:* migração e CSS são mudanças de arquitetura que levam várias entregas; migrar antes de corrigir os cálculos levaria regras erradas para o novo back-end. O estoque mínimo depende de saídas corretas (demanda 1) e de respostas do cliente. As demais não produzem números errados no painel.

### Atividades em sequência

| Ordem | Atividade | Conteúdo | Responsável | Estimativa |
|---|---|---|---|---|
| A | Fundação e cálculos | Formatar `app.js` (Prettier, commit separado); demandas 1 e 2 | Kauan Sousa | 8 h |
| B | Dados e exclusão | Demandas 3, 4 e 5 (a 5 depende da 1) | Kauan Sousa | 12 h |
| C | Validação e entrega | Testes de regressão, LEIA-ME, documento e apresentação | Kauan Sousa | 7 h |

**Dependências:** a demanda 2 e a 5 dependem da 1. As demandas 3 e 4 são independentes. Ordem de merge: 1 → 2 → 3 → 4 → 5, uma branch por cartão.

### Cronograma (sugerido, 3 semanas)

| Semana | Entrega |
|---|---|
| 1 | Pergunta ao cliente enviada; `app.js` formatado; demandas 1 e 2 integradas |
| 2 | Demandas 3, 4 e 5 integradas; migração de dados v14 → v15 testada |
| 3 | Testes de regressão (ver `docs/testes-v1.5.md`), LEIA-ME e apresentação |

*Realizado:* PRs abertos a partir de 2026-11-27; demandas 1 a 5 integradas entre 2026-11-28 e 2026-11-30 (PRs [#6](https://github.com/Ks7dev/StockLab---Upgrade/pull/6), [#7](https://github.com/Ks7dev/StockLab---Upgrade/pull/7), [#31](https://github.com/Ks7dev/StockLab---Upgrade/pull/31), [#32](https://github.com/Ks7dev/StockLab---Upgrade/pull/32) e [#33](https://github.com/Ks7dev/StockLab---Upgrade/pull/33)). Da semana 3, já estão integrados em 2026-11-30 o plano (cartão 07, PR [#34](https://github.com/Ks7dev/StockLab---Upgrade/pull/34)), o roteiro de regressão automatizado (cartão 09, PR [#35](https://github.com/Ks7dev/StockLab---Upgrade/pull/35)) e o LEIA-ME com o CHANGELOG (cartão 17, PR [#36](https://github.com/Ks7dev/StockLab---Upgrade/pull/36)). Em 2026-12-01 foram integrados este documento (cartão 10, PR [#37](https://github.com/Ks7dev/StockLab---Upgrade/pull/37)) e o login com perfis (cartão 28, PR [#38](https://github.com/Ks7dev/StockLab---Upgrade/pull/38)). Falta a execução manual dos testes. As perguntas ao cliente **ainda não foram enviadas** (issue #10). Detalhes na seção 8 e em `docs/plano-v1.5.md`, seções 8 e 9.

### Recursos
1 autor (projeto individual); navegador Chrome/Edge com DevTools; VS Code; Git (uma branch por cartão); Trello; Figma; Prettier; dados de exemplo da v1.4 como massa de teste. Armazenamento: `localStorage` do navegador (sem banco, sem servidor). Para a próxima etapa: Node.js LTS + npm e arquivo `data/dados.js`.

### Riscos e prevenção

| Risco | Prevenção |
|---|---|
| **Principal:** dados já gravados no navegador (saldos "inflados", movimentações por nome) ficam inconsistentes depois das correções | Migração automática v14 → v15 para a chave `stocklab.demo.v15`, com a chave v14 mantida como cópia; testar com dados antigos e novos; o LEIA-ME e o CHANGELOG orientam fechar as abas da v1.4 e conferir os saldos, e **não** usar "Restaurar dados" depois de atualizar (ele apaga o que foi cadastrado no navegador) |
| `app.js` minificado em poucas linhas gera conflito de merge entre branches | Formatar antes, em commit separado; uma branch por cartão; merge em ordem |
| Cliente não responder as perguntas | Adotar o padrão mais seguro (bloquear saldo negativo; confirmar antes de excluir) e registrar como premissa |
| Cinco demandas não caberem no prazo | **Plano B:** demandas 4 e 5 voltam para *Ideias/pendências*; a entrega fica com 1, 2 e 3 (não acionado: 4 e 5 integradas) |

### Esforço por atividade (estimativa)

| Atividade | Conteúdo | Responsável | Horas estimadas | Horas realizadas |
|---|---|---|---|---|
| Planejamento | Planejamento, Trello e apresentação | Kauan Sousa | 8 h | (a preencher pelo autor) |
| A. Fundação e cálculos | Formatar `app.js` (2 h) + demanda 1 (4 h) + demanda 2 (2 h) | Kauan Sousa | 8 h | (a preencher pelo autor) |
| B. Dados e exclusão | Demanda 3 (3 h) + demanda 4 (3 h) + demanda 5 (6 h) | Kauan Sousa | 12 h | (a preencher pelo autor) |
| C. Validação e entrega | Testes de regressão (3 h) + LEIA-ME, documento e apresentação (4 h) | Kauan Sousa | 7 h | (a preencher pelo autor) |
| **Total** | | | **35 h** | (a preencher pelo autor) |

*As horas são estimativas do planejamento, todas de um único autor (projeto individual). As horas reais não foram registradas: o autor preenche a última coluna antes da entrega (ver também `docs/plano-v1.5.md`, seção 9). Como a implementação teve apoio de agentes de IA, o prazo realizado não serve de base para estimar trabalho manual. O cartão 28 (login e perfis), incluído na v1.5 em 01/12/2026, não faz parte das 35 h.*

*Premissa de custo (opcional):* 35 h estimadas × R$ 40/h = **R$ 1.400** (valor ilustrativo de hora de estágio/júnior).

### Protótipo
Telas do que muda na interface, no Figma (link no topo): diálogo de confirmação de exclusão (demanda 4), registrar movimentação com saldo e erro (demanda 1), editar produto com validação de preço e produto não encontrado (demanda 3), card de valor corrigido e tabela com "Produto removido" (demandas 2 e 5).

### Definition of Done (por cartão)
Mudança implementada no arquivo correto • testes automatizados passando (`npm test`: unitários + e2e) • teste que prova a correção (fica vermelho com o defeito reintroduzido — mutantes) • validação independente antes do PR e repetida na `develop` após o merge (critérios de aceite, regressão acumulada, ataques de segurança) • documentação atualizada (LEIA-ME/docs) • revisão do autor registrada (projeto individual: o autor confere e faz o merge do PR, já que o GitHub não permite aprovar o próprio PR, e registra a validação em comentário na issue; ver `docs/fluxo-de-trabalho.md`, passo 6) • demonstração validada pelo autor. Em cartões só de documentação, "testes" = `npm test` continua verde.

---

## 7. Perguntas pendentes ao cliente

*Registradas no cartão "Perguntas pendentes ao cliente" do Trello. A numeração e as premissas seguem a issue #10 (fonte única).*

| # | Pergunta | Premissa enquanto não houver resposta | Afeta |
|---|---|---|---|
| 1 | Uma saída pode deixar o estoque negativo ou deve ser bloqueada? | Bloquear (já implementado) | #1 |
| 2 | Qual o prazo de reposição (lead time) típico por fornecedor/categoria? | 7 dias | cartão 11 |
| 3 | Quantos dias de histórico usar para o consumo médio (30, 60, 90)? | 30 dias | cartão 11 |
| 4 | Estoque de segurança fixo ou percentual? Quanto? | 3 dias de consumo | cartão 11 |
| 5 | O estoque mínimo pode ser informado manualmente por produto? | Sim (campo opcional) | cartão 11 |
| 6 | O que significa "nível recomendado" exibido no sistema? | Substituir por "Estoque mínimo" | cartões 11, 26 |
| 7 | SKU deve ser único? Nome também? | SKU único; nome pode repetir | cartão 21 |
| 8 | Produto com movimentações pode ser excluído ou só inativado? | Excluir com confirmação e aviso | #4 |
| 9 | Editar a quantidade direto no produto é permitido ou só via movimentação/ajuste? | **Sem premissa — bloqueia o cartão 22** | cartão 22 |
| 10 | Novas categorias podem ser cadastradas além de Informática/Escritório/Acessórios? | Não (lista fixa única) | cartão 21 |
| 11 | O CSV deve respeitar os filtros da tela? Separador `;` e vírgula decimal (Excel pt-BR)? | Sim, sim | cartão 24 |
| 12 | Quantas pessoas usam ao mesmo tempo? Precisa de login/perfis (operador × gestor)? | Respondida pelo cliente na Aula 4: login, admin e perfis implementados na v1.5 (cartão 28); sem servidor, é controle de uso | cartões 12, 28 |
| 13 | O servidor Node.js rodará numa máquina da loja ou em hospedagem? Precisa de backup? | Máquina da loja, backup local | cartões 12, 16 |
| 14 | Qual fuso horário usar nas datas? | `America/Sao_Paulo` | cartão 26 |

**Atualização (04/12/2026):** pergunta 9, premissa adotada pelo dono do projeto: o estoque só muda por movimentação ou ajuste; a edição do produto não altera a quantidade (`PUT /api/produtos/:id` recusa estoque diferente).

**Situação:** ainda não enviadas ao cliente; acompanhamento na issue #10 (cartão 08).

---

## 8. Resultado da entrega (atualizado em 01/12/2026)

### 8.1 Issues, PRs e merges

Datas do GitHub em UTC. Links: issues em https://github.com/Ks7dev/StockLab---Upgrade/issues e PRs em https://github.com/Ks7dev/StockLab---Upgrade/pulls.

| Cartão | Issue | PR | Merge em `develop` (UTC, commit) | Situação |
|---|---|---|---|---|
| 01 Saída reduz o saldo | [#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1) | [#6](https://github.com/Ks7dev/StockLab---Upgrade/pull/6) | 2026-11-28 00:42, `521398e` | Issue fechada |
| 02 Valor em estoque | [#2](https://github.com/Ks7dev/StockLab---Upgrade/issues/2) | [#7](https://github.com/Ks7dev/StockLab---Upgrade/pull/7) | 2026-11-30 12:18, `2f673b0` | Issue fechada |
| 03 Edição salva o preço | [#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3) | [#31](https://github.com/Ks7dev/StockLab---Upgrade/pull/31) | 2026-11-30 14:24, `36be054` | Issue fechada |
| 04 Exclusão com confirmação | [#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4) | [#32](https://github.com/Ks7dev/StockLab---Upgrade/pull/32) | 2026-11-30 17:25, `019c08e` | Issue fechada |
| 05 Movimentação por id | [#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5) | [#33](https://github.com/Ks7dev/StockLab---Upgrade/pull/33) | 2026-11-30 18:42, `85a1e89` | Issue fechada |
| 07 Plano da v1.5 | [#9](https://github.com/Ks7dev/StockLab---Upgrade/issues/9) | [#34](https://github.com/Ks7dev/StockLab---Upgrade/pull/34) | 2026-11-30 21:58, `3d6b4d0` | Issue fechada |
| 09 Testes de regressão | [#11](https://github.com/Ks7dev/StockLab---Upgrade/issues/11) | [#35](https://github.com/Ks7dev/StockLab---Upgrade/pull/35) | 2026-11-30 22:50, `e12b25a` | Issue fechada no lançamento (PR #41); execução manual registrada como pendência conhecida |
| 17 LEIA-ME e CHANGELOG | [#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19) | [#36](https://github.com/Ks7dev/StockLab---Upgrade/pull/36) | 2026-11-30 23:43, `6e9bfe9` | Revisão do autor registrada (PR #36 aprovado e mergeado pelo autor); issue fechada |
| 10 Documento e apresentação | [#12](https://github.com/Ks7dev/StockLab---Upgrade/issues/12) | [#37](https://github.com/Ks7dev/StockLab---Upgrade/pull/37) | 2026-12-01 01:05, `6e11f45` | Issue fechada no lançamento (PR #41); horas reais e ensaio com o autor (8.3) |
| 28 Login e perfis | [#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30) | [#38](https://github.com/Ks7dev/StockLab---Upgrade/pull/38) | 2026-12-01 09:42, `6d9ec8f` | Issue fechada |
| 08 Perguntas ao cliente | [#10](https://github.com/Ks7dev/StockLab---Upgrade/issues/10) | — | — | Issue fechada no lançamento (PR #41); as 14 perguntas seguem como pendência conhecida com o cliente |
| Lançamento da v1.5 | — | [#41](https://github.com/Ks7dev/StockLab---Upgrade/pull/41) e [#42](https://github.com/Ks7dev/StockLab---Upgrade/pull/42) | 2026-12-01, `master` em `a0326ba` | Milestones da v1.5 fechadas |

Nenhum dos PRs (#6 a #42) tem review formal registrado no GitHub: o projeto é individual e o GitHub não permite aprovar o próprio PR. A revisão é do autor, que faz o merge e registra a validação em comentário na issue (ver `docs/fluxo-de-trabalho.md`, passo 6). A v1.5 foi lançada em 01/12/2026: a `develop` foi integrada em `master` (PR #42, `a0326ba`), e o `CHANGELOG.md` registra `[1.5] - 2026-12-01` com as pendências conhecidas. O Plano B não foi acionado.

### 8.2 Testes

- **Automatizados (`npm test`):** 129 testes unitários e 136 e2e (navegador), todos passando, conferidos em 2026-12-01 na `develop` `6d9ec8f`, já com o login e os perfis (cartão 28, issue #30). Na entrega das cinco demandas eram 103 e 112 (registro em [`testes-v1.5.md`](testes-v1.5.md), código no commit `e66b1f9`, Chromium headless).
- **Roteiro de regressão:** os 34 casos (T1.1 a T5.5 e R1 a R6) estão automatizados em `test/e2e/roteiro.e2e.test.js` e passaram em 1280×800 e em 390×844 emulado (16 testes: RT1 a RT8 nos dois tamanhos). Nenhum defeito do aplicativo foi encontrado.
- **Prova das correções:** cada demanda tem teste que fica vermelho quando o defeito é reintroduzido (mutantes registrados nas issues #1 a #5).
- **Pendente (manual, autor):** Chrome real, Firefox (desktop e 390 px), celular real e leitor de tela, na tabela "Registro manual (pendente)" de `testes-v1.5.md` (issue #11). A emulação de 390 px não substitui o celular real.

### 8.3 Pendências do autor (não feitas por agentes)

1. Preencher as horas realizadas (seção 6 e `docs/plano-v1.5.md`, seção 9).
2. Executar os testes manuais (Chrome real, Firefox desktop e 390 px, celular real e leitor de tela) e registrar o resultado em [`testes-v1.5.md`](testes-v1.5.md) (issue #11).
3. Ensaiar a apresentação com cronômetro (até 3:00), usando [`apresentacao-v1.5.md`](apresentacao-v1.5.md), e registrar o tempo.
4. Enviar as 14 perguntas ao cliente e registrar as respostas (issue #10).
5. Opcional: trocar a imagem do quadro (seção 5) por uma captura de tela do Trello.
6. Criar a release `v1.5.0` no GitHub (tag em `a0326ba`, notas da seção `[1.5]` do CHANGELOG). O lançamento em `master` já foi feito (PR #42).

---

## Roteiro da apresentação (3 minutos)

| Tempo | Conteúdo |
|---|---|
| 0:00–0:30 | **Problema:** o sistema mostra números errados (saldo e valor em estoque) e o gestor decide com base neles |
| 0:30–1:30 | **Demandas e priorização:** as 5 correções, por que vêm primeiro (valor para o usuário, risco, esforço, dependências) e por que migração, CSS e estoque mínimo ficam para depois |
| 1:30–2:30 | **Plano:** 3 atividades em sequência, 35 h estimadas (projeto individual), risco principal (dados antigos no navegador) e o Plano B (não acionado) |
| 2:30–3:00 | **Próximos passos:** enviar as perguntas ao cliente; na v1.6, estoque mínimo e CSS (estrutura e acessibilidade); na v2.0, Node.js com dados em arquivo |

Mostrar o quadro Trello (ou a imagem da seção 5) e, no Figma, o diálogo de confirmação de exclusão e a tela de movimentação com erro.

A fala de cada bloco, a contagem de palavras e o que mostrar estão em [`apresentacao-v1.5.md`](apresentacao-v1.5.md). A fala tem cerca de 310 palavras, o que dá uns 2 min 25 s a 130 palavras por minuto e deixa folga para trocar de tela. O ensaio cronometrado fica com o autor.

---

## Referências no repositório
- `docs/codigo/` — documentação do código v1.4 (referência do `app.js`, modelo de dados, interface, CSS, regras de negócio e casos de uso com diagramas)
- `docs/plano-v1.5.md` — plano detalhado
- `docs/testes-v1.5.md` — roteiro de testes de regressão
- `docs/apresentacao-v1.5.md` — roteiro de fala da apresentação de 3 minutos
- `docs/fluxo-de-trabalho.md` — branches, PRs e review
- `CHANGELOG.md` e `LEIA-ME.txt` — mudanças da v1.5 e orientação ao atualizar
- Issues: https://github.com/Ks7dev/StockLab---Upgrade/issues · PRs: https://github.com/Ks7dev/StockLab---Upgrade/pulls?q=is%3Apr
