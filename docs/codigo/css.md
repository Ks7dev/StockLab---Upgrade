# CSS (`styles.css`)

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

Voltar ao [README](README.md).

O `styles.css` tem 62 linhas e 14 327 bytes. A **L1 é o CSS original da v1.4, minificado**: o primeiro `:root` (seção 2), todas as regras do painel (sidebar, topbar, cartões, tabelas, diálogos, toast) e os dois `@media` originais. As **L2 a L62 são blocos acrescentados por issue**, cada um depois de um comentário `/* Issue ... */`:

| Linhas | Comentário | O que acrescenta |
|---|---|---|
| L2–L6 | `/* Issue #1 ...` (L2) | saldo e erro por campo no diálogo de movimentação: `.form-grid .field`, `.form-hint`, `.field-error`, `.form-grid input[aria-invalid="true"]` |
| L7–L8 | `/* Issue #1 (revisão) ...` (L7) | `.load-error`, o aviso de quando o `regras.js` não carrega |
| L9–L12 | `/* Issue #2 ...` (L9) | fonte responsiva dos números dos cartões, com `@supports (width:1cqw)` (L12) |
| L13–L16 | `/* Issue #3 ...` (L13) | `.form-alert`, `.button:disabled` e `.button.primary:disabled:hover` |
| L17–L24 | `/* Issue #4 ...` (L17) | 2º `:root` com as 3 variáveis âmbar (L18), `.dialog-text`, `.form-warning`, `.button.danger`, foco visível dos diálogos, fundo novo de `.form-alert` |
| L25–L27 | `/* Issue #5 ...` (L25) | `.state-badge.neutral` e `.removed-detail` |
| L28–L47 | `/* Issue #30 - login, primeiro acesso e usuário na barra superior ...` (L28) | `[hidden]`, tela de entrada, chip do usuário, `.muted-cell`, `#page-title:focus` e um `@media(max-width:700px)` (L47) |
| L48–L59 | `/* Issue #30 - aba Perfil e acesso */` (L48) | painéis, grade e formulários da aba Perfil, matriz de permissões e dois `@media` (L58, L59) |
| L60–L62 | `/* Issue #23 - diálogo de produto ... */` (L60) | `.form-grid .field select` (L61) e `.form-grid select[aria-invalid="true"]` (L62): a categoria, agora dentro de `.field`, mantém a fonte de antes, e o erro por campo também vale para o `<select>` |

Como a L1 concentra quase tudo, as referências deste documento usam o **seletor** e, quando ajuda, a linha no formato `#page-title:focus` (`styles.css` L46). Referências a `app.js` e `index.html` usam número de linha.

## 1. Visão geral

- Arquivo único (`index.html` L8, com `<link rel="stylesheet" href="styles.css">`), escrito à mão, sem pré-processador, sem `@import` e sem framework. A L1 continua minificada; as demais linhas estão legíveis, uma regra por linha.
- Apenas tema claro. Não há `@media (prefers-color-scheme: dark)` e o HTML declara `<meta name="color-scheme" content="light">` (`index.html` L6).
- Não há `@font-face` nem `<link>` de fonte: `Inter` só é usada se estiver instalada no sistema; senão cai na lista de reserva (ver seção 4).
- As regras são por classe ou por tag. **A exceção é um único seletor por id:** `#page-title:focus` (`styles.css` L46), que tira o contorno do título quando ele recebe foco programático depois do login (ver seção 7 e 9.4).
- Há cinco blocos `@media`, todos `max-width`, em duas larguras: `@media(max-width:1050px)` na L1 e na L58, e `@media(max-width:700px)` na L1, na L47 e na L59. Nenhuma consulta `min-width` (seção 8).
- Há um `@supports (width:1cqw)` (`styles.css` L12) para a fonte dos números dos cartões (seção 6.4).
- O atributo `hidden` esconde sempre: `[hidden]{display:none!important}` (`styles.css` L29). A classe `.hidden` faz o mesmo (`display:none!important`, L1). Ver seção 7.
- Ordem das regras na L1: `:root` → `*` → `body` → layout/sidebar → topbar → hero e botões → cartões de métrica e painéis → listas, tabelas e filtros → `.hidden` → aba Sobre (`.info-panel`) → `footer` → diálogo → `.toast` → `.empty` → `@media(max-width:1050px)` → `@media(max-width:700px)`. Depois vêm os blocos por issue, na ordem da tabela acima.
- Não há `transition`, `animation` nem `@keyframes` (seção 7).

## 2. Variáveis `:root`

