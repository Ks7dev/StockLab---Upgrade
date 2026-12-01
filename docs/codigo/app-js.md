# app.js — Referência do código JavaScript

Versão documentada: StockLab v1.5, branch develop no commit 9f2fa7c (app.js 1575 linhas, regras.js 836, index.html 210, styles.css 59). As referências app.js Lnnn, regras.js Lnnn e index.html Lnnn são desse commit; referências da v1.4 vêm marcadas com "(v1.4)".

[Voltar ao README](README.md)

Este documento descreve o que o `app.js` faz **hoje** na develop, função por função. Neste arquivo as referências `Lnnn` sem nome de arquivo são do `app.js` no commit 9f2fa7c; as de `regras.js` e de `index.html` levam sempre o nome do arquivo. Defeitos aparecem como estão, em caixas, sem correção no texto. Os ids `UC-xx`, `Rxx` e `Dx` seguem o catálogo do conjunto: casos de uso em [casos-de-uso.md](casos-de-uso.md) e regras em [regras-de-negocio.md](regras-de-negocio.md). O detalhe do login, da sessão e das permissões está em [acesso-e-perfis.md](acesso-e-perfis.md) e não se repete aqui. A estrutura dos dados está em [modelo-de-dados.md](modelo-de-dados.md), os ids e a marcação do HTML em [interface-html.md](interface-html.md) e as classes de estilo em [css.md](css.md).

## 1. Visão geral

- Todo o código está numa IIFE (função anônima autoinvocada) com `'use strict'` (L3), fechada por `})();` (L1575). Nada é exportado e nada é escrito em `window`: o arquivo só lê `window.StockLabRegras` (L29), `window.crypto` (L305) e registra listeners em `window` (L1297, L1394).
- **Guarda de carga.** `NECESSARIAS` (L4) lista as 23 funções de `regras.js` de que o app precisa. Se `window.StockLabRegras` não existir ou faltar alguma, o código cria um aviso com a classe `load-error` (L32), o coloca no início do `body` (`prepend`, L36) e termina. Nada mais é registrado.
- **Dois estágios.** A tela de entrada (login ou primeiro acesso) e o painel. O painel só nasce em `iniciarPainel` (L1345), chamado com uma sessão válida: ao abrir a página (`iniciarPainel(inicial, false)`, L1573) ou depois do login (`entrarComSenha`, L1445) ou do primeiro acesso (`criarAdministrador`, L1501). Até lá, `data` é `null` (L286) e `atual` também (L421): os dados do estoque nem são lidos do `localStorage`.
- **Assíncrono só na criptografia.** `derivarHash` (L310), `novaCredencial` (L330) e `senhaConfere` (L352) usam a Web Crypto, e as funções que as esperam também são `async`: `comTrava` (L931), `trocarSenha` (L1000), `criarUsuario` (L1053), `redefinirSenha` (L1173), `entrarComSenha` (L1445) e `criarAdministrador` (L1501). São 9 funções `async` no total; o resto do arquivo é síncrono.
- **HTML por template.** As listas e tabelas são montadas por template string e injetadas com `innerHTML`. Todo texto digitado pelo usuário que volta ao HTML passa por `escape` (L222): nome, SKU e categoria do produto (L560, L610), nome e usuário na tabela de usuários (L916). Entram sem `escape` apenas valores gerados pelo próprio código (ids numéricos, classes e rótulos fixos de `regras.js`, números formatados).
- **Sem tela pela metade.** `comProtecao` (L572) executa o desenho dentro de `try`; se um elemento faltar, registra o erro no console (`console.error`, L576) e mostra `AVISO_FALHA_TELA` (L85) em `#storage-alert` (L578), em vez de deixar a tela incompleta. `render` (L583) e os listeners de `search-input` (L1283) e de `category-filter` (L1286) passam por ela.
- **Sem módulos nem rede.** Não há `import`, `require`, `fetch` nem `XMLHttpRequest`. O `index.html` carrega `regras.js` e depois `app.js`, ambos com `defer` (`index.html` L9 e `index.html` L10), portanto o DOM já existe quando o código roda.
- **Estilo.** O arquivo é formatado com o Prettier da versão fixada em `package.json` (`format:check` cobre `app.js`, `regras.js` e `test/**/*.js`): uma instrução por linha, ao contrário da v1.4.

### 1.1 Dependências de runtime

| Recurso | Onde é usado |
|---|---|
| DOM: `document.getElementById`, `querySelectorAll`, `classList`, `dataset`, `closest`, `createElement`, `addEventListener` | `document.getElementById` (L218), `querySelectorAll` (L518), `classList` (L519), `dataset` (L519), `closest` (L1247), `createElement` (L885), `addEventListener` (L1233) |
| `localStorage` | `localStorage.getItem` (L259), `localStorage.setItem` (L295) e a cópia da carga ilegível (`localStorage.setItem`, L267) |
| `sessionStorage` (sessão, tentativas e aviso, por aba) | `sessionStorage.getItem` (L386), `sessionStorage.setItem` (L399), `sessionStorage.removeItem` (L444) |
| `crypto.subtle` e `crypto.getRandomValues` (Web Crypto) | `crypto.subtle.importKey` (L311), `crypto.subtle.deriveBits` (L318), `crypto.getRandomValues` (L331); a detecção é `temCripto` (L304) |
| `TextEncoder` | `TextEncoder` (L313) |
| `JSON.parse` / `JSON.stringify` | `JSON.parse` (L240), `JSON.stringify` (L295) |
| `toLocaleString` e `toLocaleDateString` com `'pt-BR'` | `toLocaleString` (L220), `toLocaleDateString` (L535), `toLocaleString` (L546) |
| `window.confirm` | `confirm` (L1313) |
| `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL` | `Blob` (L883), `URL.createObjectURL` (L884), `URL.revokeObjectURL` (L889) |
| `HTMLDialogElement`: `showModal()` e `close()` | `showModal` (L672), `close` (L439) |
| `setTimeout` / `clearTimeout` | `setTimeout` (L486), `clearTimeout` (L485), `setTimeout` (L889) |
| `location.reload` | `location.reload` (L447) |
| `Date` | `Date.now` (L1449), `toISOString` (L872) |
| Evento `storage` entre abas | `window.addEventListener` (L1297) no painel e `window.addEventListener` (L1394) na entrada |

## 2. Mapa do arquivo por linhas

O arquivo tem 86 funções de módulo (67 declarações `function` ou `async function` e 19 `const` com arrow function), listadas na seção 4. Funções internas, declaradas dentro de outras, não entram na contagem: por exemplo `terminar` dentro de `criarAdministrador` e `caixa` dentro de `renderPerfil`.

| Linhas | Conteúdo |
|---|---|
| L1 | Comentário de cabeçalho: `StockLab v1.5` |
| L2–L3 | Abertura da IIFE e `'use strict'` |
| L4–L37 | `NECESSARIAS` e a guarda de carga (aviso `load-error`) |
| L38–L69 | Desestruturação de `regras` (29 itens: 23 funções de `NECESSARIAS` e 6 constantes) |
| L70–L121 | Chaves de armazenamento, avisos, mensagens e `ACOES` (seção 3) |
| L122–L217 | `initialData`: dados de demonstração |
| L218–L236 | Helpers: `$`, `money`, `number`, `escape`, `listaOuVazio` |
| L237–L301 | Carga e gravação: `interpretar`, `readStorage`, `carregar`, `syncFromStorage`, `persist` |
| L302–L478 | Bloco `Issue #30: login, sessão e permissões` (L302) |
| L303–L358 | Criptografia: `temCripto`, `derivarHash`, `novaCredencial`, `senhaConfere` |
| L359–L456 | Acesso e sessão: `lerAcesso`, `sessaoValida`, `exigir`, `encerrarSessao` |
| L457–L478 | `aplicarPermissoes` |
| L479–L531 | `removeTarget`, `notify`, `TITULOS_ABAS` e `tab` |
| L532–L621 | Desenho: `linhaMovimentoPainel`, `desenharPainel`, `comProtecao`, `render`, `renderProducts`, `renderMovements` |
| L622–L812 | Diálogo de produto (`openProduct`, `saveProduct`) e exclusão (`removeProduct`, `confirmRemoveProduct`) |
| L813–L879 | Movimentação: `openMovement`, `saveMovement` |
| L880–L891 | `exportCsv` |
| L892–L1257 | Bloco `Issue #30: aba Perfil e acesso` (L892): `renderPerfil` até `ligarEventosPerfil` |
| L1258–L1328 | `ligarEventosPainel` |
| L1329–L1359 | `aplicarCarga` e `iniciarPainel` |
| L1360–L1569 | Bloco `Tela de entrada (login e primeiro acesso)` (L1360): `mostrarEntrada`, `entrarComSenha`, `criarAdministrador` |
| L1570–L1574 | Início: listeners de `login-form` (L1570) e `sessaoValida` (L1572) |
| L1575 | Fechamento da IIFE: `})();` |

## 3. Constantes e estado de módulo

Os textos longos de aviso e de erro não são copiados aqui: a coluna "Valor / papel" cita a constante, e o literal está na linha indicada do código.

### 3.1 Constantes

