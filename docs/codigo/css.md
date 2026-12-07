# CSS (`styles.css`)

Versão documentada: StockLab v1.5, cartão 18 (issue #20). Parte 1: formatação, seções e tokens. Parte 2: classes no padrão BEM em português (seção 8), mapa antigo para novo (seção 9) e classes duplicadas unificadas (seção 10).

Voltar ao [README](README.md).

> [!NOTE]
> Este documento substitui a versão antiga, que descrevia o `styles.css` minificado em uma linha por número de linha (`L1`, `L2`...). Esses números deixaram de existir com a formatação. Os demais documentos desta pasta citam o `styles.css` por seletor, sem número de linha; se aparecer uma referência `styles.css` Lnn, ela é histórica: procure o seletor.

## 1. Visão geral

- Arquivo único (`index.html`: `<link rel="stylesheet" href="styles.css">`), escrito à mão, sem pré-processador, sem `@import` e sem framework. Formatado com o Prettier (`npm run format`; `npm run format:check` confere).
- Cores, raios, sombras e fonte vêm de **tokens** (variáveis CSS) declarados no `:root`. Nenhuma cor hexadecimal ou `rgb()` fica fora dos dois blocos de tokens (`:root` e `:root[data-tema-ativo="escuro"]`).
- O tema é escolhido pelo atributo `data-tema-ativo` do `<html>` (`claro` ou `escuro`), definido por um script no `<head>` do `index.html` e pelo `app.js` (função `aplicarTema`). Escolher o tema escuro só troca o valor dos tokens: quase nenhuma regra de componente conhece o tema.
- **Mobile-first** (cartão 20): o estilo base é o do celular e duas larguras de quebra somam regras, sempre `min-width`: 640 px (tablet) e 960 px (desktop). Ver seção 4.
- Não há `transition`, `animation` nem `@keyframes` (só o reset de `prefers-reduced-motion`, que zera durações, cartão 19). Há um `@supports (width: 1cqw)` para a fonte dos números dos cartões.

## 2. Estrutura do arquivo

O arquivo segue esta ordem. Cada seção começa por um comentário de cabeçalho e, nos componentes, cada subseção tem um comentário próprio.

| Seção          | O que tem                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Tokens      | `:root` (tema claro) e `:root[data-tema-ativo="escuro"]` (só o que muda), mais a documentação dos breakpoints e da escala de espaçamento                                                             |
| 2. Base        | `*`, `body`, títulos, `select`, `table`, `th`, `td`, `footer`, `[hidden]`                                                                                                                            |
| 3. Layout      | estrutura da página, barra lateral, barra superior, cabeçalho da página e grades de conteúdo                                                                                                         |
| 4. Componentes | botões, cartões e painéis, etiquetas, listas, busca e filtros, tabelas, informações, diálogos, formulários, avisos, login, abas de Configurações, preferências, solicitação, liberação e integrantes |
| 5. Utilitários | `.oculto`                                                                                                                                                                                            |
| 6. Tema escuro | as poucas regras do tema escuro que não viraram token                                                                                                                                                |

**As media queries ficam junto de cada subseção**, no fim dela, e não em uma seção só no fim do arquivo. É de propósito: uma `@media` tem a mesma especificidade da regra comum, então quem vem depois vence. Juntar todas no fim mudaria o resultado de regras que têm a mesma especificidade e vêm depois, como as do tema escuro. A ordem relativa de duas regras que podem valer para o mesmo elemento, com a mesma especificidade e propriedades em comum, foi preservada (conferida pela comparação de telas e de estilos computados, seção 6).

### 2.1 Regras que não seguem a ordem das seções

- `[data-tema-ativo="escuro"] .formulario input` (contorno do campo no foco) fica no fim de **Formulários**, e não em **Tema escuro**. Os campos de marcar de `.solicitacao__permissao input:focus-visible` e `.integrantes__permissao input:focus-visible` vêm depois e redefinem o contorno; se a regra escura fosse para o fim do arquivo, passaria a vencer essas duas.
- `.cartao-resumo__valor` aparece quatro vezes seguidas na subseção **Cartões e painéis** (base, `@media`, `clamp()` e `@supports`) porque a ordem entre elas é o que define o tamanho final.
- `.alerta-formulario` e `.notificacao` tinham duas regras cada (a segunda vencia a primeira). Na parte 2 foram fundidas em uma só, com o valor que já valia (seção 10).

## 3. Tokens

Todos os nomes são em português e dizem o papel (`--cor-*`, `--sombra-*`, `--raio-*`, `--fonte-*`). Um token que muda no tema escuro tem o valor claro no `:root` e o valor escuro em `:root[data-tema-ativo="escuro"]`; quem usa escreve só `var(--cor-...)`.

### 3.1 Como o tema escuro funcionava antes e como funciona agora

Antes, o tema escuro era um bloco de ~50 regras do tipo `[data-tema-ativo="escuro"] .barra-topo { background: #151d33 }`, cada uma com cores soltas. Agora cada cor foi para um token e a regra do componente usa `var()`. Foram mantidas, na seção 6, só as regras que não cabem em token:

- as que só trocam uma propriedade por outro token já existente (`border-bottom-color: var(--cor-borda)`, `color: var(--cor-texto)`), que não têm cor literal;
- `.formulario input::placeholder` (no tema claro o navegador escolhe a cor do texto de exemplo, por isso o token `--cor-placeholder` só existe no tema escuro);
- `.erro-carregamento` (a borda de baixo do aviso de erro de carregamento usa outra cor no escuro e as demais bordas não existem);
- `.formulario input[aria-invalid="true"]`, `.formulario select[aria-invalid="true"]` e os campos de texto que só trocam a cor do texto.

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

| Token                          | Claro                   | Escuro                 | Onde é usado                                                                                                            |
| ------------------------------ | ----------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `--cor-primaria`               | `#6459db`               | igual                  | `.botao.botao--primario`, `.botao.botao--primario:disabled:hover`, `.tabela-permissoes input[type='checkbox']` e mais 9 |
| `--cor-primaria-forte`         | `#5145c6`               | igual                  | `.botao.botao--primario:hover`, `.contador`                                                                             |
| `--cor-foco`                   | `var(--cor-primaria)`   | `#a9a3ff`              | `.botao-link:focus-visible`, `.dialogo .botao:focus-visible`, `[data-tema-ativo='escuro'] .formulario input` e mais 2   |
| `--cor-link-botao`             | `var(--cor-primaria)`   | `#b6b0ff`              | `.botao-link`                                                                                                           |
| `--cor-selecao-borda`          | `var(--cor-primaria)`   | `#8b83f0`              | `.subabas__aba[aria-selected='true']`, `.tema__opcao:has(input:checked)`                                                |
| `--cor-marca-fundo`            | `#7567ff`               | igual                  | `.marca__icone`                                                                                                         |
| `--cor-marca-ponto`            | `#b1aafa`               | igual                  | `.marca__ponto`                                                                                                         |
| `--cor-sidebar-fundo`          | `#0d1730`               | igual                  | `.barra-lateral`                                                                                                        |
| `--cor-menu-hover-fundo`       | `#142240`               | igual                  | `.navegacao__link:hover`                                                                                                |
| `--cor-sidebar-texto`          | `#dfe8ff`               | igual                  | `.barra-lateral`                                                                                                        |
| `--cor-sidebar-texto-suave`    | `#94a4c3`               | igual                  | `.marca small`                                                                                                          |
| `--cor-sidebar-legenda`        | `#7587a9`               | igual                  | `.barra-lateral__legenda`                                                                                               |
| `--cor-rotulo-sobretitulo`     | `#61759c`               | `#7587a9`              | `.rotulo-sobretitulo` (cartão 19: separado da legenda da barra lateral para ter contraste AA sobre branco)              |
| `--cor-sidebar-link`           | `#a9b8d2`               | igual                  | `.navegacao__link`                                                                                                      |
| `--cor-sidebar-rodape-fundo`   | `#13213d`               | igual                  | `.barra-lateral__rodape`                                                                                                |
| `--cor-sidebar-rodape-borda`   | `#243453`               | igual                  | `.barra-lateral__rodape`                                                                                                |
| `--cor-sidebar-rodape-titulo`  | `#dce7fc`               | igual                  | `.barra-lateral__rodape strong`                                                                                         |
| `--cor-pulso`                  | `#37cc9a`               | igual                  | `.barra-lateral__pulso`                                                                                                 |
| `--cor-texto`                  | `#17223b`               | `#e8edf9`              | `body`, `.caixa-busca input`, `.dialogo` e mais 17                                                                      |
| `--cor-texto-suave`            | `#5d677e`               | `#a9b3ca`              | `th`, `.barra-topo__trilha`, `.usuario__info small` e mais 14                                                           |
| `--cor-texto-discreto`         | `#69758b`               | `#a9b3ca`              | `.cartao-resumo__legenda`, `.estado-vazio`                                                                              |
| `--cor-texto-auxiliar`         | `#667085`               | `#a9b3ca`              | `td small`, `footer`                                                                                                    |
| `--cor-texto-inverso`          | `#fff`                  | igual                  | `.marca__icone`, `.marca strong`, `.navegacao__link:hover` e mais 7                                                     |
| `--cor-fundo`                  | `#f5f7fb`               | `#0e1424`              | `body`                                                                                                                  |
| `--cor-superficie`             | `#fff`                  | `#151d33`              | `.barra-topo`, `.botao.botao--fantasma`, `.cartao-resumo` e mais 2                                                      |
| `--cor-borda`                  | `#e7eaf1`               | `#2d3957`              | `.barra-topo`, `.cartao-resumo`, `.item-lista` e mais 17                                                                |
| `--cor-breadcrumb-separador`   | `#6b7690`               | `#8c98b2`              | `.barra-topo__trilha span`                                                                                              |
| `--cor-breadcrumb-atual`       | `#424e65`               | `#a9b3ca`              | `.barra-topo__trilha strong`                                                                                            |
| `--cor-avatar-fundo`           | `#eae8fd`               | `#2a2f63`              | `.avatar`                                                                                                               |
| `--cor-avatar-texto`           | `#6758ca`               | `#d4d0ff`              | `.avatar`                                                                                                               |
| `--cor-demo-fundo`             | `#e9f6f0`               | `#12372b`              | `.pilula--demonstracao`                                                                                                 |
| `--cor-demo-texto`             | `#12704b`               | `#7ee0b4`              | `.pilula--demonstracao`                                                                                                 |
| `--cor-eyebrow`                | `#625bd0`               | `#b6b0ff`              | `.rotulo-sobretitulo.rotulo-sobretitulo--destaque`                                                                      |
| `--cor-sucesso`                | `#147a54`               | `#7ee0b4`              | `.selo.selo--sucesso`, `.selo.selo--aprovado`                                                                           |
| `--cor-sucesso-fundo`          | `#eaf9f1`               | `#12372b`              | `.selo.selo--sucesso`, `.selo.selo--aprovado`                                                                           |
| `--cor-alerta`                 | `#8a5a12`               | `#f2c46b`              | `.aviso-formulario`, `.login__maiusculas`, `.selo.selo--pendente` e mais 3                                              |
| `--cor-alerta-fundo`           | `#fff6e5`               | `#352a10`              | `.aviso-formulario`, `.selo.selo--pendente`, `.decisao__aviso` e mais 2                                                 |
| `--cor-alerta-borda`           | `#e6b765`               | `#8a6a22`              | `.aviso-formulario`                                                                                                     |
| `--cor-perigo`                 | `#be4a42`               | `#ff9d95`              | `.formulario__erro`, `.formulario input[aria-invalid='true']`, `.erro-carregamento` e mais 5                            |
| `--cor-perigo-fundo`           | `#fff0ee`               | `#431f1d`              | `.selo.selo--estoque-zerado`, `.selo.selo--recusado`                                                                    |
| `--cor-recusa-texto`           | `#a63e37`               | `#ff9d95`              | `.selo.selo--recusado`                                                                                                  |
| `--cor-erro-fundo`             | `#fff0ee`               | `#3a1b1a`              | `.erro-carregamento`, `.alerta-formulario`                                                                              |
| `--cor-erro-fundo-suave`       | `#fff7f6`               | `#3a1b1a`              | `.alerta-formulario`                                                                                                    |
| `--cor-erro-borda`             | `var(--cor-perigo)`     | `#a0504a`              | `.alerta-formulario`, `[data-tema-ativo='escuro'] .erro-carregamento`                                                   |
| `--cor-botao-secundario-texto` | `#59637a`               | `#c9d2e6`              | `.botao.botao--fantasma`                                                                                                |
| `--cor-botao-secundario-hover` | `#f8f9fe`               | `#1d2745`              | `.botao.botao--fantasma:hover`                                                                                          |
| `--cor-botao-perigo`           | `var(--cor-perigo)`     | `#b3382f`              | `.botao.botao--perigo`                                                                                                  |
| `--cor-botao-perigo-hover`     | `#a63e37`               | `#c4443a`              | `.botao.botao--perigo:hover`                                                                                            |
| `--cor-botao-secundario-borda` | `var(--cor-borda)`      | `#3a4766`              | `.botao.botao--fantasma`                                                                                                |
| `--cor-link-acao`              | `#625bd3`               | `#b6b0ff`              | `.botao-texto`                                                                                                          |
| `--cor-fechar-fundo`           | `#f2f3f8`               | `#27314c`              | `.dialogo__fechar`                                                                                                      |
| `--cor-fechar-texto`           | `#656e7d`               | `#c9d2e6`              | `.dialogo__fechar`                                                                                                      |
| `--cor-stat-titulo`            | `#6b758a`               | `#a9b3ca`              | `.cartao-resumo__titulo`                                                                                                |
| `--cor-icone-fundo`            | `#f1efff`               | `#262b5c`              | `.cartao-resumo__icone`                                                                                                 |
| `--cor-icone-texto`            | `#6458db`               | `#cfcbff`              | `.cartao-resumo__icone`                                                                                                 |
| `--cor-icone-alerta-fundo`     | `#fff4e5`               | `#3a2c10`              | `.cartao-resumo__icone.cartao-resumo__icone--alerta`                                                                    |
| `--cor-icone-alerta-texto`     | `#966419`               | `#f2c46b`              | `.cartao-resumo__icone.cartao-resumo__icone--alerta`                                                                    |
| `--cor-tag-fundo`              | `#eeefff`               | `#262b5c`              | `.etiqueta.etiqueta--azul`                                                                                              |
| `--cor-tag-texto`              | `#665bd3`               | `#cfcbff`              | `.etiqueta.etiqueta--azul`                                                                                              |
| `--cor-item-legenda`           | `#6c7485`               | `#a9b3ca`              | `.item-lista__subtitulo`                                                                                                |
| `--cor-quantidade-fundo`       | `#fff3e6`               | `#3a2c10`              | `.selo.selo--quantidade`                                                                                                |
| `--cor-quantidade-texto`       | `#976420`               | `#f2c46b`              | `.selo.selo--quantidade`                                                                                                |
| `--cor-estoque-baixo-texto`    | `#97631d`               | `#f2c46b`              | `.selo.selo--estoque-baixo`                                                                                             |
| `--cor-estoque-baixo-fundo`    | `#fff3e1`               | `#3a2c10`              | `.selo.selo--estoque-baixo`                                                                                             |
| `--cor-estoque-zerado-texto`   | `#c14440`               | `#ff9d95`              | `.selo.selo--estoque-zerado`                                                                                            |
| `--cor-neutro-texto`           | `#4a5468`               | `#c4cde0`              | `.selo.selo--neutro`                                                                                                    |
| `--cor-neutro-fundo`           | `#eef0f5`               | `#27314c`              | `.selo.selo--neutro`                                                                                                    |
| `--cor-detalhe-removido`       | `#5b6577`               | `#a9b3ca`              | `.item-lista__detalhe-removido`                                                                                         |
| `--cor-entrada-fundo`          | `#ecf9f3`               | `#12372b`              | `.movimentacao__tipo`                                                                                                   |
| `--cor-entrada-texto`          | `#227d60`               | `#7ee0b4`              | `.movimentacao__tipo`                                                                                                   |
| `--cor-saida-fundo`            | `#fff3eb`               | `#3a2c10`              | `.movimentacao__tipo.movimentacao__tipo--saida`                                                                         |
| `--cor-saida-texto`            | `#9d603c`               | `#f2c46b`              | `.movimentacao__tipo.movimentacao__tipo--saida`                                                                         |
| `--cor-ajustado-texto`         | `#4b3fb5`               | `#cfcbff`              | `.integrantes__tag`, `.selo.selo--ajustado`                                                                             |
| `--cor-ajustado-fundo`         | `#ece9ff`               | `#2f2a66`              | `.integrantes__tag`, `.selo.selo--ajustado`                                                                             |
| `--cor-busca-borda`            | `#e3e6ee`               | `#3a4766`              | `.caixa-busca`, `.filtros select`                                                                                       |
| `--cor-busca-icone`            | `#68768f`               | `#a9b3ca`              | `.caixa-busca span`                                                                                                     |
| `--cor-filtro-texto`           | `#607086`               | `var(--cor-texto)`     | `.filtros select`                                                                                                       |
| `--cor-th-fundo`               | `#fafbfe`               | `#1b2540`              | `th`                                                                                                                    |
| `--cor-td-borda`               | `#eff1f5`               | `var(--cor-borda)`     | `td`                                                                                                                    |
| `--cor-td-texto`               | `#5b6577`               | `#c9d2e6`              | `td`                                                                                                                    |
| `--cor-td-destaque`            | `#26304a`               | `var(--cor-texto)`     | `td strong`                                                                                                             |
| `--cor-tabela-rodape`          | `#67768c`               | `#a9b3ca`              | `.tabela-rodape`                                                                                                        |
| `--cor-link-tabela`            | `#655cd1`               | `#b6b0ff`              | `.acoes-tabela button`                                                                                                  |
| `--cor-link-tabela-perigo`     | `#c24f4c`               | `#ff9d95`              | `.acoes-tabela button.botao--perigo`                                                                                    |
| `--cor-info-rotulo`            | `#6a7587`               | `#a9b3ca`              | `.painel__grade-informacoes b`                                                                                          |
| `--cor-nota-borda`             | `#857cec`               | igual                  | `.nota`                                                                                                                 |
| `--cor-nota-fundo`             | `#f6f4ff`               | `#1f2447`              | `.nota`                                                                                                                 |
| `--cor-nota-texto`             | `#6d65a0`               | `#cfcbff`              | `.nota`                                                                                                                 |
| `--cor-campo-fundo`            | `#fff`                  | `#0e1424`              | `.caixa-busca input`, `.filtros select`, `.formulario input` e mais 2                                                   |
| `--cor-campo-leitura-fundo`    | `#f5f7fb`               | `#1b2540`              | `.formulario input[readonly]`                                                                                           |
| `--cor-campo-borda`            | `#dfe4ec`               | `#3a4766`              | `.formulario input`, `.formulario .solicitacao__nivel`, `.tema__opcao` e mais 3                                         |
| `--cor-campo-contorno`         | `#8275dd`               | `#a9a3ff`              | `.solicitacao__grade textarea`, `.decisao__bloco textarea`                                                              |
| `--cor-campo-contorno-base`    | `#8275dd`               | igual                  | `.formulario input`                                                                                                     |
| `--cor-rotulo-campo`           | `#525e72`               | `#c9d2e6`              | `.formulario label`, `.formulario input[readonly]`, `.tema__grupo legend` e mais 2                                      |
| `--cor-selecao-fundo`          | `#f3f1ff`               | `#232a55`              | `.tema__opcao:has(input:checked)`, `.solicitacao__nivel:has(input:checked)`, `.solicitacao__resumo` e mais 2            |
| `--cor-item-selecionado-borda` | `#6459db`               | `#a9a3ff`              | `.integrantes__item[aria-pressed='true']`                                                                               |
| `--cor-aba-texto`              | `#4a5468`               | `#b4bed3`              | `.subabas__aba`                                                                                                         |
| `--cor-fundo-dialogo`          | `rgba(9, 18, 37, 0.56)` | `rgba(2, 6, 16, 0.72)` | `.dialogo::backdrop`                                                                                                    |
| `--cor-toast-fundo`            | `#172b44`               | igual                  | `.notificacao`, `.notificacao__item`                                                                                    |
| `--cor-toast-aviso`            | `#8a5a12`               | igual                  | `.notificacao__item--aviso`                                                                                             |
| `--cor-toast-erro`             | `#8f2f29`               | igual                  | `.notificacao__item--erro`                                                                                              |
| `--cor-toast-fechar-borda`     | `#ffffff99`             | igual                  | `.notificacao__fechar`                                                                                                  |
| `--cor-toast-fechar-hover`     | `#ffffff26`             | igual                  | `.notificacao__fechar:hover`                                                                                            |
| `--cor-placeholder`            | (não definido)          | `#8f9ab3`              | `[data-tema-ativo='escuro'] .formulario input::placeholder`                                                             |

### Sombras

| Token                     | Claro                                | Escuro                          | Onde é usado                |
| ------------------------- | ------------------------------------ | ------------------------------- | --------------------------- |
| `--sombra-cartao`         | `0 7px 24px rgba(24, 37, 68, 0.045)` | `0 7px 24px rgba(0, 0, 0, 0.4)` | `.cartao-resumo`, `.login__cartao` |
| `--sombra-menu-ativo`     | `inset 3px 0 #837afb`                | igual                           | `.navegacao__link.navegacao__link--ativo`          |
| `--sombra-pulso`          | `0 0 0 5px #235043`                  | igual                           | `.barra-lateral__pulso`               |
| `--sombra-botao-primario` | `0 3px 8px #655ad92a`                | igual                           | `.botao.botao--primario`           |
| `--sombra-dialogo`        | `0 25px 80px #101b3359`              | igual                           | `.dialogo`                   |
| `--sombra-toast`          | `0 12px 35px #101c3c44`              | igual                           | `.notificacao`, `.notificacao__item`     |
| `--sombra-botao-perigo`   | `0 3px 8px #be4a422a`                | igual                           | `.botao.botao--perigo`            |

### Raios de borda

| Token             | Claro  | Escuro | Onde é usado                                             |
| ----------------- | ------ | ------ | -------------------------------------------------------- |
| `--raio-minimo`   | `4px`  | igual  | `.botao-link:focus-visible`                                |
| `--raio-etiqueta` | `6px`  | igual  | `.etiqueta`, `.selo.selo--quantidade`, `.integrantes__tag` e mais 1                  |
| `--raio-compacto` | `7px`  | igual  | `.notificacao__fechar`                                          |
| `--raio-campo`    | `8px`  | igual  | `.dialogo__fechar`, `.formulario input`, `.alerta-formulario` e mais 6 |
| `--raio-botao`    | `9px`  | igual  | `.botao`, `.cartao-resumo__icone`, `.movimentacao__tipo` e mais 3       |
| `--raio-bloco`    | `10px` | igual  | `.navegacao__link`, `.contador`, `.painel__grade-informacoes div` e mais 6      |
| `--raio-rodape`   | `12px` | igual  | `.barra-lateral__rodape`                                        |
| `--raio-logo`     | `13px` | igual  | `.marca__icone`                                            |
| `--raio-cartao`   | `14px` | igual  | `.cartao-resumo`                                             |
| `--raio-login`    | `16px` | igual  | `.login__cartao`                                            |
| `--raio-dialogo`  | `17px` | igual  | `.dialogo`                                                |
| `--raio-pilula`   | `30px` | igual  | `.pilula`                                                  |
| `--raio-circulo`  | `50%`  | igual  | `.barra-lateral__pulso`, `.avatar`                                 |

### Fonte

| Token             | Claro                                                                        | Escuro | Onde é usado |
| ----------------- | ---------------------------------------------------------------------------- | ------ | ------------ |
| `--fonte-familia` | `Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, |

    sans-serif` | igual | `body` |

| `--fonte-base` | `14px` | igual | `body` e todo texto que antes usava 10 a 13 px (menor tamanho permitido, cartão 19) |
| `--fonte-subtitulo` | `15px` | igual | `h3` |
| `--fonte-grande` | `16px` | igual | `h2`, `.navegacao__link span`, `.movimentacao__tipo` e mais 1 |
| `--fonte-menu` | `21px` | igual | `.marca strong`, `.navegacao__link span` |
| `--fonte-titulo` | `22px` | igual | `.caixa-busca span`, `.painel--informacoes h2`, `.dialogo__topo h2` e mais 1 |
| `--fonte-logo` | `26px` | igual | `.marca__icone` |
| `--fonte-metrica` | `28px` | igual | `.cartao-resumo__valor` |
| `--fonte-pagina` | `29px` | igual | `h1` |

## 4. Breakpoints

Desde o cartão 20 (issue #22) o CSS é **mobile-first**: a regra comum descreve o celular e as consultas `min-width` acrescentam o que muda nas telas maiores. Variáveis CSS não funcionam dentro de `@media`, então os breakpoints são só **documentados** (também em comentário no início do `styles.css`):

| Nome    | Largura | Consulta                    | O que muda a partir dela |
| ------- | ------- | --------------------------- | ------------------------ |
| (base)  | 0       | nenhuma                     | celular: barra lateral vira faixa no topo com o menu em linhas (as 5 abas à vista, sem rolar), sem nome do usuário nem etiqueta "Demonstração" na barra superior, cabeçalho da página em coluna, formulários e grades em uma coluna, tabelas de Produtos e Movimentações em cartões, diálogos com 8 px de margem (rolam por dentro se forem mais altos que a tela) |
| tablet  | 640 px  | `@media (min-width: 640px)` | barra lateral fixa à esquerda (205 px) com menu em coluna, legenda e rodapé; barra superior completa; tabelas voltam a ser tabelas (rolam dentro do painel se não couberem); formulários em duas colunas; espaçamentos internos maiores |
| desktop | 960 px  | `@media (min-width: 960px)` | barra lateral de 254 px, grades de duas colunas (`.duas-colunas`, `.perfil__grade`, `.integrantes__grade`), três níveis lado a lado na solicitação de acesso, espaçamentos de desktop |

Os cartões da Visão geral ficam em 2 colunas até 959 px e em 4 a partir de 960 px. O cartão sugeria `repeat(auto-fit, minmax(200px, 1fr))`, mas isso dava 1 coluna em 390 px e 3 colunas (3 + 1) entre 960 e cerca de 1190 px, por causa da barra lateral; as colunas explícitas foram mantidas. O terceiro breakpoint proposto (1200 px) não foi criado: nada muda depois de 960 px. Não há `@media (prefers-color-scheme)`: o tema escuro é decidido pelo JavaScript (`data-tema-ativo`). A única outra consulta é `prefers-reduced-motion` (cartão 19).

**Conversão.** As consultas antigas (`max-width: 1050px` e `max-width: 700px`) foram invertidas uma a uma: o valor de celular foi para a regra comum, o de tablet para `min-width: 640px` e o de desktop para `min-width: 960px`. Com `scripts/comparar-telas.js` a 1280, 768 e 390 px (larguras que ficam na mesma faixa antes e depois), a conversão sozinha deu **0 diferenças de estilo computado**. Só mudaram as faixas de 640 a 700 px (agora tablet, antes celular) e de 960 a 1050 px (agora desktop, antes tablet). Uma regra morta saiu: a fonte de 24 px de `.cartao-resumo__valor` no celular sempre perdia para o `clamp()` declarado depois, e com ela o token `--fonte-metrica-celular`.

**Tabela em cartões** (`.tabela-cartoes`, nas tabelas de `#product-table` e `#movement-table`). Abaixo de 640 px, `table`, `tbody` e `tr` viram blocos, o `thead` sai da vista (1 px, recortado, mas ainda lido pelo leitor de tela) e cada `td` mostra o rótulo da coluna com `td::before { content: attr(data-label) }`, numa coluna de 38 % à esquerda. O `data-label` é escrito pelo `app.js` em cada célula (`renderProducts` e `linhaMovimentoTabela`). A linha de estado vazio não tem `data-label` e ocupa a largura toda. Os botões Editar, Ajustar estoque e Excluir quebram linha sem partir a palavra. A partir de 640 px tudo volta a `display: table*`. Como alguns navegadores deixam de tratar como tabela um `table` com `display: block`, o HTML e o `app.js` declaram os papéis (`role="table"`, `rowgroup`, `row`, `columnheader`, `cell`), e o leitor de tela continua anunciando a coluna de cada valor.

## 5. Escala de espaçamento e tipografia

**Espaçamento.** Não foi criada a escala `--espaco-1..6`. Os valores usados hoje não seguem uma escala regular (há 4, 6, 8, 10, 12, 14, 15, 16, 18, 20, 22, 24, 28 e 30 px, além de combinações como `17px 22px`), e trocá-los por uma escala mudaria o resultado calculado, o que esta parte não pode fazer. Quando a escala existir (cartões 19 e 20), os valores serão normalizados junto.

**Fonte.** `--fonte-familia` guarda a pilha (`Inter` só vale se estiver instalada; não há `@font-face`). Os tamanhos são tokens em `px`. **O menor é `--fonte-base` (14 px)**: desde o cartão 19 nenhum texto fica abaixo disso, e os antigos `--fonte-micro` (10), `--fonte-mini` (11), `--fonte-pequena` (12) e `--fonte-media` (13) foram removidos (quem os usava passou a usar `--fonte-base`). Os demais: `--fonte-base` 14 (texto do `body`), `--fonte-subtitulo` 15, `--fonte-grande` 16, `--fonte-menu` 21, `--fonte-titulo` 22, `--fonte-logo` 26, `--fonte-metrica` 28 e `--fonte-pagina` 29. Os `clamp()` do `.cartao-resumo__valor` ficam literais. Não foi usado `rem`: trocar de `px` para `rem` mudaria o texto de quem aumentou a fonte padrão do navegador.

## 6. Como conferir que nada mudou na tela

`scripts/comparar-telas.js` fotografa o app em 38 estados, nos temas claro e escuro e em 1280 px e 390 px (152 imagens), e compara duas execuções. Outras larguras: `STOCKLAB_LARGURAS=1280,768,390,360` (as quatro disponíveis; cartão 20). Não precisa de dependência além do Playwright que o projeto já usa.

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

Cada estado gera um `.png` e um `.json`, nomeados `<tema>-<largura>-<n>-<estado>`. **A comparação de estilo casa os elementos pelo caminho no DOM** (`tag#id:posição` de cada ancestral, por exemplo `main#layout:1>div:2>...`), nunca pelo nome da classe; por isso renomear classes não gera falsa diferença, e o `data-cap` dos estados de hover e foco usa esse mesmo caminho. Os seletores do script (`.navegacao__link[data-tab=...]`, `classList.remove('notificacao--visivel')`) foram atualizados junto com as classes, e a linha de base foi capturada antes do renome com o script antigo. O script sobe um servidor próprio com os dados de exemplo numa pasta temporária (como os testes e2e) e usa data fixa; não toca em `server/data`.

**Instabilidade conhecida:** antes do cartão 20, a 390 px, os estados com a tabela de produtos rolada na horizontal (diálogo de exclusão e os de hover e foco logo depois) podem sair com a tabela pintada em outra posição, com milhares de pixels diferentes e **0 estilos diferentes**, mesmo comparando o CSS antigo com ele mesmo. Se só esses estados acusarem diferença, capture a linha de base duas vezes e compare uma com a outra: se a diferença também aparecer ali, é ruído da captura, não do CSS. O mesmo vale para um aviso (toast) de um estado anterior que ainda aparece na foto, e para o tema escuro quando a lista de últimas movimentações sai em outra ordem (diferença nos dados, não no estilo).

## 7. Pontos de atenção

- **Classes duplicadas e nomes em português e inglês**: resolvidos na parte 2 (seções 8 a 10). Os nomes dos tokens (`--cor-sidebar-*`, `--cor-eyebrow`, `--cor-tag-*`, `--cor-toast-*`) seguem os da parte 1 e ainda citam os nomes antigos de componente; renomeá-los não muda a tela e fica para um cartão futuro.
- **Foco do campo de busca** (D14): `.caixa-busca input` ainda tem `outline: none`, sem outro indicador de foco. Cartão 19.
- **Contraste e responsividade**: não foram alterados. Cartões 19 e 20.
- **Seletor por id**: `#page-title:focus` (tira o contorno do título que recebe foco depois do login), `#decisao-dialog` e `#decisao-bloco-*`.
- `.oculto` e `[hidden]` escondem sempre (`display: none !important`). Regras que mudam `display` de um elemento que também pode receber `hidden` precisam de uma regra `[hidden]` própria (`.botao-link[hidden]`, `.integrantes__vazio[hidden]`, `.integrantes__rodape[hidden]`, `.integrantes__tag[hidden]`, `.decisao__bloco[hidden]`, `.formulario__dica[hidden]`).

## 8. Padrão de nomes (BEM em português)

Cartão 18, parte 2. Um único padrão, em português, sem acento e com hífen só dentro de uma palavra composta:

- **Bloco**: `bloco` (`.botao`, `.painel`, `.selo`, `.dialogo`). Vários blocos são uma "família" de uma tela (`integrantes`, `solicitacao`, `liberacao`, `login`, `perfil`, `tema`, `decisao`): o bloco que dá o prefixo pode não existir como elemento (por exemplo não há nenhum `.solicitacao` no HTML), só os elementos.
- **Elemento**: `bloco__elemento` (`.cartao-resumo__valor`, `.dialogo__topo`, `.integrantes__item-texto`). O elemento nunca é aninhado no nome (`a__b__c` não existe).
- **Modificador**: `bloco--modificador` ou `bloco__elemento--modificador` (`.botao--primario`, `.selo--estoque-baixo`, `.navegacao__link--ativo`). O modificador sempre acompanha a classe base no `class` (`class="botao botao--primario"`).
- **Utilitário**: `.oculto` (esconde com `display: none !important`), a única classe sem bloco.
- Ficaram como estavam, por já estarem em português e no formato certo: `.avatar` e `.contador`.

**Classes de estado que o JS alterna.** São modificadores (ou o utilitário `.oculto`) e o `app.js` só liga e desliga a classe, nunca monta o nome:

| Classe | Onde | Quem alterna |
| --- | --- | --- |
| `.navegacao__link--ativo` | item de menu da aba aberta | `tab` (`classList.toggle`) |
| `.oculto` | seções `.aba`, botões de diálogo e blocos | `tab`, `mostrarProdutoNaoEncontrado` e os diálogos de produto, exclusão e ajuste |
| `.notificacao--visivel` | `#toast`, quando a fila tem itens | `atualizarFilaAvisos` |
| `.solicitacao__permissao--indisponivel` | item de permissão que o pedido não pode ter | `atualizarPermissoesDisponiveis` e `atualizarPermissoesDecisao` |

Os modificadores de variação que o JS escolhe ao montar o HTML são: `.selo--sucesso`, `.selo--estoque-baixo`, `.selo--estoque-zerado`, `.selo--neutro`, `.selo--pendente`, `.selo--aprovado`, `.selo--ajustado`, `.selo--recusado`, `.notificacao__item--aviso`, `.notificacao__item--erro`, `.movimentacao__tipo--saida`, `.botao--primario`, `.botao--fantasma` e `.botao--perigo`. Para o selo de estoque, a constante `MODIFICADOR_SITUACAO` do `app.js` traduz `zero`, `low` e `good`; esses três valores são o contrato de `obterSituacao` e da API (`situacao.classe`) e **não mudaram**.

**Especificidade preservada.** Cada seletor foi renomeado classe por classe: `.button.primary` virou `.botao.botao--primario`, e não `.botao--primario`. Assim a cascata (que depende da especificidade e da ordem) fica idêntica à de antes, e os modificadores não precisam de regra própria de reforço. Os estados `:hover`, `:disabled`, `:focus-visible` e `[hidden]` continuam escritos sobre o mesmo par de classes.

**Ids, `data-*` e chaves de armazenamento não mudam.** O inventário olhou `index.html`, os templates de `app.js` (`class="..."`, `className`, `classList`, `querySelector`, `closest`), `regras.js`, `api.js`, os testes (`test/`), `scripts/capturas-tutorial.js`, `scripts/comparar-telas.js` e os documentos.

## 9. Mapa das classes (antigo para novo)

Mapa completo do cartão 18, parte 2 (170 classes antigas, contando a `.toast-sucesso`, que só existia como gancho). É a única tabela que ainda cita os nomes antigos; um `grep` pelos nomes antigos como classe não acha mais nada no código, nos testes nem nos demais documentos (o `CHANGELOG.md` também os cita).

| Classe antiga | Classe nova | Observação |
| --- | --- | --- |
| `.layout` | `estrutura` |  |
| `.page` | `pagina` |  |
| `.main` | `principal` |  |
| `.tab-content` | `aba` | seção de cada aba |
| `.hidden` | `oculto` | utilitário de estado (JS: `classList`) |
| `.visible` | `notificacao--visivel` | estado do JS na fila de avisos |
| `.sidebar` | `barra-lateral` |  |
| `.sidebar-bottom` | `barra-lateral__rodape` |  |
| `.nav-caption` | `barra-lateral__legenda` |  |
| `.mini-pulse` | `barra-lateral__pulso` |  |
| `.brand` | `marca` |  |
| `.brand-icon` | `marca__icone` |  |
| `.brand-dot` | `marca__ponto` |  |
| `.navigation` | `navegacao` |  |
| `.nav-link` | `navegacao__link` |  |
| `.active` | `navegacao__link--ativo` | estado do JS no item de menu |
| `.topbar` | `barra-topo` |  |
| `.breadcrumbs` | `barra-topo__trilha` |  |
| `.top-right` | `barra-topo__direita` |  |
| `.user-chip` | `usuario` |  |
| `.user-info` | `usuario__info` |  |
| `.pill` | `pilula` | selo do modo demonstração; mantido separado de `selo` (outro estilo) |
| `.demo` | `pilula--demonstracao` |  |
| `.hero` | `destaque` |  |
| `.hero-actions` | `destaque__acoes` |  |
| `.eyebrow` | `rotulo-sobretitulo` + `rotulo-sobretitulo--destaque` | duas classes: base `rotulo-sobretitulo` mais o modificador `--destaque` (cor, espaçamento de letras e margem diferem de `.label-overline`) |
| `.label-overline` | `rotulo-sobretitulo` | base do rótulo de sobretítulo |
| `.stat-grid` | `grade-resumo` |  |
| `.two-cols` | `duas-colunas` |  |
| `.button` | `botao` |  |
| `.primary` | `botao--primario` |  |
| `.ghost` | `botao--fantasma` |  |
| `.compact` | `botao--compacto` | botão menor |
| `.danger` | `botao--perigo` | no botão do diálogo e dos avisos; o botão Excluir da tabela usa `acoes-tabela__perigo` |
| `.text-button` | `botao-texto` | unificada com `.link-action` |
| `.link-action` | `botao-texto` | unificada com `.text-button` (nenhum HTML ou JS a usava) |
| `.link-btn` | `botao-link` |  |
| `.close-btn` | `dialogo__fechar` | botão de fechar dos diálogos |
| `.stat-card` | `cartao-resumo` |  |
| `.stat-heading` | `cartao-resumo__titulo` |  |
| `.stat-icon` | `cartao-resumo__icone` |  |
| `.warn` | `cartao-resumo__icone--alerta` | ícone de alerta |
| `.stat-number` | `cartao-resumo__valor` |  |
| `.stat-caption` | `cartao-resumo__legenda` |  |
| `.panel` | `painel` |  |
| `.panel-head` | `painel__cabecalho` |  |
| `.spaced` | `painel__cabecalho--espacado` | sem regra no CSS |
| `.info-panel` | `painel--informacoes` | modificador do painel |
| `.info-grid` | `painel__grade-informacoes` |  |
| `.note` | `nota` |  |
| `.tag` | `etiqueta` |  |
| `.blue` | `etiqueta--azul` | etiqueta azul |
| `.qty-tag` | `selo` + `selo--quantidade` | vira `selo` com o modificador `selo--quantidade` (a base era idêntica à de `.state-badge`) |
| `.state-badge` | `selo` |  |
| `.good` | `selo--sucesso` | situação `good` de `obterSituacao` (o valor do dado não mudou) |
| `.low` | `selo--estoque-baixo` | situação `low` de `obterSituacao` |
| `.zero` | `selo--estoque-zerado` | situação `zero` de `obterSituacao` |
| `.neutral` | `selo--neutro` |  |
| `.sol-pendente` | `selo--pendente` | o JS monta `selo--${situacao}` |
| `.sol-aprovado` | `selo--aprovado` | mesma declaração de `selo--sucesso` (regra única no CSS) |
| `.sol-ajustado` | `selo--ajustado` | idem |
| `.sol-recusado` | `selo--recusado` | idem |
| `.low-list` | `lista-estoque-baixo` |  |
| `.movement-list` | `lista-movimentacoes` |  |
| `.item-row` | `item-lista` |  |
| `.item-name` | `item-lista__nome` |  |
| `.item-sub` | `item-lista__subtitulo` |  |
| `.removed-detail` | `item-lista__detalhe-removido` |  |
| `.movement-meta` | `movimentacao__meta` |  |
| `.movement-type` | `movimentacao__tipo` |  |
| `.saida` | `movimentacao__tipo--saida` | modificador do ícone de movimentação |
| `.empty` | `estado-vazio` |  |
| `.muted-cell` | `celula-discreta` |  |
| `.min-stock` | `estoque-minimo` | sem regra no CSS (gancho de teste) |
| `.filters` | `filtros` |  |
| `.searchbox` | `caixa-busca` |  |
| `.table-wrap` | `tabela-rolavel` |  |
| `.table-footer` | `tabela-rodape` |  |
| `.table-actions` | `acoes-tabela` |  |
| `.perm-table` | `tabela-permissoes` |  |
| `.dialog` | `dialogo` |  |
| `.dialog-inner` | `dialogo__interno` |  |
| `.dialog-top` | `dialogo__topo` |  |
| `.dialog-actions` | `dialogo__acoes` |  |
| `.dialog-text` | `dialogo__texto` |  |
| `.form-grid` | `formulario` |  |
| `.field` | `formulario__campo` |  |
| `.full` | `formulario__linha-inteira` | célula que ocupa a linha inteira da grade do formulário |
| `.form-hint` | `formulario__dica` |  |
| `.field-error` | `formulario__erro` |  |
| `.form-actions` | `formulario__acoes` |  |
| `.ajuste-previa` | `formulario__previa-ajuste` |  |
| `.min-group` | `formulario__grupo-minimo` |  |
| `.form-alert` | `alerta-formulario` |  |
| `.perfil-troca` | `alerta-formulario--troca-senha` | modificador do alerta de troca obrigatória de senha |
| `.form-warning` | `aviso-formulario` |  |
| `.load-error` | `erro-carregamento` |  |
| `.toast` | `notificacao` |  |
| `.toast-item` | `notificacao__item` |  |
| `.toast-aviso` | `notificacao__item--aviso` |  |
| `.toast-erro` | `notificacao__item--erro` |  |
| `.toast-sucesso` | `notificacao__item--sucesso` | o JS monta `notificacao__item--${tipo}` (sucesso, aviso ou erro); `sucesso` não tem regra própria |
| `.toast-fechar` | `notificacao__fechar` |  |
| `.toast-texto` | `notificacao__texto` | sem regra no CSS (gancho de teste) |
| `.loading` | `carregando` |  |
| `.server-alert` | `alerta-servidor` |  |
| `.migracao-acoes` | `alerta-servidor__acoes` |  |
| `.login-screen` | `login` |  |
| `.login-card` | `login__cartao` |  |
| `.login-brand` | `login__marca` |  |
| `.login-sub` | `login__subtitulo` |  |
| `.login-form` | `login__formulario` |  |
| `.login-nota` | `login__nota` |  |
| `.login-links` | `login__links` |  |
| `.login-caps` | `login__maiusculas` |  |
| `.subtabs` | `subabas` |  |
| `.subtab` | `subabas__aba` |  |
| `.perfil-form` | `perfil__formulario` |  |
| `.perfil-bloco` | `perfil__bloco` |  |
| `.perfil-grid` | `perfil__grade` |  |
| `.permissoes-lista` | `perfil__lista-permissoes` |  |
| `.tema-grupo` | `tema__grupo` |  |
| `.tema-opcao` | `tema__opcao` |  |
| `.sol-grid` | `solicitacao__grade` |  |
| `.sol-grupo` | `solicitacao__grupo` |  |
| `.sol-niveis` | `solicitacao__niveis` |  |
| `.sol-nivel` | `solicitacao__nivel` |  |
| `.sol-nivel-texto` | `solicitacao__nivel-texto` |  |
| `.sol-permissoes-lista` | `solicitacao__permissoes-lista` |  |
| `.sol-permissao` | `solicitacao__permissao` |  |
| `.sol-perm-nome` | `solicitacao__permissao-nome` |  |
| `.sol-perm-nota` | `solicitacao__permissao-nota` |  |
| `.indisponivel` | `solicitacao__permissao--indisponivel` | estado do JS no item de permissão |
| `.sol-resumo` | `solicitacao__resumo` |  |
| `.sol-lista` | `solicitacao__lista` |  |
| `.sol-item` | `solicitacao__item` |  |
| `.sol-topo` | `solicitacao__topo` |  |
| `.sol-detalhes` | `solicitacao__detalhes` |  |
| `.sol-vazio` | `solicitacao__vazio` |  |
| `.sol-acoes` | `solicitacao__acoes` |  |
| `.lib-ultimas` | `liberacao__ultimas` |  |
| `.lib-decisoes` | `liberacao__decisoes` |  |
| `.lib-decisao` | `liberacao__decisao` |  |
| `.lib-decisao-info` | `liberacao__decisao-info` |  |
| `.decisao-bloco` | `decisao__bloco` |  |
| `.decisao-aviso` | `decisao__aviso` |  |
| `.int` | `integrantes` |  |
| `.int-acoes` | `integrantes__acoes` |  |
| `.int-aviso` | `integrantes__aviso` |  |
| `.int-cab` | `integrantes__cabecalho` |  |
| `.int-col-detalhe` | `integrantes__coluna-detalhe` |  |
| `.int-col-lista` | `integrantes__coluna-lista` |  |
| `.int-dados` | `integrantes__dados` |  |
| `.int-filtros` | `integrantes__filtros` |  |
| `.int-grid` | `integrantes__grade` |  |
| `.int-intro` | `integrantes__introducao` |  |
| `.int-item` | `integrantes__item` |  |
| `.int-item-texto` | `integrantes__item-texto` |  |
| `.int-lista` | `integrantes__lista` |  |
| `.int-perm` | `integrantes__permissao` |  |
| `.int-perm-lista` | `integrantes__permissoes-lista` |  |
| `.int-perm-nome` | `integrantes__permissao-nome` |  |
| `.int-perm-nota` | `integrantes__permissao-nota` |  |
| `.int-permissoes` | `integrantes__permissoes` |  |
| `.int-placeholder` | `integrantes__marcador` |  |
| `.int-quem` | `integrantes__quem` |  |
| `.int-rodape` | `integrantes__rodape` |  |
| `.int-status` | `integrantes__status` |  |
| `.int-tag` | `integrantes__tag` |  |
| `.int-vazio` | `integrantes__vazio` |  |

## 10. Classes duplicadas unificadas

Só se unifica quando o estilo calculado fica idêntico em todos os usos; quando difere, as duas ficam como base e modificador.

| Antes | Depois | Por quê |
| --- | --- | --- |
| `.text-button` e `.link-action` (mesma regra; `.link-action` não era usada em nenhum HTML nem JS) | `.botao-texto` | declarações idênticas |
| `.qty-tag` e `.state-badge` (base idêntica: raio, fonte, preenchimento, peso, `nowrap`) | `.selo` e `.selo--quantidade` (só as cores) | a base deixou de ser repetida |
| `.state-badge.good` e `.state-badge.sol-aprovado` (mesmas cores) | uma regra para `.selo--sucesso` e `.selo--aprovado` | declarações idênticas; os dois nomes continuam, porque dizem coisas diferentes (estoque normal e pedido aprovado) |
| `.eyebrow` e `.label-overline` | `.rotulo-sobretitulo` (base) e `.rotulo-sobretitulo--destaque` | **não** são idênticas (espaçamento de letras 1,5 px contra 1,3 px, cor `--cor-eyebrow` contra `--cor-sidebar-legenda` e margem inferior); ficam como base e modificador, e o modificador só escreve o que difere |
| `.form-alert`, duas regras (a segunda trocava o `background`) | `.alerta-formulario`, uma regra, com o fundo que já valia (`--cor-erro-fundo-suave`) | duplicação de origem |
| `.toast`, duas regras (a segunda, a fila, substituía a primeira) | `.notificacao`, uma regra, só com o que valia | duplicação de origem; `border-radius`, `background` e `box-shadow` da primeira eram anulados pela segunda e saíram |

Não foram unificadas: o item de permissão de `solicitacao__permissao` e o de `integrantes__permissao` (quebra de linha, `margin-left` e tratamento de desabilitado diferem, então o estilo calculado não é idêntico em todos os usos). Algumas regras têm declarações iguais por coincidência, mas são componentes distintos, e cada um continua com a sua classe e a sua regra: `.perfil__lista-permissoes`, `.liberacao__decisoes` e `.integrantes__permissoes-lista` (lista vertical sem marcadores), o contorno de foco de `.tema__opcao` e o de `.dialogo .botao` e `.dialogo .dialogo__fechar`, e `.destaque__acoes` e `.movimentacao__meta` (linha com `gap` de 10 px). Juntar essas regras num seletor agrupado não elimina nenhuma classe e amarraria componentes sem relação.

## 11. Acessibilidade (cartão 19)

Medida e conferida por `scripts/auditar-acessibilidade.js`, que percorre os mesmos 38 estados do `comparar-telas.js` em 4 combinações (claro e escuro, 1280 e 390 px), 152 telas no total, e lista contraste, fonte, foco, alvo de toque e rótulo de campo. Uso: `node scripts/auditar-acessibilidade.js relatorio.md` (sai com código 1 se houver falha). Desde o cartão 20 a auditoria também acusa **rolagem horizontal** da página ou diálogo mais largo que a janela, e aceita `STOCKLAB_LARGURAS` como o `comparar-telas.js`; a 1280, 768, 390 e 360 px (304 estados) deu 0 em todas as categorias. Resultado: antes, 46 falhas de contraste, 374 de fonte, 1 de foco e 92 de alvo (contadas por elemento e texto); depois, **0 em todas**. Os testes `test/e2e/acessibilidade.e2e.test.js` (A11Y1 a A11Y9) mantêm isso.

**Contraste (WCAG 1.4.3, AA).** Texto com pelo menos 4,5:1 (3:1 para texto grande) sobre o fundo efetivo. As falhas estavam só no tema claro; cada token foi escurecido o mínimo, mantendo o matiz:

| Token                                                            | Antes     | Depois    | Fundo     | Razão antes → depois |
| ---------------------------------------------------------------- | --------- | --------- | --------- | -------------------- |
| `--cor-busca-icone`                                              | `#9fa8b9` | `#68768f` | branco    | 2,39 → 4,61          |
| `--cor-item-legenda`                                             | `#a0a6b2` | `#6c7485` | branco    | 2,44 → 4,68          |
| `--cor-tabela-rodape`                                            | `#9aa5b5` | `#67768c` | branco    | 2,49 → 4,61          |
| `--cor-info-rotulo`                                              | `#9ca4b1` | `#6a7587` | branco    | 2,51 → 4,65          |
| `--cor-texto-discreto`                                           | `#9aa3b3` | `#69758b` | branco    | 2,54 → 4,65          |
| `--cor-icone-alerta-texto`                                       | `#c88521` | `#966419` | `#fff4e5` | 2,83 → 4,70          |
| `--cor-estoque-baixo-texto`                                      | `#bd7c25` | `#97631d` | `#fff3e1` | 3,15 → 4,67          |
| `--cor-saida-texto`                                              | `#bd7951` | `#9d603c` | `#fff3eb` | 3,20 → 4,64          |
| `--cor-quantidade-texto`                                         | `#bb7b28` | `#976420` | `#fff3e6` | 3,21 → 4,63          |
| `--cor-rotulo-sobretitulo` (novo; antes `--cor-sidebar-legenda`) | `#7587a9` | `#61759c` | branco    | 3,62 → 4,61          |
| `--cor-tag-texto`                                                | `#7369d7` | `#665bd3` | `#eeefff` | 3,89 → 4,61          |
| `--cor-entrada-texto`                                            | `#258969` | `#227d60` | `#ecf9f3` | 3,99 → 4,66          |
| `--cor-icone-texto`                                              | `#7065de` | `#6458db` | `#f1efff` | 4,02 → 4,66          |
| `--cor-link-tabela-perigo`                                       | `#c75c59` | `#c24f4c` | branco    | 4,11 → 4,64          |
| `--cor-stat-titulo`                                              | `#727d92` | `#6b758a` | branco    | 4,15 → 4,61          |
| `--cor-fechar-texto`                                             | `#6c7585` | `#656e7d` | `#f2f3f8` | 4,19 → 4,67          |

No escuro, `--cor-rotulo-sobretitulo` fica `#7587a9` (o valor de antes, que já passava). Exceção: o ponto do logotipo (`.marca`, "StockLab.") é texto de marca e não tem exigência de contraste (WCAG 1.4.3); a auditoria e `falhasDeContraste` o ignoram.

**Foco visível (WCAG 2.4.7).** Regra global na seção Base: `:focus-visible { outline: 3px solid var(--cor-foco); outline-offset: 2px; }`. O `outline: none` do campo de busca (`.caixa-busca input`, defeito D14) saiu. Sobra só `#page-title:focus { outline: none }`, de propósito: o título recebe foco programático depois do login e ao trocar de aba, e não é um controle de teclado.

**Fonte mínima.** 14 px (`--fonte-base`) em todo texto; ver seção 5. Para a tabela de produtos continuar cabendo em 1280 px, o espaçamento lateral de `th` e `td` caiu de 22 para 12 px e o espaço entre as ações, de 13 para 8 px.

**Alvos de toque (44 x 44 px).** Na seção Utilitários, só com `min-height`/`min-width` (o espaçamento interno de cada componente não muda): `.botao`, `.botao-link`, `.botao-texto`, `.navegacao__link`, `.subabas__aba`, `.acoes-tabela button`, `.dialogo__fechar`, `.filtros select`, `.tema__opcao`, os rótulos das caixas de permissão (`.solicitacao__permissao label`, `.integrantes__permissao label`) e `.permissoes__alvo`, o rótulo que agora envolve cada caixa da matriz "Padrões por perfil" (`app.js`). A auditoria não cobra links dentro de frase (exceção do WCAG 2.5.8).

**Movimento.** `@media (prefers-reduced-motion: reduce)` zera transições, animações e rolagem suave. Hoje o CSS não tem animação; a regra protege as que vierem.

**Avisos e rótulos.** Já existiam e são conferidos pelos testes: `#toast` com `aria-live="polite"`, aviso de erro com `role="alert"` (os demais `role="status"`), erros de campo com `role="alert"` e todo campo com rótulo associado (a auditoria encontrou 0 sem rótulo).
