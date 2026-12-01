# Fluxo de trabalho do StockLab v1.5

Regra de ouro: **uma demanda por vez**. Cada cartão do Trello vira uma issue no GitHub, tem uma branch própria e só começa depois que o anterior foi integrado.

## 1. Branches

| Branch | Papel | Quem mexe |
|---|---|---|
| `master` | **Versão estável.** Hoje guarda o StockLab v1.4 original, intacto. Só recebe a v1.5 quando a entrega for aprovada | Só por PR de `develop`, após aprovação |
| `develop` | **Integração.** Reúne as melhorias já testadas e aprovadas | Só por PR das branches de trabalho |
| `tipo/NN-resumo` | **Branch de trabalho**, uma por cartão. `tipo` = `fix`, `feat` ou `docs`; **`NN` = número do cartão do Trello com 2 dígitos**. Ex.: `docs/07-plano-v15`, `feat/11-estoque-minimo` | O autor (projeto individual) |

Os cartões 01 a 05 usaram `fix/1-saida-reduz-saldo`, `fix/2-valor-em-estoque`, `fix/3-edicao-salva-preco`, `feat/4-confirmar-exclusao` e `fix/5-movimentacao-por-id`. Na época o cartão e a issue tinham o mesmo número; essas branches ficam como estão.

## 2. Cartão × issue

- Os commits citam a issue no título: `(#N)`. O PR usa `Closes #N` (o GitHub não fecha a issue sozinho porque o PR vai para `develop`, não para a branch padrão; a issue é fechada à mão depois da validação).
- Cartões 01 a 05 = issues #1 a #5. Cartões 06 a 28 = issue **#(NN+2)** (#8 a #30), porque #6 e #7 viraram PRs. Os números #31 a #33 também são PRs.
- Um cartão novo recebe o próximo número livre do GitHub. Confira sempre o título da issue ("NN - Área - …") e a tabela abaixo antes de criar a branch.

| Cartão | Issue | Área | Milestone | Título |
|---|---|---|---|---|
| 01 | #1 | Back | v1.5 — Primeira entrega | Saída de estoque: reduzir o saldo e bloquear saída acima do estoque |
| 02 | #2 | Back | v1.5 — Primeira entrega | Valor em estoque: calcular preço × quantidade |
| 03 | #3 | Front | v1.5 — Primeira entrega | Edição de produto: gravar o preço e validar valor maior que zero |
| 04 | #4 | UX | v1.5 — Primeira entrega | Exclusão de produto: pedir confirmação antes de apagar |
| 05 | #5 | Back | v1.5 — Primeira entrega | Histórico de movimentações: vincular ao produto pelo id e migrar dados |
| 06 | #8 | Doc | v1.5 — Entrega e documentação | Análise do sistema v1.4: propósito, perfis e funcionalidades |
| 07 | #9 | Doc | v1.5 — Entrega e documentação | Plano da versão 1.5: escopo, atividades, riscos e esforço |
| 08 | #10 | Doc | v1.5 — Entrega e documentação | Perguntas pendentes ao cliente: 14 dúvidas de requisito |
| 09 | #11 | QA | v1.5 — Entrega e documentação | Testes de regressão da 1ª entrega: roteiro e execução |
| 10 | #12 | Doc | v1.5 — Entrega e documentação | Documento da entrega e apresentação de 3 minutos |
| 11 | #13 | Back | v1.6 — Qualidade, UX e acessibilidade | Estoque mínimo: calcular por consumo médio e prazo de reposição |
| 12 | #14 | Back | v2.0 — Node.js com dados em arquivo | Dados em arquivo: registrar a decisão de usar data/dados.js sem banco |
| 13 | #15 | Back | v2.0 — Node.js com dados em arquivo | Back-end Node.js: estruturar em camadas (rotas, serviços e repositório) |
| 14 | #16 | Back | v2.0 — Node.js com dados em arquivo | API REST: definir e implementar os endpoints |
| 15 | #17 | Front | v2.0 — Node.js com dados em arquivo | Integração com a API: trocar o armazenamento local por fetch |
| 16 | #18 | Doc | v2.0 — Node.js com dados em arquivo | README técnico: instalar e rodar com Node.js |
| 17 | #19 | Doc | v1.5 — Entrega e documentação | LEIA-ME e CHANGELOG: atualizar para a v1.5 |
| 18 | #20 | UI | v1.6 — Qualidade, UX e acessibilidade | Estrutura do CSS: organizar seções, tokens e nomenclatura |
| 19 | #21 | UI | v1.6 — Qualidade, UX e acessibilidade | Acessibilidade do CSS: contraste, foco visível e status além da cor |
| 20 | #22 | UI | v1.6 — Qualidade, UX e acessibilidade | CSS responsivo: abordagem mobile-first e tabela no celular |
| 21 | #23 | Back | v1.6 — Qualidade, UX e acessibilidade | Cadastro de produto: SKU único e validações |
| 22 | #24 | Back | v1.6 — Qualidade, UX e acessibilidade | Ajuste de quantidade: editar o estoque gera movimentação de ajuste |
| 23 | #25 | Front | v1.6 — Qualidade, UX e acessibilidade | Busca de produtos: ignorar maiúsculas e acentos |
| 24 | #26 | Back | v1.6 — Qualidade, UX e acessibilidade | Exportação CSV: formato pt-BR, respeitar filtros e evitar injeção de fórmula |
| 25 | #27 | UX | v1.6 — Qualidade, UX e acessibilidade | Mensagens de erro: específicas por campo e sem sobrescrever o aviso |
| 26 | #28 | UX | v1.6 — Qualidade, UX e acessibilidade | Glossário: padronizar textos e botões por aba |
| 27 | #29 | Front | v1.6 — Qualidade, UX e acessibilidade | Refatoração do app.js: eliminar código duplicado e separar regra da tela |
| 28 | #30 | Front | v1.5 — Entrega e documentação | Login e perfis: tela de login, admin, configuração de perfil e permissões |

