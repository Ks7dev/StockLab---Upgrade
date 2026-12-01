# Interface HTML (`index.html`)

Versão documentada: StockLab v1.5, branch develop no commit 9f2fa7c (app.js 1575 linhas, regras.js 836, index.html 210, styles.css 59). As referências app.js Lnnn, regras.js Lnnn e index.html Lnnn são desse commit; referências da v1.4 vêm marcadas com "(v1.4)".

[Voltar ao README](README.md) · Relacionados: [app-js.md](app-js.md), [css.md](css.md), [acesso-e-perfis.md](acesso-e-perfis.md), [casos-de-uso.md](casos-de-uso.md), [regras-de-negocio.md](regras-de-negocio.md)

Este documento descreve a estrutura estática do `index.html` e o HTML que o `app.js` injeta em tempo de execução: regiões, abas, ids, atributos `data-*`, formulários, o mapa botão para função e os textos. O `index.html` tem 210 linhas e duas telas: a **tela de entrada** (login e primeiro acesso) e o **painel** (sidebar, barra superior e cinco abas), mais quatro diálogos. As duas telas ficam sempre no DOM e o atributo `hidden` decide qual aparece (ver [acesso-e-perfis.md](acesso-e-perfis.md)).

Convenção de referências: neste arquivo um `Lnnn` sem nome de arquivo é sempre do `index.html`. As referências do `app.js` são escritas `` `função` (`app.js` Lnnn) `` e as do `regras.js`, `` `função` (`regras.js` Lnnn) ``.

## 1. Documento

| Item | Valor | Linha |
|---|---|---|
| Doctype | `<!doctype html>` | index.html L1 |
| Idioma | `<html lang="pt-BR">` | index.html L2 |
| Codificação | `<meta charset="utf-8">` | index.html L4 |
| Viewport | `width=device-width, initial-scale=1` em `<meta name="viewport" content="width=device-width, initial-scale=1">` | index.html L5 |
| Esquema de cor | `<meta name="color-scheme" content="light">` | index.html L6 |
| Título | `<title>` com "StockLab \| Painel de estoque" | index.html L7 |
| Folha de estilo | `<link rel="stylesheet" href="styles.css">` | index.html L8 |
| Script 1 | `<script defer src="regras.js"></script>` (regras puras; ver [app-js.md](app-js.md)) | index.html L9 |
| Script 2 | `<script defer src="app.js"></script>` (precisa do `regras.js` carregado antes) | index.html L10 |
| Sem JavaScript | `<noscript>` com `<p class="load-error" role="alert">`: "O StockLab precisa do JavaScript habilitado no navegador." | index.html L13 |

Os dois scripts têm `defer`: rodam depois que o DOM existe e na ordem em que aparecem, então `regras.js` publica `window.StockLabRegras` antes de o `app.js` ler. Se o `regras.js` não carregar (ou faltar alguma função de `NECESSARIAS`), o `app.js` cria no início do `body` um `div.load-error` com `role="alert"` e termina (`NECESSARIAS` em `app.js` L4; ver [app-js.md](app-js.md)). Nenhuma fonte, biblioteca ou recurso externo é referenciado no HTML. O CSS cita a família `Inter` na pilha de fontes, mas não há `@font-face` nem `<link>` para carregá-la (ver [css.md](css.md)).

## 2. Estrutura

### 2.1 Árvore

Linhas do `index.html` entre parênteses. Todo elemento com `[hidden]` começa oculto e é mostrado pelo `app.js`.

```text
body (L12)
├─ noscript > p.load-error[role=alert] (L13)
├─ main#login-screen.login-screen[hidden] (L14–L42)          tela de entrada
│  └─ div.login-card (L15–L41)
│     ├─ div.brand.login-brand (L16)
│     ├─ p#login-aviso.form-warning[role=status][hidden] (L17)
│     ├─ section#login-painel[hidden] (L18–L27)
│     │  ├─ h1#login-titulo "Entrar no StockLab" (L19), p.login-sub (L20)
│     │  └─ form#login-form.form-grid.login-form[novalidate] (L21–L26)
│     ├─ section#primeiro-acesso[hidden] (L28–L39)
│     │  ├─ h1#pa-titulo "Primeiro acesso" (L29), p.login-sub (L30)
│     │  └─ form#primeiro-acesso-form.form-grid.login-form[novalidate] (L31–L38)
│     └─ p.login-nota (L40)
├─ div#layout.layout[hidden] (L43–L123)                      painel
│  ├─ aside.sidebar (L44–L55)
│  │  ├─ div.brand (L45)
│  │  ├─ p.nav-caption (L46) "ESPAÇO DE TRABALHO"
│  │  ├─ nav.navigation[aria-label="Menu principal"] (L47–L53)
│  │  │  └─ 5x button.nav-link[data-tab] (L48–L52)
│  │  └─ div.sidebar-bottom (L54)
│  └─ div.page (L56–L122)
│     ├─ header.topbar (L57)
│     │  ├─ div.breadcrumbs -> strong#crumb
│     │  └─ div.top-right -> span.pill.demo, div.user-chip (span#user-avatar, span.user-info > strong#user-name + small#user-role), button#logout-btn
│     └─ main.main (L58–L121)
│        ├─ p#storage-alert.form-warning[role=alert][hidden] (L59)
│        ├─ section.hero (L60): h1#page-title[tabindex=-1], p#page-description, button#reset-btn, button#add-btn
│        ├─ div#toast.toast[role=status][aria-live=polite] (L61)
│        ├─ section#tab-inicio.tab-content (L62–L71)                       [visível]
│        │  ├─ div.stat-grid (L63–L68) -> 4x div.stat-card
│        │  └─ div.two-cols (L69–L70): painel "Estoque em atenção" e painel "Últimas movimentações"
│        ├─ section#tab-produtos.tab-content.hidden (L72–L77)
│        ├─ section#tab-movimentacoes.tab-content.hidden (L78)
│        ├─ section#tab-sobre.tab-content.hidden (L79)
│        ├─ section#tab-perfil.tab-content.hidden (L80–L119)
│        │  ├─ div#painel-meu-perfil.panel (L81–L100): 2 formulários em div.perfil-grid
│        │  ├─ div#painel-usuarios.panel[hidden] (L101–L114)
│        │  └─ div#painel-permissoes.panel[hidden] (L115–L118)
│        └─ footer (L120)
├─ dialog#product-dialog.dialog (L124–L149)       form#product-form
├─ dialog#movement-dialog.dialog (L150–L172)      form#movement-form
├─ dialog#remove-dialog.dialog[role=alertdialog] (L173–L188)   sem form
└─ dialog#senha-usuario-dialog.dialog (L189–L208) form#senha-usuario-form
```

Os quatro diálogos são filhos diretos do `body`, fora de `#layout` e de `#login-screen`.

Linhas de cada região (conferidas no HTML):

| Região | Linhas | Observação |
|---|---|---|
| `#login-screen` | L14–L42 | `hidden` até `mostrarEntrada` (`app.js` L1379) |
| `#login-painel` | L18–L27 | login; `hidden` por padrão |
| `#primeiro-acesso` | L28–L39 | criação do administrador; `hidden` por padrão |
| `#layout` | L43–L123 | `hidden` até `iniciarPainel` (`app.js` L1345) |
| `.sidebar` | L44–L55 | cinco botões `.nav-link` em L48–L52 |
| `.topbar` | L57 | breadcrumb, chip do usuário e "Sair" |
| `#tab-inicio` | L62–L71 | única aba sem a classe `hidden` |
| `#tab-produtos` | L72–L77 | filtros (`#category-filter`) em L74, tabela (`#product-table`) em L75 |
| `#tab-movimentacoes` | L78 | a seção inteira fica nessa linha |
| `#tab-sobre` | L79 | a seção inteira fica nessa linha |
| `#tab-perfil` | L80–L119 | três painéis: meu perfil, usuários e permissões |
| `#product-dialog` | L124–L149 | cadastro e edição |
| `#movement-dialog` | L150–L172 | registro de movimentação |
| `#remove-dialog` | L173–L188 | confirmação de exclusão |
| `#senha-usuario-dialog` | L189–L208 | redefinição de senha de outro usuário |

### 2.2 Regiões (diagrama)

```mermaid
flowchart TD
    BODY["body (L12)"]
    NOSCRIPT["noscript (L13)"]
    LOGIN["main#login-screen (L14-L42)"]
    LPAINEL["section#login-painel (L18-L27)"]
    PA["section#primeiro-acesso (L28-L39)"]
    LAYOUT["div#layout (L43-L123)"]
    SIDEBAR["aside.sidebar (L44-L55)"]
    PAGE["div.page (L56-L122)"]
    TOPBAR["header.topbar (L57)"]
    MAIN["main.main (L58-L121)"]
    HERO["section.hero (L60)"]
    TINICIO["section#tab-inicio (L62-L71)"]
    TPROD["section#tab-produtos (L72-L77)"]
    TMOV["section#tab-movimentacoes (L78)"]
    TSOBRE["section#tab-sobre (L79)"]
    TPERFIL["section#tab-perfil (L80-L119)"]
    DPROD["dialog#product-dialog (L124)"]
    DMOV["dialog#movement-dialog (L150)"]
    DREM["dialog#remove-dialog (L173)"]
    DSENHA["dialog#senha-usuario-dialog (L189)"]

    BODY --> NOSCRIPT
    BODY --> LOGIN
    BODY --> LAYOUT
    BODY --> DPROD
    BODY --> DMOV
    BODY --> DREM
    BODY --> DSENHA
    LOGIN --> LPAINEL
    LOGIN --> PA
    LAYOUT --> SIDEBAR
    LAYOUT --> PAGE
    PAGE --> TOPBAR
    PAGE --> MAIN
    MAIN --> HERO
    MAIN --> TINICIO
    MAIN --> TPROD
    MAIN --> TMOV
    MAIN --> TSOBRE
    MAIN --> TPERFIL
```

## 3. Abas

A navegação por abas não usa roteamento: as cinco seções ficam no DOM e `tab` (`app.js` L515) alterna a classe `hidden` em cada `.tab-content` (oculta as que têm `id` diferente de `tab-${name}`), a classe `active` nos botões `.nav-link` e os textos do cabeçalho. Para a aba `perfil`, `tab` também chama `renderPerfil` (`app.js` L895) antes de `render`.

