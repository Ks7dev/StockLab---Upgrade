# app.js — Referência do código JavaScript

Versão documentada: StockLab v1.5 com o cartão 15 (issue #17, branch `feat/15-front-api`): `app.js` 2070 linhas, `api.js` novo, `regras.js`, `index.html` e `styles.css`. As referências `Lnnn` sem nome de arquivo são do `app.js` desta versão; as de `regras.js` e `index.html` levam o nome do arquivo e podem estar defasadas (use o nome da função ou do id). As partes que o cartão 15 reescreveu (dados, API, migração) citam funções e, quando útil, a linha atual. Os nomes de classe CSS são os do padrão BEM em português (cartão 18, parte 2); o mapa dos nomes antigos está em [css.md](css.md), seção 9. O `styles.css` é citado por seletor, sem número de linha.

[Voltar ao README](README.md)

Este documento descreve o que o `app.js` faz **hoje** na develop, função por função. Neste arquivo as referências `Lnnn` sem nome de arquivo são do `app.js` da develop com o cartão 21; as de `regras.js` e de `index.html` levam sempre o nome do arquivo. Defeitos aparecem como estão, em caixas, sem correção no texto. Os ids `UC-xx`, `Rxx` e `Dx` seguem o catálogo do conjunto: casos de uso em [casos-de-uso.md](casos-de-uso.md) e regras em [regras-de-negocio.md](regras-de-negocio.md). O detalhe do login, da sessão e das permissões está em [acesso-e-perfis.md](acesso-e-perfis.md) e não se repete aqui. A estrutura dos dados está em [modelo-de-dados.md](modelo-de-dados.md), os ids e a marcação do HTML em [interface-html.md](interface-html.md) e as classes de estilo em [css.md](css.md).

## 1. Visão geral

- Todo o código está numa IIFE (função anônima autoinvocada) com `'use strict'` (L3), fechada por `})();` (L1625). Nada é exportado e nada é escrito em `window`: o arquivo só lê `window.StockLabRegras` (L30), `window.crypto` (L316) e registra listeners em `window` (L1347, L1444).
- **Guarda de carga.** `NECESSARIAS` (L4) lista as 24 funções de `regras.js` de que o app precisa. Se `window.StockLabRegras` não existir ou faltar alguma, o código cria um aviso com a classe `erro-carregamento` (L33), o coloca no início do `body` (`prepend`, L37) e termina. Nada mais é registrado.
- **Dois estágios.** A tela de entrada (login ou primeiro acesso) e o painel. O painel só nasce em `iniciarPainel` (L1842), chamado com uma sessão válida: ao abrir a página (`iniciarPainel(inicial, false)`) ou depois do login (`entrarComSenha`) ou do primeiro acesso (`criarAdministrador`). Os dados do estoque só são pedidos ao servidor por `carregarInicial`, chamada na primeira vez que o painel nasce; até lá `data` é `{products: [], movements: []}` e `carregado` é `false`, e os botões que dependem dos dados ficam desabilitados.
- **Assíncrono na criptografia e na API.** `derivarHash`, `novaCredencial` e `senhaConfere` usam a Web Crypto; as ações que gravam (`saveProduct`, `confirmRemoveProduct`, `saveMovement`, `restaurarDados`, `importarDadosAntigos`) esperam a API por `enviar`. Todas devolvem promessa.
- **HTML por template.** As listas e tabelas são montadas por template string e injetadas com `innerHTML`. Todo texto digitado pelo usuário que volta ao HTML passa por `escape` (L233): nome, SKU e categoria do produto (L583, L633), nome e usuário na tabela de usuários (L956). Entram sem `escape` apenas valores gerados pelo próprio código (ids numéricos, classes e rótulos fixos de `regras.js`, números formatados).
- **Sem tela pela metade.** `comProtecao` (L595) executa o desenho dentro de `try`; se um elemento faltar, registra o erro no console (`console.error`, L599) e mostra `AVISO_FALHA_TELA` (L87) em `#storage-alert` (L601), em vez de deixar a tela incompleta. `render` (L606) e os listeners de `search-input` (L1333) e de `category-filter` (L1336) passam por ela.
- **Rede só pela API.** Não há `import` nem `require`; o `app.js` não chama `fetch` diretamente: usa as funções `api*` de `api.js` (global `StockLabApi`), que `index.html` carrega antes dele (`defer`). Nada do estoque é lido ou gravado no `localStorage`; a única exceção é o bloco de migração (seção 1.2).
- **Estilo.** O arquivo é formatado com o Prettier da versão fixada em `package.json` (`format:check` cobre `app.js`, `regras.js` e `test/**/*.js`): uma instrução por linha, ao contrário da v1.4.

### 1.1 Dependências de runtime

| Recurso | Onde é usado |
|---|---|
| DOM: `document.getElementById`, `querySelectorAll`, `classList`, `dataset`, `closest`, `createElement`, `addEventListener` | `document.getElementById` (L229), `querySelectorAll` (L529), `classList` (L530), `dataset` (L530), `closest` (L1287), `createElement` (L925), `addEventListener` (L1273) |
| `localStorage` | Só o acesso (`KEY_ACESSO` e a cópia ilegível, em `lerAcesso`/`gravarAcesso`) e, no bloco de migração, a leitura e a renomeação das chaves antigas do estoque |
| `sessionStorage` (sessão, tentativas e aviso, por aba) | `sessionStorage.getItem` (L397), `sessionStorage.setItem` (L410), `sessionStorage.removeItem` (L455) |
| `crypto.subtle` e `crypto.getRandomValues` (Web Crypto) | `crypto.subtle.importKey` (L322), `crypto.subtle.deriveBits` (L329), `crypto.getRandomValues` (L342); a detecção é `temCripto` (L315) |
| `TextEncoder` | `TextEncoder` (L324) |
| `JSON.parse` / `JSON.stringify` | Acesso e sessão; os corpos das chamadas à API são montados por `api.js` |
| `toLocaleString` e `toLocaleDateString` com `'pt-BR'` | `toLocaleString` (L231), `toLocaleDateString` (L546), `toLocaleString` (L557) |
| `window.confirm` | `confirm` (L1363) |
| `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL` | `Blob` (L923), `URL.createObjectURL` (L924), `URL.revokeObjectURL` (L929) |
| `HTMLDialogElement`: `showModal()` e `close()` | `showModal` (L717), `close` (L450) |
| `setTimeout` / `clearTimeout` | `setTimeout` (L497), `clearTimeout` (L496), `setTimeout` (L929) |
| `location.reload` | `location.reload` (L458) |
| `Date` | `Date.now` (L1499), `toISOString` (L912) |
| Evento `storage` entre abas | `window.addEventListener('storage')` no painel (só a chave de acesso) e na entrada; os dados do estoque não usam mais esse evento |
| `fetch` (por `api.js`) | Todas as chamadas à API REST (`apiListarProdutos` etc.) |
| `visibilitychange` | `document.addEventListener` em `ligarEventosPainel`: relê o servidor quando a aba volta a ficar visível |

### 1.2 Os dados vêm da API (cartão 15, issue #17)

Antes do cartão 15 o estoque ficava em `data`, lido e gravado no `localStorage` (`persist`, `readStorage`, `syncFromStorage`, a carga com `interpretar` e o evento `storage` entre abas). Nada disso existe mais. O que vale hoje:

- **Cliente HTTP:** `api.js` (UMD, global `StockLabApi`). Funções `apiListarProdutos`, `apiListarMovimentacoes`, `apiSalvarProduto`, `apiExcluirProduto`, `apiRegistrarMovimentacao`, `apiRestaurarDados`, `apiImportarDados` e a classe `ErroApi` (`status`, `mensagem`, `campo`, `erros`, `indisponivel`). Rede fora do ar, 502/503/504 ou resposta que não é JSON da API viram `ErroApi` com `indisponivel`. Não usa armazenamento do navegador.
- **Estado:** `data` fica só em memória, preenchido por `carregarDados()` (produtos e movimentações; a API devolve as movimentações da mais nova para a mais antiga e a tela inverte para a ordem de inserção). `carregado` marca a primeira leitura bem-sucedida.
- **Cada alteração:** `enviar({chave, botaoId, carregandoId, aoFalhar}, tarefa)` desabilita o botão, mostra "Carregando..." no `carregandoId` do fluxo, executa a chamada e devolve `{ok, valor}` ou `{ok: false, erro}`; só depois o chamador fecha o diálogo e faz `notify(..., 'sucesso')`. `emTrabalho[chave]` impede envio duplo. Cada fluxo tem o seu "Carregando...": `#carregando` (leitura inicial), `#product-carregando`, `#movement-carregando`, `#remove-carregando`, `#restaurar-carregando` e `#importar-carregando`, para um não esconder o aviso do outro.
- **Depois de gravar:** `releituraAposAlteracao(salvou)` relê o servidor e redesenha. Se a gravação foi confirmada mas a releitura ou o desenho falham (ou se algo que não é `ErroApi` lança depois de a API confirmar), a tela avisa `Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado.` em vez de dizer que a operação falhou.
- **Erros:** `falhaDeProduto`, `falhaDeRemocao` e `falhaDeMovimentacao`. Erro com `campo` do formulário vai sob o campo e o diálogo continua aberto; sem campo vai para `notify(msg, 'erro')`; servidor fora do ar vira `Servidor indisponível. Nada foi salvo.`; 404 de produto relê e mostra "Produto não encontrado...". `chamarApi` acende a faixa persistente `#server-alert` (`mostrarFalhaDeCarga`) quando o servidor não responde e a apaga quando qualquer resposta chega.
- **Várias abas:** não há atualização em tempo real. `atualizarEmSegundoPlano` relê o servidor quando a aba volta a ficar visível (`visibilitychange`), se não houver chamada em andamento. Duas abas visíveis lado a lado só se atualizam ao voltar o foco, ao recarregar ou depois de uma ação própria. O evento `storage` só trata os dados de acesso.
- **Edição de produto:** o campo de estoque é somente leitura (`#input-stock-hint`) e `estoque` não é enviado no `PUT`, porque a API recusa um valor diferente do atual. O saldo se corrige pelo diálogo "Ajuste de inventário" (cartão 22): `abrirAjuste(id, de)` (botão `data-ajustar` da linha ou link `#product-ajustar-btn` da edição, ambos só com `produto_editar`), `saveAjuste` (valida com `aplicarAjuste`, chama `apiRegistrarAjuste`, avisa "Ajuste registrado."), `falhaDeAjuste`, `previaAjuste` na prévia ao vivo e `restoreAjusteFocus` para devolver o foco ao botão de origem.
- **Migração (único uso do `localStorage` com dados de estoque):** bloco entre `// ---- Migração dos dados que ficaram só no navegador` e `// ---- Fim da migração ----`. `lerDadosAntigos` lê `stocklab.demo.v15` (ou, sem ela e sem marca de importada/descartada, `stocklab.demo.v14`) e valida com `validarDadosV15`/`migrarV14paraV15`; `atualizarAvisoMigracao` mostra a faixa `#migracao-alert`; `abrirImportacao` abre `#importar-dialog` avisando que substitui os dados do servidor; `importarDadosAntigos` chama `apiImportarDados`; `descartarDadosAntigos` só marca. `guardarDadosAntigos` **renomeia** a chave para `<chave>.importado` ou `<chave>.descartado` (grava a cópia e só então remove a original). `migracaoPendente` relê a chave antes de agir, porque outra aba pode ter decidido. Dados ilegíveis só oferecem "Descartar". O servidor valida cada produto e movimentação (as mesmas regras do cadastro) e responde 400 "Nada foi alterado." com a lista de problemas.
- **Vigilância:** `test/unit/sem-armazenamento-local.test.js` varre `app.js` e `api.js` e falha se algo fora do bloco de migração tocar a chave `stocklab.demo`, se houver uso indireto de `localStorage` (alias, colchetes, desestruturação) ou se `api.js` usar armazenamento.
- **Login e perfis** continuam no `localStorage` (`stocklab.acesso.v15`) e na sessão; a API não tem autenticação.

## 2. Mapa do arquivo por linhas

O arquivo tem 89 funções de módulo (70 declarações `function` ou `async function` e 19 `const` com arrow function), listadas na seção 4. Funções internas, declaradas dentro de outras, não entram na contagem: por exemplo `terminar` dentro de `criarAdministrador` e `caixa` dentro de `renderPerfil`.

| Linhas | Conteúdo |
|---|---|
| L1–L102 | Cabeçalho, `NECESSARIAS`, guarda de carga (aviso `erro-carregamento`, inclusive para `api.js`) e desestruturação de `regras` e de `StockLabApi` |
| L103–L156 | Mensagens e constantes: `PRODUTO_NAO_ENCONTRADO`, textos do servidor (`SERVIDOR_INDISPONIVEL`, `ORIENTACAO_SERVIDOR`, `NADA_SALVO`, `AVISO_SALVO_SEM_TELA`), `CAMPOS_PRODUTO`, chaves de acesso e de sessão, `ACOES` |
| L157–L181 | Helpers (`money`, `number`, `escape`, `listaOuVazio`) e o estado `data`/`carregado` |
| L182–L361 | Bloco `Issue #30: login, sessão e permissões`: criptografia, `lerAcesso`, `gravarAcesso`, sessão, `exigir`, `aplicarPermissoes` |
| L362–L462 | Estado dos diálogos e a fila de avisos (`notify`) |
| L463–L621 | Bloco `Issue #17: dados vindos da API`: `chamarApi`, `carregarDados`, `releituraAposAlteracao`, `atualizarEmSegundoPlano`, `enviar` |
| L622–L793 | `tab`, desenho (`desenharPainel`, `render`, `renderProducts`, `renderMovements`) |
| L820–L975 | Diálogo de produto (`openProduct`, `falhaDeProduto`, `saveProduct`) |
| L948–L1078 | Exclusão (`removeProduct`, `falhaDeRemocao`, `confirmRemoveProduct`) |
| L1079–L1198 | Movimentação (`openMovement`, `falhaDeMovimentacao`, `saveMovement`) |
| L1199–L1213 | `exportCsv` |
| L1214–L1584 | Bloco `Issue #30: aba Perfil e acesso` |
| L1585–L1614 | `preencherCategorias` e `restaurarDados` |
| L1615–L1758 | Bloco de migração dos dados antigos do navegador (issue #17) |
| L1759–L1855 | `ligarEventosPainel`, `carregarInicial`, `iniciarPainel` |
| L1855–L2064 | Bloco `Tela de entrada (login e primeiro acesso)` |
| L2065–L2070 | Início: listeners de `login-form` e `primeiro-acesso-form`; fechamento da IIFE |

## 3. Constantes e estado de módulo

Os textos longos de aviso e de erro não são copiados aqui: a coluna "Valor / papel" cita a constante, e o literal está na linha indicada do código.

### 3.1 Constantes

| Nome | Linha | Valor / papel |
|---|---|---|
| `NECESSARIAS` | L4–L29 | As 24 funções de `regras.js` que precisam existir (inclui `validarPreco`, que o app não usa direto); se faltar alguma, a guarda de L31 mostra o aviso `erro-carregamento` |
| `regras` | L30 | `window.StockLabRegras`, desestruturado em `} = regras` (L71) |
| `SERVIDOR_INDISPONIVEL`, `ORIENTACAO_SERVIDOR`, `NADA_SALVO`, `AVISO_SALVO_SEM_TELA` | L106–L111 | Textos do estado da conexão: título da faixa, orientação (`npm start` e http://127.0.0.1:3000), `Servidor indisponível. Nada foi salvo.` e o aviso de salvo sem atualização da tela |
| `DADOS_ANTIGOS` | L1621 | `[{chave: 'stocklab.demo.v15', versao: '1.5'}, {chave: 'stocklab.demo.v14', versao: '1.4'}]`: as chaves antigas do estoque, só no bloco de migração |
| `PRODUTO_NAO_ENCONTRADO` | L85 | `'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.'`; usado em `mostrarProdutoNaoEncontrado` |
| `AVISO_FALHA_TELA` | L87 | `'Não foi possível exibir todos os dados na tela. Recarregue a página.'`; usado em `comProtecao` |
| `CAMPOS_PRODUTO` | L123–L132 | `{nome: 'input-name', sku: 'input-sku', categoria: 'input-category', preco: 'input-price', estoque: 'input-stock', prazoReposicaoDias: 'input-lead-time', estoqueSeguranca: 'input-safety', estoqueMinimoManual: 'input-min-manual'}` (os três últimos, do cartão 11, também listados em `CAMPOS_MINIMO`; as dicas do grupo vêm de `DICA_GRUPO_MINIMO`, `DICA_PRAZO`, `DICA_SEGURANCA` e `DICA_MANUAL`, montadas com as constantes de `regras.js`): o id do campo do formulário para cada `campo` dos erros de `validarProduto` (issue #23); a mensagem de cada campo fica em `${id}-error`. Usada por `limparErroProduto`, `limparErrosProduto`, `mostrarErrosProduto` e pelos listeners de `ligarEventosPainel` |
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

O app desestrutura de `regras` só o que usa; a antiga `LIMITE_ESTOQUE_BAIXO` (sem uso no `app.js`) foi removida junto com `situacaoDoEstoque` e `produtosEmAlerta`, e o padrão vive em `ESTOQUE_MINIMO_PADRAO` (`regras.js`). `PERMISSOES`, `permissoesDoPerfil`, `validarPreco` (que `validarProduto` chama dentro de `regras.js`) e `validarCamposProduto` (obsoleta) também não são desestruturadas.

### 3.2 Estado (`let`)

| Nome | Linha | Tipo | Papel |
|---|---|---|---|
| `data` | L180 | `{products, movements}` | Estado do estoque em memória. Começa vazio e só é trocado por `carregarDados` (as duas leituras da API dão certo ou nada muda) |
| `carregado` | L181 | boolean | `true` depois da primeira leitura bem-sucedida; habilita os botões de dados (`atualizarBotoesDeDados`) |
| `atual` | L301 | `{usuario, acesso}` ou `null` | Última leitura da sessão, só para desenhar |
| `requisicoes` | L465 | número | Chamadas à API em andamento (contadas por `chamarApi`); a releitura em segundo plano espera zerar |
| `atualizando` | L543 | boolean | Releitura em segundo plano em andamento |
| `emTrabalho` | L~470 | `{produto, remocao, movimentacao, restaurar, importar}` | Trava contra envio duplo de cada fluxo (`enviar`) |
| `gravouNaTarefa` | L561 | boolean | A API já confirmou a alteração da tarefa em curso (decide a mensagem se algo falhar depois) |
| `migracao` | L1625 | objeto ou `null` | Dados antigos do navegador pendentes de decisão |
| `painelIniciado` | L1840 | boolean | O painel já foi montado e a carga inicial pedida |
| `removeTarget` | L362 | `{id, index}` ou `null` | Produto do diálogo de exclusão |
| `integranteSel`, `assinaturaLista`, `assinaturaDetalhe` | — | número ou `null`, texto ou `null` | Usuário aberto em Permissões por integrante e as assinaturas do que a lista e o detalhe já desenharam (evitam refazer e perder foco ou marcas) |
| `pendentePerfil` | — | `{id, perfil}` ou `null` | Mudança de perfil à espera da confirmação |

## 4. Funções de módulo

As tabelas seguem a ordem do arquivo e cobrem as funções de módulo. A coluna "Linha" é a da declaração. As marcadas (async) devolvem uma promessa. O que mudou desde a v1.4 é detalhado na seção 5.

### 4.1 Mensagens

| Função | Linha | Papel |
|---|---|---|
| `muitasTentativas` | L121 | Recebe os segundos de espera e devolve o texto `Muitas tentativas seguidas. Aguarde ${s} s e tente de novo.` do atraso de login |
| `semPermissao` | L132 | Recebe o id da permissão e devolve `Seu perfil não tem permissão para ${ACOES[p]}.` |

### 4.2 Dados e formatação

| Função | Linha | Papel |
|---|---|---|
| `$` | L229 | Atalho de `document.getElementById`; sem checagem de nulo: um id ausente faz o acesso seguinte lançar `TypeError` |
| `money` | L230 | Formata um valor em reais no padrão pt-BR (`toLocaleString` com `currency: 'BRL'`) |
| `number` | L232 | Formata um número com separador de milhar pt-BR |
| `escape` | L233 | Troca `& < > " '` por entidades HTML (R28) |
| `listaOuVazio` | L246 | Devolve `itens.map(linha).join('')` ou, se a lista for vazia, o texto de lista vazia recebido |

### 4.3 Dados pela API e migração (issue #17)

| Função | Linha | Papel |
|---|---|---|
| `comoErroApi` | L474 | Converte qualquer erro em `ErroApi` (mensagem genérica se não for um) |
| `mostrarFalhaDeCarga` | L479 | Acende `#server-alert` com o título e a orientação (servidor fora do ar) ou a mensagem da API |
| `chamarApi` (async) | L490 | Toda chamada passa por aqui: conta `requisicoes`, acende ou apaga a faixa do servidor e relança `ErroApi` |
| `carregarDados` (async) | L506 | Lê produtos e movimentações; só troca `data` se as duas leituras derem certo; inverte a ordem das movimentações |
| `atualizarBotoesDeDados` | L518 | Habilita ou desabilita os botões que dependem dos dados (`carregado`) |
| `releituraAposAlteracao` (async) | L526 | Relê e redesenha depois de uma gravação; avisa `AVISO_SALVO_SEM_TELA` se a releitura ou o desenho falharem |
| `atualizarEmSegundoPlano` (async) | L544 | Releitura no `visibilitychange` |
| `enviar` (async) | L562 | Trava, botão desabilitado, "Carregando..." e resultado `{ok, valor}`/`{ok:false, erro}` |
| `carregarInicial` (async) | L1826 | Primeira leitura (e "Tentar novamente"): `carregarDados`, `lerDadosAntigos`, faixas e `render` |
| `lerDadosAntigos`, `guardarDadosAntigos` | L1626, L1661 | Leitura das chaves antigas do estoque e renomeação para `.importado`/`.descartado` (bloco de migração) |
| `atualizarAvisoMigracao`, `migracaoPendente`, `abrirImportacao`, `importarDadosAntigos` (async), `descartarDadosAntigos` | L1671–L1740 | A faixa e o diálogo de migração (seção 5.3) |
| `restaurarDados` (async) | L1586 | Restaurar os dados de exemplo no servidor (seção 5.4) |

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
| `lerAcesso` | L370 | Lê `KEY_ACESSO` com `migrarDadosAcesso` (versão 2; a versão 1 é migrada e a cópia fica em `KEY_ACESSO_V1`); devolve o estado `vazio`, `ok` (com o acesso), `corrompido` (com o texto bruto) ou `indisponivel` |
| `gravarAcesso` | L385 | Valida com `validarDadosAcesso` e só então grava; estrutura inválida ou falha do `localStorage`: `false` |
| `lerSessao` | L395 | Lê `KEY_SESSAO` do `sessionStorage`; só aceita `usuarioId` e `geracao` inteiros seguros, senão `null` |
| `gravarSessao` | L408 | Grava `{usuarioId, geracao}` do usuário em `KEY_SESSAO` |
| `sessaoValida` | L417 | Relê a sessão e o acesso; vale se o usuário existe, está ativo e a `geracao` é igual; devolve `{usuario, acesso}` ou `null`; não grava nada |
| `sessaoOuEncerrar` | L427 | Devolve a sessão válida ou chama `encerrarSessao(AVISO_SESSAO_ENCERRADA)` |
| `pode` | L433 | Usa a última leitura (`atual`) e `permissoesDoUsuario` (via `permitido`); serve só para desenhar |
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
| `limparErrosProduto` | L651 | Aplica `limparErroProduto` a todos os campos de `CAMPOS_PRODUTO` (cinco do produto e os três do estoque mínimo) |
| `mostrarErrosProduto` | L658 | Mostra o erro de cada campo, marca `aria-invalid`, desabilita "Salvar produto" se o preço tem erro, avisa por toast se há erro fora do preço e foca o primeiro campo com erro |
| `mostrarProdutoNaoEncontrado` | L671 | Mostra `PRODUTO_NAO_ENCONTRADO` num alerta, esconde os botões indicados e mostra e foca o "Fechar" (usada pelos diálogos de produto e de exclusão) |
| `showProductNotFound` | L679 | Aplica `mostrarProdutoNaoEncontrado` ao diálogo de produto |
| `resetProductDialog` | L686 | Volta o diálogo ao estado normal (alerta vazio, campos e botões visíveis, "Fechar" oculto, erros por campo limpos) |
| `openProduct` | L873 | Abre o diálogo em modo cadastro (sem id) ou edição, depois de `exigir('produto_editar')` |
| `saveProduct` | L937 | Valida, sincroniza, cadastra ou atualiza o produto, grava e redesenha |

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

### 4.11 Configurações (antes aba Perfil e acesso; issue #30 e cartão 30)

> [!NOTE]
> **Cartão 30, parte 1 (issue #63).** As linhas `Lnnn` desta seção, das seções 5.6 e 4.12 são do `app.js` anterior; as funções novas abaixo não têm linha: procure pelo nome. O arquivo também ganhou, no começo, o bloco do tema (`KEY_TEMA`, `lerTema`, `aplicarTema`, `gravarTema`), e na tela de entrada `atualizarEsperaLogin`, o aviso de Caps Lock, "Mostrar senha" e "Esqueci a senha".

| Função | Linha | Papel |
|---|---|---|
| `lerTema`, `aplicarTema`, `gravarTema` | início do arquivo | Tema Claro, Escuro ou Sistema: `lerTema` lê `stocklab.tema.v15` (valor desconhecido vale `sistema`); `aplicarTema` põe `data-tema` (escolha) e `data-tema-ativo` (`claro` ou `escuro`, o que o CSS usa) em `<html>`; `gravarTema` aplica e guarda (devolve falso se o navegador não deixou). Roda antes de qualquer tela e acompanha `prefers-color-scheme` com "Sistema" |
| `lerAcesso`, `guardarMigracaoAcesso`, `gravarAcesso` | bloco de acesso | `lerAcesso` usa `migrarDadosAcesso` (aceita a versão 2 e converte a 1); na migração, `guardarMigracaoAcesso` guarda a cópia em `KEY_ACESSO_V1` e só então grava a versão 2. `gravarAcesso` só grava a versão 2 validada |
| `permitido`, `pode`, `exigir` | bloco de acesso | `permitido(s, p)` confere `p` em `permissoesDoUsuario(s.usuario, s.acesso.permissoes)` (permissões individuais ou do perfil); `pode` e `exigir` usam `permitido` (antes usavam `temPermissao` com a matriz do perfil) |
| `ABAS_CONFIG`, `abasDoPerfil`, `renderAbasConfig`, `selecionarAbaConfig`, `teclaNasAbasConfig` | bloco Configurações | Abas por perfil: mostram só as do perfil, marcam a ativa (`aria-selected`, `tabindex`), atualizam o contador de pendentes (`pedidosPendentes`) e tratam setas, Home e End. A aba ativa é guardada em `abaConfig` (volta a Meu perfil se deixar de existir para o perfil) |
| `renderSolicitar`, `renderPermissoesSolicitacao`, `renderResumoSolicitacao` | bloco Solicitar acesso | Desenham o formulário do gestor: a lista de permissões (só as do gestor marcáveis, e só no nível personalizado; as marcas do personalizado ficam em `marcasPersonalizadas`) e o resumo ao vivo, com `permissoesDoNivel` e `resumoSolicitacao` |
| `enviarSolicitacao`, `mostrarErroSolicitacao`, `limparErrosSolicitacao`, `aoMudarSolicitacao` | bloco Solicitar acesso | Envio: relê o acesso, chama `validarSolicitacao`, grava `{id, ...solicitacao, criadaEm}` e `proximoIdSolicitacao + 1` com `salvarAcesso` ("Pedido enviado ao administrador.") e limpa o formulário. Erro da regra: no campo, com foco e `aria-invalid` (o erro de `gestor` vira aviso) |
| `renderMinhasSolicitacoes`, `itemDeSolicitacao`, `linhaDeSolicitacao` | bloco Solicitar acesso | Lista os pedidos do próprio gestor, do maior id ao menor, só com `createElement` e `textContent` |
| `renderLiberacao`, `itemDaFila`, `itemDeDecisao`, `nomeDoUsuario`, `contextoDaDecisao` | bloco Liberação de acesso | Fila de pedidos pendentes (menor `id` primeiro) e as 5 últimas decisões, só com `createElement` e `textContent`; `renderLiberacao` compara uma assinatura (`assinaturaLiberacao`) e não refaz a lista sem mudança, para não perder o foco. `contextoDaDecisao` monta o que `decidirSolicitacao` pede (administrador, gestor que pediu, usuários, matriz) a partir do acesso recém-lido |
| `abrirDecisao`, `desenharPermissoesDecisao`, `limparErrosDecisao` | bloco Liberação de acesso | Abre o diálogo único de decisão (Aprovar, Ajustar e aprovar, Recusar). Uma prévia com `decidirSolicitacao` (aprovar) dá o teto de permissões; sem prévia válida (gestor inativo, usuário já existe, nenhuma permissão pedida sobrou) o diálogo nem abre e o aviso da regra é mostrado. A lista marca só o que o gestor ainda tem e explica cada permissão indisponível |
| `decidirPedido` (async), `mostrarErroDecisao`, `aoFecharDecisao` | bloco Liberação de acesso | Reavalia com `decidirSolicitacao` antes e depois do PBKDF2 da senha inicial, grava o pedido (`solicitacaoDecidida`) e o usuário (`usuarioDaSolicitacao` + credencial) e avisa ("Pedido aprovado: usuário … criado.", "Pedido ajustado e aprovado: …", "Pedido de … recusado."). Erro de campo fica no campo; erro de estado fecha o diálogo. `aoFecharDecisao` limpa os campos e devolve o foco |
| `renderMinhasPermissoes` | bloco Configurações | Desenha a lista somente leitura das seis permissões com "Permitido" ou "Não permitido" |
| `renderPerfil` | L935 | Desenha as abas, usuário, perfil, nome e permissões próprias; para quem gerencia usuários, também a seção Permissões por integrante (`renderIntegrantes`) e a matriz Padrões por perfil |
| `comTrava` (async) | L971 | Um envio por vez (`gestaoOcupada`): desabilita o botão enquanto a ação roda |
| `limparErros` | L982 | Esvazia e esconde os blocos de erro e tira `aria-invalid` dos campos indicados |
| `marcarInvalido` | L989 | Mostra o erro, marca `aria-invalid` no campo e dá foco a ele |
| `acessoAtual` | L995 | Relê o acesso; se não estiver `ok`, encerra a sessão e devolve `null` |
| `salvarAcesso` | L1004 | Grava o acesso, reaplica a sessão e a tela e avisa; falha de gravação: `FALHA_GRAVAR_ACESSO` |
| `salvarNome` | L1019 | Valida e grava o nome de exibição do próprio usuário ("Perfil atualizado.") |
| `trocarSenha` (async) | L1040 | Exige a senha atual, valida a nova, grava e sobe a `geracao`; com `trocarSenha: true` (senha inicial da Liberação de acesso) exige uma senha diferente da inicial e apaga a flag |
| `criarUsuario` (async) | L1093 | Valida e cria um usuário com `proximoIdUsuario` |
| `aplicarMudancaPerfil` | — | Troca o perfil sobre o acesso relido, com `validarAlteracaoUsuario` (apaga `permissoesIndividuais`) |
| `mudarPerfil` | L1157 | Lê o select `data-perfil-de`; com permissões personalizadas, abre `perfil-dialog` em vez de gravar; senão chama `aplicarMudancaPerfil` |
| `confirmarMudancaPerfil`, `aoFecharPerfil` | — | Confirmam no diálogo de perfil; ao fechar (Cancelar, Esc ou confirmar) devolvem o seletor ao valor gravado e o foco a ele |
| `alternarAtivo` | L1175 | Ativa ou desativa um usuário, com a mesma validação |
| `abrirRedefinirSenha` | L1194 | Abre o diálogo de nova senha para outro usuário |
| `redefinirSenha` (async) | L1213 | Valida a senha, grava e sobe a `geracao` do usuário alvo |
| `salvarPermissoes` | L1254 | Lê as marcas da matriz, valida com `validarPermissoes` e grava |
| `limparIntegrantes`, `redesenharIntegrantes` | — | Esvaziam a seção Permissões por integrante (sem permissão) ou a refazem com o que está gravado |
| `itemDeIntegrante`, `renderIntegrantes` | — | Montam a lista de usuários (busca e filtro com `filtrarUsuarios`; resultado em `int-status`; foco preservado) |
| `renderDetalheIntegrante`, `atualizarMarcasIntegrante` | — | Atualizam no lugar o detalhe do selecionado e a etiqueta "personalizada" de cada caixa |
| `selecionarIntegrante`, `limparBuscaIntegrantes` | — | Abrem o usuário clicado; "Limpar busca" |
| `salvarIntegrante`, `voltarAoPadraoDoIntegrante`, `gravarPermissoesDoIntegrante` | — | Gravam `permissoesIndividuais` (só o que difere do padrão) ou a apagam; `Permissões atualizadas.` e `Permissões do integrante voltaram ao padrão do perfil.` |
| `ligarEventosPerfil` | L1272 | Liga os formulários de Meu perfil, o de Solicitar acesso, a fila e o diálogo da Liberação de acesso, a escolha do tema, as abas, a tabela de usuários e o botão de permissões |

### 4.12 Painel: eventos e início

| Função | Linha | Papel |
|---|---|---|
| `preencherCategorias` | L1299 | Acrescenta as categorias de `CATEGORIAS` em `#category-filter` e `#input-category` |
| `ligarEventosPainel` | L1303 | Registra, uma única vez, todos os listeners do painel (seção 7) |
| `carregarInicial` | L1826 | Lê o servidor, as chaves antigas e desenha; trata a falha de carga |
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
| `atualizarEsperaLogin` | tela de entrada | Cartão 30: desabilita o botão Entrar com "Aguarde N s…" durante a espera do atraso progressivo e o reabilita ao fim (retoma a contagem ao recarregar). O aviso de Caps Lock (`login-caps`), "Mostrar senha" e "Esqueci a senha" são listeners registrados no fim do arquivo |
| `criarAdministrador` (async) | L1551 | Primeiro acesso: cria o administrador `admin` e abre o painel |

## 5. Funções novas ou alteradas desde a v1.4 (detalhe)

Esta seção detalha só o que foi criado ou mudou na carga (issue #5), na exclusão (issue #4), na refatoração (issue #29) e no acesso (issue #30). As demais funções estão descritas na tabela da seção 4. Convenção dos blocos: **Assinatura** em notação TypeScript inferida do uso (o código é JavaScript puro). `Product` e `Movement` estão em [modelo-de-dados.md](modelo-de-dados.md).

### 5.1 Refatoração do painel (issue #29)

A refatoração moveu as regras do painel para `regras.js`, com o mesmo comportamento: `totaisDoPainel`, `produtosEmAlertaComMinimo`, `obterSituacao`, `ultimasMovimentacoes`, `filtrarProdutos`, `montarCsvProdutos` e `validarCamposProduto` (seção 6). No `app.js` ficaram o desenho, a proteção contra tela pela metade e a troca de aba.

#### `listaOuVazio`

- **Linha:** `listaOuVazio` (L246).
- **Assinatura:** `listaOuVazio(itens: T[], linha: (item: T) => string, vazio: string): string`
- **Efeitos:** nenhum (função pura): `itens.map(linha).join('')` ou o texto `vazio`.
- **Chamada por:** `desenharPainel`, `renderProducts` e `renderMovements`. Substitui os ternários de "lista vazia" que a v1.4 repetia em cada desenho.

#### `linhaMovimentoPainel` e `linhaMovimentoTabela`

Painel e histórico desenham a mesma movimentação de formas diferentes **de propósito** (comentário `Painel e histórico desenham a mesma movimentação` em L540–L542). As duas usam `produtoDaMovimentacao` (`regras.js`) para resolver o produto pelo id e devolvem uma string de HTML.

| Aspecto | `linhaMovimentoPainel` (L543) | `linhaMovimentoTabela` (L552) |
|---|---|---|
| Forma | `div.item-lista` numa lista | `tr` com 5 células |
| Data | só o dia, `toLocaleDateString` (L546) | dia e hora, `toLocaleString` (L557) |
| Rótulo do tipo | `m.type === 'saida'` dá "Saída", qualquer outro valor dá "Entrada" (L545) | `m.type === 'entrada'` dá "Entrada" e selo `selo--sucesso`; qualquer outro valor dá "Saída" e selo `selo--estoque-baixo` (L557) |
| Sinal e quantidade | ícone ↗ ou ↙, `-` ou `+` e `number(m.quantity)` (L550) | só `number(m.quantity)` (L557) |
| Produto sem vínculo | chip `selo selo--neutro` em `item-lista__nome` e `item-lista__detalhe-removido` em `item-lista__subtitulo` (L549) | chip `selo selo--neutro` e `<small class="item-lista__detalhe-removido">` (L556) |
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
  - `#metric-alerts` (L579) recebe a contagem de `produtosEmAlertaComMinimo` e `#low-stock-list` (L580) recebe uma linha por produto em alerta, com nome, "SKU · categoria" e o selo `selo selo--quantidade` "N unidade(s)" (L583); lista vazia: `Nenhum produto em atenção neste momento.` (L584);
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
  2. Cada `.navegacao__link` recebe ou perde `navegacao__link--ativo` conforme `b.dataset.tab === name` (L529–L530).
  3. Cada `.aba` recebe ou perde `oculto` conforme o id da seção seja diferente de `tab-<nome>`, montado por template (`s.id`, L531–L532).
  4. Desestrutura `TITULOS_ABAS[name]` em `[crumb, title, desc]` e escreve `#crumb`, `#page-title` e `#page-description` (L533–L536).
  5. Na aba `perfil`, chama `renderPerfil` (L537).
  6. Chama `render` (L538).
- **Chamada por:** os listeners de `.navegacao__link` e de `[data-open-tab]` (`tab(b.dataset.tab)` em L1307 e `tab(b.dataset.openTab)` em L1311). Não é chamada na carga: a aba exibida ao abrir é a do HTML (`navegacao__link navegacao__link--ativo` em `index.html` L48 e, sem a classe `oculto`, `tab-inicio` em `index.html` L63; as outras quatro seções têm a classe, de `tab-produtos` em `index.html` L73 a `tab-perfil` em `index.html` L81).
- `tab` não altera `#search-input` nem `#category-filter`: os filtros sobrevivem à troca de aba.

Textos de `TITULOS_ABAS` (L499–L525), no formato `[crumb, título, descrição]`:

| Aba | Linhas | crumb | título (`#page-title`) | descrição (`#page-description`) |
|---|---|---|---|---|
| `inicio` | L500–L504 | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | L505–L509 | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | L510–L514 | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | L515–L519 | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |
| `perfil` | | Configurações | Configurações | Cuide do seu perfil. Administrador e gestor também cuidam do acesso da equipe. |

> [!NOTE]
> **Corrigido na v1.5 (issue #29) — D11.** O comentário `D11: nome de aba desconhecido é ignorado, sem efeito colateral.` está em L527. Antes, `tab` desestruturava o objeto de títulos sem checar e lançava `TypeError` depois de já ter alterado as classes (v1.4). Com o HTML atual todos os `data-tab` e `data-open-tab` usam nomes válidos.

#### Auxiliares de erro e de produto não encontrado

- `limparErros(ids, camposInvalidos)` (L982) esvazia e esconde cada bloco de erro e tira `aria-invalid` dos campos. `marcarInvalido(erroId, texto, campoId)` (L989) chama `mostrarErro` (L990), marca o campo com `aria-invalid` (L991) e dá foco a ele (`focus`, L992). `mostrarErro(id, texto)` (L1424) limpa o texto antes de escrever (`textContent`, L1425), para o leitor de tela anunciar de novo, e mostra o bloco.
- Usos: os erros por campo do produto (`input-name-error`, `input-sku-error`, `input-category-error`, `input-price-error` e `input-stock-error`, montados como `${CAMPOS_PRODUTO[campo]}-error`: escritos por `mostrarErro` (L661) e esvaziados por `limparErros` (L647)), o da quantidade da movimentação (`move-quantity-error`, em L866, L887 e L901, por `openMovement`, `onMovementFieldChange` e `saveMovement`), a aba Perfil e a tela de entrada.
- `mostrarProdutoNaoEncontrado(alertaId, ocultarIds, fecharId)` (L671) é a parte comum dos diálogos de produto e de exclusão: escreve `PRODUTO_NAO_ENCONTRADO` (L672), mostra o alerta com `hidden` (L673), esconde os botões indicados com a classe `hidden` (L674), tira `hidden` do botão "Fechar" (`classList.remove`, L675) e o foca (`focus`, L676). `showProductNotFound` (L679) e `showRemoveNotFound` (L778) só passam os ids de cada diálogo.

#### `ligarEventosPainel`, `carregarInicial` e `iniciarPainel`

- `ligarEventosPainel` (L1303) registra todos os listeners do painel, uma única vez; chama `ligarEventosPerfil` (L1345). A lista completa está na seção 7.
- `carregarInicial()` (L1826) substitui o antigo `aplicarCarga`: mostra `#carregando`, lê o servidor (`carregarDados`), lê as chaves antigas (`lerDadosAntigos`) e então `atualizarBotoesDeDados`, `atualizarAvisoMigracao` e `render`; se a leitura falhar, `mostrarFalhaDeCarga`.
- `iniciarPainel(s, interativo)` (L1842): `atual = s`; esconde `#login-screen` e mostra `#layout`; só na primeira vez (`painelIniciado`) chama `ligarEventosPainel` e `carregarInicial`; depois `aplicarPermissoes`, `render` e, se `interativo`, foco em `#page-title`.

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

### 5.3 Dados antigos do navegador: migração (issue #17)

Quem usou o StockLab antes da API tem produtos e movimentações só no `localStorage` (`stocklab.demo.v15` ou `stocklab.demo.v14`). Esse bloco do `app.js` é o **único** que toca nessas chaves.

- **`lerDadosAntigos()`**: lê `stocklab.demo.v15`; sem ela, e só se a v15 nunca foi importada nem descartada (`.importado`/`.descartado`), lê `stocklab.demo.v14`. Valida com `validarDadosV15` (v15) ou `migrarV14paraV15` (v14). Devolve `{chave, versao, bruto, corpo, produtos, movimentacoes}`; `corpo` é `null` se o texto estiver ilegível (só "Descartar"). Erro ao ler o armazenamento: sem dados antigos.
- **`atualizarAvisoMigracao()`**: mostra `#migracao-alert` (só com a permissão `restaurar`) com `Há dados salvos só neste navegador (versão X): N produtos e M movimentações. Eles não estão no servidor.` ou, se ilegíveis, `... mas não puderam ser lidos e não podem ser importados.`
- **`abrirImportacao()`**: relê com `migracaoPendente()` e abre `#importar-dialog`: `Isto substitui os dados do servidor (N produtos e M movimentações agora).` e o botão `Substituir dados do servidor`.
- **`importarDadosAntigos()`**: `enviar` + `apiImportarDados(corpo)` (que valida no servidor, com backup) + releitura. Se der certo: `guardarDadosAntigos(antigo, 'importado')`, fecha o diálogo, esconde a faixa e `Dados do navegador importados para o servidor: N produtos e M movimentações.` Se a API recusar (400 com lista de problemas, 403 com `STOCKLAB_IMPORTACAO=0`), o erro aparece, o diálogo continua e a chave não é marcada.
- **`descartarDadosAntigos()`**: só renomeia a chave para `.descartado`; os dados do servidor não mudam.
- **`guardarDadosAntigos(antigo, sufixo)`**: grava `${chave}.${sufixo}` com o texto original e só então remove a chave original. A cópia nunca é apagada. Se não conseguir gravar, avisa e deixa tudo como estava.
- **`migracaoPendente()`**: relê a chave antes de cada ação; se outra aba já importou ou descartou, esconde a faixa e avisa `Os dados salvos neste navegador já foram importados ou descartados em outra aba.`

```mermaid
flowchart TD
  A["carregarInicial"] --> B["lerDadosAntigos"]
  B -->|"sem dados antigos"| C["sem faixa"]
  B -->|"ilegível"| D["faixa só com Descartar"]
  B -->|"válido"| E["faixa: Importar para o servidor / Descartar"]
  E -->|"Importar"| F["confirmação: substitui os dados do servidor"]
  F -->|"Substituir"| G["apiImportarDados (valida, backup, grava)"]
  G -->|"ok"| H["chave vira .importado, releitura, aviso de sucesso"]
  G -->|"erro"| I["erro na tela, diálogo aberto, chave intacta"]
  E -->|"Descartar"| J["chave vira .descartado"]
```

### 5.4 Produto, exclusão, movimentação, exportação e reset

Todas as ações abaixo começam por `exigir` ou `exigirOuFechar` e, quando gravam, passam por `enviar`: a validação local responde sem ir ao servidor, e a **API decide** (SKU repetido cadastrado em outro navegador, saldo que mudou). O padrão é: exigir a permissão, validar localmente, `enviar` (botão desabilitado e "Carregando..."), reler o servidor, fechar o diálogo e `notify` de sucesso; só depois da resposta OK.

#### `openProduct` e `saveProduct`

- **`openProduct(id)`** (L873): preenche o diálogo; na edição o campo de estoque fica somente leitura (`#input-stock-hint`); os três campos do estoque mínimo são preenchidos com os valores atuais (vazio se ausentes). `saveProduct` valida tudo com `validarProduto`; `corpoDoProduto` envia, na edição, `null` para campo vazio (a API apaga o valor) e, no cadastro, omite o campo vazio. `produtoAlterado` também considera esses campos.
- **`saveProduct`** (L937), passo a passo:
  1. `preventDefault`; sai se já há envio (`emTrabalho.produto`); `exigirOuFechar('produto_editar', 'product-dialog')`;
  2. edição de produto que não existe mais na lista: `render` e `showProductNotFound`, sem enviar;
  3. `validarProduto` com os produtos da lista atual; com erros, `mostrarErrosProduto` (sob cada campo, foco no primeiro) e nada é enviado;
  4. `enviar` com `apiSalvarProduto(id, corpoDoProduto(...))` (o `estoque` só vai no cadastro) e `releituraAposAlteracao`;
  5. erro: `falhaDeProduto` (L880): servidor fora do ar, `Servidor indisponível. Nada foi salvo.`; 404, relê e `showProductNotFound`; erro com `campo` do formulário, sob o campo (`erros` da API quando houver vários) com o diálogo aberto; 409, relê para a lista mostrar o produto que causou o conflito; o resto vira `notify(..., 'erro')`;
  6. sucesso: fecha o diálogo e `Produto atualizado.` ou `Produto cadastrado.`

#### `removeProduct`, `confirmRemoveProduct` e auxiliares (issue #4)

- **`removeProduct(id)`** (L991): `exigir('produto_excluir')`; produto ausente da lista, `showRemoveNotFound`; senão `Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.` e, se a lista mostra movimentações, o aviso de `movementWarning` e o botão `Excluir mesmo assim`. Não grava nada.
- **`confirmRemoveProduct`** (L1039): `exigirOuFechar`; `enviar` com `apiExcluirProduto(id, {confirmar})` e releitura; `falhaDeRemocao` (L1011) trata 404 (relê e mostra "não encontrado"), 409 `confirmar` (apareceram movimentações em outro navegador: relê e mostra o aviso atualizado) e servidor fora do ar. Sucesso: fecha o diálogo e `Produto excluído.`

#### `openMovement`, `saveMovement` e a prévia de saldo

- **`openMovement`** (L1079): `exigir('movimentar')`; sem produtos, `Cadastre um produto antes de movimentar.`; senão opções de `#move-product` (com `escape`), `limparErros`, `updateMovementBalance` e `showModal`.
- **`updateMovementBalance`** (L1099): `Saldo atual: X un.` e, se `aplicarMovimentacao` aceitar a quantidade digitada, ` · Após a entrada|saída: Y un.`
- **`saveMovement`** (L1162): `exigirOuFechar('movimentar', ...)`; confere localmente com `aplicarMovimentacao` (erro sob o campo, nada enviado); `enviar` com `apiRegistrarMovimentacao` e releitura. `falhaDeMovimentacao` (L1137): 422 e 400 com `campo` aparecem sob o campo (422: saldo mudou em outro navegador, relê e atualiza a prévia); 404 de produto; fora do ar. Sucesso: fecha e `Movimentação registrada com sucesso.` O servidor, não a tela, calcula o saldo e a data.

#### `exportCsv`

- `exigir('exportar')`; `montarCsvProdutos(filtered())` (o recorte atual de busca e categoria); `Blob` com BOM UTF-8; link temporário com o nome de `nomeArquivoCsv`; revoga a URL em 500 ms; `Exportação concluída.` Não chama a API e não grava nada.

#### `restaurarDados` (botão `reset-btn`)

- `restaurarDados` (L1586): `exigir('restaurar')`; `confirm('Restaurar os dados iniciais da demonstração? Todos os produtos e movimentações do servidor serão substituídos pelos dados de exemplo.')`; `enviar` com `apiRestaurarDados` (403 se o servidor não estiver com `STOCKLAB_DEMO=1`) e releitura; limpa busca e filtro, `render` e `Dados da demonstração restaurados.`
- **Não apaga** usuários e permissões (ficam no navegador) nem as chaves antigas do estoque no navegador: a faixa de migração continua se houver dados antigos.

### 5.5 Mensagens de `notify` e do alerta

| Mensagem | Função |
|---|---|
| `Servidor indisponível. Nada foi salvo.` (erro) | `falhaDeProduto`, `falhaDeRemocao`, `falhaDeMovimentacao`, `restaurarDados`, `importarDadosAntigos` |
| `Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado.` (aviso) | `releituraAposAlteracao` e `enviar` |
| `semPermissao` | `exigir` |
| `Revise os campos do produto.` (aviso; só quando algum erro não é do preço) | `mostrarErrosProduto` |
| `Produto atualizado.` e `Produto cadastrado.` (só depois da resposta OK) | `saveProduct` |
| `Produto excluído.` | `confirmRemoveProduct` |
| `Cadastre um produto antes de movimentar.` | `openMovement` |
| `Movimentação registrada com sucesso.` | `saveMovement` |
| `Exportação concluída.` | `exportCsv` |
| `Dados da demonstração restaurados.` | `restaurarDados` |
| `Dados do navegador importados para o servidor: N produtos e M movimentações.` | `importarDadosAntigos` |
| `Dados do navegador descartados. Uma cópia ficou guardada neste navegador (<chave>.descartado).` | `descartarDadosAntigos` |
| `Perfil atualizado.` (antes `Nome atualizado.`), `Senha alterada.`, `Usuário ${n.usuario} criado.`, `Perfil de ... alterado para ...`, `Usuário ... ativado|desativado.`, `Senha de ... redefinida.`, `Permissões salvas.`, `Permissões atualizadas.`, `Permissões do integrante voltaram ao padrão do perfil.` | Configurações |

Sem `notify`: as mensagens de `validarProduto` e de `aplicarMovimentacao` (e as de `campo` devolvidas pela API) aparecem sob o campo.

Outras mensagens, fora do `notify` ou repassadas de uma função de `regras.js`:

- `FALHA_GRAVAR_ACESSO` (L115) é o texto do toast quando uma gravação de acesso falha em `salvarAcesso`, `trocarSenha`, `criarUsuario` e `redefinirSenha` (`FALHA_GRAVAR_ACESSO`, L1007, L1078, L1140 e L1246) e do bloco `pa-erro` do primeiro acesso (`FALHA_GRAVAR_ACESSO`, L1608).
- `USE_MEU_PERFIL` (L131) é o toast de `abrirRedefinirSenha` e de `redefinirSenha` quando o alvo é o próprio usuário (`USE_MEU_PERFIL`, L1197 e L1218).
- Em `mudarPerfil`, `alternarAtivo` e `salvarPermissoes` o toast é `notify(v.erro, 'erro')` (L1165, L1184 e L1264), a mensagem devolvida por `validarAlteracaoUsuario` ou `validarPermissoes` (por exemplo `É preciso manter pelo menos um administrador ativo.`, `regras.js` L694, e `Permissões inválidas.`, `regras.js` L705).
- `Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.` (`regras.js` L671) é obtida com `validarAlteracaoUsuario([], id, {})` (L1202, em `abrirRedefinirSenha`) e com `validarAlteracaoUsuario(acesso.usuarios, id, {})` (L1240, em `redefinirSenha`).
- `A senha atual não confere.` (L1057) aparece no bloco `perfil-senha-erro`.
- Erros do produto, cada um no `${id}-error` do seu campo (`mostrarErrosProduto`, L661), com o texto de `validarProduto` (`regras.js` L834): `Informe o nome do produto.` (`regras.js` L841), `O nome do produto pode ter no máximo 70 caracteres.`, `Informe o SKU.`, `O SKU pode ter no máximo 20 caracteres.`, `SKU já cadastrado.`, `Escolha uma categoria da lista.` e `Informe uma quantidade inteira maior ou igual a zero.`; no preço, os de `validarPreco`: `Informe um preço maior que zero.` (`regras.js` L118), `Informe um preço de até R$ 1.000.000,00.` (`regras.js` L125) e `Informe o preço com no máximo 2 casas decimais.` (`regras.js` L132).
- Erro da quantidade, no campo `move-quantity-error`: `Informe uma quantidade inteira maior que zero.` (`regras.js` L53) e `maior que o saldo atual` (`regras.js` L73), com o texto `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`
- Alerta de produto não encontrado: `PRODUTO_NAO_ENCONTRADO` (L85), em `product-form-alert` e `remove-alert`.

### 5.6 Configurações: o que cada função exige e valida

O resumo de cada função está na seção 4.11 e as mensagens de sucesso na seção 5.5; a descrição funcional completa está em [acesso-e-perfis.md](acesso-e-perfis.md) (seção 9). A tabela mostra como cada uma se protege no `app.js`.

| Função | Permissão exigida | Valida com | Efeito na sessão |
|---|---|---|---|
| `renderPerfil` (L935) | nenhuma; os painéis de usuários e de permissões só aparecem com `pode('gerenciar_usuarios')` | não aplicável | Não troca o nome digitado se o campo está em foco (`activeElement`, L941); a matriz só é redesenhada quando as permissões gravadas mudam (`assinaturaMatriz`, L959–L961) |
| `salvarNome` (L1019) | sessão válida (`sessaoOuEncerrar`) | `validarNomeExibicao` | Não derruba nenhuma sessão |
| `trocarSenha` (L1040) | sessão válida (`sessaoOuEncerrar`) | `senhaConfere` (senha atual) e `validarSenha` | `u.geracao += 1` (L1089) derruba as **outras** abas do usuário; esta aba recebe a sessão nova (`salvarAcesso(…, u)`, L1090) |
| `criarUsuario` (L1093) | `gerenciar_usuarios`, conferida antes (L1109) e depois (L1131) do hash | `validarNovoUsuario` e `validarSenha`, de novo depois do hash | Cria o usuário com `ativo: true` (L1149) e `geracao: 0` (L1150) |
| `mudarPerfil` (L1157) | `gerenciar_usuarios` | `validarAlteracaoUsuario` com `{perfil}` (em `aplicarMudancaPerfil`); com permissões personalizadas, antes pede confirmação em `perfil-dialog` | Não derruba sessões; a aba é atualizada por `aplicarPermissoes`; apaga `permissoesIndividuais` |
| `salvarIntegrante`, `voltarAoPadraoDoIntegrante` | `gerenciar_usuarios` | `aplicarPermissoesIndividuais` (administrador fixo; só configuráveis) | Lê as marcas **antes** de `exigir`; grava `permissoesIndividuais` só se difere do padrão; a outra aba recebe pelo `storage` |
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
| `ESTOQUE_MINIMO_PADRAO` | `regras.js` | constante | `5`: mínimo quando não há consumo recente nem mínimo manual | indireto, por `obterSituacao` |
| `obterSituacao` | `regras.js` | função | Rótulo e classe da situação de um produto (`zero`, `low`, `good`) | `renderProducts` |
| `produtosEmAlertaComMinimo` | `regras.js` | função | Produtos em alerta pelo estoque mínimo de cada um, do menor para o maior saldo | `desenharPainel` |
| `totaisDoPainel` | `regras.js` L413 | função | Quantidade de produtos e soma dos saldos | `desenharPainel` |
| `ultimasMovimentacoes` | `regras.js` L425 | função | Movimentações da mais recente para a mais antiga; `n` opcional limita a quantidade | `desenharPainel`, `renderMovements` |
| `filtrarProdutos` | `regras.js` L436 | função | Filtro por categoria exata e busca (sem maiúsculas, acentos e espaços) no nome, no SKU ou na categoria | `filtered` |
| `montarCsvProdutos` | `regras.js` L778 | função | Texto do CSV dos produtos (sem BOM) | `exportCsv` |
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
| `temPermissao` | `regras.js` | função | Verdadeiro só para usuário ativo que tenha a permissão em `permissoesDoUsuario` (individuais ou do perfil) | `decidirSolicitacao` (o app usa `permissoesDoUsuario` direto) |
| `decidirSolicitacao` | `regras.js` | função | Decisão do administrador sobre um pedido pendente (aprovar, ajustar só retirando, recusar com motivo): confere administrador, pedido ainda pendente, gestor ativo que pediu, usuário ainda inexistente e o teto de permissões de hoje | `decidirPedido`, `abrirDecisao` (app.js) |
| `usuarioDaSolicitacao` | `regras.js` | função | Usuário que nasce do pedido decidido, sem id nem credencial: `trocarSenha: true` e `permissoesIndividuais` só se as concedidas diferem do padrão do perfil | `decidirPedido` |
| `solicitacaoDecidida` | `regras.js` | função | Cópia do pedido com situação, `decididaPor`, `decididaEm` e `concedidas` ou `motivoRecusa` | `decidirPedido` |
| `permissoesDoUsuario` | `regras.js` | função | Permissões efetivas do usuário (individuais ou do perfil; administrador todas; inativo nenhuma) | `pode`, `exigir`, `renderMinhasPermissoes` |
| `validarAlteracaoUsuario` | `regras.js` L664 | função | Simula mudança de perfil ou de situação e recusa deixar a lista sem administrador ativo | `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha` |
| `validarPermissoes` | `regras.js` L704 | função | Valida a configuração `{gestor, operador}` e a devolve em ordem canônica | `salvarPermissoes` |
| `permissoesDoPerfil` | `regras.js` | função | Padrão do perfil (falha fechada) | `renderDetalheIntegrante`, `voltarAoPadraoDoIntegrante` |
| `permissoesPersonalizadas` | `regras.js` | função | Diz se as individuais diferem do padrão | `renderDetalheIntegrante` (Voltar ao padrão), `mudarPerfil` (confirmação) |
| `aplicarPermissoesIndividuais` | `regras.js` | função | Valida (`validarPermissoesIndividuais`) e devolve o usuário com `permissoesIndividuais` só quando difere do padrão | `salvarIntegrante`, `voltarAoPadraoDoIntegrante` |
| `filtrarUsuarios` | `regras.js` | função | Filtra por nome ou usuário (sem acento) e perfil | `renderIntegrantes` |
| `validarDadosAcesso` | `regras.js` | função | Valida o conteúdo de `stocklab.acesso.v15` na versão 2 (usuários, permissões individuais, solicitações) | `gravarAcesso`, `migrarDadosAcesso` |
| `migrarDadosAcesso` | `regras.js` | função | Lê a versão 2 ou converte a 1 sem perda (`migrado: true`) | `lerAcesso` |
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
| — | `int-busca` | `input` | `renderIntegrantes` | — |
| — | `int-filtro` | `change` | `renderIntegrantes` | — |
| — | `int-limpar` | `click` | `limparBuscaIntegrantes` | — |
| — | `int-lista` | `click` | `selecionarIntegrante` (`data-integrante`) | `gerenciar_usuarios` (a lista só existe para quem tem) |
| — | `int-detalhe` | `change` | `mudarPerfil` (select `data-perfil-de`) ou `atualizarMarcasIntegrante` (caixa `int-permissao`) | `gerenciar_usuarios` |
| — | `int-detalhe` | `click` | `alternarAtivo` (`data-alternar-ativo`) ou `abrirRedefinirSenha` (`data-redefinir-senha`) | `gerenciar_usuarios` |
| — | `int-salvar`, `int-voltar` | `click` | `salvarIntegrante`, `voltarAoPadraoDoIntegrante` | `gerenciar_usuarios` |
| — | `perfil-dialog-confirmar` | `click` | `confirmarMudancaPerfil` | `gerenciar_usuarios` |
| — | `perfil-dialog` | `close` | `aoFecharPerfil` | — |
| L1296 | `permissoes-salvar` | `click` | `salvarPermissoes` | `gerenciar_usuarios` |
| L1305–L1307 | `.navegacao__link` (todos) | `click` | `tab(b.dataset.tab)` | nenhuma |
| L1308–L1311 | `[data-open-tab]` (hoje só "Ver todas") | `click` | `tab(b.dataset.openTab)` | nenhuma |
| L1313–L1316 | `[data-close]` (botões de Cancelar, ✕ e Fechar) | `click` | `$(b.dataset.close).close()` | nenhuma |
| L1318 | `add-btn` | `click` | `openProduct()` | `produto_editar` |
| L1319 | `product-form` | `submit` | `saveProduct` | `produto_editar` |
| L1320–L1324 | os campos de `CAMPOS_PRODUTO` (`input-name`, `input-sku`, `input-category`, `input-price`, `input-stock`, `input-lead-time`, `input-safety`, `input-min-manual`) | `input` (`change` na categoria) | `limparErroProduto` | nenhuma |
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
| L1803 | `storage` (em `window`, painel) | `storage` | função inline (abaixo): só a chave de acesso | sessão válida |
| L1812 | `visibilitychange` (em `document`) | `visibilitychange` | `atualizarEmSegundoPlano` quando a aba fica visível | nenhuma |
| L1815 | `server-retry-btn` | `click` | `carregarInicial` | nenhuma |
| L1816–L1821 | `migracao-importar-btn`, `migracao-descartar-btn`, `importar-confirm-btn` | `click` | `abrirImportacao`, `descartarDadosAntigos`, `importarDadosAntigos` | `restaurar` |
| L1822 | `reset-btn` | `click` | `restaurarDados` | `restaurar` |
| L1377 | `logout-btn` | `click` | `encerrarSessao(AVISO_SAIU)` | nenhuma |
| L1444 | `storage` (em `window`, entrada) | `storage` | função inline que refaz `mostrarEntrada` | nenhuma |
| L1620 | `login-form` | `submit` | `entrarComSenha` | nenhuma (tela de entrada) |
| L1621 | `primeiro-acesso-form` | `submit` | `criarAdministrador` | nenhuma (tela de entrada) |

**Listener `storage` do painel (L1803).** Reage a mudanças feitas em **outra aba** só nos dados de acesso: chave nula (armazenamento limpo) ou `KEY_ACESSO` leva a `sessaoOuEncerrar`, `atual = s`, `aplicarPermissoes` e `render`; se a sessão não vale mais, a página recarrega para o login. Qualquer outra chave é ignorada: o estoque não é mais sincronizado por esse evento.

**Listener `visibilitychange` (L1812).** Quando a aba volta a ficar visível, `atualizarEmSegundoPlano` relê produtos e movimentações do servidor (se não houver chamada em andamento), atualiza os botões e redesenha; com o diálogo de movimentação aberto, atualiza a prévia de saldo. Duas abas visíveis ao mesmo tempo não se atualizam em tempo real. O listener do painel só existe depois do login; o da entrada, só na tela de entrada.

UC-01 (consultar painel) não tem listener próprio: é a `render` de `iniciarPainel` e a aba `inicio`. UC-12 (gravar) é a chamada à API dentro de cada função (`enviar`), não um evento.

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
  F --> M["primeira vez: ligarEventosPainel e carregarInicial (lê o servidor)"]
  L --> M
  M --> N["aplicarPermissoes e render"]
```

### 8.2 Salvar produto

Cobre UC-04 (cadastrar) e UC-05 (editar). O diálogo só fecha depois da resposta OK da API (ou quando a permissão é negada); em erro de validação ou da API ele permanece aberto.

```mermaid
flowchart TD
  S["submit product-form"] --> PD["preventDefault"]
  PD --> EX{"exigirOuFechar produto_editar"}
  EX -->|"não"| FE["diálogo fechado, nada acontece"]
  EX -->|"sim"| ID{"edição de produto que sumiu da lista?"}
  ID -->|"sim"| NF["render e showProductNotFound, sem enviar"]
  ID -->|"não"| V["validarProduto com os 5 campos e a lista atual"]
  V --> OK{"v.ok?"}
  OK -->|"não"| E1["mostrarErrosProduto: erro em cada campo, foco no primeiro, nada enviado"]
  OK -->|"sim"| EN["enviar: botão desabilitado, Carregando..., apiSalvarProduto"]
  EN --> R{"resposta"}
  R -->|"erro com campo, ex.: 409 SKU"| E2["mensagem da API sob o campo, diálogo aberto"]
  R -->|"servidor fora do ar"| E3["Servidor indisponível. Nada foi salvo."]
  R -->|"404"| E4["relê e showProductNotFound"]
  R -->|"OK"| RL["releituraAposAlteracao"]
  RL --> N["close e notify Produto atualizado. ou Produto cadastrado."]
```

`mostrarErrosProduto` mostra todos os erros de uma vez, e o erro de preço e o aviso "Revise os campos do produto." podem aparecer juntos.

### 8.3 Registrar movimentação

Fluxo de UC-07. A conferência local usa `aplicarMovimentacao`, mas quem decide é a API (o saldo pode ter mudado em outro navegador).

```mermaid
flowchart TD
  S["submit movement-form"] --> PD["preventDefault"]
  PD --> EX{"exigirOuFechar movimentar"}
  EX -->|"não"| FE["diálogo fechado"]
  EX -->|"sim"| AM["aplicarMovimentacao(p, type, quantity) na lista atual"]
  AM --> OK{"ok?"}
  OK -->|"não"| E1["erro sob o campo, diálogo aberto, nada enviado"]
  OK -->|"sim"| EN["enviar: apiRegistrarMovimentacao"]
  EN --> R{"resposta"}
  R -->|"422 ou 400 com campo"| E2["mensagem da API sob o campo; 422 relê e atualiza a prévia"]
  R -->|"fora do ar"| E3["Servidor indisponível. Nada foi salvo."]
  R -->|"OK"| RL["releituraAposAlteracao, close"]
  RL --> N["notify Movimentação registrada com sucesso."]
```

### 8.4 Excluir produto

"Excluir" só abre a confirmação; a exclusão acontece em `confirmRemoveProduct`, com permissão e chamada à API.

```mermaid
flowchart TD
  A["click em data-remove"] --> X0{"exigir produto_excluir"}
  X0 -->|"não"| FE["toast Seu perfil não tem permissão..."]
  X0 -->|"sim"| B["removeProduct: removeTarget, resetRemoveDialog"]
  B --> P{"produto na lista?"}
  P -->|"não"| NF["showRemoveNotFound, só Fechar"]
  P -->|"sim"| W["descrição e aviso e Excluir mesmo assim se há movimentações"]
  W --> F["showModal, foco em Cancelar"]
  F --> X{"Cancelar, ✕ ou Esc?"}
  X -->|"sim"| CL["close: restoreRemoveFocus"]
  X -->|"confirmar"| C2["confirmRemoveProduct: enviar apiExcluirProduto"]
  C2 --> R{"resposta"}
  R -->|"404"| NF
  R -->|"409 confirmar"| W2["relê e mostra o aviso atualizado"]
  R -->|"fora do ar"| E3["Servidor indisponível. Nada foi salvo."]
  R -->|"OK"| OK["releitura, close e notify Produto excluído."]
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
  E --> F["link download stocklab-produtos-AAAA-MM-DD.csv e click"]
  F --> G["revokeObjectURL após 500 ms"]
  F --> H["notify Exportação concluída."]
```

### 8.6 Restaurar dados da demonstração

Exige a permissão `restaurar` e pede confirmação. Os dados do **servidor** voltam ao exemplo (a API responde 403 sem `STOCKLAB_DEMO=1`), os filtros são limpos; a aba atual, os usuários e as chaves antigas do navegador não mudam.

```mermaid
flowchart TD
  A["click reset-btn"] --> X{"exigir restaurar"}
  X -->|"não"| FE["toast de permissão"]
  X -->|"sim"| B{"confirm: Restaurar os dados iniciais da demonstração?"}
  B -->|"cancelar"| N["nada acontece"]
  B -->|"confirmar"| C["enviar: Carregando... em #restaurar-carregando, apiRestaurarDados"]
  C --> R{"resposta"}
  R -->|"erro"| E["notify de erro (ex.: 403 ou Servidor indisponível)"]
  R -->|"OK"| D["releitura, limpa search-input e category-filter, render"]
  D --> G["notify Dados da demonstração restaurados."]
```

### 8.7 Troca de aba

Os dois gatilhos (menu lateral, L1307, e o botão "Ver todas", L1311) chamam `tab(nome)`. Um nome fora de `TITULOS_ABAS` é ignorado sem efeito; a aba `perfil` também redesenha a aba Perfil.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant NL as navegacao__link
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
  AT --> P{"permissoesDoUsuario"}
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
- **Atributos `data-*` gerados pelo JS:** `data-edit` (L625) e `data-remove` (L628) na tabela de produtos; `data-integrante` e `data-integrante-usuario` nos botões da lista de integrantes (`itemDeIntegrante`); `data-perfil-de`, `data-alternar-ativo` e `data-redefinir-senha` ficam no detalhe do integrante (HTML estático, valores postos por `renderDetalheIntegrante`); `data-perfil` e `data-permissao` nas caixas da matriz (L963). A delegação da tabela de produtos lê `data-edit` (L1326) e `data-remove` (L1327); a do detalhe do integrante (`#int-detalhe`) lê `data-perfil-de`, `data-alternar-ativo` e `data-redefinir-senha`; `salvarPermissoes` lê `data-perfil` e `data-permissao` em L1258.
- **Atributo `hidden` × classe `oculto`.** Elementos que o JS esconde com `.hidden = true` usam o atributo (regra `[hidden]` do `styles.css`, `display: none !important`): botões do cabeçalho (`add-btn` em L476 até `move-btn` em L479), painéis, blocos de erro. Botões de diálogo e `product-fields` usam a **classe** `oculto` (`classList.add('oculto')`, L674): `.botao` e `.formulario` definem `display` e o atributo não os esconderia (regra `.oculto`, utilitário no fim do `styles.css`). As seções de aba também usam a classe (L532).
- **Classes de estado que o JS alterna** (modificadores e utilitários; ver [css.md](css.md), seção 8): `navegacao__link--ativo` (L530, em `.navegacao__link`), `oculto` (L532, em `.aba`) e `notificacao--visivel` (em `#toast`, quando a fila tem itens); `solicitacao__permissao--indisponivel` marca o item de permissão que o pedido não pode ter.
- **Classes geradas nos templates:**
  - painel: `item-lista` (L550), `item-lista__nome` (L548), `item-lista__subtitulo` (L548), `movimentacao__meta` (L550), `movimentacao__tipo` (L550, com `movimentacao__tipo--saida` quando a movimentação é saída), `selo selo--quantidade` (L583), `estado-vazio` (L584), `item-lista__detalhe-removido` (L549) e `selo selo--neutro` (L549, produto sem vínculo);
  - tabela de produtos: `selo` (L633) com `selo--sucesso`, `selo--estoque-baixo` ou `selo--estoque-zerado` (a constante `MODIFICADOR_SITUACAO` traduz `good`, `low` e `zero`, valores de `obterSituacao`, que não mudaram), `acoes-tabela` (L631), `acoes-tabela__perigo` no botão Excluir (L628) e `celula-discreta` quando não há ação disponível (L632);
  - histórico (L557): `selo` com `selo--sucesso` (entrada) ou `selo--estoque-baixo` (demais) e `item-lista__detalhe-removido` (L556);
  - lista de integrantes: `integrantes__item` e `integrantes__item-texto` (botão de cada usuário) e `selo` com `selo--sucesso` (ativo) ou `selo--neutro` (inativo);
  - pedidos e decisões: `solicitacao__item`, `solicitacao__topo`, `solicitacao__detalhes`, `solicitacao__acoes`, `liberacao__decisao`, `liberacao__decisao-info` e `selo selo--<situação>` (`pendente`, `aprovado`, `ajustado` ou `recusado`);
  - avisos (toast): `notificacao__item`, `notificacao__item--aviso` ou `--erro`, `notificacao__texto` e `notificacao__fechar`;
  - aviso de carga: `erro-carregamento` (L33).
- **Estilo inline gerado pelo JS:** só na linha de lista vazia da tabela de produtos (`style="text-align:center;padding:35px"`, L635).
- **`$(id)` sem o elemento:** `document.getElementById` devolve `null` e o acesso seguinte lança `TypeError`. O desenho está protegido por `comProtecao` (L595), mas os listeners e as ações **não**: um id ausente dentro de `ligarEventosPainel` (L1303) interrompe o registro dos listeners seguintes.
- Os significados visuais das classes estão em [css.md](css.md).

## 10. Pontos de extensão (onde estão os valores fixos)

| Valor fixo | Onde está |
|---|---|
| Estoque mínimo padrão (`5`) | `ESTOQUE_MINIMO_PADRAO` em `regras.js` (uma só ocorrência; `calcularEstoqueMinimo` e `obterSituacao` o usam) |
| Duração dos avisos (sucesso 3500 ms, aviso 7000 ms; erro até fechar) | `AVISOS` (perto de `notify`) |
| Revogação da URL do CSV (500 ms) | `revokeObjectURL` (L929) |
| Nome do arquivo CSV | `stocklab-produtos-AAAA-MM-DD.csv`, gerado por `nomeArquivoCsv('stocklab-produtos', new Date())` em `exportCsv` (data local) |
| Colunas, separador (`;`), quebra de linha e aspas do CSV | `montarCsvProdutos` em `regras.js` L778 (`cabecalho`, `regras.js` L788); o BOM é acrescentado em `exportCsv` (`new Blob`, `app.js` L1205) |
| Quantidade de movimentações no painel (4) | `RECENTES_NO_PAINEL` (L99) |
| Categoria padrão do cadastro | `CATEGORIAS[0]` (L711), em `openProduct`; o valor `'Informática'` vem de `regras.js` L808 |
| Lista de categorias | `CATEGORIAS` em `regras.js` L808 (uma só ocorrência; `preencherCategorias`, L1299, preenche `category-filter` e `input-category`) |
| Limites do produto | `PRODUTO_NOME_MAXIMO` (`regras.js` L809, 70) e `SKU_MAXIMO` (`regras.js` L810, 20); o `maxlength` do HTML (`index.html` L136 e L141) repete os dois valores |
| Campos do formulário de produto | `CAMPOS_PRODUTO` (L123) |
| Tipos de movimentação | Não estão no JS do app: `move-type` (`index.html` L175, as opções) e `aplicarMovimentacao` (`regras.js` L21), que aceita só `entrada` e `saida` |
| Dados de exemplo e contadores de id (9 e 4) | `server/src/dados-exemplo.js` (o `app.js` não tem mais `initialData`) |
| Chaves de armazenamento | Acesso: `KEY_ACESSO` (L125), `KEY_ACESSO_CORROMPIDO` (L126), `KEY_SESSAO` (L127), `KEY_TENTATIVAS` (L128), `KEY_AVISO_LOGIN` (L129). Estoque antigo (só migração): `DADOS_ANTIGOS` (L1621) |
| Iterações do PBKDF2 (600 000) | `ITERACOES_PBKDF2` (L106) |
| Atraso do login | `atrasoLogin` em `regras.js` L800 |
| Limites de usuário, nome e senha | `USUARIO_FORMATO` (`regras.js` L529), `NOME_MAXIMO` (`regras.js` L532), `SENHA_MINIMO` (`regras.js` L533), `SENHA_MAXIMO` (`regras.js` L534), `ITERACOES_MINIMO` (`regras.js` L535) e `ITERACOES_MAXIMO` (`regras.js` L536) |
| Permissões padrão | `PERMISSOES_PADRAO` em `regras.js` L520 |
| Textos de aba | `TITULOS_ABAS` (L499–L525) |
| Mensagens de login, aviso e permissão | de `LOGIN_INVALIDO` (L107) até `semPermissao` (L132) |
| Textos do estado da conexão e da migração | `SERVIDOR_INDISPONIVEL`, `ORIENTACAO_SERVIDOR`, `NADA_SALVO`, `AVISO_SALVO_SEM_TELA` (L106–L111); faixa e diálogo de migração em `atualizarAvisoMigracao` e `abrirImportacao` |
| Rótulos "Produto removido" e "Produto não identificado" | `produtoDaMovimentacao` em `regras.js` L361 |
| Moeda e idioma (`BRL`, `pt-BR`) | `money` (L230), `number` (L232), `toLocaleDateString` (L546) e `toLocaleString` (L557) |
| Texto do `confirm` do reset | `restaurarDados` (L1586) |
| Dados de demonstração | `server/src/dados-exemplo.js` |

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes.** `dadosExemplo` (`server/src/dados-exemplo.js`): os estoques de exemplo não derivam das movimentações de exemplo. "Monitor LED 24" (`Monitor LED 24`, L169) tem estoque 2 e uma saída de 1, e "Caneta gel azul" (`Caneta gel azul`, L177) tem estoque 28 e uma entrada de 12. Efeito apenas informativo: o estoque não é recalculado a partir do histórico em nenhum ponto do código. As datas das movimentações de exemplo não têm fuso (`2026-11-18T10:05:00`, L207).

## 11. Histórico (até a v1.5)

Até a v1.5 (antes do cartão 15) os dados do estoque ficavam no `localStorage` (`stocklab.demo.v15`, antes `stocklab.demo.v14`), com `persist`, `readStorage`, `syncFromStorage`, a carga com `interpretar`/`carregar` e `initialData`; as abas se sincronizavam pelo evento `storage`. Essas funções foram removidas no cartão 15 (veja `git log` do cartão 15 e a seção 1.2).

### v1.4

Na v1.4 o `app.js` tinha 65 linhas (commit `ceb1b68`), com a maior parte das instruções concentrada em poucas linhas longas. O arquivo tinha a variável `currentTab`, escrita em `tab` e nunca lida, e as funções `status(p)` e a constante `titles` (dentro de `tab`) para a situação do estoque e os textos de aba. Não havia login nem permissões; a persistência era uma só chave (`stocklab.demo.v14`) e a carga acontecia ao abrir o script. As referências `Lnn` da versão anterior desta documentação eram desse arquivo e deixaram de valer: a v1.5 reformatou o arquivo (Prettier), a #29 moveu as regras do painel para `regras.js`, e a #30 acrescentou o acesso.

Para consultar o código da v1.4: `git show ceb1b68:app.js`. As correções feitas entre a v1.4 e a develop (D1 a D6, D10 e D11) estão em [regras-de-negocio.md](regras-de-negocio.md), seção 4.
