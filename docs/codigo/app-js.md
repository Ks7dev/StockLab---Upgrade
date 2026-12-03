# app.js — Referência do código JavaScript

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

[Voltar ao README](README.md)

Este documento descreve o que o `app.js` faz **hoje** na develop, função por função. Neste arquivo as referências `Lnnn` sem nome de arquivo são do `app.js` da develop com o cartão 21; as de `regras.js` e de `index.html` levam sempre o nome do arquivo. Defeitos aparecem como estão, em caixas, sem correção no texto. Os ids `UC-xx`, `Rxx` e `Dx` seguem o catálogo do conjunto: casos de uso em [casos-de-uso.md](casos-de-uso.md) e regras em [regras-de-negocio.md](regras-de-negocio.md). O detalhe do login, da sessão e das permissões está em [acesso-e-perfis.md](acesso-e-perfis.md) e não se repete aqui. A estrutura dos dados está em [modelo-de-dados.md](modelo-de-dados.md), os ids e a marcação do HTML em [interface-html.md](interface-html.md) e as classes de estilo em [css.md](css.md).

## 0. Cartão 15 (issue #17): os dados vêm da API

> **Esta seção prevalece sobre o resto do documento onde houver conflito.** O restante (seções 4 a 8 e as referências `Lnn`) descreve o `app.js` anterior ao cartão 15, em que o estoque vivia no `localStorage`; `persist`, `readStorage`, `syncFromStorage`, a carga com `interpretar` e o listener `storage` dos dados **não existem mais**. O arquivo ainda precisa de uma revisão completa das linhas (ver pendências no CHANGELOG).

- **Cliente HTTP:** `api.js` (UMD, global `StockLabApi`; carregado antes do `app.js`). Funções `apiListarProdutos`, `apiListarMovimentacoes`, `apiSalvarProduto`, `apiExcluirProduto`, `apiRegistrarMovimentacao`, `apiRestaurarDados`, `apiImportarDados` e a classe `ErroApi` (`status`, `mensagem`, `campo`, `erros`, `indisponivel`). Rede fora do ar, 502/503/504 ou resposta que não é JSON da API viram `ErroApi` com `indisponivel`.
- **Estado:** `data` fica em memória, preenchido por `carregarDados()` (lê produtos e movimentações; a API devolve as movimentações da mais nova para a mais antiga e a tela inverte para a ordem de inserção). Nada é gravado no navegador.
- **Cada alteração:** `enviar({chave, botaoId, carregandoId, aoFalhar}, tarefa)` desabilita o botão, mostra "Carregando...", executa a chamada, devolve `{ok, valor}` ou `{ok:false, erro}` e só então o chamador fecha o diálogo e chama `notify(..., 'sucesso')`. `releituraAposAlteracao()` relê o servidor e redesenha. `emTrabalho[chave]` impede envio duplo.
- **Erros:** `falhaDeProduto`, `falhaDeRemocao` e `falhaDeMovimentacao`. Erro com `campo` do formulário vai sob o campo e o diálogo continua aberto; sem campo vai para `notify(msg, 'erro')`; servidor fora do ar vira "Servidor indisponível. Nada foi salvo."; 404 de produto relê e mostra "Produto não encontrado...". `chamarApi` acende a faixa persistente `#server-alert` (`mostrarFalhaDeCarga`) quando o servidor não responde e a apaga quando qualquer resposta chega.
- **Inicialização:** `carregarInicial()` (leitura inicial com "Carregando..." em `#carregando`) dentro de `iniciarPainel`. A sincronização entre abas virou uma releitura (`atualizarEmSegundoPlano`) no `visibilitychange`; o listener `storage` só trata os dados de acesso.
- **Edição de produto:** o campo de estoque fica somente leitura (`#input-stock-hint`) e `estoque` não é enviado no `PUT`, porque a API recusa um valor diferente do atual.
- **Migração (único uso do `localStorage` com dados de estoque):** bloco entre `// ---- Migração dos dados que ficaram só no navegador` e `// ---- Fim da migração ----`. `lerDadosAntigos` lê `stocklab.demo.v15` (ou, sem ela, `stocklab.demo.v14`) e valida com `validarDadosV15`/`migrarV14paraV15`; `atualizarAvisoMigracao` mostra a faixa `#migracao-alert`; `abrirImportacao` abre `#importar-dialog` com o aviso de que substitui os dados do servidor; `importarDadosAntigos` chama `apiImportarDados`; `descartarDadosAntigos` só marca. `guardarDadosAntigos` **renomeia** a chave para `<chave>.importado` ou `<chave>.descartado` (grava a cópia e depois remove a original, nunca perde o texto). `migracaoPendente` relê a chave antes de agir, porque outra aba pode ter decidido. Dados ilegíveis só oferecem "Descartar".
- **Vigilância:** `test/unit/sem-armazenamento-local.test.js` varre `app.js` e `api.js` e falha se algo fora do bloco de migração tocar a chave `stocklab.demo` ou se `api.js` usar armazenamento.
- **Login e perfis** continuam no `localStorage` (`stocklab.acesso.v15`) e na sessão; a API não tem autenticação.

## 1. Visão geral

- Todo o código está numa IIFE (função anônima autoinvocada) com `'use strict'` (L3), fechada por `})();` (L1625). Nada é exportado e nada é escrito em `window`: o arquivo só lê `window.StockLabRegras` (L30), `window.crypto` (L316) e registra listeners em `window` (L1347, L1444).
- **Guarda de carga.** `NECESSARIAS` (L4) lista as 24 funções de `regras.js` de que o app precisa. Se `window.StockLabRegras` não existir ou faltar alguma, o código cria um aviso com a classe `load-error` (L33), o coloca no início do `body` (`prepend`, L37) e termina. Nada mais é registrado.
- **Dois estágios.** A tela de entrada (login ou primeiro acesso) e o painel. O painel só nasce em `iniciarPainel` (L1395), chamado com uma sessão válida: ao abrir a página (`iniciarPainel(inicial, false)`, L1623) ou depois do login (`entrarComSenha`, L1495) ou do primeiro acesso (`criarAdministrador`, L1551). Até lá, `data` é `null` (L297) e `atual` também (L432): os dados do estoque nem são lidos do `localStorage`.
- **Assíncrono só na criptografia.** `derivarHash` (L321), `novaCredencial` (L341) e `senhaConfere` (L363) usam a Web Crypto, e as funções que as esperam também são `async`: `comTrava` (L971), `trocarSenha` (L1040), `criarUsuario` (L1093), `redefinirSenha` (L1213), `entrarComSenha` (L1495) e `criarAdministrador` (L1551). São 9 funções `async` no total; o resto do arquivo é síncrono.
- **HTML por template.** As listas e tabelas são montadas por template string e injetadas com `innerHTML`. Todo texto digitado pelo usuário que volta ao HTML passa por `escape` (L233): nome, SKU e categoria do produto (L583, L633), nome e usuário na tabela de usuários (L956). Entram sem `escape` apenas valores gerados pelo próprio código (ids numéricos, classes e rótulos fixos de `regras.js`, números formatados).
- **Sem tela pela metade.** `comProtecao` (L595) executa o desenho dentro de `try`; se um elemento faltar, registra o erro no console (`console.error`, L599) e mostra `AVISO_FALHA_TELA` (L87) em `#storage-alert` (L601), em vez de deixar a tela incompleta. `render` (L606) e os listeners de `search-input` (L1333) e de `category-filter` (L1336) passam por ela.
- **Sem módulos nem rede.** Não há `import`, `require`, `fetch` nem `XMLHttpRequest`. O `index.html` carrega `regras.js` e depois `app.js`, ambos com `defer` (`index.html` L9 e `index.html` L10), portanto o DOM já existe quando o código roda.
- **Estilo.** O arquivo é formatado com o Prettier da versão fixada em `package.json` (`format:check` cobre `app.js`, `regras.js` e `test/**/*.js`): uma instrução por linha, ao contrário da v1.4.

### 1.1 Dependências de runtime

| Recurso | Onde é usado |
|---|---|
| DOM: `document.getElementById`, `querySelectorAll`, `classList`, `dataset`, `closest`, `createElement`, `addEventListener` | `document.getElementById` (L229), `querySelectorAll` (L529), `classList` (L530), `dataset` (L530), `closest` (L1287), `createElement` (L925), `addEventListener` (L1273) |
| `localStorage` | `localStorage.getItem` (L270), `localStorage.setItem` (L306) e a cópia da carga ilegível (`localStorage.setItem`, L278) |
| `sessionStorage` (sessão, tentativas e aviso, por aba) | `sessionStorage.getItem` (L397), `sessionStorage.setItem` (L410), `sessionStorage.removeItem` (L455) |
| `crypto.subtle` e `crypto.getRandomValues` (Web Crypto) | `crypto.subtle.importKey` (L322), `crypto.subtle.deriveBits` (L329), `crypto.getRandomValues` (L342); a detecção é `temCripto` (L315) |
| `TextEncoder` | `TextEncoder` (L324) |
| `JSON.parse` / `JSON.stringify` | `JSON.parse` (L251), `JSON.stringify` (L306) |
| `toLocaleString` e `toLocaleDateString` com `'pt-BR'` | `toLocaleString` (L231), `toLocaleDateString` (L546), `toLocaleString` (L557) |
| `window.confirm` | `confirm` (L1363) |
| `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL` | `Blob` (L923), `URL.createObjectURL` (L924), `URL.revokeObjectURL` (L929) |
| `HTMLDialogElement`: `showModal()` e `close()` | `showModal` (L717), `close` (L450) |
| `setTimeout` / `clearTimeout` | `setTimeout` (L497), `clearTimeout` (L496), `setTimeout` (L929) |
| `location.reload` | `location.reload` (L458) |
| `Date` | `Date.now` (L1499), `toISOString` (L912) |
| Evento `storage` entre abas | `window.addEventListener` (L1347) no painel e `window.addEventListener` (L1444) na entrada |

## 2. Mapa do arquivo por linhas

O arquivo tem 89 funções de módulo (70 declarações `function` ou `async function` e 19 `const` com arrow function), listadas na seção 4. Funções internas, declaradas dentro de outras, não entram na contagem: por exemplo `terminar` dentro de `criarAdministrador` e `caixa` dentro de `renderPerfil`.

| Linhas | Conteúdo |
|---|---|
| L1 | Comentário de cabeçalho: `StockLab v1.5` |
| L2–L3 | Abertura da IIFE e `'use strict'` |
| L4–L40 | `NECESSARIAS` e a guarda de carga (aviso `load-error`) |
| L40–L71 | Desestruturação de `regras` (30 itens: 23 funções e 7 constantes; `validarPreco` está em `NECESSARIAS`, mas não é desestruturada) |
| L72–L132 | Chaves de armazenamento, avisos, mensagens, `CAMPOS_PRODUTO` (L91) e `ACOES` (seção 3) |
| L133–L228 | `initialData`: dados de demonstração |
| L229–L247 | Helpers: `$`, `money`, `number`, `escape`, `listaOuVazio` |
| L248–L312 | Carga e gravação: `interpretar`, `readStorage`, `carregar`, `syncFromStorage`, `persist` |
| L313–L489 | Bloco `Issue #30: login, sessão e permissões` (L313) |
| L314–L369 | Criptografia: `temCripto`, `derivarHash`, `novaCredencial`, `senhaConfere` |
| L370–L467 | Acesso e sessão: `lerAcesso`, `sessaoValida`, `exigir`, `encerrarSessao` |
| L468–L489 | `aplicarPermissoes` |
| L490–L542 | `removeTarget`, `notify`, `TITULOS_ABAS` e `tab` |
| L543–L644 | Desenho: `linhaMovimentoPainel`, `atualizarAvisoSku`, `desenharPainel`, `comProtecao`, `render`, `renderProducts`, `renderMovements` |
| L645–L852 | Diálogo de produto (`limparErroProduto`, `mostrarErrosProduto`, `openProduct`, `saveProduct`) e exclusão (`removeProduct`, `confirmRemoveProduct`) |
| L853–L919 | Movimentação: `openMovement`, `saveMovement` |
| L920–L931 | `exportCsv` |
| L932–L1297 | Bloco `Issue #30: aba Perfil e acesso` (L932): `renderPerfil` até `ligarEventosPerfil` |
| L1298–L1378 | `preencherCategorias` e `ligarEventosPainel` |
| L1379–L1409 | `aplicarCarga` e `iniciarPainel` |
| L1410–L1619 | Bloco `Tela de entrada (login e primeiro acesso)` (L1410): `mostrarEntrada`, `entrarComSenha`, `criarAdministrador` |
| L1620–L1624 | Início: listeners de `login-form` (L1620) e `sessaoValida` (L1622) |
| L1625 | Fechamento da IIFE: `})();` |

## 3. Constantes e estado de módulo

Os textos longos de aviso e de erro não são copiados aqui: a coluna "Valor / papel" cita a constante, e o literal está na linha indicada do código.

### 3.1 Constantes