| Nome | Linha | Valor / papel |
|---|---|---|
| `NECESSARIAS` | L4–L28 | As 23 funções de `regras.js` que precisam existir; se faltar alguma, a guarda de L30 mostra o aviso `load-error` |
| `regras` | L29 | `window.StockLabRegras`, desestruturado em `} = regras` (L69) |
| `KEY` | L70 | `'stocklab.demo.v15'`: chave do `localStorage` com o estoque (R01) |
| `KEY_V14` | L72 | `'stocklab.demo.v14'`: só lida, uma vez, para migrar; nunca gravada nem apagada |
| `KEY_CORROMPIDO` | L74 | `'stocklab.demo.v15.corrompido'`: recebe a cópia literal da v15 ilegível |
| `AVISO_CORROMPIDO` | L75 | Aviso da carga: v15 ilegível, com cópia guardada à parte |
| `AVISO_CORROMPIDO_SEM_COPIA` | L77 | Aviso da carga: v15 ilegível e a cópia também falhou |
| `AVISO_V14_ILEGIVEL` | L79 | Aviso da carga: v14 ilegível, mantida como estava |
| `AVISO_MIGRADO` | L81 | `'Os dados da versão 1.4 foram atualizados para a versão 1.5.'` |
| `PRODUTO_NAO_ENCONTRADO` | L83 | `'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.'`; usado em `mostrarProdutoNaoEncontrado` |
| `AVISO_FALHA_TELA` | L85 | `'Não foi possível exibir todos os dados na tela. Recarregue a página.'`; usado em `comProtecao` |
| `RECENTES_NO_PAINEL` | L88 | `4`: quantas movimentações a Visão geral mostra |
| `KEY_ACESSO` | L89 | `'stocklab.acesso.v15'`: usuários e permissões (`localStorage`) |
| `KEY_ACESSO_CORROMPIDO` | L90 | `'stocklab.acesso.v15.corrompido'`: cópia do acesso ilegível |
| `KEY_SESSAO` | L91 | `'stocklab.sessao.v15'`: `{usuarioId, geracao}` no `sessionStorage` |
| `KEY_TENTATIVAS` | L92 | `'stocklab.tentativas.v15'`: `{falhas, liberarEm}` no `sessionStorage` |
| `KEY_AVISO_LOGIN` | L93 | `'stocklab.aviso-login.v15'`: texto de uso único para a tela de entrada |
| `ITERACOES_PBKDF2` | L95 | `600000`: iterações do PBKDF2 (a linha de comentário acima cita a recomendação da OWASP) |
| `LOGIN_INVALIDO` | L96 | `'Usuário ou senha inválidos.'` |
| `AVISO_SAIU` | L97 | `'Você saiu do StockLab.'` |
| `AVISO_SESSAO_ENCERRADA` | L98 | `'Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.'` |
| `AVISO_ACESSO_CORROMPIDO` | L100 | Aviso do primeiro acesso depois de um acesso ilegível |
| `ADMIN_JA_CRIADO` | L102 | Aviso quando outra aba criou o administrador |
| `FALHA_GRAVAR_ACESSO` | L104 | `'O navegador não conseguiu salvar os dados de acesso.'` |
| `ERRO_SEM_CRIPTO` | L106 | Erro quando o navegador não tem a criptografia necessária |
| `ERRO_ARMAZENAMENTO` | L108 | Erro quando o `localStorage` está bloqueado |
| `ACOES` | L112 | Objeto com os 6 textos das permissões, de `movimentar` a `gerenciar_usuarios` (L113–L118), usado por `semPermissao` |
| `USE_MEU_PERFIL` | L120 | `'Para trocar a sua senha, use Meu perfil.'` |
| `temCripto` | L304 | Booleano calculado uma vez: `window.crypto`, `crypto.subtle` e `crypto.getRandomValues` existem; falso desabilita o login (`ERRO_SEM_CRIPTO`) |
| `CREDENCIAL_FICTICIA` | L347 | `{salt, hash, iteracoes}` fixos, usados quando o usuário não existe (mesmo custo do PBKDF2) |
| `TITULOS_ABAS` | L488–L514 | Textos de cabeçalho das 5 abas (tabela na seção 5.1) |
| `FORMS_ENTRADA` | L1363 | `['login-form', 'primeiro-acesso-form']`: formulários desabilitados quando a entrada não pode funcionar |
| `inicial` | L1572 | Resultado de `sessaoValida()` ao abrir a página |

`carga` (o resultado de `carregar`) não é de módulo: é uma constante local de `iniciarPainel`, criada por `carregar` (L1351).

Das 29 constantes e funções que o app desestrutura de `regras`, `LIMITE_ESTOQUE_BAIXO` é desestruturada (L63) mas não tem nenhum outro uso no `app.js`: o limite vive só em `regras.js` (`situacaoDoEstoque`, `produtosEmAlerta`). `PERMISSOES` e `permissoesDoPerfil` nem são desestruturadas.

### 3.2 Estado (`let`)

| Nome | Linha | Tipo | Papel |
|---|---|---|---|
| `data` | L286 | `{products, movements, proximoIdProduto, proximoIdMovimentacao}` ou `null` | Estado único do estoque. É `null` até `data = carga.dados` (L1352); reatribuído por `syncFromStorage`, por `confirmRemoveProduct` (com rollback) e pelo reset de demonstração |
| `atual` | L421 | `{usuario, acesso}` ou `null` | Última leitura da sessão: **só para desenhar** (`pode`); as ações releem a sessão em `exigir` |
| `removeTarget` | L479 | `{id, index}` ou `null` | Produto do diálogo de exclusão e posição da linha na tabela; zerado em `restoreRemoveFocus` |
| `notificationTimer` | L480 | número (id do timer) | `setTimeout` do toast, reiniciado a cada `notify` |
| `assinaturaMatriz` | L893 | texto JSON ou `null` | Permissões que a matriz da aba Perfil desenhou; evita apagar marcas não salvas |
| `gestaoOcupada` | L894 | booleano | Trava de `comTrava`: um envio por vez na aba Perfil |
| `painelIniciado` | L1343 | booleano | Garante que `carregar` e `ligarEventosPainel` rodem uma única vez |
| `ocupado` | L1361 | booleano | Trava de `entrarComSenha` e `criarAdministrador` enquanto o hash é calculado |
| `ouvindoEntrada` | L1362 | booleano | Garante um só listener `storage` da tela de entrada |

> [!NOTE]
> **Comportamento atual**
> `escape` (L222) sombreia a função global `escape()` do navegador, mas só dentro da IIFE. Não há conflito prático, porque o código não usa a global: ao ler o arquivo, `escape` significa "escapar HTML".

## 4. Todas as funções de módulo (86)

As tabelas seguem a ordem do arquivo e cobrem as 86 funções de módulo. A coluna "Linha" é a da declaração. As marcadas (async) devolvem uma promessa. O que mudou desde a v1.4 é detalhado na seção 5.

### 4.1 Mensagens

| Função | Linha | Papel |
|---|---|---|
| `muitasTentativas` | L110 | Recebe os segundos de espera e devolve o texto `Muitas tentativas seguidas. Aguarde ${s} s e tente de novo.` do atraso de login |
| `semPermissao` | L121 | Recebe o id da permissão e devolve `Seu perfil não tem permissão para ${ACOES[p]}.` |

### 4.2 Dados e formatação

| Função | Linha | Papel |
|---|---|---|
| `initialData` | L122 | Devolve um objeto novo com os dados de demonstração: 8 produtos (ids 1 a 8), 3 movimentações (ids 1 a 3, ligadas por `produtoId`) e os contadores `proximoIdProduto: 9` e `proximoIdMovimentacao: 4` |
| `$` | L218 | Atalho de `document.getElementById`; sem checagem de nulo: um id ausente faz o acesso seguinte lançar `TypeError` |
| `money` | L219 | Formata um valor em reais no padrão pt-BR (`toLocaleString` com `currency: 'BRL'`) |
| `number` | L221 | Formata um número com separador de milhar pt-BR |
| `escape` | L222 | Troca `& < > " '` por entidades HTML (R28) |
| `listaOuVazio` | L235 | Devolve `itens.map(linha).join('')` ou, se a lista for vazia, o texto de lista vazia recebido |

### 4.3 Carga e gravação (issue #5)

| Função | Linha | Papel |
|---|---|---|
| `interpretar` | L238 | `JSON.parse` e `validarDadosV15` dentro de `try`: devolve os dados válidos (contadores normalizados) ou `null` |
| `readStorage` | L247 | `interpretar` sobre o texto de `KEY`; `null` se não houver, estiver ilegível ou o `localStorage` lançar |
| `carregar` | L256 | Carga única do estoque: v15 válida, v15 ilegível (cópia), migração da v1.4 ou dados de exemplo; devolve `{dados, aviso, migracao?}` |
| `syncFromStorage` | L289 | Relê `KEY` com `readStorage` e, se válido, substitui `data`; senão mantém o que está em memória |
| `persist` | L293 | Grava `data` em `KEY`; devolve `true` ou `false` e, em caso de falha, avisa por `notify` |

### 4.4 Criptografia (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `paraHex` | L307 | Bytes para texto hexadecimal |
| `deHex` | L309 | Texto hexadecimal para `Uint8Array` |
| `derivarHash` (async) | L310 | PBKDF2-HMAC-SHA-256, 256 bits, devolvidos em hexadecimal (64 caracteres) |
| `novaCredencial` (async) | L330 | Gera um salt de 16 bytes aleatórios e o hash com `ITERACOES_PBKDF2`: `{salt, hash, iteracoes}` |
| `hashesIguais` | L339 | Compara dois hashes em tempo constante (acumula as diferenças com XOR); tamanhos diferentes: `false` |
| `senhaConfere` (async) | L352 | Calcula o hash da senha com o `salt` e as `iteracoes` da credencial e o compara com `hashesIguais` |

### 4.5 Acesso e sessão (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `lerAcesso` | L359 | Lê `KEY_ACESSO` e valida com `validarDadosAcesso`; devolve o estado `vazio`, `ok` (com o acesso), `corrompido` (com o texto bruto) ou `indisponivel` |
| `gravarAcesso` | L374 | Valida com `validarDadosAcesso` e só então grava; estrutura inválida ou falha do `localStorage`: `false` |
| `lerSessao` | L384 | Lê `KEY_SESSAO` do `sessionStorage`; só aceita `usuarioId` e `geracao` inteiros seguros, senão `null` |
| `gravarSessao` | L397 | Grava `{usuarioId, geracao}` do usuário em `KEY_SESSAO` |
| `sessaoValida` | L406 | Relê a sessão e o acesso; vale se o usuário existe, está ativo e a `geracao` é igual; devolve `{usuario, acesso}` ou `null`; não grava nada |
| `sessaoOuEncerrar` | L416 | Devolve a sessão válida ou chama `encerrarSessao(AVISO_SESSAO_ENCERRADA)` |
| `pode` | L422 | Usa a última leitura (`atual`) e `temPermissao`; serve só para desenhar |
| `exigir` | L425 | Entrada de toda ação: relê a sessão, atualiza `atual`, reaplica as permissões na tela e, sem a permissão, avisa com `semPermissao` e devolve `false` |
| `exigirOuFechar` | L437 | `exigir` para ações vindas de um diálogo: se negar, fecha o diálogo |
| `encerrarSessao` | L442 | Remove a sessão, guarda o aviso em `KEY_AVISO_LOGIN` e recarrega a página |
| `iniciais` | L449 | Até duas letras maiúsculas do nome de exibição, para o avatar |
| `aplicarPermissoes` | L457 | Mostra nome, perfil e avatar na barra, esconde os botões sem permissão, fecha diálogos sem permissão e redesenha a aba Perfil se visível |

### 4.6 Tela e desenho (issue #29)

