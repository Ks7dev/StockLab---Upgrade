# Documentação do código — StockLab v1.5

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

O StockLab é um sistema fictício de controle de estoque para um comércio de bairro (`comércio de bairro` em `index.html` L80), feito só com HTML, CSS e JavaScript puros: sem backend, sem etapa de build e sem dependências externas em tempo de execução. Os dados ficam apenas no navegador, e o acesso é por login local com perfis (ver [acesso-e-perfis.md](acesso-e-perfis.md)). Esta documentação descreve o que o código faz **hoje**, na branch develop, inclusive os defeitos que restam; a lista completa está em [regras-de-negocio.md](regras-de-negocio.md).

## Índice

| Arquivo | Conteúdo |
|---|---|
| [README.md](README.md) | Esta visão geral: como executar, mapa dos arquivos, arquitetura, glossário e resumo de defeitos. |
| [Acesso e perfis](acesso-e-perfis.md) | Login, primeiro acesso, PBKDF2, sessão por aba, perfis, permissões e a aba Perfil e acesso. |
| [app.js — referência](app-js.md) | Funções, estado, persistência e eventos do `app.js`, com linhas. |
| [Modelo de dados](modelo-de-dados.md) | Estruturas `products`, `movements` e do acesso, chaves de armazenamento e dados de demonstração. |
| [Interface HTML](interface-html.md) | Estrutura do `index.html`: seções, ids, formulários e diálogos. |
| [CSS](css.md) | Variáveis, componentes, breakpoints e estados do `styles.css` (citado por seletor). |
| [Casos de uso](casos-de-uso.md) | Atores e casos de uso UC-01 a UC-19 com diagramas. |
| [Regras de negócio](regras-de-negocio.md) | Regras R01 a R36 como implementadas e defeitos D1 a D14. |

## Como abrir e executar

1. Extraia a pasta do projeto e abra `index.html` no Google Chrome ou Microsoft Edge (LEIA-ME.txt, passos 1 e 2).
2. Se o navegador restringir o armazenamento local para arquivos abertos via `file://`, use a extensão Live Server do VS Code ou um servidor HTTP simples, por exemplo `python3 -m http.server` na pasta do projeto e acesso a `http://localhost:8000` (LEIA-ME.txt, seção AMBIENTE).
3. Não é preciso instalar Node, banco de dados ou Docker para usar o sistema.
4. **Primeiro acesso:** na primeira abertura, a tela de entrada pede o nome e a senha do administrador (o usuário é sempre `admin`). Depois disso, a tela pede usuário e senha (ver [acesso-e-perfis.md](acesso-e-perfis.md)). O login depende da Web Crypto: use Chrome ou Edge, abrindo o arquivo ou por `http://localhost`.

Para voltar ao estado inicial dos dados de estoque: botão **Restaurar dados** (UC-10), que exige a permissão `restaurar` (só o Administrador, por padrão) e pede confirmação; ele grava só `stocklab.demo.v15` e não apaga usuários. Também é possível apagar a chave `stocklab.demo.v15` em DevTools > Application > Local Storage (se a chave `stocklab.demo.v14` ainda existir, os dados dela são migrados de novo na próxima carga; para voltar aos dados de exemplo, use o botão). Apagar a chave `stocklab.acesso.v15` volta ao primeiro acesso: os usuários são perdidos e os produtos são mantidos.

## Mapa dos arquivos

| Arquivo | Tamanho | Papel |
|---|---|---|
| `index.html` | 227 linhas | Estrutura da interface: 123 ids, 4 elementos `<dialog>`, 5 seções de aba, a tela de entrada e a aba Perfil. Carrega `styles.css` por `href="styles.css"` (`index.html` L8), `regras.js` por `src="regras.js"` (`index.html` L9) e `app.js` por `src="app.js"` (`index.html` L10). |
| `styles.css` | 62 linhas, cerca de 14 KB | Aparência: 15 variáveis CSS, 2 breakpoints (`@media(max-width:1050px)` e `@media(max-width:700px)`). |
| `regras.js` | 938 linhas | Regras de negócio puras, sem DOM; 34 exports (26 funções e 8 constantes). É um UMD: `window.StockLabRegras` no navegador e `module.exports` no Node. |
| `app.js` | 1625 linhas | Interface, armazenamento e acesso. IIFE com `'use strict'` que lê `window.StockLabRegras` e não expõe nada. |
| `test/` | pastas `unit` e `e2e` | Testes automatizados (`npm test`). |
| `LEIA-ME.txt` | texto | Instruções de execução, acesso e contexto do projeto. |
| `CHANGELOG.md` | Markdown | Mudanças por versão (a partir da v1.5). |
| `package.json` | JSON | Scripts de teste e formatação. |
| `Roteiro_Alunos_StockLab.pdf` | PDF | Orientações da atividade; não é documentado aqui. |