| Aba (`data-tab`) | Botão | Seção | Classe inicial | Breadcrumb (`#crumb`) | `#page-title` | `#page-description` |
|---|---|---|---|---|---|---|
| `inicio` | L48 "Visão geral" (`nav-link active`) | `#tab-inicio` (L62) | `tab-content` (visível) | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | L49 "Produtos" | `#tab-produtos` (L72) | `tab-content hidden` | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | L50 "Movimentações" | `#tab-movimentacoes` (L78) | `tab-content hidden` | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | L51 "Sobre o sistema" | `#tab-sobre` (L79) | `tab-content hidden` | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |
| `perfil` | L52 "Perfil e acesso" | `#tab-perfil` (L80) | `tab-content hidden` | Perfil e acesso | Perfil e acesso | Altere o seu nome e a sua senha. O administrador também gerencia usuários e permissões. |

Os textos de breadcrumb, título e descrição vêm do objeto `TITULOS_ABAS` (`app.js` L488–L514). Só os da aba `inicio` também estão escritos no HTML (`#crumb` em L57; `#page-title` e `#page-description` em L60), porque a carga da página não chama `tab`. **O texto "Informações para a equipe responsável pela evolução desta solução." está em `TITULOS_ABAS`, na linha `Informações para a equipe responsável pela evolução desta solução.` (`app.js` L507), não no `index.html`**; o mesmo vale para os textos das abas `produtos`, `movimentacoes`, `sobre` e `perfil`.

