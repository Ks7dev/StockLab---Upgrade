# Changelog

Todas as mudanças relevantes do StockLab ficam registradas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). As versões seguem a numeração do produto (1.4, 1.5, ...). Os códigos D1 a D14 são os defeitos do catálogo em [docs/codigo/regras-de-negocio.md](docs/codigo/regras-de-negocio.md#4-catálogo-de-defeitos).

## [1.5] - Não lançada

Em desenvolvimento na branch `develop`; a versão será lançada quando a `develop` for integrada em `master`. Quem já usava a v1.4 no mesmo navegador deve ler [Atenção ao atualizar](#atenção-ao-atualizar) antes de abrir a v1.5.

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

### Alterado

- Os dados passam a ficar na chave `stocklab.demo.v15` (antes `stocklab.demo.v14`). A movimentação guarda o `produtoId` em vez do nome do produto, e os dados guardam os contadores `proximoIdProduto` e `proximoIdMovimentacao`. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5), [D5](docs/codigo/regras-de-negocio.md#d5--movimentação-referencia-o-produto-pelo-nome-corrigido-na-v15-issue-5), [D10](docs/codigo/regras-de-negocio.md#d10--ids-por-max1-podem-ser-reutilizados-corrigido-na-v15-issue-5))
- O preço precisa ser maior que zero, de até R$ 1.000.000,00 e com no máximo 2 casas decimais; valores com mais casas são recusados, não arredondados. A mensagem aparece no próprio campo. ([#3](https://github.com/Ks7dev/StockLab---Upgrade/issues/3), [D2](docs/codigo/regras-de-negocio.md#d2--edição-não-grava-o-preço-corrigido-na-v15-issue-3))
- A quantidade da movimentação é validada pelo sistema (inteiro maior que zero, mensagem "Informe uma quantidade inteira maior que zero."), e não mais pelo balão do navegador. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1))
- A tela mostra a versão 1.5 no cabeçalho e na aba Sobre o sistema. ([#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19))
- O `LEIA-ME.txt` foi reescrito para a v1.5 (público, uso, regras de estoque, glossário e atualização) e não orienta mais usar "Restaurar dados" depois de atualizar. ([#19](https://github.com/Ks7dev/StockLab---Upgrade/issues/19))

### Segurança

- Duas abas abertas não furam mais o bloqueio de saída: a decisão usa o saldo gravado, não o que está em memória. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1); ver [revisão de segurança](docs/revisao-seguranca-issue-1.md))
- Uma entrada que deixaria o saldo acima do maior inteiro que o navegador calcula com exatidão é recusada. ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1))
- Os dados lidos do navegador são validados antes de serem usados, e o nome de produto vindo da v1.4 é exibido como texto, nunca como HTML. ([#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))

### Atenção ao atualizar

- Feche todas as abas da v1.4 antes de abrir a v1.5: uma aba antiga continua gravando na chave `stocklab.demo.v14`, e o que for feito nela depois da migração não aparece na v1.5.
- A migração preserva os produtos e as movimentações. Não é preciso usar "Restaurar dados" depois de atualizar; ele apaga o que foi cadastrado no navegador.
- **Confira os saldos.** Na v1.4 a saída não baixava o estoque, e a migração copia os saldos como estavam, sem recalcular. O saldo de um produto que teve saídas registradas na v1.4 pode estar acima do real, e o sistema não mostra aviso sobre isso. Compare com a contagem física e corrija pelo botão "Editar" do produto, campo "Quantidade" (a edição não cria movimentação). ([#1](https://github.com/Ks7dev/StockLab---Upgrade/issues/1), [#5](https://github.com/Ks7dev/StockLab---Upgrade/issues/5))
- O card "Valor em estoque" mostra um número diferente do da v1.4, porque agora multiplica o preço pela quantidade. ([#2](https://github.com/Ks7dev/StockLab---Upgrade/issues/2))
- Voltar para a v1.4 lê de novo a chave `stocklab.demo.v14`, sem o que foi feito depois da migração.

## [1.4] - Estado herdado

Versão recebida da empresa anterior e importada sem alterações (commit `ceb1b68`). Não há data de lançamento registrada.

- Painel de estoque no navegador (HTML, CSS e JavaScript), com os dados no `localStorage` (chave `stocklab.demo.v14`) e sem servidor.
- Cadastro, edição e exclusão de produtos; entradas e saídas; situação pelo saldo ("Sem estoque", "Estoque baixo" abaixo de 5 unidades, "Disponível"); busca, filtro por categoria, exportação CSV e "Restaurar dados".
- Defeitos conhecidos catalogados como D1 a D14 em [docs/codigo/regras-de-negocio.md](docs/codigo/regras-de-negocio.md#4-catálogo-de-defeitos); D1 a D6 e D10 foram corrigidos na 1.5.

[1.5]: https://github.com/Ks7dev/StockLab---Upgrade/compare/ceb1b68...develop
[1.4]: https://github.com/Ks7dev/StockLab---Upgrade/tree/ceb1b68