| Nome | Linha | Valor / papel |
|---|---|---|
| `NECESSARIAS` | L4–L29 | As 24 funções de `regras.js` que precisam existir (inclui `validarPreco`, que o app não usa direto); se faltar alguma, a guarda de L31 mostra o aviso `load-error` |
| `regras` | L30 | `window.StockLabRegras`, desestruturado em `} = regras` (L71) |
| `KEY` | L72 | `'stocklab.demo.v15'`: chave do `localStorage` com o estoque (R01) |
| `KEY_V14` | L74 | `'stocklab.demo.v14'`: só lida, uma vez, para migrar; nunca gravada nem apagada |
| `KEY_CORROMPIDO` | L76 | `'stocklab.demo.v15.corrompido'`: recebe a cópia literal da v15 ilegível |
| `AVISO_CORROMPIDO` | L77 | Aviso da carga: v15 ilegível, com cópia guardada à parte |
| `AVISO_CORROMPIDO_SEM_COPIA` | L79 | Aviso da carga: v15 ilegível e a cópia também falhou |
| `AVISO_V14_ILEGIVEL` | L81 | Aviso da carga: v14 ilegível, mantida como estava |
| `AVISO_MIGRADO` | L83 | `'Os dados da versão 1.4 foram atualizados para a versão 1.5.'` |
| `PRODUTO_NAO_ENCONTRADO` | L85 | `'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.'`; usado em `mostrarProdutoNaoEncontrado` |
| `AVISO_FALHA_TELA` | L87 | `'Não foi possível exibir todos os dados na tela. Recarregue a página.'`; usado em `comProtecao` |
| `CAMPOS_PRODUTO` | L91–L97 | `{nome: 'input-name', sku: 'input-sku', categoria: 'input-category', preco: 'input-price', estoque: 'input-stock'}`: o id do campo do formulário para cada `campo` dos erros de `validarProduto` (issue #23); a mensagem de cada campo fica em `${id}-error`. Usada por `limparErroProduto`, `limparErrosProduto`, `mostrarErrosProduto` e pelos listeners de `ligarEventosPainel` |
| `RECENTES_NO_PAINEL` | L99 | `4`: quantas movimentações a Visão geral mostra |
| `KEY_ACESSO` | L100 | `'stocklab.acesso.v15'`: usuários e permissões (`localStorage`) |
| `KEY_ACESSO_CORROMPIDO` | L101 | `'stocklab.acesso.v15.corrompido'`: cópia do acesso ilegível |
| `KEY_SESSAO` | L102 | `'stocklab.sessao.v15'`: `{usuarioId, geracao}` no `sessionStorage` |
| `KEY_TENTATIVAS` | L103 | `'stocklab.tentativas.v15'`: `{falhas, liberarEm}` no `sessionStorage` |
| `KEY_AVISO_LOGIN` | L104 | `'stocklab.aviso-login.v15'`: texto de uso único para a tela de entrada |
| `ITERACOES_PBKDF2` | L106 | `600000`: iterações do PBKDF2 (a linha de comentário acima cita a recomendação da OWASP) |
| `LOGIN_INVALIDO` | L107 | `'Usuário ou senha inválidos.'` |
| `AVISO_SAIU` | L108 | `'Você saiu do StockLab.'` |
| `AVISO_SESSAO_ENCERRADA` | L109 | `'Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.'` |
| `AVISO_ACESSO_CORROMPIDO` | L111 | Aviso do primeiro acesso depois de um acesso ilegível |
| `ADMIN_JA_CRIADO` | L113 | Aviso quando outra aba criou o administrador |
| `FALHA_GRAVAR_ACESSO` | L115 | `'O navegador não conseguiu salvar os dados de acesso.'` |
| `ERRO_SEM_CRIPTO` | L117 | Erro quando o navegador não tem a criptografia necessária |
| `ERRO_ARMAZENAMENTO` | L119 | Erro quando o `localStorage` está bloqueado |
| `ACOES` | L123 | Objeto com os 6 textos das permissões, de `movimentar` a `gerenciar_usuarios` (L124–L129), usado por `semPermissao` |
| `USE_MEU_PERFIL` | L131 | `'Para trocar a sua senha, use Meu perfil.'` |
| `temCripto` | L315 | Booleano calculado uma vez: `window.crypto`, `crypto.subtle` e `crypto.getRandomValues` existem; falso desabilita o login (`ERRO_SEM_CRIPTO`) |
| `CREDENCIAL_FICTICIA` | L358 | `{salt, hash, iteracoes}` fixos, usados quando o usuário não existe (mesmo custo do PBKDF2) |
| `TITULOS_ABAS` | L499–L525 | Textos de cabeçalho das 5 abas (tabela na seção 5.1) |
| `FORMS_ENTRADA` | L1413 | `['login-form', 'primeiro-acesso-form']`: formulários desabilitados quando a entrada não pode funcionar |
| `inicial` | L1622 | Resultado de `sessaoValida()` ao abrir a página |

`carga` (o resultado de `carregar`) não é de módulo: é uma constante local de `iniciarPainel`, criada por `carregar` (L1401).

Dos 30 itens (23 funções e 7 constantes) que o app desestrutura de `regras`, `LIMITE_ESTOQUE_BAIXO` é desestruturada (L64) mas não tem nenhum outro uso no `app.js`: o limite vive só em `regras.js` (`situacaoDoEstoque`, `produtosEmAlerta`). `PERMISSOES`, `permissoesDoPerfil`, `validarPreco` (que `validarProduto` chama dentro de `regras.js`) e `validarCamposProduto` (obsoleta) também não são desestruturadas.

### 3.2 Estado (`let`)

| Nome | Linha | Tipo | Papel |
|---|---|---|---|
| `data` | L297 | `{products, movements, proximoIdProduto, proximoIdMovimentacao}` ou `null` | Estado único do estoque. É `null` até `data = carga.dados` (L1402); reatribuído por `syncFromStorage`, por `confirmRemoveProduct` (com rollback) e pelo reset de demonstração |
| `atual` | L432 | `{usuario, acesso}` ou `null` | Última leitura da sessão: **só para desenhar** (`pode`); as ações releem a sessão em `exigir` |
| `removeTarget` | L490 | `{id, index}` ou `null` | Produto do diálogo de exclusão e posição da linha na tabela; zerado em `restoreRemoveFocus` |
| `AVISOS` e `MAX_AVISOS` | perto de `notify` | objeto e número | Duração por tipo de aviso (`sucesso` 3500 ms, `aviso` 7000 ms, `erro` 0 = até fechar) e tamanho máximo da fila (5). Não há mais `notificationTimer`: cada aviso tem o seu `setTimeout` |
| `assinaturaMatriz` | L933 | texto JSON ou `null` | Permissões que a matriz da aba Perfil desenhou; evita apagar marcas não salvas |
| `gestaoOcupada` | L934 | booleano | Trava de `comTrava`: um envio por vez na aba Perfil |
| `painelIniciado` | L1393 | booleano | Garante que `carregar` e `ligarEventosPainel` rodem uma única vez |
| `ocupado` | L1411 | booleano | Trava de `entrarComSenha` e `criarAdministrador` enquanto o hash é calculado |
| `ouvindoEntrada` | L1412 | booleano | Garante um só listener `storage` da tela de entrada |

> [!NOTE]
> **Comportamento atual**
> `escape` (L233) sombreia a função global `escape()` do navegador, mas só dentro da IIFE. Não há conflito prático, porque o código não usa a global: ao ler o arquivo, `escape` significa "escapar HTML".

## 4. Todas as funções de módulo (89)

As tabelas seguem a ordem do arquivo e cobrem as 89 funções de módulo. A coluna "Linha" é a da declaração. As marcadas (async) devolvem uma promessa. O que mudou desde a v1.4 é detalhado na seção 5.

### 4.1 Mensagens

| Função | Linha | Papel |
|---|---|---|
| `muitasTentativas` | L121 | Recebe os segundos de espera e devolve o texto `Muitas tentativas seguidas. Aguarde ${s} s e tente de novo.` do atraso de login |
| `semPermissao` | L132 | Recebe o id da permissão e devolve `Seu perfil não tem permissão para ${ACOES[p]}.` |

### 4.2 Dados e formatação

| Função | Linha | Papel |
|---|---|---|
| `initialData` | L133 | Devolve um objeto novo com os dados de demonstração: 8 produtos (ids 1 a 8), 3 movimentações (ids 1 a 3, ligadas por `produtoId`) e os contadores `proximoIdProduto: 9` e `proximoIdMovimentacao: 4` |
| `$` | L229 | Atalho de `document.getElementById`; sem checagem de nulo: um id ausente faz o acesso seguinte lançar `TypeError` |
| `money` | L230 | Formata um valor em reais no padrão pt-BR (`toLocaleString` com `currency: 'BRL'`) |
| `number` | L232 | Formata um número com separador de milhar pt-BR |
| `escape` | L233 | Troca `& < > " '` por entidades HTML (R28) |
| `listaOuVazio` | L246 | Devolve `itens.map(linha).join('')` ou, se a lista for vazia, o texto de lista vazia recebido |

### 4.3 Carga e gravação (issue #5)

| Função | Linha | Papel |
|---|---|---|
| `interpretar` | L249 | `JSON.parse` e `validarDadosV15` dentro de `try`: devolve os dados válidos (contadores normalizados) ou `null` |
| `readStorage` | L258 | `interpretar` sobre o texto de `KEY`; `null` se não houver, estiver ilegível ou o `localStorage` lançar |
| `carregar` | L267 | Carga única do estoque: v15 válida, v15 ilegível (cópia), migração da v1.4 ou dados de exemplo; devolve `{dados, aviso, migracao?}` |
| `syncFromStorage` | L300 | Relê `KEY` com `readStorage` e, se válido, substitui `data`; senão mantém o que está em memória |
| `persist` | L304 | Grava `data` em `KEY`; devolve `true` ou `false` e, em caso de falha, avisa por `notify` |

### 4.4 Criptografia (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `paraHex` | L318 | Bytes para texto hexadecimal |
| `deHex` | L320 | Texto hexadecimal para `Uint8Array` |
| `derivarHash` (async) | L321 | PBKDF2-HMAC-SHA-256, 256 bits, devolvidos em hexadecimal (64 caracteres) |
| `novaCredencial` (async) | L341 | Gera um salt de 16 bytes aleatórios e o hash com `ITERACOES_PBKDF2`: `{salt, hash, iteracoes}` |
| `hashesIguais` | L350 | Compara dois hashes em tempo constante (acumula as diferenças com XOR); tamanhos diferentes: `false` |
| `senhaConfere` (async) | L363 | Calcula o hash da senha com o `salt` e as `iteracoes` da credencial e o compara com `hashesIguais` |

### 4.5 Acesso e sessão (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `lerAcesso` | L370 | Lê `KEY_ACESSO` e valida com `validarDadosAcesso`; devolve o estado `vazio`, `ok` (com o acesso), `corrompido` (com o texto bruto) ou `indisponivel` |
| `gravarAcesso` | L385 | Valida com `validarDadosAcesso` e só então grava; estrutura inválida ou falha do `localStorage`: `false` |
| `lerSessao` | L395 | Lê `KEY_SESSAO` do `sessionStorage`; só aceita `usuarioId` e `geracao` inteiros seguros, senão `null` |
| `gravarSessao` | L408 | Grava `{usuarioId, geracao}` do usuário em `KEY_SESSAO` |
| `sessaoValida` | L417 | Relê a sessão e o acesso; vale se o usuário existe, está ativo e a `geracao` é igual; devolve `{usuario, acesso}` ou `null`; não grava nada |
| `sessaoOuEncerrar` | L427 | Devolve a sessão válida ou chama `encerrarSessao(AVISO_SESSAO_ENCERRADA)` |
| `pode` | L433 | Usa a última leitura (`atual`) e `temPermissao`; serve só para desenhar |
| `exigir` | L436 | Entrada de toda ação: relê a sessão, atualiza `atual`, reaplica as permissões na tela e, sem a permissão, avisa com `semPermissao` e devolve `false` |
| `exigirOuFechar` | L448 | `exigir` para ações vindas de um diálogo: se negar, fecha o diálogo |
| `encerrarSessao` | L453 | Remove a sessão, guarda o aviso em `KEY_AVISO_LOGIN` e recarrega a página |
| `iniciais` | L460 | Até duas letras maiúsculas do nome de exibição, para o avatar |
| `aplicarPermissoes` | L468 | Mostra nome, perfil e avatar na barra, esconde os botões sem permissão, fecha diálogos sem permissão e redesenha a aba Perfil se visível |

### 4.6 Tela e desenho (issue #29)

| Função | Linha | Papel |
|---|---|---|
| `notify` | perto de `TITULOS_ABAS` | `notify(mensagem, tipo)` (`'sucesso'`, `'aviso'` ou `'erro'`; outro valor vira `'aviso'`) acrescenta um item na fila `#toast`: erro (`role="alert"`, botão "Fechar") fica até ser fechado; sucesso e aviso (`role="status"`, dentro do contêiner `aria-live="polite"`) somem sozinhos; antes de inserir, `posicionarFilaAvisos` põe a fila dentro do `<dialog>` modal aberto, se houver; com 5 itens, sai o mais antigo que some sozinho ou, só com erros, o erro mais antigo; erro igual ao já visível não se repete (R29, issue #27) |
| `fecharAviso` | perto de `notify` | Remove um item da fila e, se o foco estava nele, passa o foco ao próximo "Fechar"; sem outro, ao elemento que tinha o foco quando o erro apareceu (se ainda estiver na tela) ou a `#page-title` |
| `posicionarFilaAvisos` | perto de `notify` | Move `#toast` para dentro do último `<dialog>` aberto (o diálogo modal deixa `<main>` inerte) e de volta a `<main>` quando nenhum está aberto; é chamada por `notify` e por um `MutationObserver` no atributo `open` |
| `mostrarErroMovimentacao` | perto de `saveMovement` | Mostra o erro de `aplicarMovimentacao` sob o campo certo (`move-product`, `move-type` ou `move-quantity`), com `aria-invalid` e foco |
| `tab` | L526 | Troca de aba: ignora nome desconhecido, atualiza menu, seções e cabeçalho com `TITULOS_ABAS`, desenha a aba Perfil e chama `render` |
| `linhaMovimentoPainel` | L543 | HTML de uma movimentação na lista "Últimas movimentações" da Visão geral |
| `linhaMovimentoTabela` | L552 | HTML de uma linha da tabela do histórico |
| `atualizarAvisoSku` | L560 | Mostra ou esconde `#sku-alert` com os SKUs repetidos dos dados antigos (`skusDuplicados`); só reescreve o texto quando ele muda |
| `desenharPainel` | L570 | Chama `atualizarAvisoSku`, escreve as métricas, a lista de alertas e as movimentações recentes e chama `renderProducts` e `renderMovements` |
| `comProtecao` | L595 | Executa uma função de desenho dentro de `try`; em erro, registra no console e mostra `AVISO_FALHA_TELA` |
| `render` | L606 | `comProtecao(desenharPainel)` |
| `filtered` | L609 | Produtos do recorte atual: `filtrarProdutos` com a busca e a categoria dos campos |
| `renderProducts` | L615 | Escreve o resumo e a tabela de produtos; botões Editar e Excluir só com a permissão |
| `renderMovements` | L638 | Escreve a tabela do histórico, da mais recente para a mais antiga |

### 4.7 Diálogo de produto

| Função | Linha | Papel |
|---|---|---|
| `limparErroProduto` | L646 | Limpa o erro de um campo do produto (mensagem e `aria-invalid`); no preço, reabilita "Salvar produto". É o listener de `input` dos campos (de `change`, na categoria) |
| `limparErrosProduto` | L651 | Aplica `limparErroProduto` aos cinco campos de `CAMPOS_PRODUTO` |
| `mostrarErrosProduto` | L658 | Mostra o erro de cada campo, marca `aria-invalid`, desabilita "Salvar produto" se o preço tem erro, avisa por toast se há erro fora do preço e foca o primeiro campo com erro |
| `mostrarProdutoNaoEncontrado` | L671 | Mostra `PRODUTO_NAO_ENCONTRADO` num alerta, esconde os botões indicados e mostra e foca o "Fechar" (usada pelos diálogos de produto e de exclusão) |
| `showProductNotFound` | L679 | Aplica `mostrarProdutoNaoEncontrado` ao diálogo de produto |
| `resetProductDialog` | L686 | Volta o diálogo ao estado normal (alerta vazio, campos e botões visíveis, "Fechar" oculto, erros por campo limpos) |
| `openProduct` | L698 | Abre o diálogo em modo cadastro (sem id) ou edição, depois de `exigir('produto_editar')` |
| `saveProduct` | L719 | Valida, sincroniza, cadastra ou atualiza o produto, grava e redesenha |

### 4.8 Exclusão (issue #4)

| Função | Linha | Papel |
|---|---|---|
| `movementWarning` | L761 | Texto do aviso de movimentações (singular se `n === 1`, plural com `number(n)`) |
| `resetRemoveDialog` | L765 | Volta o diálogo de exclusão ao estado normal (descrição visível, aviso e alerta ocultos, "Excluir produto", "Fechar" oculto) |
| `showRemoveNotFound` | L778 | Estado "não encontrado" do diálogo de exclusão: só o alerta e o "Fechar" |
| `botoesExcluir` | L789 | Lista os botões `[data-remove]` da tabela de produtos |
| `removeProduct` | L793 | Abre a confirmação (nada é apagado aqui), depois de `exigir('produto_excluir')` |
| `confirmRemoveProduct` | L821 | Exclui o produto: permissão, sincroniza, filtra, grava com rollback, redesenha e fecha |
| `restoreRemoveFocus` | L843 | Ao fechar o diálogo, devolve o foco à linha, à vizinha ou à busca e zera `removeTarget` |

### 4.9 Movimentação

| Função | Linha | Papel |
|---|---|---|
| `openMovement` | L853 | Abre o diálogo de movimentação, depois de `exigir('movimentar')`; sem produtos, avisa e não abre |
| `selectedMovementProduct` | L870 | Produto selecionado em `#move-product`, ou `undefined` |
| `updateMovementBalance` | L873 | Escreve em `#move-balance` o saldo atual e, se a quantidade for aceita, o saldo depois da operação |
| `onMovementFieldChange` | L886 | Limpa o erro da quantidade e atualiza a prévia do saldo |
| `saveMovement` | L890 | Valida com `aplicarMovimentacao`, ajusta o estoque, registra a movimentação e grava |

### 4.10 Exportação

| Função | Linha | Papel |
|---|---|---|
| `exportCsv` | L920 | Exporta os produtos do recorte atual em CSV, depois de `exigir('exportar')` |

### 4.11 Aba Perfil e acesso (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `renderPerfil` | L935 | Desenha usuário, perfil e nome; para quem gerencia usuários, também a tabela de usuários e a matriz de permissões |
| `comTrava` (async) | L971 | Um envio por vez (`gestaoOcupada`): desabilita o botão enquanto a ação roda |
| `limparErros` | L982 | Esvazia e esconde os blocos de erro e tira `aria-invalid` dos campos indicados |
| `marcarInvalido` | L989 | Mostra o erro, marca `aria-invalid` no campo e dá foco a ele |
| `acessoAtual` | L995 | Relê o acesso; se não estiver `ok`, encerra a sessão e devolve `null` |
| `salvarAcesso` | L1004 | Grava o acesso, reaplica a sessão e a tela e avisa; falha de gravação: `FALHA_GRAVAR_ACESSO` |
| `salvarNome` | L1019 | Valida e grava o nome de exibição do próprio usuário |
| `trocarSenha` (async) | L1040 | Exige a senha atual, valida a nova, grava e sobe a `geracao` |
| `criarUsuario` (async) | L1093 | Valida e cria um usuário com `proximoIdUsuario` |
| `mudarPerfil` | L1157 | Troca o perfil de um usuário, com `validarAlteracaoUsuario` |
| `alternarAtivo` | L1175 | Ativa ou desativa um usuário, com a mesma validação |
| `abrirRedefinirSenha` | L1194 | Abre o diálogo de nova senha para outro usuário |
| `redefinirSenha` (async) | L1213 | Valida a senha, grava e sobe a `geracao` do usuário alvo |
| `salvarPermissoes` | L1254 | Lê as marcas da matriz, valida com `validarPermissoes` e grava |
| `ligarEventosPerfil` | L1272 | Liga os formulários da aba Perfil, a tabela de usuários e o botão de permissões |

### 4.12 Painel: eventos e início

| Função | Linha | Papel |
|---|---|---|
| `preencherCategorias` | L1299 | Acrescenta as categorias de `CATEGORIAS` em `#category-filter` e `#input-category` |
| `ligarEventosPainel` | L1303 | Registra, uma única vez, todos os listeners do painel (seção 7) |
| `aplicarCarga` | L1380 | Grava a migração da v1.4 (uma vez) e mostra o aviso da carga em `#storage-alert` |
| `iniciarPainel` | L1395 | Mostra o painel; na primeira vez carrega os dados e liga os eventos; sempre aplica permissões e desenha |

### 4.13 Tela de entrada (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `desabilitarEntrada` | L1414 | Desabilita os campos e botões dos formulários de entrada (`FORMS_ENTRADA`) |
| `mostrarAviso` | L1419 | Mostra ou esconde o aviso da tela de entrada (`#login-aviso`) |
| `mostrarErro` | L1424 | Mostra o erro de um formulário; limpa o texto antes para o leitor de tela anunciar de novo |
| `mostrarEntrada` | L1429 | Decide o que a tela de entrada mostra: sem criptografia, armazenamento bloqueado, acesso ilegível, login ou primeiro acesso |
| `lerTentativas` | L1482 | Lê `{falhas, liberarEm}` de `KEY_TENTATIVAS`; inválido: zerado |
| `entrarComSenha` (async) | L1495 | Login: confere usuário e senha com atraso progressivo e abre o painel |
| `criarAdministrador` (async) | L1551 | Primeiro acesso: cria o administrador `admin` e abre o painel |

## 5. Funções novas ou alteradas desde a v1.4 (detalhe)

Esta seção detalha só o que foi criado ou mudou na carga (issue #5), na exclusão (issue #4), na refatoração (issue #29) e no acesso (issue #30). As demais funções estão descritas na tabela da seção 4. Convenção dos blocos: **Assinatura** em notação TypeScript inferida do uso (o código é JavaScript puro). `Product` e `Movement` estão em [modelo-de-dados.md](modelo-de-dados.md).

### 5.1 Refatoração do painel (issue #29)

A refatoração moveu as regras do painel para `regras.js`, com o mesmo comportamento: `totaisDoPainel`, `produtosEmAlerta`, `situacaoDoEstoque`, `ultimasMovimentacoes`, `filtrarProdutos`, `montarCsvProdutos` e `validarCamposProduto` (seção 6). No `app.js` ficaram o desenho, a proteção contra tela pela metade e a troca de aba.

#### `listaOuVazio`

- **Linha:** `listaOuVazio` (L246).
- **Assinatura:** `listaOuVazio(itens: T[], linha: (item: T) => string, vazio: string): string`
- **Efeitos:** nenhum (função pura): `itens.map(linha).join('')` ou o texto `vazio`.
- **Chamada por:** `desenharPainel`, `renderProducts` e `renderMovements`. Substitui os ternários de "lista vazia" que a v1.4 repetia em cada desenho.

#### `linhaMovimentoPainel` e `linhaMovimentoTabela`

Painel e histórico desenham a mesma movimentação de formas diferentes **de propósito** (comentário `Painel e histórico desenham a mesma movimentação` em L540–L542). As duas usam `produtoDaMovimentacao` (`regras.js`) para resolver o produto pelo id e devolvem uma string de HTML.

| Aspecto | `linhaMovimentoPainel` (L543) | `linhaMovimentoTabela` (L552) |
|---|---|---|
| Forma | `div.item-row` numa lista | `tr` com 5 células |
| Data | só o dia, `toLocaleDateString` (L546) | dia e hora, `toLocaleString` (L557) |
| Rótulo do tipo | `m.type === 'saida'` dá "Saída", qualquer outro valor dá "Entrada" (L545) | `m.type === 'entrada'` dá "Entrada" e badge `good`; qualquer outro valor dá "Saída" e badge `low` (L557) |
| Sinal e quantidade | ícone ↗ ou ↙, `-` ou `+` e `number(m.quantity)` (L550) | só `number(m.quantity)` (L557) |
| Produto sem vínculo | chip `state-badge neutral` em `item-name` e `removed-detail` em `item-sub` (L549) | chip `state-badge neutral` e `<small class="removed-detail">` (L556) |
| Observação | não mostra | `escape(m.note \|\| '—')` (L557) |

> [!NOTE]
> **D7 (parcialmente corrigido na v1.5, issue #29).** O tipo inválido não entra mais (R19), mas uma movimentação gravada sem o campo `type` (aceita pela carga) aparece como "Entrada" no painel (`m.type === 'saida'`, L545) e como "Saída" no histórico (`m.type === 'entrada'`, L557). Ver [regras-de-negocio.md](regras-de-negocio.md).

#### `desenharPainel`, `comProtecao` e `render`

- **Linha:** `desenharPainel` (L570), `comProtecao` (L595), `render` (L606).
- **Assinatura:** `desenharPainel(): void`, `comProtecao(desenhar: () => void): void`, `render(): void`.
- **Lê:** `data.products` e `data.movements`.
- **Escreve (DOM), em `desenharPainel`:**
  - `atualizarAvisoSku()` (L571) é a primeira chamada: escreve em `#sku-alert` o aviso "Há produtos com o mesmo SKU: <SKU> (<quantidade>), .... Edite um deles para corrigir." quando `skusDuplicados(data.products)` devolve itens, e esconde o parágrafo quando não devolve (L560–L568). Só reescreve o texto quando ele muda, para o leitor de tela não repetir o aviso. É só informação: a carga não recusa nem apaga SKU repetido de dados antigos;
  - `#metric-products` (L573) e `#metric-units` (L574) recebem `produtos` e `unidades` de `totaisDoPainel`;
  - `#metric-value` recebe `money(calcularValorEmEstoque(data.products))` (L575–L577);
  - `#metric-alerts` (L579) recebe a contagem de `produtosEmAlerta` e `#low-stock-list` (L580) recebe uma linha por produto em alerta, com nome, "SKU · categoria" e a tag `qty-tag` "N unidade(s)" (L583); lista vazia: `Nenhum produto em atenção neste momento.` (L584);
  - `#recent-movements` recebe as `RECENTES_NO_PAINEL` movimentações mais recentes, por `ultimasMovimentacoes` e `linhaMovimentoPainel` (L586–L590); lista vazia: `Ainda não há movimentações registradas.` (L589);
  - por fim chama `renderProducts` (L591) e `renderMovements` (L592).
- **`comProtecao`:** executa `desenhar()` em `try`; no `catch`, `console.error` (L599) e, em outro `try`, escreve `AVISO_FALHA_TELA` em `#storage-alert` e o mostra (L601–L602). `render` é só `comProtecao(desenharPainel)`; os listeners de `search-input` e `category-filter` usam `comProtecao(renderProducts)` (L1334, L1337).
- **Chamada por (`render`):** `tab`, `saveProduct`, `confirmRemoveProduct`, `removeProduct` (produto ausente), `saveMovement`, `salvarPermissoes`, o listener `storage`, o reset da demonstração e `iniciarPainel`.

Com os dados de demonstração: 8 produtos, 61 unidades, valor em estoque R$ 25.072,00 e 4 alertas, listados do menor para o maior saldo: Webcam Full HD (0), Monitor LED 24 (2), Mouse sem fio Pro (3) e Caderno executivo A5 (4). As movimentações recentes, da mais recente à mais antiga: Monitor LED 24 (saída, -1), Caneta gel azul (entrada, +12) e Mouse sem fio Pro (saída, -2).

#### `tab` e `TITULOS_ABAS`

- **Linha:** `tab` (L526).
- **Assinatura:** `tab(name: 'inicio' | 'produtos' | 'movimentacoes' | 'sobre' | 'perfil'): void`
- **Escreve / efeitos, na ordem do código:**
  1. Nome desconhecido: `Object.prototype.hasOwnProperty.call(TITULOS_ABAS, name)` (L528) é falso e a função termina **sem nenhum efeito** (D11 corrigido).
  2. Cada `.nav-link` recebe ou perde `active` conforme `b.dataset.tab === name` (L529–L530).
  3. Cada `.tab-content` recebe ou perde `hidden` conforme o id da seção seja diferente de `tab-<nome>`, montado por template (`s.id`, L531–L532).
  4. Desestrutura `TITULOS_ABAS[name]` em `[crumb, title, desc]` e escreve `#crumb`, `#page-title` e `#page-description` (L533–L536).
  5. Na aba `perfil`, chama `renderPerfil` (L537).
  6. Chama `render` (L538).
- **Chamada por:** os listeners de `.nav-link` e de `[data-open-tab]` (`tab(b.dataset.tab)` em L1307 e `tab(b.dataset.openTab)` em L1311). Não é chamada na carga: a aba exibida ao abrir é a do HTML (`nav-link active` em `index.html` L48 e, sem a classe `hidden`, `tab-inicio` em `index.html` L63; as outras quatro seções têm a classe, de `tab-produtos` em `index.html` L73 a `tab-perfil` em `index.html` L81).
- `tab` não altera `#search-input` nem `#category-filter`: os filtros sobrevivem à troca de aba.

Textos de `TITULOS_ABAS` (L499–L525), no formato `[crumb, título, descrição]`:

| Aba | Linhas | crumb | título (`#page-title`) | descrição (`#page-description`) |
|---|---|---|---|---|
| `inicio` | L500–L504 | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | L505–L509 | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | L510–L514 | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | L515–L519 | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |
| `perfil` | L520–L524 | Perfil e acesso | Perfil e acesso | Altere o seu nome e a sua senha. O administrador também gerencia usuários e permissões. |

> [!NOTE]
> **Corrigido na v1.5 (issue #29) — D11.** O comentário `D11: nome de aba desconhecido é ignorado, sem efeito colateral.` está em L527. Antes, `tab` desestruturava o objeto de títulos sem checar e lançava `TypeError` depois de já ter alterado as classes (v1.4). Com o HTML atual todos os `data-tab` e `data-open-tab` usam nomes válidos.

#### Auxiliares de erro e de produto não encontrado

- `limparErros(ids, camposInvalidos)` (L982) esvazia e esconde cada bloco de erro e tira `aria-invalid` dos campos. `marcarInvalido(erroId, texto, campoId)` (L989) chama `mostrarErro` (L990), marca o campo com `aria-invalid` (L991) e dá foco a ele (`focus`, L992). `mostrarErro(id, texto)` (L1424) limpa o texto antes de escrever (`textContent`, L1425), para o leitor de tela anunciar de novo, e mostra o bloco.
- Usos: os erros por campo do produto (`input-name-error`, `input-sku-error`, `input-category-error`, `input-price-error` e `input-stock-error`, montados como `${CAMPOS_PRODUTO[campo]}-error`: escritos por `mostrarErro` (L661) e esvaziados por `limparErros` (L647)), o da quantidade da movimentação (`move-quantity-error`, em L866, L887 e L901, por `openMovement`, `onMovementFieldChange` e `saveMovement`), a aba Perfil e a tela de entrada.
- `mostrarProdutoNaoEncontrado(alertaId, ocultarIds, fecharId)` (L671) é a parte comum dos diálogos de produto e de exclusão: escreve `PRODUTO_NAO_ENCONTRADO` (L672), mostra o alerta com `hidden` (L673), esconde os botões indicados com a classe `hidden` (L674), tira `hidden` do botão "Fechar" (`classList.remove`, L675) e o foca (`focus`, L676). `showProductNotFound` (L679) e `showRemoveNotFound` (L778) só passam os ids de cada diálogo.

#### `ligarEventosPainel`, `aplicarCarga` e `iniciarPainel`

- `ligarEventosPainel` (L1303) registra todos os listeners do painel, uma única vez; chama `ligarEventosPerfil` (L1345). A lista completa está na seção 7.
- `aplicarCarga(carga)` (L1380) substitui o antigo bloco "Fim da carga" da v1.4: se há relatório de migração e `persist()` gravou (L1382), o aviso é `AVISO_MIGRADO` e, havendo movimentações sem produto (`sem`, L1383), acrescenta a contagem e a explicação sobre "Produto removido" e "Produto não identificado" (L1385); qualquer aviso é escrito em `#storage-alert` (L1389) e o elemento é exibido (L1390). Se a migração não gravou, fica só o toast de falha de `persist` e a migração roda de novo na próxima carga.
- `iniciarPainel(s, interativo)` (L1395):
  1. `atual = s`, esconde `#login-screen` e mostra `#layout` (L1396–L1398);
  2. só na primeira vez (`painelIniciado`, L1399): `carregar` (L1401), `data = carga.dados` (L1402), `ligarEventosPainel` (L1403) e `aplicarCarga` (L1404);
  3. sempre: `aplicarPermissoes` (L1406) e `render` (L1407);
  4. se `interativo` (login ou primeiro acesso), foca `#page-title` (L1408); ao abrir a página com sessão já válida, não.

### 5.2 Acesso (issue #30): o que toca o painel

O detalhe de cada passo está em [acesso-e-perfis.md](acesso-e-perfis.md); aqui só o papel de cada função dentro do `app.js`.

- `sessaoValida` (L417) não grava nada: relê sessão e acesso a cada chamada. Devolve `{usuario, acesso}` só se o usuário existe, está ativo e a `geracao` é a da sessão. É o que decide, ao abrir a página, entre `iniciarPainel` e `mostrarEntrada` (L1622–L1624).
- `exigir(p)` (L436) é a entrada de **toda** ação protegida. Chama `sessaoOuEncerrar`; se não há sessão, a página recarrega para o login. Com sessão, atualiza `atual` (L439), reaplica as permissões com `aplicarPermissoes` (L440) e testa `temPermissao` com a configuração relida (L441); sem a permissão, `notify(semPermissao(p))` e devolve `false`.
- `exigirOuFechar(permissao, dialogo)` (L448) é o mesmo para ações vindas de um diálogo (`saveProduct`, `confirmRemoveProduct`, `saveMovement`, `redefinirSenha`): quando `exigir` nega, o diálogo é fechado (`close`, L450).
- `pode(p)` (L433) usa a última leitura (`atual`) e **só serve para desenhar** (botões, painéis da aba Perfil). Nunca autoriza uma ação.
- `aplicarPermissoes` (L468) escreve nome, perfil e avatar na barra (`user-name`, L471–L475), esconde os botões sem permissão (`add-btn` L476, `reset-btn` L477, `export-btn` L478, `move-btn` L479), fecha os diálogos abertos cuja permissão se perdeu, de `product-dialog` a `senha-usuario-dialog` (L480–L486), e redesenha a aba Perfil com `renderPerfil` se ela estiver visível (L488). Como `exigir` a chama, as permissões mudam na tela mesmo sem recarregar.
- `encerrarSessao(aviso)` (L453) remove a sessão, guarda o aviso (`KEY_AVISO_LOGIN`) e recarrega a página (`location.reload`, L458): é o único caminho de saída (botão Sair, sessão inválida, acesso alterado).

> [!NOTE]
> Esconder um botão não basta como controle: cada ação chama `exigir` de novo ao ser disparada. O teste `test/e2e/refatoracao.e2e.test.js` cobre o diálogo aberto à força sem permissão.

### 5.3 Carga do `localStorage` (issue #5): `interpretar`, `readStorage`, `carregar`

- **`interpretar(bruto)`** (L249): `JSON.parse` e `validarDadosV15` em `try`; devolve os dados com os contadores normalizados ou `null`.
- **`readStorage()`** (L258): `interpretar(localStorage.getItem(KEY))`; `null` se não houver, estiver ilegível ou o acesso lançar. Usada só por `syncFromStorage` (L300); se for `null`, o app mantém o que está em memória.
- **`carregar()`** (L267) devolve `{ dados, aviso, migracao? }`. Fluxo: (1) `getItem(KEY)` lançou (`catch`, L271): dados de exemplo, sem aviso; (2) a v15 existe e é válida (`salvo`, L276): usa; (3) a v15 existe e é ilegível: `setItem(KEY_CORROMPIDO, bruto)` (L278), dados de exemplo e `AVISO_CORROMPIDO` (se o `setItem` lançar, `AVISO_CORROMPIDO_SEM_COPIA`); a v15 não é sobrescrita; (4) sem v15, `getItem(KEY_V14)` (L287): sem v14, dados de exemplo sem aviso e sem gravar (R03); com v14, `migrarV14paraV15` (L288); ilegível: dados de exemplo e `AVISO_V14_ILEGIVEL`, nada gravado; válida: devolve os dados migrados e o relatório.
- **Quando roda.** Na v1.4 a carga acontecia ao abrir o script. Hoje só roda dentro de `iniciarPainel`, por `carregar()` (L1401), depois do login e uma única vez por página.
- **Quem grava a migração.** `aplicarCarga` (L1380), depois de `ligarEventosPainel`. A chave v14 só tem `getItem` (L287): não há `removeItem` dela em nenhum ponto de `app.js`.
- `persist` (L304) devolve `true` ou `false`; em caso de falha chama `notify` (L309). `syncFromStorage` (L300) é chamada antes de decidir qualquer alteração (seção 5.4), para não sobrescrever o que outra aba gravou.

```mermaid
flowchart TD
  A["carregar()"] --> B{"getItem KEY (v15)"}
  B -->|"valida"| U["usa a v15"]
  B -->|"ilegivel"| C["setItem KEY_CORROMPIDO, dados de exemplo, AVISO_CORROMPIDO ou SEM_COPIA"]
  B -->|"ausente"| D{"getItem KEY_V14"}
  D -->|"ausente"| E["dados de exemplo, sem aviso, nada gravado"]
  D -->|"ilegivel"| F["dados de exemplo, AVISO_V14_ILEGIVEL, nada gravado"]
  D -->|"valida"| G["migrarV14paraV15, aplicarCarga grava com persist, AVISO_MIGRADO se gravou"]
```

### 5.4 Produto, exclusão, movimentação, exportação e reset

Todas as ações abaixo começam por `exigir` ou `exigirOuFechar` e, quando vão alterar os dados, chamam `syncFromStorage` antes de decidir (padrão: exigir a permissão, sincronizar, validar, mutar, `persist`, `render`, `notify`).

#### `openProduct` e `saveProduct`

- **Linha:** `openProduct` (L698), `saveProduct` (L719).
- **Assinatura:** `openProduct(id?: number): void`; `saveProduct(event: SubmitEvent): void`.
- **`openProduct`:** `exigir('produto_editar')` (L699); `product-form` (L700) e `resetProductDialog` (L701); título "Editar produto" ou "Novo produto" (`product-dialog-title`, L703); preenche id, nome, SKU, categoria, preço e quantidade; `showModal` (L717). A categoria é a primeira de `CATEGORIAS` no cadastro (`CATEGORIAS[0]`, "Informática", L711), a do produto quando `CATEGORIAS.includes(p.category)` (L712) e vazia (sem seleção) quando a categoria gravada não está na lista, o que acontece com dado antigo (`input-category`, L710–L714). Sem id (ou com id inexistente, que cai em `find` vazio), abre em modo cadastro.
- **`saveProduct`, passo a passo:**
  1. `event.preventDefault()` (L720) e `exigirOuFechar('produto_editar', 'product-dialog')` (L721). Sem permissão ou sessão, o diálogo é fechado e nada acontece.
  2. `id = Number($('product-id').value)`; vazio vira `0` e significa cadastro (L722).
  3. `syncFromStorage()` (L725): decide sobre o que está gravado, inclusive a unicidade do SKU.
  4. Edição (`id` truthy): se o produto não existe mais, `render` (L728), `showProductNotFound` (L729) e fim, sem `persist` e sem toast de sucesso (D6 corrigido). A busca `data.products.find` (L726) dá `null` em cadastro, quando `id` é `0`.
  5. `validarProduto` (`regras.js` L834) recebe nome, SKU, categoria, preço e quantidade crus, mais `data.products` e o `id` em edição (`id || null`, L733–L743). O preço vazio vira `NaN` (L732, L738) porque, com `novalidate`, `Number('')` seria `0`.
  6. Com erro (`!v.ok`, L744): `render` (L745) e `mostrarErrosProduto(v.erros)` (L746), que mostra a mensagem de cada campo e marca `aria-invalid` (L661–L662), desabilita `product-save-btn` se o preço tem erro (L665), mostra o toast de `notify` se algum erro não é do preço (L667) e dá `focus` ao primeiro campo com erro (L668). A função termina sem gravar, com o diálogo aberto.
  7. Edição: `Object.assign(p, v.produto)` (L750), isto é, nome, SKU, categoria, **preço** (D2 corrigido) e estoque já normalizados. Cadastro: usa `data.proximoIdProduto` como id (L752), faz `push` de `{ id: novoId, ...v.produto }` (L753) e sobe o contador (`data.proximoIdProduto = novoId + 1`, L754); ids nunca são reaproveitados (D10 corrigido).
  8. `gravado = persist()` (L756), `render` (L757), `close` (L758) e, só se gravou, `Produto atualizado.` ou `Produto cadastrado.` (L759).
- **O que `validarProduto` normaliza e recusa** (detalhe em 6.2): nome com `trim` e até 70 caracteres; SKU com `trim` e em maiúsculas, até 20 caracteres e único entre os produtos (a edição ignora o próprio produto); categoria exatamente igual a um item de `CATEGORIAS`; preço pelas regras de `validarPreco`; estoque inteiro seguro maior ou igual a zero.
- **Interação com `<form method="dialog">`:** o formulário é `method="dialog"` e tem `novalidate` (`index.html` L126). `event.preventDefault()` impede o fechamento automático: o diálogo só fecha pelo `close` do passo 8 ou quando `exigirOuFechar` nega. As restrições nativas (`required`, `min`, `step`) não bloqueiam mais o envio.

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8: SKU duplicado.** `saveProduct` (L719) passa a recusar SKU repetido, no cadastro e na edição (R09), por `validarProduto`: a mensagem `SKU já cadastrado.` aparece em `#input-sku-error`. A comparação ignora espaços nas pontas e diferença de maiúsculas e minúsculas, porque o SKU é gravado em maiúsculas. Histórico (v1.4): `saveProduct` não comparava o `sku` com os produtos existentes. Dados antigos com SKU repetido continuam sendo lidos; `atualizarAvisoSku` só os sinaliza.

- **Auxiliares do diálogo (issues #3 e #23).** `limparErroProduto(campoId)` (L646) limpa a mensagem e o `aria-invalid` de um campo e, no preço (`campoId === CAMPOS_PRODUTO.preco`, L648–L649), reabilita "Salvar produto"; é o listener de `input` dos cinco campos de `CAMPOS_PRODUTO` e de `change` na categoria (L1320–L1324). `limparErrosProduto` (L651) faz isso nos cinco campos. `mostrarErrosProduto` (L658) é descrita no passo 6 de `saveProduct`. `resetProductDialog` (L686) é o inverso de `showProductNotFound` mais `limparErrosProduto` (L696). Botões e `#product-fields` usam a classe `hidden` (`display: none !important`) porque `.button` e `.form-grid` definem `display` e o atributo `hidden` não os esconderia; os parágrafos de alerta usam o atributo `hidden`.

#### `removeProduct`, `confirmRemoveProduct` e auxiliares (issue #4)

- **`removeProduct(id)`** (L793): `exigir('produto_excluir')` (L794); `syncFromStorage` (L796); grava o produto e o índice da linha (lido antes de qualquer `render`) em `removeTarget` (L798–L801); `resetRemoveDialog` (L802). Produto ausente: `render`, `showModal` e `showRemoveNotFound` (L805–L807). Senão preenche `Excluir ${p.name} (${p.sku})? Esta ação não pode ser desfeita.` (L812), conta as movimentações com `contarMovimentacoes` (L810) e, se `n > 0`, mostra o aviso de `movementWarning` e troca o botão para "Excluir mesmo assim" (L813–L817); `showModal` (L818) e foco em `remove-cancel-btn` (L819). Não grava nada.
- **`confirmRemoveProduct()`** (L821): sem `removeTarget`, sai (L822); `exigirOuFechar('produto_excluir', 'remove-dialog')` (L823); `syncFromStorage` (L826); se o produto sumiu, `render` (L828) e `showRemoveNotFound` (L829) sem gravar. Senão guarda `antes = data.products` (L832), filtra com `filter` (L833), `gravado = persist()` (L834), desfaz com `data.products = antes` se não gravou (L836), `render` (L837), fecha o diálogo (`close`, L838) e, só se gravou, `Produto excluído.` (L839).
- **Auxiliares.** `movementWarning(n)` (L761): singular `Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".` e plural com `number(n)` (L764). `resetRemoveDialog` (L765) volta ao estado normal (aviso e alerta com `hidden`, porque `aria-describedby` lê o aviso mesmo oculto). `botoesExcluir` (L789) lista os botões `[data-remove]`. `restoreRemoveFocus` (L843) é o listener de `close` do diálogo: foco no "Excluir" da mesma linha (`find`, L847), senão na linha que ocupou o lugar (`Math.min`, L848), senão em `search-input` (L849); zera `removeTarget` (L850). O evento `close` é assíncrono.
- A exclusão não mexe em `data.movements`: as movimentações guardam `produtoId` e passam a mostrar "Produto removido" com "id N" (D5 corrigido na issue #5).

#### `openMovement`, `saveMovement` e a prévia de saldo

- **`openMovement`** (L853): `exigir('movimentar')` (L854); sem produtos, `Cadastre um produto antes de movimentar.` (L856) e não abre; senão `reset` do formulário, opções de `#move-product` com `escape` do nome e do SKU (L860–L865), `limparErros` (L866), `updateMovementBalance` (L867) e `showModal` (L868).
- **`updateMovementBalance`** (L873): escreve em `#move-balance` `Saldo atual: X un.` e, se `aplicarMovimentacao` aceitar a quantidade digitada (L880), acrescenta ` · Após a` entrada ou saída e o novo saldo (L883). `onMovementFieldChange` (L886) limpa o erro e atualiza a prévia; é o handler de `#move-product`, `#move-type` e `#move-quantity`.
- **`saveMovement`, passo a passo:**
  1. `event.preventDefault()` (L891) e `exigirOuFechar('movimentar', 'movement-dialog')` (L892);
  2. `syncFromStorage()` (L893);
  3. lê tipo, quantidade (`Number`), observação (`trim`) e o produto (L894–L897);
  4. `result = aplicarMovimentacao(p, type, quantity)` (L898): toda a validação (produto, tipo, quantidade inteira maior que zero e saída maior que o saldo) está em `regras.js`;
  5. erro: se `result.campo === 'quantidade'` (L900), `marcarInvalido` (L901) mostra a mensagem sob o campo, com foco; `mostrarErroMovimentacao` mostra a mensagem sob o campo do erro (`produto`, `tipo` ou `quantidade`), com foco nele; nada é gravado e o diálogo fica aberto;
  6. `p.stock = result.estoque` (L905) e `data.movements.push` (L906–L913) da movimentação `{id: data.proximoIdMovimentacao, produtoId: p.id, type, quantity, note, date}`, com `toISOString` (L912); o contador sobe com `data.proximoIdMovimentacao += 1` (L914);
  7. `persist()` (devolve `true` ou `false`), `render`, `close`; só se gravou, `Movimentação registrada com sucesso.` (tipo `sucesso`). Se a gravação falhou, `data` volta ao que estava antes da alteração e só o erro de `persist` aparece (issue #27).

> [!NOTE]
> **Corrigido na issue #27 (R04).** `saveMovement` e o reset de demonstração agora conferem o retorno de `persist()`, como `saveProduct` e `confirmRemoveProduct`: em falha não há mensagem de sucesso, a tela volta ao que está gravado e o erro fica na fila até ser fechado (a fila não sobrescreve, ao contrário do `notify` antigo).

#### `exportCsv`

- **Linha:** `exportCsv` (L920). **Assinatura:** `exportCsv(): void`.
- `exigir('exportar')` (L921); `montarCsvProdutos(filtered())` (L922), ou seja, o recorte atual de busca e categoria; `Blob` com o BOM UTF-8 (U+FEFF) antes do CSV (`new Blob`, L923); URL temporária (`createObjectURL`, L924); um `<a>` solto, com `download = 'stocklab-produtos.csv'` (L927) e `click` (L928); revoga a URL em 500 ms (`revokeObjectURL`, L929) e `Exportação concluída.` (L930). O link não é inserido no documento.
- O formato (cabeçalho `Código;Nome;Categoria;Preço;Estoque`, todas as células entre aspas, `;` e `\r\n`) vive em `montarCsvProdutos` (`regras.js` L453). Sem produtos no recorte, o arquivo só tem o cabeçalho e o toast aparece do mesmo jeito.

#### Reset da demonstração (listener de `reset-btn`)

- **Linha:** `reset-btn` (L1360), dentro de `ligarEventosPainel`.
- `exigir('restaurar')` (L1361); `confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')` (L1363); se confirmado: `data = initialData()` (L1367), `persist()` (L1368), limpa `search-input` (L1369) e `category-filter` (L1370), `render` (L1371), esconde `#storage-alert` (L1372, L1373) e `Dados da demonstração restaurados.` (L1374). Se cancelado, nada acontece.
- Grava só `KEY`: **não apaga** usuários nem permissões, a chave v14 nem as cópias `.corrompido`. Não muda de aba nem fecha diálogos.

### 5.5 Mensagens de `notify` e do alerta

| Linha | Mensagem | Função |
|---|---|---|
| L309 | `O navegador não conseguiu salvar os dados localmente.` | `persist` |
| L442 | `semPermissao` (o texto está em `semPermissao`, L132) | `exigir` |
| L667 | `Revise os campos do produto.` (tipo `aviso`; só quando algum erro não é do preço) | `mostrarErrosProduto` |
| L759 | `Produto atualizado.` e `Produto cadastrado.` (só se gravou) | `saveProduct` |
| L839 | `Produto excluído.` (só se gravou) | `confirmRemoveProduct` |
| L856 | `Cadastre um produto antes de movimentar.` | `openMovement` |
| — | (sem `notify`) `Selecione um produto válido.` (`regras.js` L33) e `Escolha o tipo de operação: entrada ou saída.` (`regras.js` L41) aparecem sob `move-product` e `move-type` | `mostrarErroMovimentacao` |
| L918 | `Movimentação registrada com sucesso.` | `saveMovement` |
| L930 | `Exportação concluída.` | `exportCsv` |
| L1038 | `Nome atualizado.` | `salvarNome` |
| L1090 | `Senha alterada.` | `trocarSenha` |
| L1154 | `Usuário ${n.usuario} criado.` | `criarUsuario` |
| L1172 | `Perfil de ${v.usuario.usuario} alterado para ${ROTULOS_PERFIL[perfil]}.` | `mudarPerfil` |
| L1191 | `Usuário ${v.usuario.usuario} ${v.usuario.ativo ? 'ativado' : 'desativado'}.` | `alternarAtivo` |
| L1251 | `Senha de ${alvo.usuario} redefinida.` | `redefinirSenha` |
| L1270 | `Permissões salvas.` | `salvarPermissoes` |
| L1374 | `Dados da demonstração restaurados.` | listener de `reset-btn` |

Outras mensagens, fora do `notify` ou repassadas de uma função de `regras.js`:

- `FALHA_GRAVAR_ACESSO` (L115) é o texto do toast quando uma gravação de acesso falha em `salvarAcesso`, `trocarSenha`, `criarUsuario` e `redefinirSenha` (`FALHA_GRAVAR_ACESSO`, L1007, L1078, L1140 e L1246) e do bloco `pa-erro` do primeiro acesso (`FALHA_GRAVAR_ACESSO`, L1608).
- `USE_MEU_PERFIL` (L131) é o toast de `abrirRedefinirSenha` e de `redefinirSenha` quando o alvo é o próprio usuário (`USE_MEU_PERFIL`, L1197 e L1218).
- Em `mudarPerfil`, `alternarAtivo` e `salvarPermissoes` o toast é `notify(v.erro, 'erro')` (L1165, L1184 e L1264), a mensagem devolvida por `validarAlteracaoUsuario` ou `validarPermissoes` (por exemplo `É preciso manter pelo menos um administrador ativo.`, `regras.js` L694, e `Permissões inválidas.`, `regras.js` L705).
- `Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.` (`regras.js` L671) é obtida com `validarAlteracaoUsuario([], id, {})` (L1202, em `abrirRedefinirSenha`) e com `validarAlteracaoUsuario(acesso.usuarios, id, {})` (L1240, em `redefinirSenha`).
- `A senha atual não confere.` (L1057) aparece no bloco `perfil-senha-erro`.
- Erros do produto, cada um no `${id}-error` do seu campo (`mostrarErrosProduto`, L661), com o texto de `validarProduto` (`regras.js` L834): `Informe o nome do produto.` (`regras.js` L841), `O nome do produto pode ter no máximo 70 caracteres.`, `Informe o SKU.`, `O SKU pode ter no máximo 20 caracteres.`, `SKU já cadastrado.`, `Escolha uma categoria da lista.` e `Informe uma quantidade inteira maior ou igual a zero.`; no preço, os de `validarPreco`: `Informe um preço maior que zero.` (`regras.js` L118), `Informe um preço de até R$ 1.000.000,00.` (`regras.js` L125) e `Informe o preço com no máximo 2 casas decimais.` (`regras.js` L132).
- Erro da quantidade, no campo `move-quantity-error`: `Informe uma quantidade inteira maior que zero.` (`regras.js` L53) e `maior que o saldo atual` (`regras.js` L73), com o texto `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`
- Alerta de produto não encontrado: `PRODUTO_NAO_ENCONTRADO` (L85), em `product-form-alert` e `remove-alert`.

### 5.6 Aba Perfil e acesso: o que cada função exige e valida

O resumo de cada função está na seção 4.11 e as mensagens de sucesso na seção 5.5; a descrição funcional completa está em [acesso-e-perfis.md](acesso-e-perfis.md) (seção 9). A tabela mostra como cada uma se protege no `app.js`.

| Função | Permissão exigida | Valida com | Efeito na sessão |
|---|---|---|---|
| `renderPerfil` (L935) | nenhuma; os painéis de usuários e de permissões só aparecem com `pode('gerenciar_usuarios')` | não aplicável | Não troca o nome digitado se o campo está em foco (`activeElement`, L941); a matriz só é redesenhada quando as permissões gravadas mudam (`assinaturaMatriz`, L959–L961) |
| `salvarNome` (L1019) | sessão válida (`sessaoOuEncerrar`) | `validarNomeExibicao` | Não derruba nenhuma sessão |
| `trocarSenha` (L1040) | sessão válida (`sessaoOuEncerrar`) | `senhaConfere` (senha atual) e `validarSenha` | `u.geracao += 1` (L1089) derruba as **outras** abas do usuário; esta aba recebe a sessão nova (`salvarAcesso(…, u)`, L1090) |
| `criarUsuario` (L1093) | `gerenciar_usuarios`, conferida antes (L1109) e depois (L1131) do hash | `validarNovoUsuario` e `validarSenha`, de novo depois do hash | Cria o usuário com `ativo: true` (L1149) e `geracao: 0` (L1150) |
| `mudarPerfil` (L1157) | `gerenciar_usuarios` | `validarAlteracaoUsuario` com `{perfil}` | Não derruba sessões; a aba é atualizada por `aplicarPermissoes` |
| `alternarAtivo` (L1175) | `gerenciar_usuarios` | `validarAlteracaoUsuario` com `{ativo}` | Desativar derruba as sessões do usuário (`sessaoValida` exige `ativo === true`) |
| `abrirRedefinirSenha` (L1194) | `gerenciar_usuarios` | recusa o próprio usuário (`USE_MEU_PERFIL`, L1197) e o alvo inexistente | Só abre o diálogo |
| `redefinirSenha` (L1213) | `gerenciar_usuarios`, conferida antes (L1215) e depois (L1235) do hash | `validarSenha` | `alvo.geracao += 1` (L1250) derruba as sessões do alvo |
| `salvarPermissoes` (L1254) | `gerenciar_usuarios` | `validarPermissoes` | Lê as marcas (`marcadas`, L1256–L1260) **antes** de `exigir` (L1261), que redesenha a aba com o que está gravado |

`comTrava` (L971) envolve `trocarSenha`, `criarUsuario` e `redefinirSenha` nos listeners de envio (`comTrava`, L1276, L1280 e L1284): um envio por vez, com o botão desabilitado enquanto o hash é calculado. `acessoAtual` (L995) relê o acesso e encerra a sessão se ele não estiver `ok`; `salvarAcesso` (L1004) grava, regrava a sessão se recebeu `sessaoNova` (L1011), revalida com `sessaoOuEncerrar` (L1012) e reaplica as permissões com `aplicarPermissoes` (L1015).

### 5.7 Tela de entrada

`mostrarEntrada` (L1429), `lerTentativas` (L1482), `entrarComSenha` (L1495) e `criarAdministrador` (L1551) são descritas passo a passo em [acesso-e-perfis.md](acesso-e-perfis.md), seções 3 a 5. Os quatro auxiliares simples (`desabilitarEntrada`, `mostrarAviso`, `mostrarErro` e `lerTentativas`) estão na tabela da seção 4.13. Dois pontos que importam para quem lê o código: `ocupado` (L1411) impede um segundo envio enquanto o PBKDF2 roda; e o listener `storage` da entrada (L1444) é registrado uma única vez (`ouvindoEntrada`, L1412) e refaz `mostrarEntrada` quando outra aba mexe em `KEY_ACESSO`.

## 6. API de `regras.js`

`regras.js` (938 linhas) reúne as regras puras, sem DOM, sem `localStorage` e sem rede. É um UMD mínimo: a função que envolve o arquivo publica `window.StockLabRegras` no navegador (`raiz.StockLabRegras`, `regras.js` L2–L9) e `module.exports` no Node. O objeto devolvido é congelado com `Object.freeze` (`regras.js` L902) e expõe **34 itens**: 26 funções e 8 constantes. O `index.html` carrega `regras.js` antes de `app.js` (`defer src="regras.js"`, `index.html` L9, e `defer src="app.js"`, `index.html` L10), e o `app.js` desestrutura 30 desses itens (`} = regras`, L71): 23 funções e 7 constantes. Não usa `PERMISSOES`, `permissoesDoPerfil`, `validarPreco` nem `validarCamposProduto` diretamente.

| Nome | Linha | Tipo | Papel | Quem usa no `app.js` |
|---|---|---|---|---|
| `aplicarMovimentacao` | `regras.js` L21 | função | Valida produto, tipo, quantidade e saldo e devolve o novo estoque, sem alterar o produto | `saveMovement`, `updateMovementBalance` |
| `calcularValorEmEstoque` | `regras.js` L87 | função | Valor do estoque: Σ preço × quantidade, em centavos inteiros | `desenharPainel` |
| `validarPreco` | `regras.js` L113 | função | Preço maior que zero, até R$ 1.000.000,00 e com no máximo 2 casas | nenhum uso direto (é chamada por `validarProduto`); está em `NECESSARIAS` |
| `contarMovimentacoes` | `regras.js` L148 | função | Conta as movimentações de um produto pelo id | `removeProduct` |
| `migrarV14paraV15` | `regras.js` L225 | função | Converte os dados da v1.4 (movimentação com nome) para a v1.5 (com `produtoId`) | `carregar` |
| `validarDadosV15` | `regras.js` L306 | função | Valida a forma da v15 e normaliza os contadores | `interpretar` |
| `produtoDaMovimentacao` | `regras.js` L361 | função | Diz como exibir o produto de uma movimentação (nome atual ou "Produto removido") | `linhaMovimentoPainel`, `linhaMovimentoTabela` |
| `LIMITE_ESTOQUE_BAIXO` | `regras.js` L390 | constante | `5`: abaixo disso o estoque é baixo | desestruturada (L64), sem uso direto |
| `situacaoDoEstoque` | `regras.js` L397 | função | Rótulo e classe da situação de um saldo (`zero`, `low`, `good`) | `renderProducts` |
| `produtosEmAlerta` | `regras.js` L405 | função | Produtos abaixo do limite, do menor para o maior saldo | `desenharPainel` |
| `totaisDoPainel` | `regras.js` L413 | função | Quantidade de produtos e soma dos saldos | `desenharPainel` |
| `ultimasMovimentacoes` | `regras.js` L425 | função | Movimentações da mais recente para a mais antiga; `n` opcional limita a quantidade | `desenharPainel`, `renderMovements` |
| `filtrarProdutos` | `regras.js` L436 | função | Filtro por categoria exata e busca (sem maiúsculas, acentos e espaços) no nome, no SKU ou na categoria | `filtered` |
| `montarCsvProdutos` | `regras.js` L453 | função | Texto do CSV dos produtos (sem BOM) | `exportCsv` |
| `validarCamposProduto` | `regras.js` L480 | função | Nome, SKU e estoque do formulário de produto. **Obsoleta** desde o cartão 21 (issue #23): mantida na API sem mudança de comportamento (U20, RP9) | nenhum uso (o formulário usa `validarProduto`) |
| `PERFIS` | `regras.js` L493 | constante | `['administrador', 'gestor', 'operador']` | `renderPerfil` (opções do perfil) |
| `ROTULOS_PERFIL` | `regras.js` L494 | constante | Rótulos dos perfis (Administrador, Gestor, Operador) | `aplicarPermissoes`, `renderPerfil`, `mudarPerfil` |
| `PERMISSOES` | `regras.js` L499 | constante | Os 6 ids de permissão | nenhum uso direto |
| `PERMISSOES_CONFIGURAVEIS` | `regras.js` L509 | constante | As 5 permissões que a matriz permite configurar (sem `gerenciar_usuarios`) | `renderPerfil` (matriz) |
| `ROTULOS_PERMISSAO` | `regras.js` L512 | constante | Rótulos das permissões | `renderPerfil` |
| `PERMISSOES_PADRAO` | `regras.js` L520 | constante | Permissões de Gestor e Operador no primeiro acesso | `criarAdministrador` |
| `normalizarUsuario` | `regras.js` L545 | função | Usuário sem espaços nas pontas e em minúsculas | `entrarComSenha` |
| `validarNomeExibicao` | `regras.js` L553 | função | Nome de exibição: 1 a 60 caracteres, sem caracteres de controle | `salvarNome`, `criarAdministrador` |
| `validarNovoUsuario` | `regras.js` L579 | função | Novo usuário: formato, unicidade, nome e perfil | `criarUsuario` |
| `validarSenha` | `regras.js` L605 | função | Senha de 8 a 128 caracteres, não só espaços, com confirmação | `trocarSenha`, `criarUsuario`, `redefinirSenha`, `criarAdministrador` |
| `permissoesDoPerfil` | `regras.js` L639 | função | Permissões efetivas de um perfil (falha fechada) | nenhum uso direto (é usada por `temPermissao`) |
| `temPermissao` | `regras.js` L650 | função | Verdadeiro só para usuário ativo cujo perfil tem a permissão | `pode`, `exigir` |
| `validarAlteracaoUsuario` | `regras.js` L664 | função | Simula mudança de perfil ou de situação e recusa deixar a lista sem administrador ativo | `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha` |
| `validarPermissoes` | `regras.js` L704 | função | Valida a configuração `{gestor, operador}` e a devolve em ordem canônica | `salvarPermissoes` |
| `validarDadosAcesso` | `regras.js` L748 | função | Valida o conteúdo de `stocklab.acesso.v15` | `lerAcesso`, `gravarAcesso` |
| `atrasoLogin` | `regras.js` L800 | função | Espera, em ms, antes da próxima tentativa de login | `entrarComSenha` |
| `CATEGORIAS` | `regras.js` L808 | constante | `['Informática', 'Escritório', 'Acessórios']`, congelada: as categorias do cadastro e do filtro, nesta ordem | `preencherCategorias`, `openProduct` |
| `validarProduto` | `regras.js` L834 | função | Valida e normaliza o produto do formulário (nome, SKU único, categoria, preço, estoque) e agrega os erros por campo | `saveProduct` |
| `skusDuplicados` | `regras.js` L890 | função | SKUs repetidos entre os produtos, com quantos produtos usam cada um; só informa | `atualizarAvisoSku` |

Auxiliares internos, **não exportados**: `PRECO_MAXIMO` (`regras.js` L103), `ehObjeto` (`regras.js` L162), `ehId` (`regras.js` L164), `temProp` (`regras.js` L165), `SEM_VINCULO` (`regras.js` L166), `camposDaMovimentacaoValidos` (`regras.js` L171), `produtosValidos` (`regras.js` L185), `maiorId` (`regras.js` L198), `USUARIO_FORMATO` (`regras.js` L529), `ERRO_USUARIO` (`regras.js` L530), `NOME_MAXIMO` (`regras.js` L532), `SENHA_MINIMO` (`regras.js` L533), `SENHA_MAXIMO` (`regras.js` L534), `ITERACOES_MINIMO` (`regras.js` L535), `ITERACOES_MAXIMO` (`regras.js` L536), `HEX_32` (`regras.js` L537), `HEX_64` (`regras.js` L538), `ehTexto` (`regras.js` L539), `tamanho` (`regras.js` L540), `CONTROLE` (`regras.js` L542), `usuarioGravadoValido` (`regras.js` L720) e, do cartão 21, `PRODUTO_NOME_MAXIMO` (`regras.js` L809, 70), `SKU_MAXIMO` (`regras.js` L810, 20) e `normalizarSku` (`regras.js` L813).

### 6.1 Notas sobre as funções do estoque

`aplicarMovimentacao(produto, tipo, quantidade)` valida nesta ordem: produto, tipo, quantidade, saldo. Não altera `produto`.

| Situação | Retorno |
|---|---|
| Entrada válida | `{ ok: true, estoque: produto.stock + quantidade }` |
| Saída válida (`quantidade <= stock`) | `{ ok: true, estoque: produto.stock - quantidade }` |
| Produto inválido (não objeto, sem `name` em texto ou sem `stock` inteiro seguro maior ou igual a zero) | `{ ok: false, estoque: null, campo: 'produto', erro }` com `Selecione um produto válido.` (`regras.js` L33) |
| Tipo diferente de `'entrada'` e `'saida'` (exato, sem `trim`) | `{ ok: false, estoque: stock, campo: 'tipo', erro }` com `Escolha o tipo de operação: entrada ou saída.` (`regras.js` L41) |
| Quantidade que não é número inteiro seguro maior que zero (texto, `NaN`, decimal, 0, negativa) | `{ ok: false, estoque: stock, campo: 'quantidade', erro }` com `Informe uma quantidade inteira maior que zero.` (`regras.js` L53) |
| Entrada que ultrapassa o maior inteiro seguro | `campo: 'quantidade'`, `erro` contém `ultrapassa o saldo máximo permitido` (`regras.js` L63) |
| Saída maior que o saldo | `campo: 'quantidade'`, `erro` contém `maior que o saldo atual` (`regras.js` L73) |

No sucesso o objeto tem só `ok` e `estoque`. O nome do produto entra cru na mensagem; a interface a exibe com `textContent` ou `notify`. O saldo nunca fica negativo.

- **`calcularValorEmEstoque(produtos)`**: soma `price × stock` em centavos inteiros (`Math.round(price * 100)` por item) e divide por 100 uma única vez no fim, sem erro de ponto flutuante. Se o argumento não for array, devolve `0`. Itens inválidos são ignorados (contribuem 0): elemento que não é objeto, `price` que não é número finito maior ou igual a zero, `stock` que não é inteiro seguro maior ou igual a zero. Não altera a entrada e não lança. Com a demonstração, o card mostra R$ 25.072,00.
- **`validarPreco(preco)`**: devolve `{ ok: true, preco }` ou `{ ok: false, campo: 'preco', erro }`, sem coerção de tipo (texto numérico é recusado). Ordem: (1) não é número finito maior que zero: `Informe um preço maior que zero.`; (2) maior que `PRECO_MAXIMO`: `Informe um preço de até R$ 1.000.000,00.`; (3) mais de 2 casas decimais (`Number(preco.toFixed(2)) !== preco`): `Informe o preço com no máximo 2 casas decimais.` Mais de 2 casas é recusado, não arredondado.
- **`contarMovimentacoes(movimentos, produto)`**: conta `m.produtoId === produto.id` (igualdade estrita). Entradas inválidas valem 0; nunca lança e não altera as entradas.
- **`migrarV14paraV15(v14)`**: converte `{products, movements}` da v1.4 (movimentação com `product` = nome). Devolve `{ ok: true, dados, relatorio }` ou `{ ok: false, erro }`; é tudo-ou-nada. Por movimentação, com igualdade exata do nome: 1 produto liga ao id; nenhum produto: `produtoId: null` com `semVinculo: 'nome-inexistente'`; 2 ou mais: `semVinculo: 'nome-repetido'`. Detalhes em [modelo-de-dados.md](modelo-de-dados.md) §4.1.
- **`validarDadosV15(dados)`**: valida a forma da v15 e normaliza `proximoIdProduto` e `proximoIdMovimentacao` (nunca abaixo do maior id usado mais um). Com a #29, a carga também recusa tipo, quantidade e data fora do formato quando presentes (`camposDaMovimentacaoValidos`, `regras.js` L171); não valida preço, estoque, categoria nem observação.
- **`produtoDaMovimentacao(movimento, produtos)`**: `{ vinculado: true, nome }` com o nome **atual** achado pelo id, ou `{ vinculado: false, rotulo, detalhe }` (`Produto removido` com `id N`, ou `Produto não identificado` para `nome-repetido`, com `nome registrado: <nome>`). Devolve texto sem escape: quem monta o HTML escapa.
- **`validarProduto(dados, produtos, idAtual)`** (cartão 21, issue #23): recebe `{nome, sku, categoria, preco, estoque}` crus, a lista de produtos gravados e o id em edição (`null` ou ausente no cadastro). Devolve `{ ok: true, produto: {name, sku, category, price, stock} }` ou `{ ok: false, erros: [{campo, mensagem}] }`, com no máximo um erro por campo, na ordem do formulário (nome, sku, categoria, preco, estoque). Regras, na ordem em que a função confere:

| Campo | Regra | Mensagem |
|---|---|---|
| `nome` | `trim`; obrigatório; no máximo 70 caracteres (`PRODUTO_NOME_MAXIMO`, contados por ponto de código); pode repetir | `Informe o nome do produto.` e `O nome do produto pode ter no máximo 70 caracteres.` |
| `sku` | `trim` e maiúsculas (`normalizarSku`); obrigatório; no máximo 20 caracteres (`SKU_MAXIMO`, depois de normalizar); único entre os produtos, comparando os dois lados normalizados e ignorando o produto `idAtual` | `Informe o SKU.`, `O SKU pode ter no máximo 20 caracteres.` e `SKU já cadastrado.` |
| `categoria` | exatamente um item de `CATEGORIAS` | `Escolha uma categoria da lista.` |
| `preco` | as regras de `validarPreco`, sem arredondar | as de `validarPreco` |
| `estoque` | número ou texto não vazio convertido com `Number`; inteiro seguro maior ou igual a 0; texto vazio não vira 0; `-0` vira 0 | `Informe uma quantidade inteira maior ou igual a zero.` |

  Itens da lista de produtos que não são objeto são ignorados. A unicidade não é exigida na carga dos dados (`validarDadosV15` não a confere): por isso existe `skusDuplicados`.
- **`skusDuplicados(produtos)`** (cartão 21): devolve um array novo com `{sku, quantidade}` para cada SKU (normalizado) usado por mais de um produto, na ordem da primeira ocorrência. SKU vazio, ausente ou que não é texto é ignorado. Não altera nem recusa nada.
- **`CATEGORIAS`** (cartão 21): lista congelada com `Informática`, `Escritório` e `Acessórios`; o app a usa para preencher o filtro e o cadastro (`preencherCategorias`) e para a categoria padrão do cadastro (`CATEGORIAS[0]`).

## 7. Eventos

Os listeners do painel são registrados uma única vez, em `ligarEventosPainel` (L1303), na primeira chamada de `iniciarPainel`; os da aba Perfil, em `ligarEventosPerfil` (L1272). Os da tela de entrada são registrados quando o script termina de carregar. A coluna "Permissão" mostra o que a ação exige, por `exigir` ou `exigirOuFechar`.

| Linha | Elemento | Evento | Handler | Permissão |
|---|---|---|---|---|
| L1273 | `perfil-nome-form` | `submit` | `salvarNome` | sessão válida |
| L1274 | `perfil-senha-form` | `submit` | `comTrava` com `trocarSenha` | sessão válida |
| L1278 | `novo-usuario-form` | `submit` | `comTrava` com `criarUsuario` | `gerenciar_usuarios` |
| L1282 | `senha-usuario-form` | `submit` | `comTrava` com `redefinirSenha` | `gerenciar_usuarios` |
| L1286 | `usuarios-tabela` | `change` | `mudarPerfil` (select `data-perfil-de`) | `gerenciar_usuarios` |
| L1290 | `usuarios-tabela` | `click` | `alternarAtivo` (`data-alternar-ativo`) ou `abrirRedefinirSenha` (`data-redefinir-senha`) | `gerenciar_usuarios` |
| L1296 | `permissoes-salvar` | `click` | `salvarPermissoes` | `gerenciar_usuarios` |
| L1305–L1307 | `.nav-link` (todos) | `click` | `tab(b.dataset.tab)` | nenhuma |
| L1308–L1311 | `[data-open-tab]` (hoje só "Ver todas") | `click` | `tab(b.dataset.openTab)` | nenhuma |
| L1313–L1316 | `[data-close]` (botões de Cancelar, ✕ e Fechar) | `click` | `$(b.dataset.close).close()` | nenhuma |
| L1318 | `add-btn` | `click` | `openProduct()` | `produto_editar` |
| L1319 | `product-form` | `submit` | `saveProduct` | `produto_editar` |
| L1320–L1324 | os 5 campos de `CAMPOS_PRODUTO` (`input-name`, `input-sku`, `input-category`, `input-price`, `input-stock`) | `input` (`change` na categoria) | `limparErroProduto` | nenhuma |
| L1325 | `product-table` | `click` | delegação: `openProduct(Number(edit.dataset.edit))` ou `removeProduct(Number(remove.dataset.remove))` | `produto_editar` ou `produto_excluir` |
| L1331 | `remove-confirm-btn` | `click` | `confirmRemoveProduct` | `produto_excluir` |
| L1332 | `remove-dialog` | `close` | `restoreRemoveFocus` | nenhuma |
| L1333 | `search-input` | `input` | `comProtecao(renderProducts)` | nenhuma |
| L1336 | `category-filter` | `change` | `comProtecao(renderProducts)` | nenhuma |
| L1339 | `move-btn` | `click` | `openMovement` | `movimentar` |
| L1340 | `movement-form` | `submit` | `saveMovement` | `movimentar` |
| L1341 | `move-product` | `change` | `onMovementFieldChange` | nenhuma |
| L1342 | `move-type` | `change` | `onMovementFieldChange` | nenhuma |
| L1343 | `move-quantity` | `input` | `onMovementFieldChange` | nenhuma |
| L1344 | `export-btn` | `click` | `exportCsv` | `exportar` |
| L1347 | `storage` (em `window`, painel) | `storage` | função inline (abaixo) | sessão válida |
| L1360 | `reset-btn` | `click` | função inline (seção 5.4) | `restaurar` |
| L1377 | `logout-btn` | `click` | `encerrarSessao(AVISO_SAIU)` | nenhuma |
| L1444 | `storage` (em `window`, entrada) | `storage` | função inline que refaz `mostrarEntrada` | nenhuma |
| L1620 | `login-form` | `submit` | `entrarComSenha` | nenhuma (tela de entrada) |
| L1621 | `primeiro-acesso-form` | `submit` | `criarAdministrador` | nenhuma (tela de entrada) |

**Listener `storage` do painel (L1347).** Reage a mudanças feitas em **outra aba**:

- chave nula (armazenamento limpo) ou `KEY_ACESSO` (L1348): `sessaoOuEncerrar` (L1349), `atual = s` (L1351), `aplicarPermissoes` (L1352) e `render` (L1353); se a sessão não vale mais, a página recarrega para o login;
- qualquer chave diferente de nula e de `KEY` termina aqui (L1355);
- chave nula ou `KEY`: `syncFromStorage` (L1356) e `render` (L1357) e, com o diálogo de movimentação aberto, `updateMovementBalance` (L1358).

Gravações na chave v14 e nas cópias `.corrompido` não disparam nada. O listener do painel só existe depois do login; o da entrada, só na tela de entrada (`!$('login-screen').hidden`, L1446).

UC-01 (consultar painel) não tem listener próprio: é a `render` de `iniciarPainel` e a aba `inicio`. UC-12 (persistir) é chamado de dentro das funções, não por evento.

## 8. Fluxos

### 8.1 Inicialização

O script roda depois do parse do HTML (`defer`). Primeiro a guarda de `NECESSARIAS` (L31); se `regras.js` estiver completo, o código registra os formulários de entrada (`login-form` L1620 e `primeiro-acesso-form` L1621) e decide pela sessão: `sessaoValida` (L1622) leva a `iniciarPainel(inicial, false)` (L1623) e, sem sessão válida, `mostrarEntrada` (L1624) mostra o login ou o primeiro acesso. Os dados do estoque só são lidos dentro de `iniciarPainel`, depois do login.

```mermaid
flowchart TD
  A["Script app.js executa (defer)"] --> B{"regras.js completo? NECESSARIAS"}
  B -->|"não"| C["aviso load-error e fim, nada é registrado"]
  B -->|"sim"| D["registra login-form e primeiro-acesso-form"]
  D --> E{"sessaoValida()"}
  E -->|"sim"| F["iniciarPainel(inicial, false)"]
  E -->|"não"| G["mostrarEntrada()"]
  G --> H{"temCripto e lerAcesso"}
  H -->|"sem cripto ou armazenamento bloqueado"| I["erro e formulários desabilitados"]
  H -->|"ok"| J["login: entrarComSenha"]
  H -->|"vazio ou corrompido"| K["primeiro acesso: criarAdministrador"]
  J --> L["iniciarPainel(s, true)"]
  K --> L
  F --> M["primeira vez: carregar, ligarEventosPainel, aplicarCarga"]
  L --> M
  M --> N["aplicarPermissoes e render"]
```

### 8.2 Salvar produto

Cobre UC-04 (cadastrar) e UC-05 (editar). O diálogo só fecha no fim do caminho de sucesso ou quando a permissão é negada; em erro de validação ele permanece aberto.

```mermaid
flowchart TD
  S["submit product-form"] --> PD["preventDefault"]
  PD --> EX{"exigirOuFechar produto_editar"}
  EX -->|"não"| FE["diálogo fechado, nada acontece"]
  EX -->|"sim"| SY["syncFromStorage"]
  SY --> ID{"id preenchido?"}
  ID -->|"edição"| F{"produto ainda existe?"}
  F -->|"não"| NF["render e showProductNotFound, sem persist"]
  F -->|"sim"| V["validarProduto com os 5 campos e os produtos gravados"]
  ID -->|"cadastro"| V
  V --> OK{"v.ok?"}
  OK -->|"não"| E1["render e mostrarErrosProduto: erro em cada campo, foco no primeiro, toast se não for só o preço"]
  OK -->|"sim"| G{"id preenchido?"}
  G -->|"edição"| U["Object.assign(p, v.produto)"]
  G -->|"cadastro"| P["push com id = proximoIdProduto e contador + 1"]
  U --> PS["gravado = persist()"]
  P --> PS
  PS --> R["render e close"]
  R --> N{"gravado?"}
  N -->|"sim"| N1["notify Produto atualizado. ou Produto cadastrado."]
  N -->|"não"| N2["só o toast de falha de persist"]
```

`mostrarErrosProduto` mostra todos os erros de uma vez, e o erro de preço e o aviso "Revise os campos do produto." podem aparecer juntos: o código desabilita `product-save-btn` (L665) e chama `notify` (L667) antes de focar o primeiro campo com erro. Em relação à develop sem o cartão 21, a validação passou a rodar depois de `syncFromStorage`, para que a unicidade do SKU seja decidida sobre o que está gravado.

### 8.3 Registrar movimentação

Fluxo de UC-07. A validação está inteira em `aplicarMovimentacao`; o `app.js` só decide como mostrar o erro.

```mermaid
flowchart TD
  S["submit movement-form"] --> PD["preventDefault"]
  PD --> EX{"exigirOuFechar movimentar"}
  EX -->|"não"| FE["diálogo fechado"]
  EX -->|"sim"| SY["syncFromStorage"]
  SY --> AM["result = aplicarMovimentacao(p, type, quantity)"]
  AM --> OK{"result.ok?"}
  OK -->|"não, campo quantidade"| E1["marcarInvalido sob Quantidade, diálogo aberto, nada gravado"]
  OK -->|"não, produto ou tipo"| E2["mostrarErroMovimentacao sob Produto ou Tipo, diálogo aberto, nada gravado"]
  OK -->|"sim"| ST["p.stock = result.estoque"]
  ST --> PUSH["push com produtoId, type, quantity, note e date ISO"]
  PUSH --> PS["persist()"]
  PS --> G{"gravou?"}
  G -->|"não"| GF["data volta ao estado anterior, render e close, só o erro de persist"]
  G -->|"sim"| R["render e close"]
  R --> N["notify Movimentação registrada com sucesso. (sucesso)"]
```

### 8.4 Excluir produto

"Excluir" só abre a confirmação; a exclusão acontece em `confirmRemoveProduct`, com permissão, sincronização antes de decidir e `persist()` checado.

```mermaid
flowchart TD
  A["click em data-remove"] --> X0{"exigir produto_excluir"}
  X0 -->|"não"| FE["toast Seu perfil não tem permissão..."]
  X0 -->|"sim"| B["removeProduct: syncFromStorage, removeTarget, resetRemoveDialog"]
  B --> P{"produto existe?"}
  P -->|"não"| NF["showRemoveNotFound, só Fechar"]
  P -->|"sim"| W["descrição e contarMovimentacoes: aviso e Excluir mesmo assim se n > 0"]
  W --> F["showModal, foco em Cancelar"]
  F --> X{"Cancelar, ✕ ou Esc?"}
  X -->|"sim"| CL["close: restoreRemoveFocus"]
  X -->|"confirmar"| C2["confirmRemoveProduct: exigirOuFechar e syncFromStorage"]
  C2 --> Q{"produto ainda existe?"}
  Q -->|"não"| NF
  Q -->|"sim"| G["filter e gravado = persist()"]
  G --> R{"gravado?"}
  R -->|"não"| RB["rollback de data.products, sem toast de sucesso"]
  R -->|"sim"| OK["render, close e notify Produto excluído."]
  RB --> CL
  OK --> CL
```

### 8.5 Exportar CSV

O CSV usa `filtered`, portanto reflete a busca e a categoria selecionadas no momento do clique. Não grava nada no `localStorage`.

```mermaid
flowchart LR
  A["click export-btn"] --> X{"exigir exportar"}
  X -->|"não"| FE["toast de permissão"]
  X -->|"sim"| C["filtered: produtos do recorte atual"]
  C --> D["montarCsvProdutos: ponto e vírgula, CRLF, aspas em todas as células"]
  D --> E["Blob com BOM e URL temporária"]
  E --> F["link download stocklab-produtos.csv e click"]
  F --> G["revokeObjectURL após 500 ms"]
  F --> H["notify Exportação concluída."]
```

### 8.6 Restaurar dados da demonstração

Exige a permissão `restaurar` e pede confirmação. Os dados do estoque voltam ao estado inicial e são gravados, os filtros são limpos e o aviso da carga é escondido; a aba atual, os usuários e as demais chaves não mudam.

```mermaid
flowchart TD
  A["click reset-btn"] --> X{"exigir restaurar"}
  X -->|"não"| FE["toast de permissão"]
  X -->|"sim"| B{"confirm: Restaurar os dados iniciais da demonstração?"}
  B -->|"cancelar"| N["nada acontece"]
  B -->|"confirmar"| C["data = initialData()"]
  C --> D["persist() sem checar o retorno"]
  D --> E["limpa search-input e category-filter"]
  E --> F["render e esconde storage-alert"]
  F --> G["notify Dados da demonstração restaurados."]
```

### 8.7 Troca de aba

Os dois gatilhos (menu lateral, L1307, e o botão "Ver todas", L1311) chamam `tab(nome)`. Um nome fora de `TITULOS_ABAS` é ignorado sem efeito; a aba `perfil` também redesenha a aba Perfil.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant NL as nav-link
  participant T as tab
  participant R as render
  U->>NL: clique
  NL->>T: tab(b.dataset.tab)
  alt nome fora de TITULOS_ABAS
    T-->>NL: retorna sem efeito
  else nome válido
    T->>T: alterna active e hidden
    T->>T: grava crumb, page-title e page-description
    opt aba perfil
      T->>T: renderPerfil
    end
    T->>R: render()
    R-->>U: métricas, listas e tabelas atualizadas
  end
```

### 8.8 Ação com permissão

Toda ação protegida passa por `exigir` (ou `exigirOuFechar`, nos diálogos). A sessão e o perfil são relidos do armazenamento a cada ação, e não da última tela desenhada.

```mermaid
flowchart TD
  A["ação disparada: clique ou envio"] --> S["sessaoOuEncerrar: sessaoValida()"]
  S -->|"sessão inválida"| E["encerrarSessao(AVISO_SESSAO_ENCERRADA): recarrega para o login"]
  S -->|"válida"| AT["atual = sessão e aplicarPermissoes"]
  AT --> P{"temPermissao"}
  P -->|"não"| N["notify Seu perfil não tem permissão para ... e devolve false"]
  N --> D{"veio de um diálogo?"}
  D -->|"sim, exigirOuFechar"| C["fecha o diálogo"]
  D -->|"não"| X["fim"]
  P -->|"sim"| OK["devolve true: a ação continua"]
```

## 9. Dependências do DOM

A tabela completa de ids, atributos `data-*` e elementos esperados pelo JS está em [interface-html.md](interface-html.md) e não se repete aqui. Pontos relevantes para quem lê o JS:

- **Ids acoplados.** O JS usa os ids literais (`toast`, `crumb`, `page-title`, `metric-*`, `product-table`, `movement-table`, `*-dialog`, `*-form`, `input-*`, `move-*`, `login-*`, `pa-*`, `perfil-*`, `novo-*`, `redef-*`, entre outros) e monta os ids `tab-<nome>` por template (`tab-${name}`, L532). Renomear um id no HTML exige alterar o JS.
- **Atributos `data-*` do HTML:** `data-tab` (`index.html` L48 a `index.html` L52), lido como `dataset.tab` (L530), `data-open-tab` (L1309, `index.html` L71) e `data-close` (L1314, nos botões dos quatro diálogos).
- **Atributos `data-*` gerados pelo JS:** `data-edit` (L625) e `data-remove` (L628) na tabela de produtos; `data-usuario-id`, `data-perfil-de`, `data-alternar-ativo` e `data-redefinir-senha` na tabela de usuários (L956); `data-perfil` e `data-permissao` nas caixas da matriz (L963). A delegação da tabela de produtos lê `data-edit` (L1326) e `data-remove` (L1327); a da tabela de usuários lê `data-perfil-de` (L1287), `data-alternar-ativo` (L1291) e `data-redefinir-senha` (L1292); `salvarPermissoes` lê `data-perfil` e `data-permissao` em L1258.
- **Atributo `hidden` × classe `hidden`.** Elementos que o JS esconde com `.hidden = true` usam o atributo (`[hidden]` em `styles.css` L29, `display: none !important`): botões do cabeçalho (`add-btn` em L476 até `move-btn` em L479), painéis, blocos de erro. Botões de diálogo e `product-fields` usam a **classe** `hidden` (`classList.add('hidden')`, L674): `.button` e `.form-grid` definem `display` e o atributo não os esconderia (`.hidden` em `styles.css` L1). As seções de aba também usam a classe (L532).
- **Classes que o JS alterna:** `active` (L530, em `.nav-link`), `hidden` (L532, em `.tab-content`) e `visible` (em `#toast`, quando a fila tem itens).
- **Classes geradas nos templates:**
  - painel: `item-row` (L550), `item-name` (L548), `item-sub` (L548), `movement-meta` (L550), `movement-type` (L550, com `saida` quando a movimentação é saída), `qty-tag` (L583), `empty` (L584), `removed-detail` (L549) e `state-badge neutral` (L549, produto sem vínculo);
  - tabela de produtos: `state-badge` (L633) com `good`, `low` ou `zero`, `table-actions` (L631), `danger` no botão Excluir (L628) e `muted-cell` quando não há ação disponível (L632);
  - histórico (L557): `state-badge` com `good` (entrada) ou `low` (demais) e `removed-detail` (L556);
  - tabela de usuários (L956): `usuarios-acoes`, `state-badge` com `good` (ativo) ou `neutral` (inativo) e `table-actions`;
  - aviso de carga: `load-error` (L33).
- **Estilo inline gerado pelo JS:** só na linha de lista vazia da tabela de produtos (`style="text-align:center;padding:35px"`, L635).
- **`$(id)` sem o elemento:** `document.getElementById` devolve `null` e o acesso seguinte lança `TypeError`. O desenho está protegido por `comProtecao` (L595), mas os listeners e as ações **não**: um id ausente dentro de `ligarEventosPainel` (L1303) interrompe o registro dos listeners seguintes.
- Os significados visuais das classes estão em [css.md](css.md).

## 10. Pontos de extensão (onde estão os valores fixos)

| Valor fixo | Onde está |
|---|---|
| Limite de estoque baixo (`5`) | `LIMITE_ESTOQUE_BAIXO` em `regras.js` L390 (uma só ocorrência; `situacaoDoEstoque` e `produtosEmAlerta` o usam) |
| Duração dos avisos (sucesso 3500 ms, aviso 7000 ms; erro até fechar) | `AVISOS` (perto de `notify`) |
| Revogação da URL do CSV (500 ms) | `revokeObjectURL` (L929) |
| Nome do arquivo CSV | `stocklab-produtos.csv` (L927) |
| Colunas, separador (`;`), quebra de linha e aspas do CSV | `montarCsvProdutos` em `regras.js` L453 (`cabecalho`, `regras.js` L454); o BOM é acrescentado em `exportCsv` (`new Blob`, L923) |
| Quantidade de movimentações no painel (4) | `RECENTES_NO_PAINEL` (L99) |
| Categoria padrão do cadastro | `CATEGORIAS[0]` (L711), em `openProduct`; o valor `'Informática'` vem de `regras.js` L808 |
| Lista de categorias | `CATEGORIAS` em `regras.js` L808 (uma só ocorrência; `preencherCategorias`, L1299, preenche `category-filter` e `input-category`) |
| Limites do produto | `PRODUTO_NOME_MAXIMO` (`regras.js` L809, 70) e `SKU_MAXIMO` (`regras.js` L810, 20); o `maxlength` do HTML (`index.html` L136 e L141) repete os dois valores |
| Campos do formulário de produto | `CAMPOS_PRODUTO` (L91) |
| Tipos de movimentação | Não estão no JS do app: `move-type` (`index.html` L175, as opções) e `aplicarMovimentacao` (`regras.js` L21), que aceita só `entrada` e `saida` |
| Valores iniciais dos contadores de id (9 e 4) | `proximoIdProduto` (L226) e `proximoIdMovimentacao` (L227), em `initialData` |
| Chaves de armazenamento | `KEY` (L72), `KEY_V14` (L74), `KEY_CORROMPIDO` (L76), `KEY_ACESSO` (L100), `KEY_ACESSO_CORROMPIDO` (L101), `KEY_SESSAO` (L102), `KEY_TENTATIVAS` (L103), `KEY_AVISO_LOGIN` (L104) |
| Iterações do PBKDF2 (600 000) | `ITERACOES_PBKDF2` (L106) |
| Atraso do login | `atrasoLogin` em `regras.js` L800 |
| Limites de usuário, nome e senha | `USUARIO_FORMATO` (`regras.js` L529), `NOME_MAXIMO` (`regras.js` L532), `SENHA_MINIMO` (`regras.js` L533), `SENHA_MAXIMO` (`regras.js` L534), `ITERACOES_MINIMO` (`regras.js` L535) e `ITERACOES_MAXIMO` (`regras.js` L536) |
| Permissões padrão | `PERMISSOES_PADRAO` em `regras.js` L520 |
| Textos de aba | `TITULOS_ABAS` (L499–L525) |
| Mensagens de login, aviso e permissão | de `LOGIN_INVALIDO` (L107) até `semPermissao` (L132) |
| Textos do aviso da carga | `AVISO_CORROMPIDO` (L77), `AVISO_CORROMPIDO_SEM_COPIA` (L79), `AVISO_V14_ILEGIVEL` (L81) e `AVISO_MIGRADO` (L83) |
| Rótulos "Produto removido" e "Produto não identificado" | `produtoDaMovimentacao` em `regras.js` L361 |
| Moeda e idioma (`BRL`, `pt-BR`) | `money` (L230), `number` (L232), `toLocaleDateString` (L546) e `toLocaleString` (L557) |
| Texto do `confirm` do reset | `confirm` (L1363) |
| Dados de demonstração | `initialData` (L133–L228) |

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes.** `initialData` (L133): os estoques de exemplo não derivam das movimentações de exemplo. "Monitor LED 24" (`Monitor LED 24`, L169) tem estoque 2 e uma saída de 1, e "Caneta gel azul" (`Caneta gel azul`, L177) tem estoque 28 e uma entrada de 12. Efeito apenas informativo: o estoque não é recalculado a partir do histórico em nenhum ponto do código. As datas das movimentações de exemplo não têm fuso (`2026-11-18T10:05:00`, L207).

## 11. Histórico (v1.4)

Na v1.4 o `app.js` tinha 65 linhas (commit `ceb1b68`), com a maior parte das instruções concentrada em poucas linhas longas. O arquivo tinha a variável `currentTab`, escrita em `tab` e nunca lida, e as funções `status(p)` e a constante `titles` (dentro de `tab`) para a situação do estoque e os textos de aba. Não havia login nem permissões; a persistência era uma só chave (`stocklab.demo.v14`) e a carga acontecia ao abrir o script. As referências `Lnn` da versão anterior desta documentação eram desse arquivo e deixaram de valer: a v1.5 reformatou o arquivo (Prettier), a #29 moveu as regras do painel para `regras.js`, e a #30 acrescentou o acesso.

Para consultar o código da v1.4: `git show ceb1b68:app.js`. As correções feitas entre a v1.4 e a develop (D1 a D6, D10 e D11) estão em [regras-de-negocio.md](regras-de-negocio.md), seção 4.