Um nome de aba desconhecido é ignorado por `tab`, sem efeito colateral: a função testa `Object.prototype.hasOwnProperty.call` em `TITULOS_ABAS` e retorna (D11, corrigido na refatoração da issue #29; ver [regras-de-negocio.md](regras-de-negocio.md)). Com este HTML os valores de `data-tab` (L48–L52) e de `data-open-tab` (L70) são sempre nomes válidos.

> [!NOTE]
> **Comportamento atual**
> A classe `tab-content` não tem regra própria no CSS. A ocultação das abas depende exclusivamente da classe `.hidden` (`display:none !important`). Há uma regra para painéis consecutivos dentro de `.tab-content`: `.tab-content .panel+.panel` (`styles.css` L49) dá 20 px de margem superior aos painéis da aba Perfil (ver [css.md](css.md)). Não há `aria-current` nem `role="tab"`: a aba ativa é indicada só pela classe `active` (`tab` em `app.js` L515).

A aba Perfil aparece para todos os usuários, mas os painéis `#painel-usuarios` (L101) e `#painel-permissoes` (L115) nascem `hidden` e só são mostrados a quem tem a permissão `gerenciar_usuarios` (`renderPerfil` em `app.js` L895). Ver UC-02 e UC-16 a UC-19 em [casos-de-uso.md](casos-de-uso.md).

## 4. Todos os ids (118)

Contagem conferida no HTML da develop: 118 atributos `id`, todos únicos (comando em "Conferência dos números", no fim). Quase todos são ganchos de JavaScript; o CSS usa um único seletor por id, `#page-title:focus` (`styles.css` L46). A tabela abaixo foi gerada por comando a partir do `index.html` (colunas 1 a 4: número, id, linha e elemento); a última coluna lista as funções do `app.js` que leem, escrevem ou ligam eventos ao elemento, obtidas por busca do id entre aspas no `app.js`. "Só HTML" indica id usado apenas por atributos ARIA ou sem uso no JavaScript. O id `perm-<perfil>-<permissão>` das caixas da matriz é gerado por `renderPerfil` e não está na tabela.

| # | id | Linha | Elemento | Usado por (app.js) |
|---|---|---|---|---|
| 1 | `login-screen` | L14 | `<main>` | `iniciarPainel`, `mostrarEntrada` |
| 2 | `login-aviso` | L17 | `<p>` | `mostrarAviso` |
| 3 | `login-painel` | L18 | `<section>` | `mostrarEntrada` |
| 4 | `login-titulo` | L19 | `<h1>` | só HTML (`aria-labelledby` de `#login-painel`) |
| 5 | `login-form` | L21 | `<form>` | `entrarComSenha` (listener), `desabilitarEntrada` |
| 6 | `login-usuario` | L22 | `<input>` | `mostrarEntrada`, `entrarComSenha` |
| 7 | `login-senha` | L23 | `<input>` | `entrarComSenha` |
| 8 | `login-erro` | L24 | `<p>` | `entrarComSenha` |
| 9 | `login-enviar` | L25 | `<button>` | `entrarComSenha` |
| 10 | `primeiro-acesso` | L28 | `<section>` | `mostrarEntrada` |
| 11 | `pa-titulo` | L29 | `<h1>` | só HTML (`aria-labelledby` de `#primeiro-acesso`) |
| 12 | `primeiro-acesso-form` | L31 | `<form>` | `criarAdministrador` (listener), `desabilitarEntrada` |
| 13 | `pa-usuario` | L32 | `<input>` | só HTML (campo `readonly` com "admin") |
| 14 | `pa-nome` | L33 | `<input>` | `criarAdministrador` |
| 15 | `pa-senha` | L34 | `<input>` | `mostrarEntrada`, `criarAdministrador` |
| 16 | `pa-regra` | L34 | `<p>` | só HTML (`aria-describedby` de `#pa-senha`) |
| 17 | `pa-confirmacao` | L35 | `<input>` | `criarAdministrador` |
| 18 | `pa-erro` | L36 | `<p>` | `criarAdministrador` |
| 19 | `pa-enviar` | L37 | `<button>` | `criarAdministrador` |
| 20 | `layout` | L43 | `<div>` | `iniciarPainel`, `mostrarEntrada` |
| 21 | `crumb` | L57 | `<strong>` | `tab` |
| 22 | `user-avatar` | L57 | `<span>` | `aplicarPermissoes` |
| 23 | `user-name` | L57 | `<strong>` | `aplicarPermissoes` |
| 24 | `user-role` | L57 | `<small>` | `aplicarPermissoes` |
| 25 | `logout-btn` | L57 | `<button>` | `ligarEventosPainel` |
| 26 | `storage-alert` | L59 | `<p>` | `comProtecao`, `ligarEventosPainel`, `aplicarCarga` |
| 27 | `page-title` | L60 | `<h1>` | `tab`, `iniciarPainel` |
| 28 | `page-description` | L60 | `<p>` | `tab` |
| 29 | `reset-btn` | L60 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 30 | `add-btn` | L60 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 31 | `toast` | L61 | `<div>` | `notify` |
| 32 | `tab-inicio` | L62 | `<section>` | `tab` (compara o `id` com `tab-${name}`) |
| 33 | `metric-products` | L64 | `<div>` | `desenharPainel` |
| 34 | `metric-units` | L65 | `<div>` | `desenharPainel` |
| 35 | `metric-value` | L66 | `<div>` | `desenharPainel` |
| 36 | `metric-alerts` | L67 | `<div>` | `desenharPainel` |
| 37 | `low-stock-list` | L69 | `<div>` | `desenharPainel` |
| 38 | `recent-movements` | L70 | `<div>` | `desenharPainel` |
| 39 | `tab-produtos` | L72 | `<section>` | `tab` (idem) |
| 40 | `export-btn` | L73 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 41 | `search-input` | L74 | `<input>` | `filtered`, `restoreRemoveFocus`, `ligarEventosPainel` |
| 42 | `category-filter` | L74 | `<select>` | `filtered`, `ligarEventosPainel` |
| 43 | `product-table` | L75 | `<tbody>` | `renderProducts`, `botoesExcluir`, `ligarEventosPainel` |
| 44 | `table-summary` | L76 | `<span>` | `renderProducts` |
| 45 | `tab-movimentacoes` | L78 | `<section>` | `tab` (idem) |
| 46 | `move-btn` | L78 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 47 | `movement-table` | L78 | `<tbody>` | `renderMovements` |
| 48 | `tab-sobre` | L79 | `<section>` | `tab` (idem) |
| 49 | `tab-perfil` | L80 | `<section>` | `tab` (idem), `aplicarPermissoes` |
| 50 | `painel-meu-perfil` | L81 | `<div>` | só HTML (sem uso no JS) |
| 51 | `perfil-usuario` | L82 | `<strong>` | `renderPerfil` |
| 52 | `perfil-perfil` | L82 | `<strong>` | `renderPerfil` |
| 53 | `perfil-nome-form` | L84 | `<form>` | `ligarEventosPerfil` |
| 54 | `perfil-nome` | L86 | `<input>` | `renderPerfil`, `salvarNome` |
| 55 | `perfil-nome-erro` | L87 | `<p>` | `salvarNome` |
| 56 | `perfil-nome-salvar` | L88 | `<button>` | só HTML (sem uso no JS) |
| 57 | `perfil-senha-form` | L90 | `<form>` | `ligarEventosPerfil` |
| 58 | `senha-atual` | L92 | `<input>` | `trocarSenha` |
| 59 | `senha-nova` | L93 | `<input>` | `trocarSenha` |
| 60 | `senha-confirmacao` | L94 | `<input>` | `trocarSenha` |
| 61 | `senha-regra` | L95 | `<p>` | só HTML (`aria-describedby` de `#senha-nova`) |
| 62 | `perfil-senha-erro` | L96 | `<p>` | `trocarSenha` |
| 63 | `perfil-senha-salvar` | L97 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |
| 64 | `painel-usuarios` | L101 | `<div>` | `renderPerfil` |
| 65 | `novo-usuario-form` | L103 | `<form>` | `criarUsuario`, `ligarEventosPerfil` |
| 66 | `novo-usuario` | L104 | `<input>` | `criarUsuario` |
| 67 | `novo-nome` | L105 | `<input>` | `criarUsuario` |
| 68 | `novo-perfil` | L106 | `<select>` | `criarUsuario` |
| 69 | `novo-usuario-regra` | L107 | `<p>` | só HTML (`aria-describedby` de `#novo-usuario`) |
| 70 | `novo-senha` | L108 | `<input>` | `criarUsuario` |
| 71 | `novo-confirmacao` | L109 | `<input>` | `criarUsuario` |
| 72 | `novo-usuario-erro` | L110 | `<p>` | `criarUsuario` |
| 73 | `novo-usuario-criar` | L111 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |
| 74 | `usuarios-tabela` | L113 | `<tbody>` | `renderPerfil`, `ligarEventosPerfil` |
| 75 | `painel-permissoes` | L115 | `<div>` | `renderPerfil` |
| 76 | `permissoes-salvar` | L116 | `<button>` | `ligarEventosPerfil` |
| 77 | `permissoes-tabela` | L117 | `<tbody>` | `renderPerfil`, `salvarPermissoes` |
| 78 | `product-dialog` | L124 | `<dialog>` | `aplicarPermissoes`, `openProduct`, `saveProduct` |
| 79 | `product-form` | L125 | `<form>` | `openProduct`, `ligarEventosPainel` |
| 80 | `product-dialog-title` | L127 | `<h2>` | `openProduct` |
| 81 | `product-form-alert` | L130 | `<p>` | `showProductNotFound`, `resetProductDialog` |
| 82 | `product-id` | L131 | `<input>` | `openProduct`, `saveProduct` |
| 83 | `product-fields` | L132 | `<div>` | `showProductNotFound`, `resetProductDialog` |
| 84 | `input-name` | L133 | `<input>` | `openProduct`, `saveProduct` |
| 85 | `input-sku` | L134 | `<input>` | `openProduct`, `saveProduct` |
| 86 | `input-category` | L135 | `<select>` | `openProduct`, `saveProduct` |
| 87 | `input-price` | L138 | `<input>` | `clearPriceError`, `showPriceError`, `openProduct`, `saveProduct`, `ligarEventosPainel` |
| 88 | `input-price-error` | L139 | `<p>` | `clearPriceError`, `showPriceError` |
| 89 | `input-stock` | L141 | `<input>` | `openProduct`, `saveProduct` |
| 90 | `product-cancel-btn` | L144 | `<button>` | `showProductNotFound`, `resetProductDialog` |
| 91 | `product-save-btn` | L145 | `<button>` | `clearPriceError`, `showPriceError`, `showProductNotFound`, `resetProductDialog` |
| 92 | `product-close-btn` | L146 | `<button>` | `showProductNotFound`, `resetProductDialog` |
| 93 | `movement-dialog` | L150 | `<dialog>` | `aplicarPermissoes`, `openMovement`, `saveMovement`, `ligarEventosPainel` |
| 94 | `movement-form` | L151 | `<form>` | `openMovement`, `ligarEventosPainel` |
| 95 | `move-product` | L157 | `<select>` | `openMovement`, `selectedMovementProduct`, `ligarEventosPainel` |
| 96 | `move-type` | L158 | `<select>` | `updateMovementBalance`, `saveMovement`, `ligarEventosPainel` |
| 97 | `move-quantity` | L161 | `<input>` | `openMovement`, `updateMovementBalance`, `onMovementFieldChange`, `saveMovement`, `ligarEventosPainel` |
| 98 | `move-quantity-error` | L162 | `<p>` | `openMovement`, `onMovementFieldChange`, `saveMovement` |
| 99 | `move-balance` | L164 | `<p>` | `updateMovementBalance` |
| 100 | `move-note` | L165 | `<input>` | `saveMovement` |
| 101 | `remove-dialog` | L173 | `<dialog>` | `aplicarPermissoes`, `removeProduct`, `confirmRemoveProduct`, `ligarEventosPainel` |
| 102 | `remove-dialog-title` | L176 | `<h2>` | só HTML (`aria-labelledby` de `#remove-dialog`) |
| 103 | `remove-dialog-desc` | L179 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 104 | `remove-warning` | L180 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 105 | `remove-alert` | L181 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound` |
| 106 | `remove-cancel-btn` | L183 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 107 | `remove-confirm-btn` | L184 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct`, `ligarEventosPainel` |
| 108 | `remove-close-btn` | L185 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound` |
| 109 | `senha-usuario-dialog` | L189 | `<dialog>` | `aplicarPermissoes`, `abrirRedefinirSenha`, `redefinirSenha` |
| 110 | `senha-usuario-form` | L190 | `<form>` | `abrirRedefinirSenha`, `ligarEventosPerfil` |
| 111 | `senha-usuario-titulo` | L192 | `<h2>` | só HTML (`aria-labelledby` de `#senha-usuario-dialog`) |
| 112 | `senha-usuario-desc` | L195 | `<p>` | `abrirRedefinirSenha` |
| 113 | `redef-id` | L196 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 114 | `redef-senha` | L198 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 115 | `redef-confirmacao` | L199 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 116 | `redef-regra` | L200 | `<p>` | só HTML (`aria-describedby` de `#redef-senha`) |
| 117 | `redef-erro` | L201 | `<p>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 118 | `redef-salvar` | L205 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |

As seções `#tab-*` (números 32, 39, 45, 48 e 49 da tabela) não são buscadas por `getElementById`: `tab` só compara o `id` delas com `tab-${name}`. O `#tab-perfil` também é lido por `aplicarPermissoes` (`app.js` L457) para saber se a aba Perfil está visível.

## 5. Atributos `data-*`

### 5.1 No HTML estático

| Atributo | Valor | Elemento | Linha | Listener |
|---|---|---|---|---|
| `data-tab` | `inicio`, `produtos`, `movimentacoes`, `sobre`, `perfil` | 5 botões `.nav-link` | L48–L52 | `tab(b.dataset.tab)` (`app.js` L1261) |
| `data-open-tab` | `movimentacoes` | botão `.text-button` "Ver todas →" | L70 | `b.dataset.openTab` (`app.js` L1265) |
| `data-close` | `product-dialog` | botões "✕" (L128), "Cancelar" (L144) e "Fechar" (L146) | L128, L144, L146 | `b.dataset.close` (`app.js` L1270), que chama `close()` |
| `data-close` | `movement-dialog` | botões "✕" e "Cancelar" | L154, L168 | idem |
| `data-close` | `remove-dialog` | botões "✕", "Cancelar" e "Fechar" | L177, L183, L185 | idem |
| `data-close` | `senha-usuario-dialog` | botões "✕" e "Cancelar" | L193, L204 | idem |

São 10 botões com `data-close` (3 + 2 + 3 + 2), 5 com `data-tab` e 1 com `data-open-tab`. Os listeners desses três atributos são registrados uma vez, em `ligarEventosPainel` (`app.js` L1258), com `querySelectorAll`, nos elementos que já existem.

### 5.2 Gerados pelo `app.js`

| Atributo | Valor | Elemento gerado | Gerado em | Lido por |
|---|---|---|---|---|
| `data-edit` | id numérico do produto | `button` "Editar" | `renderProducts` (`app.js` L592) | delegação em `#product-table` (`app.js` L1275) -> `openProduct` |
| `data-remove` | id numérico do produto | `button.danger` "Excluir" | `renderProducts` (`app.js` L592) | delegação em `#product-table` (`app.js` L1275) -> `removeProduct`; também `botoesExcluir` (`app.js` L749) |
| `data-usuario-id` | id do usuário | `tr` da tabela de usuários | `renderPerfil` (`app.js` L895) | só marca a linha; nenhum código lê |
| `data-perfil-de` | id do usuário | `select` de perfil de cada linha | `renderPerfil` (`app.js` L895) | `mudarPerfil` (`app.js` L1117), via evento `change` em `#usuarios-tabela` (`app.js` L1246) |
| `data-alternar-ativo` | id do usuário | `button` "Ativar" ou "Desativar" | `renderPerfil` (`app.js` L895) | `alternarAtivo` (`app.js` L1135), via `click` em `#usuarios-tabela` (`app.js` L1250) |
| `data-redefinir-senha` | id do usuário | `button` "Redefinir senha" (ausente na linha do próprio usuário) | `renderPerfil` (`app.js` L895) | `abrirRedefinirSenha` (`app.js` L1154), via `click` (`app.js` L1250) |
| `data-perfil` | `gestor` ou `operador` | `input[type=checkbox]` da matriz | `renderPerfil` (`app.js` L895) | `salvarPermissoes` (`app.js` L1214) |
| `data-permissao` | id da permissão | `input[type=checkbox]` da matriz | `renderPerfil` (`app.js` L895) | `salvarPermissoes` (`app.js` L1214) |

Os elementos de `data-edit`, `data-remove` e dos atributos da aba Perfil são recriados a cada desenho, por isso os eventos usam delegação no `tbody` (`e.target.closest(...)`).

## 6. Formulários

Os formulários `#product-form` (L125), `#movement-form` (L151) e `#senha-usuario-form` (L190) usam `<form method="dialog">`; `#login-form` (L21), `#primeiro-acesso-form` (L31), `#perfil-nome-form` (L84), `#perfil-senha-form` (L90) e `#novo-usuario-form` (L103) são `<form>` comuns. **Os oito têm `novalidate`**: o navegador não mostra balões nativos e toda validação é feita pelo JavaScript (`required`, `min`, `max` e `maxlength` servem de dica e de teclado, e `maxlength` ainda limita a digitação). Todos os `submit` chamam `event.preventDefault()` antes de qualquer outra coisa, então o fechamento nativo do `method="dialog"` nunca ocorre: o diálogo fecha por `close()` quando a ação termina bem.

Mensagens de erro por campo seguem o mesmo padrão: `p.field-error` ou `p.form-alert` com `role="alert"` e `hidden`, preenchido por `mostrarErro` (`app.js` L1374) e `marcarInvalido` (`app.js` L949), que também marca o campo com `aria-invalid="true"` e dá foco a ele; `limparErros` (`app.js` L942) desfaz tudo.

### 6.1 Produto (`#product-form`, L125)

Diálogo `#product-dialog` (L124). Título `#product-dialog-title` (L127): estático "Novo produto"; `openProduct` (`app.js` L658) troca para "Editar produto" ou "Novo produto". Overline "CATÁLOGO". Logo abaixo do topo há o alerta `#product-form-alert` (L130), usado só para "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." (`PRODUTO_NAO_ENCONTRADO` em `app.js` L83). Os campos ficam em `#product-fields` (L132). Botões: "Cancelar" (`#product-cancel-btn`, `type="button"`, `data-close`), "Salvar produto" (`#product-save-btn`, `type="submit"`) e "Fechar" (`#product-close-btn`, `type="button"`, `data-close`, com a classe `hidden`, só visível no estado "não encontrado").

| id | Rótulo | Tipo | required | min / max | maxlength | step | Valor inicial (`openProduct`) | Opções | Validação no JS (`saveProduct`) |
|---|---|---|---|---|---|---|---|---|---|
| `product-id` (L131) | (sem rótulo) | `hidden` | não | — | — | — | id do produto ou vazio | — | `Number(valor)`: 0 = cadastro; diferente de 0 = edição |
| `input-name` (L133) | Nome do produto (`label.full`) | texto | sim | — | 70 | — | nome ou vazio | — | `validarCamposProduto`: `trim()`, obrigatório |
| `input-sku` (L134) | Código (SKU) | texto | sim | — | 20 | — | SKU ou vazio | — | `validarCamposProduto`: `trim()`, obrigatório |
| `input-category` (L135) | Categoria | `select` | não | — | — | — | categoria ou `'Informática'` | Informática, Escritório, Acessórios | nenhuma (o JS não confere o valor com a lista) |
| `input-price` (L138) | Preço unitário (R$), `label[for]` em `div.field` | `number` | sim | 0.01 / 1000000 | — | 0.01 | preço ou vazio | — | `validarPreco`: maior que zero, até R$ 1.000.000,00, no máximo 2 casas; erro em `#input-price-error` (L139) |
| `input-stock` (L141) | Quantidade | `number` | sim | 0 / — | — | 1 | estoque ou vazio | — | `validarCamposProduto`: inteiro e maior ou igual a 0; vazio é recusado |

Placeholders: `#input-name` "Ex.: Mouse sem fio" (L133) e `#input-sku` "Ex.: ACE-015" (L134). O campo de preço tem `inputmode="decimal"` e `aria-describedby="input-price-error"`.

`saveProduct` (`app.js` L674) faz, nesta ordem: `preventDefault`; `exigirOuFechar('produto_editar', 'product-dialog')` (sem a permissão o diálogo fecha); `validarCamposProduto` (`regras.js` L478) para nome, SKU e quantidade; `validarPreco` (`regras.js` L113) para o preço; `syncFromStorage`; edição ou cadastro; `persist`; `render`; fecha o diálogo e mostra "Produto atualizado." ou "Produto cadastrado.". Erros:

- Preço inválido: `showPriceError` (`app.js` L626) escreve a mensagem em `#input-price-error`, marca `aria-invalid="true"`, dá foco ao preço e desabilita "Salvar produto"; `clearPriceError` (`app.js` L622) desfaz quando o usuário digita de novo (listener `input` em `#input-price`, `app.js` L1274).
- Nome, SKU ou quantidade inválidos: toast "Revise os campos do produto." (sem mensagem por campo).
- Produto editado já excluído em outra aba: `showProductNotFound` (`app.js` L639) mostra o alerta e o botão "Fechar" e oculta `#product-fields`, "Cancelar" e "Salvar produto"; `resetProductDialog` (`app.js` L646) desfaz ao reabrir.

Observações:

- `#input-category` tem `<option>` sem atributo `value`: o valor lido é o próprio texto da opção. `#category-filter` (L74) tem `value` explícito e uma primeira opção vazia "Todas as categorias".
- `openProduct` começa com `exigir('produto_editar')`, chama `reset()` do formulário e `resetProductDialog`, e preenche os campos; para cadastro, `p` é `undefined` e valem os padrões (`''`, `'Informática'`).
- Unicidade de SKU e conferência da categoria com a lista não são feitas na develop (D8 e R08/R09 em [regras-de-negocio.md](regras-de-negocio.md); o cartão 21, PR #43, muda isso).

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2: Edição não grava o preço.**
> Histórico (v1.4): o ramo de edição não atribuía `p.price`, então o valor digitado no diálogo "Editar produto" era descartado. Na develop `saveProduct` grava `p.price` (`preco.preco`).

### 6.2 Movimentação (`#movement-form`, L151)

Diálogo `#movement-dialog` (L150). Título `h2` estático "Nova movimentação" (L153; não é alterado por JS). Overline "OPERAÇÃO". Botões: "Cancelar" (`type="button"`, `data-close`, L168) e "Registrar movimentação" (`type="submit"`, L169).

| id | Rótulo | Tipo | required | min | maxlength | step | Valor inicial | Opções | Validação |
|---|---|---|---|---|---|---|---|---|---|
| `move-product` (L157) | Produto (`label.full`) | `select` | sim | — | — | — | preenchido por `openMovement` | uma `<option value="${p.id}">nome · SKU</option>` por produto | `aplicarMovimentacao`: produto precisa existir |
| `move-type` (L158) | Tipo de operação | `select` | não | — | — | — | 1ª opção ("Entrada") | `entrada` "Entrada"; `saida` "Saída" | `aplicarMovimentacao`: 'Tipo de operação inválido.' |
| `move-quantity` (L161) | Quantidade (`label[for]` em `div.field`) | `number` | sim | 1 | — | 1 | `value="1"` (volta a 1 pelo `reset()`) | — | `aplicarMovimentacao`: inteiro maior que zero; saída não pode passar do saldo |
| `move-balance` (L164) | (parágrafo `p.full.form-hint`, `aria-live="polite"`) | — | — | — | — | — | vazio | — | prévia "Saldo atual: X un. · Após a saída: Y un." |
| `move-note` (L165) | Observação (`label.full`) | texto | não | — | 80 | — | vazio | — | `trim()`; opcional |

Placeholder de `#move-note`: "Ex.: Reposição do fornecedor" (L165). `#move-quantity` tem `inputmode="numeric"` e `aria-describedby="move-balance move-quantity-error"`; o erro fica em `#move-quantity-error` (L162).

- `openMovement` (`app.js` L813): `exigir('movimentar')`; sem produtos, toast "Cadastre um produto antes de movimentar." e o diálogo não abre; senão `reset()`, preenche `#move-product` com `escape(p.name) · escape(p.sku)`, limpa o erro e calcula a prévia.
- `updateMovementBalance` (`app.js` L833) escreve a prévia em `#move-balance`; é chamada por `onMovementFieldChange` (`app.js` L846), ligada a `change` em `#move-product` e `#move-type` e a `input` em `#move-quantity` (`app.js` L1291–L1293), e também quando outra aba grava e o diálogo está aberto.
- `saveMovement` (`app.js` L850): `exigirOuFechar('movimentar', 'movement-dialog')`; `syncFromStorage`; `aplicarMovimentacao` (`regras.js` L21). Erro de quantidade vai para `#move-quantity-error` com foco no campo; os demais erros (produto, tipo, saldo) vão para toast. Sucesso: atualiza o estoque, grava a movimentação com `produtoId`, `persist`, `render`, fecha e mostra "Movimentação registrada com sucesso.".
- `#move-type` não tem `required`, mas sempre tem valor, porque a primeira opção fica selecionada por padrão.

> [!NOTE]
> **Parcialmente corrigido na v1.5 (issue #29) — D7: tipo de movimentação.**
> O tipo é validado ao registrar (`aplicarMovimentacao`) e, na carga, quando presente (`camposDaMovimentacaoValidos`, ver [modelo-de-dados.md](modelo-de-dados.md)). Com este HTML o `select` só oferece `entrada` e `saida`. O que ainda diverge é o tipo **ausente** em dados já gravados: o painel trata como saída só `type === 'saida'` (`linhaMovimentoPainel`, `app.js` L532) e o histórico trata como entrada só `type === 'entrada'` (`linhaMovimentoTabela`, `app.js` L541).

### 6.3 Filtros da aba Produtos (fora de formulário)

Os dois controles ficam em `.filters` (L74).

| id | Tipo | Atributos | Opções | Evento |
|---|---|---|---|---|
| `search-input` | `input[type=search]` | `placeholder` e `aria-label` "Buscar produto ou código" | — | `input` (`app.js` L1283) -> `comProtecao(renderProducts)` |
| `category-filter` | `select` | `aria-label="Filtrar categoria"` | `""` "Todas as categorias"; Informática; Escritório; Acessórios (todas com `value`) | `change` (`app.js` L1286) -> `comProtecao(renderProducts)` |

`filtered` (`app.js` L586) chama `filtrarProdutos` (`regras.js` L436): categoria exata e busca (com `trim`) contida no nome ou no SKU, diferenciando maiúsculas e acentos (D9; ver UC-03 em [casos-de-uso.md](casos-de-uso.md)). A mesma lista filtrada alimenta `exportCsv` (`app.js` L880).

### 6.3a Aviso de tela e de carga (`#storage-alert`, L59)

Parágrafo fora de formulário e de aba, logo no início de `main` (aparece acima do título em qualquer aba). `role="alert"`, classe `form-warning` (âmbar; ver [css.md](css.md)) e `hidden` por padrão. O texto entra por `textContent`. Textos (literais):

| Situação | Texto | Constante |
|---|---|---|
| Migração da v1.4 concluída | "Os dados da versão 1.4 foram atualizados para a versão 1.5." (com N > 0 sem vínculo: "... Movimentações sem produto correspondente: N. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado".") | `AVISO_MIGRADO` (`app.js` L81), montado em `aplicarCarga` (`app.js` L1330) |
| v15 ilegível, cópia feita | "Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo." | `AVISO_CORROMPIDO` (`app.js` L75) |
| v15 ilegível, cópia falhou | "Os dados salvos neste navegador não puderam ser lidos. O StockLab abriu com os dados de exemplo." | `AVISO_CORROMPIDO_SEM_COPIA` (`app.js` L77) |
| v1.4 ilegível | "Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo." | `AVISO_V14_ILEGIVEL` (`app.js` L79) |
| Falha ao desenhar a tela | "Não foi possível exibir todos os dados na tela. Recarregue a página." | `AVISO_FALHA_TELA` (`app.js` L85), escrito por `comProtecao` (`app.js` L572) |

O aviso fica visível até recarregar a página ou "Restaurar dados" (o listener de `#reset-btn`, `app.js` L1310, esvazia e oculta). Os avisos da tela de entrada são outro elemento (`#login-aviso`, 6.5).

### 6.4 Exclusão (`#remove-dialog`, L173)

Diálogo de confirmação, sem `<form>`: não há campo, e todos os botões são `type="button"`, então Enter não submete nada. Fica depois do `#movement-dialog` e antes do `#senha-usuario-dialog`.

```html
<dialog id="remove-dialog" class="dialog" role="alertdialog" aria-labelledby="remove-dialog-title" aria-describedby="remove-dialog-desc remove-warning">
  <div class="dialog-inner">
    <div class="dialog-top">
      <div><span class="label-overline">CATÁLOGO</span><h2 id="remove-dialog-title">Excluir produto?</h2></div>
      <button type="button" class="close-btn" data-close="remove-dialog" aria-label="Fechar">✕</button>
    </div>
    <p id="remove-dialog-desc" class="dialog-text"></p>
    <p id="remove-warning" class="form-warning" hidden></p>
    <p id="remove-alert" class="form-alert" role="alert" hidden></p>
    <div class="dialog-actions">
      <button type="button" id="remove-cancel-btn" class="button ghost" data-close="remove-dialog">Cancelar</button>
      <button type="button" id="remove-confirm-btn" class="button danger">Excluir produto</button>
      <button type="button" id="remove-close-btn" class="button primary hidden" data-close="remove-dialog">Fechar</button>
    </div>
  </div>
</dialog>
```

| Estado | O que aparece |
|---|---|
| Normal (sem movimentações) | Descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.", "Cancelar" e "Excluir produto" (vermelho). `#remove-warning` oculto e vazio. |
| Com movimentações | Além do normal: aviso âmbar (`movementWarning`, `app.js` L721; "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." e, no plural, "Este produto tem N movimentações registradas. ...") e o botão vira "Excluir mesmo assim". |
| Produto não encontrado | Só o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." e o botão "Fechar" (mais o ✕); sem descrição, aviso, "Cancelar" ou confirmar. |

- `removeProduct` (`app.js` L753): `exigir('produto_excluir')`; `syncFromStorage`; `resetRemoveDialog` (`app.js` L725); conta as movimentações do produto com `contarMovimentacoes`; abre o diálogo e dá foco ao "Cancelar" (botão seguro, `focus()` explícito logo após `showModal()`, sem `autofocus`). Nada é apagado aqui.
- `confirmRemoveProduct` (`app.js` L781), ligado ao clique de `#remove-confirm-btn` (`app.js` L1281): `exigirOuFechar('produto_excluir', 'remove-dialog')`; `syncFromStorage`; exclui, grava, redesenha e mostra "Produto excluído.". Se a gravação falhar, o produto volta à lista em memória.
- `showRemoveNotFound` (`app.js` L738) monta o estado "não encontrado", que reaproveita `mostrarProdutoNaoEncontrado` (`app.js` L631) e dá foco ao "Fechar".
- **Foco ao fechar:** o evento `close` do diálogo chama `restoreRemoveFocus` (`app.js` L803, ligado em `app.js` L1282): o foco volta ao botão "Excluir" da linha; se a linha sumiu, ao da linha que ocupou o lugar; sem linhas, ao campo de busca.
- **Nome e descrição:** `aria-labelledby` aponta para o `h2`; `aria-describedby` lê a descrição e o aviso. Como `aria-describedby` lê elementos ocultos, `#remove-warning` fica sempre vazio quando oculto.

### 6.5 Login (`#login-form`, L21)

Dentro de `#login-painel` (L18; `aria-labelledby="login-titulo"`). O formulário tem as classes `form-grid login-form` e `novalidate`. Quem decide se este painel ou o do primeiro acesso aparece é `mostrarEntrada` (`app.js` L1379): com acesso legível, `#login-painel`, com foco em `#login-usuario`; sem acesso (primeira vez ou dados ilegíveis), `#primeiro-acesso`, com foco em `#pa-senha`.

| id | Rótulo | Tipo | Atributos | Observação |
|---|---|---|---|---|
| `login-usuario` (L22) | Usuário (`label.full`) | texto | `name="usuario"`, `autocomplete="username"`, `autocapitalize="none"`, `spellcheck="false"`, `maxlength="32"`, `required` | normalizado por `normalizarUsuario` antes de procurar o usuário |
| `login-senha` (L23) | Senha (`label.full`) | `password` | `name="senha"`, `autocomplete="current-password"`, `maxlength="128"`, `required` | limpa depois de uma tentativa |
| `login-erro` (L24) | (parágrafo `p.form-alert.full`) | — | `role="alert"`, `hidden` | erro do formulário |
| `login-enviar` (L25) | botão "Entrar" | `submit` | `button.primary.full` | desabilitado enquanto a senha é conferida |

- `entrarComSenha` (`app.js` L1445), ligada ao `submit` (`app.js` L1570): verifica o atraso progressivo, confere a senha com PBKDF2 (a conta inexistente é conferida contra `CREDENCIAL_FICTICIA`, `app.js` L347, para não revelar se o usuário existe) e, se tudo confere, grava a sessão e chama `iniciarPainel(s, true)`.
- Erros em `#login-erro` (por `mostrarErro`, `app.js` L1374): 'Usuário ou senha inválidos.' (`LOGIN_INVALIDO`, `app.js` L96; a mesma mensagem para usuário inexistente, inativo ou senha errada) e "Muitas tentativas seguidas. Aguarde N s e tente de novo." (`muitasTentativas`, `app.js` L110). O foco volta a `#login-senha`. Não há `aria-invalid` nos campos do login.
- `#login-aviso` (L17, `role="status"`, `form-warning`) mostra o aviso de uso único que a aba deixou antes de recarregar (`mostrarAviso`, `app.js` L1369): "Você saiu do StockLab." (`AVISO_SAIU`, `app.js` L97), "Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente." (`AVISO_SESSAO_ENCERRADA`, `app.js` L98), "Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador." (`AVISO_ACESSO_CORROMPIDO`, `app.js` L100), "O administrador já foi criado em outra aba. Entre com usuário e senha." (`ADMIN_JA_CRIADO`, `app.js` L102), e os avisos de ambiente sem criptografia (`ERRO_SEM_CRIPTO`, `app.js` L106) e sem armazenamento (`ERRO_ARMAZENAMENTO`, `app.js` L108), que também desabilitam os campos (`desabilitarEntrada`, `app.js` L1364).

Ver UC-13 e o detalhamento do fluxo em [acesso-e-perfis.md](acesso-e-perfis.md).

### 6.6 Primeiro acesso (`#primeiro-acesso-form`, L31)

Dentro de `#primeiro-acesso` (L28, com `aria-labelledby="pa-titulo"`), mostrado quando não há usuários. O parágrafo `.login-sub` (L30) explica que o usuário é **admin**.

| id | Rótulo | Tipo | Atributos | Observação |
|---|---|---|---|---|
| `pa-usuario` (L32) | Usuário | texto | `value="admin"`, `readonly`, `autocomplete="username"` | fixo |
| `pa-nome` (L33) | Nome de exibição | texto | `value="Administrador"`, `maxlength="60"`, `autocomplete="name"`, `required` | `validarNomeExibicao` |
| `pa-senha` (L34) | Senha (`label[for]` em `div.field.full`) | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="pa-regra"` | `#pa-regra` (`p.form-hint`): "Mínimo de 8 caracteres." |
| `pa-confirmacao` (L35) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` | `validarSenha` |
| `pa-erro` (L36) | (parágrafo `p.form-alert.full`) | — | `role="alert"`, `hidden` | erro do formulário |
| `pa-enviar` (L37) | botão "Criar administrador e entrar" | `submit` | `button.primary.full` | desabilitado durante o cálculo do hash |

`criarAdministrador` (`app.js` L1501), ligada ao `submit` (`app.js` L1571): valida o nome e a senha (erros por `marcarInvalido`, que marca o campo e dá foco), recusa se outra aba já criou o administrador (`ADMIN_JA_CRIADO`), gera a credencial, grava os dados de acesso e entra. Falha ao gravar: "O navegador não conseguiu salvar os dados de acesso." (`FALHA_GRAVAR_ACESSO`, `app.js` L104). A nota de segurança de L40 vale para as duas telas. Ver UC-14.

### 6.7 Meu perfil: nome e senha (aba Perfil)

Painel `#painel-meu-perfil` (L81), com `#perfil-usuario` e `#perfil-perfil` (L82) preenchidos por `renderPerfil` (`app.js` L895), e dois formulários em `div.perfil-grid` (L83).

| Formulário | Campo | Atributos | Erro |
|---|---|---|---|
| `#perfil-nome-form` (L84) | `perfil-nome` (L86), "Nome" | `maxlength="60"`, `autocomplete="name"`, `required`, `aria-describedby="perfil-nome-erro"` | `#perfil-nome-erro` (L87, `p.field-error.full`, `role="alert"`) |
| `#perfil-senha-form` (L90) | `senha-atual` (L92), "Senha atual" | `password`, `autocomplete="current-password"`, `maxlength="128"`, `required` | `#perfil-senha-erro` (L96, `p.field-error.full`, `role="alert"`) |
| | `senha-nova` (L93), "Nova senha" (`label[for]` em `div.field`) | `password`, `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="senha-regra"` | idem |
| | `senha-confirmacao` (L94), "Confirmar nova senha" | `password`, `autocomplete="new-password"`, `maxlength="128"`, `required` | idem |

`#senha-regra` (L95) é a dica "Mínimo de 8 caracteres.". Botões: "Salvar nome" (`#perfil-nome-salvar`, L88) e "Trocar senha" (`#perfil-senha-salvar`, L97), ambos `type="submit"` em `div.form-actions`.

- `salvarNome` (`app.js` L979), ligada ao `submit` do `#perfil-nome-form` (`app.js` L1233): `validarNomeExibicao`; sucesso "Nome atualizado.".
- `trocarSenha` (`app.js` L1000), chamada por `comTrava('perfil-senha-salvar', ...)` no `submit` (`app.js` L1234): confere a senha atual ('A senha atual não confere.'), valida a nova com `validarSenha`, grava a nova credencial, aumenta a geração e mostra "Senha alterada.". `comTrava` (`app.js` L931) impede duas execuções ao mesmo tempo e desabilita o botão enquanto roda.

Ver UC-16 e UC-17.

### 6.8 Novo usuário (`#novo-usuario-form`, L103)

Dentro de `#painel-usuarios` (L101, `hidden` até a permissão `gerenciar_usuarios`). Os campos ficam em `form.form-grid.perfil-form`.

| id | Rótulo | Tipo | Atributos |
|---|---|---|---|
| `novo-usuario` (L104) | Usuário | texto | `maxlength="32"`, `autocomplete="off"`, `autocapitalize="none"`, `spellcheck="false"`, `required`, `aria-describedby="novo-usuario-regra"` |
| `novo-nome` (L105) | Nome de exibição | texto | `maxlength="60"`, `autocomplete="off"`, `required` |
| `novo-perfil` (L106) | Perfil | `select` | `administrador`, `gestor`, `operador` (esta com `selected`) |
| `novo-senha` (L108) | Senha inicial | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |
| `novo-confirmacao` (L109) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |

`#novo-usuario-regra` (L107) é a dica "De 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.". O erro do formulário fica em `#novo-usuario-erro` (L110, `p.form-alert.full`, `role="alert"`) e o botão é "Criar usuário" (`#novo-usuario-criar`, L111).

`criarUsuario` (`app.js` L1053), chamada por `comTrava('novo-usuario-criar', ...)` no `submit` (`app.js` L1238): `exigir('gerenciar_usuarios')`; `validarNovoUsuario` e `validarSenha`; gera a credencial; confere de novo (outra aba pode ter mudado os usuários durante o cálculo do hash); grava e mostra "Usuário <nome> criado."; depois limpa o formulário. Ver UC-18.

### 6.9 Redefinir senha de outro usuário (`#senha-usuario-dialog`, L189)

Diálogo com `aria-labelledby="senha-usuario-titulo"`; formulário `#senha-usuario-form` (L190, `method="dialog"`, `novalidate`). Overline "USUÁRIOS" e título `#senha-usuario-titulo` "Redefinir senha" (L192). `#senha-usuario-desc` (L195, `p.dialog-text`) recebe "Nova senha para <usuário>.".

| id | Rótulo | Tipo | Atributos |
|---|---|---|---|
| `redef-id` (L196) | (sem rótulo) | `hidden` | id do usuário, preenchido ao abrir |
| `redef-senha` (L198) | Nova senha (`label[for]` em `div.field`) | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="redef-regra"` |
| `redef-confirmacao` (L199) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |

`#redef-regra` (L200) diz "Mínimo de 8 caracteres. A pessoa usa esta senha no próximo login, e as abas abertas por ela são encerradas." O erro fica em `#redef-erro` (L201, `p.field-error.full`, `role="alert"`). Botões: "Cancelar" (`data-close`, L204) e "Redefinir senha" (`#redef-salvar`, L205, `type="submit"`).

- `abrirRedefinirSenha` (`app.js` L1154): `exigir('gerenciar_usuarios')`; para o próprio usuário recusa com "Para trocar a sua senha, use Meu perfil." (`USE_MEU_PERFIL`, `app.js` L120); senão limpa o formulário, grava o id, escreve a descrição, abre o diálogo e dá foco a `#redef-senha`.
- `redefinirSenha` (`app.js` L1173), chamada por `comTrava('redef-salvar', ...)` no `submit` (`app.js` L1242): `exigirOuFechar`; `validarSenha`; credencial nova; aumenta a geração do usuário e mostra "Senha de <usuário> redefinida." antes de fechar o diálogo.

## 7. Mapa botão para função

Os eventos ficam em `ligarEventosPainel` (`app.js` L1258), `ligarEventosPerfil` (`app.js` L1232) e, para a tela de entrada, no fim do arquivo, em `login-form` e `primeiro-acesso-form` (`app.js` L1570–L1571). A coluna "Permissão" é a que `exigir` pede dentro da função (ver [acesso-e-perfis.md](acesso-e-perfis.md)); "—" quer dizer que basta ter sessão válida.

| Texto visível | Seletor / id | Linha HTML | Evento e listener | Função | Permissão | UC |
|---|---|---|---|---|---|---|
| ▦ Visão geral, ▤ Produtos, ⇅ Movimentações, ⓘ Sobre o sistema, ◉ Perfil e acesso | `.nav-link[data-tab]` | L48–L52 | `click` (`app.js` L1261) | `tab` (`app.js` L515) | — | UC-02 |
| Ver todas → | `[data-open-tab]` | L70 | `click` (`app.js` L1265) | `tab` (`app.js` L515) | — | UC-02, UC-08 |
| Sair | `#logout-btn` | L57 | `click` (`app.js` L1327) | `encerrarSessao` (`app.js` L442) | — | UC-15 |
| ↻ Restaurar dados | `#reset-btn` | L60 | `click` (`app.js` L1310) | função anônima do listener (`confirm`, `initialData`, `persist`, limpa os filtros, `render`) | `restaurar` | UC-10 |
| ＋ Novo produto | `#add-btn` | L60 | `click` (`app.js` L1272) | `openProduct` (`app.js` L658) | `produto_editar` | UC-04 |
| ⇩ Exportar CSV | `#export-btn` | L73 | `click` (`app.js` L1294) | `exportCsv` (`app.js` L880) | `exportar` | UC-09 |
| (campo de busca) | `#search-input` | L74 | `input` (`app.js` L1283) | `renderProducts` (`app.js` L592), via `comProtecao` | — | UC-03 |
| (filtro de categoria) | `#category-filter` | L74 | `change` (`app.js` L1286) | `renderProducts` (`app.js` L592), via `comProtecao` | — | UC-03 |
| Editar (gerado) | `[data-edit]` em `#product-table` | L75 | `click`, delegação (`app.js` L1275) | `openProduct` (`app.js` L658) | `produto_editar` | UC-05 |
| Excluir (gerado) | `[data-remove]` em `#product-table` | L75 | `click`, delegação (`app.js` L1275) | `removeProduct` (`app.js` L753): só abre a confirmação | `produto_excluir` | UC-06 |
| Excluir produto / Excluir mesmo assim | `#remove-confirm-btn` | L184 | `click` (`app.js` L1281) | `confirmRemoveProduct` (`app.js` L781) | `produto_excluir` | UC-06 |
| ＋ Registrar movimentação | `#move-btn` | L78 | `click` (`app.js` L1289) | `openMovement` (`app.js` L813) | `movimentar` | UC-07 |
| Salvar produto | `#product-form` (botão `#product-save-btn`, L145) | L125 | `submit` (`app.js` L1273) | `saveProduct` (`app.js` L674) | `produto_editar` | UC-04, UC-05 |
| (campo Preço) | `#input-price` | L138 | `input` (`app.js` L1274) | `clearPriceError` (`app.js` L622) | — | UC-04, UC-05 |
| Registrar movimentação (no diálogo) | `#movement-form` (botão L169) | L151 | `submit` (`app.js` L1290) | `saveMovement` (`app.js` L850) | `movimentar` | UC-07 |
| (produto, tipo e quantidade) | `#move-product`, `#move-type`, `#move-quantity` | L157, L158, L161 | `change`, `change`, `input` (`app.js` L1291–L1293) | `onMovementFieldChange` (`app.js` L846) | — | UC-07 |
| ✕, Cancelar e Fechar | `[data-close]` | L128, L144, L146, L154, L168, L177, L183, L185, L193, L204 | `click` (`app.js` L1270) | `close()` do diálogo; no de exclusão, o evento `close` chama `restoreRemoveFocus` (`app.js` L803) | — | UC-11 |
| Entrar | `#login-form` (botão `#login-enviar`, L25) | L21 | `submit` (`app.js` L1570) | `entrarComSenha` (`app.js` L1445) | — | UC-13 |
| Criar administrador e entrar | `#primeiro-acesso-form` (botão `#pa-enviar`, L37) | L31 | `submit` (`app.js` L1571) | `criarAdministrador` (`app.js` L1501) | — | UC-14 |
| Salvar nome | `#perfil-nome-form` | L84 | `submit` (`app.js` L1233) | `salvarNome` (`app.js` L979) | — | UC-16 |
| Trocar senha | `#perfil-senha-form` | L90 | `submit` (`app.js` L1234) | `comTrava` (`app.js` L931) -> `trocarSenha` (`app.js` L1000) | — | UC-17 |
| Criar usuário | `#novo-usuario-form` | L103 | `submit` (`app.js` L1238) | `comTrava` (`app.js` L931) -> `criarUsuario` (`app.js` L1053) | `gerenciar_usuarios` | UC-18 |
| (select de perfil, gerado) | `[data-perfil-de]` em `#usuarios-tabela` | L113 | `change` (`app.js` L1246) | `mudarPerfil` (`app.js` L1117) | `gerenciar_usuarios` | UC-18 |
| Ativar / Desativar (gerado) | `[data-alternar-ativo]` em `#usuarios-tabela` | L113 | `click`, delegação (`app.js` L1250) | `alternarAtivo` (`app.js` L1135) | `gerenciar_usuarios` | UC-18 |
| Redefinir senha (gerado) | `[data-redefinir-senha]` em `#usuarios-tabela` | L113 | `click`, delegação (`app.js` L1250) | `abrirRedefinirSenha` (`app.js` L1154) | `gerenciar_usuarios` | UC-18 |
| Redefinir senha (no diálogo) | `#senha-usuario-form` (botão `#redef-salvar`, L205) | L190 | `submit` (`app.js` L1242) | `comTrava` (`app.js` L931) -> `redefinirSenha` (`app.js` L1173) | `gerenciar_usuarios` | UC-18 |
| Salvar permissões | `#permissoes-salvar` | L116 | `click` (`app.js` L1256) | `salvarPermissoes` (`app.js` L1214) | `gerenciar_usuarios` | UC-19 |

Além dos botões, `ligarEventosPainel` registra o evento `storage` de `window` (`app.js` L1297): quando outra aba grava a chave de dados ou a de acesso, esta aba reaplica as permissões, relê os dados e redesenha. Detalhes em [app-js.md](app-js.md).

> [!NOTE]
> **Corrigido na v1.5 (issue #4) — D4: Exclusão de produto sem confirmação.** O clique em "Excluir" abre `#remove-dialog` (`removeProduct`); só `#remove-confirm-btn` (`confirmRemoveProduct`) exclui. As movimentações do produto continuam no histórico, agora com o rótulo "Produto removido" (D5). Ainda não há desfazer.

```mermaid
flowchart LR
    B1["Menu lateral (data-tab)"]
    B2["Ver todas"]
    B3["Restaurar dados"]
    B4["Novo produto"]
    B5["Exportar CSV"]
    B6["Busca e filtro"]
    B7["Editar (gerado)"]
    B8["Excluir (gerado)"]
    B9["Registrar movimentação"]
    B10["Salvar produto (submit)"]
    B11["Registrar (submit)"]
    B12["Fechar e Cancelar"]
    B13["Sair"]
    B14["Entrar (submit)"]
    B15["Criar administrador (submit)"]
    B16["Salvar nome / Trocar senha"]
    B17["Criar usuário e ações da tabela"]
    B18["Salvar permissões"]

    F1["tab() L515"]
    F2["listener de reset L1310"]
    F3["openProduct() L658"]
    F4["exportCsv() L880"]
    F5["renderProducts() L592"]
    F6["removeProduct() L753"]
    F7["openMovement() L813"]
    F8["saveProduct() L674"]
    F9["saveMovement() L850"]
    F10["dialog.close()"]
    F11["encerrarSessao() L442"]
    F12["entrarComSenha() L1445"]
    F13["criarAdministrador() L1501"]
    F14["salvarNome() L979 / trocarSenha() L1000"]
    F15["criarUsuario() L1053, mudarPerfil() L1117, alternarAtivo() L1135, abrirRedefinirSenha() L1154"]
    F16["salvarPermissoes() L1214"]

    B1 -->|"L1261"| F1
    B2 -->|"L1265"| F1
    B3 -->|"L1310"| F2
    B4 -->|"L1272"| F3
    B5 -->|"L1294"| F4
    B6 -->|"L1283, L1286"| F5
    B7 -->|"L1275"| F3
    B8 -->|"L1275"| F6
    B9 -->|"L1289"| F7
    B10 -->|"L1273"| F8
    B11 -->|"L1290"| F9
    B12 -->|"L1270"| F10
    B13 -->|"L1327"| F11
    B14 -->|"L1570"| F12
    B15 -->|"L1571"| F13
    B16 -->|"L1233, L1234"| F14
    B17 -->|"L1238, L1246, L1250"| F15
    B18 -->|"L1256"| F16
```

## 8. Conteúdo gerado dinamicamente

`render` (`app.js` L583) chama `comProtecao(desenharPainel)`: se o desenho falhar (por exemplo, elemento ausente), o erro vai para o console e o `#storage-alert` mostra `AVISO_FALHA_TELA` (6.3a). `desenharPainel` (`app.js` L548) escreve as métricas e as duas listas da visão geral e chama `renderProducts` (`app.js` L592) e `renderMovements` (`app.js` L615). Todo texto vindo de dados do usuário passa por `escape` (`app.js` L222); números por `number` (`app.js` L221) e valores monetários por `money` (`app.js` L219), ambos em `pt-BR`. `listaOuVazio` (`app.js` L235) devolve as linhas ou a mensagem de lista vazia.

### 8.1 Métricas (`#metric-*`)

| id | Conteúdo escrito | Onde |
|---|---|---|
| `metric-products` | `number(totais.produtos)`, de `totaisDoPainel` (`regras.js` L413) | `desenharPainel` (`app.js` L548) |
| `metric-units` | `number(totais.unidades)`, soma dos saldos | `desenharPainel` (`app.js` L548) |
| `metric-value` | `money(...)` do resultado de `calcularValorEmEstoque` (`regras.js` L87), a soma de preço × quantidade | `desenharPainel` (`app.js` L548) |
| `metric-alerts` | `number(produtosEmAlerta(...).length)`, produtos com estoque menor que `LIMITE_ESTOQUE_BAIXO` (5, `regras.js` L390) | `desenharPainel` (`app.js` L548) |

Estado vazio: com lista de produtos vazia, as métricas mostram `0` e `R$ 0,00` (`totaisDoPainel([])` devolve zeros e `calcularValorEmEstoque([])` devolve 0), não o `-` inicial do HTML (`.stat-number`, L64–L67). O `-` só aparece antes do primeiro `render`. Na demonstração: 8 produtos, 61 unidades, R$ 25.072,00 e 4 produtos em alerta (ver [modelo-de-dados.md](modelo-de-dados.md)).

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade.** O cartão usa `money(calcularValorEmEstoque(data.products))`. Itens com `price` ou `stock` inválidos são ignorados. Cobertura: `test/unit/regras.test.js` e `test/e2e/valor.e2e.test.js`.

### 8.2 `#low-stock-list`

`produtosEmAlerta` (`regras.js` L405) devolve os produtos com estoque abaixo do limite, do menor para o maior saldo. Cada item (`desenharPainel`, `app.js` L548):

```html
<div class="item-row">
  <div>
    <div class="item-name">{nome}</div>
    <div class="item-sub">{sku} · {categoria}</div>
  </div>
  <span class="qty-tag">{estoque} unidade(s)</span>
</div>
```

Estado vazio: `<div class="empty">Nenhum produto em atenção neste momento.</div>`

### 8.3 `#recent-movements`

`ultimasMovimentacoes(data.movements, RECENTES_NO_PAINEL)` (`regras.js` L425) devolve as 4 movimentações mais recentes (`RECENTES_NO_PAINEL` em `app.js` L88), na ordem de registro invertida. Cada item vem de `linhaMovimentoPainel` (`app.js` L532):

```html
<div class="item-row">
  <div class="movement-meta">
    <span class="movement-type saida">↗</span>   <!-- tipo saida: classe "saida" e seta ↗; demais: sem classe e seta ↙ -->
    <div>
      <div class="item-name">{produto}</div>
      <div class="item-sub">Saída · {data}</div>  <!-- "Entrada" para tipos diferentes de saida; data via toLocaleDateString('pt-BR') -->
      <!-- sem produto vinculado: item-name = <span class="state-badge neutral">Produto removido</span>
           e item-sub = <span class="removed-detail">id 2</span> · Saída · {data} -->
    </div>
  </div>
  <strong>-{quantidade}</strong>                  <!-- "+" quando o tipo não é saida -->
</div>
```

O nome vem de `produtoDaMovimentacao` (`regras.js` L361), que acha o produto pelo `produtoId`. Estado vazio: `<div class="empty">Ainda não há movimentações registradas.</div>`

### 8.4 `#product-table` e `#table-summary`

`renderProducts` (`app.js` L592) escreve em `#table-summary` "Exibindo {filtrados} de {total} produto(s)" e um `tr` por produto filtrado:

```html
<tr>
  <td><strong>{nome}</strong><small>{sku}</small></td>
  <td>{categoria}</td>
  <td>{preço em R$}</td>
  <td>{estoque}</td>
  <td><span class="state-badge {good|low|zero}">{Disponível|Estoque baixo|Sem estoque}</span></td>
  <td>
    <div class="table-actions">
      <button type="button" data-edit="{id}">Editar</button>
      <button type="button" class="danger" data-remove="{id}">Excluir</button>
    </div>
  </td>
</tr>
```

A situação vem de `situacaoDoEstoque` (`regras.js` L397): estoque 0 -> "Sem estoque" (`zero`); menor que `LIMITE_ESTOQUE_BAIXO` (5) -> "Estoque baixo" (`low`); senão "Disponível" (`good`). **Os botões dependem da permissão:** "Editar" só aparece com `pode('produto_editar')` e "Excluir" com `pode('produto_excluir')` (`pode`, `app.js` L422). Sem nenhuma das duas, a célula de ações mostra `<span class="muted-cell" aria-label="Sem ações disponíveis">—</span>` (classe `.muted-cell`, `styles.css` L45).

Estado vazio: `<tr><td colspan="6" style="text-align:center;padding:35px">Nenhum produto encontrado.</td></tr>` (é o único estilo inline gerado pelo JS).

### 8.5 `#movement-table`

`renderMovements` (`app.js` L615) escreve todas as movimentações, da mais recente para a mais antiga (`ultimasMovimentacoes` sem o argumento `n`). Cada linha vem de `linhaMovimentoTabela` (`app.js` L541):

```html
<tr>
  <td>{data e hora via toLocaleString('pt-BR')}</td>
  <td><strong>{produto}</strong></td>  <!-- nome atual, achado pelo id -->
  <td><span class="state-badge {good|low}">{Entrada|Saída}</span></td>
  <td>{quantidade}</td>
  <td>{observação ou —}</td>
</tr>
```

Estado vazio: `<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>`

Para movimentação sem produto, a célula do produto é `<span class="state-badge neutral">Produto removido</span><small class="removed-detail">id 2</small>` (ou "Produto não identificado" com `nome registrado: <nome>`). Nome e detalhe passam por `escape`. O tipo ausente ou desconhecido aparece como "Saída" aqui e como "Entrada" no painel (D7, parcial; ver 6.2).

### 8.6 `#usuarios-tabela`

`renderPerfil` (`app.js` L895) escreve um `tr` por usuário, ordenado por id, só para quem tem `gerenciar_usuarios` (para os demais a tabela fica vazia e o painel, `hidden`):

```html
<tr data-usuario-id="{id}">
  <td><strong>{usuário}</strong> <small>(você)</small></td>   <!-- "(você)" só na linha do próprio usuário -->
  <td>{nome}</td>
  <td class="usuarios-acoes">
    <select data-perfil-de="{id}" aria-label="Perfil de {usuário}">
      <option value="administrador">Administrador</option> <!-- uma por perfil; a atual com selected -->
    </select>
  </td>
  <td><span class="state-badge {good|neutral}">{Ativo|Inativo}</span></td>
  <td>
    <div class="table-actions">
      <button type="button" data-alternar-ativo="{id}">{Ativar|Desativar}</button>
      <button type="button" data-redefinir-senha="{id}">Redefinir senha</button>   <!-- ausente na linha do próprio usuário -->
    </div>
  </td>
</tr>
```

O cabeçalho da tabela (`#usuarios-tabela`, L113) tem cinco colunas: Usuário, Nome, Perfil, Situação e Ações; o `select` fica na coluna Perfil, cuja célula leva a classe `usuarios-acoes`.

### 8.7 `#permissoes-tabela`

`renderPerfil` (`app.js` L895) desenha a matriz de permissões, um `tr` por permissão configurável (`PERMISSOES_CONFIGURAVEIS`, rótulos em `ROTULOS_PERMISSAO`) e um último `tr` para `gerenciar_usuarios`. A tabela tem a classe `perm-table` (L117) e as colunas Permissão, Administrador, Gestor e Operador:

- Coluna Administrador: caixa marcada e `disabled`, com `aria-label="Administrador: <permissão> (fixo)"`.
- Colunas Gestor e Operador: `input[type=checkbox]` com `id="perm-<perfil>-<permissão>"`, `data-perfil`, `data-permissao`, `aria-label="<Perfil>: <permissão>"` e `checked` conforme a configuração gravada.
- Linha `gerenciar_usuarios`: Gestor e Operador mostram `<span aria-label="Não disponível">—</span>`, sem caixa.

A matriz só é redesenhada quando as permissões gravadas mudam (`assinaturaMatriz`, `app.js` L893), o que preserva marcas ainda não salvas. `salvarPermissoes` (`app.js` L1214) lê as caixas marcadas e grava com `validarPermissoes`; o botão é `#permissoes-salvar` (L116). Ver UC-19.

### 8.8 Barra do usuário

`aplicarPermissoes` (`app.js` L457) preenche, a cada ação e a cada mudança em outra aba:

- `#user-name` com o nome de exibição e `#user-role` com o rótulo do perfil (`ROTULOS_PERFIL`);
- `#user-avatar` com as iniciais (`iniciais`, `app.js` L449: a primeira letra das duas primeiras palavras do nome, ou as duas primeiras letras se houver uma palavra só, em maiúsculas), mais `aria-label` e `title` "Nome (Perfil)";
- o atributo `hidden` de `#add-btn`, `#reset-btn`, `#export-btn` e `#move-btn`, conforme `produto_editar`, `restaurar`, `exportar` e `movimentar`;
- o fechamento de diálogos abertos cujo perfil perdeu a permissão;
- o redesenho da aba Perfil, se estiver visível.

No HTML (L57) o avatar traz "SL", `aria-label=""` e `title=""`, e `#user-name` e `#user-role` vêm vazios; tudo isso é substituído antes de o painel ser mostrado.

## 9. Textos estáticos relevantes

| Texto | Onde | Linha |
|---|---|---|
| "SISTEMA DE GESTÃO · VERSÃO 1.5" | `.eyebrow` do hero | L60 |
| "● Demonstração" | `.pill` na topbar | L57 |
| "Ambiente local" / "Dados neste navegador" | `.sidebar-bottom`, rodapé da sidebar | L54 |
| "Gestão simplificada" | `.brand`, marca da sidebar | L45 |
| "Gestão simplificada" | `.login-brand`, marca do cartão de entrada | L16 |
| "Entrar no StockLab" | `#login-titulo` | L19 |
| "Informe o seu usuário e a sua senha." | `.login-sub` do login | L20 |
| "Primeiro acesso" | `#pa-titulo` | L29 |
| "Nenhum usuário foi cadastrado neste navegador. Crie a senha do administrador para começar. O usuário é admin." | `.login-sub` do primeiro acesso | L30 |
| "Os usuários e as senhas ficam só neste navegador. Sem servidor, isto é um controle de uso, não uma proteção forte." | `.login-nota`, a nota de segurança (nas duas telas de entrada) | L40 |
| "Versão: 1.5 (demonstração)" | `.info-grid`, aba Sobre | L79 |
| "Armazenamento: Local neste navegador" | `.info-grid` | L79 |
| "Público: Operadores e gestores" | `.info-grid` (base dos atores Operador e Gestor) | L79 |
| "Manutenção: Nova equipe de projeto" | `.info-grid` | L79 |
| "Solicitação da empresa" (melhorar confiabilidade, reduzir dificuldades operacionais, planejar a próxima versão) | `h3` e `p` da aba Sobre | L79 |
| "Esta aplicação é um cenário de aprendizagem. Nenhum dado é enviado para servidores externos." | `.note` | L79 |
| "StockLab • catálogo local" | `.table-footer` da tabela de produtos | L76 |
| "StockLab © 2026 · Software fictício para atividade educacional" | `footer` | L120 |

Textos dos cartões de métrica (`.stat-card`, L64–L67): "Produtos cadastrados / Itens no catálogo", "Unidades em estoque / Somatório das quantidades", "Valor em estoque / Soma de preço × quantidade em estoque.", "Produtos com alerta / Itens abaixo do nível recomendado". Painéis da visão geral (`.panel-head`, L69 e L70): "Estoque em atenção" e "Últimas movimentações".

Textos da aba Perfil (`#tab-perfil`, L80–L119):

- `#perfil-usuario` (L82): "Meu perfil" e "Usuário <usuário> · Perfil <perfil>".
- `h3` (L85 e L91): subtítulos "Nome de exibição" e "Trocar senha".
- `h2` (L102): "Usuários", com "Crie contas e defina o perfil de cada pessoa. Só o administrador vê esta seção.".
- `#permissoes-salvar` (L116): "Permissões por perfil", com "As permissões do Administrador são fixas. Marque o que o Gestor e o Operador podem fazer. Ver o painel, os produtos e as movimentações é sempre permitido.".

Cabeçalhos de tabela: `#product-table` (L75) Produto, Categoria, Valor unitário, Em estoque, Situação, Ações; `#movement-table` (L78) Data, Produto, Operação, Quantidade, Observação; `#usuarios-tabela` (L113) Usuário, Nome, Perfil, Situação, Ações; `#permissoes-tabela` (L117) Permissão, Administrador, Gestor, Operador.

Textos preenchidos por JS: o alerta "Produto não encontrado; ..." e os erros do preço "Informe um preço maior que zero.", "Informe um preço de até R$ 1.000.000,00." e "Informe o preço com no máximo 2 casas decimais." (de `validarPreco`, `regras.js` L113); a descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita." e o botão "Excluir mesmo assim" do diálogo de exclusão (6.4); a prévia "Saldo atual: X un. · Após a saída: Y un." (6.2); os textos de `#storage-alert` (6.3a) e de `#login-aviso` (6.5); e os toasts de cada ação (`notify`, `app.js` L481, que escreve em `#toast` e liga a classe `visible` por 3,5 s).

O texto "Dados neste navegador" corresponde ao armazenamento em `localStorage` (`KEY` em `app.js` L70 e, para os usuários, `KEY_ACESSO` em `app.js` L89); ver [modelo-de-dados.md](modelo-de-dados.md).

## 10. Acessibilidade (fatos observáveis)

Presentes no HTML:

- `lang="pt-BR"` (L2) e `aria-label="Menu principal"` em `nav` (L47).
- `aria-label` no campo de busca ("Buscar produto ou código") e no filtro de categoria ("Filtrar categoria") (L74).
- `aria-label="Fechar"` nos botões "✕" dos quatro diálogos (L128, L154, L177, L193).
- `role="status"` e `aria-live="polite"` no `#toast` (L61); `notify` escreve o texto nele. `role="status"` também em `#login-aviso` (L17), e `aria-live="polite"` em `#move-balance` (L164).
- `role="alert"` nos avisos e erros: `#storage-alert` (L59), `#login-erro` (L24), `#pa-erro` (L36), `#perfil-nome-erro` (L87), `#perfil-senha-erro` (L96), `#novo-usuario-erro` (L110), `#redef-erro` (L201), `#product-form-alert` (L130), `#input-price-error` (L139), `#move-quantity-error` (L162), `#remove-alert` (L181) e o parágrafo do `noscript` (L13). Os erros começam `hidden` e `mostrarErro` limpa o texto antes de escrever, para o leitor de tela anunciar de novo.
- `aria-describedby` nos campos: `#pa-senha` (L34), `#perfil-nome` (L86), `#senha-nova` (L93), `#novo-usuario` (L104), `#redef-senha` (L198), `#input-price` (L138) e `#move-quantity` (L161). `aria-labelledby` nas seções `#login-painel` (L18) e `#primeiro-acesso` (L28) e nos diálogos `#remove-dialog` (L173) e `#senha-usuario-dialog` (L189).
- `aria-invalid="true"` nos campos com erro, posto por `marcarInvalido` (`app.js` L949) e removido por `limparErros` (`app.js` L942); o foco vai para o campo com erro.
- `tabindex="-1"` no `#page-title` (L60): depois de um login (`iniciarPainel` com `interativo` verdadeiro, `app.js` L1345) o foco vai para o título; ao recarregar com sessão válida o foco não é movido. O CSS tira o contorno desse foco (`#page-title:focus`, `styles.css` L46).
- `role="img"` no avatar (L57), com `aria-label` e `title` "Nome (Perfil)" definidos por `aplicarPermissoes`.
- Gerados: `aria-label="Perfil de <usuário>"` em cada `select` de perfil, `aria-label` em cada caixa da matriz (o do Administrador termina em "(fixo)"), `aria-label="Não disponível"` nos traços da matriz e `aria-label="Sem ações disponíveis"` no traço da tabela de produtos.
- `alertdialog` no diálogo de exclusão (L173): nome pelo `h2`, descrição pelo texto e pelo aviso (`aria-describedby="remove-dialog-desc remove-warning"`); foco inicial no "Cancelar", o botão seguro; Esc cancela sem excluir (comportamento nativo do `<dialog>`); ao fechar, `restoreRemoveFocus` devolve o foco ao "Excluir" da linha (ou da linha vizinha, ou à busca); anel de foco visível (`:focus-visible`, 3 px violeta) nos botões e no ✕ dos diálogos (ver [css.md](css.md)).
- O chip "Produto removido" / "Produto não identificado" é **texto** (não só cor) e o detalhe ("id N") é texto comum.
- Rótulos: cada `label` envolve o seu controle nos formulários; usam `label` com `for` explícito o preço do produto (`for="input-price"`, L137), a quantidade da movimentação (`for="move-quantity"`, L160), a senha do primeiro acesso (`for="pa-senha"`, L34), a nova senha do perfil (`for="senha-nova"`, L93) e a nova senha da redefinição (`for="redef-senha"`, L198); o `.searchbox` envolve o campo de busca (L74).
- `autocomplete` nos campos de acesso: `username`, `current-password`, `new-password` e `name` (6.5 a 6.9); `autocomplete="off"` no cadastro de usuário (L104, L105).
- `title="Voltar aos dados iniciais"` em `#reset-btn` (L60).
- Os diálogos são abertos com `showModal()` (`openProduct`, `openMovement`, `removeProduct` e `abrirRedefinirSenha`).

Ausências observáveis (sem juízo adicional):

- Os botões `.nav-link` (L48–L52), `#reset-btn` e `#add-btn` (L60), `.text-button` (L70), `#export-btn` (L73) e `#move-btn` (L78) não têm atributo `type`; como não estão dentro de um `form`, não submetem nada. `#logout-btn` (L57), os botões dos diálogos e os das tabelas geradas têm `type` explícito.
- A aba ativa não recebe `aria-current` nem `aria-selected`; só a classe `active` (`tab`, `app.js` L515).
- Os ícones tipográficos (`.searchbox`, L74; `.nav-link`, L48–L52; `.stat-icon`, L64–L67; `.pill`, L57; e ↻ ＋ ⇩ nos botões) estão em texto comum, sem `aria-hidden`.
- Os diálogos `#product-dialog` (L124) e `#movement-dialog` (L150) não têm `aria-label` nem `aria-labelledby`; `#remove-dialog` (L173) e `#senha-usuario-dialog` (L189) têm.
- As tabelas não usam `scope` nos `th` (L75, L78, L113, L117).
- Os campos `input-stock` (L141) e `input-price` (L138) não têm texto de ajuda permanente; o preço só tem o erro associado por `aria-describedby`.

> [!NOTE]
> **Comportamento atual**
> O campo de busca tem `outline:none` no foco (`.searchbox input`, `styles.css` L1), sem indicador substituto; o foco dos campos dos formulários só ajusta `outline-color` (`.form-grid input`, `styles.css` L1). Registrado como D14 (ver [css.md](css.md)).

## Conferência dos números

Comandos usados para os números citados neste arquivo (rodados no `index.html` da develop):

```bash
wc -l index.html                                                # 210 linhas
grep -oE ' id="[^"]+"' index.html | sort -u | wc -l             # 118 ids únicos
grep -c '<dialog' index.html                                    # 4 diálogos
grep -c 'data-close=' index.html                                # linhas com data-close (10 botões)
grep -oE 'data-close="[^"]+"' index.html | wc -l                # 10
grep -oE 'data-tab="[^"]+"' index.html | wc -l                  # 5
grep -oE 'novalidate' index.html | wc -l                        # 8 formulários com novalidate
node cdoc_scripts/ids_tabela.js index.html                      # tabela da seção 4 (118 linhas)
```
