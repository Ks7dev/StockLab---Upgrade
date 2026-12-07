# Documentação do código — StockLab v1.5

Versão documentada: StockLab v1.5 na `develop` de 2026-12-07 (depois dos cartões 19 e 20, PR #79): `app.js` 3585 linhas, `api.js` 132, `regras.js` 2018, `index.html` 536, `styles.css` 2405, mais o servidor em `server/`. As referências a código são pelo **nome da função, da constante ou do id** (os números de linha mudam a cada cartão); o que restar com `Lnn` vem marcado com "(v1.4)" e é do código antigo.

O StockLab é um sistema fictício de controle de estoque para um comércio de bairro (`comércio de bairro`). A tela é feita com HTML, CSS e JavaScript puros, sem etapa de build; os produtos e as movimentações ficam em um servidor Node.js (Express) que guarda os dados em arquivo (`server/data/dados.js`) e que a tela acessa pela API REST ([docs/api.md](../api.md)). **A tela precisa do servidor:** sem ele, ela mostra "Servidor indisponível". O acesso é por login local com perfis, guardado só no navegador (ver [acesso-e-perfis.md](acesso-e-perfis.md)); a API não tem autenticação. Esta documentação descreve o que o código faz **hoje**, na branch develop, inclusive os defeitos que restam; a lista completa está em [regras-de-negocio.md](regras-de-negocio.md). Até a v1.5 sem o cartão 15 os dados ficavam no `localStorage`; esse fluxo só aparece aqui como histórico, marcado como tal, e como ponto de migração (UC-20).

## Índice

| Arquivo | Conteúdo |
|---|---|
| [README.md](README.md) | Esta visão geral: como executar, mapa dos arquivos, arquitetura, glossário e resumo de defeitos. |
| [Acesso e perfis](acesso-e-perfis.md) | Login, primeiro acesso, PBKDF2, sessão por aba, perfis, permissões e a tela Configurações (abas por perfil, Meu perfil e tema). |
| [app.js — referência](app-js.md) | Funções, estado, chamadas à API e eventos do `app.js`. |
| [Modelo de dados](modelo-de-dados.md) | Estruturas `products`, `movements` e do acesso, o arquivo `server/data/dados.js`, os formatos de importação v1.5 e v1.4 e os dados de demonstração. |
| [Interface HTML](interface-html.md) | Estrutura do `index.html`: seções, ids, formulários e diálogos. |
| [CSS](css.md) | Variáveis, componentes, breakpoints e estados do `styles.css` (citado por seletor). |
| [Casos de uso](casos-de-uso.md) | Atores e casos de uso UC-01 a UC-20 com diagramas. |
| [Regras de negócio](regras-de-negocio.md) | Regras R01 a R36 como implementadas e defeitos D1 a D14. |

## Como abrir e executar

1. Instale o Node.js 22 ou mais novo e, na pasta do projeto, rode `npm install` (README.md da raiz, seções Requisitos e Instalação).
2. Suba o servidor com `npm start` e abra <http://127.0.0.1:3000> no Google Chrome ou Microsoft Edge (LEIA-ME.txt). Abrir o `index.html` direto do arquivo (`file://`) ou por outro servidor HTTP (Live Server, `python3 -m http.server`) **não funciona**: a tela mostra a faixa "Servidor indisponível" com essa orientação, porque a API só responde no endereço do servidor do StockLab.
3. Não é preciso banco de dados nem Docker: os dados ficam em `server/data/dados.js`, criado com os dados de exemplo na primeira execução.
4. **Primeiro acesso:** na primeira abertura, a tela de entrada pede o nome e a senha do administrador (o usuário é sempre `admin`). Depois disso, a tela pede usuário e senha (ver [acesso-e-perfis.md](acesso-e-perfis.md)). O login depende da Web Crypto: use Chrome ou Edge por `http://127.0.0.1:3000` ou `http://localhost:3000`.

Para voltar ao estado inicial dos dados de estoque: botão **Restaurar dados** (UC-10), que exige a permissão `restaurar` (só o Administrador, por padrão) e pede confirmação; ele pede ao servidor os dados de exemplo (`POST /api/dados/restaurar`), **substitui** todos os produtos e movimentações do servidor (o `dados.js` anterior vai para `server/data/backup/`) e não apaga usuários, que ficam no navegador. Só funciona no modo demonstração (`npm run dev` ou `STOCKLAB_DEMO=1`); sem ele a API responde 403; o botão ainda aparece (pendência no CHANGELOG). Apagar a chave `stocklab.acesso.v15` em DevTools > Application > Local Storage volta ao primeiro acesso: os usuários são perdidos e os produtos, que estão no servidor, são mantidos. Quem tem dados antigos só no navegador (`stocklab.demo.v15` ou `stocklab.demo.v14`) vê a faixa "Há dados salvos só neste navegador" e pode importá-los ou descartá-los (UC-20).

## Mapa dos arquivos

| Arquivo | Tamanho | Papel |
|---|---|---|
| `index.html` | 536 linhas | Estrutura da interface: 319 ids, 8 elementos `<dialog>`, 5 seções de aba, a tela de entrada, a aba Perfil e as faixas de servidor indisponível e de migração. Carrega `styles.css` por `href="styles.css"` e, com `defer`, `regras.js`, `api.js` e `app.js`, nessa ordem. |
| `styles.css` | 2405 linhas (formatado) | Aparência, em seções comentadas (tokens, base, layout, componentes, utilitários, tema escuro): 134 variáveis CSS (tokens em português; o tema escuro redefine os tokens em `:root[data-tema-ativo="escuro"]`), mobile-first com 2 breakpoints (`@media (min-width: 640px)` e `@media (min-width: 960px)`). Ver [css.md](css.md). |
| `regras.js` | 2018 linhas | Regras de negócio puras, sem DOM; 67 exports (48 funções e 19 constantes). É um UMD: `window.StockLabRegras` no navegador e `module.exports` no Node, onde o servidor o reaproveita. |
| `api.js` | 132 linhas | Cliente HTTP da API (`fetch`): `apiListarProdutos`, `apiSalvarProduto`, `apiExcluirProduto`, `apiListarMovimentacoes`, `apiRegistrarMovimentacao`, `apiRegistrarAjuste`, `apiObterResumo`, `apiRestaurarDados`, `apiImportarDados` e a classe `ErroApi`. UMD: `window.StockLabApi`. Não usa armazenamento do navegador. |
| `app.js` | 2070 linhas | Interface, chamadas à API e acesso. IIFE com `'use strict'` que lê `window.StockLabRegras` e `window.StockLabApi` e não expõe nada. |
| `server/` | `server.js`, `app.js`, `src/` | Servidor Express: rotas, serviços e `dados.repository.js`, que lê e grava `server/data/dados.js`. Também entrega `index.html`, `api.js`, `app.js`, `regras.js` e `styles.css`. |
| `test/` | pastas `unit`, `api` e `e2e` | Testes automatizados (`npm test`). |
| `LEIA-ME.txt` | texto | Instruções de execução, acesso e contexto do projeto. |
| `CHANGELOG.md` | Markdown | Mudanças por versão (a partir da v1.5). |
| `package.json` | JSON | Dependências, scripts de servidor, teste e formatação. |
| `Roteiro_Alunos_StockLab.pdf` | PDF | Orientações da atividade; não é documentado aqui. |

## Arquitetura

O sistema tem cinco camadas:

- **Entrada e acesso:** tela de login ou de primeiro acesso, sessão por aba e verificação de permissões (`mostrarEntrada`, `exigir`; ver [acesso-e-perfis.md](acesso-e-perfis.md)). Tudo local, no navegador.
- **Apresentação:** `index.html` (estrutura) e `styles.css` (aparência).
- **Lógica da tela:** `app.js` (eventos, telas e chamadas à API) e `regras.js` (regras puras: movimentação, produto com SKU único e categorias fixas, preço, situação do estoque, validação de usuários e permissões). O `app.js` confere no início que as funções de `NECESSARIAS` existem em `window.StockLabRegras` e que `window.StockLabApi` existe; se faltar `regras.js` ou `api.js`, mostra um aviso `.erro-carregamento` em vez de quebrar em silêncio.
- **Cliente da API:** `api.js`. Uma só porta de entrada (`pedir`) para as chamadas `fetch`; qualquer falha vira `ErroApi` (com `status`, `mensagem`, `campo`, `erros` e `indisponivel`), e rede fora do ar, 502, 503, 504 ou resposta que não é JSON da API vira "Servidor indisponível".
- **Servidor e dados:** `server/` (Express). As rotas chamam os serviços (`produtos.service.js`, `movimentacoes.service.js`, `estoque.service.js`), que aplicam as **mesmas** regras de `regras.js` e gravam pelo repositório (`dados.repository.js`) em `server/data/dados.js`, a fonte da verdade do estoque (ver [modelo-de-dados.md](modelo-de-dados.md)). Só `localStorage` e `sessionStorage` do navegador guardam o acesso (usuários, permissões, sessão) e, até a importação, os dados antigos do estoque.

Os scripts são carregados com `defer` (`regras.js`, `api.js` e `app.js`, nessa ordem), portanto executam depois de o HTML ser analisado.

O padrão das ações é: **exigir a permissão (relendo a sessão), validar com as regras puras, enviar à API (`enviar`: botão desabilitado e "Carregando..." até a resposta), reler o servidor e redesenhar (`releituraAposAlteracao`), fechar o diálogo e `notify(..., 'sucesso')`**. O sucesso só aparece depois de uma resposta OK da API. A resposta de erro é mostrada pelo próprio fluxo: erro com `campo` do formulário fica sob o campo e o diálogo continua aberto; os demais viram aviso de erro. O `render()` chama `desenharPainel` dentro de `comProtecao`, que registra o erro no console e mostra um aviso em vez de deixar a tela pela metade. O `render()` redesenha as áreas dinâmicas por `innerHTML`, sem virtual DOM. Valores de usuário inseridos em HTML passam por `escape`. O trecho de criptografia e as chamadas à API são assíncronos.

### Diagrama 1 — Componentes

```mermaid
flowchart LR
    USR["Usuário"]
    HTML["index.html"]
    CSS["styles.css"]
    RG["regras.js (StockLabRegras)"]
    API["api.js (StockLabApi)"]
    JS["app.js"]
    SRV["server/ (Express): rotas, serviços e repositório"]
    DAD["server/data/dados.js e backup/"]
    LS["localStorage: stocklab.acesso.v15 (e, até a importação, stocklab.demo.v15 ou v14)"]
    SS["sessionStorage: sessão, tentativas e aviso"]
    CR["Web Crypto (PBKDF2)"]
    USR -->|"clica e digita"| HTML
    HTML -->|"eventos"| JS
    JS -->|"innerHTML e textContent"| HTML
    CSS -->|"estiliza"| HTML
    JS -->|"chama regras puras"| RG
    JS -->|"apiListarProdutos, apiSalvarProduto..."| API
    API -->|"fetch /api"| SRV
    SRV -->|"mesmas regras"| RG
    SRV <-->|"lê e grava"| DAD
    JS <-->|"getItem / setItem (acesso)"| LS
    JS <-->|"getItem / setItem"| SS
    JS -->|"deriveBits"| CR
```

### Diagrama 2 — Inicialização

Os scripts rodam depois do HTML. O `app.js` confere `NECESSARIAS` e a guarda de `regras` e de `StockLabApi` (a de `api.js` olha `ErroApi` e `apiListarProdutos`); depois define as funções e liga os listeners da tela de entrada (`login-form` e `primeiro-acesso-form`). A última etapa decide entre painel e entrada: `const inicial = sessaoValida()`, `iniciarPainel(inicial, false)` ou `mostrarEntrada()`. Os dados do estoque **só** são pedidos ao servidor depois do login: `data` começa vazio (`{products: [], movements: []}`, `carregado = false`) e `iniciarPainel` chama `carregarInicial` na primeira vez, que lê produtos e movimentações pela API (`carregarDados`) e depois procura dados antigos no navegador (`lerDadosAntigos`, UC-20). Se o servidor não responde, a faixa "Servidor indisponível" aparece com o botão "Tentar novamente" e os botões que dependem dos dados ficam desabilitados.

```mermaid
flowchart TD
    A["Início do script"] --> B{"regras.js e api.js carregaram (NECESSARIAS)"}
    B -->|"não"| X["Aviso erro-carregamento e fim"]
    B -->|"sim"| C["Listeners de entrada"]
    C --> D{"sessaoValida"}
    D -->|"sim"| P["iniciarPainel(s, false)"]
    D -->|"não"| E["mostrarEntrada"]
    E --> F["Login ou primeiro acesso"]
    F --> P
    P --> G["ligarEventosPainel e carregarInicial (só na primeira vez)"]
    G --> H{"carregarDados (GET produtos e movimentações)"}
    H -->|"servidor responde"| M["lerDadosAntigos (migração) e render"]
    H -->|"sem resposta"| S["Faixa Servidor indisponível, Tentar novamente"]
    P --> Q["aplicarPermissoes e render"]
```

### Diagrama 3 — Ciclo de uma ação

Padrão seguido por `saveProduct`, `confirmRemoveProduct`, `saveMovement` e `restaurarDados` (e, na importação, por `importarDadosAntigos`). `removeProduct` só abre a confirmação.

```mermaid
flowchart LR
    EV["Evento"] --> EX{"exigir permissão (relê a sessão)"}
    EX -->|"não"| NF["notify(semPermissao) e retorna"]
    EX -->|"sim"| VL{"Validação local (regras puras)"}
    VL -->|"falha"| ER["Erro no campo, e retorna"]
    VL -->|"ok"| EN["enviar: botão desabilitado e Carregando..."]
    EN --> AP{"API valida de novo e grava no dados.js"}
    AP -->|"erro"| FA["Erro sob o campo ou aviso de erro; diálogo aberto"]
    AP -->|"servidor sem resposta"| IN["Servidor indisponível. Nada foi salvo."]
    AP -->|"OK"| RL["releituraAposAlteracao: lê o servidor"]
    RL --> RD["render()"]
    RD --> NT["fecha o diálogo e notify(sucesso)"]
```

Na prática a validação local não existe em todas: `saveProduct` e `saveMovement` validam antes de enviar (resposta imediata); `confirmRemoveProduct` e `restaurarDados` vão direto à API, e quem decide é o servidor.

> [!NOTE]
> **Comportamento atual**
> A tela não grava nada do estoque no navegador. A carga (`carregarDados`) só lê. O servidor cria o `dados.js` com os dados de exemplo na primeira execução e guarda cada alteração antes de responder; se a gravação falhar, a memória do servidor não muda e a API responde 500 "Erro interno do servidor.", que a tela mostra como aviso de erro, sem mensagem de sucesso (R04). Se a alteração foi confirmada mas a releitura ou o desenho falham, a tela avisa `Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado.` (`releituraAposAlteracao`). Não há atualização em tempo real entre abas: `atualizarEmSegundoPlano` relê o servidor quando a aba volta a ficar visível (`visibilitychange`).

## Glossário

| Termo | Significado no código |
|---|---|
| Produto | Item do catálogo com `id`, `name`, `sku`, `category`, `price` e `stock`; os de demonstração estão em `dadosExemplo` (`server/src/dados-exemplo.js`). |
| SKU | Código do produto, texto de até 20 caracteres (`input-sku`), gravado sem espaços nas pontas e em maiúsculas. Desde o cartão 21 `validarProduto` recusa SKU repetido no cadastro e na edição (D8 corrigido). |
| Movimentação | Registro de `entrada` ou `saida` com `produtoId`, quantidade, observação e data, a API grava `{id, produtoId, type, quantity, note, date}` em `registrarMovimentacao` (`movimentacoes.service.js`) e a tela a pede por `saveMovement`; o `ajuste` (cartão 22) é gravado por `registrarAjuste` e pedido pelo diálogo "Ajustar estoque" (`saveAjuste`). |
| Entrada / saída | Valores do select `#move-type` (`move-type`). |
| Alerta | Produto sem estoque ou com estoque baixo em relação ao seu estoque mínimo (`produtosEmAlertaComMinimo`; sem consumo recente vale o padrão 5, `ESTOQUE_MINIMO_PADRAO`), incluindo os zerados; alimenta o card "Produtos com alerta" e a lista "Estoque em atenção". |
| Situação | Rótulo do produto na tabela: Sem estoque (0), Estoque baixo (menor que o estoque mínimo do produto, padrão 5) ou Disponível, devolvido por `obterSituacao`. |
| Toast | Aviso flutuante no canto inferior direito (`toast`), exibido por `notify`: sucesso 3500 ms, aviso 7000 ms e erro até o usuário fechar. |
| Aba | Cada uma das 5 seções: Visão geral, Produtos, Movimentações, Sobre o sistema e Configurações; alternadas por `tab` a partir de `TITULOS_ABAS`. |
| Usuário | Conta de acesso com `usuario`, `nome`, `perfil`, `ativo`, `geracao` e a credencial (`salt`, `hash`, `iteracoes`); formato em `USUARIO_FORMATO`. |
| Perfil | Um de `PERFIS`: administrador, gestor ou operador. |
| Permissão | Um de `PERMISSOES`; o perfil define quais o usuário tem (`permissoesDoPerfil`). |
| Sessão | `{usuarioId, geracao}` no `sessionStorage` da aba (`KEY_SESSAO`), relida por `sessaoValida`. |
| Geração | Contador do usuário que sobe quando a senha é trocada ou redefinida; derruba as outras sessões dele (`trocarSenha`). |
| Servidor indisponível | Estado em que a API não responde (rede, porta fechada, `file://`, 502/503/504): a faixa `#server-alert` pede `npm start` e o endereço <http://127.0.0.1:3000>; uma alteração enviada nessa hora mostra "Servidor indisponível. Nada foi salvo.". |
| `dados.js` | Arquivo `server/data/dados.js`, `module.exports = <JSON>;`: a fonte da verdade do estoque, lido pelo servidor sem executá-lo (ver [modelo-de-dados.md](modelo-de-dados.md)). |
| Dados antigos do navegador | Chaves `stocklab.demo.v15` ou `stocklab.demo.v14` do `localStorage` de quem usou a versão anterior; a tela oferece importá-las ou descartá-las (UC-20). |

## Resumo de defeitos conhecidos

Situação dos 14 defeitos catalogados na develop. Lista completa D1 a D14 em [regras-de-negocio.md](regras-de-negocio.md). Corrigidos: D1 a D6, D8 (cartão 21), D9 (cartão 23), D10, D11 e D12 (cartão 24); parcial: D7; abertos: D13 e D14.

| ID | Título | Situação na develop | Linha atual |
|---|---|---|---|
| D1 | Saída não reduz o estoque | Corrigido (issue #1) | `aplicarMovimentacao`, `registrarMovimentacao` (servidor), `saveMovement` |
| D2 | Edição não grava o preço | Corrigido (issue #3) | `validarPreco`, `saveProduct`, `atualizarProduto` (servidor) |
| D3 | "Valor em estoque" soma só os preços unitários | Corrigido (issue #2) | `calcularValorEmEstoque`, `desenharPainel` |
| D4 | Exclusão de produto sem confirmação | Corrigido (issue #4) | `removeProduct`, `confirmRemoveProduct`, `excluirProduto` (servidor, `confirmar=true`) |
| D5 | Movimentação referencia o produto pelo nome | Corrigido (issue #5) | `produtoDaMovimentacao`, `saveMovement` |
| D6 | "Produto atualizado." mesmo se o id não for encontrado | Corrigido (issue #3) | `saveProduct` |
| D7 | Rótulos divergentes entre painel e histórico | Parcial (issue #29): o tipo inválido não entra mais, mas movimentação sem `type` ainda diverge | `linhaMovimentoPainel`, `linhaMovimentoTabela` |
| D8 | SKU duplicado permitido | Corrigido (cartão 21, issue #23) | `validarProduto`, `saveProduct` |
| D9 | Busca sensível a maiúsculas e acentos | Corrigido (cartão 23, issue #25) | `normalizarTexto`, `filtrarProdutos` (`regras.js`) |
| D10 | IDs por `max+1` podem ser reutilizados | Corrigido (issue #5, junto com D5) | `criarProduto` e `registrarMovimentacao` (servidor), `validarDadosV15` |
| D11 | `tab()` com nome inexistente lança `TypeError` | Corrigido (issue #29) | `tab` |
| D12 | CSV exporta preço bruto com ponto decimal | Corrigido (cartão 24) | `montarCsvProdutos`, `exportCsv` (tela), `exportarCsv` (servidor) |
| D13 | Dados de demonstração inconsistentes | Aberto (informativo) | `dadosExemplo` (`server/src/dados-exemplo.js`) |
| D14 | Foco da busca sem indicador e variáveis CSS sem uso | Aberto | `styles.css`, seletor `.caixa-busca input`; sem uso: `--purple`, `--white` e `--green` |

## Atores

**Administrador**, **Gestor** e **Operador** são perfis reais: o usuário entra com usuário e senha e o perfil define as permissões (`PERFIS`). O Administrador tem todas as permissões, fixas; Gestor e Operador têm permissões padrão que o Administrador pode mudar. Há ainda dois atores secundários: o **Navegador** (`localStorage` e `sessionStorage`, só para acesso, sessão e dados antigos a migrar) e o **Servidor** (a API e o `dados.js`, que guardam o estoque). Detalhes em [casos-de-uso.md](casos-de-uso.md) e em [acesso-e-perfis.md](acesso-e-perfis.md).

> [!WARNING]
> O login e as permissões existem só no navegador, e a API não tem autenticação: o login é um controle de uso, não uma proteção forte. Quem usa as ferramentas do navegador pode alterar o acesso ou forjar a sessão (ver [acesso-e-perfis.md](acesso-e-perfis.md), seção 12) e quem alcança a porta do servidor lê e altera todos os dados sem login; por isso o servidor escuta só em `127.0.0.1` e não deve ser exposto na rede ([docs/api.md](../api.md)).

## Limites desta documentação

- Não cobre o PDF `Roteiro_Alunos_StockLab.pdf`.
- O CSS é citado por seletor (`styles.css`, formatado no cartão 18; números de linha antigos citados em outros documentos podem estar defasados: procure pelo seletor).
- Os números (linhas, contagens de ids, variáveis e exports) foram conferidos por comando no código da develop com o cartão 15 integrado (PR #55). Os valores da demonstração (8 produtos, 61 unidades, R$ 25.072,00) foram calculados a partir de `dadosExemplo`; o número de alertas depende da data (ver [modelo-de-dados.md](modelo-de-dados.md), seção 7).
- A API é descrita em [docs/api.md](../api.md); aqui ela aparece só onde muda o comportamento da tela.