## 3. Ciclo de cada cartão

1. **Criar a branch** a partir da `develop` atualizada, no formato `tipo/NN-resumo`.
2. **Construir** a mudança em commits pequenos (Conventional Commits: `fix:`, `feat:`, `docs:`, `test:`, `chore:`), com `(#N)` no título e `Refs #N` no corpo.
3. **Testar:** testes automatizados (`npm test`) e um teste que prova a correção. Para conferir, reintroduza o defeito (mutante) e veja o teste falhar.
4. **Validação independente antes do PR:** critérios de aceite da issue, regressão acumulada dos cartões anteriores, ataques de segurança e o roteiro de `docs/testes-v1.5.md`.
5. **Abrir o PR para `develop`** com o modelo `.github/pull_request_template.md` (7 seções: cartão e responsável, situação antes, o que foi modificado, por que essa solução, como o resultado foi conferido, Definition of Done com checklist e pendências e riscos).
6. **Revisão do autor:** o projeto é individual, então o próprio autor revisa o PR (diff, testes e checklist da Definition of Done), aprova e faz o merge. O GitHub não deixa o autor aprovar o próprio PR com "Review changes → Approve"; por isso a revisão fica registrada no merge feito pelo autor e no comentário de validação da issue (ou em um comentário no PR).
7. **Merge** em `develop`.
8. **Validação repetida na `develop` após o merge**, registrada no comentário "Validação do cartão" da issue.
9. **Fechar a issue** e mover o cartão para *Concluído*. Só então nasce a próxima branch.

Nenhuma branch de trabalho nasce antes de a anterior ser aprovada e integrada em `develop`, para evitar conflito no `app.js`.

*Nota:* nenhum PR tem review registrado no GitHub, porque o GitHub não permite aprovar o próprio PR. Nos PRs #6, #7, #31, #32 e #33 a aprovação foi feita fora do GitHub. A partir do cartão 07 vale a revisão do autor do passo 6; por exemplo, os PRs #36, #37 e #38 foram mergeados pelo autor, com a validação registrada nas issues #19, #12 e #30.

## 4. Etiquetas e milestones

**Tipo:** Correção, Melhoria, Dúvida de requisito, Documentação, Migração Node.js. **Prioridade:** Alta, Média, Baixa.

**Área** (uma por issue):

| Etiqueta | O que cobre |
|---|---|
| `Back` | Regras de negócio, dados e servidor (`regras.js`, back-end Node) |
| `Front` | Código do navegador (`app.js`, integração com a API) |
| `UX` | Fluxo, mensagens, textos e experiência de uso |
| `UI` | Aparência, CSS, acessibilidade visual e responsividade |
| `Doc` | Documentação (`docs/`, LEIA-ME, README, entrega) |
| `QA` | Testes, roteiros de regressão e validação |

A etiqueta `v1.5` fica só nas issues da v1.5 (nas demais, a versão é dada pelo milestone).

| Milestone | Issues |
|---|---|
| v1.5 — Primeira entrega | #1 a #5 (cartões 01 a 05) |
| v1.5 — Entrega e documentação | #8, #9, #10, #11, #12, #19 e #30 (cartões 06, 07, 08, 09, 10, 17 e 28) |
| v1.6 — Qualidade, UX e acessibilidade | #13 e #20 a #29 (cartões 11 e 18 a 27) |
| v2.0 — Node.js com dados em arquivo | #14 a #18 (cartões 12 a 16) |

## 5. Trello × GitHub

| Trello | GitHub |
|---|---|
| Planejado | Issue aberta, sem branch |
| Em andamento | Branch criada ou PR aberto |
| Concluído | PR revisado e mergeado pelo autor, integrado em `develop` e validado após o merge (comentário na issue) |

## 6. Ordem

**Ordem real da 1ª entrega** (bateu com a ordem planejada 1 → 2 → 3 → 4 → 5; datas em UTC):

| Cartão | Issue | PR | Merge em `develop` |
|---|---|---|---|
| 01 | #1 | #6 | 2026-11-28 00:42 |
| 02 | #2 | #7 | 2026-11-30 12:18 |
| 03 | #3 | #31 | 2026-11-30 14:24 |
| 04 | #4 | #32 | 2026-11-30 17:25 |
| 05 | #5 | #33 | 2026-11-30 18:42 |

**Próximos:** ver `docs/plano-v1.5.md`, seção 11 (v1.5 restante, v1.6 e v2.0, na ordem de execução).

Detalhes de escopo, estimativas e riscos: `docs/plano-v1.5.md` e `docs/entrega-v1.5.md`.