Estão declaradas **15 variáveis**: 12 no `:root` da L1 e 3 no segundo `:root`, na L18 (issue #4). Não existem variáveis de tipografia, espaçamento, raio ou breakpoint.

| Variável | Valor | Declarada em | Usos | Usada em |
|---|---|---|---|---|
| `--navy` | `#0d1730` | L1 | 1 | `.sidebar` (fundo) |
| `--navy2` | `#142240` | L1 | 1 | `.nav-link:hover, .nav-link.active` (fundo) |
| `--violet` | `#6459db` | L1 | 4 | `.button.primary` (fundo, L1), `.button.primary:disabled:hover` (L16), `.dialog .button:focus-visible` (L23, anel de foco) e `.perm-table input[type="checkbox"]` (L56, `accent-color`) |
| `--purple` | `#e9e7fd` | L1 | 0 | **sem uso** |
| `--bg` | `#f5f7fb` | L1 | 1 | `body` (fundo) |
| `--line` | `#e7eaf1` | L1 | 8 | bordas: `.topbar`, `.stat-card,.panel`, `.item-row`, `.table-footer`, `.info-grid div`, `.dialog-actions`, `.button.ghost` (todas na L1) e `.login-card` (L31) |
| `--text` | `#17223b` | L1 | 5 | `body` (cor), `.searchbox input`, `.dialog` (L1), `.dialog-text` (L19) e `.login-brand strong` (L33) |
| `--muted` | `#7a8499` | L1 | 7 | `.hero p, .panel-head p, .info-panel p` (L1), `.form-hint` (L4), `.login-brand small` (L34), `.login-sub` (L36), `.login-nota` (L39), `.user-info small` (L44) e `.muted-cell` (L45) |
| `--white` | `#fff` | L1 | 0 | **sem uso** (o CSS usa `white` e `#fff` literais) |
| `--green` | `#167e59` | L1 | 0 | **sem uso** |
| `--red` | `#be4a42` | L1 | 10 | `.field-error` (L5), `.form-grid input[aria-invalid="true"]` (L6, borda e contorno), `.load-error` (L8, cor e borda inferior), `.form-alert` (L14, borda e cor), `.button.danger` (L21, fundo) e `.form-grid select[aria-invalid="true"]` (L62, borda e contorno) |
| `--shadow` | `0 7px 24px rgba(24,37,68,.045)` | L1 | 2 | `.stat-card,.panel` (L1) e `.login-card` (L31), em `box-shadow` |
| `--amber` | `#8a5a12` | L18 | 1 | `.form-warning` (texto, L20); 5,51:1 sobre `--amber-bg` |
| `--amber-bg` | `#fff6e5` | L18 | 1 | `.form-warning` (fundo, L20) |
| `--amber-line` | `#e6b765` | L18 | 1 | `.form-warning` (borda, L20) |

Total de usos de `var(...)`: 42 (conferido por comando, ver "Conferência dos números").

> [!NOTE]
> **Sem uso: `--purple`, `--white` e `--green`.** Estas três variáveis são declaradas e nunca referenciadas por `var(...)` (`styles.css` L1). Fazem parte do item D14. Não alteram a renderização; apenas indicam um sistema de variáveis incompleto, em que a maioria das cores é literal (seção 3). **`--red` não é variável sem uso**: aparece 10 vezes em `var(--red)` (tabela acima).

## 3. Paleta

A maior parte das cores está escrita como literal hexadecimal dentro das regras, fora das variáveis da seção 2. As tabelas agrupam os valores por papel, com o seletor onde aparecem.

### 3.1 Base e escuros (sidebar)

| Cor | Seletor |
|---|---|
| `#0d1730` (`--navy`) | `.sidebar` |
| `#142240` (`--navy2`) | `.nav-link:hover`, `.nav-link.active` |
| `#13213d` | `.sidebar-bottom` (fundo) |
| `#243453` | `.sidebar-bottom` (borda) |
| `#dfe8ff` | `.sidebar` (texto) |
| `#a9b8d2` | `.nav-link` (texto) |
| `#7587a9` | `.nav-caption, .label-overline` |
| `#94a4c3` | `.brand small, .sidebar-bottom small` |
| `#dce7fc` | `.sidebar-bottom strong` |
| `#b1aafa` | `.brand-dot` |

### 3.2 Marca (violeta)

| Cor | Seletor |
|---|---|
| `#6459db` (`--violet`) | `.button.primary` |
| `#5145c6` | `.button.primary:hover` |
| `#7567ff` | `.brand-icon` (fundo) |
| `#837afb` | `.nav-link.active` (barra interna `inset 3px 0`) |
| `#625bd0` | `.eyebrow` |
| `#625bd3` | `.text-button, .link-action` |
| `#655cd1` | `.table-actions button` |
| `#eae8fd` / `#6758ca` | `.avatar` (fundo / texto); o `.avatar` também é o círculo do `.user-chip` (seção 6.13) |
| `#f1efff` / `#7065de` | `.stat-icon` (fundo / texto) |
| `#eeefff` / `#7369d7` | `.tag.blue` (fundo / texto) |
| `#f6f4ff`, `#6d65a0`, `#857cec` | `.note` (fundo, texto, borda esquerda) |
| `#8275dd` | `.form-grid input, .form-grid select` (`outline-color`) |

### 3.3 Sucesso (verde)

| Cor | Seletor |
|---|---|
| `#e9f6f0` / `#168257` | `.demo` (fundo / texto) |
| `#eaf9f1` / `#147a54` | `.state-badge.good` |
| `#ecf9f3` / `#258969` | `.movement-type` (entrada) |
| `#37cc9a`, `#235043` | `.mini-pulse` (ponto e halo) |

### 3.4 Alerta (âmbar)

| Cor | Seletor |
|---|---|
| `#fff4e5` / `#c88521` | `.stat-icon.warn` |
| `#fff3e6` / `#bb7b28` | `.qty-tag` |
| `#fff3e1` / `#bd7c25` | `.state-badge.low` |
| `#fff3eb` / `#bd7951` | `.movement-type.saida` |
| `--amber-bg` / `--amber` | `.form-warning` (`styles.css` L20): aviso de movimentações no diálogo de exclusão, `#storage-alert` e `#login-aviso`; borda `--amber-line` |

> [!NOTE]
> **Atualizado na v1.5 (issue #4).** Os âmbares antigos não servem para texto pequeno: `#bb7b28` sobre `#fff3e6` (`.qty-tag`) mede cerca de 3,2:1 e `#bd7c25` sobre `#fff3e1` (`.state-badge.low`) cerca de 3,15:1, abaixo dos 4,5:1 do AA para 13px. Por isso o aviso usa tokens novos (`#8a5a12` sobre `#fff6e5` = 5,51:1). Os âmbares antigos não foram alterados.

### 3.5 Erro (vermelho)

| Cor | Seletor |
|---|---|
| `#fff0ee` / `#c14440` | `.state-badge.zero` (fundo / texto) |
| `#c75c59` | `.table-actions button.danger` |
| `--red` `#be4a42` | `.button.danger` (fundo, `styles.css` L21; texto branco 4,94:1); hover `#a63e37` (branco 6,24:1) |
| `--red` sobre `#fff7f6` | `.form-alert` (`styles.css` L14 e L24) |
| `--red` | `.field-error` (`styles.css` L5), borda e contorno de `.form-grid input[aria-invalid="true"]` (`styles.css` L6) e `.load-error` (`styles.css` L8) |

### 3.6 Cinzas de texto

| Cor | Seletor |
|---|---|
| `#26304a` | `td strong` |
| `#424e65` | `.breadcrumbs strong` |
| `#525e72` | `.form-grid label` |
| `#59637a` | `.button.ghost` |
| `#5b6577` | `td`, `.removed-detail` |
| `#607086` | `.filters select` |
| `#6c7585` | `.close-btn` |
| `#727d92` | `.stat-heading` |
| `#8791a3` | `th` |
| `#929bac` | `.breadcrumbs` |
| `#9aa3b3` | `.stat-caption`, `.empty` |
| `#9aa5b5` | `.table-footer` |
| `#9ca4b1` | `.info-grid b` |
| `#9fa8b9` | `.searchbox span` |
| `#a0a6b2` | `.item-sub` |
| `#a7afbb` | `td small` |
| `#b0b7c3` | `footer` |
| `#c6ccd7` | `.breadcrumbs span` |
| `--muted` | textos de apoio do login, do chip do usuário e de `.muted-cell` (seção 2) |

### 3.7 Superfícies e bordas

| Cor | Seletor |
|---|---|
| `#fff` / `white` | `.stat-card,.panel`, `.topbar`, `.button.ghost`, `.filters select`, `.form-grid input/select`, `.login-card` (`styles.css` L31), `.usuarios-acoes select` (`styles.css` L57) |
| `#fafbfe` | `th` |
| `#f8f9fe` | `.button.ghost:hover` |
| `#f2f3f8` | `.close-btn` |
| `#eff1f5` | `td` (borda superior) |
| `#e3e6ee` | `.searchbox`, `.filters select` (borda) |
| `#dfe4ec` | `.form-grid input, .form-grid select`, `.usuarios-acoes select` (borda) |
| `#172b44` | `.toast` (fundo) |

### 3.8 Sombras e overlay

| Valor | Seletor |
|---|---|
| `0 3px 8px #655ad92a` | `.button.primary` |
| `0 25px 80px #101b3359` | `.dialog` |
| `0 12px 35px #101c3c44` | `.toast` |
| `0 3px 8px #be4a422a` | `.button.danger` (`styles.css` L21) |
| `rgba(9,18,37,.56)` | `.dialog::backdrop` |
| `var(--shadow)` | `.stat-card,.panel` e `.login-card` |

### 3.9 Estados de estoque

> **Atualizado na v1.5 (issue #5).** Além das três variantes de situação, existe a variante **neutra** `.state-badge.neutral` (`styles.css` L26; texto `#4a5468` sobre `#eef0f5`, 6,68:1), usada no histórico e no painel para "Produto removido" e "Produto não identificado", e também para o chip "Inativo" da tabela de usuários. É cinza para não competir com os chips verde ("Entrada") e âmbar ("Saída") da coluna Operação.

Três variantes de `.state-badge` representam a situação do produto. A classe vem de `obterSituacao` (`regras.js`) e é aplicada por `renderProducts` (`app.js` L615).

| Situação | Classe | Condição em `obterSituacao` | Texto | Fundo / texto |
|---|---|---|---|---|
| Disponível | `good` (verde) | estoque acima do estoque mínimo do produto (padrão 5, `ESTOQUE_MINIMO_PADRAO`) | "Disponível" | `#eaf9f1` / `#147a54` (`.state-badge.good`, `styles.css` L1) |
| Estoque baixo | `low` (âmbar) | estoque de 1 a 4 | "Estoque baixo" | `#fff3e1` / `#bd7c25` (`.state-badge.low`, `styles.css` L1) |
| Sem estoque | `zero` (vermelho) | estoque igual a 0 | "Sem estoque" | `#fff0ee` / `#c14440` (`.state-badge.zero`, `styles.css` L1) |

> [!NOTE]
> **Comportamento atual** — As classes `good` e `low` também são reutilizadas na tabela de movimentações para representar o tipo: `state-badge good` para "Entrada" e `state-badge low` (âmbar) para "Saída" (`linhaMovimentoTabela`, `app.js` L552). Ou seja, a cor âmbar significa "estoque baixo" na aba Produtos e "saída" na aba Movimentações. Já no painel da Visão geral o tipo usa `.movement-type` (verde) e `.movement-type.saida` (laranja-claro) (`linhaMovimentoPainel`, `app.js` L543). Na tabela de usuários, `good` é "Ativo" e `neutral` é "Inativo" (`renderPerfil`, `app.js` L935).

### 3.10 Cores do login e da aba Perfil (issue #30)

Os blocos da #30 quase não trazem cor nova: usam as variáveis da seção 2.

| Seletor | Cores | Linha |
|---|---|---|
| `.login-card` | fundo `#fff`, borda `var(--line)`, sombra `var(--shadow)` | `styles.css` L31 |
| `.login-brand strong` | `var(--text)` (sobre o fundo branco do cartão; no painel o mesmo `.brand strong` é branco) | `styles.css` L33 |
| `.login-brand small` | `var(--muted)` | `styles.css` L34 |
| `.login-sub` | `var(--muted)` | `styles.css` L36 |
| `.login-nota` | `var(--muted)` | `styles.css` L39 |
| `.user-info small` | `var(--muted)` | `styles.css` L44 |
| `.muted-cell` | `var(--muted)` | `styles.css` L45 |
| `.perm-table input[type="checkbox"]` | `accent-color:var(--violet)` | `styles.css` L56 |
| `.usuarios-acoes select` | fundo `#fff`, borda `#dfe4ec` | `styles.css` L57 |

## 4. Tipografia

- Família (`body`, `styles.css` L1): `Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`. Nenhuma fonte é carregada pela página.
- Tamanho base: `body{font-size:14px}`. Botões, `select` e `input` usam `font:inherit` em `.nav-link`, `select`, `.searchbox input` e `.usuarios-acoes select` (`styles.css` L57). Os inputs de `.form-grid` e os botões `.button` não declaram `font:inherit`.

| Seletor | Tamanho | Peso | Observação |
|---|---|---|---|
| `h1` | 29px | padrão | `letter-spacing:-.75px`, `line-height:1.2` |
| `h2` | 16px | padrão | `line-height:1.3` |
| `h3` | 15px | padrão | |
| `.info-panel h2`, `.dialog-top h2` | 22px | padrão | |
| `.login-card h1` | 22px | padrão | `letter-spacing:-.4px` (`styles.css` L35) |
| `.perfil-grid h3` | 14px | padrão | `margin:0` (`styles.css` L51) |
| `.brand strong` | 21px | padrão | `letter-spacing:-.65px` |
| `.brand-icon` | 26px | 800 | `letter-spacing:-2px` |
| `.nav-link` | herda 14px | 600 | |
| `.nav-link span` | 21px | | ícone do menu |
| `.nav-caption`, `.label-overline` | 10px | 800 | `letter-spacing:1.3px` |
| `.eyebrow` | 10px | 800 | `letter-spacing:1.5px` |
| `.breadcrumbs` | 13px | | |
| `.avatar` | 12px | 800 | |
| `.user-info strong` | 12px | | `max-width:180px`, com reticências (`styles.css` L43) |
| `.user-info small` | 11px | | `styles.css` L44 |
| `.pill` | 11px | 700 | |
| `.button` | 12px | 700 | |
| `.stat-heading` | 12px | 600 | |
| `.stat-number` | 28px (v1.5: responsivo, de 16px a 28px; ver 6.4) | 800 | `letter-spacing:-.8px`, `overflow-wrap:anywhere` |
| `.stat-caption` | 11px | | |
| `.panel-head p` | 12px | | |
| `.tag` | 10px | 700 | |
| `.item-name` | 13px | 700 | |
| `.item-sub` | 11px | | |
| `.qty-tag`, `.state-badge` | 11px | 700 | |
| `.text-button`, `.link-action` | 12px | 700 | |
| `th` | 11px | 800 | `text-transform:uppercase`, `letter-spacing:.4px` |
| `td`, `td strong` | 12px | | |
| `td small` | 11px | | |
| `.table-actions button` | 12px | 700 | |
| `.table-footer` | 11px | | |
| `.info-grid b` | 11px | | |
| `.info-grid span` | 12px | 700 | |
| `.note` | 12px | | `line-height:1.5` |
| `.form-grid label` | 12px | 700 | |
| `.form-hint` | 12px | padrão | `styles.css` L4 |
| `.field-error` | 12px | 600 | `styles.css` L5 |
| `.form-alert` | 13px | 700 | `styles.css` L14 |
| `.form-warning` | 13px | 600 | `styles.css` L20 |
| `.load-error` | 13px | 700 | `styles.css` L8 |
| `.dialog-text` | 14px | | `line-height:1.55` (`styles.css` L19) |
| `.login-sub` | herda 14px | | `line-height:1.55` (`styles.css` L36) |
| `.login-nota` | 12px | | `line-height:1.5` (`styles.css` L39) |
| `.usuarios-acoes select` | 12px | | `styles.css` L57 |
| `.toast`, `.empty` | 12px | | |
| `footer` | 10px | | |

## 5. Layout

Em telas largas (acima de 1050px) o layout é um `flex` horizontal (`.layout`, `styles.css` L1: `display:flex;min-height:100vh`). A sidebar tem largura fixa e a página ocupa o restante. A tela de entrada é outro layout, independente: um `grid` que centraliza o cartão (`.login-screen`, `styles.css` L30).

```mermaid
flowchart LR
    subgraph LY["layout flex, min-height 100vh"]
        direction LR
        SB["sidebar 254px"]
        subgraph PG["page flex 1, min-width 0"]
            direction TB
            TOP["topbar 74px"]
            MN["main max 1590px, centralizado"]
            TOP --> MN
        end
        SB --> PG
    end
```

| Elemento | Regra (`styles.css`) |
|---|---|
| `.sidebar` | `width:254px; flex:0 0 254px; display:flex; flex-direction:column; padding:30px 15px 22px; min-height:100vh` |
| `.page` | `flex:1; min-width:0` |
| `.topbar` | `height:74px; padding:0 38px; border-bottom:1px solid var(--line)`; flex com `justify-content:space-between` |
| `.main` | `padding:36px 40px 20px; max-width:1590px; margin:auto` |
| `.hero` | flex, `justify-content:space-between`, `gap:20px`, `margin-bottom:27px` |
| `.stat-grid` | `grid-template-columns:repeat(4,minmax(0,1fr)); gap:18px; margin-bottom:23px` |
| `.two-cols` | `grid-template-columns:1fr 1fr; gap:20px` |
| `.form-grid` | `grid-template-columns:1fr 1fr; gap:15px`; `.form-grid .full` ocupa `1/-1` |
| `.info-grid` | `grid-template-columns:1fr 1fr; gap:13px; margin:22px 0 25px` |
| `.info-panel` | `padding:30px; max-width:850px` |
| `.dialog` | `max-width:530px; width:calc(100% - 36px)` |
| `.login-screen` | min-height:100vh; display:grid; place-items:center; padding:32px 16px (`styles.css` L30) |
| `.login-card` | width:100%; max-width:420px; padding:30px 28px; border-radius:16px (`styles.css` L31) |
| `.perfil-grid` | display:grid; align-items:start; grid-template-columns:1fr 1fr; gap:28px; padding:0 24px 24px (`styles.css` L50) |
| `.perfil-form` | padding:0 24px 20px (`styles.css` L52) |
| `.tab-content .panel+.panel` | margin-top:20px (`styles.css` L49) |

Dimensões e espaçamentos relevantes: `.brand-icon` 43 x 43 px com raio 13px; `.nav-link` com `padding:14px 15px`, raio 10px, `gap:14px`; `.stat-card` com `padding:24px 22px` e raio 14px; `.panel` com raio 14px; `.panel-head` com `padding:24px 24px 18px`; `th` com `padding:14px 22px` e `td` com `padding:17px 22px`; `.toast` com `position:fixed; bottom:25px; right:27px; z-index:5`.

## 6. Componentes

A coluna "Gerado por" indica se a classe vem do HTML estático (`index.html`) ou é montada por `app.js`.

### 6.1 Sidebar e navegação

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.sidebar`, `.brand`, `.brand-icon`, `.brand-dot`, `.brand strong`, `.brand small` | Coluna escura com a marca "S." | HTML: `.sidebar` (`index.html` L44) e `.brand` (`index.html` L45) |
| `.nav-caption` | Rótulo caixa-alta "ESPAÇO DE TRABALHO" | HTML (`index.html` L46) |
| `.navigation`, `.nav-link`, `.nav-link span` | Lista vertical de cinco botões transparentes com ícone | HTML: `.navigation` (`index.html` L47) e `.nav-link` (`index.html` L48–L52) |
| `.nav-link.active` | Item atual: fundo `--navy2`, texto branco, barra violeta interna | HTML inicial em "Visão geral" (`.nav-link` em `index.html` L48); alternada por `tab` (`app.js` L526) |
| `.sidebar-bottom`, `.mini-pulse` | Cartão "Ambiente local" com ponto verde | HTML (`index.html` L54) |

### 6.2 Topbar

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.topbar`, `.breadcrumbs` (e `span`, `strong`), `.top-right` | Barra branca de 74px com trilha "Workspace / seção" | HTML (`index.html` L57); o texto de `#crumb` é trocado por `tab` (`app.js` L526) |
| `.pill`, `.demo` | Selo verde "● Demonstração" | HTML (`index.html` L57); some a 700px (seção 8) |
| `.avatar`, `.user-chip`, `.user-info` | Chip do usuário logado (seção 6.13) | HTML (`index.html` L57); texto preenchido por `aplicarPermissoes` (`app.js` L468) |
| `.button.ghost.compact` | Botão "Sair" (`#logout-btn`) | HTML (`index.html` L57) |

### 6.3 Hero e botões

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.hero`, `.eyebrow`, `h1`, `.hero p`, `.hero-actions` | Cabeçalho da página e área de botões | HTML (`index.html` L61); `#page-title` e `#page-description` são trocados por `tab` (`app.js` L526) |
| `.button` | Botão base: `inline-flex`, raio 9px, 12px, peso 700, white-space:nowrap | HTML: `.button` (`index.html` L61, L74, L79, L162 e L186) |
| `.button.primary` | Violeta com sombra; `:hover` escurece para `#5145c6` | HTML |
| `.button.ghost` | Branco com borda `--line`; `:hover` fundo `#f8f9fe` | HTML |
| `.button.compact` | Padding reduzido (10px 12px) | HTML: `.compact` (`index.html` L57, L74, L79 e L89) |
| `.button.danger` | Botão destrutivo do diálogo de exclusão: texto branco, fundo `var(--red)`, sombra vermelha suave; o `:hover` escurece para `#a63e37` (`.button.danger`, `styles.css` L21 e L22). Não confundir com `.table-actions button.danger` (link "Excluir" da tabela) | HTML: `#remove-confirm-btn` (`index.html` L201) |

### 6.4 Cartões de métrica

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.stat-grid`, `.stat-card` | Grade de 4 cartões brancos | HTML (`index.html` L64–L69) |
| `.stat-heading`, `.stat-icon`, `.stat-icon.warn` | Título com ícone quadrado; o ícone `warn` é âmbar | HTML |
| `.stat-number`, `.stat-caption` | Número grande e legenda | HTML; o texto dos `#metric-*` é preenchido por `desenharPainel` (`app.js` L570) |

**Fonte responsiva dos números dos cards (v1.5, issue #2).** Com o valor correto, o texto de `#metric-value` ("R$ 25.072,00") ficou mais largo que o valor antigo ("R$ 4.382,10") e, com `overflow-wrap:anywhere` e fonte fixa de 28px, quebrava no meio do número em cards estreitos (1280, 1100, 701, 390 e 360 px). As regras acrescentadas na L10 a L12 são:

```css
.stat-number{font-size:clamp(20px,1.9vw,28px)}
.stat-card{container-type:inline-size}
@supports (width:1cqw){.stat-number{font-size:clamp(16px,12.5cqw,28px)}}
```

- **Regra principal (container query):** o card é um contêiner de tamanho em linha (`.stat-card`, `styles.css` L11) e a fonte do número acompanha a largura do card (`12.5cqw`, dentro do `@supports (width:1cqw)` da L12), limitada entre 16px (mínimo de legibilidade) e 28px. A fonte é a mesma nos 4 cards, porque todos têm a mesma largura.
- **Fallback:** se o navegador não suporta unidades `cqw` (`@supports (width:1cqw)` falso), vale `.stat-number` da L10, `clamp(20px,1.9vw,28px)`, que acompanha a largura da janela e nunca fica abaixo de 20px. Navegadores com suporte a container queries: Chrome/Edge 105+, Firefox 110+, Safari 16+.
- **Precedência:** as regras vêm depois da base (`.stat-number{font-size:28px}`) e do `@media(max-width:700px)` da L1 (`24px`), com a mesma especificidade, e por isso as substituem em todas as larguras; os 24px do breakpoint de 700px deixam de valer.
- **Medição (Chromium, valor R$ 25.072,00):** antes, quebrava em 2 linhas a 1280, 1100, 701, 390 e 360 px; depois, fica em linha única em 1440, 1280, 1100, 800, 701, 390 e 360 px (fonte de 27,1 / 22,1 / 16,5 / 27,4 / 21,3 / 18,1 / 16,3 px). Cobertura: `test/e2e/valor.e2e.test.js` (EV13).
- **Limite:** o tamanho depende da largura do card, não do tamanho do texto; valores a partir de cerca de R$ 100 milhões ainda quebram em várias linhas (sem estourar o card nem criar rolagem horizontal). O mesmo tamanho vale para os outros três números (8, 61 e 4), que ficam menores que os 28px da v1.4 em larguras intermediárias.

### 6.5 Painéis e listas da Visão geral

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.two-cols`, `.panel`, `.panel-head`, `.panel-head p` | Duas colunas de painéis com cabeçalho | HTML: `.panel-head` (`index.html` L70–L71) |
| `.tag`, `.tag.blue` | Etiqueta "Acompanhamento" | HTML: `.tag` (`index.html` L70) |
| `.text-button` | Botão em forma de link "Ver todas →" | HTML (`index.html` L71) |
| `.low-list`, `.movement-list` | Contêineres das listas (padding 0 24px 18px) | HTML, vazios: `.low-list` (`index.html` L70) e `.movement-list` (`index.html` L71) |
| `.item-row`, `.item-name`, `.item-sub` | Linha de item com borda superior | JS: `desenharPainel` (`app.js` L570) e `linhaMovimentoPainel` (`app.js` L543) |
| `.qty-tag` | Etiqueta âmbar "N unidade(s)" | JS: `desenharPainel` (`app.js` L570) |
| `.movement-meta`, `.movement-type`, `.movement-type.saida` | Ícone de tipo (verde para entrada, laranja-claro para saída) | JS: `linhaMovimentoPainel` (`app.js` L543) |
| `.empty` | Texto cinza de lista vazia | JS: `desenharPainel` (`app.js` L570) |

### 6.6 Filtros

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.filters` | Barra flex com gap:12px | HTML (`index.html` L75) |
| `.searchbox` (e `span`, `input`) | Caixa de busca com ícone, max-width:430px, input de 40px de altura | HTML (`index.html` L75) |
| `.filters select`, `select` | Filtro de categoria, mínimo 42px de altura | HTML (`index.html` L75) |

### 6.7 Tabelas, selos e ações de linha

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.table-wrap`, `table`, `th`, `td`, `td strong`, `td small` | Tabela com cabeçalho cinza em caixa-alta; `td` com white-space:nowrap | HTML: `#product-table` (`index.html` L76), `#movement-table` (`index.html` L79), `#usuarios-tabela` (`index.html` L114) e `#permissoes-tabela` (`index.html` L118); linhas montadas por `renderProducts` (`app.js` L615), `linhaMovimentoTabela` (`app.js` L552) e `renderPerfil` (`app.js` L935) |
| `.state-badge` + `good` / `low` / `zero` | Selo de situação (seção 3.9) | JS: `renderProducts` (`app.js` L615, situação), `linhaMovimentoTabela` (`app.js` L552, tipo de movimentação) |
| `.state-badge.neutral` (issue #5) | Chip cinza neutro (`#4a5468` sobre `#eef0f5`, 6,68:1) para "Produto removido" e "Produto não identificado" e, na #30, para "Inativo" | JS: `linhaMovimentoTabela` (`app.js` L552), `linhaMovimentoPainel` (`app.js` L543) e `renderPerfil` (`app.js` L935) |
| `.removed-detail` (issue #5) | Cor `#5b6577` (5,88:1 sobre branco) para o detalhe "id N" / "nome registrado: ...". Classe própria porque o `td small` herdado (`#a7afbb`, 2,21:1) não passa no AA; `.removed-detail` (0,1,0) vence `td small` (0,0,2). No histórico é um `<small>` abaixo do chip; no painel, um `<span>` dentro de `.item-sub` | JS: `linhaMovimentoTabela` (`app.js` L552) e `linhaMovimentoPainel` (`app.js` L543) |
| `.table-actions`, `.table-actions button`, `.table-actions button.danger` | Botões "Editar" e "Excluir" sem borda (o segundo, vermelho); na tabela de usuários, "Ativar/Desativar" e "Redefinir senha" | JS: `renderProducts` (`app.js` L615) e `renderPerfil` (`app.js` L935) |
| `.muted-cell` (`styles.css` L45) | Traço `—` em `var(--muted)` quando a linha de produto não tem ação permitida | JS: `renderProducts` (`app.js` L615) |
| `.table-footer` | Rodapé com resumo e texto fixo | HTML (`index.html` L77); `#table-summary` preenchido por `renderProducts` (`app.js` L615) |

Observação: a linha de "nenhum resultado" usa estilo inline, sem classe (`renderProducts`, `app.js` L615: `style="text-align:center;padding:35px"`); a de movimentações não tem classe nem estilo (`renderMovements`, `app.js` L638).

### 6.8 Aba Sobre

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.info-panel`, `.label-overline` | Cartão largo (850px) com sobrelinha | HTML (`index.html` L80) |
| `.info-grid` (e `div`, `b`, `span`) | Grade 2 x 2 de fichas com borda | HTML (`index.html` L80) |
| `.note` | Bloco de destaque lilás com borda esquerda | HTML (`index.html` L80) |
| `footer` | Rodapé centralizado, 10px, cinza claro | HTML (`index.html` L121) |

### 6.9 Diálogos

Os quatro diálogos (`index.html` L125, L167, L190 e L206) usam a mesma base `.dialog`.

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.dialog` | Modal de até 530px, raio 17px, sem padding nem borda, sombra forte | HTML (`index.html` L125, L167, L190 e L206) |
| `.dialog::backdrop` | Fundo `rgba(9,18,37,.56)` | gerado pelo navegador ao chamar `showModal()` (`openProduct`, `app.js` L698) |
| `.dialog-inner`, `.dialog-top`, `.close-btn`, `.dialog-actions` | Corpo, topo, botão de fechar e rodapé de ações | HTML |
| `.form-grid`, `.form-grid label`, `.form-grid input`, `.form-grid select`, `.form-grid .full` | Grade 2 colunas de campos; inputs com 44px de altura | HTML |
| `.form-grid .field` (`styles.css` L3) | Campo em coluna (`display:flex; flex-direction:column; gap:8px`) com label, input e mensagem de erro; usado em Nome, SKU, Categoria, Preço, Quantidade, senhas | HTML: `.field` (`index.html` L34, L94, L134, L139, L144, L149, L154, L176 e L215) |
| `.form-hint` (`styles.css` L4) | Texto auxiliar de 12px na cor `var(--muted)`; usado em `#move-balance` e nas dicas de senha e de usuário | HTML: `.form-hint` (`index.html` L34, L96, L108, L181 e L217) |
| `.field-error` (`styles.css` L5) | Mensagem de erro de 12px, peso 600, cor `var(--red)` | HTML (`index.html` L88, L97, L137, L142, L147, L152, L157, L179, L218) |
| `.form-grid input[aria-invalid="true"]` (`styles.css` L6) | Borda e contorno em `var(--red)` no campo com erro | JS: `marcarInvalido` (`app.js` L989) define `aria-invalid` e `limparErros` (`app.js` L982) o remove |
| `.form-grid .field select` (`styles.css` L61, issue #23) | Fonte do `<select>` de categoria: 12px, peso 700. A categoria saiu de dentro do `<label>` (agora `div.field` com `label for`) e a regra mantém a fonte de antes (comentário `/* Issue #23 ... */` na L60) | HTML: `#input-category` (`index.html` L146) |
| `.form-grid select[aria-invalid="true"]` (`styles.css` L62, issue #23) | Borda e contorno em `var(--red)` no `<select>` com erro (a regra da L6 só vale para `input`) | JS: `mostrarErrosProduto` (`app.js` L658) define `aria-invalid` e `limparErroProduto` (`app.js` L646) o remove |

**Diálogo de produto (issue #3).** Blocos da L13 a L16 de `styles.css`, depois do comentário "Issue #3":

```css
.form-alert{margin:0 0 20px;padding:12px 14px;border:1px solid var(--red);border-radius:8px;background:#fff0ee;color:var(--red);font-size:13px;font-weight:700;line-height:1.45}
.button:disabled{opacity:.5;cursor:not-allowed;box-shadow:none}
.button.primary:disabled:hover{background:var(--violet)}
```

| Seletor | Papel visual | Gerado por |
|---|---|---|
| `.form-alert` (`styles.css` L14) | Alerta do topo do diálogo ("Produto não encontrado; ..."): borda `var(--red)`, fundo `#fff0ee` (depois `#fff7f6`, L24), texto `var(--red)` em 13px e peso 700, raio 8px. Não define `display`, então o atributo `hidden` funciona. Na #30 também marca os erros de formulário do login, do primeiro acesso e do novo usuário (`index.html` L24, L36, L111) | HTML (`index.html` L131); JS: `mostrarProdutoNaoEncontrado` (`app.js` L671), `resetProductDialog` (`app.js` L686) |
| `.button:disabled` (`styles.css` L15) | Botão desabilitado: opacidade .5, cursor `not-allowed`, sem sombra. Vale para todos os `.button` | JS: `mostrarErrosProduto` (`app.js` L658) desabilita `#product-save-btn` quando o preço tem erro; `limparErroProduto` (`app.js` L646) reabilita; `comTrava` (`app.js` L971) e `entrarComSenha` (`app.js` L1495) desabilitam o botão de envio durante o cálculo do hash |
| `.button.primary:disabled:hover` (`styles.css` L16) | Mantém o fundo `var(--violet)` no hover do botão primário desabilitado (sem o `#5145c6` do hover normal) | navegador |

O erro por campo do diálogo (Nome, SKU, Categoria, Preço e Quantidade) quase não tem CSS novo: cada campo fica em `div.field` e reaproveita `.form-grid .field`, `.field-error` e `.form-grid input[aria-invalid="true"]` da issue #1. As duas regras novas são da issue #23 (L61 e L62, tabela acima): a fonte da categoria dentro de `.field` e a borda vermelha no `<select>`. O botão "Fechar" e `#product-fields` são escondidos com a classe `.hidden` (`display:none!important`), pois `.button` e `.form-grid` definem `display`. Desde a #30 o atributo `hidden` também esconde esses elementos (`[hidden]`, `styles.css` L29), mas o código dos diálogos continua usando a classe.

**Diálogo de exclusão (issue #4).** Bloco da L17 a L24 de `styles.css`, depois do comentário "Issue #4":

```css
:root{--amber:#8a5a12;--amber-bg:#fff6e5;--amber-line:#e6b765}
.dialog-text{margin:0 0 20px;font-size:14px;line-height:1.55;color:var(--text);overflow-wrap:anywhere}
.form-warning{margin:0 0 20px;padding:12px 14px;border:1px solid var(--amber-line);border-left-width:4px;border-radius:8px;background:var(--amber-bg);color:var(--amber);font-size:13px;font-weight:600;line-height:1.45}
.button.danger{color:#fff;background:var(--red);box-shadow:0 3px 8px #be4a422a}
.button.danger:hover{background:#a63e37}
.dialog .button:focus-visible,.dialog .close-btn:focus-visible{outline:3px solid var(--violet);outline-offset:2px}
.form-alert{background:#fff7f6}
```

| Seletor | Papel visual | Gerado por |
|---|---|---|
| `.dialog-text` (`styles.css` L19) | Descrição do diálogo de exclusão e da redefinição de senha: 14px, `var(--text)` (15,8:1 sobre branco), `overflow-wrap:anywhere` (nome longo sem espaços não estoura a 390px). Não define `display`, então `hidden` funciona | HTML: `.dialog-text` (`index.html` L196 e L212) |
| `.form-warning` (`styles.css` L20) | Aviso: caixa âmbar (`--amber-bg`, texto `--amber`, borda `--amber-line` com 4px à esquerda), 13px, peso 600. A borda é decorativa; o texto carrega a informação. Não define `display`. Aparece em `#remove-warning`, `#storage-alert`, `#sku-alert` (SKU repetido nos dados antigos) e `#login-aviso` (L17) | HTML: `.form-warning` (`index.html` L17, L59, L60 e L197); JS: `removeProduct` (`app.js` L793) |
| `.dialog .button:focus-visible`, `.dialog .close-btn:focus-visible` (`styles.css` L23) | Anel de foco de teclado de 3px `var(--violet)` (5,26:1 sobre branco) a 2px do botão, em todos os diálogos; o mouse não dispara | navegador |
| `.form-alert` (`styles.css` L24, ajuste) | O fundo passou de `#fff0ee` para `#fff7f6`; o texto continua `var(--red)`. O contraste subiu de 4,46:1 (abaixo do AA) para 4,68:1. Vale para todos os `.form-alert` | HTML |

O botão "Fechar" do diálogo de exclusão e os botões "Cancelar" e "Excluir produto" no estado "não encontrado" usam `.hidden`, pelo mesmo motivo do diálogo de produto.

O `dialog` não declara `display`: abrir e fechar dependem do comportamento padrão do navegador (`showModal()` e `close()`).

### 6.10 Toast

| Seletores | Papel visual | Gerado por |
|---|---|---|
| `.toast` | `display:none`, fixo no canto inferior direito, fundo `#172b44`, z-index:5 | HTML: `#toast` (`index.html` L62), com `role="status"` e `aria-live="polite"` |
| `.toast.visible` | `display:block` | classe adicionada por `notify` (`app.js` L492) e removida após 3500 ms |

### 6.11 Estado vazio

`.empty` (12px, `#9aa3b3`, `padding:24px 0`) aparece em `desenharPainel` (`app.js` L570): "Nenhum produto em atenção neste momento." e "Ainda não há movimentações registradas.". Não há uso estático no HTML.

### 6.12 Tela de entrada (issue #30)

Bloco da L28 a L47 de `styles.css`. A tela de entrada (`#login-screen`, `index.html` L14) é um `grid` que centraliza um cartão; `[hidden]` (`styles.css` L29) a esconde enquanto o painel está aberto.

| Seletor | Papel visual | Linha |
|---|---|---|
| `.login-screen` | min-height:100vh; display:grid; place-items:center; padding:32px 16px | `styles.css` L30 |
| `.login-card` | Cartão branco de até 420px, borda `var(--line)`, raio 16px, sombra `var(--shadow)`, `padding:30px 28px` | `styles.css` L31 |
| `.login-brand` | Marca no cartão: sem o `padding-bottom:40px` da sidebar (`padding:0 0 22px`) | `styles.css` L32 |
| `.login-brand strong` | Nome da marca em `var(--text)` (a sidebar usa branco) | `styles.css` L33 |
| `.login-brand small` | Legenda da marca em `var(--muted)` (a sidebar usa azul-acinzentado) | `styles.css` L34 |
| `.login-card h1` | Título 22px, `letter-spacing:-.4px` | `styles.css` L35 |
| `.login-sub` | Texto de apoio em `var(--muted)`, `line-height:1.55` | `styles.css` L36 |
| `.login-form .form-alert` | Remove a margem do alerta dentro do formulário (`margin:0`) | `styles.css` L37 |
| `.login-form .button` | Botão de envio em largura total | `styles.css` L38 |
| `.login-nota` | Nota de segurança do rodapé do cartão, 12px, `var(--muted)` | `styles.css` L39 |
| `.login-card .form-warning` | Margem menor (`0 0 18px`) para o aviso do topo do cartão | `styles.css` L40 |

Classes do HTML da tela de entrada que reaproveitam regras existentes: `.brand`, `.brand-icon`, `.brand-dot`, `.form-grid` e `.full`, `.form-alert`, `.form-warning`, `.form-hint`, `.field` e `.button.primary`, todas dentro de `#login-screen` (`index.html` L14–L42).

### 6.13 Usuário na barra (issue #30)

| Seletor | Papel visual | Linha |
|---|---|---|
| `.user-chip` | Grupo avatar + nome + perfil: display:flex; align-items:center; gap:10px; min-width:0 | `styles.css` L41 |
| `.user-info` | Bloco de duas linhas (nome e perfil), em coluna, `line-height:1.3`, `min-width:0` | `styles.css` L42 |
| `.user-info strong` | Nome em 12px, até 180px, com reticências (`text-overflow:ellipsis`) | `styles.css` L43 |
| `.user-info small` | Perfil em 11px e `var(--muted)` | `styles.css` L44 |
| `.avatar` | Círculo de 35px com as iniciais (regra da L1, reaproveitada) | `styles.css` L1 |

O HTML do chip (`.user-chip`) fica em `index.html` L57; `aplicarPermissoes` (`app.js` L468) escreve `#user-name`, `#user-role` e as iniciais de `#user-avatar`. A 700px, `.user-info` e `.pill.demo` somem (seção 8); sobra só o avatar e o botão "Sair".

### 6.14 Aba Perfil e acesso (issue #30)

Bloco da L48 a L59 de `styles.css`.

| Seletor | Papel visual | Linha |
|---|---|---|
| `.tab-content .panel+.panel` | 20px de margem entre painéis consecutivos da aba (meu perfil, usuários, permissões) | `styles.css` L49 |
| `.perfil-grid` | Grade de 2 colunas (nome e senha), `gap:28px`, `padding:0 24px 24px`, `align-items:start`; 1 coluna a 1050px (L58) | `styles.css` L50 |
| `.perfil-grid h3` | Subtítulos "Nome de exibição" e "Trocar senha": 14px, sem margem | `styles.css` L51 |
| `.perfil-form` | Padding do formulário "Novo usuário" (`0 24px 20px`) | `styles.css` L52 |
| `.form-actions` | Linha de botões alinhada à direita (display:flex; justify-content:flex-end; gap:10px) | `styles.css` L53 |
| `.perm-table td,.perm-table th` | Centraliza as células da matriz de permissões | `styles.css` L54 |
| `.perm-table td:first-child,.perm-table th:first-child` | Primeira coluna (nome da permissão) alinhada à esquerda | `styles.css` L55 |
| `.perm-table input[type="checkbox"]` | Caixas de 18 x 18 px com `accent-color:var(--violet)` | `styles.css` L56 |
| `.usuarios-acoes select` | Select de perfil na tabela de usuários: 34px de altura, raio 8px, 12px | `styles.css` L57 |

A tabela de usuários e a matriz reaproveitam `.table-wrap`, `table`, `.state-badge` e `.table-actions` (seção 6.7).

## 7. Estados

| Estado | Seletor | Efeito | Aplicado por |
|---|---|---|---|
| hover | `.nav-link:hover` (`styles.css` L1) | fundo `--navy2`, texto `#fff` | navegador |
| hover | `.button.primary:hover` (`styles.css` L1) | fundo `#5145c6` | navegador |
| hover | `.button.ghost:hover` (`styles.css` L1) | fundo `#f8f9fe` | navegador |
| `.active` | `.nav-link.active` (`styles.css` L1) | igual ao hover, mais `box-shadow:inset 3px 0 #837afb` | `tab` (`app.js` L526, `classList.toggle('active', ...)`) |
| `.hidden` | `.hidden` (`styles.css` L1) | `display:none!important` | `tab` (`app.js` L526) nas seções `.tab-content`; as quatro abas não iniciais já vêm com a classe (`index.html` L73, L79, L80, L81); botões "Fechar" e "Cancelar" dos diálogos de produto e de exclusão |
| atributo `hidden` | `[hidden]` (`styles.css` L29) | `display:none!important`; esconde mesmo elementos que definem `display` (como `.button` e `.form-grid`) | HTML (`#login-screen`, `#layout`, painéis, avisos e erros) e JS (`aplicarPermissoes`, `app.js` L468, esconde botões por permissão) |
| `.visible` | `.toast.visible` (`styles.css` L1) | `display:block` | `notify` (`app.js` L492), remoção após 3500 ms |
| `::backdrop` | `.dialog::backdrop` (`styles.css` L1) | fundo `rgba(9,18,37,.56)` | navegador, com `showModal()` |
| foco | `.form-grid input,.form-grid select` (`styles.css` L1) | só `outline-color:#8275dd`; mantém o contorno padrão do navegador | navegador |
| foco | `.searchbox input` (`styles.css` L1) | `outline:none` | navegador |
| foco do título | `#page-title:focus` (`styles.css` L46) | `outline:none`; o título (`tabindex="-1"`, `index.html` L61) recebe foco programático depois do login e não deve mostrar contorno | `iniciarPainel` (`app.js` L1395) chama `focus()` quando `interativo` |
| foco visível | `.dialog .button:focus-visible,.dialog .close-btn:focus-visible` (`styles.css` L23) | anel de 3px `var(--violet)` com `outline-offset:2px`, nos botões e no ✕ dos quatro diálogos | navegador (só foco por teclado) |
| destrutivo | `.button.danger` (`styles.css` L21) e `.button.danger:hover` (`styles.css` L22) | botão vermelho `var(--red)`; hover `#a63e37` | HTML (`#remove-confirm-btn`) |
| desabilitado | `.button:disabled` (`styles.css` L15) | opacidade .5, cursor `not-allowed`, sem sombra; no primário (`.button.primary:disabled:hover`, `styles.css` L16), o hover não muda o fundo | JS: `mostrarErrosProduto`, `limparErroProduto`, `comTrava`, `entrarComSenha`, `criarAdministrador` |
| inválido | `.form-grid input[aria-invalid="true"]` (`styles.css` L6), `.form-grid select[aria-invalid="true"]` (`styles.css` L62) e `.field-error` (`styles.css` L5) | borda vermelha e mensagem sob o campo | JS: `marcarInvalido` (`app.js` L989) e `limparErros` (`app.js` L982) |
| ação indisponível | `.muted-cell` (`styles.css` L45) | traço `—` em `var(--muted)` | `renderProducts` (`app.js` L615), quando o perfil não pode editar nem excluir |
| variantes | `.tag.blue`, `.stat-icon.warn`, `.pill.demo`, `.state-badge.good/low/zero/neutral`, `.movement-type.saida`, `.table-actions button.danger` | cores alternativas por significado | HTML ou JS conforme seção 6 |

**`[hidden]` e `.hidden`.** Os dois fazem `display:none!important`, mas por caminhos diferentes: `.hidden` é uma classe que o JS liga e desliga (abas, botões dos diálogos); `[hidden]` é o atributo HTML que o JS e o HTML usam para telas, painéis, avisos e botões por permissão. `[hidden]` é de L29 e foi acrescentado na #30 porque `.button` e `.form-grid` definem `display` e, sem `!important`, o atributo não os esconderia (sem esta regra, `$('add-btn').hidden = true` não esconderia o `.button`).

> [!WARNING]
> **Comportamento atual / defeito conhecido — D14: Foco da busca sem indicador**
> `.searchbox input` (`styles.css` L1) tem `outline:none`, que remove o contorno de foco do campo `#search-input` (`index.html` L75) e nenhuma outra regra o substitui (o `.searchbox` não tem `:focus-within`). Efeito: quem navega pelo teclado não vê onde está o foco na busca. Completam o D14 as três variáveis sem uso da seção 2 (`--purple`, `--white` e `--green`). Sem cartão no plano v1.5. O `outline:none` de `#page-title:focus` (L46) é diferente: o título não é um controle e só recebe foco por código.

Ausências confirmadas no arquivo (por busca no `styles.css`): `:invalid`, `:required`, `:checked`, `:focus-within`, `[open]` para `dialog`, `transition`, `animation` e `@keyframes`. Existem `:hover`, `:focus` (só `#page-title:focus`), `:focus-visible` (só nos botões dos diálogos), `:disabled` (só em `.button`) e `[aria-invalid]`. Os botões e campos não têm aparência própria para estados além desses; a validação visual fica por conta do `aria-invalid` e das mensagens do JS.

## 8. Breakpoints

Há cinco blocos `@media`, todos `max-width`, em duas larguras. A faixa de 700px **acumula** as regras de 1050px (ambas valem abaixo de 700px).

| Bloco | Linha | O que muda |
|---|---|---|
| `@media(max-width:1050px)` | `styles.css` L1 | `.stat-grid` em 2 colunas, `.two-cols` em 1, `.sidebar` com 205px, `.main` com `28px 23px`, `.topbar` com `0 24px` |
| `@media(max-width:700px)` | `styles.css` L1 | layout em bloco, menu horizontal, sidebar compacta, topbar de 55px, hero em coluna, `.form-grid` em 1 coluna e demais ajustes da tabela abaixo |
| `@media(max-width:700px)` | `styles.css` L47 | `.top-right{gap:10px}`; **`.pill.demo` e `.user-info` somem** (`display:none`); `.login-card{padding:24px 18px}` |
| `@media(max-width:1050px)` | `styles.css` L58 | `.perfil-grid` em 1 coluna |
| `@media(max-width:700px)` | `styles.css` L59 | `.perfil-grid{padding:0 16px 16px}` e `.perfil-form{padding:0 16px 16px}` |

Resumo por propriedade (as duas primeiras linhas da tabela acima, mais os blocos da #30):

| Propriedade | Base (acima de 1050px) | até 1050px | até 700px |
|---|---|---|---|
| `.stat-grid` colunas | 4 | 2 | 2 (herdado), `gap:10px` |
| `.two-cols` | 2 colunas | 1 coluna | 1 coluna (herdado) |
| `.layout` | `display:flex` | `display:flex` | `display:block` |
| `.sidebar` largura | 254px (`flex:0 0 254px`) | 205px (`flex-basis:205px`) | `width:100%`, `min-height:auto`, `padding:14px` |
| `.brand` padding | `0 13px 40px` | igual | `0 5px 12px` |
| `.nav-caption`, `.sidebar-bottom` | visíveis | visíveis | `display:none` |
| `.navigation` | coluna | coluna | linha com `overflow:auto` |
| `.nav-link` | `padding:14px 15px`, 14px | igual | `padding:10px 11px`, 11px, `white-space:nowrap` |
| `.nav-link span` | 21px, `width:21px` | igual | 16px, `width:auto` |
| `.topbar` | altura 74px, `padding:0 38px` | `padding:0 24px` | altura 55px (padding 24px herdado) |
| `.top-right` | `gap:18px` | igual | `gap:10px` (`styles.css` L47) |
| `.pill.demo`, `.user-info` | visíveis | visíveis | `display:none` (`styles.css` L47) |
| `.main` padding | `36px 40px 20px` | `28px 23px` | `24px 15px` |
| `.hero` | linha | linha | coluna, `align-items:flex-start` |
| `.hero-actions` | flex, gap 10px | igual | `width:100%`, `justify-content:flex-start`; `.button` 11px |
| `.stat-card` padding | `24px 22px` | igual | `17px 14px` |
| `.stat-heading` / `.stat-number` | 12px / 28px (o número usa `clamp`, ver 6.4) | igual | 11px / 24px (o número usa `clamp`, ver 6.4) |
| `.panel-head` padding | `24px 24px 18px` | igual | `20px 16px 15px` |
| `.low-list`, `.movement-list` padding | `0 24px 18px` | igual | `0 16px 15px` |
| `.filters` | linha, `padding:3px 24px 18px` | igual | coluna, `padding:5px 16px 16px`; `select` com `width:100%` |
| `.form-grid` | 2 colunas | 2 colunas | 1 coluna; `.full` com `grid-column:auto` |
| `.login-card` padding | `30px 28px` | igual | `24px 18px` (`styles.css` L47) |
| `.perfil-grid` | 2 colunas, padding 0 24px 24px | 1 coluna (`styles.css` L58) | 1 coluna; padding 0 16px 16px (`styles.css` L59) |
| `.perfil-form` padding | `0 24px 20px` | igual | `0 16px 16px` (`styles.css` L59) |

```mermaid
flowchart LR
    A["Base: acima de 1050px"] -->|"max-width 1050px"| B["Intermediária: 701 a 1050px"]
    B -->|"max-width 700px"| C["Estreita: até 700px"]
    A --- A1["sidebar 254px, stat-grid 4 colunas, two-cols 2 colunas, perfil-grid 2 colunas"]
    B --- B1["sidebar 205px, stat-grid 2 colunas, two-cols 1 coluna, main 28px 23px, topbar 0 24px, perfil-grid 1 coluna"]
    C --- C1["layout em bloco, menu horizontal com rolagem, topbar 55px, hero em coluna, filtros em coluna, form-grid 1 coluna, sem selo Demonstração nem nome do usuário"]
```

### 8.1 O que não muda a 700px

- `.info-grid` continua com 2 colunas (não há regra de 700px).
- `.dialog` usa `width:calc(100% - 36px)` com `max-width:530px` em todos os tamanhos.
- As tabelas não são reorganizadas: `.table-wrap{overflow:auto}` e `td{white-space:nowrap}` (e `th` também) mantêm as linhas numa só linha, o que gera **rolagem horizontal da tabela** em telas estreitas. Vale também para a tabela de usuários e para a matriz de permissões.
- `.topbar` continua em `display:flex` com `padding:0 24px`; só a altura muda.
- `.info-panel` (`padding:30px`) e `.dialog-inner` (`padding:29px`) mantêm o espaçamento.
- `.login-screen` e a largura máxima de `.login-card` (420px) não têm regra de breakpoint; só o padding do cartão muda.

## 9. Mapa HTML e CSS

Os números desta seção vêm de comandos sobre os arquivos da develop (ver "Conferência dos números").

### 9.1 Classes do HTML sem regra no CSS

| Classe | Onde | Situação |
|---|---|---|
| `spaced` | `index.html` L74 (`panel-head spaced`) | Não há seletor `.spaced`. É a única classe do HTML sem regra. |

`tab-content` (L62, L72, L78, L79 e L80 do `index.html`) não tem regra própria, mas aparece como parte de um seletor descendente desde a #30: `.tab-content .panel+.panel` (`styles.css` L49). A visibilidade das abas continua vindo de `.hidden`, que o `tab` alterna (`app.js` L526).

### 9.2 Classes do CSS geradas apenas por JavaScript

Não aparecem no HTML estático; só existem se o `app.js` as escrever.

| Classes | Gerada em |
|---|---|
| `item-row`, `item-name`, `item-sub`, `qty-tag`, `empty` | `desenharPainel` (`app.js` L570) |
| `item-row`, `item-name`, `item-sub`, `movement-meta`, `movement-type`, `movement-type saida` | `linhaMovimentoPainel` (`app.js` L543) |
| `state-badge` com `good`, `low`, `zero`; `table-actions`; `muted-cell` | `renderProducts` (`app.js` L615) |
| `state-badge` com `good` (entrada) e `low` (saída) | `linhaMovimentoTabela` (`app.js` L552) |
| `state-badge neutral` e `removed-detail` | `linhaMovimentoTabela` (`app.js` L552) e `linhaMovimentoPainel` (`app.js` L543) |
| `state-badge` com `good` (Ativo) ou `neutral` (Inativo); `table-actions`; `usuarios-acoes` | `renderPerfil` (`app.js` L935) |

Resumo: são 13 classes só do JS (`empty`, `item-name`, `item-row`, `item-sub`, `movement-meta`, `movement-type`, `muted-cell`, `neutral`, `qty-tag`, `removed-detail`, `state-badge`, `table-actions`, `usuarios-acoes`). Além delas, `good`, `low`, `zero` e `saida` são montadas por interpolação de texto (`${...}`) e `visible` entra por `classList` (`notify`, `app.js` L492).

Classes alternadas por JS sobre elementos do HTML: `active` e `hidden` (`tab`, `app.js` L526), `visible` (`notify`, `app.js` L492) e `hidden` nos botões dos diálogos (`mostrarProdutoNaoEncontrado`, `app.js` L671).

### 9.3 Regra sem uso

`.link-action` (compartilha a regra de `.text-button,.link-action`, `styles.css` L1) não aparece em `index.html` nem em `app.js` (busca por `link-action` retorna 0 ocorrências nos dois arquivos). Só `.text-button` é efetivamente usada (`index.html` L71).

### 9.4 Seletores por id

Há **um** seletor por id no CSS: `#page-title:focus` (`styles.css` L46). Todos os outros ids do HTML servem de gancho para o JavaScript; o estilo depende só de classes e tags. A exceção de estilo pontual é o atributo `style` inline gerado em `renderProducts` (`app.js` L615).

### 9.5 Resumo dos defeitos e limitações do CSS

| ID | Descrição | Onde |
|---|---|---|
| D14 | Foco da busca sem indicador e três variáveis sem uso (`--purple`, `--white`, `--green`); `--red` é usada | `.searchbox input` (`styles.css` L1), `:root` (`styles.css` L1) |
| Pendência (v1.5, issue #4) | `.load-error` (aviso da #1) usa o mesmo par de cores que `.form-alert` tinha (`#be4a42` sobre `#fff0ee`) e continua com 4,46:1, abaixo do AA; não foi alterado (fora do diálogo de exclusão) | `.load-error` (`styles.css` L8) |
| Pendência (v1.5, issue #5) | `td small` (SKU do produto, `#a7afbb` sobre branco, 2,21:1) e `.item-sub` do painel continuam com contraste baixo; pré-existentes. A #5 só garantiu o AA no que acrescentou (`.state-badge.neutral` e `.removed-detail`) | `td small`, `.item-sub` (`styles.css` L1) |
| Pendência (v1.5, issue #4) | `.table-actions button.danger` (`#c75c59` sobre branco) mede 4,11:1, abaixo do AA; pré-existente | `.table-actions button.danger` (`styles.css` L1) |

## Conferência dos números

Comandos usados para os números citados neste arquivo (na pasta do repositório, com os arquivos da develop; `C` é o `styles.css`, `H` o `index.html`, `A` o `app.js`):

```bash
wc -lc styles.css                                                       # 62 linhas, 14327 bytes
grep -oE -- '--[a-z0-9-]+:' styles.css | sort -u | wc -l               # 15 variáveis
grep -oE 'var\(--[a-z0-9-]+' styles.css | sort | uniq -c               # usos: --red 10, --line 8, --muted 7, --text 5, --violet 4, --shadow 2, 1 de cada: --navy, --navy2, --bg, --amber, --amber-bg, --amber-line (42 no total)
grep -oE '@media[^{]*' styles.css                                       # 5 blocos: 1050, 700, 700, 1050, 700
grep -n '^/\*' styles.css                                               # comentários por issue: L2, L7, L9, L13, L17, L25, L28, L48, L60
# classes do HTML sem regra no CSS (spaced) e classes só do JS:
sed 's/"[^"]*"//g' styles.css | grep -oE '\.[a-zA-Z][a-zA-Z0-9_-]*' | sed 's/^\.//' | sort -u > css_cls.txt
grep -oE 'class="[^"]*"' index.html | sed 's/class="//;s/"$//' | tr ' ' '\n' | sort -u | grep . > html_cls.txt
comm -23 html_cls.txt css_cls.txt                                       # spaced
comm -13 html_cls.txt css_cls.txt                                       # classes do CSS que não estão no HTML
grep -n 'link-action' index.html app.js                                 # vazio
```
