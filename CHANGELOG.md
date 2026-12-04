# Changelog

Todas as mudanças relevantes do StockLab ficam registradas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). As versões seguem a numeração do produto (1.4, 1.5, ...). Os códigos D1 a D14 são os defeitos do catálogo em [docs/codigo/regras-de-negocio.md](docs/codigo/regras-de-negocio.md#4-catálogo-de-defeitos).

## [Não lançado]

### Segurança

- "Restaurar dados" vem **desligado por padrão** (cartão 33, [#58](https://github.com/Ks7dev/StockLab---Upgrade/issues/58)): `POST /api/dados/restaurar` apaga os dados do servidor para todos e a API não tem autenticação. Sem `STOCKLAB_DEMO=1` (ou com qualquer outro valor) responde 403 com "Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1." e não altera nada; antes só `STOCKLAB_DEMO=0` desligava. `npm run dev` liga o modo demonstração pelo argumento `--demo` (portátil, sem `cross-env`); `npm start` não liga. **Quem dependia do padrão antigo deve usar `npm run dev` ou `STOCKLAB_DEMO=1`.** `criarApp` aceita `demo` para os testes.

### Alterado

- Integração do front com a API (cartão 15, [#17](https://github.com/Ks7dev/StockLab---Upgrade/issues/17)): a tela deixa de gravar produtos e movimentações no `localStorage` e passa a usar a API por um cliente novo, `api.js` (`fetch`, `ErroApi`). Cada alteração chama a API e depois relê o servidor e redesenha; o sucesso só aparece depois de uma resposta OK. Erros da API com `campo` aparecem sob o campo e o diálogo continua aberto (SKU duplicado, por exemplo); os demais viram aviso de erro. Durante a leitura inicial e cada envio a tela mostra "Carregando..." e o botão de salvar fica desabilitado (sem envio duplo). Com o servidor fora do ar, ou aberta por `file://`, aparece a faixa "Servidor indisponível" com a orientação de rodar `npm start` e abrir <http://127.0.0.1:3000>. A sincronização entre abas por evento `storage` virou uma releitura do servidor quando a aba volta a ficar visível. **Quem abria o `index.html` direto agora precisa do servidor.** O login e os perfis continuam locais; a API continua sem autenticação.
- Na edição de produto o campo de estoque fica somente leitura e não é enviado (a API recusa `estoque` diferente do atual); ajustar o saldo depende do diálogo de ajuste de inventário (pendência abaixo).
- Os testes e2e passam a subir o servidor real por arquivo, com repositório temporário e porta livre; os dados de cada teste são semeados pela API ou pelo repositório, nunca pelo `localStorage`.
- Documentação do código atualizada para o front integrado à API (cartão 31, [#56](https://github.com/Ks7dev/StockLab---Upgrade/issues/56)): `docs/codigo/modelo-de-dados.md`, `casos-de-uso.md`, `regras-de-negocio.md` e o `README.md` da pasta passam a descrever o `server/data/dados.js` como fonte da verdade, o fluxo pela API (carregando, servidor indisponível, erro sob o campo) e a importação dos dados do navegador (formatos v1.5 e v1.4). Novo caso de uso UC-20 (importar ou descartar os dados antigos do navegador); o UC-12 passa a ser "Manter os dados no servidor". As referências `Lnnn` do código atual viram nomes de função; `persist`, `syncFromStorage` e o `localStorage` do estoque aparecem só como histórico "até a v1.5".

### Documentação

- Revisão pós-integração (cartão 32, [#57](https://github.com/Ks7dev/StockLab---Upgrade/issues/57)): `LEIA-ME.txt`, `README.md`, `docs/codigo/` e `docs/testes-v1.5.md` passam a descrever o estado atual (front ligado à API, estoque mínimo, "Restaurar dados" restaurando o servidor e só no modo demonstração, edição de produto sem alterar o saldo). Removida a frase "a proteção real vem com o back-end": a API ainda não tem login nem confere perfil, e a autenticação está planejada (cartão 34). Roteiro T3.3 e T3.8 com o CSV real (vírgula decimal, valor total e situação) e registro da execução automatizada atualizado; nome real do CSV (`stocklab-produtos-AAAA-MM-DD.csv`) em `app-js.md`; exemplo de restauração de backup sem arquivo fictício; premissa da pergunta 9 registrada em `docs/entrega-v1.5.md` (04/12/2026); teste em máquina limpa registrado no README. Trechos da v1.4 e da v1.5 ficam marcados como históricos. A mensagem de erro dos testes de navegador sem Playwright agora manda rodar `npm install` e `npm run setup:navegador`.

### Pendências (fora do cartão 15)

- Esconder "Restaurar dados" na tela quando o modo demonstração estiver desligado (exige um endpoint de configuração); hoje o botão aparece e a API responde 403.
- Checagem de SKU duplicado por texto em `produtos.service.js` (a regra de unicidade ainda compara textos no serviço, fora de `validarProduto`).
- Dividir o `app.js` em `ui.js` e `main.js`.
- Diálogo de ajuste de inventário no navegador (aguarda o desenho no Figma); hoje o ajuste existe só na API e o estoque, na tela, só muda por movimentação. A pergunta 9 está resolvida pela premissa de 04/12/2026: o estoque só muda por movimentação ou ajuste; a edição do produto não altera a quantidade.
- Autenticação da API (o login da tela é só local).

### Corrigido

- Busca de produtos (cartão 23, [#25](https://github.com/Ks7dev/StockLab---Upgrade/issues/25)): ignora maiúsculas, acentos e espaços nas pontas e passa a procurar também na categoria. `mouse`, `MOUSE` e ` Mouse ` encontram "Mouse sem fio Pro", `escritorio` encontra a categoria Escritório, `compácto` encontra "Teclado compacto" e `ace-202` encontra o SKU `ACE-202`. Nova regra `normalizarTexto` em `regras.js`, usada por `filtrarProdutos`; como o servidor reaproveita essa função, `GET /api/produtos?busca=` e o CSV `GET /api/produtos/exportar.csv?busca=` seguem a mesma regra e trazem os mesmos itens da tabela. O select de categoria continua exato. Sem resultado, a tabela mostra "Nenhum produto encontrado para '<termo>'." (termo escapado); sem busca, "Nenhum produto encontrado.". ([D9](docs/codigo/regras-de-negocio.md#d9--busca-sensível-a-maiúsculas-e-acentos-corrigido-no-cartão-23-issue-25))
- Mensagens de erro (cartão 25, [#27](https://github.com/Ks7dev/StockLab---Upgrade/issues/27)): `notify(mensagem, tipo)` passa a ter os tipos `sucesso`, `aviso` e `erro` e uma fila. Um aviso novo não sobrescreve o anterior; o erro fica até o usuário clicar em "Fechar" (`role="alert"`), e o sucesso e o aviso somem sozinhos (3,5 s e 7 s, `aria-live="polite"`). Falha de gravação: "Movimentação registrada com sucesso." e "Dados da demonstração restaurados." eram exibidos mesmo quando o navegador não conseguia gravar, e o erro era logo apagado pelo sucesso (R04). Agora o sucesso só aparece depois da gravação confirmada, a tela volta ao que está gravado e o erro permanece. O erro de movimentação (produto, tipo ou quantidade) aparece sob o campo, com foco nele. Textos novos: `SKU já cadastrado.` (antes `SKU <SKU> já cadastrado.`) e `Escolha o tipo de operação: entrada ou saída.` (antes `Tipo de operação inválido.`); a API devolve os mesmos textos. Novo guia [docs/guia-de-textos.md](docs/guia-de-textos.md) com todas as mensagens atuais. Avisos emitidos com um diálogo modal aberto aparecem dentro dele (antes ficavam escondidos atrás do fundo escurecido); ao fechar um erro o foco volta ao elemento anterior; a fila tem no máximo 5 itens.
- A exportação CSV passa a abrir corretamente em planilhas pt-BR e deixa de executar fórmulas. Preços e valores saem com vírgula decimal e 2 casas (`2899,90`, sem separador de milhar). Célula de texto que começa com `=`, `+`, `-`, `@`, tabulação ou CR ganha um apóstrofo na frente (um nome de produto como `=SOMA(1;1)` não vira fórmula; um número negativo formatado como texto também recebe o apóstrofo). O arquivo se chama `stocklab-produtos-AAAA-MM-DD.csv` e o botão passa a dizer "Exportar CSV (filtro atual)". (D12, cartão 24)
- `npm install` passa a preparar o ambiente de testes: Playwright (1.63.0) e Prettier (3.10.1) viram `devDependencies` com versão fixa e `package-lock.json`. Antes o `package.json` não declarava dependências, então `npm install` não instalava nada e `npm run test:e2e` só funcionava com Playwright global. Novo comando `npm run setup:navegador` baixa o Chromium; `engines` exige Node 22+ (`.npmrc` com `engine-strict`). Os comandos `format` usam o Prettier local, sem `npx --yes`.
- O SKU passa a ser único. Cadastrar um produto com um SKU já usado por outro, ou trocar o SKU de um produto para o de outro, é recusado com a mensagem `SKU já cadastrado.` no campo (texto ajustado na issue #27). A comparação ignora espaços nas pontas e maiúsculas/minúsculas, e o SKU é gravado sem espaços nas pontas e em maiúsculas. Editar um produto mantendo o próprio SKU continua permitido, e o nome pode repetir. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23), [D8](docs/codigo/regras-de-negocio.md#d8--sku-duplicado-permitido-corrigido-no-cartão-21-issue-23))
- A categoria precisa ser uma das três da lista (Informática, Escritório, Acessórios). Um produto antigo com outra categoria abre a edição sem categoria escolhida e só é salvo depois que uma for escolhida. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))
- A quantidade do produto precisa ser um número inteiro maior ou igual a zero, dentro do limite que o navegador calcula com exatidão. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))

### Adicionado

- Segurança da importação (revisão do cartão 15): `STOCKLAB_IMPORTACAO=0` desliga `POST /api/dados/importar` (403; `STOCKLAB_DEMO=0` não a desliga); proteção contra DNS rebinding em todas as rotas (`Host` que não seja IP literal ou `localhost` recebe 403, salvo nomes em `STOCKLAB_HOSTS_PERMITIDOS`); a importação valida cada produto com `validarProduto` e cada movimentação (tipo, quantidade, data e `produtoId` inteiro; movimentação de produto já excluído é aceita e aparece como "Produto removido", como no `DELETE` com `confirmar=true`), com lista limitada de problemas; a rotação de 10 backups pode descartar cópias antigas. A API continua sem autenticação.
- `POST /api/dados/importar`: substitui os dados do servidor pelos que estavam só no navegador (formato v1.5 ou v1.4, convertido por `migrarV14paraV15`), valida tudo antes de gravar (400 com "Nada foi alterado.") e mantém o backup. Limite de corpo de 5 MB nessa rota (413 com mensagem em português).
- Migração pela tela: se houver dados antigos no navegador (`stocklab.demo.v15` ou `stocklab.demo.v14`), uma faixa oferece "Importar para o servidor" (com confirmação de que substitui os dados do servidor) ou "Descartar". A chave nunca é apagada: vira `<chave>.importado` ou `<chave>.descartado`. É o único uso do `localStorage` com dados de estoque, isolado em um bloco do `app.js` e vigiado por `test/unit/sem-armazenamento-local.test.js`.

- `README.md` técnico na raiz: requisitos (Node 22+), instalação, `npm start` e `npm run dev`, variáveis de ambiente, estrutura de pastas, onde ficam os dados e como fazer backup e restaurar, resumo da API, testes e limitações. Novo `.nvmrc` com a versão `22` do Node. (cartão 16)
- CSV de produtos com as colunas `SKU`, `Nome`, `Categoria`, `Preço unitário (R$)`, `Estoque`, `Valor total (R$)` e `Situação`, e CSV do histórico (`GET /api/movimentacoes/exportar.csv?produtoId=&tipo=`, arquivo `stocklab-movimentacoes-AAAA-MM-DD.csv`). Novas regras puras em `regras.js`: `gerarCsv`, `formatarDecimalBR`, `nomeArquivoCsv` e `montarCsvMovimentacoes`. O BOM UTF-8 continua sendo acrescentado por quem entrega o arquivo (navegador e servidor), não por `gerarCsv`. (cartão 24)
- Ajuste de inventário (cartão 22). Nova movimentação do tipo `ajuste`, com o saldo contado (`quantity`), `saldoAnterior`, `diferenca` e o motivo (`note`, obrigatório, 3 a 200 caracteres). Regras puras `aplicarAjuste`, `rotuloTipoMovimentacao`, `MOTIVO_AJUSTE_MINIMO` e `MOTIVO_AJUSTE_MAXIMO` em `regras.js`; a validação dos dados salvos aceita o ajuste e os dados antigos continuam válidos. Servidor: `POST /api/produtos/:id/ajustes` (201, 400, 404) e `GET /api/movimentacoes?tipo=ajuste`; `POST /api/movimentacoes` com `tipo: "ajuste"` é 400 e aponta o endpoint novo; `PUT /api/produtos/:id` com `estoque` diferente do atual passa a ser 400 (antes era ignorado). No navegador, o histórico e o painel "Últimas movimentações" mostram o ajuste com o rótulo "Ajuste", a diferença com sinal e o motivo. Documentação em [docs/api.md](docs/api.md). Pendência: o diálogo "Ajuste de inventário" no navegador aguarda o protótipo no Figma (cartão 30). (O bloqueio do campo quantidade na edição do produto veio com a integração do front à API, cartão 15.)
- Estoque mínimo por produto, calculado pelo consumo médio e pelo prazo de reposição: `ceil(consumo médio diário × prazo de reposição + estoque de segurança)`, com consumo médio das saídas dos últimos 30 dias, prazo padrão de 7 dias e segurança padrão de 3 dias de consumo. Sem saídas na janela ou com histórico menor que 7 dias, vale o `estoqueMinimoManual` do produto e, sem ele, o padrão 5. A situação ("Sem estoque", "Estoque baixo", "Disponível"), o indicador "Produtos com alerta" e a lista "Estoque em atenção" passam a usar esse mínimo, que aparece pequeno abaixo do selo na tabela de produtos ("mín. 20 (calculado)"). Com o mínimo padrão a regra continua a da v1.5 (abaixo de 5), e com mínimo calculado ou manual o saldo igual ao mínimo já é estoque baixo. Novos campos opcionais do produto (`prazoReposicaoDias`, `estoqueSeguranca`, `estoqueMinimoManual`), validados em `validarProduto` e `validarDadosV15`, novas regras `calcularConsumoMedioDiario`, `calcularEstoqueMinimo`, `obterSituacao` e `produtosEmAlertaComMinimo` em `regras.js`, e `GET /api/produtos/:id/estoque-minimo`. Ainda sem campos na tela para prazo, segurança e mínimo manual: o desenho vem antes, no Figma. (cartão 11)
- Servidor Node.js (Express 5.1.0) em `server/`, com API REST em JSON para produtos, movimentações, resumo, exportação CSV e restauração dos dados de exemplo, documentada em [docs/api.md](docs/api.md). O servidor reaproveita `regras.js` (nenhuma regra foi copiada) e sobe com `npm start` em `http://127.0.0.1:3000`. A tela do navegador ainda usa o `localStorage` (até o cartão 15, que a liga à API). A API ainda não tem login e por isso escuta só no próprio computador. (cartões 12, 13 e 14)
- Dados do servidor em arquivo `server/data/dados.js` (formato `module.exports = <JSON>;`, lido sem executar código), gravados de forma atômica a cada alteração, com fila para alterações simultâneas e os 10 backups mais recentes. Arquivo ilegível não é sobrescrito: o servidor guarda uma cópia e não inicia. Decisão em [docs/decisoes/001-dados-em-arquivo.md](docs/decisoes/001-dados-em-arquivo.md). (cartões 12, 13 e 14)
- Comandos `npm start`, `npm run dev` e `npm run test:api`; `npm test` passa a rodar também os testes da API, e o Prettier passa a formatar `server/`. (cartões 12, 13 e 14)
- Mensagem de erro em cada campo do cadastro e da edição de produto (nome, SKU, categoria, preço e quantidade), com o foco no primeiro campo com erro. Digitar no campo apaga a mensagem dele. O aviso "Revise os campos do produto." continua como resumo. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))
- Aviso quando os dados salvos já têm produtos com o mesmo SKU (`Há produtos com o mesmo SKU: INF-101 (2). Edite um deles para corrigir.`). Os dados abrem normalmente e nada é apagado. O aviso some quando o conflito é resolvido. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))
- Regras puras `validarProduto` e `skusDuplicados` e a lista `CATEGORIAS` em `regras.js`, com testes unitários e de navegador. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))

### Alterado

- O filtro de categoria e o formulário de produto usam a mesma lista (`CATEGORIAS` em `regras.js`), em vez de duas cópias no HTML. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))
- Ao salvar um produto, o sistema relê os dados gravados antes de validar, para achar um SKU cadastrado em outra aba. Se o produto foi excluído em outra aba, aparece "Produto não encontrado…" no lugar das mensagens de campo. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23))

