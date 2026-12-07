# Interface HTML (`index.html`)

Atualizado para o cartão 15 (issue #17): `index.html` carrega `api.js` antes de `app.js` (`<script defer src="api.js">`) e os dados vêm da API. Os números `Lnn` de `index.html` e de `app.js` nas partes que o cartão não mexeu são da revisão anterior; use o id ou o nome da função.

**Cartão 30 (issue #63), parte 1.** O item de menu "Perfil e acesso" virou **Configurações** (mesmo `data-tab="perfil"` e `#tab-perfil`), com uma barra de abas (`#config-abas`, `role="tablist"`) e um painel por aba (`role="tabpanel"`); o painel de Meu perfil ganhou Dados pessoais, Preferências (tema) e Minhas permissões; a tela de entrada ganhou o aviso de Caps Lock, "Mostrar senha" e "Esqueci a senha"; e o `<meta name="color-scheme">` passou a `light dark`. A seção "Configurações (cartão 30)" mais abaixo descreve o HTML novo; os números `Lnnn` das linhas de `#tab-perfil` e dos formulários de perfil e de login, neste arquivo, são do HTML anterior e **não foram renumerados**: use os ids.

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)". Os nomes de classe CSS são os do padrão BEM em português (cartão 18, parte 2); o mapa dos nomes antigos está em [css.md](css.md), seção 9. O `styles.css` é citado por seletor, sem número de linha.

[Voltar ao README](README.md) · Relacionados: [app-js.md](app-js.md), [css.md](css.md), [acesso-e-perfis.md](acesso-e-perfis.md), [casos-de-uso.md](casos-de-uso.md), [regras-de-negocio.md](regras-de-negocio.md)

Este documento descreve a estrutura estática do `index.html` e o HTML que o `app.js` injeta em tempo de execução: regiões, abas, ids, atributos `data-*`, formulários, o mapa botão para função e os textos. O `index.html` tem 227 linhas e duas telas: a **tela de entrada** (login e primeiro acesso) e o **painel** (sidebar, barra superior e cinco abas), mais quatro diálogos. As duas telas ficam sempre no DOM e o atributo `hidden` decide qual aparece (ver [acesso-e-perfis.md](acesso-e-perfis.md)).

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
| Sem JavaScript | `<noscript>` com `<p class="erro-carregamento" role="alert">`: "O StockLab precisa do JavaScript habilitado no navegador." | index.html L13 |

Os dois scripts têm `defer`: rodam depois que o DOM existe e na ordem em que aparecem, então `regras.js` publica `window.StockLabRegras` antes de o `app.js` ler. Se o `regras.js` não carregar (ou faltar alguma função de `NECESSARIAS`), o `app.js` cria no início do `body` um `div.erro-carregamento` com `role="alert"` e termina (`NECESSARIAS` em `app.js` L4; ver [app-js.md](app-js.md)). Nenhuma fonte, biblioteca ou recurso externo é referenciado no HTML. O CSS cita a família `Inter` na pilha de fontes, mas não há `@font-face` nem `<link>` para carregá-la (ver [css.md](css.md)).

## 2. Estrutura

### 2.1 Árvore

Linhas do `index.html` entre parênteses. Todo elemento com `[hidden]` começa oculto e é mostrado pelo `app.js`.

```text
body (L12)
├─ noscript > p.erro-carregamento[role=alert] (L13)
├─ main#login-screen.login[hidden] (L14–L42)          tela de entrada
│  └─ div.login__cartao (L15–L41)
│     ├─ div.marca.login__marca (L16)
│     ├─ p#login-aviso.aviso-formulario[role=status][hidden] (L17)
│     ├─ section#login-painel[hidden] (L18–L27)
│     │  ├─ h1#login-titulo "Entrar no StockLab" (L19), p.login__subtitulo (L20)
│     │  └─ form#login-form.formulario.login__formulario[novalidate] (L21–L26)
│     ├─ section#primeiro-acesso[hidden] (L28–L39)
│     │  ├─ h1#pa-titulo "Primeiro acesso" (L29), p.login__subtitulo (L30)
│     │  └─ form#primeiro-acesso-form.formulario.login__formulario[novalidate] (L31–L38)
│     └─ p.login__nota (L40)
├─ div#layout.estrutura[hidden] (L43–L124)                      painel
│  ├─ aside.barra-lateral (L44–L55)
│  │  ├─ div.marca (L45)
│  │  ├─ p.barra-lateral__legenda (L46) "ESPAÇO DE TRABALHO"
│  │  ├─ nav.navegacao[aria-label="Menu principal"] (L47–L53)
│  │  │  └─ 5x button.navegacao__link[data-tab] (L48–L52)
│  │  └─ div.barra-lateral__rodape (L54)
│  └─ div.pagina (L56–L123)
│     ├─ header.barra-topo (L57)
│     │  ├─ div.barra-topo__trilha -> strong#crumb
│     │  └─ div.barra-topo__direita -> span.pilula.pilula--demonstracao, div.usuario (span#user-avatar, span.usuario__info > strong#user-name + small#user-role), button#logout-btn
│     └─ main.principal (L58–L122)
│        ├─ p#storage-alert.aviso-formulario[role=alert][hidden] (L59)
│        ├─ div#server-alert (cartão 15: #server-alert-titulo, #server-alert-detalhe, button#server-retry-btn)
│        ├─ div#migracao-alert (cartão 15: #migracao-texto, button#migracao-importar-btn, button#migracao-descartar-btn)
│        ├─ p#sku-alert.aviso-formulario[role=alert][hidden] (L60)
│        ├─ section.destaque (L61): h1#page-title[tabindex=-1], p#page-description, button#reset-btn, button#add-btn
│        ├─ div#toast.notificacao[aria-live=polite] (L62): fila de avisos; cada item é criado por `notify` (`.notificacao__item--sucesso`, `--aviso` ou `--erro`)
│        ├─ section#tab-inicio.aba (L63–L72)                       [visível]
│        │  ├─ div.grade-resumo (L64–L69) -> 4x div.cartao-resumo
│        │  └─ div.duas-colunas (L70–L71): painel "Estoque em atenção" e painel "Últimas movimentações"
│        ├─ section#tab-produtos.aba.oculto (L73–L78)
│        ├─ section#tab-movimentacoes.aba.oculto (L79)
│        ├─ section#tab-sobre.aba.oculto (L80)
│        ├─ section#tab-perfil.aba.oculto (L81–L120)
│        │  ├─ div#config-abas.subabas[role=tablist]: 5 button[role=tab] (3 visíveis por perfil)
│        │  ├─ div#cfg-painel-meu-perfil[role=tabpanel] > div#painel-meu-perfil.painel: Dados pessoais, Trocar senha, Preferências, Minhas permissões em div.perfil__grade
│        │  ├─ div#cfg-painel-usuarios[role=tabpanel][hidden] > div#painel-usuarios.painel[hidden] (formulário de criar usuário e section.integrantes, Permissões por integrante) e div#painel-permissoes.painel[hidden] (Padrões por perfil)
│        │  ├─ div#cfg-painel-liberacao[role=tabpanel][hidden] > div#painel-liberacao.painel: h2#lib-titulo, ul#lib-fila (fila), p#lib-vazio, section#lib-ultimas-bloco (ul#lib-ultimas)
│        │  ├─ div#cfg-painel-solicitar[role=tabpanel][hidden] > form#sol-form.painel: #sol-nome, #sol-usuario, #sol-motivo, fieldset#sol-niveis[role=radiogroup] (3 radios name="sol-nivel"), fieldset#sol-permissoes (6 checkboxes name="sol-permissao"), p#sol-resumo[aria-live], botão #sol-enviar
│        │  └─ div#cfg-painel-minhas[role=tabpanel][hidden] > div.painel: ul#minhas-solicitacoes e p#minhas-solicitacoes-vazio
│        └─ footer (L121)
├─ dialog#product-dialog.dialogo (L125–L166)       form#product-form
├─ dialog#movement-dialog.dialogo (L167–L189)      form#movement-form
├─ dialog#remove-dialog.dialogo[role=alertdialog] (L190–L205)   sem form
├─ dialog#senha-usuario-dialog.dialogo (L206–L225) form#senha-usuario-form
└─ dialog#decisao-dialog.dialogo (cartão 30, parte 3; fim do `body`) form#decisao-form
```

(Os números `Lnnn` deste documento são anteriores ao cartão 30 e não foram renumerados; o `#decisao-dialog` fica depois do `#senha-usuario-dialog`.) Os quatro primeiros diálogos são filhos diretos do `body`, fora de `#layout` e de `#login-screen`.

Linhas de cada região (conferidas no HTML):

| Região | Linhas | Observação |
|---|---|---|
| `#login-screen` | L14–L42 | `hidden` até `mostrarEntrada` (`app.js` L1429) |
| `#login-painel` | L18–L27 | login; `hidden` por padrão |
| `#primeiro-acesso` | L28–L39 | criação do administrador; `hidden` por padrão |
| `#layout` | L43–L124 | `hidden` até `iniciarPainel` (`app.js` L1395) |
| `.barra-lateral` | L44–L55 | cinco botões `.navegacao__link` em L48–L52 |
| `.barra-topo` | L57 | breadcrumb, chip do usuário e "Sair" |
| `#tab-inicio` | L63–L72 | única aba sem a classe `hidden` |
| `#tab-produtos` | L73–L78 | filtros (`#category-filter`) em L75, tabela (`#product-table`) em L76 |
| `#tab-movimentacoes` | L79 | a seção inteira fica nessa linha |
| `#tab-sobre` | L80 | a seção inteira fica nessa linha |
| `#tab-perfil` | | abas e cinco painéis (ver "Configurações (cartão 30)") |
| `#product-dialog` | L125–L166 | cadastro e edição |
| `#movement-dialog` | L167–L189 | registro de movimentação |
| `#remove-dialog` | L190–L205 | confirmação de exclusão |
| `#senha-usuario-dialog` | L206–L225 | redefinição de senha de outro usuário |

### 2.2 Regiões (diagrama)

```mermaid
flowchart TD
    BODY["body (L12)"]
    NOSCRIPT["noscript (L13)"]
    LOGIN["main#login-screen (L14-L42)"]
    LPAINEL["section#login-painel (L18-L27)"]
    PA["section#primeiro-acesso (L28-L39)"]
    LAYOUT["div#layout (L43-L124)"]
    SIDEBAR["aside.barra-lateral (L44-L55)"]
    PAGE["div.pagina (L56-L123)"]
    TOPBAR["header.barra-topo (L57)"]
    MAIN["main.principal (L58-L122)"]
    HERO["section.destaque (L61)"]
    TINICIO["section#tab-inicio (L63-L72)"]
    TPROD["section#tab-produtos (L73-L78)"]
    TMOV["section#tab-movimentacoes (L79)"]
    TSOBRE["section#tab-sobre (L80)"]
    TPERFIL["section#tab-perfil (L81-L120)"]
    DPROD["dialog#product-dialog (L125)"]
    DMOV["dialog#movement-dialog (L167)"]
    DREM["dialog#remove-dialog (L190)"]
    DSENHA["dialog#senha-usuario-dialog (L206)"]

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

A navegação por abas não usa roteamento: as cinco seções ficam no DOM e `tab` (`app.js` L526) alterna a classe `oculto` em cada `.aba` (oculta as que têm `id` diferente de `tab-${name}`), a classe `navegacao__link--ativo` nos botões `.navegacao__link` e os textos do cabeçalho. Para a aba `perfil`, `tab` também chama `renderPerfil` (`app.js` L935) antes de `render`.

| Aba (`data-tab`) | Botão | Seção | Classe inicial | Breadcrumb (`#crumb`) | `#page-title` | `#page-description` |
|---|---|---|---|---|---|---|
| `inicio` | L48 "Visão geral" (`navegacao__link navegacao__link--ativo`) | `#tab-inicio` (L63) | `aba` (visível) | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | L49 "Produtos" | `#tab-produtos` (L73) | `aba oculto` | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | L50 "Movimentações" | `#tab-movimentacoes` (L79) | `aba oculto` | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | L51 "Sobre o sistema" | `#tab-sobre` (L80) | `aba oculto` | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |
| `perfil` | "Configurações" (era "Perfil e acesso") | `#tab-perfil` | `aba oculto` | Configurações | Configurações | Cuide do seu perfil. Administrador e gestor também cuidam do acesso da equipe. |

Os textos de breadcrumb, título e descrição vêm do objeto `TITULOS_ABAS` (`app.js` L499–L525). Só os da aba `inicio` também estão escritos no HTML (`#crumb` em L57; `#page-title` e `#page-description` em L61), porque a carga da página não chama `tab`. **O texto "Informações para a equipe responsável pela evolução desta solução." está em `TITULOS_ABAS`, na linha `Informações para a equipe responsável pela evolução desta solução.` (`app.js` L518), não no `index.html`**; o mesmo vale para os textos das abas `produtos`, `movimentacoes`, `sobre` e `perfil`.

Um nome de aba desconhecido é ignorado por `tab`, sem efeito colateral: a função testa `Object.prototype.hasOwnProperty.call` em `TITULOS_ABAS` e retorna (D11, corrigido na refatoração da issue #29; ver [regras-de-negocio.md](regras-de-negocio.md)). Com este HTML os valores de `data-tab` (L48–L52) e de `data-open-tab` (L71) são sempre nomes válidos.

> [!NOTE]
> **Comportamento atual**
> A classe `aba` (antes `tab-content`) não tem regra própria no CSS. A ocultação das abas depende exclusivamente da classe `.oculto` (`display:none !important`). Há uma regra para painéis consecutivos dentro de `.aba`: `.aba .painel + .painel` (seção de layout do `styles.css`) dá 20 px de margem superior aos painéis da aba Perfil (ver [css.md](css.md)). Não há `aria-current` nem `role="tab"`: a aba ativa é indicada só pela classe `navegacao__link--ativo` (`tab` em `app.js` L526).

A aba Perfil aparece para todos os usuários, mas os painéis `#painel-usuarios` (L102) e `#painel-permissoes` (L116) nascem `hidden` e só são mostrados a quem tem a permissão `gerenciar_usuarios` (`renderPerfil` em `app.js` L935). O painel de usuários traz, depois do formulário de criar usuário, a seção Permissões por integrante (6.8a); o de permissões é a matriz Padrões por perfil. Ver UC-02 e UC-16 a UC-19 em [casos-de-uso.md](casos-de-uso.md).

## 4. Todos os ids (123)

Contagem conferida no HTML da develop com o cartão 21: 123 atributos `id`, todos únicos (comando em "Conferência dos números", no fim). Quase todos são ganchos de JavaScript; o CSS usa um único seletor por id, `#page-title:focus` (seção Base do `styles.css`). A tabela abaixo foi gerada por comando a partir do `index.html` (colunas 1 a 4: número, id, linha e elemento); a última coluna lista as funções do `app.js` que leem, escrevem ou ligam eventos ao elemento, obtidas por busca do id entre aspas no `app.js`. "Só HTML" indica id usado apenas por atributos ARIA ou sem uso no JavaScript. O id `perm-<perfil>-<permissão>` das caixas da matriz é gerado por `renderPerfil` e não está na tabela.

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
| 26 | `storage-alert` | L59 | `<p>` | `comProtecao`, `ligarEventosPainel`, `restaurarDados` |
| 27 | `sku-alert` | L60 | `<p>` | `atualizarAvisoSku` |
| 28 | `page-title` | L61 | `<h1>` | `tab`, `iniciarPainel` |
| 29 | `page-description` | L61 | `<p>` | `tab` |
| 30 | `reset-btn` | L61 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 31 | `add-btn` | L61 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 32 | `toast` | L62 | `<div>` | `notify`, `fecharAviso`, `atualizarFilaAvisos` |
| 33 | `tab-inicio` | L63 | `<section>` | `tab` (compara o `id` com `tab-${name}`) |
| 34 | `metric-products` | L65 | `<div>` | `desenharPainel` |
| 35 | `metric-units` | L66 | `<div>` | `desenharPainel` |
| 36 | `metric-value` | L67 | `<div>` | `desenharPainel` |
| 37 | `metric-alerts` | L68 | `<div>` | `desenharPainel` |
| 38 | `low-stock-list` | L70 | `<div>` | `desenharPainel` |
| 39 | `recent-movements` | L71 | `<div>` | `desenharPainel` |
| 40 | `tab-produtos` | L73 | `<section>` | `tab` (idem) |
| 41 | `export-btn` | L74 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 42 | `search-input` | L75 | `<input>` | `filtered`, `restoreRemoveFocus`, `ligarEventosPainel` |
| 43 | `category-filter` | L75 | `<select>` | `filtered`, `preencherCategorias`, `ligarEventosPainel` |
| 44 | `product-table` | L76 | `<tbody>` | `renderProducts`, `botoesExcluir`, `ligarEventosPainel` |
| 45 | `table-summary` | L77 | `<span>` | `renderProducts` |
| 46 | `tab-movimentacoes` | L79 | `<section>` | `tab` (idem) |
| 47 | `move-btn` | L79 | `<button>` | `aplicarPermissoes`, `ligarEventosPainel` |
| 48 | `movement-table` | L79 | `<tbody>` | `renderMovements` |
| 49 | `tab-sobre` | L80 | `<section>` | `tab` (idem) |
| 50 | `tab-perfil` | L81 | `<section>` | `tab` (idem), `aplicarPermissoes` |
| 51 | `painel-meu-perfil` | L82 | `<div>` | só HTML (sem uso no JS) |
| 52 | `perfil-usuario` | L83 | `<strong>` | `renderPerfil` |
| 53 | `perfil-perfil` | L83 | `<strong>` | `renderPerfil` |
| 54 | `perfil-nome-form` | L85 | `<form>` | `ligarEventosPerfil` |
| 55 | `perfil-nome` | L87 | `<input>` | `renderPerfil`, `salvarNome` |
| 56 | `perfil-nome-erro` | L88 | `<p>` | `salvarNome` |
| 57 | `perfil-nome-salvar` | L89 | `<button>` | só HTML (sem uso no JS) |
| 58 | `perfil-senha-form` | L91 | `<form>` | `ligarEventosPerfil` |
| 59 | `senha-atual` | L93 | `<input>` | `trocarSenha` |
| 60 | `senha-nova` | L94 | `<input>` | `trocarSenha` |
| 61 | `senha-confirmacao` | L95 | `<input>` | `trocarSenha` |
| 62 | `senha-regra` | L96 | `<p>` | só HTML (`aria-describedby` de `#senha-nova`) |
| 63 | `perfil-senha-erro` | L97 | `<p>` | `trocarSenha` |
| 64 | `perfil-senha-salvar` | L98 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |
| 65 | `painel-usuarios` | L102 | `<div>` | `renderPerfil` |
| 66 | `novo-usuario-form` | L104 | `<form>` | `criarUsuario`, `ligarEventosPerfil` |
| 67 | `novo-usuario` | L105 | `<input>` | `criarUsuario` |
| 68 | `novo-nome` | L106 | `<input>` | `criarUsuario` |
| 69 | `novo-perfil` | L107 | `<select>` | `criarUsuario` |
| 70 | `novo-usuario-regra` | L108 | `<p>` | só HTML (`aria-describedby` de `#novo-usuario`) |
| 71 | `novo-senha` | L109 | `<input>` | `criarUsuario` |
| 72 | `novo-confirmacao` | L110 | `<input>` | `criarUsuario` |
| 73 | `novo-usuario-erro` | L111 | `<p>` | `criarUsuario` |
| 74 | `novo-usuario-criar` | L112 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |
| 75 | `int-lista` (no lugar de `usuarios-tabela`, que deixou de existir na parte 4) | — | `<ul>` | `renderIntegrantes`, `ligarEventosPerfil` |
| 76 | `painel-permissoes` | L116 | `<div>` | `renderPerfil` |
| 77 | `permissoes-salvar` | L117 | `<button>` | `ligarEventosPerfil` |
| 78 | `permissoes-tabela` | L118 | `<tbody>` | `renderPerfil`, `salvarPermissoes` |
| 79 | `product-dialog` | L125 | `<dialog>` | `aplicarPermissoes`, `openProduct`, `saveProduct` |
| 80 | `product-form` | L126 | `<form>` | `openProduct`, `ligarEventosPainel` |
| 81 | `product-dialog-title` | L128 | `<h2>` | `openProduct` |
| 82 | `product-form-alert` | L131 | `<p>` | `showProductNotFound`, `resetProductDialog` |
| 83 | `product-id` | L132 | `<input>` | `openProduct`, `saveProduct` |
| 84 | `product-fields` | L133 | `<div>` | `showProductNotFound`, `resetProductDialog` |
| 85 | `input-name` | L136 | `<input>` | `CAMPOS_PRODUTO`, `ligarEventosPainel`, `openProduct`, `saveProduct` |
| 86 | `input-name-error` | L137 | `<p>` | `mostrarErrosProduto`, `limparErroProduto` (id montado como `${CAMPOS_PRODUTO[campo]}-error`) |
| 87 | `input-sku` | L141 | `<input>` | `CAMPOS_PRODUTO`, `ligarEventosPainel`, `openProduct`, `saveProduct` |
| 88 | `input-sku-error` | L142 | `<p>` | `mostrarErrosProduto`, `limparErroProduto` (idem) |
| 89 | `input-category` | L146 | `<select>` | `CAMPOS_PRODUTO`, `ligarEventosPainel`, `openProduct`, `saveProduct`, `preencherCategorias` |
| 90 | `input-category-error` | L147 | `<p>` | `mostrarErrosProduto`, `limparErroProduto` (idem) |
| 91 | `input-price` | L151 | `<input>` | `CAMPOS_PRODUTO`, `ligarEventosPainel`, `openProduct`, `saveProduct` |
| 92 | `input-price-error` | L152 | `<p>` | `mostrarErrosProduto`, `limparErroProduto` (idem) |
| 93 | `input-stock` | L156 | `<input>` | `CAMPOS_PRODUTO`, `ligarEventosPainel`, `openProduct`, `saveProduct` |
| 94 | `input-stock-error` | L157 | `<p>` | `mostrarErrosProduto`, `limparErroProduto` (idem) |
| 95 | `product-cancel-btn` | L161 | `<button>` | `showProductNotFound`, `resetProductDialog` |
| 96 | `product-save-btn` | L162 | `<button>` | `limparErroProduto`, `mostrarErrosProduto`, `showProductNotFound`, `resetProductDialog` |
| 97 | `product-close-btn` | L163 | `<button>` | `showProductNotFound`, `resetProductDialog` |
| 98 | `movement-dialog` | L167 | `<dialog>` | `aplicarPermissoes`, `openMovement`, `saveMovement`, `ligarEventosPainel` |
| 99 | `movement-form` | L168 | `<form>` | `openMovement`, `ligarEventosPainel` |
| 100 | `move-product` | L174 | `<select>` | `openMovement`, `selectedMovementProduct`, `ligarEventosPainel` |
| 101 | `move-type` | L175 | `<select>` | `updateMovementBalance`, `saveMovement`, `ligarEventosPainel` |
| 102 | `move-quantity` | L178 | `<input>` | `openMovement`, `updateMovementBalance`, `onMovementFieldChange`, `saveMovement`, `ligarEventosPainel` |
| 103 | `move-quantity-error` | L179 | `<p>` | `openMovement`, `onMovementFieldChange`, `saveMovement` |
| 104 | `move-balance` | L181 | `<p>` | `updateMovementBalance` |
| 105 | `move-note` | L182 | `<input>` | `saveMovement` |
| 106 | `remove-dialog` | L190 | `<dialog>` | `aplicarPermissoes`, `removeProduct`, `confirmRemoveProduct`, `ligarEventosPainel` |
| 107 | `remove-dialog-title` | L193 | `<h2>` | só HTML (`aria-labelledby` de `#remove-dialog`) |
| 108 | `remove-dialog-desc` | L196 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 109 | `remove-warning` | L197 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 110 | `remove-alert` | L198 | `<p>` | `resetRemoveDialog`, `showRemoveNotFound` |
| 111 | `remove-cancel-btn` | L200 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct` |
| 112 | `remove-confirm-btn` | L201 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound`, `removeProduct`, `ligarEventosPainel` |
| 113 | `remove-close-btn` | L202 | `<button>` | `resetRemoveDialog`, `showRemoveNotFound` |
| 114 | `senha-usuario-dialog` | L206 | `<dialog>` | `aplicarPermissoes`, `abrirRedefinirSenha`, `redefinirSenha` |
| 115 | `senha-usuario-form` | L207 | `<form>` | `abrirRedefinirSenha`, `ligarEventosPerfil` |
| 116 | `senha-usuario-titulo` | L209 | `<h2>` | só HTML (`aria-labelledby` de `#senha-usuario-dialog`) |
| 117 | `senha-usuario-desc` | L212 | `<p>` | `abrirRedefinirSenha` |
| 118 | `redef-id` | L213 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 119 | `redef-senha` | L215 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 120 | `redef-confirmacao` | L216 | `<input>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 121 | `redef-regra` | L217 | `<p>` | só HTML (`aria-describedby` de `#redef-senha`) |
| 122 | `redef-erro` | L218 | `<p>` | `abrirRedefinirSenha`, `redefinirSenha` |
| 123 | `redef-salvar` | L222 | `<button>` | `comTrava` (via `ligarEventosPerfil`) |

As seções `#tab-*` (números 32, 39, 45, 48 e 49 da tabela) não são buscadas por `getElementById`: `tab` só compara o `id` delas com `tab-${name}`. O `#tab-perfil` também é lido por `aplicarPermissoes` (`app.js` L468) para saber se a aba Perfil está visível.

## 5. Atributos `data-*`

### 5.1 No HTML estático

| Atributo | Valor | Elemento | Linha | Listener |
|---|---|---|---|---|
| `data-tab` | `inicio`, `produtos`, `movimentacoes`, `sobre`, `perfil` | 5 botões `.navegacao__link` | L48–L52 | `tab(b.dataset.tab)` (`app.js` L1307) |
| `data-open-tab` | `movimentacoes` | botão `.botao-texto` "Ver todas →" | L71 | `b.dataset.openTab` (`app.js` L1311) |
| `data-close` | `product-dialog` | botões "✕" (L129), "Cancelar" (L161) e "Fechar" (L163) | L129, L161, L163 | `b.dataset.close` (`app.js` L1316), que chama `close()` |
| `data-close` | `movement-dialog` | botões "✕" e "Cancelar" | L171, L185 | idem |
| `data-close` | `remove-dialog` | botões "✕", "Cancelar" e "Fechar" | L194, L200, L202 | idem |
| `data-close` | `senha-usuario-dialog` | botões "✕" e "Cancelar" | L210, L221 | idem |

São 10 botões com `data-close` (3 + 2 + 3 + 2), 5 com `data-tab` e 1 com `data-open-tab`. Os listeners desses três atributos são registrados uma vez, em `ligarEventosPainel` (`app.js` L1303), com `querySelectorAll`, nos elementos que já existem.

### 5.2 Gerados pelo `app.js`

| Atributo | Valor | Elemento gerado | Gerado em | Lido por |
|---|---|---|---|---|
| `data-edit` | id numérico do produto | `button` "Editar" | `renderProducts` (`app.js` L615) | delegação em `#product-table` (`app.js` L1325) -> `openProduct` |
| `data-remove` | id numérico do produto | `button.botao--perigo` "Excluir" | `renderProducts` (`app.js` L615) | delegação em `#product-table` (`app.js` L1325) -> `removeProduct`; também `botoesExcluir` (`app.js` L789) |
| `data-usuario-id` | id do usuário | `tr` da tabela de usuários | `renderPerfil` (`app.js` L935) | só marca a linha; nenhum código lê |
| `data-perfil-de` | id do usuário | `select#int-perfil` do detalhe do integrante | `renderDetalheIntegrante` | `mudarPerfil`, via evento `change` em `#int-detalhe` |
| `data-alternar-ativo` | id do usuário | `button#int-alternar` "Ativar" ou "Desativar" | `renderDetalheIntegrante` | `alternarAtivo`, via `click` em `#int-detalhe` |
| `data-integrante` e `data-integrante-usuario` | id e usuário | `button.integrantes__item` de cada usuário na lista | `itemDeIntegrante` | `selecionarIntegrante`, via `click` em `#int-lista` |
| `data-redefinir-senha` | id do usuário | `button#int-redefinir` "Redefinir senha" (`hidden` no detalhe do próprio usuário) | `renderDetalheIntegrante` | `abrirRedefinirSenha`, via `click` em `#int-detalhe` |
| `data-perfil` | `gestor` ou `operador` | `input[type=checkbox]` da matriz | `renderPerfil` (`app.js` L935) | `salvarPermissoes` (`app.js` L1254) |
| `data-permissao` | id da permissão | `input[type=checkbox]` da matriz | `renderPerfil` (`app.js` L935) | `salvarPermissoes` (`app.js` L1254) |

Os elementos de `data-edit`, `data-remove` e dos atributos da aba Perfil são recriados a cada desenho, por isso os eventos usam delegação no `tbody` (`e.target.closest(...)`).

## 6. Formulários

Os formulários `#product-form` (L126), `#movement-form` (L168) e `#senha-usuario-form` (L207) usam `<form method="dialog">`; `#login-form` (L21), `#primeiro-acesso-form` (L31), `#perfil-nome-form` (L85), `#perfil-senha-form` (L91) e `#novo-usuario-form` (L104) são `<form>` comuns. **Os oito têm `novalidate`**: o navegador não mostra balões nativos e toda validação é feita pelo JavaScript (`required`, `min`, `max` e `maxlength` servem de dica e de teclado, e `maxlength` ainda limita a digitação). Todos os `submit` chamam `event.preventDefault()` antes de qualquer outra coisa, então o fechamento nativo do `method="dialog"` nunca ocorre: o diálogo fecha por `close()` quando a ação termina bem.

Mensagens de erro por campo seguem o mesmo padrão: `p.formulario__erro` ou `p.alerta-formulario` com `role="alert"` e `hidden`, preenchido por `mostrarErro` (`app.js` L1424) e `marcarInvalido` (`app.js` L989), que também marca o campo com `aria-invalid="true"` e dá foco a ele; `limparErros` (`app.js` L982) desfaz tudo.

### 6.1 Produto (`#product-form`, L126)

Diálogo `#product-dialog` (L125). Título `#product-dialog-title` (L128): estático "Novo produto"; `openProduct` (`app.js` L698) troca para "Editar produto" ou "Novo produto". Overline "CATÁLOGO". Logo abaixo do topo há o alerta `#product-form-alert` (L131), usado só para "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." (`PRODUTO_NAO_ENCONTRADO` em `app.js` L85). Os campos ficam em `#product-fields` (L133). Botões: "Cancelar" (`#product-cancel-btn`, `type="button"`, `data-close`), "Salvar produto" (`#product-save-btn`, `type="submit"`) e "Fechar" (`#product-close-btn`, `type="button"`, `data-close`, com a classe `hidden`, só visível no estado "não encontrado").

| id | Rótulo | Tipo | required | min / max | maxlength | step | Valor inicial (`openProduct`) | Opções | Validação no JS (`saveProduct`) |
|---|---|---|---|---|---|---|---|---|---|
| `product-id` (L132) | (sem rótulo) | `hidden` | não | — | — | — | id do produto ou vazio | — | `Number(valor)`: 0 = cadastro; diferente de 0 = edição |
| `input-name` (L136) | Nome do produto (`label[for]` em `div.formulario__campo.formulario__linha-inteira`) | texto | sim | — | 70 | — | nome ou vazio | — | `validarProduto`: `trim()`, obrigatório, até 70 caracteres; erro em `#input-name-error` (L137) |
| `input-sku` (L141) | Código (SKU) (`label[for]` em `div.formulario__campo`) | texto | sim | — | 20 | — | SKU ou vazio | — | `validarProduto`: `trim()` e maiúsculas, obrigatório, até 20 caracteres e único entre os produtos; erro em `#input-sku-error` (L142) |
| `input-category` (L146) | Categoria (`label[for]` em `div.formulario__campo`) | `select` | não | — | — | — | categoria do produto, `CATEGORIAS[0]` no cadastro, ou sem seleção (`''`) se a categoria gravada não está na lista | Informática, Escritório, Acessórios (preenchidas por `preencherCategorias`, sem `<option>` no HTML) | `validarProduto`: exatamente um item de `CATEGORIAS`; erro em `#input-category-error` (L147) |
| `input-price` (L151) | Preço unitário (R$), `label[for]` em `div.formulario__campo` | `number` | sim | 0.01 / 1000000 | — | 0.01 | preço ou vazio | — | `validarPreco`, chamada por `validarProduto`: maior que zero, até R$ 1.000.000,00, no máximo 2 casas; erro em `#input-price-error` (L152) |
| `input-stock` (L156) | Quantidade (`label[for]` em `div.formulario__campo`) | `number` | sim | 0 / — | — | 1 | estoque ou vazio | — | `validarProduto`: inteiro seguro maior ou igual a 0; vazio é recusado; erro em `#input-stock-error` (L157) |

Grupo "Estoque mínimo (opcional)" (cartão 11, #13), `div.formulario__grupo-minimo[role="group"]` dentro de `#product-fields`, depois da Quantidade: título `#min-group-titulo`, dica `#min-group-dica` e três campos `number` opcionais, cada um com dica (`-hint`) e erro (`-error`, `role="alert"`) ligados por `aria-describedby`. Os textos das dicas são preenchidos por `ligarEventosPainel` com as constantes de `regras.js`.

| Campo (id) | Rótulo | Faixa | Validação |
|---|---|---|---|
| `input-lead-time` | Prazo de reposição (dias) | inteiro de 1 a 365 (`PRAZO_REPOSICAO_MAXIMO`; `min="1" max="365"` no HTML) | `validarProduto` (`prazoReposicaoDias`) |
| `input-safety` | Estoque de segurança (un.) | inteiro >= 0 | `validarProduto` (`estoqueSeguranca`) |
| `input-min-manual` | Estoque mínimo manual (un.) | inteiro >= 0 | `validarProduto` (`estoqueMinimoManual`) |

Placeholders: `#input-name` "Ex.: Mouse sem fio" (L136) e `#input-sku` "Ex.: ACE-015" (L141). Os cinco campos têm `aria-describedby` apontando para o seu `p.formulario__erro` (`input-name-error`, `input-sku-error`, `input-category-error`, `input-price-error`, `input-stock-error`), e o de preço tem também `inputmode="decimal"`.

`saveProduct` (`app.js`, função `saveProduct`) faz, nesta ordem: `preventDefault`; sai se já há envio em andamento; `exigirOuFechar('produto_editar', 'product-dialog')` (sem a permissão o diálogo fecha); confere se o produto em edição ainda existe na lista; `validarProduto` (`regras.js`) com os cinco campos e a lista atual (campo de preço vazio vira `NaN`); se houver erro, `mostrarErrosProduto` e nada é enviado; senão `enviar`: o botão `#product-save-btn` fica desabilitado, `#product-carregando` mostra "Carregando..." e `apiSalvarProduto` chama a API. Só depois da resposta OK a tela relê o servidor, fecha o diálogo e mostra "Produto atualizado." ou "Produto cadastrado.". Um erro da API com `campo` (SKU já cadastrado em outro navegador, por exemplo) aparece sob o campo e o diálogo continua aberto. Erros:

- Por campo (nome, SKU, categoria, preço e quantidade): `mostrarErrosProduto` (`app.js` L658) escreve cada mensagem no `p.formulario__erro` do campo (`${id}-error`), marca o campo com `aria-invalid="true"` e dá foco ao primeiro campo com erro, na ordem do formulário. Um `input` (ou `change`, na categoria) no campo desfaz o erro daquele campo: `limparErroProduto` (`app.js` L646), ligado em `ligarEventosPainel` (`app.js` L1303); os listeners, do laço sobre `CAMPOS_PRODUTO`, ficam em `app.js` L1320–L1324.
- Erro no preço: além disso, "Salvar produto" fica desabilitado até a pessoa digitar de novo no preço (`limparErroProduto` reabilita).
- Erro em qualquer campo que não seja o preço: também o aviso (some sozinho) "Revise os campos do produto.".
- SKU repetido: "SKU já cadastrado." em `#input-sku-error` (comparação sem diferenciar maiúsculas e sem espaços nas pontas).
- Produto editado já excluído em outra aba: `showProductNotFound` (`app.js` L679) mostra o alerta e o botão "Fechar" e oculta `#product-fields`, "Cancelar" e "Salvar produto"; `resetProductDialog` (`app.js` L686) desfaz ao reabrir (e limpa os erros por campo com `limparErrosProduto`).

Observações:

- `#input-category` nasce sem `<option>` no HTML: `preencherCategorias` (`app.js` L1299), chamada no início de `ligarEventosPainel`, acrescenta uma `Option(c, c)` por item de `CATEGORIAS` (`regras.js`), com valor igual ao texto. `#category-filter` (L75) nasce só com a opção vazia "Todas as categorias" e recebe as mesmas três categorias do mesmo laço.
- `openProduct` começa com `exigir('produto_editar')`, chama `reset()` do formulário e `resetProductDialog`, e preenche os campos; para cadastro, `p` é `undefined` e valem os padrões (`''` e a primeira categoria da lista, `CATEGORIAS[0]`, "Informática"). Em edição, se a categoria gravada não está na lista (dado antigo), o select fica sem seleção e salvar pede para escolher uma.
- Unicidade de SKU e conferência da categoria com a lista são feitas por `validarProduto` (R08 e R09 em [regras-de-negocio.md](regras-de-negocio.md); D8 corrigido pelo cartão 21).

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2: Edição não grava o preço.**
> Histórico (v1.4): o ramo de edição não atribuía `p.price`, então o valor digitado no diálogo "Editar produto" era descartado. Na develop `saveProduct` grava `p.price` (`preco.preco`).

### 6.2 Movimentação (`#movement-form`, L168)

Diálogo `#movement-dialog` (L167). Título `h2` estático "Nova movimentação" (L170; não é alterado por JS). Overline "OPERAÇÃO". Botões: "Cancelar" (`type="button"`, `data-close`, L185) e "Registrar movimentação" (`type="submit"`, L186).

| id | Rótulo | Tipo | required | min | maxlength | step | Valor inicial | Opções | Validação |
|---|---|---|---|---|---|---|---|---|---|
| `move-product` (L174) | Produto (`label.formulario__linha-inteira`) | `select` | sim | — | — | — | preenchido por `openMovement` | uma `<option value="${p.id}">nome · SKU</option>` por produto | `aplicarMovimentacao`: produto precisa existir |
| `move-type` (L175) | Tipo de operação | `select` | não | — | — | — | 1ª opção ("Entrada") | `entrada` "Entrada"; `saida` "Saída" | `aplicarMovimentacao`: 'Escolha o tipo de operação: entrada ou saída.' |
| `move-quantity` (L178) | Quantidade (`label[for]` em `div.formulario__campo`) | `number` | sim | 1 | — | 1 | `value="1"` (volta a 1 pelo `reset()`) | — | `aplicarMovimentacao`: inteiro maior que zero; saída não pode passar do saldo |
| `move-balance` (L181) | (parágrafo `p.formulario__linha-inteira.formulario__dica`, `aria-live="polite"`) | — | — | — | — | — | vazio | — | prévia "Saldo atual: X un. · Após a saída: Y un." |
| `move-note` (L182) | Observação (`label.formulario__linha-inteira`) | texto | não | — | 80 | — | vazio | — | `trim()`; opcional |

Placeholder de `#move-note`: "Ex.: Reposição do fornecedor" (L182). `#move-quantity` tem `inputmode="numeric"` e `aria-describedby="move-balance move-quantity-error"`; o erro fica em `#move-quantity-error` (L179).

- `openMovement` (`app.js` L853): `exigir('movimentar')`; sem produtos, aviso "Cadastre um produto antes de movimentar." e o diálogo não abre; senão `reset()`, preenche `#move-product` com `escape(p.name) · escape(p.sku)`, limpa o erro e calcula a prévia.
- `updateMovementBalance` (`app.js` L873) escreve a prévia em `#move-balance`; é chamada por `onMovementFieldChange` (`app.js` L886), ligada a `change` em `#move-product` e `#move-type` e a `input` em `#move-quantity` (`app.js` L1341–L1343), e também quando outra aba grava e o diálogo está aberto.
- `saveMovement` (`app.js`): `exigirOuFechar('movimentar', 'movement-dialog')`; `aplicarMovimentacao` (`regras.js`) confere localmente; `enviar` com `#movement-save-btn` desabilitado e `#movement-carregando`; `apiRegistrarMovimentacao` chama a API, que decide (saldo, tipo, quantidade). Cada erro vai sob o seu campo, com foco nele: produto em `#move-product-error`, tipo em `#move-type-error` e quantidade/saldo em `#move-quantity-error`. Sucesso (só depois da resposta OK): relê o servidor, fecha e mostra "Movimentação registrada com sucesso.".
- `#move-type` não tem `required`, mas sempre tem valor, porque a primeira opção fica selecionada por padrão.

> [!NOTE]
> **Parcialmente corrigido na v1.5 (issue #29) — D7: tipo de movimentação.**
> O tipo é validado ao registrar (`aplicarMovimentacao`) e, na carga, quando presente (`camposDaMovimentacaoValidos`, ver [modelo-de-dados.md](modelo-de-dados.md)). Com este HTML o `select` só oferece `entrada` e `saida`. O que ainda diverge é o tipo **ausente** em dados já gravados: o painel trata como saída só `type === 'saida'` (`linhaMovimentoPainel`, `app.js` L543) e o histórico trata como entrada só `type === 'entrada'` (`linhaMovimentoTabela`, `app.js` L552).

### 6.3 Filtros da aba Produtos (fora de formulário)

Os dois controles ficam em `.filtros` (L75).

| id | Tipo | Atributos | Opções | Evento |
|---|---|---|---|---|
| `search-input` | `input[type=search]` | `placeholder` e `aria-label` "Buscar produto ou código" | — | `input` (`app.js` L1333) -> `comProtecao(renderProducts)` |
| `category-filter` | `select` | `aria-label="Filtrar categoria"` | `""` "Todas as categorias"; Informática; Escritório; Acessórios (as três últimas acrescentadas por `preencherCategorias`, com `value` igual ao texto) | `change` (`app.js` L1336) -> `comProtecao(renderProducts)` |

`filtered` (`app.js` L609) chama `filtrarProdutos` (`regras.js` L436): categoria exata (select) combinada por E com a busca, que passa por `normalizarTexto` (sem maiúsculas, acentos e espaços nas pontas) e é procurada no nome, no SKU e na categoria (D9 corrigido no cartão 23; ver UC-03 em [casos-de-uso.md](casos-de-uso.md)). A mesma lista filtrada alimenta `exportCsv` (`app.js` L920).

### 6.3a Avisos de tela, de servidor e de dados antigos (`#storage-alert`, `#server-alert`, `#migracao-alert`)

Três faixas fora de formulário e de aba, no início de `main` (aparecem acima do título em qualquer aba), todas com `role="alert"`, classe `aviso-formulario` (âmbar; ver [css.md](css.md)) e `hidden` por padrão. O texto entra por `textContent`.

- **`#storage-alert`** (`<p>`): só a falha de desenho, `AVISO_FALHA_TELA` ("Não foi possível exibir todos os dados na tela. Recarregue a página."), escrita por `comProtecao`. Fica até recarregar a página ou "Restaurar dados".
- **`#server-alert`** (cartão 15): `#server-alert-titulo` ("Servidor indisponível" ou "Não foi possível carregar os dados"), `#server-alert-detalhe` (a orientação `Não foi possível falar com o servidor do StockLab. Rode "npm start" na pasta do projeto e abra http://127.0.0.1:3000 no navegador.` ou a mensagem da API) e o botão `#server-retry-btn` ("Tentar novamente"). Persistente: só some quando uma chamada à API recebe resposta. Escrita por `mostrarFalhaDeCarga` e apagada por `chamarApi`.
- **`#migracao-alert`** (cartão 15): `#migracao-texto` ("Há dados salvos só neste navegador (versão 1.5|1.4): N produtos e M movimentações. Eles não estão no servidor." ou, se ilegíveis, "... mas não puderam ser lidos e não podem ser importados."), o botão `#migracao-importar-btn` ("Importar para o servidor", ausente quando ilegíveis) e `#migracao-descartar-btn` ("Descartar"). Escrita por `atualizarAvisoMigracao` (só com a permissão `restaurar`).

Os indicadores "Carregando..." são `<p class="carregando" role="status">`: `#carregando` (leitura inicial), `#product-carregando`, `#movement-carregando`, `#remove-carregando`, `#restaurar-carregando` e `#importar-carregando`. O `<dialog id="importar-dialog">` pede a confirmação da importação (`#importar-warning`: "Isto substitui os dados do servidor (...)."; botões `#importar-cancel-btn` e `#importar-confirm-btn`, "Substituir dados do servidor"). Os avisos da tela de entrada são outro elemento (`#login-aviso`, 6.5).

### 6.3b Aviso de SKU repetido (`#sku-alert`, L60)

Parágrafo logo abaixo de `#storage-alert`, também fora de formulário e de aba, com `role="alert"`, classe `aviso-formulario` e `hidden` por padrão. É escrito por `atualizarAvisoSku` (`app.js` L560), chamada no início de `desenharPainel` (`app.js` L570), na linha `atualizarAvisoSku` (`app.js` L571), portanto a cada `render`. Com `skusDuplicados(data.products)` vazio, o texto fica vazio e o parágrafo, oculto. Com repetições, o texto é "Há produtos com o mesmo SKU: <SKU> (<quantidade>), .... Edite um deles para corrigir." e o parágrafo aparece. A função só reescreve o texto quando ele muda, para o leitor de tela não repetir o aviso. O aviso existe porque a carga não recusa SKU repetido vindo de dados antigos (só `validarProduto`, ao salvar, recusa).

### 6.4 Exclusão (`#remove-dialog`, L190)

Diálogo de confirmação, sem `<form>`: não há campo, e todos os botões são `type="button"`, então Enter não submete nada. Fica depois do `#movement-dialog` e antes do `#senha-usuario-dialog`.

```html
<dialog id="remove-dialog" class="dialogo" role="alertdialog" aria-labelledby="remove-dialog-title" aria-describedby="remove-dialog-desc remove-warning">
  <div class="dialogo__interno">
    <div class="dialogo__topo">
      <div><span class="rotulo-sobretitulo">CATÁLOGO</span><h2 id="remove-dialog-title">Excluir produto?</h2></div>
      <button type="button" class="dialogo__fechar" data-close="remove-dialog" aria-label="Fechar">✕</button>
    </div>
    <p id="remove-dialog-desc" class="dialogo__texto"></p>
    <p id="remove-warning" class="aviso-formulario" hidden></p>
    <p id="remove-alert" class="alerta-formulario" role="alert" hidden></p>
    <div class="dialogo__acoes">
      <button type="button" id="remove-cancel-btn" class="botao botao--fantasma" data-close="remove-dialog">Cancelar</button>
      <button type="button" id="remove-confirm-btn" class="botao botao--perigo">Excluir produto</button>
      <button type="button" id="remove-close-btn" class="botao botao--primario oculto" data-close="remove-dialog">Fechar</button>
    </div>
  </div>
</dialog>
```

| Estado | O que aparece |
|---|---|
| Normal (sem movimentações) | Descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.", "Cancelar" e "Excluir produto" (vermelho). `#remove-warning` oculto e vazio. |
| Com movimentações | Além do normal: aviso âmbar (`movementWarning`, `app.js` L761; "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." e, no plural, "Este produto tem N movimentações registradas. ...") e o botão vira "Excluir mesmo assim". |
| Produto não encontrado | Só o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." e o botão "Fechar" (mais o ✕); sem descrição, aviso, "Cancelar" ou confirmar. |

- `removeProduct` (`app.js`): `exigir('produto_excluir')`; `resetRemoveDialog`; conta as movimentações do produto com `contarMovimentacoes` (na lista atual); abre o diálogo e dá foco ao "Cancelar" (botão seguro, `focus()` explícito logo após `showModal()`, sem `autofocus`). Nada é apagado aqui.
- `confirmRemoveProduct` (`app.js`), ligado ao clique de `#remove-confirm-btn`: `exigirOuFechar('produto_excluir', 'remove-dialog')`; `enviar` com `#remove-carregando` e o botão desabilitado; `apiExcluirProduto` chama a API; só depois da resposta OK relê, fecha e mostra "Produto excluído.". Se a API recusar (404, 409 por movimentações que apareceram em outro navegador), o diálogo mostra o aviso atualizado e nada é apagado.
- `showRemoveNotFound` (`app.js` L778) monta o estado "não encontrado", que reaproveita `mostrarProdutoNaoEncontrado` (`app.js` L671) e dá foco ao "Fechar".
- **Foco ao fechar:** o evento `close` do diálogo chama `restoreRemoveFocus` (`app.js` L843, ligado em `app.js` L1332): o foco volta ao botão "Excluir" da linha; se a linha sumiu, ao da linha que ocupou o lugar; sem linhas, ao campo de busca.
- **Nome e descrição:** `aria-labelledby` aponta para o `h2`; `aria-describedby` lê a descrição e o aviso. Como `aria-describedby` lê elementos ocultos, `#remove-warning` fica sempre vazio quando oculto.

### 6.5 Login (`#login-form`, L21)

Dentro de `#login-painel` (L18; `aria-labelledby="login-titulo"`). O formulário tem as classes `formulario login__formulario` e `novalidate`. Quem decide se este painel ou o do primeiro acesso aparece é `mostrarEntrada` (`app.js` L1429): com acesso legível, `#login-painel`, com foco em `#login-usuario`; sem acesso (primeira vez ou dados ilegíveis), `#primeiro-acesso`, com foco em `#pa-senha`.

| id | Rótulo | Tipo | Atributos | Observação |
|---|---|---|---|---|
| `login-usuario` (L22) | Usuário (`label.formulario__linha-inteira`) | texto | `name="usuario"`, `autocomplete="username"`, `autocapitalize="none"`, `spellcheck="false"`, `maxlength="32"`, `required` | normalizado por `normalizarUsuario` antes de procurar o usuário |
| `login-senha` (L23) | Senha (`label.formulario__linha-inteira`) | `password` | `name="senha"`, `autocomplete="current-password"`, `maxlength="128"`, `required` | limpa depois de uma tentativa |
| `login-erro` (L24) | (parágrafo `p.alerta-formulario.formulario__linha-inteira`) | — | `role="alert"`, `hidden` | erro do formulário |
| `login-enviar` (L25) | botão "Entrar" | `submit` | `button.botao--primario.formulario__linha-inteira` | desabilitado enquanto a senha é conferida |

- `entrarComSenha` (`app.js` L1495), ligada ao `submit` (`app.js` L1620): verifica o atraso progressivo, confere a senha com PBKDF2 (a conta inexistente é conferida contra `CREDENCIAL_FICTICIA`, `app.js` L358, para não revelar se o usuário existe) e, se tudo confere, grava a sessão e chama `iniciarPainel(s, true)`.
- Erros em `#login-erro` (por `mostrarErro`, `app.js` L1424): 'Usuário ou senha inválidos.' (`LOGIN_INVALIDO`, `app.js` L107; a mesma mensagem para usuário inexistente, inativo ou senha errada) e "Muitas tentativas seguidas. Aguarde N s e tente de novo." (`muitasTentativas`, `app.js` L121). O foco volta a `#login-senha`. Não há `aria-invalid` nos campos do login.
- `#login-aviso` (L17, `role="status"`, `aviso-formulario`) mostra o aviso de uso único que a aba deixou antes de recarregar (`mostrarAviso`, `app.js` L1419): "Você saiu do StockLab." (`AVISO_SAIU`, `app.js` L108), "Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente." (`AVISO_SESSAO_ENCERRADA`, `app.js` L109), "Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador." (`AVISO_ACESSO_CORROMPIDO`, `app.js` L111), "O administrador já foi criado em outra aba. Entre com usuário e senha." (`ADMIN_JA_CRIADO`, `app.js` L113), e os avisos de ambiente sem criptografia (`ERRO_SEM_CRIPTO`, `app.js` L117) e sem armazenamento (`ERRO_ARMAZENAMENTO`, `app.js` L119), que também desabilitam os campos (`desabilitarEntrada`, `app.js` L1414).

Ver UC-13 e o detalhamento do fluxo em [acesso-e-perfis.md](acesso-e-perfis.md).

### 6.6 Primeiro acesso (`#primeiro-acesso-form`, L31)

Dentro de `#primeiro-acesso` (L28, com `aria-labelledby="pa-titulo"`), mostrado quando não há usuários. O parágrafo `.login__subtitulo` (L30) explica que o usuário é **admin**.

| id | Rótulo | Tipo | Atributos | Observação |
|---|---|---|---|---|
| `pa-usuario` (L32) | Usuário | texto | `value="admin"`, `readonly`, `autocomplete="username"` | fixo |
| `pa-nome` (L33) | Nome de exibição | texto | `value="Administrador"`, `maxlength="60"`, `autocomplete="name"`, `required` | `validarNomeExibicao` |
| `pa-senha` (L34) | Senha (`label[for]` em `div.formulario__campo.formulario__linha-inteira`) | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="pa-regra"` | `#pa-regra` (`p.formulario__dica`): "Mínimo de 8 caracteres." |
| `pa-confirmacao` (L35) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` | `validarSenha` |
| `pa-erro` (L36) | (parágrafo `p.alerta-formulario.formulario__linha-inteira`) | — | `role="alert"`, `hidden` | erro do formulário |
| `pa-enviar` (L37) | botão "Criar administrador e entrar" | `submit` | `button.botao--primario.formulario__linha-inteira` | desabilitado durante o cálculo do hash |

`criarAdministrador` (`app.js` L1551), ligada ao `submit` (`app.js` L1621): valida o nome e a senha (erros por `marcarInvalido`, que marca o campo e dá foco), recusa se outra aba já criou o administrador (`ADMIN_JA_CRIADO`), gera a credencial, grava os dados de acesso e entra. Falha ao gravar: "O navegador não conseguiu salvar os dados de acesso." (`FALHA_GRAVAR_ACESSO`, `app.js` L115). A nota de segurança de L40 vale para as duas telas. Ver UC-14.

### 6.6a Configurações (cartão 30)

`#tab-perfil` começa com `#config-abas` (`div.subabas`, `role="tablist"`, `aria-label="Seções de Configurações"`) e tem um `div[role="tabpanel"]` por aba, com `aria-labelledby` na aba e `tabindex="0"` (o painel recebe o foco com Tab). Cada aba é um `button[type="button"][role="tab"]` com `data-config-aba`, `aria-controls`, `aria-selected` e `hidden` quando o perfil não a tem; só a aba ativa tem `tabindex="0"`. O contador `#cfg-contador-liberacao` (`span.contador`, `aria-hidden`) fica dentro da aba Liberação de acesso e só aparece com pedidos pendentes; o nome acessível vem do `aria-label` posto por `renderAbasConfig`.

| Aba | `id` da aba | `id` do painel | Perfis |
|---|---|---|---|
| Meu perfil | `cfg-aba-meu-perfil` | `cfg-painel-meu-perfil` | todos |
| Usuários e permissões | `cfg-aba-usuarios` | `cfg-painel-usuarios` (contém `#painel-usuarios`, com criar usuário e Permissões por integrante, e `#painel-permissoes`, Padrões por perfil) | Administrador |
| Liberação de acesso | `cfg-aba-liberacao` | `cfg-painel-liberacao` (fila `#lib-fila` e Últimas decisões) | Administrador |
| Solicitar acesso | `cfg-aba-solicitar` | `cfg-painel-solicitar` (formulário `#sol-form`) | Gestor |
| Minhas solicitações | `cfg-aba-minhas` | `cfg-painel-minhas` (lista `#minhas-solicitacoes`) | Gestor |

Solicitar acesso (`#sol-form`, `novalidate`): `label` Nome da pessoa (`#sol-nome`), Usuário sugerido (`#sol-usuario`, dica `#sol-usuario-dica`) e Motivo (`textarea#sol-motivo`, `maxlength="200"`); cada campo tem um `p.formulario__erro[role="alert"]` (`sol-nome-erro`, `sol-usuario-erro`, `sol-motivo-erro`) ligado por `aria-describedby`, e `aria-invalid` é posto pelo `app.js`. O nível é um `fieldset#sol-niveis[role="radiogroup"]` com `legend` "Nível de acesso" e três `label.solicitacao__nivel` (cartões) com `input[type="radio"][name="sol-nivel"]` (`sol-nivel-igual_ao_meu`, `sol-nivel-gestor_personalizado`, `sol-nivel-funcionario`) e a descrição em `aria-describedby`; o erro fica em `#sol-nivel-erro`. As permissões ficam em `fieldset#sol-permissoes` (`tabindex="-1"`, `legend` "Permissões do pedido") com um `li.solicitacao__permissao` por permissão: `input[type="checkbox"][name="sol-permissao"]` (`sol-perm-<id>`) e a nota `#sol-perm-<id>-nota` ("Indisponível — você não tem esta permissão" ou "Indisponível — nunca pode ser pedida"); o erro fica em `#sol-permissoes-erro`. `p#sol-resumo` (`aria-live="polite"`, `aria-atomic="true"`) traz o resumo e `#sol-enviar` ("Enviar para o administrador") envia. Minhas solicitações: `li.solicitacao__item[data-solicitacao-id]` com `strong` (nome), `span.selo.sol-<situação>` (`data-situacao`) e `dl.solicitacao__detalhes`; sem pedidos, `p#minhas-solicitacoes-vazio` aparece no lugar da lista.

Liberação de acesso (`#painel-liberacao`, parte 3): `h2#lib-titulo` ("Liberação de acesso", `tabindex="-1"` para receber o foco depois de uma decisão), `ul#lib-fila.solicitacao__lista` (`aria-label="Pedidos pendentes"`), `p#lib-vazio` ("Nenhum pedido pendente.") e `section#lib-ultimas-bloco` com `h3#lib-ultimas-titulo` ("Últimas decisões") e `ul#lib-ultimas`. Os itens são criados pelo `app.js` (`itemDaFila`, `itemDeDecisao`) com `createElement` e `textContent`: `li.solicitacao__item[data-solicitacao-id]` com `dl.solicitacao__detalhes` (Usuário, Pedido por, Nível, Permissões pedidas, Motivo, Enviado em) e `div.solicitacao__acoes` com três `button[data-liberacao-acao]` (aprovar, ajustar, recusar; `aria-label` "Aprovar o pedido de <nome>" etc.). Antes de Meu perfil há o aviso `p#perfil-troca-aviso` (`role="alert"`, `hidden`), mostrado enquanto o usuário tem `trocarSenha`.

Preferências: `section.perfil__bloco` com `fieldset.tema__grupo` (`legend` "Tema") e três `input[type="radio"][name="tema"]` (`tema-claro`, `tema-escuro`, `tema-sistema`) em `label.tema__opcao`, mais a dica `#tema-dica`. Minhas permissões: `section.perfil__bloco` com a dica "Somente leitura. Ver o painel, os produtos e as movimentações é sempre permitido." e `ul#minhas-permissoes.perfil__lista-permissoes` (um `li` por permissão, com `data-minha-permissao`, o rótulo e o selo "Permitido" ou "Não permitido").

Tela de entrada (`#login-form`): o campo Senha usa `div.formulario__campo` com `label[for="login-senha"]` e `aria-describedby="login-caps"`; seguem `#login-caps` (`p.formulario__dica`, `role="status"`, `hidden`, "O Caps Lock está ativado. Confira as letras da senha."), `div.login__links` com os botões `#login-senha-ver` ("Mostrar senha" / "Ocultar senha", `aria-pressed`) e `#login-esqueci` ("Esqueci a senha", `aria-expanded`, `aria-controls="login-esqueci-texto"`), e `#login-esqueci-texto` (`p.formulario__dica`, `hidden`). O botão `#login-enviar` mostra "Aguarde N s…" desabilitado durante a espera.

### 6.7 Meu perfil: dados pessoais e senha (aba Meu perfil)

Painel `#painel-meu-perfil`, com `#perfil-usuario` e `#perfil-perfil` (agora `input` somente leitura, com os valores postos por `renderPerfil`; antes eram `strong`) e o campo editável `#perfil-nome`, dentro de `#perfil-nome-form` ("Dados pessoais"; botão "Salvar alterações"), mais o formulário de senha, em `div.perfil__grade`. A tabela a seguir e as referências `Lnn` são do HTML anterior.

| Formulário | Campo | Atributos | Erro |
|---|---|---|---|
| `#perfil-nome-form` (L85) | `perfil-nome` (L87), "Nome" | `maxlength="60"`, `autocomplete="name"`, `required`, `aria-describedby="perfil-nome-erro"` | `#perfil-nome-erro` (L88, `p.formulario__erro.formulario__linha-inteira`, `role="alert"`) |
| `#perfil-senha-form` (L91) | `senha-atual` (L93), "Senha atual" | `password`, `autocomplete="current-password"`, `maxlength="128"`, `required` | `#perfil-senha-erro` (L97, `p.formulario__erro.formulario__linha-inteira`, `role="alert"`) |
| | `senha-nova` (L94), "Nova senha" (`label[for]` em `div.formulario__campo`) | `password`, `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="senha-regra"` | idem |
| | `senha-confirmacao` (L95), "Confirmar nova senha" | `password`, `autocomplete="new-password"`, `maxlength="128"`, `required` | idem |

`#senha-regra` (L96) é a dica "Mínimo de 8 caracteres.". Botões: "Salvar nome" (`#perfil-nome-salvar`, L89) e "Trocar senha" (`#perfil-senha-salvar`, L98), ambos `type="submit"` em `div.formulario__acoes`.

- `salvarNome` (`app.js` L1019), ligada ao `submit` do `#perfil-nome-form` (`app.js` L1273): `validarNomeExibicao`; sucesso "Perfil atualizado.".
- `trocarSenha` (`app.js` L1040), chamada por `comTrava('perfil-senha-salvar', ...)` no `submit` (`app.js` L1274): confere a senha atual ('A senha atual não confere.'), valida a nova com `validarSenha`, grava a nova credencial, aumenta a geração e mostra "Senha alterada.". `comTrava` (`app.js` L971) impede duas execuções ao mesmo tempo e desabilita o botão enquanto roda.

Ver UC-16 e UC-17.

### 6.8 Novo usuário (`#novo-usuario-form`, L104)

Dentro de `#painel-usuarios` (L102, `hidden` até a permissão `gerenciar_usuarios`). Os campos ficam em `form.formulario.perfil__formulario`.

| id | Rótulo | Tipo | Atributos |
|---|---|---|---|
| `novo-usuario` (L105) | Usuário | texto | `maxlength="32"`, `autocomplete="off"`, `autocapitalize="none"`, `spellcheck="false"`, `required`, `aria-describedby="novo-usuario-regra"` |
| `novo-nome` (L106) | Nome de exibição | texto | `maxlength="60"`, `autocomplete="off"`, `required` |
| `novo-perfil` (L107) | Perfil | `select` | `administrador`, `gestor`, `operador` (esta com `selected`) |
| `novo-senha` (L109) | Senha inicial | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |
| `novo-confirmacao` (L110) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |

`#novo-usuario-regra` (L108) é a dica "De 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.". O erro do formulário fica em `#novo-usuario-erro` (L111, `p.alerta-formulario.formulario__linha-inteira`, `role="alert"`) e o botão é "Criar usuário" (`#novo-usuario-criar`, L112).

`criarUsuario` (`app.js` L1093), chamada por `comTrava('novo-usuario-criar', ...)` no `submit` (`app.js` L1278): `exigir('gerenciar_usuarios')`; `validarNovoUsuario` e `validarSenha`; gera a credencial; confere de novo (outra aba pode ter mudado os usuários durante o cálculo do hash); grava e mostra "Usuário <nome> criado."; depois limpa o formulário. Ver UC-18.

### 6.8a Permissões por integrante (`section.integrantes`, cartão 30, parte 4)

Dentro de `#painel-usuarios`, depois do formulário de criar usuário (`h3#int-titulo`, "Permissões por integrante"). Duas colunas (`.integrantes__grade`) a partir de 960 px; abaixo disso o detalhe fica abaixo da lista.

| id | O que é | Atributos |
|---|---|---|
| `int-busca` | "Buscar usuário" (`input type="search"`) | `maxlength="60"`, `autocomplete="off"`, `placeholder="Nome ou usuário"`, `aria-describedby="int-status"` |
| `int-filtro` | "Perfil" (`select`) | Todos (vazio), Administrador, Gestor, Operador |
| `int-status` | resultado da busca | `role="status"`, `aria-live="polite"` ("3 usuários na lista." ou "Nenhum usuário encontrado para 'x'.") |
| `int-lista` | lista de usuários (`ul`) | `aria-label="Usuários"`; cada item é um `button.integrantes__item` com `aria-pressed` (e `aria-current="true"` no selecionado) |
| `int-vazio`, `int-limpar` | bloco com o botão "Limpar busca" | `hidden` enquanto houver resultado |
| `int-detalhe` | coluna do usuário selecionado | contém `int-placeholder` ("Selecione um usuário na lista.") e `int-conteudo` (`hidden` sem seleção) |
| `int-nome`, `int-usuario`, `int-situacao` | nome (`h4`, `tabindex="-1"`), "Usuário: x" e etiqueta Ativo/Inativo | preenchidos por `renderDetalheIntegrante` |
| `int-aviso` | aviso de alterações descartadas por mudança em outra aba | `role="status"`; vazio = oculto |
| `int-perfil` | "Perfil" (`select`) | `data-perfil-de`; as três opções |
| `int-alternar`, `int-redefinir` | "Desativar"/"Ativar" e "Redefinir senha" | `data-alternar-ativo`, `data-redefinir-senha` |
| `int-permissoes` | `fieldset` com `legend` "Permissões" | `aria-describedby="int-nota-fixa"`; `data-padrao` e `data-perfil-alvo` (preenchidos pelo JS) |
| `int-nota-fixa` | "Fixa — o administrador tem todas as permissões" | `hidden` fora do administrador |
| `int-perm-<id>` (6) | uma caixa por permissão, rótulo de `ROTULOS_PERMISSAO` | `name="int-permissao"`; `disabled` no administrador e em `gerenciar_usuarios`; cada uma tem `int-perm-<id>-tag` ("personalizada") e `int-perm-<id>-nota` ("Só o administrador tem" em `gerenciar_usuarios`) |
| `int-voltar` | "Voltar ao padrão do perfil" | `hidden` sem permissões personalizadas gravadas |
| `int-salvar` | "Salvar permissões do integrante" | `hidden` no administrador |

`perfil-dialog` (`alertdialog`, `aria-labelledby="perfil-dialog-titulo"`, `aria-describedby="perfil-dialog-desc"`) pede a confirmação ao mudar o perfil de quem tem permissões personalizadas: botões `perfil-dialog-cancelar` (`data-close`, recebe o foco) e `perfil-dialog-confirmar` ("Mudar perfil"). Ver `acesso-e-perfis.md`, seção 9.

### 6.9 Redefinir senha de outro usuário (`#senha-usuario-dialog`, L206)

Diálogo com `aria-labelledby="senha-usuario-titulo"`; formulário `#senha-usuario-form` (L207, `method="dialog"`, `novalidate`). Overline "USUÁRIOS" e título `#senha-usuario-titulo` "Redefinir senha" (L209). `#senha-usuario-desc` (L212, `p.dialogo__texto`) recebe "Nova senha para <usuário>.".

| id | Rótulo | Tipo | Atributos |
|---|---|---|---|
| `redef-id` (L213) | (sem rótulo) | `hidden` | id do usuário, preenchido ao abrir |
| `redef-senha` (L215) | Nova senha (`label[for]` em `div.formulario__campo`) | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required`, `aria-describedby="redef-regra"` |
| `redef-confirmacao` (L216) | Confirmar senha | `password` | `autocomplete="new-password"`, `maxlength="128"`, `required` |

`#redef-regra` (L217) diz "Mínimo de 8 caracteres. A pessoa usa esta senha no próximo login, e as abas abertas por ela são encerradas." O erro fica em `#redef-erro` (L218, `p.formulario__erro.formulario__linha-inteira`, `role="alert"`). Botões: "Cancelar" (`data-close`, L221) e "Redefinir senha" (`#redef-salvar`, L222, `type="submit"`).

- `abrirRedefinirSenha` (`app.js` L1194): `exigir('gerenciar_usuarios')`; para o próprio usuário recusa com "Para trocar a sua senha, use Meu perfil." (`USE_MEU_PERFIL`, `app.js` L131); senão limpa o formulário, grava o id, escreve a descrição, abre o diálogo e dá foco a `#redef-senha`.
- `redefinirSenha` (`app.js` L1213), chamada por `comTrava('redef-salvar', ...)` no `submit` (`app.js` L1282): `exigirOuFechar`; `validarSenha`; credencial nova; aumenta a geração do usuário e mostra "Senha de <usuário> redefinida." antes de fechar o diálogo.

### 6.10 Decisão do pedido de acesso (`#decisao-dialog`, cartão 30, parte 3)

Diálogo com `aria-labelledby="decisao-titulo"` e `aria-describedby="decisao-resumo"`; formulário `#decisao-form` (`method="dialog"`, `novalidate`). Overline "LIBERAÇÃO DE ACESSO"; o título `#decisao-titulo` e o rótulo do botão `#decisao-confirmar` mudam com a ação (Aprovar pedido, Ajustar e aprovar, Recusar pedido). `#decisao-resumo` repete a frase de `resumoSolicitacao`; `#decisao-aviso` (`p.formulario__dica.decisao__aviso`, `hidden`) avisa quando o gestor perdeu permissões. Três blocos, mostrados conforme a ação (atributo `hidden`):

| Bloco | Ação | Conteúdo |
|---|---|---|
| `#decisao-bloco-permissoes` | Aprovar e Ajustar | `fieldset#decisao-permissoes` (`tabindex="-1"`, legenda "Permissões concedidas", dica `#decisao-permissoes-dica`) com seis `input[type="checkbox"][name="decisao-permissao"]` (`decisao-perm-<id>`), cada uma com a nota `decisao-perm-<id>-nota` ("Indisponível — não foi pedida", "Indisponível — o gestor não tem esta permissão" ou "Indisponível — nunca pode ser concedida por pedido"); erro em `#decisao-permissoes-erro` |
| `#decisao-bloco-senha` | Aprovar e Ajustar | `decisao-senha` (label "Senha inicial da pessoa") e `decisao-confirmacao` ("Repetir a senha inicial"), ambos `password`, `autocomplete="new-password"`, `maxlength="128"`; dica `#decisao-senha-regra`; erro em `#decisao-senha-erro` |
| `#decisao-bloco-motivo` | Recusar | `textarea#decisao-motivo` ("Motivo da recusa", `maxlength="200"`); dica `#decisao-motivo-dica`; erro em `#decisao-motivo-erro` |

Os rótulos novos não repetem os do formulário "Criar usuário" ("Senha inicial", "Confirmar senha") para não colidir em `getByLabel`. Botões: "Cancelar" (`data-close`) e o de confirmação. Funções: `abrirDecisao`, `decidirPedido`, `mostrarErroDecisao`, `aoFecharDecisao` (ver [acesso-e-perfis.md](acesso-e-perfis.md), seção 9). O CSS usa as variáveis `--sol-pend-*` do aviso e as mesmas regras de tema escuro dos demais diálogos.

## 7. Mapa botão para função

Os eventos ficam em `ligarEventosPainel` (`app.js` L1303), `ligarEventosPerfil` (`app.js` L1272) e, para a tela de entrada, no fim do arquivo, em `login-form` e `primeiro-acesso-form` (`app.js` L1620–L1621). A coluna "Permissão" é a que `exigir` pede dentro da função (ver [acesso-e-perfis.md](acesso-e-perfis.md)); "—" quer dizer que basta ter sessão válida.

| Texto visível | Seletor / id | Linha HTML | Evento e listener | Função | Permissão | UC |
|---|---|---|---|---|---|---|
| ▦ Visão geral, ▤ Produtos, ⇅ Movimentações, ⓘ Sobre o sistema, ◉ Configurações | `.navegacao__link[data-tab]` | L48–L52 | `click` (`app.js` L1307) | `tab` (`app.js` L526) | — | UC-02 |
| Ver todas → | `[data-open-tab]` | L71 | `click` (`app.js` L1311) | `tab` (`app.js` L526) | — | UC-02, UC-08 |
| Sair | `#logout-btn` | L57 | `click` (`app.js` L1377) | `encerrarSessao` (`app.js` L453) | — | UC-15 |
| ↻ Restaurar dados | `#reset-btn` | L61 | `click` (`app.js`, `ligarEventosPainel`) | `restaurarDados` (`confirm`, `apiRestaurarDados`, relê o servidor, limpa os filtros, `render`) | `restaurar` | UC-10 |
| ＋ Novo produto | `#add-btn` | L61 | `click` (`app.js` L1318) | `openProduct` (`app.js` L698) | `produto_editar` | UC-04 |
| ⇩ Exportar CSV | `#export-btn` | L74 | `click` (`app.js` L1344) | `exportCsv` (`app.js` L920) | `exportar` | UC-09 |
| (campo de busca) | `#search-input` | L75 | `input` (`app.js` L1333) | `renderProducts` (`app.js` L615), via `comProtecao` | — | UC-03 |
| (filtro de categoria) | `#category-filter` | L75 | `change` (`app.js` L1336) | `renderProducts` (`app.js` L615), via `comProtecao` | — | UC-03 |
| Editar (gerado) | `[data-edit]` em `#product-table` | L76 | `click`, delegação (`app.js` L1325) | `openProduct` (`app.js` L698) | `produto_editar` | UC-05 |
| Excluir (gerado) | `[data-remove]` em `#product-table` | L76 | `click`, delegação (`app.js` L1325) | `removeProduct` (`app.js` L793): só abre a confirmação | `produto_excluir` | UC-06 |
| Excluir produto / Excluir mesmo assim | `#remove-confirm-btn` | L201 | `click` (`app.js` L1331) | `confirmRemoveProduct` (`app.js` L821) | `produto_excluir` | UC-06 |
| ＋ Registrar movimentação | `#move-btn` | L79 | `click` (`app.js` L1339) | `openMovement` (`app.js` L853) | `movimentar` | UC-07 |
| Salvar produto | `#product-form` (botão `#product-save-btn`, L162) | L126 | `submit` (`app.js` L1319) | `saveProduct` (`app.js` L719) | `produto_editar` | UC-04, UC-05 |
| (campos do produto) | `#input-name`, `#input-sku`, `#input-category`, `#input-price`, `#input-stock` | L136, L141, L146, L151, L156 | `input` (`change` na categoria), laço sobre `CAMPOS_PRODUTO` (`app.js` L1320–L1324) | `limparErroProduto` (`app.js` L646) | — | UC-04, UC-05 |
| Registrar movimentação (no diálogo) | `#movement-form` (botão L186) | L168 | `submit` (`app.js` L1340) | `saveMovement` (`app.js` L890) | `movimentar` | UC-07 |
| (produto, tipo e quantidade) | `#move-product`, `#move-type`, `#move-quantity` | L174, L175, L178 | `change`, `change`, `input` (`app.js` L1341–L1343) | `onMovementFieldChange` (`app.js` L886) | — | UC-07 |
| ✕, Cancelar e Fechar | `[data-close]` | L129, L161, L163, L171, L185, L194, L200, L202, L210, L221 | `click` (`app.js` L1316) | `close()` do diálogo; no de exclusão, o evento `close` chama `restoreRemoveFocus` (`app.js` L843) | — | UC-11 |
| Entrar | `#login-form` (botão `#login-enviar`, L25) | L21 | `submit` (`app.js` L1620) | `entrarComSenha` (`app.js` L1495) | — | UC-13 |
| Criar administrador e entrar | `#primeiro-acesso-form` (botão `#pa-enviar`, L37) | L31 | `submit` (`app.js` L1621) | `criarAdministrador` (`app.js` L1551) | — | UC-14 |
| Salvar nome | `#perfil-nome-form` | L85 | `submit` (`app.js` L1273) | `salvarNome` (`app.js` L1019) | — | UC-16 |
| Trocar senha | `#perfil-senha-form` | L91 | `submit` (`app.js` L1274) | `comTrava` (`app.js` L971) -> `trocarSenha` (`app.js` L1040) | — | UC-17 |
| Criar usuário | `#novo-usuario-form` | L104 | `submit` (`app.js` L1278) | `comTrava` (`app.js` L971) -> `criarUsuario` (`app.js` L1093) | `gerenciar_usuarios` | UC-18 |
| Usuário na lista | `[data-integrante]` em `#int-lista` | — | `click`, delegação | `selecionarIntegrante` | `gerenciar_usuarios` (a lista só existe para quem tem) | UC-18 |
| Busca, filtro por perfil e Limpar busca | `#int-busca`, `#int-filtro`, `#int-limpar` | — | `input`, `change`, `click` | `renderIntegrantes`, `limparBuscaIntegrantes` | — | UC-18 |
| (select de perfil) | `#int-perfil` (`[data-perfil-de]`) em `#int-detalhe` | — | `change` | `mudarPerfil` (abre `perfil-dialog` se há permissões personalizadas) | `gerenciar_usuarios` | UC-18 |
| Mudar perfil (no diálogo) | `#perfil-dialog-confirmar` | — | `click` | `confirmarMudancaPerfil` | `gerenciar_usuarios` | UC-18 |
| Salvar permissões do integrante / Voltar ao padrão do perfil | `#int-salvar`, `#int-voltar` | — | `click` | `salvarIntegrante`, `voltarAoPadraoDoIntegrante` | `gerenciar_usuarios` | UC-19 |
| Ativar / Desativar | `#int-alternar` (`[data-alternar-ativo]`) em `#int-detalhe` | — | `click`, delegação | `alternarAtivo` | `gerenciar_usuarios` | UC-18 |
| Redefinir senha | `#int-redefinir` (`[data-redefinir-senha]`) em `#int-detalhe` | — | `click`, delegação | `abrirRedefinirSenha` | `gerenciar_usuarios` | UC-18 |
| Redefinir senha (no diálogo) | `#senha-usuario-form` (botão `#redef-salvar`, L222) | L207 | `submit` (`app.js` L1282) | `comTrava` (`app.js` L971) -> `redefinirSenha` (`app.js` L1213) | `gerenciar_usuarios` | UC-18 |
| Salvar permissões | `#permissoes-salvar` | L117 | `click` (`app.js` L1296) | `salvarPermissoes` (`app.js` L1254) | `gerenciar_usuarios` | UC-19 |

Além dos botões, `ligarEventosPainel` registra o evento `storage` de `window` (`app.js`), que só reage à chave de acesso (quando outra aba a grava, esta reaplica as permissões e redesenha), e o `visibilitychange` de `document`: ao voltar para a aba, os produtos e movimentações são relidos do servidor. Duas abas visíveis ao mesmo tempo não se atualizam em tempo real. Detalhes em [app-js.md](app-js.md).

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

    F1["tab() L526"]
    F2["listener de reset L1360"]
    F3["openProduct() L698"]
    F4["exportCsv() L920"]
    F5["renderProducts() L615"]
    F6["removeProduct() L793"]
    F7["openMovement() L853"]
    F8["saveProduct() L719"]
    F9["saveMovement() L890"]
    F10["dialog.close()"]
    F11["encerrarSessao() L453"]
    F12["entrarComSenha() L1495"]
    F13["criarAdministrador() L1551"]
    F14["salvarNome() L1019 / trocarSenha() L1040"]
    F15["criarUsuario() L1093, mudarPerfil() L1157, alternarAtivo() L1175, abrirRedefinirSenha() L1194"]
    F16["salvarPermissoes() L1254"]

    B1 -->|"L1307"| F1
    B2 -->|"L1311"| F1
    B3 -->|"L1360"| F2
    B4 -->|"L1318"| F3
    B5 -->|"L1344"| F4
    B6 -->|"L1333, L1336"| F5
    B7 -->|"L1325"| F3
    B8 -->|"L1325"| F6
    B9 -->|"L1339"| F7
    B10 -->|"L1319"| F8
    B11 -->|"L1340"| F9
    B12 -->|"L1316"| F10
    B13 -->|"L1377"| F11
    B14 -->|"L1620"| F12
    B15 -->|"L1621"| F13
    B16 -->|"L1273, L1274"| F14
    B17 -->|"L1278, L1286, L1290"| F15
    B18 -->|"L1296"| F16
```

## 8. Conteúdo gerado dinamicamente

`render` (`app.js` L606) chama `comProtecao(desenharPainel)`: se o desenho falhar (por exemplo, elemento ausente), o erro vai para o console e o `#storage-alert` mostra `AVISO_FALHA_TELA` (6.3a). `desenharPainel` (`app.js` L570) escreve as métricas e as duas listas da visão geral e chama `renderProducts` (`app.js` L615) e `renderMovements` (`app.js` L638). Todo texto vindo de dados do usuário passa por `escape` (`app.js` L233); números por `number` (`app.js` L232) e valores monetários por `money` (`app.js` L230), ambos em `pt-BR`. `listaOuVazio` (`app.js` L246) devolve as linhas ou a mensagem de lista vazia.

### 8.1 Métricas (`#metric-*`)

| id | Conteúdo escrito | Onde |
|---|---|---|
| `metric-products` | `number(totais.produtos)`, de `totaisDoPainel` (`regras.js` L413) | `desenharPainel` (`app.js` L570) |
| `metric-units` | `number(totais.unidades)`, soma dos saldos | `desenharPainel` (`app.js` L570) |
| `metric-value` | `money(...)` do resultado de `calcularValorEmEstoque` (`regras.js` L87), a soma de preço × quantidade | `desenharPainel` (`app.js` L570) |
| `metric-alerts` | `number(produtosEmAlertaComMinimo(...).length)`, produtos sem estoque ou abaixo do estoque mínimo de cada um (padrão 5, `ESTOQUE_MINIMO_PADRAO`) | `desenharPainel` (`app.js` L570) |

Estado vazio: com lista de produtos vazia, as métricas mostram `0` e `R$ 0,00` (`totaisDoPainel([])` devolve zeros e `calcularValorEmEstoque([])` devolve 0), não o `-` inicial do HTML (`.cartao-resumo__valor`, L65–L68). O `-` só aparece antes do primeiro `render`. Na demonstração: 8 produtos, 61 unidades, R$ 25.072,00 e 4 produtos em alerta (ver [modelo-de-dados.md](modelo-de-dados.md)).

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade.** O cartão usa `money(calcularValorEmEstoque(data.products))`. Itens com `price` ou `stock` inválidos são ignorados. Cobertura: `test/unit/regras.test.js` e `test/e2e/valor.e2e.test.js`.

### 8.2 `#low-stock-list`

`produtosEmAlertaComMinimo` (`regras.js`) devolve os produtos em alerta pelo estoque mínimo, do menor para o maior saldo. Cada item (`desenharPainel`, `app.js` L570):

```html
<div class="item-lista">
  <div>
    <div class="item-lista__nome">{nome}</div>
    <div class="item-lista__subtitulo">{sku} · {categoria}</div>
  </div>
  <span class="selo selo--quantidade">{estoque} unidade(s)</span>
</div>
```

Estado vazio: `<div class="estado-vazio">Nenhum produto em atenção neste momento.</div>`

### 8.3 `#recent-movements`

`ultimasMovimentacoes(data.movements, RECENTES_NO_PAINEL)` (`regras.js` L425) devolve as 4 movimentações mais recentes (`RECENTES_NO_PAINEL` em `app.js` L99), na ordem de registro invertida. Cada item vem de `linhaMovimentoPainel` (`app.js` L543):

```html
<div class="item-lista">
  <div class="movimentacao__meta">
    <span class="movimentacao__tipo movimentacao__tipo--saida">↗</span>   <!-- tipo saida: classe "saida" e seta ↗; demais: sem classe e seta ↙ -->
    <div>
      <div class="item-lista__nome">{produto}</div>
      <div class="item-lista__subtitulo">Saída · {data}</div>  <!-- "Entrada" para tipos diferentes de saida; data via toLocaleDateString('pt-BR') -->
      <!-- sem produto vinculado: item-name = <span class="selo selo--neutro">Produto removido</span>
           e item-sub = <span class="item-lista__detalhe-removido">id 2</span> · Saída · {data} -->
    </div>
  </div>
  <strong>-{quantidade}</strong>                  <!-- "+" quando o tipo não é saida -->
</div>
```

O nome vem de `produtoDaMovimentacao` (`regras.js` L361), que acha o produto pelo `produtoId`. Estado vazio: `<div class="estado-vazio">Ainda não há movimentações registradas.</div>`

### 8.4 `#product-table` e `#table-summary`

`renderProducts` (`app.js` L615) escreve em `#table-summary` "Exibindo {filtrados} de {total} produto(s)" e um `tr` por produto filtrado:

```html
<tr>
  <td data-label="Produto"><strong>{nome}</strong><small>{sku}</small></td>
  <td data-label="Categoria">{categoria}</td>
  <td data-label="Valor unitário">{preço em R$}</td>
  <td data-label="Em estoque">{estoque}</td>
  <td data-label="Situação"><span class="selo {good|low|zero}">{Disponível|Estoque baixo|Sem estoque}</span></td>
  <td data-label="Ações">
    <div class="acoes-tabela">
      <button type="button" data-edit="{id}">Editar</button>
      <button type="button" class="acoes-tabela__perigo" data-remove="{id}">Excluir</button>
    </div>
  </td>
</tr>
```

A situação vem de `obterSituacao` (`regras.js`): estoque 0 -> "Sem estoque" (`zero`); no mínimo padrão, menor que 5 (`ESTOQUE_MINIMO_PADRAO`) -> "Estoque baixo" (`low`); senão "Disponível" (`good`). **Os botões dependem da permissão:** "Editar" só aparece com `pode('produto_editar')` e "Excluir" com `pode('produto_excluir')` (`pode`, `app.js` L433). Sem nenhuma das duas, a célula de ações mostra `<span class="celula-discreta" aria-label="Sem ações disponíveis">—</span>` (classe `.celula-discreta`).

Estado vazio: `<tr><td colspan="6" style="text-align:center;padding:35px">Nenhum produto encontrado.</td></tr>` (é o único estilo inline gerado pelo JS). Com busca (termo que não fica vazio depois de `normalizarTexto`), o texto é `Nenhum produto encontrado para '<termo>'.`, com o termo escapado (R28).

### 8.5 `#movement-table`

`renderMovements` (`app.js` L638) escreve todas as movimentações, da mais recente para a mais antiga (`ultimasMovimentacoes` sem o argumento `n`). Cada linha vem de `linhaMovimentoTabela` (`app.js` L552):

```html
<tr>
  <td data-label="Data">{data e hora via toLocaleString('pt-BR')}</td>
  <td data-label="Produto"><strong>{produto}</strong></td>  <!-- nome atual, achado pelo id -->
  <td data-label="Operação"><span class="selo {good|low}">{Entrada|Saída}</span></td>
  <td data-label="Quantidade">{quantidade}</td>
  <td data-label="Observação">{observação ou —}</td>
</tr>
```

O `data-label` de cada célula (nas duas tabelas, cartão 20) repete o cabeçalho da coluna, e cada `tr`/`td` gerado leva `role="row"`/`role="cell"` (no `index.html`, `table`, `thead`, `tbody` e `th` têm `role="table"`, `rowgroup` e `columnheader`): abaixo de 640 px a tabela (`<table class="tabela-cartoes">`) vira uma lista de cartões e o CSS mostra esse rótulo ao lado do valor (`css.md`, seção 4).

Estado vazio: `<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>`

Para movimentação sem produto, a célula do produto é `<span class="selo selo--neutro">Produto removido</span><small class="item-lista__detalhe-removido">id 2</small>` (ou "Produto não identificado" com `nome registrado: <nome>`). Nome e detalhe passam por `escape`. O tipo ausente ou desconhecido aparece como "Saída" aqui e como "Entrada" no painel (D7, parcial; ver 6.2).

### 8.6 `#int-lista` e `#int-detalhe` (antes `#usuarios-tabela`)

Na parte 4 do cartão 30 a tabela de usuários foi absorvida pela seção Permissões por integrante (6.8a). `renderIntegrantes` (só para quem tem `gerenciar_usuarios`; para os demais `limparIntegrantes` esvazia a lista) escreve um item por usuário filtrado, ordenado por id, com `createElement` e `textContent`:

```html
<li>
  <button type="button" class="integrantes__item" id="int-user-{id}" data-integrante="{id}" data-integrante-usuario="{usuário}"
          aria-pressed="{true|false}" aria-current="true"> <!-- aria-current só no selecionado -->
    <span class="integrantes__item-texto"><strong>{nome}</strong><small>{usuário} · {Perfil}[ · você]</small></span>
    <span class="selo {good|neutral}">{Ativo|Inativo}</span>
  </button>
</li>
```

A lista só é refeita quando a assinatura (selecionado, usuário logado e os dados filtrados) muda; se o foco estava num item, volta para o mesmo. `renderDetalheIntegrante` não recria nós: atualiza no lugar o nome, o usuário, a situação, o seletor de perfil, os botões e as seis caixas, e só quando os dados gravados do usuário aberto mudam (`assinaturaDetalhe`). `usuarios-acoes` (CSS) ainda estiliza o `select` de perfil no tema escuro.

### 8.7 `#permissoes-tabela`

`renderPerfil` (`app.js` L935) desenha a matriz de permissões, um `tr` por permissão configurável (`PERMISSOES_CONFIGURAVEIS`, rótulos em `ROTULOS_PERMISSAO`) e um último `tr` para `gerenciar_usuarios`. A tabela tem a classe `tabela-permissoes` (L118) e as colunas Permissão, Administrador, Gestor e Operador:

- Coluna Administrador: caixa marcada e `disabled`, com `aria-label="Administrador: <permissão> (fixo)"`.
- Colunas Gestor e Operador: `input[type=checkbox]` com `id="perm-<perfil>-<permissão>"`, `data-perfil`, `data-permissao`, `aria-label="<Perfil>: <permissão>"` e `checked` conforme a configuração gravada, dentro de um `<label class="permissoes__alvo">` que dá à caixa uma área de toque de 44 x 44 px (cartão 19).
- Linha `gerenciar_usuarios`: Gestor e Operador mostram `<span aria-label="Não disponível">—</span>`, sem caixa.

A matriz só é redesenhada quando as permissões gravadas mudam (`assinaturaMatriz`, `app.js` L933), o que preserva marcas ainda não salvas. `salvarPermissoes` (`app.js` L1254) lê as caixas marcadas e grava com `validarPermissoes`; o botão é `#permissoes-salvar` (L117). Ver UC-19.

### 8.8 Barra do usuário

`aplicarPermissoes` (`app.js` L468) preenche, a cada ação e a cada mudança em outra aba:

- `#user-name` com o nome de exibição e `#user-role` com o rótulo do perfil (`ROTULOS_PERFIL`);
- `#user-avatar` com as iniciais (`iniciais`, `app.js` L460: a primeira letra das duas primeiras palavras do nome, ou as duas primeiras letras se houver uma palavra só, em maiúsculas), mais `aria-label` e `title` "Nome (Perfil)";
- o atributo `hidden` de `#add-btn`, `#reset-btn`, `#export-btn` e `#move-btn`, conforme `produto_editar`, `restaurar`, `exportar` e `movimentar`;
- o fechamento de diálogos abertos cujo perfil perdeu a permissão;
- o redesenho da aba Perfil, se estiver visível.

No HTML (L57) o avatar traz "SL", `aria-label=""` e `title=""`, e `#user-name` e `#user-role` vêm vazios; tudo isso é substituído antes de o painel ser mostrado.

## 9. Textos estáticos relevantes

| Texto | Onde | Linha |
|---|---|---|
| "SISTEMA DE GESTÃO · VERSÃO 1.5" | `.rotulo-sobretitulo.rotulo-sobretitulo--destaque` do hero | L61 |
| "● Demonstração" | `.pilula` na topbar | L57 |
| "Servidor local" / "Dados no servidor" | `.barra-lateral__rodape`, rodapé da sidebar | L54 |
| "Gestão simplificada" | `.marca`, marca da sidebar | L45 |
| "Gestão simplificada" | `.login__marca`, marca do cartão de entrada | L16 |
| "Entrar no StockLab" | `#login-titulo` | L19 |
| "Informe o seu usuário e a sua senha." | `.login__subtitulo` do login | L20 |
| "Primeiro acesso" | `#pa-titulo` | L29 |
| "Nenhum usuário foi cadastrado neste navegador. Crie a senha do administrador para começar. O usuário é admin." | `.login__subtitulo` do primeiro acesso | L30 |
| "Os usuários e as senhas ficam só neste navegador. A API do servidor ainda não tem login nem confere perfil (autenticação planejada), então isto é um controle de uso, não uma proteção forte." | `.login__nota`, a nota de segurança (nas duas telas de entrada) | L40 |
| "Versão: 1.5 (demonstração)" | `.painel__grade-informacoes`, aba Sobre | L80 |
| "Armazenamento: Arquivo no servidor" | `.painel__grade-informacoes` | L94 |
| "Público: Operadores e gestores" | `.painel__grade-informacoes` (base dos atores Operador e Gestor) | L80 |
| "Manutenção: Nova equipe de projeto" | `.painel__grade-informacoes` | L80 |
| "Solicitação da empresa" (melhorar confiabilidade, reduzir dificuldades operacionais, planejar a próxima versão) | `h3` e `p` da aba Sobre | L80 |
| "Esta aplicação é um cenário de aprendizagem. Nenhum dado é enviado para servidores externos." | `.nota` | L80 |
| "StockLab • catálogo local" | `.tabela-rodape` da tabela de produtos | L77 |
| "StockLab © 2026 · Software fictício para atividade educacional" | `footer` | L121 |

Textos dos cartões de métrica (`.cartao-resumo`, L65–L68): "Produtos cadastrados / Itens no catálogo", "Unidades em estoque / Somatório das quantidades", "Valor em estoque / Soma de preço × quantidade em estoque.", "Produtos com alerta / Itens abaixo do estoque mínimo". Painéis da visão geral (`.painel__cabecalho`, L70 e L71): "Estoque em atenção" e "Últimas movimentações".

Textos de Configurações (`#tab-perfil`):

- Abas: "Meu perfil", "Usuários e permissões", "Liberação de acesso", "Solicitar acesso" e "Minhas solicitações". Liberação de acesso: `h2` "Liberação de acesso" ("Pedidos de acesso enviados pelos gestores, dos mais antigos aos mais novos. Você aprova, ajusta ou recusa cada um."), fila vazia "Nenhum pedido pendente.", `h3` "Últimas decisões" e o diálogo de decisão (seção 6.10). Aviso de primeiro login em Meu perfil: "Defina uma nova senha para continuar usando o StockLab. Em Senha atual, digite a senha inicial que o administrador definiu para você.". Solicitar acesso: `h2` "Solicitar acesso" ("Peça ao administrador acesso para uma pessoa da equipe. Você não cria usuários, e um pedido nunca passa das suas permissões."), rótulos Nome da pessoa, Usuário sugerido, Motivo, Nível de acesso (Igual ao meu, Gestor personalizado, Funcionário) e Permissões do pedido, botão "Enviar para o administrador". Minhas solicitações: `h2` "Minhas solicitações" ("Os pedidos de acesso que você enviou, do mais recente ao mais antigo."), vazio "Você ainda não enviou nenhum pedido. Use a aba Solicitar acesso para pedir acesso a uma pessoa da equipe.".
- `h2` "Meu perfil", com "Os seus dados, a sua senha, as suas preferências e o que você pode fazer no StockLab.".
- `h3`: "Dados pessoais" (campos Usuário, Perfil e Nome de exibição; dica "O usuário e o perfil só o administrador altera."), "Trocar senha", "Preferências" (legenda "Tema"; opções Claro, Escuro e Sistema; dica "Vale na hora e fica salvo neste navegador. Sistema segue a configuração do seu aparelho.") e "Minhas permissões".
- `h2` (L103): "Usuários", com "Crie contas e defina o perfil de cada pessoa. Só o administrador vê esta seção.". Depois do formulário, `h3#int-titulo` "Permissões por integrante" e a dica "Escolha um usuário na lista para ver e ajustar o que ele pode fazer, mudar o perfil, desativar ou redefinir a senha.".
- `#permissoes-salvar` (L117): "Padrões por perfil" (antes "Permissões por perfil"), com "As permissões do Administrador são fixas. Marque o que o Gestor e o Operador podem fazer. Ver o painel, os produtos e as movimentações é sempre permitido.".

Cabeçalhos de tabela: `#product-table` (L76) Produto, Categoria, Valor unitário, Em estoque, Situação, Ações; `#movement-table` (L79) Data, Produto, Operação, Quantidade, Observação; `#permissoes-tabela` (L118) Permissão, Administrador, Gestor, Operador.

Textos preenchidos por JS: o alerta "Produto não encontrado; ..." e os erros por campo do produto, de `validarProduto` (`regras.js` L834): "Informe o nome do produto.", "O nome do produto pode ter no máximo 70 caracteres.", "Informe o SKU.", "O SKU pode ter no máximo 20 caracteres.", "SKU já cadastrado.", "Escolha uma categoria da lista.", "Informe uma quantidade inteira maior ou igual a zero." e, no preço, "Informe um preço maior que zero.", "Informe um preço de até R$ 1.000.000,00." e "Informe o preço com no máximo 2 casas decimais." (de `validarPreco`, `regras.js` L113); o aviso de `#sku-alert` (6.3b); a descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita." e o botão "Excluir mesmo assim" do diálogo de exclusão (6.4); a prévia "Saldo atual: X un. · Após a saída: Y un." (6.2); os textos de `#storage-alert` (6.3a) e de `#login-aviso` (6.5); e os avisos de cada ação (`notify(mensagem, tipo)` em `app.js`, que acrescenta um item `.notificacao__item` à fila `#toast` e liga a classe `visible` enquanto houver itens: `sucesso` some em 3,5 s, `aviso` em 7 s e `erro` fica até o usuário clicar em "Fechar"). Com um `<dialog>` modal aberto, a fila é movida para dentro do último diálogo aberto (o backdrop e a inércia da página escondem o `#toast` de `<main>`) e volta para `<main>` quando ele fecha; a mudança é feita por `posicionarFilaAvisos`, chamada por `notify` e por um `MutationObserver` no atributo `open`. A fila guarda no máximo 5 itens (sai o mais antigo que some sozinho; só com erros, o erro mais antigo). Ao fechar um erro com o foco nele, o foco vai ao próximo "Fechar", ao elemento que tinha o foco quando o erro apareceu ou, se ele sumiu, a `#page-title`. Textos em [guia-de-textos.md](../guia-de-textos.md).

O texto "Dados no servidor" da sidebar indica que produtos e movimentações vêm da API; só os usuários e permissões continuam no navegador (`KEY_ACESSO` em `app.js`); ver [modelo-de-dados.md](modelo-de-dados.md).

## 10. Acessibilidade (fatos observáveis)

Presentes no HTML:

- `lang="pt-BR"` (L2) e `aria-label="Menu principal"` em `nav` (L47).
- `aria-label` no campo de busca ("Buscar produto ou código") e no filtro de categoria ("Filtrar categoria") (L75).
- `aria-label="Fechar"` nos botões "✕" dos quatro diálogos (L129, L171, L194, L210).
- `#toast` (L62) é o contêiner da fila de avisos e tem `aria-live="polite"` desde o carregamento (região viva fixa). Cada item que `notify` cria leva a sua semântica: erro com `role="alert"` e botão "Fechar" (`aria-label="Fechar aviso de erro"`); sucesso e aviso com `role="status"`, lidos pela região polida do contêiner (sem `aria-live` repetido no item, para não anunciar duas vezes). `role="status"` também em `#login-aviso` (L17), e `aria-live="polite"` em `#move-balance` (L181).
- `role="alert"` nos avisos e erros: `#storage-alert` (L59), `#login-erro` (L24), `#pa-erro` (L36), `#perfil-nome-erro` (L88), `#perfil-senha-erro` (L97), `#novo-usuario-erro` (L111), `#redef-erro` (L218), `#sku-alert` (L60), `#product-form-alert` (L131), os cinco erros por campo do produto (`#input-name-error` L137, `#input-sku-error` L142, `#input-category-error` L147, `#input-price-error` L152 e `#input-stock-error` L157), `#move-quantity-error` (L179), `#remove-alert` (L198) e o parágrafo do `noscript` (L13). Os erros começam `hidden` e `mostrarErro` limpa o texto antes de escrever, para o leitor de tela anunciar de novo.
- `aria-describedby` nos campos: `#pa-senha` (L34), `#perfil-nome` (L87), `#senha-nova` (L94), `#novo-usuario` (L105), `#redef-senha` (L215), os cinco campos do produto (`#input-name` L136, `#input-sku` L141, `#input-category` L146, `#input-price` L151 e `#input-stock` L156) e `#move-quantity` (L178). `aria-labelledby` nas seções `#login-painel` (L18) e `#primeiro-acesso` (L28) e nos diálogos `#remove-dialog` (L190) e `#senha-usuario-dialog` (L206).
- `aria-invalid="true"` nos campos com erro, posto por `marcarInvalido` (`app.js` L989) e removido por `limparErros` (`app.js` L982); o foco vai para o campo com erro.
- `tabindex="-1"` no `#page-title` (L61): depois de um login (`iniciarPainel` com `interativo` verdadeiro, `app.js` L1395) o foco vai para o título; ao recarregar com sessão válida o foco não é movido. O CSS tira o contorno desse foco (`#page-title:focus`).
- `role="img"` no avatar (L57), com `aria-label` e `title` "Nome (Perfil)" definidos por `aplicarPermissoes`.
- Permissões por integrante: lista de botões com `aria-pressed` e `aria-current`; `fieldset` com `legend` "Permissões" e uma `label` por caixa; a etiqueta "personalizada" e as notas entram em `aria-describedby` da caixa; `#int-status` é uma região `role="status"`.
- Gerados: `aria-label` em cada caixa da matriz (o do Administrador termina em "(fixo)"), `aria-label="Não disponível"` nos traços da matriz e `aria-label="Sem ações disponíveis"` no traço da tabela de produtos.
- `alertdialog` no diálogo de exclusão (L190): nome pelo `h2`, descrição pelo texto e pelo aviso (`aria-describedby="remove-dialog-desc remove-warning"`); foco inicial no "Cancelar", o botão seguro; Esc cancela sem excluir (comportamento nativo do `<dialog>`); ao fechar, `restoreRemoveFocus` devolve o foco ao "Excluir" da linha (ou da linha vizinha, ou à busca); anel de foco visível (`:focus-visible`, 3 px violeta) nos botões e no ✕ dos diálogos (ver [css.md](css.md)).
- O chip "Produto removido" / "Produto não identificado" é **texto** (não só cor) e o detalhe ("id N") é texto comum.
- Rótulos: cada `label` envolve o seu controle nos formulários; usam `label` com `for` explícito os cinco campos do produto (`for="input-name"` L135, `for="input-sku"` L140, `for="input-category"` L145, `for="input-price"` L150 e `for="input-stock"` L155), a quantidade da movimentação (`for="move-quantity"`, L177), a senha do primeiro acesso (`for="pa-senha"`, L34), a nova senha do perfil (`for="senha-nova"`, L94) e a nova senha da redefinição (`for="redef-senha"`, L215); o `.caixa-busca` envolve o campo de busca (L75).
- `autocomplete` nos campos de acesso: `username`, `current-password`, `new-password` e `name` (6.5 a 6.9); `autocomplete="off"` no cadastro de usuário (L105, L106).
- `title="Voltar aos dados iniciais"` em `#reset-btn` (L61).
- Os diálogos são abertos com `showModal()` (`openProduct`, `openMovement`, `removeProduct` e `abrirRedefinirSenha`).

Ausências observáveis (sem juízo adicional):

- Os botões `.navegacao__link` (L48–L52), `#reset-btn` e `#add-btn` (L61), `.botao-texto` (L71), `#export-btn` (L74) e `#move-btn` (L79) não têm atributo `type`; como não estão dentro de um `form`, não submetem nada. `#logout-btn` (L57), os botões dos diálogos e os das tabelas geradas têm `type` explícito.
- A aba ativa não recebe `aria-current` nem `aria-selected`; só a classe `navegacao__link--ativo` (`tab`, `app.js` L526).
- Os ícones tipográficos (`.caixa-busca`, L75; `.navegacao__link`, L48–L52; `.cartao-resumo__icone`, L65–L68; `.pilula`, L57; e ↻ ＋ ⇩ nos botões) estão em texto comum, sem `aria-hidden`.
- Os diálogos `#product-dialog` (L125) e `#movement-dialog` (L167) não têm `aria-label` nem `aria-labelledby`; `#remove-dialog` (L190) e `#senha-usuario-dialog` (L206) têm.
- As tabelas não usam `scope` nos `th` (L76, L79, L114, L118).
- Os campos do produto não têm texto de ajuda permanente; cada um só tem o erro associado por `aria-describedby`.

> [!NOTE]
> **Comportamento atual**
> O campo de busca tem `outline:none` no foco (`.caixa-busca input`), sem indicador substituto; o foco dos campos dos formulários só ajusta `outline-color` (`.formulario input`). Registrado como D14 (ver [css.md](css.md)).

## Conferência dos números

Comandos usados para os números citados neste arquivo (rodados no `index.html` da develop):

```bash
wc -l index.html                                                # 227 linhas
grep -oE ' id="[^"]+"' index.html | sort -u | wc -l             # 123 ids únicos
grep -c '<dialog' index.html                                    # 4 diálogos
grep -c 'data-close=' index.html                                # linhas com data-close (10 botões)
grep -oE 'data-close="[^"]+"' index.html | wc -l                # 10
grep -oE 'data-tab="[^"]+"' index.html | wc -l                  # 5
grep -oE 'novalidate' index.html | wc -l                        # 8 formulários com novalidate
node cdoc_scripts/ids_tabela.js index.html                      # tabela da seção 4 (123 linhas)
```