## Arquitetura

O sistema tem quatro camadas:

- **Entrada e acesso:** tela de login ou de primeiro acesso, sessão por aba e verificação de permissões (`mostrarEntrada`, `exigir`; ver [acesso-e-perfis.md](acesso-e-perfis.md)).
- **Apresentação:** `index.html` (estrutura) e `styles.css` (aparência).
- **Lógica:** `app.js` (eventos, telas, armazenamento) e `regras.js` (regras puras: movimentação, produto com SKU único e categorias fixas, preço, situação do estoque, validação de usuários e permissões). O `app.js` confere no início que as 24 funções de `NECESSARIAS` (`app.js` L4–L29) existem em `window.StockLabRegras`; se faltar `regras.js`, mostra um aviso `.load-error` (`app.js` L31–L40) em vez de quebrar em silêncio.
- **Armazenamento:** `localStorage` (`stocklab.demo.v15` para o estoque e `stocklab.acesso.v15` para usuários e permissões, mais as cópias `.corrompido`) e `sessionStorage` por aba (sessão, tentativas de login e aviso de uso único).

Os scripts são carregados com `defer` (`regras.js` primeiro, depois `app.js`), portanto executam depois de o HTML ser analisado.

O padrão das ações é: **exigir a permissão (relendo a sessão), sincronizar com o armazenamento, validar, mutar `data`, `persist()`, `render()` e `notify()`**. O `render()` chama `desenharPainel` dentro de `comProtecao` (`app.js` L595), que registra o erro no console e mostra um aviso em vez de deixar a tela pela metade. O `render()` redesenha as áreas dinâmicas por `innerHTML`, sem virtual DOM. Valores de usuário inseridos em HTML passam por `escape` (`app.js` L233). Só o trecho de criptografia é assíncrono.

### Diagrama 1 — Componentes

```mermaid
flowchart LR
    USR["Usuário"]
    HTML["index.html"]
    CSS["styles.css"]
    RG["regras.js (StockLabRegras)"]
    JS["app.js"]
    LS["localStorage: stocklab.demo.v15 e stocklab.acesso.v15"]
    SS["sessionStorage: sessão, tentativas e aviso"]
    CR["Web Crypto (PBKDF2)"]
    USR -->|"clica e digita"| HTML
    HTML -->|"eventos"| JS
    JS -->|"innerHTML e textContent"| HTML
    CSS -->|"estiliza"| HTML
    JS -->|"chama regras puras"| RG
    JS <-->|"getItem / setItem"| LS
    JS <-->|"getItem / setItem"| SS
    JS -->|"deriveBits"| CR
```

### Diagrama 2 — Inicialização

Os scripts rodam depois do HTML. O `app.js` confere `NECESSARIAS` (`app.js` L4–L29) e a guarda `regras` (`app.js` L30); depois define as funções e liga os listeners da tela de entrada (`$('login-form')` e `$('primeiro-acesso-form')`, `app.js` L1620–L1621). A última etapa decide entre painel e entrada: `const inicial = sessaoValida()` (`app.js` L1622), `iniciarPainel(inicial, false)` (`app.js` L1623) ou `mostrarEntrada()` (`app.js` L1624). Os dados do estoque **só** são carregados depois do login (`let data = null`, `app.js` L297): `iniciarPainel` (`app.js` L1395) chama `carregar` (`app.js` L1401) na primeira vez.

```mermaid
flowchart TD
    A["Início do script"] --> B{"regras.js carregou (NECESSARIAS)"}
    B -->|"não"| X["Aviso load-error e fim"]
    B -->|"sim"| C["Listeners de entrada (L1570 e L1571)"]
    C --> D{"sessaoValida (L1572)"}
    D -->|"sim"| P["iniciarPainel(s, false)"]
    D -->|"não"| E["mostrarEntrada"]
    E --> F["Login ou primeiro acesso"]
    F --> P
    P --> G["carregar, ligarEventosPainel e aplicarCarga (só na primeira vez)"]
    G --> H["aplicarPermissoes e render"]
```