| Função | Linha | Papel |
|---|---|---|
| `notify` | L481 | Mostra o toast em `#toast` por 3500 ms (R29) |
| `tab` | L515 | Troca de aba: ignora nome desconhecido, atualiza menu, seções e cabeçalho com `TITULOS_ABAS`, desenha a aba Perfil e chama `render` |
| `linhaMovimentoPainel` | L532 | HTML de uma movimentação na lista "Últimas movimentações" da Visão geral |
| `linhaMovimentoTabela` | L541 | HTML de uma linha da tabela do histórico |
| `desenharPainel` | L548 | Escreve as métricas, a lista de alertas e as movimentações recentes e chama `renderProducts` e `renderMovements` |
| `comProtecao` | L572 | Executa uma função de desenho dentro de `try`; em erro, registra no console e mostra `AVISO_FALHA_TELA` |
| `render` | L583 | `comProtecao(desenharPainel)` |
| `filtered` | L586 | Produtos do recorte atual: `filtrarProdutos` com a busca e a categoria dos campos |
| `renderProducts` | L592 | Escreve o resumo e a tabela de produtos; botões Editar e Excluir só com a permissão |
| `renderMovements` | L615 | Escreve a tabela do histórico, da mais recente para a mais antiga |

### 4.7 Diálogo de produto

| Função | Linha | Papel |
|---|---|---|
| `clearPriceError` | L622 | Limpa o erro do preço e reabilita "Salvar produto"; também é o listener de `input` do preço |
| `showPriceError` | L626 | Mostra o erro no campo do preço, marca `aria-invalid`, dá foco e desabilita "Salvar produto" |
| `mostrarProdutoNaoEncontrado` | L631 | Mostra `PRODUTO_NAO_ENCONTRADO` num alerta, esconde os botões indicados e mostra e foca o "Fechar" (usada pelos diálogos de produto e de exclusão) |
| `showProductNotFound` | L639 | Aplica `mostrarProdutoNaoEncontrado` ao diálogo de produto |
| `resetProductDialog` | L646 | Volta o diálogo ao estado normal (alerta vazio, campos e botões visíveis, "Fechar" oculto) |
| `openProduct` | L658 | Abre o diálogo em modo cadastro (sem id) ou edição, depois de `exigir('produto_editar')` |
| `saveProduct` | L674 | Valida, sincroniza, cadastra ou atualiza o produto, grava e redesenha |

### 4.8 Exclusão (issue #4)

| Função | Linha | Papel |
|---|---|---|
| `movementWarning` | L721 | Texto do aviso de movimentações (singular se `n === 1`, plural com `number(n)`) |
| `resetRemoveDialog` | L725 | Volta o diálogo de exclusão ao estado normal (descrição visível, aviso e alerta ocultos, "Excluir produto", "Fechar" oculto) |
| `showRemoveNotFound` | L738 | Estado "não encontrado" do diálogo de exclusão: só o alerta e o "Fechar" |
| `botoesExcluir` | L749 | Lista os botões `[data-remove]` da tabela de produtos |
| `removeProduct` | L753 | Abre a confirmação (nada é apagado aqui), depois de `exigir('produto_excluir')` |
| `confirmRemoveProduct` | L781 | Exclui o produto: permissão, sincroniza, filtra, grava com rollback, redesenha e fecha |
| `restoreRemoveFocus` | L803 | Ao fechar o diálogo, devolve o foco à linha, à vizinha ou à busca e zera `removeTarget` |

### 4.9 Movimentação

| Função | Linha | Papel |
|---|---|---|
| `openMovement` | L813 | Abre o diálogo de movimentação, depois de `exigir('movimentar')`; sem produtos, avisa e não abre |
| `selectedMovementProduct` | L830 | Produto selecionado em `#move-product`, ou `undefined` |
| `updateMovementBalance` | L833 | Escreve em `#move-balance` o saldo atual e, se a quantidade for aceita, o saldo depois da operação |
| `onMovementFieldChange` | L846 | Limpa o erro da quantidade e atualiza a prévia do saldo |
| `saveMovement` | L850 | Valida com `aplicarMovimentacao`, ajusta o estoque, registra a movimentação e grava |

### 4.10 Exportação

| Função | Linha | Papel |
|---|---|---|
| `exportCsv` | L880 | Exporta os produtos do recorte atual em CSV, depois de `exigir('exportar')` |

### 4.11 Aba Perfil e acesso (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `renderPerfil` | L895 | Desenha usuário, perfil e nome; para quem gerencia usuários, também a tabela de usuários e a matriz de permissões |
| `comTrava` (async) | L931 | Um envio por vez (`gestaoOcupada`): desabilita o botão enquanto a ação roda |
| `limparErros` | L942 | Esvazia e esconde os blocos de erro e tira `aria-invalid` dos campos indicados |
| `marcarInvalido` | L949 | Mostra o erro, marca `aria-invalid` no campo e dá foco a ele |
| `acessoAtual` | L955 | Relê o acesso; se não estiver `ok`, encerra a sessão e devolve `null` |
| `salvarAcesso` | L964 | Grava o acesso, reaplica a sessão e a tela e avisa; falha de gravação: `FALHA_GRAVAR_ACESSO` |
| `salvarNome` | L979 | Valida e grava o nome de exibição do próprio usuário |
| `trocarSenha` (async) | L1000 | Exige a senha atual, valida a nova, grava e sobe a `geracao` |
| `criarUsuario` (async) | L1053 | Valida e cria um usuário com `proximoIdUsuario` |
| `mudarPerfil` | L1117 | Troca o perfil de um usuário, com `validarAlteracaoUsuario` |
| `alternarAtivo` | L1135 | Ativa ou desativa um usuário, com a mesma validação |
| `abrirRedefinirSenha` | L1154 | Abre o diálogo de nova senha para outro usuário |
| `redefinirSenha` (async) | L1173 | Valida a senha, grava e sobe a `geracao` do usuário alvo |
| `salvarPermissoes` | L1214 | Lê as marcas da matriz, valida com `validarPermissoes` e grava |
| `ligarEventosPerfil` | L1232 | Liga os formulários da aba Perfil, a tabela de usuários e o botão de permissões |

### 4.12 Painel: eventos e início

| Função | Linha | Papel |
|---|---|---|
| `ligarEventosPainel` | L1258 | Registra, uma única vez, todos os listeners do painel (seção 7) |
| `aplicarCarga` | L1330 | Grava a migração da v1.4 (uma vez) e mostra o aviso da carga em `#storage-alert` |
| `iniciarPainel` | L1345 | Mostra o painel; na primeira vez carrega os dados e liga os eventos; sempre aplica permissões e desenha |

### 4.13 Tela de entrada (issue #30)

| Função | Linha | Papel |
|---|---|---|
| `desabilitarEntrada` | L1364 | Desabilita os campos e botões dos formulários de entrada (`FORMS_ENTRADA`) |
| `mostrarAviso` | L1369 | Mostra ou esconde o aviso da tela de entrada (`#login-aviso`) |
| `mostrarErro` | L1374 | Mostra o erro de um formulário; limpa o texto antes para o leitor de tela anunciar de novo |
| `mostrarEntrada` | L1379 | Decide o que a tela de entrada mostra: sem criptografia, armazenamento bloqueado, acesso ilegível, login ou primeiro acesso |
| `lerTentativas` | L1432 | Lê `{falhas, liberarEm}` de `KEY_TENTATIVAS`; inválido: zerado |
| `entrarComSenha` (async) | L1445 | Login: confere usuário e senha com atraso progressivo e abre o painel |
| `criarAdministrador` (async) | L1501 | Primeiro acesso: cria o administrador `admin` e abre o painel |

## 5. Funções novas ou alteradas desde a v1.4 (detalhe)