### Pendências conhecidas

- O preço continua recusando valores com mais de 2 casas decimais, sem arredondar (decisão da v1.5). O critério "99,999 é salvo como 100,00" da issue foi superado por essa decisão. ([#23](https://github.com/Ks7dev/StockLab---Upgrade/issues/23), [#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3))

## [1.5] - 2026-12-01

Lançada em 2026-12-01, com a integração da `develop` em `master`. Quem já usava a v1.4 no mesmo navegador deve ler [Atenção ao atualizar](#atenção-ao-atualizar) antes de abrir a v1.5.

### Corrigido

- A saída de estoque passa a reduzir o saldo. Uma saída maior que o saldo é bloqueada com a mensagem `Saída de X un. maior que o saldo atual (Y un.) de <produto>.` e nada é gravado: o saldo nunca fica negativo. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [D1](docs/codigo/regras-de-negocio.md#d1--saída-não-reduz-o-estoque-corrigido-na-v15-issue-1))
- O card "Valor em estoque" soma preço × quantidade de cada produto (antes somava só os preços unitários). A conta é feita em centavos, sem erro de arredondamento. ([#2](https://github.com/Ks7dev/StockLab---Upgrade/issues/2), [D3](docs/codigo/regras-de-negocio.md#d3--valor-em-estoque-soma-só-os-preços-unitários-corrigido-na-v15-issue-2))
- A edição de produto grava o preço (antes o preço editado era descartado). ([#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [D2](docs/codigo/regras-de-negocio.md#d2--edição-não-grava-o-preço-corrigido-na-v15-issue-3))
- Editar ou excluir um produto que já foi excluído em outra aba mostra "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." e não grava nada (antes a edição mostrava "Produto atualizado."). ([#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4), [D6](docs/codigo/regras-de-negocio.md#d6--produto-atualizado-mesmo-se-o-id-não-for-encontrado-corrigido-na-v15-issue-3))
- "Excluir" não apaga mais o produto na hora: antes abre uma confirmação. ([#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4), [D4](docs/codigo/regras-de-negocio.md#d4--exclusão-de-produto-sem-confirmação-corrigido-na-v15-issue-4))
- A movimentação fica ligada ao produto pelo id, e não pelo nome: renomear o produto atualiza o histórico, produto excluído aparece como "Produto removido" e dois produtos com o mesmo nome não se confundem. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [D5](docs/codigo/regras-de-negocio.md#d5--movimentação-referencia-o-produto-pelo-nome-corrigido-na-v15-issue-5))
- Os ids de produtos e de movimentações não são mais reaproveitados depois de uma exclusão. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [D10](docs/codigo/regras-de-negocio.md#d10--ids-por-max1-podem-ser-reutilizados-corrigido-na-v15-issue-5))

### Adicionado

- Diálogo de confirmação da exclusão (`Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.`), com o foco inicial em "Cancelar". Se o produto tem movimentações, o aviso mostra quantas são e o botão passa a "Excluir mesmo assim". ([#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4), [D4](docs/codigo/regras-de-negocio.md#d4--exclusão-de-produto-sem-confirmação-corrigido-na-v15-issue-4))
- Prévia de saldo no diálogo de movimentação ("Saldo atual: X un. · Após a saída: Y un.") e mensagem de erro abaixo do campo Quantidade. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [D1](docs/codigo/regras-de-negocio.md#d1--saída-não-reduz-o-estoque-corrigido-na-v15-issue-1))
- Migração automática dos dados da v1.4 para a v1.5, uma única vez, com o aviso "Os dados da versão 1.4 foram atualizados para a versão 1.5." e a contagem das movimentações sem produto correspondente, que aparecem como "Produto removido" ou "Produto não identificado". A chave `stocklab.demo.v14` é mantida como cópia de segurança. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [D5](docs/codigo/regras-de-negocio.md#d5--movimentação-referencia-o-produto-pelo-nome-corrigido-na-v15-issue-5))
- Dados salvos ilegíveis não deixam mais a tela em branco: o sistema abre com os dados de exemplo, mostra um aviso e guarda o conteúdo em `stocklab.demo.v15.corrompido`. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))
- Sincronização entre abas: o sistema relê os dados salvos antes de registrar uma movimentação, editar ou excluir, e atualiza a tela quando outra aba grava. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4))
- Aviso na tela quando o arquivo `regras.js` não é carregado. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1))
- Arquivo `regras.js` com as regras de negócio puras (movimentação, valor em estoque, preço, contagem de movimentações e migração dos dados). ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [#2](https://github.com/Ks7dev/StockLab---Upgrade/issues/2), [#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [#4](https://github.com/Ks7dev/StockLab---Upgrade/issues/4), [#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))
- Testes automatizados: unitários (`npm run test:unit`) e de navegador (`npm run test:e2e`), incluindo o roteiro de regressão da v1.5 em desktop e em 390 px. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1)–[#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [#11](https://github.com/Ks7dev/StockLab---Upgrade/issues/11))
- Documentação: plano da v1.5 (`docs/plano-v1.5.md`), roteiro de testes (`docs/testes-v1.5.md`) e este CHANGELOG. ([#9](https://github.com/Ks7dev/StockLab---Upgrade/issues/9), [#11](https://github.com/Ks7dev/StockLab---Upgrade/issues/11), [#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19))
- Tela de login (usuário e senha) antes do painel. A sessão vale por aba, e o botão "Sair" fica na barra superior, ao lado do nome e do perfil. Sem sessão, nenhum dado do estoque é mostrado. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- Primeiro acesso: sem usuários cadastrados, o sistema pede para criar a senha do usuário `admin`. Não existe senha padrão. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- Perfis Administrador, Gestor e Operador, com as permissões registrar movimentação, cadastrar/editar produto, excluir produto, exportar CSV, restaurar dados e gerenciar usuários. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
  - As do Administrador são fixas.
  - O Gestor tem, por padrão, tudo menos restaurar e gerenciar.
  - O Operador tem, por padrão, só movimentar.
  - Botões sem permissão ficam ocultos.
- Aba "Perfil e acesso":
  - Meu perfil: nome e troca de senha, com a senha atual.
  - Para o administrador: usuários (criar, mudar perfil, ativar/desativar, redefinir senha) e a matriz de permissões do Gestor e do Operador. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- Regras puras de usuários e permissões em `regras.js`, com testes unitários, e testes de navegador do login e das permissões (`test/e2e/acesso.e2e.test.js`). ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))

### Alterado

- Os dados passam a ficar na chave `stocklab.demo.v15` (antes `stocklab.demo.v14`). A movimentação guarda o `produtoId` em vez do nome do produto, e os dados guardam os contadores `proximoIdProduto` e `proximoIdMovimentacao`. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [D5](docs/codigo/regras-de-negocio.md#d5--movimentação-referencia-o-produto-pelo-nome-corrigido-na-v15-issue-5), [D10](docs/codigo/regras-de-negocio.md#d10--ids-por-max1-podem-ser-reutilizados-corrigido-na-v15-issue-5))
- O preço precisa ser maior que zero, de até R$ 1.000.000,00 e com no máximo 2 casas decimais; valores com mais casas são recusados, não arredondados. A mensagem aparece no próprio campo. ([#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [D2](docs/codigo/regras-de-negocio.md#d2--edição-não-grava-o-preço-corrigido-na-v15-issue-3))
- A quantidade da movimentação é validada pelo sistema (inteiro maior que zero, mensagem "Informe uma quantidade inteira maior que zero."), e não mais pelo balão do navegador. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1))
- A tela mostra a versão 1.5 no cabeçalho e na aba Sobre o sistema. ([#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19))
- O `LEIA-ME.txt` foi reescrito para a v1.5 (público, uso, regras de estoque, glossário e atualização) e não orienta mais usar "Restaurar dados" depois de atualizar. ([#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19))
- Os testes de navegador entram logados pelo helper `abrirApp` (primeiro acesso), e o menu tem 5 itens. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))

### Segurança

- Duas abas abertas não furam mais o bloqueio de saída: a decisão usa o saldo gravado, não o que está em memória. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1); ver [revisão de segurança](docs/revisao-seguranca-issue-1.md))
- Uma entrada que deixaria o saldo acima do maior inteiro que o navegador calcula com exatidão é recusada. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1))
- Os dados lidos do navegador são validados antes de serem usados, e o nome de produto vindo da v1.4 é exibido como texto, nunca como HTML. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))
- Senhas guardadas só como hash PBKDF2-SHA-256 (Web Crypto, 600 000 iterações) com salt aleatório por usuário, na chave própria `stocklab.acesso.v15`. "Restaurar dados" não apaga essa chave. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- Login com mensagem genérica ("Usuário ou senha inválidos.") e o mesmo custo de verificação para usuário inexistente, senha errada ou usuário desativado. A partir da 5ª falha seguida na aba, há uma espera progressiva (1 s a 30 s). ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- A permissão é conferida na tela e de novo em cada ação, relendo o usuário e o perfil do armazenamento. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
  - O último administrador ativo não pode ser desativado nem rebaixado.
  - Outra aba que desativa o usuário ou redefine a senha encerra as sessões dele.
- Nome e usuário são exibidos sempre como texto, nunca como HTML. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- **Limitação:** sem back-end, quem tem acesso ao navegador pode alterar o `localStorage` ou forjar a sessão da aba. Isto é controle de uso, não proteção forte. (Texto da v1.5; na v2.0 em construção a API do servidor ainda não tem login nem confere perfil, com autenticação planejada no cartão 34.) ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))

### Atenção ao atualizar

- Feche todas as abas da v1.4 antes de abrir a v1.5: uma aba antiga continua gravando na chave `stocklab.demo.v14`, e o que for feito nela depois da migração não aparece na v1.5.
- A migração preserva os produtos e as movimentações. Não é preciso usar "Restaurar dados" depois de atualizar; ele apaga o que foi cadastrado no navegador.
- **Confira os saldos.** Na v1.4 a saída não baixava o estoque, e a migração copia os saldos como estavam, sem recalcular. O saldo de um produto que teve saídas registradas na v1.4 pode estar acima do real, e o sistema não mostra aviso sobre isso. Compare com a contagem física e corrija pelo botão "Editar" do produto, campo "Quantidade" (a edição não cria movimentação). ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))
- O card "Valor em estoque" mostra um número diferente do da v1.4, porque agora multiplica o preço pela quantidade. ([#2](https://github.com/Ks7dev/StockLab---Upgrade/issues/2))
- Voltar para a v1.4 lê de novo a chave `stocklab.demo.v14`, sem o que foi feito depois da migração.
- No primeiro acesso depois de atualizar, crie a senha do administrador. Guarde-a: se o único administrador esquecer a senha, é preciso apagar a chave `stocklab.acesso.v15` nas ferramentas do desenvolvedor (os usuários são perdidos; os produtos ficam). ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))
- Abas já abertas antes da atualização precisam ser recarregadas e pedem o login. ([#30](https://github.com/Ks7dev/StockLab---Upgrade/issues/30))

### Pendências conhecidas

- A execução manual do roteiro de regressão em Chrome real, Firefox, celular real e leitor de tela não foi registrada. A versão foi validada pela suíte automatizada no Chromium (unitários e de navegador). ([#11](https://github.com/Ks7dev/StockLab---Upgrade/issues/11))
- As 14 perguntas de requisito ainda estão em aberto com o cliente. As decisões adotadas na v1.5 (por exemplo, saldo nunca negativo) estão registradas na documentação. ([#10](https://github.com/Ks7dev/StockLab---Upgrade/issues/10))

## [1.4] - Estado herdado

Versão recebida da empresa anterior e importada sem alterações (commit `ceb1b68`). Não há data de lançamento registrada.

- Painel de estoque no navegador (HTML, CSS e JavaScript), com os dados no `localStorage` (chave `stocklab.demo.v14`) e sem servidor.
- Cadastro, edição e exclusão de produtos; entradas e saídas; situação pelo saldo ("Sem estoque", "Estoque baixo" abaixo de 5 unidades, "Disponível"); busca, filtro por categoria, exportação CSV e "Restaurar dados".
- Defeitos conhecidos catalogados como D1 a D14 em [docs/codigo/regras-de-negocio.md](docs/codigo/regras-de-negocio.md#4-catálogo-de-defeitos); D1 a D6 e D10 foram corrigidos na 1.5.

[Não lançado]: https://github.com/Ks7dev/StockLab---Upgrade/compare/master...develop
[1.5]: https://github.com/Ks7dev/StockLab---Upgrade/compare/ceb1b68...master
[1.4]: https://github.com/Ks7dev/StockLab---Upgrade/tree/ceb1b68