### Diagrama 3 — Ciclo de uma ação

Padrão seguido por `saveProduct` (`app.js` L719), `confirmRemoveProduct` (`app.js` L821), `saveMovement` (`app.js` L890) e pelo botão de restaurar (`reset-btn`, `app.js` L1360). `removeProduct` (`app.js` L793) só abre a confirmação.

```mermaid
flowchart LR
    EV["Evento"] --> EX{"exigir permissão (relê a sessão)"}
    EX -->|"não"| NF["notify(semPermissao) e retorna"]
    EX -->|"sim"| SY["syncFromStorage"]
    SY --> VL{"Valida"}
    VL -->|"falha"| ER["Erro no campo ou notify, e retorna"]
    VL -->|"ok"| MT["Muta data"]
    MT --> PS["persist()"]
    PS --> RD["render()"]
    RD --> NT["notify()"]
```

Na prática a ordem entre `syncFromStorage` e a validação varia: `saveProduct` valida os campos antes de sincronizar; `saveMovement` sincroniza antes de validar.

> [!NOTE]
> **Comportamento atual**
> A carga dos dados (`carregar`) não grava, exceto a migração da v1.4 e a cópia `.corrompido`. Os dados de demonstração só são gravados no `localStorage` após a primeira ação que chame `persist()`. `saveProduct` (`app.js` L719) e `confirmRemoveProduct` (`app.js` L821) conferem o retorno de `persist()` antes do toast de sucesso; `saveMovement` (`persist()` em `app.js` L915) e o reset (`persist()` em `app.js` L1368) ainda mostram o toast de sucesso depois de uma gravação que falhou (ver R04).

## Glossário

| Termo | Significado no código |
|---|---|
| Produto | Item do catálogo com `id`, `name`, `sku`, `category`, `price` e `stock`; os de demonstração estão em `initialData` (`app.js` L133). |
| SKU | Código do produto, texto de até 20 caracteres (`input-sku` em `index.html` L141), gravado sem espaços nas pontas e em maiúsculas. Desde o cartão 21 `validarProduto` (`regras.js` L834) recusa SKU repetido no cadastro e na edição (D8 corrigido). |
| Movimentação | Registro de `entrada` ou `saida` com `produtoId`, quantidade, observação e data, criado por `saveMovement` (`app.js` L890; `produtoId: p.id`, `app.js` L908). |
| Entrada / saída | Valores do select `#move-type` (`move-type` em `index.html` L175). |
| Alerta | Produto com estoque menor que `LIMITE_ESTOQUE_BAIXO` (`regras.js` L390, valor 5), incluindo os zerados (`produtosEmAlerta`, `regras.js` L405); alimenta o card "Produtos com alerta" e a lista "Estoque em atenção". |
| Situação | Rótulo do produto na tabela: Sem estoque (0), Estoque baixo (menor que 5) ou Disponível, devolvido por `situacaoDoEstoque` (`regras.js` L397). |
| Toast | Aviso flutuante no canto inferior direito (`toast` em `index.html` L62), exibido por `notify` (`app.js` L492) por 3500 ms. |
| Aba | Cada uma das 5 seções: Visão geral, Produtos, Movimentações, Sobre o sistema e Perfil e acesso; alternadas por `tab` (`app.js` L526) a partir de `TITULOS_ABAS` (`app.js` L499–L525). |
| Usuário | Conta de acesso com `usuario`, `nome`, `perfil`, `ativo`, `geracao` e a credencial (`salt`, `hash`, `iteracoes`); formato em `USUARIO_FORMATO` (`regras.js` L529). |
| Perfil | Um de `PERFIS` (`regras.js` L493): administrador, gestor ou operador. |
| Permissão | Um de `PERMISSOES` (`regras.js` L499); o perfil define quais o usuário tem (`permissoesDoPerfil`, `regras.js` L639). |
| Sessão | `{usuarioId, geracao}` no `sessionStorage` da aba (`KEY_SESSAO`, `app.js` L102), relida por `sessaoValida` (`app.js` L417). |
| Geração | Contador do usuário que sobe quando a senha é trocada ou redefinida; derruba as outras sessões dele (`trocarSenha`, `app.js` L1040). |

