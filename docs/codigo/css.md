# CSS (`styles.css`)

Versão documentada: StockLab v1.5, cartão 18 (issue #20), parte 1: formatação, seções e tokens. As classes continuam com os nomes antigos; a renomeação para BEM em português e a unificação das classes duplicadas ficam para a parte 2.

Voltar ao [README](README.md).

> [!NOTE]
> Este documento substitui a versão antiga, que descrevia o `styles.css` minificado em uma linha por número de linha (`L1`, `L2`...). Esses números deixaram de existir com a formatação. Nos demais documentos desta pasta, uma referência do tipo `styles.css` Lnn é histórica: procure o seletor.

## 1. Visão geral

- Arquivo único (`index.html`: `<link rel="stylesheet" href="styles.css">`), escrito à mão, sem pré-processador, sem `@import` e sem framework. Formatado com o Prettier (`npm run format`; `npm run format:check` confere).
- Cores, raios, sombras e fonte vêm de **tokens** (variáveis CSS) declarados no `:root`. Nenhuma cor hexadecimal ou `rgb()` fica fora dos dois blocos de tokens (`:root` e `:root[data-tema-ativo="escuro"]`).
- O tema é escolhido pelo atributo `data-tema-ativo` do `<html>` (`claro` ou `escuro`), definido por um script no `<head>` do `index.html` e pelo `app.js` (função `aplicarTema`). Escolher o tema escuro só troca o valor dos tokens: quase nenhuma regra de componente conhece o tema.
- Duas larguras de quebra: 1050 px e 700 px, sempre `max-width`.
- Não há `transition`, `animation` nem `@keyframes`. Há um `@supports (width: 1cqw)` para a fonte dos números dos cartões.

## 2. Estrutura do arquivo

O arquivo segue esta ordem. Cada seção começa por um comentário de cabeçalho e, nos componentes, cada subseção tem um comentário próprio.

| Seção          | O que tem                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Tokens      | `:root` (tema claro) e `:root[data-tema-ativo="escuro"]` (só o que muda), mais a documentação dos breakpoints e da escala de espaçamento                                                             |
| 2. Base        | `*`, `body`, títulos, `select`, `table`, `th`, `td`, `footer`, `[hidden]`                                                                                                                            |
| 3. Layout      | estrutura da página, barra lateral, barra superior, cabeçalho da página e grades de conteúdo                                                                                                         |
| 4. Componentes | botões, cartões e painéis, etiquetas, listas, busca e filtros, tabelas, informações, diálogos, formulários, avisos, login, abas de Configurações, preferências, solicitação, liberação e integrantes |
| 5. Utilitários | `.hidden`                                                                                                                                                                                            |
| 6. Tema escuro | as poucas regras do tema escuro que não viraram token                                                                                                                                                |

**As media queries ficam junto de cada subseção**, no fim dela, e não em uma seção só no fim do arquivo. É de propósito: uma `@media` tem a mesma especificidade da regra comum, então quem vem depois vence. Juntar todas no fim mudaria o resultado, por exemplo no `.stat-number`, cuja fonte a 700 px (`24px`) é vencida pelo `clamp()` que vem depois dela. A ordem relativa de duas regras que podem valer para o mesmo elemento, com a mesma especificidade e propriedades em comum, foi preservada (conferida pela comparação de telas e de estilos computados, seção 6).

### 2.1 Regras que não seguem a ordem das seções

- `[data-tema-ativo="escuro"] .form-grid input` (contorno do campo no foco) fica no fim de **Formulários**, e não em **Tema escuro**. Os campos de marcar de `.sol-permissao input:focus-visible` e `.int-perm input:focus-visible` vêm depois e redefinem o contorno; se a regra escura fosse para o fim do arquivo, passaria a vencer essas duas.
- `.stat-number` aparece quatro vezes seguidas na subseção **Cartões e painéis** (base, `@media`, `clamp()` e `@supports`) porque a ordem entre elas é o que define o tamanho final.
- `.form-alert` tem duas regras de `background` (a segunda vence) e `.toast` tem duas regras (a segunda, a fila de avisos, substitui a primeira). São duplicações de origem, mantidas na parte 1 e tratadas na parte 2.

## 3. Tokens

Todos os nomes são em português e dizem o papel (`--cor-*`, `--sombra-*`, `--raio-*`, `--fonte-*`). Um token que muda no tema escuro tem o valor claro no `:root` e o valor escuro em `:root[data-tema-ativo="escuro"]`; quem usa escreve só `var(--cor-...)`.

### 3.1 Como o tema escuro funcionava antes e como funciona agora

Antes, o tema escuro era um bloco de ~50 regras do tipo `[data-tema-ativo="escuro"] .topbar { background: #151d33 }`, cada uma com cores soltas. Agora cada cor foi para um token e a regra do componente usa `var()`. Foram mantidas, na seção 6, só as regras que não cabem em token:

- as que só trocam uma propriedade por outro token já existente (`border-bottom-color: var(--cor-borda)`, `color: var(--cor-texto)`), que não têm cor literal;
- `.form-grid input::placeholder` (no tema claro o navegador escolhe a cor do texto de exemplo, por isso o token `--cor-placeholder` só existe no tema escuro);
- `.load-error` (a borda de baixo do aviso de erro de carregamento usa outra cor no escuro e as demais bordas não existem);
- `.form-grid input[aria-invalid="true"]`, `.form-grid select[aria-invalid="true"]` e os campos de texto que só trocam a cor do texto.

### 3.2 Variáveis antigas

| Variável antiga                    | Token novo                     |
| ---------------------------------- | ------------------------------ |
| `--navy`                           | `--cor-sidebar-fundo`          |
| `--navy2`                          | `--cor-menu-hover-fundo`       |
| `--violet`                         | `--cor-primaria`               |
| `--bg`                             | `--cor-fundo`                  |
| `--line`                           | `--cor-borda`                  |
| `--text`                           | `--cor-texto`                  |
| `--muted`                          | `--cor-texto-suave`            |
| `--red`                            | `--cor-perigo`                 |
| `--shadow`                         | `--sombra-cartao`              |
| `--amber`, `--sol-pend-fg`         | `--cor-alerta`                 |
| `--amber-bg`, `--sol-pend-bg`      | `--cor-alerta-fundo`           |
| `--amber-line`                     | `--cor-alerta-borda`           |
| `--sol-ok-fg`                      | `--cor-sucesso`                |
| `--sol-ok-bg`                      | `--cor-sucesso-fundo`          |
| `--sol-recusa-fg`                  | `--cor-recusa-texto`           |
| `--sol-recusa-bg`                  | `--cor-perigo-fundo`           |
| `--sol-card-ativo`, `--int-sel-bg` | `--cor-selecao-fundo`          |
| `--sol-card-borda`                 | `--cor-campo-borda`            |
| `--ajustado-fg`, `--int-tag-fg`    | `--cor-ajustado-texto`         |
| `--ajustado-bg`, `--int-tag-bg`    | `--cor-ajustado-fundo`         |
| `--int-sel-borda`                  | `--cor-item-selecionado-borda` |

Removidas por não terem uso: `--purple`, `--white` e `--green` (declaradas e nunca lidas) e `--link` (a única leitura era do tema escuro e foi absorvida pelos tokens `--cor-link-*`, `--cor-eyebrow` e `--cor-foco`).

### 3.3 Tabela de tokens

A coluna "Onde é usado" mostra até três seletores; os demais aparecem como "e mais N". Quando o valor é `igual`, o token não muda no tema escuro.

### Cores

| Token                          | Claro                   | Escuro                 | Onde é usado                                                                                                       |
| ------------------------------ | ----------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `--cor-primaria`               | `#6459db`               | igual                  | `.button.primary`, `.button.primary:disabled:hover`, `.perm-table input[type='checkbox']` e mais 9                 |
| `--cor-primaria-forte`         | `#5145c6`               | igual                  | `.button.primary:hover`, `.contador`                                                                               |
| `--cor-foco`                   | `var(--cor-primaria)`   | `#a9a3ff`              | `.link-btn:focus-visible`, `.dialog .button:focus-visible`, `[data-tema-ativo='escuro'] .form-grid input` e mais 2 |
| `--cor-link-botao`             | `var(--cor-primaria)`   | `#b6b0ff`              | `.link-btn`                                                                                                        |
| `--cor-selecao-borda`          | `var(--cor-primaria)`   | `#8b83f0`              | `.subtab[aria-selected='true']`, `.tema-opcao:has(input:checked)`                                                  |
| `--cor-marca-fundo`            | `#7567ff`               | igual                  | `.brand-icon`                                                                                                      |
| `--cor-marca-ponto`            | `#b1aafa`               | igual                  | `.brand-dot`                                                                                                       |
| `--cor-sidebar-fundo`          | `#0d1730`               | igual                  | `.sidebar`                                                                                                         |
| `--cor-menu-hover-fundo`       | `#142240`               | igual                  | `.nav-link:hover`                                                                                                  |
| `--cor-sidebar-texto`          | `#dfe8ff`               | igual                  | `.sidebar`                                                                                                         |
| `--cor-sidebar-texto-suave`    | `#94a4c3`               | igual                  | `.brand small`                                                                                                     |
| `--cor-sidebar-legenda`        | `#7587a9`               | igual                  | `.nav-caption`                                                                                                     |
| `--cor-sidebar-link`           | `#a9b8d2`               | igual                  | `.nav-link`                                                                                                        |
| `--cor-sidebar-rodape-fundo`   | `#13213d`               | igual                  | `.sidebar-bottom`                                                                                                  |
| `--cor-sidebar-rodape-borda`   | `#243453`               | igual                  | `.sidebar-bottom`                                                                                                  |
| `--cor-sidebar-rodape-titulo`  | `#dce7fc`               | igual                  | `.sidebar-bottom strong`                                                                                           |
| `--cor-pulso`                  | `#37cc9a`               | igual                  | `.mini-pulse`                                                                                                      |
| `--cor-texto`                  | `#17223b`               | `#e8edf9`              | `body`, `.searchbox input`, `.dialog` e mais 17                                                                    |
| `--cor-texto-suave`            | `#5d677e`               | `#a9b3ca`              | `th`, `.breadcrumbs`, `.user-info small` e mais 14                                                                 |
| `--cor-texto-discreto`         | `#9aa3b3`               | `#a9b3ca`              | `.stat-caption`, `.empty`                                                                                          |
| `--cor-texto-auxiliar`         | `#667085`               | `#a9b3ca`              | `td small`, `footer`                                                                                               |
| `--cor-texto-inverso`          | `#fff`                  | igual                  | `.brand-icon`, `.brand strong`, `.nav-link:hover` e mais 7                                                         |
| `--cor-fundo`                  | `#f5f7fb`               | `#0e1424`              | `body`                                                                                                             |
| `--cor-superficie`             | `#fff`                  | `#151d33`              | `.topbar`, `.button.ghost`, `.stat-card` e mais 2                                                                  |
| `--cor-borda`                  | `#e7eaf1`               | `#2d3957`              | `.topbar`, `.stat-card`, `.item-row` e mais 17                                                                     |
| `--cor-breadcrumb-separador`   | `#6b7690`               | `#8c98b2`              | `.breadcrumbs span`                                                                                                |
| `--cor-breadcrumb-atual`       | `#424e65`               | `#a9b3ca`              | `.breadcrumbs strong`                                                                                              |
| `--cor-avatar-fundo`           | `#eae8fd`               | `#2a2f63`              | `.avatar`                                                                                                          |
| `--cor-avatar-texto`           | `#6758ca`               | `#d4d0ff`              | `.avatar`                                                                                                          |
| `--cor-demo-fundo`             | `#e9f6f0`               | `#12372b`              | `.demo`                                                                                                            |
| `--cor-demo-texto`             | `#12704b`               | `#7ee0b4`              | `.demo`                                                                                                            |
| `--cor-eyebrow`                | `#625bd0`               | `#b6b0ff`              | `.eyebrow`                                                                                                         |
| `--cor-sucesso`                | `#147a54`               | `#7ee0b4`              | `.state-badge.good`, `.state-badge.sol-aprovado`                                                                   |
| `--cor-sucesso-fundo`          | `#eaf9f1`               | `#12372b`              | `.state-badge.good`, `.state-badge.sol-aprovado`                                                                   |
| `--cor-alerta`                 | `#8a5a12`               | `#f2c46b`              | `.form-warning`, `.login-caps`, `.state-badge.sol-pendente` e mais 3                                               |
| `--cor-alerta-fundo`           | `#fff6e5`               | `#352a10`              | `.form-warning`, `.state-badge.sol-pendente`, `.decisao-aviso` e mais 2                                            |
| `--cor-alerta-borda`           | `#e6b765`               | `#8a6a22`              | `.form-warning`                                                                                                    |
| `--cor-perigo`                 | `#be4a42`               | `#ff9d95`              | `.field-error`, `.form-grid input[aria-invalid='true']`, `.load-error` e mais 5                                    |
| `--cor-perigo-fundo`           | `#fff0ee`               | `#431f1d`              | `.state-badge.zero`, `.state-badge.sol-recusado`                                                                   |
| `--cor-recusa-texto`           | `#a63e37`               | `#ff9d95`              | `.state-badge.sol-recusado`                                                                                        |
| `--cor-erro-fundo`             | `#fff0ee`               | `#3a1b1a`              | `.load-error`, `.form-alert`                                                                                       |
| `--cor-erro-fundo-suave`       | `#fff7f6`               | `#3a1b1a`              | `.form-alert`                                                                                                      |
| `--cor-erro-borda`             | `var(--cor-perigo)`     | `#a0504a`              | `.form-alert`, `[data-tema-ativo='escuro'] .load-error`                                                            |
| `--cor-botao-secundario-texto` | `#59637a`               | `#c9d2e6`              | `.button.ghost`                                                                                                    |
| `--cor-botao-secundario-hover` | `#f8f9fe`               | `#1d2745`              | `.button.ghost:hover`                                                                                              |
| `--cor-botao-perigo`           | `var(--cor-perigo)`     | `#b3382f`              | `.button.danger`                                                                                                   |
| `--cor-botao-perigo-hover`     | `#a63e37`               | `#c4443a`              | `.button.danger:hover`                                                                                             |
| `--cor-botao-secundario-borda` | `var(--cor-borda)`      | `#3a4766`              | `.button.ghost`                                                                                                    |
| `--cor-link-acao`              | `#625bd3`               | `#b6b0ff`              | `.text-button`                                                                                                     |
| `--cor-fechar-fundo`           | `#f2f3f8`               | `#27314c`              | `.close-btn`                                                                                                       |
| `--cor-fechar-texto`           | `#6c7585`               | `#c9d2e6`              | `.close-btn`                                                                                                       |
| `--cor-stat-titulo`            | `#727d92`               | `#a9b3ca`              | `.stat-heading`                                                                                                    |
| `--cor-icone-fundo`            | `#f1efff`               | `#262b5c`              | `.stat-icon`                                                                                                       |
| `--cor-icone-texto`            | `#7065de`               | `#cfcbff`              | `.stat-icon`                                                                                                       |
| `--cor-icone-alerta-fundo`     | `#fff4e5`               | `#3a2c10`              | `.stat-icon.warn`                                                                                                  |
| `--cor-icone-alerta-texto`     | `#c88521`               | `#f2c46b`              | `.stat-icon.warn`                                                                                                  |
| `--cor-tag-fundo`              | `#eeefff`               | `#262b5c`              | `.tag.blue`                                                                                                        |
| `--cor-tag-texto`              | `#7369d7`               | `#cfcbff`              | `.tag.blue`                                                                                                        |
| `--cor-item-legenda`           | `#a0a6b2`               | `#a9b3ca`              | `.item-sub`                                                                                                        |
| `--cor-quantidade-fundo`       | `#fff3e6`               | `#3a2c10`              | `.qty-tag`                                                                                                         |
| `--cor-quantidade-texto`       | `#bb7b28`               | `#f2c46b`              | `.qty-tag`                                                                                                         |
| `--cor-estoque-baixo-texto`    | `#bd7c25`               | `#f2c46b`              | `.state-badge.low`                                                                                                 |
| `--cor-estoque-baixo-fundo`    | `#fff3e1`               | `#3a2c10`              | `.state-badge.low`                                                                                                 |
| `--cor-estoque-zerado-texto`   | `#c14440`               | `#ff9d95`              | `.state-badge.zero`                                                                                                |
| `--cor-neutro-texto`           | `#4a5468`               | `#c4cde0`              | `.state-badge.neutral`                                                                                             |
| `--cor-neutro-fundo`           | `#eef0f5`               | `#27314c`              | `.state-badge.neutral`                                                                                             |
| `--cor-detalhe-removido`       | `#5b6577`               | `#a9b3ca`              | `.removed-detail`                                                                                                  |
| `--cor-entrada-fundo`          | `#ecf9f3`               | `#12372b`              | `.movement-type`                                                                                                   |
| `--cor-entrada-texto`          | `#258969`               | `#7ee0b4`              | `.movement-type`                                                                                                   |
| `--cor-saida-fundo`            | `#fff3eb`               | `#3a2c10`              | `.movement-type.saida`                                                                                             |
| `--cor-saida-texto`            | `#bd7951`               | `#f2c46b`              | `.movement-type.saida`                                                                                             |
| `--cor-ajustado-texto`         | `#4b3fb5`               | `#cfcbff`              | `.int-tag`, `.state-badge.sol-ajustado`                                                                            |
| `--cor-ajustado-fundo`         | `#ece9ff`               | `#2f2a66`              | `.int-tag`, `.state-badge.sol-ajustado`                                                                            |
| `--cor-busca-borda`            | `#e3e6ee`               | `#3a4766`              | `.searchbox`, `.filters select`                                                                                    |
| `--cor-busca-icone`            | `#9fa8b9`               | `#a9b3ca`              | `.searchbox span`                                                                                                  |
| `--cor-filtro-texto`           | `#607086`               | `var(--cor-texto)`     | `.filters select`                                                                                                  |
| `--cor-th-fundo`               | `#fafbfe`               | `#1b2540`              | `th`                                                                                                               |
| `--cor-td-borda`               | `#eff1f5`               | `var(--cor-borda)`     | `td`                                                                                                               |
| `--cor-td-texto`               | `#5b6577`               | `#c9d2e6`              | `td`                                                                                                               |
| `--cor-td-destaque`            | `#26304a`               | `var(--cor-texto)`     | `td strong`                                                                                                        |
| `--cor-tabela-rodape`          | `#9aa5b5`               | `#a9b3ca`              | `.table-footer`                                                                                                    |
| `--cor-link-tabela`            | `#655cd1`               | `#b6b0ff`              | `.table-actions button`                                                                                            |
| `--cor-link-tabela-perigo`     | `#c75c59`               | `#ff9d95`              | `.table-actions button.danger`                                                                                     |
| `--cor-info-rotulo`            | `#9ca4b1`               | `#a9b3ca`              | `.info-grid b`                                                                                                     |
| `--cor-nota-borda`             | `#857cec`               | igual                  | `.note`                                                                                                            |
| `--cor-nota-fundo`             | `#f6f4ff`               | `#1f2447`              | `.note`                                                                                                            |
| `--cor-nota-texto`             | `#6d65a0`               | `#cfcbff`              | `.note`                                                                                                            |
| `--cor-campo-fundo`            | `#fff`                  | `#0e1424`              | `.searchbox input`, `.filters select`, `.form-grid input` e mais 2                                                 |
| `--cor-campo-leitura-fundo`    | `#f5f7fb`               | `#1b2540`              | `.form-grid input[readonly]`                                                                                       |
| `--cor-campo-borda`            | `#dfe4ec`               | `#3a4766`              | `.form-grid input`, `.form-grid .sol-nivel`, `.tema-opcao` e mais 3                                                |
| `--cor-campo-contorno`         | `#8275dd`               | `#a9a3ff`              | `.sol-grid textarea`, `.decisao-bloco textarea`                                                                    |
| `--cor-campo-contorno-base`    | `#8275dd`               | igual                  | `.form-grid input`                                                                                                 |
| `--cor-rotulo-campo`           | `#525e72`               | `#c9d2e6`              | `.form-grid label`, `.form-grid input[readonly]`, `.tema-grupo legend` e mais 2                                    |
| `--cor-selecao-fundo`          | `#f3f1ff`               | `#232a55`              | `.tema-opcao:has(input:checked)`, `.sol-nivel:has(input:checked)`, `.sol-resumo` e mais 2                          |
| `--cor-item-selecionado-borda` | `#6459db`               | `#a9a3ff`              | `.int-item[aria-pressed='true']`                                                                                   |
| `--cor-aba-texto`              | `#4a5468`               | `#b4bed3`              | `.subtab`                                                                                                          |
| `--cor-fundo-dialogo`          | `rgba(9, 18, 37, 0.56)` | `rgba(2, 6, 16, 0.72)` | `.dialog::backdrop`                                                                                                |
| `--cor-toast-fundo`            | `#172b44`               | igual                  | `.toast`, `.toast-item`                                                                                            |
| `--cor-toast-aviso`            | `#8a5a12`               | igual                  | `.toast-aviso`                                                                                                     |
| `--cor-toast-erro`             | `#8f2f29`               | igual                  | `.toast-erro`                                                                                                      |
| `--cor-toast-fechar-borda`     | `#ffffff99`             | igual                  | `.toast-fechar`                                                                                                    |
| `--cor-toast-fechar-hover`     | `#ffffff26`             | igual                  | `.toast-fechar:hover`                                                                                              |
| `--cor-placeholder`            | (não definido)          | `#8f9ab3`              | `[data-tema-ativo='escuro'] .form-grid input::placeholder`                                                         |

### Sombras

| Token                     | Claro                                | Escuro                          | Onde é usado                |
| ------------------------- | ------------------------------------ | ------------------------------- | --------------------------- |
| `--sombra-cartao`         | `0 7px 24px rgba(24, 37, 68, 0.045)` | `0 7px 24px rgba(0, 0, 0, 0.4)` | `.stat-card`, `.login-card` |
| `--sombra-menu-ativo`     | `inset 3px 0 #837afb`                | igual                           | `.nav-link.active`          |
| `--sombra-pulso`          | `0 0 0 5px #235043`                  | igual                           | `.mini-pulse`               |
| `--sombra-botao-primario` | `0 3px 8px #655ad92a`                | igual                           | `.button.primary`           |
| `--sombra-dialogo`        | `0 25px 80px #101b3359`              | igual                           | `.dialog`                   |
| `--sombra-toast`          | `0 12px 35px #101c3c44`              | igual                           | `.toast`, `.toast-item`     |
| `--sombra-botao-perigo`   | `0 3px 8px #be4a422a`                | igual                           | `.button.danger`            |

### Raios de borda

| Token             | Claro  | Escuro | Onde é usado                                             |
| ----------------- | ------ | ------ | -------------------------------------------------------- |
| `--raio-minimo`   | `4px`  | igual  | `.link-btn:focus-visible`                                |
| `--raio-etiqueta` | `6px`  | igual  | `.tag`, `.qty-tag`, `.int-tag` e mais 1                  |
| `--raio-compacto` | `7px`  | igual  | `.toast-fechar`                                          |
| `--raio-campo`    | `8px`  | igual  | `.close-btn`, `.form-grid input`, `.form-alert` e mais 6 |
| `--raio-botao`    | `9px`  | igual  | `.button`, `.stat-icon`, `.movement-type` e mais 3       |
| `--raio-bloco`    | `10px` | igual  | `.nav-link`, `.contador`, `.info-grid div` e mais 6      |
| `--raio-rodape`   | `12px` | igual  | `.sidebar-bottom`                                        |
| `--raio-logo`     | `13px` | igual  | `.brand-icon`                                            |
| `--raio-cartao`   | `14px` | igual  | `.stat-card`                                             |
| `--raio-login`    | `16px` | igual  | `.login-card`                                            |
| `--raio-dialogo`  | `17px` | igual  | `.dialog`                                                |
| `--raio-pilula`   | `30px` | igual  | `.pill`                                                  |
| `--raio-circulo`  | `50%`  | igual  | `.mini-pulse`, `.avatar`                                 |

### Fonte

| Token             | Claro                                                                        | Escuro | Onde é usado |
| ----------------- | ---------------------------------------------------------------------------- | ------ | ------------ |
| `--fonte-familia` | `Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, |

    sans-serif` | igual | `body` |

| `--fonte-micro` | `10px` | igual | `footer`, `.nav-caption`, `.eyebrow` e mais 1 |
| `--fonte-mini` | `11px` | igual | `th`, `td small`, `.brand small` e mais 13 |
| `--fonte-pequena` | `12px` | igual | `td`, `td strong`, `.sidebar-bottom strong` e mais 27 |
| `--fonte-media` | `13px` | igual | `.breadcrumbs`, `.item-name`, `.load-error` e mais 18 |
| `--fonte-base` | `14px` | igual | `body`, `.perfil-grid h3`, `.dialog-text` e mais 3 |
| `--fonte-subtitulo` | `15px` | igual | `h3` |
| `--fonte-grande` | `16px` | igual | `h2`, `.nav-link span`, `.movement-type` e mais 1 |
| `--fonte-menu` | `21px` | igual | `.brand strong`, `.nav-link span` |
| `--fonte-titulo` | `22px` | igual | `.searchbox span`, `.info-panel h2`, `.dialog-top h2` e mais 1 |
| `--fonte-metrica-celular` | `24px` | igual | `.stat-number` |
| `--fonte-logo` | `26px` | igual | `.brand-icon` |
| `--fonte-metrica` | `28px` | igual | `.stat-number` |
| `--fonte-pagina` | `29px` | igual | `h1` |

## 4. Breakpoints

Variáveis CSS não funcionam dentro de `@media`, então os breakpoints são só **documentados** (também em comentário no início do `styles.css`):

| Nome    | Largura | Consulta                     |
| ------- | ------- | ---------------------------- |
| tablet  | 1050 px | `@media (max-width: 1050px)` |
| celular | 700 px  | `@media (max-width: 700px)`  |

Não há consulta `min-width` nem `@media (prefers-color-scheme)`: o tema escuro é decidido pelo JavaScript (`data-tema-ativo`). A 1050 px a barra lateral encolhe (205 px), os cartões da Visão geral passam para 2 colunas e as grades de duas colunas viram uma. A 700 px a barra lateral vira uma faixa no topo, o menu rola na horizontal, o nome e a etiqueta "Demonstração" saem da barra superior e os formulários passam para uma coluna.

## 5. Escala de espaçamento e tipografia

**Espaçamento.** Não foi criada a escala `--espaco-1..6`. Os valores usados hoje não seguem uma escala regular (há 4, 6, 8, 10, 12, 14, 15, 16, 18, 20, 22, 24, 28 e 30 px, além de combinações como `17px 22px`), e trocá-los por uma escala mudaria o resultado calculado, o que esta parte não pode fazer. Quando a escala existir (cartões 19 e 20), os valores serão normalizados junto.

**Fonte.** `--fonte-familia` guarda a pilha (`Inter` só vale se estiver instalada; não há `@font-face`). Os tamanhos são tokens em `px`, com o mesmo valor de antes: `--fonte-micro` 10, `--fonte-mini` 11, `--fonte-pequena` 12, `--fonte-media` 13, `--fonte-base` 14 (texto do `body`), `--fonte-subtitulo` 15, `--fonte-grande` 16, `--fonte-menu` 21, `--fonte-titulo` 22, `--fonte-metrica-celular` 24, `--fonte-logo` 26, `--fonte-metrica` 28 e `--fonte-pagina` 29. Os `clamp()` do `.stat-number` ficam literais. Não foi usado `rem`: trocar de `px` para `rem` mudaria o texto de quem aumentou a fonte padrão do navegador.

## 6. Como conferir que nada mudou na tela

`scripts/comparar-telas.js` fotografa o app em 38 estados, nos temas claro e escuro e em 1280 px e 390 px (152 imagens), e compara duas execuções. Não precisa de dependência além do Playwright que o projeto já usa.

Estados: primeiro acesso (vazio e com erro), tela de entrada (normal e com erro), troca obrigatória de senha, as abas Visão geral, Produtos, Movimentações e Sobre, as abas internas de Configurações (Meu perfil, Usuários e permissões, Liberação de acesso, Solicitação e Minhas solicitações), os diálogos de produto, ajuste, exclusão, movimentação, decisão (aprovar e recusar), mudar perfil e redefinir senha, com erros de formulário, os avisos (toast), os estados de passar o mouse e de foco por teclado e a faixa de servidor indisponível.

```
# antes de mexer no CSS (ou com o CSS da develop): linha de base
node scripts/comparar-telas.js capturar /tmp/telas-antes

# depois de mexer
node scripts/comparar-telas.js capturar /tmp/telas-depois

# compara
node scripts/comparar-telas.js comparar /tmp/telas-antes /tmp/telas-depois
```

O comando `comparar` sai com código 1 se algum estado diferir. Ele compara de duas formas:

1. **Pixel a pixel**: as duas imagens são carregadas numa página do Playwright e comparadas num `canvas`. O Chromium às vezes varia 1 ou 2 pixels de antialiasing (cantos arredondados) entre duas execuções do mesmo CSS, por isso a tolerância padrão é de 16 níveis por canal. Use `--tolerancia 0` para exigir pixels idênticos (a linha de base contra ela mesma pode acusar poucas dezenas de pixels de ruído).
2. **Estilo computado**, exato e sem tolerância: para cada elemento visível, `getComputedStyle` com cor, fundo, bordas, raio, sombra, contorno, fonte, espaçamentos, tamanho e outras propriedades; nos estados principais também com `:hover`/`:active` e `:focus`/`:focus-visible` forçados em cada elemento interativo. Uma cor trocada por engano em um estado que a imagem não mostra aparece aqui.

Cada estado gera um `.png` e um `.json`, nomeados `<tema>-<largura>-<n>-<estado>`. O script sobe um servidor próprio com os dados de exemplo numa pasta temporária (como os testes e2e) e usa data fixa; não toca em `server/data`.

**Instabilidade conhecida:** a 390 px, os estados com a tabela de produtos rolada na horizontal (diálogo de exclusão e os de hover e foco logo depois) podem sair com a tabela pintada em outra posição, com milhares de pixels diferentes e **0 estilos diferentes**, mesmo comparando o CSS antigo com ele mesmo. Se só esses estados acusarem diferença, capture a linha de base duas vezes e compare uma com a outra: se a diferença também aparecer ali, é ruído da captura, não do CSS.

## 7. Pontos de atenção

- **Classes duplicadas e nomes em português e inglês** (`.text-button` e `.link-action`, `.eyebrow` e `.label-overline`, `.form-alert` com duas regras): continuam como estavam. Cartão 18, parte 2.
- **Foco do campo de busca** (D14): `.searchbox input` ainda tem `outline: none`, sem outro indicador de foco. Cartão 19.
- **Contraste e responsividade**: não foram alterados. Cartões 19 e 20.
- **Seletor por id**: `#page-title:focus` (tira o contorno do título que recebe foco depois do login), `#decisao-dialog` e `#decisao-bloco-*`.
- `.hidden` e `[hidden]` escondem sempre (`display: none !important`). Regras que mudam `display` de um elemento que também pode receber `hidden` precisam de uma regra `[hidden]` própria (`.link-btn[hidden]`, `.int-vazio[hidden]`, `.int-rodape[hidden]`, `.int-tag[hidden]`, `.decisao-bloco[hidden]`, `.form-hint[hidden]`).