Esta seção detalha só o que foi criado ou mudou na carga (issue #5), na exclusão (issue #4), na refatoração (issue #29) e no acesso (issue #30). As demais funções estão descritas na tabela da seção 4. Convenção dos blocos: **Assinatura** em notação TypeScript inferida do uso (o código é JavaScript puro). `Product` e `Movement` estão em [modelo-de-dados.md](modelo-de-dados.md).

### 5.1 Refatoração do painel (issue #29)

A refatoração moveu as regras do painel para `regras.js`, com o mesmo comportamento: `totaisDoPainel`, `produtosEmAlerta`, `situacaoDoEstoque`, `ultimasMovimentacoes`, `filtrarProdutos`, `montarCsvProdutos` e `validarCamposProduto` (seção 6). No `app.js` ficaram o desenho, a proteção contra tela pela metade e a troca de aba.

#### `listaOuVazio`

- **Linha:** `listaOuVazio` (L235).
- **Assinatura:** `listaOuVazio(itens: T[], linha: (item: T) => string, vazio: string): string`
- **Efeitos:** nenhum (função pura): `itens.map(linha).join('')` ou o texto `vazio`.
- **Chamada por:** `desenharPainel`, `renderProducts` e `renderMovements`. Substitui os ternários de "lista vazia" que a v1.4 repetia em cada desenho.

#### `linhaMovimentoPainel` e `linhaMovimentoTabela`

Painel e histórico desenham a mesma movimentação de formas diferentes **de propósito** (comentário `Painel e histórico desenham a mesma movimentação` em L529–L531). As duas usam `produtoDaMovimentacao` (`regras.js`) para resolver o produto pelo id e devolvem uma string de HTML.

| Aspecto | `linhaMovimentoPainel` (L532) | `linhaMovimentoTabela` (L541) |
|---|---|---|
| Forma | `div.item-row` numa lista | `tr` com 5 células |
| Data | só o dia, `toLocaleDateString` (L535) | dia e hora, `toLocaleString` (L546) |
| Rótulo do tipo | `m.type === 'saida'` dá "Saída", qualquer outro valor dá "Entrada" (L534) | `m.type === 'entrada'` dá "Entrada" e badge `good`; qualquer outro valor dá "Saída" e badge `low` (L546) |
| Sinal e quantidade | ícone ↗ ou ↙, `-` ou `+` e `number(m.quantity)` (L539) | só `number(m.quantity)` (L546) |
| Produto sem vínculo | chip `state-badge neutral` em `item-name` e `removed-detail` em `item-sub` (L538) | chip `state-badge neutral` e `<small class="removed-detail">` (L545) |
| Observação | não mostra | `escape(m.note \|\| '—')` (L546) |

> [!NOTE]
> **D7 (parcialmente corrigido na v1.5, issue #29).** O tipo inválido não entra mais (R19), mas uma movimentação gravada sem o campo `type` (aceita pela carga) aparece como "Entrada" no painel (`m.type === 'saida'`, L534) e como "Saída" no histórico (`m.type === 'entrada'`, L546). Ver [regras-de-negocio.md](regras-de-negocio.md).

#### `desenharPainel`, `comProtecao` e `render`

- **Linha:** `desenharPainel` (L548), `comProtecao` (L572), `render` (L583).
- **Assinatura:** `desenharPainel(): void`, `comProtecao(desenhar: () => void): void`, `render(): void`.
- **Lê:** `data.products` e `data.movements`.
- **Escreve (DOM), em `desenharPainel`:**
  - `#metric-products` (L550) e `#metric-units` (L551) recebem `produtos` e `unidades` de `totaisDoPainel`;
  - `#metric-value` recebe `money(calcularValorEmEstoque(data.products))` (L552–L554);
  - `#metric-alerts` (L556) recebe a contagem de `produtosEmAlerta` e `#low-stock-list` (L557) recebe uma linha por produto em alerta, com nome, "SKU · categoria" e a tag `qty-tag` "N unidade(s)" (L560); lista vazia: `Nenhum produto em atenção neste momento.` (L561);
  - `#recent-movements` recebe as `RECENTES_NO_PAINEL` movimentações mais recentes, por `ultimasMovimentacoes` e `linhaMovimentoPainel` (L563–L567); lista vazia: `Ainda não há movimentações registradas.` (L566);
  - por fim chama `renderProducts` (L568) e `renderMovements` (L569).
- **`comProtecao`:** executa `desenhar()` em `try`; no `catch`, `console.error` (L576) e, em outro `try`, escreve `AVISO_FALHA_TELA` em `#storage-alert` e o mostra (L578–L579). `render` é só `comProtecao(desenharPainel)`; os listeners de `search-input` e `category-filter` usam `comProtecao(renderProducts)` (L1284, L1287).
- **Chamada por (`render`):** `tab`, `saveProduct`, `confirmRemoveProduct`, `removeProduct` (produto ausente), `saveMovement`, `salvarPermissoes`, o listener `storage`, o reset da demonstração e `iniciarPainel`.

Com os dados de demonstração: 8 produtos, 61 unidades, valor em estoque R$ 25.072,00 e 4 alertas, listados do menor para o maior saldo: Webcam Full HD (0), Monitor LED 24 (2), Mouse sem fio Pro (3) e Caderno executivo A5 (4). As movimentações recentes, da mais recente à mais antiga: Monitor LED 24 (saída, -1), Caneta gel azul (entrada, +12) e Mouse sem fio Pro (saída, -2).

#### `tab` e `TITULOS_ABAS`

- **Linha:** `tab` (L515).
- **Assinatura:** `tab(name: 'inicio' | 'produtos' | 'movimentacoes' | 'sobre' | 'perfil'): void`
- **Escreve / efeitos, na ordem do código:**
  1. Nome desconhecido: `Object.prototype.hasOwnProperty.call(TITULOS_ABAS, name)` (L517) é falso e a função termina **sem nenhum efeito** (D11 corrigido).
  2. Cada `.nav-link` recebe ou perde `active` conforme `b.dataset.tab === name` (L518–L519).
  3. Cada `.tab-content` recebe ou perde `hidden` conforme o id da seção seja diferente de `tab-<nome>`, montado por template (`s.id`, L520–L521).
  4. Desestrutura `TITULOS_ABAS[name]` em `[crumb, title, desc]` e escreve `#crumb`, `#page-title` e `#page-description` (L522–L525).
  5. Na aba `perfil`, chama `renderPerfil` (L526).
  6. Chama `render` (L527).
- **Chamada por:** os listeners de `.nav-link` e de `[data-open-tab]` (`tab(b.dataset.tab)` em L1261 e `tab(b.dataset.openTab)` em L1265). Não é chamada na carga: a aba exibida ao abrir é a do HTML (`nav-link active` em `index.html` L48 e, sem a classe `hidden`, `tab-inicio` em `index.html` L62; as outras quatro seções têm a classe, de `tab-produtos` em `index.html` L72 a `tab-perfil` em `index.html` L80).
- `tab` não altera `#search-input` nem `#category-filter`: os filtros sobrevivem à troca de aba.

Textos de `TITULOS_ABAS` (L488–L514), no formato `[crumb, título, descrição]`:

| Aba | Linhas | crumb | título (`#page-title`) | descrição (`#page-description`) |
|---|---|---|---|---|
| `inicio` | L489–L493 | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | L494–L498 | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | L499–L503 | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | L504–L508 | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |
| `perfil` | L509–L513 | Perfil e acesso | Perfil e acesso | Altere o seu nome e a sua senha. O administrador também gerencia usuários e permissões. |

> [!NOTE]
> **Corrigido na v1.5 (issue #29) — D11.** O comentário `D11: nome de aba desconhecido é ignorado, sem efeito colateral.` está em L516. Antes, `tab` desestruturava o objeto de títulos sem checar e lançava `TypeError` depois de já ter alterado as classes (v1.4). Com o HTML atual todos os `data-tab` e `data-open-tab` usam nomes válidos.

#### Auxiliares de erro e de produto não encontrado

- `limparErros(ids, camposInvalidos)` (L942) esvazia e esconde cada bloco de erro e tira `aria-invalid` dos campos. `marcarInvalido(erroId, texto, campoId)` (L949) chama `mostrarErro` (L950), marca o campo com `aria-invalid` (L951) e dá foco a ele (`focus`, L952). `mostrarErro(id, texto)` (L1374) limpa o texto antes de escrever (`textContent`, L1375), para o leitor de tela anunciar de novo, e mostra o bloco.
- Usos: o erro do preço do produto (`input-price-error`, em L623 e L627, por `clearPriceError` e `showPriceError`), o da quantidade da movimentação (`move-quantity-error`, em L826, L847 e L861, por `openMovement`, `onMovementFieldChange` e `saveMovement`), a aba Perfil e a tela de entrada.
- `mostrarProdutoNaoEncontrado(alertaId, ocultarIds, fecharId)` (L631) é a parte comum dos diálogos de produto e de exclusão: escreve `PRODUTO_NAO_ENCONTRADO` (L632), mostra o alerta com `hidden` (L633), esconde os botões indicados com a classe `hidden` (L634), tira `hidden` do botão "Fechar" (`classList.remove`, L635) e o foca (`focus`, L636). `showProductNotFound` (L639) e `showRemoveNotFound` (L738) só passam os ids de cada diálogo.

#### `ligarEventosPainel`, `aplicarCarga` e `iniciarPainel`

- `ligarEventosPainel` (L1258) registra todos os listeners do painel, uma única vez; chama `ligarEventosPerfil` (L1295). A lista completa está na seção 7.
- `aplicarCarga(carga)` (L1330) substitui o antigo bloco "Fim da carga" da v1.4: se há relatório de migração e `persist()` gravou (L1332), o aviso é `AVISO_MIGRADO` e, havendo movimentações sem produto (`sem`, L1333), acrescenta a contagem e a explicação sobre "Produto removido" e "Produto não identificado" (L1335); qualquer aviso é escrito em `#storage-alert` (L1339) e o elemento é exibido (L1340). Se a migração não gravou, fica só o toast de falha de `persist` e a migração roda de novo na próxima carga.
- `iniciarPainel(s, interativo)` (L1345):
  1. `atual = s`, esconde `#login-screen` e mostra `#layout` (L1346–L1348);
  2. só na primeira vez (`painelIniciado`, L1349): `carregar` (L1351), `data = carga.dados` (L1352), `ligarEventosPainel` (L1353) e `aplicarCarga` (L1354);
  3. sempre: `aplicarPermissoes` (L1356) e `render` (L1357);
  4. se `interativo` (login ou primeiro acesso), foca `#page-title` (L1358); ao abrir a página com sessão já válida, não.

### 5.2 Acesso (issue #30): o que toca o painel

O detalhe de cada passo está em [acesso-e-perfis.md](acesso-e-perfis.md); aqui só o papel de cada função dentro do `app.js`.

- `sessaoValida` (L406) não grava nada: relê sessão e acesso a cada chamada. Devolve `{usuario, acesso}` só se o usuário existe, está ativo e a `geracao` é a da sessão. É o que decide, ao abrir a página, entre `iniciarPainel` e `mostrarEntrada` (L1572–L1574).
- `exigir(p)` (L425) é a entrada de **toda** ação protegida. Chama `sessaoOuEncerrar`; se não há sessão, a página recarrega para o login. Com sessão, atualiza `atual` (L428), reaplica as permissões com `aplicarPermissoes` (L429) e testa `temPermissao` com a configuração relida (L430); sem a permissão, `notify(semPermissao(p))` e devolve `false`.
- `exigirOuFechar(permissao, dialogo)` (L437) é o mesmo para ações vindas de um diálogo (`saveProduct`, `confirmRemoveProduct`, `saveMovement`, `redefinirSenha`): quando `exigir` nega, o diálogo é fechado (`close`, L439).
- `pode(p)` (L422) usa a última leitura (`atual`) e **só serve para desenhar** (botões, painéis da aba Perfil). Nunca autoriza uma ação.
- `aplicarPermissoes` (L457) escreve nome, perfil e avatar na barra (`user-name`, L460–L464), esconde os botões sem permissão (`add-btn` L465, `reset-btn` L466, `export-btn` L467, `move-btn` L468), fecha os diálogos abertos cuja permissão se perdeu, de `product-dialog` a `senha-usuario-dialog` (L469–L475), e redesenha a aba Perfil com `renderPerfil` se ela estiver visível (L477). Como `exigir` a chama, as permissões mudam na tela mesmo sem recarregar.
- `encerrarSessao(aviso)` (L442) remove a sessão, guarda o aviso (`KEY_AVISO_LOGIN`) e recarrega a página (`location.reload`, L447): é o único caminho de saída (botão Sair, sessão inválida, acesso alterado).

> [!NOTE]
> Esconder um botão não basta como controle: cada ação chama `exigir` de novo ao ser disparada. O teste `test/e2e/refatoracao.e2e.test.js` cobre o diálogo aberto à força sem permissão.

### 5.3 Carga do `localStorage` (issue #5): `interpretar`, `readStorage`, `carregar`

- **`interpretar(bruto)`** (L238): `JSON.parse` e `validarDadosV15` em `try`; devolve os dados com os contadores normalizados ou `null`.
- **`readStorage()`** (L247): `interpretar(localStorage.getItem(KEY))`; `null` se não houver, estiver ilegível ou o acesso lançar. Usada só por `syncFromStorage` (L289); se for `null`, o app mantém o que está em memória.
- **`carregar()`** (L256) devolve `{ dados, aviso, migracao? }`. Fluxo: (1) `getItem(KEY)` lançou (`catch`, L260): dados de exemplo, sem aviso; (2) a v15 existe e é válida (`salvo`, L265): usa; (3) a v15 existe e é ilegível: `setItem(KEY_CORROMPIDO, bruto)` (L267), dados de exemplo e `AVISO_CORROMPIDO` (se o `setItem` lançar, `AVISO_CORROMPIDO_SEM_COPIA`); a v15 não é sobrescrita; (4) sem v15, `getItem(KEY_V14)` (L276): sem v14, dados de exemplo sem aviso e sem gravar (R03); com v14, `migrarV14paraV15` (L277); ilegível: dados de exemplo e `AVISO_V14_ILEGIVEL`, nada gravado; válida: devolve os dados migrados e o relatório.
- **Quando roda.** Na v1.4 a carga acontecia ao abrir o script. Hoje só roda dentro de `iniciarPainel`, por `carregar()` (L1351), depois do login e uma única vez por página.
- **Quem grava a migração.** `aplicarCarga` (L1330), depois de `ligarEventosPainel`. A chave v14 só tem `getItem` (L276): não há `removeItem` dela em nenhum ponto de `app.js`.
- `persist` (L293) devolve `true` ou `false`; em caso de falha chama `notify` (L298). `syncFromStorage` (L289) é chamada antes de decidir qualquer alteração (seção 5.4), para não sobrescrever o que outra aba gravou.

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

- **Linha:** `openProduct` (L658), `saveProduct` (L674).
- **Assinatura:** `openProduct(id?: number): void`; `saveProduct(event: SubmitEvent): void`.
- **`openProduct`:** `exigir('produto_editar')` (L659); `product-form` (L660) e `resetProductDialog` (L661); título "Editar produto" ou "Novo produto" (`product-dialog-title`, L663); preenche id, nome, SKU, categoria (padrão `'Informática'`, L669), preço e quantidade; `showModal` (L672). Sem id (ou com id inexistente, que cai em `find` vazio), abre em modo cadastro.
- **`saveProduct`, passo a passo:**
  1. `event.preventDefault()` (L675) e `exigirOuFechar('produto_editar', 'product-dialog')` (L676). Sem permissão ou sessão, o diálogo é fechado e nada acontece.
  2. `id = Number($('product-id').value)`; vazio vira `0` e significa cadastro (L677).
  3. `validarCamposProduto` valida nome, SKU e estoque (L680); o preço vai por `validarPreco`, e campo vazio vira `NaN` porque, com `novalidate`, `Number('')` seria `0` (L685).
  4. Preço inválido: `showPriceError` (L686). Outros campos inválidos: toast `Revise os campos do produto.` (L687). Qualquer falha (`!preco.ok || !campos.ok`, L688) termina a função, sem sincronizar nem gravar, com o diálogo aberto.
  5. `syncFromStorage()` (L691): decide sobre o que está gravado.
  6. Edição (`id` truthy): se o produto não existe mais, `render` (L695), `showProductNotFound` (L696) e fim, sem `persist` e sem toast de sucesso (D6 corrigido). Se existe, atribui nome, SKU, categoria, **preço** (D2 corrigido, `p.price = preco.preco`, L702) e estoque.
  7. Cadastro: usa `data.proximoIdProduto` como id (L705), faz `push` e sobe o contador (`data.proximoIdProduto = novoId + 1`, L714); ids nunca são reaproveitados (D10 corrigido).
  8. `gravado = persist()` (L716), `render` (L717), `close` (L718) e, só se gravou, `Produto atualizado.` ou `Produto cadastrado.` (L719).
- **Interação com `<form method="dialog">`:** o formulário é `method="dialog"` e tem `novalidate` (`index.html` L125). `event.preventDefault()` impede o fechamento automático: o diálogo só fecha pelo `close` do passo 8 ou quando `exigirOuFechar` nega. As restrições nativas (`required`, `min`, `step`) não bloqueiam mais o envio.

> [!WARNING]
> **Comportamento atual / defeito conhecido — D8: SKU duplicado permitido.** `saveProduct` (L674) não compara o `sku` com os produtos existentes, nem no cadastro nem na edição: dois produtos podem ter o mesmo SKU (R09). O cartão 21 (PR #43) passa a recusar SKU repetido; esta documentação descreve a develop sem ele.

- **Auxiliares do diálogo (issue #3).** `clearPriceError` (L622) limpa o erro e reabilita "Salvar produto"; é também o listener de `input` do preço (L1274). `showPriceError` (L626) mostra o erro, marca o campo e desabilita "Salvar produto". `resetProductDialog` (L646) é o inverso de `showProductNotFound` mais `clearPriceError`. Botões e `#product-fields` usam a classe `hidden` (`display: none !important`) porque `.button` e `.form-grid` definem `display` e o atributo `hidden` não os esconderia; os parágrafos de alerta usam o atributo `hidden`.

#### `removeProduct`, `confirmRemoveProduct` e auxiliares (issue #4)

- **`removeProduct(id)`** (L753): `exigir('produto_excluir')` (L754); `syncFromStorage` (L756); grava o produto e o índice da linha (lido antes de qualquer `render`) em `removeTarget` (L758–L761); `resetRemoveDialog` (L762). Produto ausente: `render`, `showModal` e `showRemoveNotFound` (L765–L767). Senão preenche `Excluir ${p.name} (${p.sku})? Esta ação não pode ser desfeita.` (L772), conta as movimentações com `contarMovimentacoes` (L770) e, se `n > 0`, mostra o aviso de `movementWarning` e troca o botão para "Excluir mesmo assim" (L773–L777); `showModal` (L778) e foco em `remove-cancel-btn` (L779). Não grava nada.
- **`confirmRemoveProduct()`** (L781): sem `removeTarget`, sai (L782); `exigirOuFechar('produto_excluir', 'remove-dialog')` (L783); `syncFromStorage` (L786); se o produto sumiu, `render` (L788) e `showRemoveNotFound` (L789) sem gravar. Senão guarda `antes = data.products` (L792), filtra com `filter` (L793), `gravado = persist()` (L794), desfaz com `data.products = antes` se não gravou (L796), `render` (L797), fecha o diálogo (`close`, L798) e, só se gravou, `Produto excluído.` (L799).
- **Auxiliares.** `movementWarning(n)` (L721): singular `Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".` e plural com `number(n)` (L724). `resetRemoveDialog` (L725) volta ao estado normal (aviso e alerta com `hidden`, porque `aria-describedby` lê o aviso mesmo oculto). `botoesExcluir` (L749) lista os botões `[data-remove]`. `restoreRemoveFocus` (L803) é o listener de `close` do diálogo: foco no "Excluir" da mesma linha (`find`, L807), senão na linha que ocupou o lugar (`Math.min`, L808), senão em `search-input` (L809); zera `removeTarget` (L810). O evento `close` é assíncrono.
- A exclusão não mexe em `data.movements`: as movimentações guardam `produtoId` e passam a mostrar "Produto removido" com "id N" (D5 corrigido na issue #5).

#### `openMovement`, `saveMovement` e a prévia de saldo

- **`openMovement`** (L813): `exigir('movimentar')` (L814); sem produtos, `Cadastre um produto antes de movimentar.` (L816) e não abre; senão `reset` do formulário, opções de `#move-product` com `escape` do nome e do SKU (L820–L825), `limparErros` (L826), `updateMovementBalance` (L827) e `showModal` (L828).
- **`updateMovementBalance`** (L833): escreve em `#move-balance` `Saldo atual: X un.` e, se `aplicarMovimentacao` aceitar a quantidade digitada (L840), acrescenta ` · Após a` entrada ou saída e o novo saldo (L843). `onMovementFieldChange` (L846) limpa o erro e atualiza a prévia; é o handler de `#move-product`, `#move-type` e `#move-quantity`.
- **`saveMovement`, passo a passo:**
  1. `event.preventDefault()` (L851) e `exigirOuFechar('movimentar', 'movement-dialog')` (L852);
  2. `syncFromStorage()` (L853);
  3. lê tipo, quantidade (`Number`), observação (`trim`) e o produto (L854–L857);
  4. `result = aplicarMovimentacao(p, type, quantity)` (L858): toda a validação (produto, tipo, quantidade inteira maior que zero e saída maior que o saldo) está em `regras.js`;
  5. erro: se `result.campo === 'quantidade'` (L860), `marcarInvalido` (L861) mostra a mensagem sob o campo, com foco; nos demais casos (`produto`, `tipo`), `notify(result.erro)` (L862) mostra o toast; em ambos, nada é gravado e o diálogo fica aberto;
  6. `p.stock = result.estoque` (L865) e `data.movements.push` (L866–L873) da movimentação `{id: data.proximoIdMovimentacao, produtoId: p.id, type, quantity, note, date}`, com `toISOString` (L872); o contador sobe com `data.proximoIdMovimentacao += 1` (L874);
  7. `persist()` (L875), `render` (L876), `close` (L877) e `Movimentação registrada com sucesso.` (L878).

> [!NOTE]
> **Comportamento atual (R04).** `saveMovement` e o reset de demonstração chamam `persist()` sem checar o retorno (L875 e L1318): se a gravação falhar, o toast de erro de `persist` é logo substituído pelo de sucesso, porque `notify` só troca o texto. `saveProduct` e `confirmRemoveProduct` checam o retorno e não têm esse problema.

#### `exportCsv`

- **Linha:** `exportCsv` (L880). **Assinatura:** `exportCsv(): void`.
- `exigir('exportar')` (L881); `montarCsvProdutos(filtered())` (L882), ou seja, o recorte atual de busca e categoria; `Blob` com o BOM UTF-8 (U+FEFF) antes do CSV (`new Blob`, L883); URL temporária (`createObjectURL`, L884); um `<a>` solto, com `download = 'stocklab-produtos.csv'` (L887) e `click` (L888); revoga a URL em 500 ms (`revokeObjectURL`, L889) e `Exportação concluída.` (L890). O link não é inserido no documento.
- O formato (cabeçalho `Código;Nome;Categoria;Preço;Estoque`, todas as células entre aspas, `;` e `\r\n`) vive em `montarCsvProdutos` (`regras.js` L453). Sem produtos no recorte, o arquivo só tem o cabeçalho e o toast aparece do mesmo jeito.

#### Reset da demonstração (listener de `reset-btn`)

- **Linha:** `reset-btn` (L1310), dentro de `ligarEventosPainel`.
- `exigir('restaurar')` (L1311); `confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')` (L1313); se confirmado: `data = initialData()` (L1317), `persist()` (L1318), limpa `search-input` (L1319) e `category-filter` (L1320), `render` (L1321), esconde `#storage-alert` (L1322, L1323) e `Dados da demonstração restaurados.` (L1324). Se cancelado, nada acontece.
- Grava só `KEY`: **não apaga** usuários nem permissões, a chave v14 nem as cópias `.corrompido`. Não muda de aba nem fecha diálogos.

### 5.5 Mensagens de `notify` e do alerta

| Linha | Mensagem | Função |
|---|---|---|
| L298 | `O navegador não conseguiu salvar os dados localmente.` | `persist` |
| L431 | `semPermissao` (o texto está em `semPermissao`, L121) | `exigir` |
| L687 | `Revise os campos do produto.` | `saveProduct` |
| L719 | `Produto atualizado.` e `Produto cadastrado.` (só se gravou) | `saveProduct` |
| L799 | `Produto excluído.` (só se gravou) | `confirmRemoveProduct` |
| L816 | `Cadastre um produto antes de movimentar.` | `openMovement` |
| L862 | `notify(result.erro)`: `Selecione um produto válido.` (`regras.js` L33) e `Tipo de operação inválido.` (`regras.js` L41) | `saveMovement` |
| L878 | `Movimentação registrada com sucesso.` | `saveMovement` |
| L890 | `Exportação concluída.` | `exportCsv` |
| L998 | `Nome atualizado.` | `salvarNome` |
| L1050 | `Senha alterada.` | `trocarSenha` |
| L1114 | `Usuário ${n.usuario} criado.` | `criarUsuario` |
| L1132 | `Perfil de ${v.usuario.usuario} alterado para ${ROTULOS_PERFIL[perfil]}.` | `mudarPerfil` |
| L1151 | `Usuário ${v.usuario.usuario} ${v.usuario.ativo ? 'ativado' : 'desativado'}.` | `alternarAtivo` |
| L1211 | `Senha de ${alvo.usuario} redefinida.` | `redefinirSenha` |
| L1230 | `Permissões salvas.` | `salvarPermissoes` |
| L1324 | `Dados da demonstração restaurados.` | listener de `reset-btn` |

Outras mensagens, fora do `notify` ou repassadas de uma função de `regras.js`:

- `FALHA_GRAVAR_ACESSO` (L104) é o texto do toast quando uma gravação de acesso falha em `salvarAcesso`, `trocarSenha`, `criarUsuario` e `redefinirSenha` (`FALHA_GRAVAR_ACESSO`, L967, L1038, L1100 e L1206) e do bloco `pa-erro` do primeiro acesso (`FALHA_GRAVAR_ACESSO`, L1558).
- `USE_MEU_PERFIL` (L120) é o toast de `abrirRedefinirSenha` e de `redefinirSenha` quando o alvo é o próprio usuário (`USE_MEU_PERFIL`, L1157 e L1178).
- Em `mudarPerfil`, `alternarAtivo` e `salvarPermissoes` o toast é `notify(v.erro)` (L1125, L1144 e L1224), a mensagem devolvida por `validarAlteracaoUsuario` ou `validarPermissoes` (por exemplo `É preciso manter pelo menos um administrador ativo.`, `regras.js` L692, e `Permissões inválidas.`, `regras.js` L703).
- `Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.` (`regras.js` L669) é obtida com `validarAlteracaoUsuario([], id, {})` (L1162, em `abrirRedefinirSenha`) e com `validarAlteracaoUsuario(acesso.usuarios, id, {})` (L1200, em `redefinirSenha`).
- `A senha atual não confere.` (L1017) aparece no bloco `perfil-senha-erro`.
- Erros do preço, no campo `input-price-error`: `Informe um preço maior que zero.` (`regras.js` L118), `Informe um preço de até R$ 1.000.000,00.` (`regras.js` L125) e `Informe o preço com no máximo 2 casas decimais.` (`regras.js` L132).
- Erro da quantidade, no campo `move-quantity-error`: `Informe uma quantidade inteira maior que zero.` (`regras.js` L53) e `maior que o saldo atual` (`regras.js` L73), com o texto `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`
- Alerta de produto não encontrado: `PRODUTO_NAO_ENCONTRADO` (L83), em `product-form-alert` e `remove-alert`.

### 5.6 Aba Perfil e acesso: o que cada função exige e valida

O resumo de cada função está na seção 4.11 e as mensagens de sucesso na seção 5.5; a descrição funcional completa está em [acesso-e-perfis.md](acesso-e-perfis.md) (seção 9). A tabela mostra como cada uma se protege no `app.js`.

| Função | Permissão exigida | Valida com | Efeito na sessão |
|---|---|---|---|
| `renderPerfil` (L895) | nenhuma; os painéis de usuários e de permissões só aparecem com `pode('gerenciar_usuarios')` | não aplicável | Não troca o nome digitado se o campo está em foco (`activeElement`, L901); a matriz só é redesenhada quando as permissões gravadas mudam (`assinaturaMatriz`, L919–L921) |
| `salvarNome` (L979) | sessão válida (`sessaoOuEncerrar`) | `validarNomeExibicao` | Não derruba nenhuma sessão |
| `trocarSenha` (L1000) | sessão válida (`sessaoOuEncerrar`) | `senhaConfere` (senha atual) e `validarSenha` | `u.geracao += 1` (L1049) derruba as **outras** abas do usuário; esta aba recebe a sessão nova (`salvarAcesso(…, u)`, L1050) |
| `criarUsuario` (L1053) | `gerenciar_usuarios`, conferida antes (L1069) e depois (L1091) do hash | `validarNovoUsuario` e `validarSenha`, de novo depois do hash | Cria o usuário com `ativo: true` (L1109) e `geracao: 0` (L1110) |
| `mudarPerfil` (L1117) | `gerenciar_usuarios` | `validarAlteracaoUsuario` com `{perfil}` | Não derruba sessões; a aba é atualizada por `aplicarPermissoes` |
| `alternarAtivo` (L1135) | `gerenciar_usuarios` | `validarAlteracaoUsuario` com `{ativo}` | Desativar derruba as sessões do usuário (`sessaoValida` exige `ativo === true`) |
| `abrirRedefinirSenha` (L1154) | `gerenciar_usuarios` | recusa o próprio usuário (`USE_MEU_PERFIL`, L1157) e o alvo inexistente | Só abre o diálogo |
| `redefinirSenha` (L1173) | `gerenciar_usuarios`, conferida antes (L1175) e depois (L1195) do hash | `validarSenha` | `alvo.geracao += 1` (L1210) derruba as sessões do alvo |
| `salvarPermissoes` (L1214) | `gerenciar_usuarios` | `validarPermissoes` | Lê as marcas (`marcadas`, L1216–L1220) **antes** de `exigir` (L1221), que redesenha a aba com o que está gravado |

`comTrava` (L931) envolve `trocarSenha`, `criarUsuario` e `redefinirSenha` nos listeners de envio (`comTrava`, L1236, L1240 e L1244): um envio por vez, com o botão desabilitado enquanto o hash é calculado. `acessoAtual` (L955) relê o acesso e encerra a sessão se ele não estiver `ok`; `salvarAcesso` (L964) grava, regrava a sessão se recebeu `sessaoNova` (L971), revalida com `sessaoOuEncerrar` (L972) e reaplica as permissões com `aplicarPermissoes` (L975).

### 5.7 Tela de entrada

`mostrarEntrada` (L1379), `lerTentativas` (L1432), `entrarComSenha` (L1445) e `criarAdministrador` (L1501) são descritas passo a passo em [acesso-e-perfis.md](acesso-e-perfis.md), seções 3 a 5. Os quatro auxiliares simples (`desabilitarEntrada`, `mostrarAviso`, `mostrarErro` e `lerTentativas`) estão na tabela da seção 4.13. Dois pontos que importam para quem lê o código: `ocupado` (L1361) impede um segundo envio enquanto o PBKDF2 roda; e o listener `storage` da entrada (L1394) é registrado uma única vez (`ouvindoEntrada`, L1362) e refaz `mostrarEntrada` quando outra aba mexe em `KEY_ACESSO`.

## 6. API de `regras.js`

`regras.js` (836 linhas) reúne as regras puras, sem DOM, sem `localStorage` e sem rede. É um UMD mínimo: a função que envolve o arquivo publica `window.StockLabRegras` no navegador (`raiz.StockLabRegras`, `regras.js` L2–L9) e `module.exports` no Node. O objeto devolvido é congelado com `Object.freeze` (`regras.js` L803) e expõe **31 itens**: 24 funções e 7 constantes. O `index.html` carrega `regras.js` antes de `app.js` (`defer src="regras.js"`, `index.html` L9, e `defer src="app.js"`, `index.html` L10), e o `app.js` desestrutura 29 desses itens (`} = regras`, L69): as 23 funções de `NECESSARIAS` e 6 constantes. Não usa `PERMISSOES` nem `permissoesDoPerfil` diretamente.

| Nome | Linha | Tipo | Papel | Quem usa no `app.js` |
|---|---|---|---|---|
| `aplicarMovimentacao` | `regras.js` L21 | função | Valida produto, tipo, quantidade e saldo e devolve o novo estoque, sem alterar o produto | `saveMovement`, `updateMovementBalance` |
| `calcularValorEmEstoque` | `regras.js` L87 | função | Valor do estoque: Σ preço × quantidade, em centavos inteiros | `desenharPainel` |
| `validarPreco` | `regras.js` L113 | função | Preço maior que zero, até R$ 1.000.000,00 e com no máximo 2 casas | `saveProduct` |
| `contarMovimentacoes` | `regras.js` L148 | função | Conta as movimentações de um produto pelo id | `removeProduct` |
| `migrarV14paraV15` | `regras.js` L225 | função | Converte os dados da v1.4 (movimentação com nome) para a v1.5 (com `produtoId`) | `carregar` |
| `validarDadosV15` | `regras.js` L306 | função | Valida a forma da v15 e normaliza os contadores | `interpretar` |
| `produtoDaMovimentacao` | `regras.js` L361 | função | Diz como exibir o produto de uma movimentação (nome atual ou "Produto removido") | `linhaMovimentoPainel`, `linhaMovimentoTabela` |
| `LIMITE_ESTOQUE_BAIXO` | `regras.js` L390 | constante | `5`: abaixo disso o estoque é baixo | desestruturada (L63), sem uso direto |
| `situacaoDoEstoque` | `regras.js` L397 | função | Rótulo e classe da situação de um saldo (`zero`, `low`, `good`) | `renderProducts` |
| `produtosEmAlerta` | `regras.js` L405 | função | Produtos abaixo do limite, do menor para o maior saldo | `desenharPainel` |
| `totaisDoPainel` | `regras.js` L413 | função | Quantidade de produtos e soma dos saldos | `desenharPainel` |
| `ultimasMovimentacoes` | `regras.js` L425 | função | Movimentações da mais recente para a mais antiga; `n` opcional limita a quantidade | `desenharPainel`, `renderMovements` |
| `filtrarProdutos` | `regras.js` L436 | função | Filtro por categoria exata e busca no nome ou no SKU | `filtered` |
| `montarCsvProdutos` | `regras.js` L453 | função | Texto do CSV dos produtos (sem BOM) | `exportCsv` |
| `validarCamposProduto` | `regras.js` L478 | função | Nome, SKU e estoque do formulário de produto | `saveProduct` |
| `PERFIS` | `regras.js` L491 | constante | `['administrador', 'gestor', 'operador']` | `renderPerfil` (opções do perfil) |
| `ROTULOS_PERFIL` | `regras.js` L492 | constante | Rótulos dos perfis (Administrador, Gestor, Operador) | `aplicarPermissoes`, `renderPerfil`, `mudarPerfil` |
| `PERMISSOES` | `regras.js` L497 | constante | Os 6 ids de permissão | nenhum uso direto |
| `PERMISSOES_CONFIGURAVEIS` | `regras.js` L507 | constante | As 5 permissões que a matriz permite configurar (sem `gerenciar_usuarios`) | `renderPerfil` (matriz) |
| `ROTULOS_PERMISSAO` | `regras.js` L510 | constante | Rótulos das permissões | `renderPerfil` |
| `PERMISSOES_PADRAO` | `regras.js` L518 | constante | Permissões de Gestor e Operador no primeiro acesso | `criarAdministrador` |
| `normalizarUsuario` | `regras.js` L543 | função | Usuário sem espaços nas pontas e em minúsculas | `entrarComSenha` |
| `validarNomeExibicao` | `regras.js` L551 | função | Nome de exibição: 1 a 60 caracteres, sem caracteres de controle | `salvarNome`, `criarAdministrador` |
| `validarNovoUsuario` | `regras.js` L577 | função | Novo usuário: formato, unicidade, nome e perfil | `criarUsuario` |
| `validarSenha` | `regras.js` L603 | função | Senha de 8 a 128 caracteres, não só espaços, com confirmação | `trocarSenha`, `criarUsuario`, `redefinirSenha`, `criarAdministrador` |
| `permissoesDoPerfil` | `regras.js` L637 | função | Permissões efetivas de um perfil (falha fechada) | nenhum uso direto (é usada por `temPermissao`) |
| `temPermissao` | `regras.js` L648 | função | Verdadeiro só para usuário ativo cujo perfil tem a permissão | `pode`, `exigir` |
| `validarAlteracaoUsuario` | `regras.js` L662 | função | Simula mudança de perfil ou de situação e recusa deixar a lista sem administrador ativo | `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha` |
| `validarPermissoes` | `regras.js` L702 | função | Valida a configuração `{gestor, operador}` e a devolve em ordem canônica | `salvarPermissoes` |
| `validarDadosAcesso` | `regras.js` L746 | função | Valida o conteúdo de `stocklab.acesso.v15` | `lerAcesso`, `gravarAcesso` |
| `atrasoLogin` | `regras.js` L798 | função | Espera, em ms, antes da próxima tentativa de login | `entrarComSenha` |

Auxiliares internos, **não exportados**: `PRECO_MAXIMO` (`regras.js` L103), `ehObjeto` (`regras.js` L162), `ehId` (`regras.js` L164), `temProp` (`regras.js` L165), `SEM_VINCULO` (`regras.js` L166), `camposDaMovimentacaoValidos` (`regras.js` L171), `produtosValidos` (`regras.js` L185), `maiorId` (`regras.js` L198), `USUARIO_FORMATO` (`regras.js` L527), `ERRO_USUARIO` (`regras.js` L528), `NOME_MAXIMO` (`regras.js` L530), `SENHA_MINIMO` (`regras.js` L531), `SENHA_MAXIMO` (`regras.js` L532), `ITERACOES_MINIMO` (`regras.js` L533), `ITERACOES_MAXIMO` (`regras.js` L534), `HEX_32` (`regras.js` L535), `HEX_64` (`regras.js` L536), `ehTexto` (`regras.js` L537), `tamanho` (`regras.js` L538), `CONTROLE` (`regras.js` L540) e `usuarioGravadoValido` (`regras.js` L718).

### 6.1 Notas sobre as funções do estoque

`aplicarMovimentacao(produto, tipo, quantidade)` valida nesta ordem: produto, tipo, quantidade, saldo. Não altera `produto`.

| Situação | Retorno |
|---|---|
| Entrada válida | `{ ok: true, estoque: produto.stock + quantidade }` |
| Saída válida (`quantidade <= stock`) | `{ ok: true, estoque: produto.stock - quantidade }` |
| Produto inválido (não objeto, sem `name` em texto ou sem `stock` inteiro seguro maior ou igual a zero) | `{ ok: false, estoque: null, campo: 'produto', erro }` com `Selecione um produto válido.` (`regras.js` L33) |
| Tipo diferente de `'entrada'` e `'saida'` (exato, sem `trim`) | `{ ok: false, estoque: stock, campo: 'tipo', erro }` com `Tipo de operação inválido.` (`regras.js` L41) |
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

## 7. Eventos

Os listeners do painel são registrados uma única vez, em `ligarEventosPainel` (L1258), na primeira chamada de `iniciarPainel`; os da aba Perfil, em `ligarEventosPerfil` (L1232). Os da tela de entrada são registrados quando o script termina de carregar. A coluna "Permissão" mostra o que a ação exige, por `exigir` ou `exigirOuFechar`.

| Linha | Elemento | Evento | Handler | Permissão |
|---|---|---|---|---|
| L1233 | `perfil-nome-form` | `submit` | `salvarNome` | sessão válida |
| L1234 | `perfil-senha-form` | `submit` | `comTrava` com `trocarSenha` | sessão válida |
| L1238 | `novo-usuario-form` | `submit` | `comTrava` com `criarUsuario` | `gerenciar_usuarios` |
| L1242 | `senha-usuario-form` | `submit` | `comTrava` com `redefinirSenha` | `gerenciar_usuarios` |
| L1246 | `usuarios-tabela` | `change` | `mudarPerfil` (select `data-perfil-de`) | `gerenciar_usuarios` |
| L1250 | `usuarios-tabela` | `click` | `alternarAtivo` (`data-alternar-ativo`) ou `abrirRedefinirSenha` (`data-redefinir-senha`) | `gerenciar_usuarios` |
| L1256 | `permissoes-salvar` | `click` | `salvarPermissoes` | `gerenciar_usuarios` |
| L1259–L1261 | `.nav-link` (todos) | `click` | `tab(b.dataset.tab)` | nenhuma |
| L1262–L1265 | `[data-open-tab]` (hoje só "Ver todas") | `click` | `tab(b.dataset.openTab)` | nenhuma |
| L1267–L1270 | `[data-close]` (botões de Cancelar, ✕ e Fechar) | `click` | `$(b.dataset.close).close()` | nenhuma |
| L1272 | `add-btn` | `click` | `openProduct()` | `produto_editar` |
| L1273 | `product-form` | `submit` | `saveProduct` | `produto_editar` |
| L1274 | `input-price` | `input` | `clearPriceError` | nenhuma |
| L1275 | `product-table` | `click` | delegação: `openProduct(Number(edit.dataset.edit))` ou `removeProduct(Number(remove.dataset.remove))` | `produto_editar` ou `produto_excluir` |
| L1281 | `remove-confirm-btn` | `click` | `confirmRemoveProduct` | `produto_excluir` |
| L1282 | `remove-dialog` | `close` | `restoreRemoveFocus` | nenhuma |
| L1283 | `search-input` | `input` | `comProtecao(renderProducts)` | nenhuma |
| L1286 | `category-filter` | `change` | `comProtecao(renderProducts)` | nenhuma |
| L1289 | `move-btn` | `click` | `openMovement` | `movimentar` |
| L1290 | `movement-form` | `submit` | `saveMovement` | `movimentar` |
| L1291 | `move-product` | `change` | `onMovementFieldChange` | nenhuma |
| L1292 | `move-type` | `change` | `onMovementFieldChange` | nenhuma |
| L1293 | `move-quantity` | `input` | `onMovementFieldChange` | nenhuma |
| L1294 | `export-btn` | `click` | `exportCsv` | `exportar` |
| L1297 | `storage` (em `window`, painel) | `storage` | função inline (abaixo) | sessão válida |
| L1310 | `reset-btn` | `click` | função inline (seção 5.4) | `restaurar` |
| L1327 | `logout-btn` | `click` | `encerrarSessao(AVISO_SAIU)` | nenhuma |
| L1394 | `storage` (em `window`, entrada) | `storage` | função inline que refaz `mostrarEntrada` | nenhuma |
| L1570 | `login-form` | `submit` | `entrarComSenha` | nenhuma (tela de entrada) |
| L1571 | `primeiro-acesso-form` | `submit` | `criarAdministrador` | nenhuma (tela de entrada) |

**Listener `storage` do painel (L1297).** Reage a mudanças feitas em **outra aba**:

- chave nula (armazenamento limpo) ou `KEY_ACESSO` (L1298): `sessaoOuEncerrar` (L1299), `atual = s` (L1301), `aplicarPermissoes` (L1302) e `render` (L1303); se a sessão não vale mais, a página recarrega para o login;
- qualquer chave diferente de nula e de `KEY` termina aqui (L1305);
- chave nula ou `KEY`: `syncFromStorage` (L1306) e `render` (L1307) e, com o diálogo de movimentação aberto, `updateMovementBalance` (L1308).

Gravações na chave v14 e nas cópias `.corrompido` não disparam nada. O listener do painel só existe depois do login; o da entrada, só na tela de entrada (`!$('login-screen').hidden`, L1396).

UC-01 (consultar painel) não tem listener próprio: é a `render` de `iniciarPainel` e a aba `inicio`. UC-12 (persistir) é chamado de dentro das funções, não por evento.

## 8. Fluxos

### 8.1 Inicialização

O script roda depois do parse do HTML (`defer`). Primeiro a guarda de `NECESSARIAS` (L30); se `regras.js` estiver completo, o código registra os formulários de entrada (`login-form` L1570 e `primeiro-acesso-form` L1571) e decide pela sessão: `sessaoValida` (L1572) leva a `iniciarPainel(inicial, false)` (L1573) e, sem sessão válida, `mostrarEntrada` (L1574) mostra o login ou o primeiro acesso. Os dados do estoque só são lidos dentro de `iniciarPainel`, depois do login.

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
  EX -->|"sim"| V["validarCamposProduto e validarPreco"]
  V --> OK{"tudo válido?"}
  OK -->|"preço inválido"| E1["showPriceError no campo"]
  OK -->|"outro campo inválido"| E2["notify Revise os campos do produto."]
  OK -->|"sim"| SY["syncFromStorage"]
  SY --> ID{"id preenchido?"}
  ID -->|"edição"| F{"produto ainda existe?"}
  F -->|"não"| NF["render e showProductNotFound, sem persist"]
  F -->|"sim"| U["atualiza nome, SKU, categoria, preço e estoque"]
  ID -->|"cadastro"| P["push com id = proximoIdProduto e contador + 1"]
  U --> PS["gravado = persist()"]
  P --> PS
  PS --> R["render e close"]
  R --> N{"gravado?"}
  N -->|"sim"| N1["notify Produto atualizado. ou Produto cadastrado."]
  N -->|"não"| N2["só o toast de falha de persist"]
```

O erro de preço e o toast de campos inválidos podem aparecer juntos: o código chama `showPriceError` (L686) e `notify` (L687) antes de terminar.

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
  OK -->|"não, produto ou tipo"| E2["notify result.erro, diálogo aberto, nada gravado"]
  OK -->|"sim"| ST["p.stock = result.estoque"]
  ST --> PUSH["push com produtoId, type, quantity, note e date ISO"]
  PUSH --> PS["persist()"]
  PS --> R["render e close"]
  R --> N["notify Movimentação registrada com sucesso."]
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

Os dois gatilhos (menu lateral, L1261, e o botão "Ver todas", L1265) chamam `tab(nome)`. Um nome fora de `TITULOS_ABAS` é ignorado sem efeito; a aba `perfil` também redesenha a aba Perfil.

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

- **Ids acoplados.** O JS usa os ids literais (`toast`, `crumb`, `page-title`, `metric-*`, `product-table`, `movement-table`, `*-dialog`, `*-form`, `input-*`, `move-*`, `login-*`, `pa-*`, `perfil-*`, `novo-*`, `redef-*`, entre outros) e monta os ids `tab-<nome>` por template (`tab-${name}`, L521). Renomear um id no HTML exige alterar o JS.
- **Atributos `data-*` do HTML:** `data-tab` (`index.html` L48 a `index.html` L52), lido como `dataset.tab` (L519), `data-open-tab` (L1263, `index.html` L70) e `data-close` (L1268, nos botões dos quatro diálogos).
- **Atributos `data-*` gerados pelo JS:** `data-edit` (L602) e `data-remove` (L605) na tabela de produtos; `data-usuario-id`, `data-perfil-de`, `data-alternar-ativo` e `data-redefinir-senha` na tabela de usuários (L916); `data-perfil` e `data-permissao` nas caixas da matriz (L923). A delegação da tabela de produtos lê `data-edit` (L1276) e `data-remove` (L1277); a da tabela de usuários lê `data-perfil-de` (L1247), `data-alternar-ativo` (L1251) e `data-redefinir-senha` (L1252); `salvarPermissoes` lê `data-perfil` e `data-permissao` em L1218.
- **Atributo `hidden` × classe `hidden`.** Elementos que o JS esconde com `.hidden = true` usam o atributo (`[hidden]` em `styles.css` L29, `display: none !important`): botões do cabeçalho (`add-btn` em L465 até `move-btn` em L468), painéis, blocos de erro. Botões de diálogo e `product-fields` usam a **classe** `hidden` (`classList.add('hidden')`, L634): `.button` e `.form-grid` definem `display` e o atributo não os esconderia (`.hidden` em `styles.css` L1). As seções de aba também usam a classe (L521).
- **Classes que o JS alterna:** `active` (L519, em `.nav-link`), `hidden` (L521, em `.tab-content`) e `visible` (L484, em `#toast`).
- **Classes geradas nos templates:**
  - painel: `item-row` (L539), `item-name` (L537), `item-sub` (L537), `movement-meta` (L539), `movement-type` (L539, com `saida` quando a movimentação é saída), `qty-tag` (L560), `empty` (L561), `removed-detail` (L538) e `state-badge neutral` (L538, produto sem vínculo);
  - tabela de produtos: `state-badge` (L610) com `good`, `low` ou `zero`, `table-actions` (L608), `danger` no botão Excluir (L605) e `muted-cell` quando não há ação disponível (L609);
  - histórico (L546): `state-badge` com `good` (entrada) ou `low` (demais) e `removed-detail` (L545);
  - tabela de usuários (L916): `usuarios-acoes`, `state-badge` com `good` (ativo) ou `neutral` (inativo) e `table-actions`;
  - aviso de carga: `load-error` (L32).
- **Estilo inline gerado pelo JS:** só na linha de lista vazia da tabela de produtos (`style="text-align:center;padding:35px"`, L612).
- **`$(id)` sem o elemento:** `document.getElementById` devolve `null` e o acesso seguinte lança `TypeError`. O desenho está protegido por `comProtecao` (L572), mas os listeners e as ações **não**: um id ausente dentro de `ligarEventosPainel` (L1258) interrompe o registro dos listeners seguintes.
- Os significados visuais das classes estão em [css.md](css.md).

## 10. Pontos de extensão (onde estão os valores fixos)

| Valor fixo | Onde está |
|---|---|
| Limite de estoque baixo (`5`) | `LIMITE_ESTOQUE_BAIXO` em `regras.js` L390 (uma só ocorrência; `situacaoDoEstoque` e `produtosEmAlerta` o usam) |
| Duração do toast (3500 ms) | `notificationTimer` (L486) |
| Revogação da URL do CSV (500 ms) | `revokeObjectURL` (L889) |
| Nome do arquivo CSV | `stocklab-produtos.csv` (L887) |
| Colunas, separador (`;`), quebra de linha e aspas do CSV | `montarCsvProdutos` em `regras.js` L453 (`cabecalho`, `regras.js` L454); o BOM é acrescentado em `exportCsv` (`new Blob`, L883) |
| Quantidade de movimentações no painel (4) | `RECENTES_NO_PAINEL` (L88) |
| Categoria padrão do cadastro | `'Informática'` (L669), em `openProduct` |
| Lista de categorias | Não está no JS: vem de `category-filter` (`index.html` L74) e de `input-category` (`index.html` L135); o cartão 21 (PR #43) passa a usar `CATEGORIAS` de `regras.js` |
| Tipos de movimentação | Não estão no JS do app: `move-type` (`index.html` L158, as opções) e `aplicarMovimentacao` (`regras.js` L21), que aceita só `entrada` e `saida` |
| Valores iniciais dos contadores de id (9 e 4) | `proximoIdProduto` (L215) e `proximoIdMovimentacao` (L216), em `initialData` |
| Chaves de armazenamento | `KEY` (L70), `KEY_V14` (L72), `KEY_CORROMPIDO` (L74), `KEY_ACESSO` (L89), `KEY_ACESSO_CORROMPIDO` (L90), `KEY_SESSAO` (L91), `KEY_TENTATIVAS` (L92), `KEY_AVISO_LOGIN` (L93) |
| Iterações do PBKDF2 (600 000) | `ITERACOES_PBKDF2` (L95) |
| Atraso do login | `atrasoLogin` em `regras.js` L798 |
| Limites de usuário, nome e senha | `USUARIO_FORMATO` (`regras.js` L527), `NOME_MAXIMO` (`regras.js` L530), `SENHA_MINIMO` (`regras.js` L531), `SENHA_MAXIMO` (`regras.js` L532), `ITERACOES_MINIMO` (`regras.js` L533) e `ITERACOES_MAXIMO` (`regras.js` L534) |
| Permissões padrão | `PERMISSOES_PADRAO` em `regras.js` L518 |
| Textos de aba | `TITULOS_ABAS` (L488–L514) |
| Mensagens de login, aviso e permissão | de `LOGIN_INVALIDO` (L96) até `semPermissao` (L121) |
| Textos do aviso da carga | `AVISO_CORROMPIDO` (L75), `AVISO_CORROMPIDO_SEM_COPIA` (L77), `AVISO_V14_ILEGIVEL` (L79) e `AVISO_MIGRADO` (L81) |
| Rótulos "Produto removido" e "Produto não identificado" | `produtoDaMovimentacao` em `regras.js` L361 |
| Moeda e idioma (`BRL`, `pt-BR`) | `money` (L219), `number` (L221), `toLocaleDateString` (L535) e `toLocaleString` (L546) |
| Texto do `confirm` do reset | `confirm` (L1313) |
| Dados de demonstração | `initialData` (L122–L217) |

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes.** `initialData` (L122): os estoques de exemplo não derivam das movimentações de exemplo. "Monitor LED 24" (`Monitor LED 24`, L158) tem estoque 2 e uma saída de 1, e "Caneta gel azul" (`Caneta gel azul`, L166) tem estoque 28 e uma entrada de 12. Efeito apenas informativo: o estoque não é recalculado a partir do histórico em nenhum ponto do código. As datas das movimentações de exemplo não têm fuso (`2026-11-18T10:05:00`, L196).

## 11. Histórico (v1.4)

Na v1.4 o `app.js` tinha 65 linhas (commit `ceb1b68`), com a maior parte das instruções concentrada em poucas linhas longas. O arquivo tinha a variável `currentTab`, escrita em `tab` e nunca lida, e as funções `status(p)` e a constante `titles` (dentro de `tab`) para a situação do estoque e os textos de aba. Não havia login nem permissões; a persistência era uma só chave (`stocklab.demo.v14`) e a carga acontecia ao abrir o script. As referências `Lnn` da versão anterior desta documentação eram desse arquivo e deixaram de valer: a v1.5 reformatou o arquivo (Prettier), a #29 moveu as regras do painel para `regras.js`, e a #30 acrescentou o acesso.

Para consultar o código da v1.4: `git show ceb1b68:app.js`. As correções feitas entre a v1.4 e a develop (D1 a D6, D10 e D11) estão em [regras-de-negocio.md](regras-de-negocio.md), seção 4.