## Resumo de defeitos conhecidos

Situação dos 14 defeitos catalogados na develop. Lista completa D1 a D14 em [regras-de-negocio.md](regras-de-negocio.md). Corrigidos: D1 a D6, D8 (cartão 21), D9 (cartão 23), D10, D11 e D12 (cartão 24); parcial: D7; abertos: D13 e D14.

| ID | Título | Situação na develop | Linha atual |
|---|---|---|---|
| D1 | Saída não reduz o estoque | Corrigido (issue #1) | `aplicarMovimentacao` (`regras.js` L21), `saveMovement` (`app.js` L890) |
| D2 | Edição não grava o preço | Corrigido (issue #3) | `validarPreco` (`regras.js` L113), `saveProduct` (`app.js` L719) |
| D3 | "Valor em estoque" soma só os preços unitários | Corrigido (issue #2) | `calcularValorEmEstoque` (`regras.js` L87), `desenharPainel` (`app.js` L570) |
| D4 | Exclusão de produto sem confirmação | Corrigido (issue #4) | `removeProduct` (`app.js` L793), `confirmRemoveProduct` (`app.js` L821) |
| D5 | Movimentação referencia o produto pelo nome | Corrigido (issue #5) | `produtoDaMovimentacao` (`regras.js` L361), `saveMovement` (`app.js` L890) |
| D6 | "Produto atualizado." mesmo se o id não for encontrado | Corrigido (issue #3) | `saveProduct` (`app.js` L719) |
| D7 | Rótulos divergentes entre painel e histórico | Parcial (issue #29): o tipo inválido não entra mais, mas movimentação sem `type` ainda diverge | `linhaMovimentoPainel` (`app.js` L543, linha L545), `linhaMovimentoTabela` (`app.js` L552, linha L557) |
| D8 | SKU duplicado permitido | Corrigido (cartão 21, issue #23) | `validarProduto` (`regras.js` L834), `saveProduct` (`app.js` L719) |
| D9 | Busca sensível a maiúsculas e acentos | Corrigido (cartão 23, issue #25) | `normalizarTexto`, `filtrarProdutos` (`regras.js`) |
| D10 | IDs por `max+1` podem ser reutilizados | Corrigido (issue #5, junto com D5) | `saveProduct` (`app.js` L719), `validarDadosV15` (`regras.js` L306) |
| D11 | `tab()` com nome inexistente lança `TypeError` | Corrigido (issue #29) | `tab` (`app.js` L526, guarda na L517) |
| D12 | CSV exporta preço bruto com ponto decimal | Corrigido (cartão 24) | `montarCsvProdutos` (`regras.js` L453), `exportCsv` (`app.js` L920) |
| D13 | Dados de demonstração inconsistentes | Aberto (informativo) | `initialData` (`app.js` L133) |
| D14 | Foco da busca sem indicador e variáveis CSS sem uso | Aberto | `styles.css`, seletor `.searchbox input`; sem uso: `--purple`, `--white` e `--green` |

## Atores

**Administrador**, **Gestor** e **Operador** são perfis reais: o usuário entra com usuário e senha e o perfil define as permissões (`PERFIS`, `regras.js` L493). O Administrador tem todas as permissões, fixas; Gestor e Operador têm permissões padrão que o Administrador pode mudar. Há ainda o **Navegador** (`localStorage` e `sessionStorage`) como ator secundário. Detalhes em [casos-de-uso.md](casos-de-uso.md) e em [acesso-e-perfis.md](acesso-e-perfis.md).

> [!WARNING]
> Sem servidor, o login é um controle de uso, não uma proteção forte: quem usa as ferramentas do navegador pode alterar o acesso ou forjar a sessão (ver [acesso-e-perfis.md](acesso-e-perfis.md), seção 12).

## Limites desta documentação

- Não cobre o PDF `Roteiro_Alunos_StockLab.pdf`.
- O CSS é citado por seletor e, quando útil, por linha (`styles.css`, 62 linhas).
- Os números (linhas, contagens de ids, variáveis e funções) foram conferidos por comando no código da develop com o cartão 21. Os valores da demonstração (8 produtos, 61 unidades, R$ 25.072,00 e 4 produtos em alerta) foram calculados a partir de `initialData` (`app.js` L133).
