# Modelo de dados

Versão documentada: StockLab v1.5 na `develop` de 2026-12-07 (front integrado à API desde os cartões 15 e 31; revisado até o cartão 20): `app.js` 3585 linhas, `api.js` 132, `regras.js` 2018, `index.html` 536, `styles.css` 2405. Quando uma referência traz número de linha, ela vem marcada com "(v1.4)" e é do código antigo; as demais citam funções e constantes.

Voltar para o [README](README.md).

## 1. Visão geral

> [!NOTE]
> **Atualizado no cartão 15 (issue #17): o estoque saiu do navegador.** Produtos e movimentações vivem no servidor, em `server/data/dados.js`, e a tela os lê e altera pela API (`api.js`). O formato do objeto continua o da v1.5 (issues #5, #29 e #30); a chave `stocklab.demo.v15` do `localStorage` deixou de ser usada pela tela e sobrevive só como origem de uma importação (§4.1). Os usuários e as permissões continuam em outra chave do `localStorage`, com a sessão no `sessionStorage` (§9.1; ver [acesso-e-perfis.md](acesso-e-perfis.md)). Referências da v1.4 vêm marcadas com "(v1.4)".

O estoque é um único objeto com duas listas e dois contadores de id:

```text
estado = { products: Product[], movements: Movement[], proximoIdProduto: number, proximoIdMovimentacao: number }
```

Histórico (v1.4): `data = { products: Product[], movements: Movement[] }`, sem contadores, no `localStorage` (`app.js` L26 (v1.4)).

- **Fonte da verdade:** o arquivo `server/data/dados.js`. O servidor o carrega para a memória na subida (`carregar`, em `dados.repository.js`); as rotas leem a memória e cada alteração é gravada no arquivo antes da resposta (§2). Quem gera os ids é o servidor (`proximoIdProduto` em `criarProduto`, `proximoIdMovimentacao` em `registrarMovimentacao`).
- **Na tela**, `data` (no `app.js`) é só uma cópia de leitura: começa `{products: [], movements: []}`, com `carregado` falso, e é trocada por `carregarDados`, que lê `GET /api/produtos` e `GET /api/movimentacoes` e inverte as movimentações (a API as entrega da mais nova para a mais antiga; a tela espera a ordem de gravação). Os contadores de id não chegam à tela. Cada produto vindo da API traz, além dos seis campos, `situacao` e `movimentacoes`; cada movimentação traz `produto` (o rótulo para o histórico). São campos derivados, nunca gravados.
- Não há banco de dados: o armazenamento é um arquivo de texto, lido sem ser executado (decisão [001](../decisoes/001-dados-em-arquivo.md)). A aba "Sobre" informa `Arquivo no servidor`.
- Os formatos de moeda e número da exibição (`money` e `number`, no `app.js`) não alteram o dado: preços ficam como números JS.

## 2. Armazenamento

| Item | Valor | Fonte |
|---|---|---|
| Arquivo | `server/data/dados.js` (ou `STOCKLAB_DADOS_DIR/dados.js`), no formato `module.exports = <JSON>;` | `criarRepositorio`, `serializar` (`dados.repository.js`) |
| Conteúdo | JSON de `{products, movements, proximoIdProduto, proximoIdMovimentacao}` (formato v1.5), com `JSON.stringify(estado, null, 2)` | `serializar` |
| Leitura | uma vez, na subida (`carregar`): `interpretar` tira o `module.exports =` e o `;` e faz `JSON.parse`, **sem** `require` nem `eval`; o resultado passa por `validarDadosV15`. Durante o uso a memória (`estado`) é a fonte; `obterEstado` devolve uma cópia (`structuredClone`) | `carregar`, `interpretar` |
| Gravação | `atualizar(fn)` e `restaurar(novoEstado)`, numa fila (uma alteração por vez): `fn` roda sobre uma cópia, o resultado passa por `validarDadosV15`, `gravar` escreve `dados.js.tmp`, força ao disco e renomeia, e **só então** a memória é trocada. Se `fn` lançar erro (regra de negócio), nada é gravado | `atualizar`, `restaurar`, `gravar` |
| Backup | antes de cada gravação o `dados.js` atual é copiado para `server/data/backup/dados-AAAAMMDD-HHMMSS.js` (mesmo segundo: sufixo `-002`, `-003`...); ficam só os 10 mais recentes (`MAXIMO_BACKUPS`) | `guardarBackup` |
| Primeira execução | sem arquivo, `carregar` o cria a partir de `dadosExemplo()` (8 produtos e 3 movimentações; contadores 9 e 4) | `server/src/dados-exemplo.js` |
| Arquivo ilegível | `carregar` guarda uma cópia em `dados.js.corrompido-AAAAMMDD-HHMMSS`, lança `ErroDadosCorrompidos` e o `server.js` encerra com a mensagem; o arquivo **nunca** é sobrescrito | `carregar`, `server.js` |
| Escopo | uma só cópia no servidor, de todos os navegadores. Só uma instância do servidor pode usar a pasta (a fila vive na memória do processo) | decisão 001 |
| Acesso e sessão | usuários e permissões em `stocklab.acesso.v15` (`localStorage`); sessão e tentativas de login no `sessionStorage`. **Não fazem parte do estoque**: ver §9.1 | `KEY_ACESSO` |
| Dados antigos do navegador | `stocklab.demo.v15` e `stocklab.demo.v14` (`localStorage`) só são **lidas** pela migração (`lerDadosAntigos`, `DADOS_ANTIGOS`) e, depois da decisão da pessoa, **renomeadas** para `<chave>.importado` ou `<chave>.descartado` (`guardarDadosAntigos`); nunca apagadas | §4.1 |

Tratamento de erros:

- **Leitura do arquivo:** JSON inválido, fora do formato ou sem o prefixo `module.exports =` vira `ErroDadosCorrompidos`: o servidor não inicia e a mensagem diz onde ficou a cópia. Corrigir o arquivo à mão (ou voltar um backup de `server/data/backup`) e subir de novo.
- **Gravação:** se escrever ou renomear falhar, a exceção sobe da fila, a memória **não** é trocada e a rota responde `500` com `Erro interno do servidor.` (o detalhe vai só para o log). A tela mostra o aviso de erro e nenhuma mensagem de sucesso (R04). O backup da gravação que falhou já pode ter sido feito.
- **Leitura pela tela:** `carregarDados` só troca `data` se as duas leituras (produtos e movimentações) derem certo; senão, a faixa `#server-alert` explica ("Servidor indisponível" ou "Não foi possível carregar os dados") e `data` fica como estava.

Estados do servidor (subida e uso):

```mermaid
stateDiagram-v2
    [*] --> Subida
    state "Subida: carregar()" as Subida
    state "Arquivo valido (usado)" as Valido
    state "Sem arquivo (cria a partir dos dados de exemplo)" as Novo
    state "Arquivo ilegivel (copia em .corrompido-..., nao inicia)" as Ruim
    state "Em uso (memoria e arquivo iguais)" as Uso

    Subida --> Valido: dados.js existe e passa em validarDadosV15
    Subida --> Novo: dados.js nao existe
    Subida --> Ruim: JSON invalido ou fora do formato
    Valido --> Uso
    Novo --> Uso: grava dados.js
    Uso --> Uso: atualizar ou restaurar (backup, .tmp, rename)
    Uso --> Uso: regra recusa (nada e gravado)
```

> [!NOTE]
> **Histórico (até a v1.5 sem o cartão 15).** O estado ficava na tela, em `data`, e era gravado inteiro no `localStorage['stocklab.demo.v15']` por `persist`, relido antes de cada decisão por `syncFromStorage` (via `readStorage`) e atualizado entre abas pelo evento `storage`; a carga validava a chave com `interpretar` e `validarDadosV15`, copiava um texto ilegível para `stocklab.demo.v15.corrompido` e migrava a `stocklab.demo.v14` uma vez. Nada disso existe mais: a tela só lê o servidor, e a migração virou a importação opcional do UC-20. A v1.4 (`app.js` L27–L29 (v1.4)) fazia `JSON.parse(localStorage.getItem(KEY))` na carga e caía na demonstração, sem aviso, se a chave faltasse ou fosse inválida.

> [!NOTE]
> **Atualizado no cartão 15 — R03: o servidor cria o arquivo na primeira execução.** Diferente da tela antiga, que só gravava na primeira ação, o servidor grava os dados de exemplo em `dados.js` assim que sobe sem arquivo. A tela, por sua vez, nunca grava na carga: `carregarDados` só lê. Ver R02 e R03.

> [!NOTE]
> **Validação na carga (D5, issues #5 e #29).** `validarDadosV15` (`regras.js`) valida a forma (listas, `id` inteiro > 0 único, `name` e `sku` em texto, `produtoId`, os campos opcionais do estoque mínimo e, quando presentes, tipo, quantidade e data da movimentação) e normaliza os contadores; preço, estoque, categoria e a unicidade do SKU não são validados na carga do arquivo. O repositório usa essa função na subida e **a cada gravação**. Histórico (v1.4): a carga aceitava qualquer objeto com `products` e `movements` "verdadeiros" (`saved?.products && saved?.movements`, `app.js` L27 (v1.4)); listas vazias eram aceitas, pois um array vazio é verdadeiro em JS.

## 3. Entidade Product

Cada produto é um objeto com seis campos armazenados (dados de exemplo em `dadosExemplo`, `server/src/dados-exemplo.js`; criação por `criarProduto`, `produtos.service.js`, a partir de `saveProduct` na tela). Na v1.4: `app.js` L7–L14 e L50 (v1.4).

| Campo | Tipo JS | Obrigatório | Origem no formulário | Validação JS (tela e API) | Validação HTML (`index.html`; v1.4: L51 (v1.4)) | Quem altera |
|---|---|---|---|---|---|---|
| `id` | number (inteiro) | sim | `#product-id` (hidden); no cadastro é gerado | gerado **pelo servidor**: `criarProduto` usa `proximoIdProduto` e o sobe em 1; a tela só envia o id na edição (`saveProduct`: `Number($('product-id').value)` decide entre `PUT` e `POST`). Na v1.4: `Math.max(0,...ids)+1` (L50 (v1.4)) | campo oculto, sem regra | cadastro (cria); nunca é alterado depois |
| `name` | string | sim | `#input-name` | `validarProduto` (`regras.js`): `trim()`, obrigatório, até 70 caracteres (pode repetir) | `required`, `maxlength="70"` | cadastro e edição |
| `sku` | string | sim | `#input-sku` | `validarProduto`: `trim()` e maiúsculas (`normalizarSku`), obrigatório, até 20 caracteres depois de normalizar, único entre os produtos (comparação normalizada, ignorando o próprio produto na edição) | `required`, `maxlength="20"` | cadastro e edição |
| `category` | string | sim | `#input-category` | `validarProduto`: um item de `CATEGORIAS` (`regras.js`); fora da lista é recusado | `<select>` vazio no HTML, preenchido por `preencherCategorias` (`app.js`) com `CATEGORIAS`; padrão `CATEGORIAS[0]` (Informática) em `openProduct` | cadastro e edição |
| `price` | number | sim | `#input-price` | v1.5: `validarPreco` (`regras.js`): maior que zero, até R$ 1.000.000,00 e no máximo 2 casas (v1.4: `Number(...)` e `Number.isFinite`, L50 (v1.4)) | v1.5: `type="number"`, `min="0.01"`, `max="1000000"`, `step="0.01"`, `required` (só dica: o formulário tem `novalidate`); v1.4: `step="0.01"`, `min="0"`, `required` | cadastro e edição (v1.5; na v1.4 somente cadastro, ver D2) |
| `stock` | number (inteiro) | sim | `#input-stock` | `validarProduto`: inteiro seguro >= 0 (texto vazio é recusado; `-0` vira `0`) | `type="number"`, `step="1"`, `min="0"`, `required` | cadastro (estoque inicial), movimentação (entrada soma, saída subtrai: `aplicarMovimentacao` em `registrarMovimentacao`) e ajuste de inventário (cartão 22, diálogo "Ajustar estoque" ou `POST /api/produtos/:id/ajustes`). **Não muda na edição:** o campo fica somente leitura (`#input-stock-hint`) e `estoque` não vai no `PUT`, porque a API recusa valor diferente do atual |

Os campos são validados **duas vezes**: na tela por `validarProduto` (resposta imediata, sem ir ao servidor) e na API pela mesma função, em `criarProduto` e `atualizarProduto`; quem decide é a API (um SKU cadastrado em outro navegador, por exemplo, só ela enxerga). O SKU é gravado em maiúsculas e sem espaços nas pontas a cada cadastro ou edição (cartão 21); produtos gravados antes ficam como estão até serem editados.

Campo derivado (não armazenado): a **situação** do produto, calculada por `obterSituacao` com o estoque mínimo do produto (`calcularEstoqueMinimo`, cartão 11); sem histórico de saídas vale o padrão `ESTOQUE_MINIMO_PADRAO` (5), abaixo. A API a devolve em `situacao` e a tela a calcula com os mesmos dados; na v1.4 era `status(p)` (`app.js` L34 (v1.4)):

| Condição | Rótulo | Classe |
|---|---|---|
| `stock === 0` | Sem estoque | `zero` |
| `stock < 5` | Estoque baixo | `low` |
| demais casos (`stock >= 5`) | Disponível | `good` |

O limite `5` é a constante `ESTOQUE_MINIMO_PADRAO`, o padrão único (a antiga `LIMITE_ESTOQUE_BAIXO` foi removida); na v1.4 era um literal repetido em L34, L39 e L40 (v1.4). A tabela de produtos mostra o mínimo ao lado do rótulo (`textoEstoqueMinimo`: "mín. N (calculado, manual ou padrão)").

**Campos opcionais do estoque mínimo (cartão 11):** o produto pode ter `prazoReposicaoDias` (inteiro de 1 a 365, padrão 7), `estoqueSeguranca` (inteiro >= 0, padrão `ceil(consumo médio diário × 3)`) e `estoqueMinimoManual` (inteiro >= 0, usado quando não há saídas nos últimos 30 dias ou o histórico do produto tem menos de 7 dias; sem ele, o padrão é 5). Ausentes não são gravados. `validarProduto` e `validarDadosV15` os validam. A situação passa a ser calculada por `obterSituacao` (saldo <= mínimo calculado ou manual; com o mínimo padrão continua `stock < 5`); o formulário de produto tem o grupo "Estoque mínimo (opcional)" com os três campos (cadastro e edição): vazio no cadastro não é enviado e vazio na edição envia `null`, que apaga o valor.

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2: Edição não grava o preço.** Histórico (v1.4): `app.js` L50 (v1.4): no ramo de edição, só `p.name`, `p.sku`, `p.category` e `p.stock` eram atribuídos; `price` era lido e validado, mas descartado.
> Efeito na v1.4: o preço só podia ser definido no cadastro; alterá-lo no diálogo de edição não tinha efeito e a mensagem de sucesso era exibida mesmo assim. Hoje a tela envia o preço no `PUT` (`saveProduct`) e a API o grava (`atualizarProduto`), após validá-lo com `validarPreco`.
> **O modelo de dados não mudou na #3 (a chave dos dados mudou de nome na issue #5 e deixou de existir no navegador no cartão 15, sem mudar `price`):** `price` continua sendo um número em reais no mesmo formato. Dados já gravados com preço fora do domínio da v1.5 (zero, mais de 2 casas ou acima de R$ 1.000.000,00) continuam sendo lidos e exibidos como antes; só são barrados quando o produto é editado (o usuário precisa informar um preço válido). A migração da v1.4 copia os produtos como estão, mas a importação (`POST /api/dados/importar`) passa cada produto por `validarProduto` e recusa preço inválido (§4.1).

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8: SKU duplicado.** `validarProduto` recusa SKU repetido no cadastro e na edição, comparando sem espaços nas pontas e sem diferenciar maiúsculas (ver R09).
> Ressalva: `validarDadosV15`, que lê o `dados.js`, não exige SKU único; um arquivo editado à mão com SKU repetido abre normalmente e `atualizarAvisoSku` mostra o aviso `#sku-alert` até que um dos produtos seja editado. A importação recusa SKU repetido (cada produto passa por `validarProduto`).

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: IDs nunca reaproveitados.** Novo produto: `id = estado.proximoIdProduto` (`criarProduto`), e o contador sobe 1; excluir não o reduz. Ao ler o `dados.js` e ao importar, o contador nunca é menor que o maior id usado + 1 (piso de `validarDadosV15`).
> Histórico (v1.4): `app.js` L50: `Math.max(0,...data.products.map(p=>p.id))+1`; se o produto de maior id fosse excluído, o próximo cadastro reaproveitava esse id.

> [!NOTE]
> **Corrigido na v1.5 (issue #1) — D1: a saída reduz o estoque.** `registrarMovimentacao` (servidor) grava `produto.stock = r.estoque`, o saldo devolvido por `aplicarMovimentacao`, que soma na entrada e subtrai na saída e recusa saída maior que o saldo. Histórico (v1.4): `app.js` L53 (v1.4): `if(type==='entrada')p.stock+=quantity;`, sem ramo para `saida`; o `stock` só subia.

## 4. Entidade Movement

Cada movimentação é criada pelo servidor (`registrarMovimentacao`, em `movimentacoes.service.js`, a pedido de `saveMovement` na tela; o ajuste de inventário, por `registrarAjuste`) e nunca mais é alterada. Na v1.4: `app.js` L53 (v1.4).

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a movimentação guarda o `produtoId`.** Tabela da v1.5 abaixo; a da v1.4 fica como histórico.

| Campo | Tipo JS | Obrigatório | Observação |
|---|---|---|---|
| `id` | number (inteiro seguro > 0) | sim | único; gerado pelo servidor a partir de `proximoIdMovimentacao` |
| `produtoId` | number (inteiro seguro > 0) ou `null` | sim | **o vínculo**; `null` só em movimentação migrada da v1.4 que não pôde ser ligada |
| `produtoNome` | string | só se `produtoId === null` | nome gravado na v1.4 (preservado para não perder informação) |
| `semVinculo` | `'nome-inexistente'` ou `'nome-repetido'` | só se `produtoId === null` | por que a migração não ligou |
| `type` | string (`'entrada'` / `'saida'`; `'ajuste'` desde o cartão 22) | sim | nome físico mantido; validado ao registrar (`aplicarMovimentacao`) e, na carga, quando presente (`camposDaMovimentacaoValidos`); ver D7 |
| `quantity` | number (inteiro) | sim | nome físico mantido; inteiro ≥ 1 (validado em `aplicarMovimentacao`); na carga, quando presente, inteiro > 0 (`camposDaMovimentacaoValidos`) |
| `note` | string (pode ser vazia) | sim | nome físico mantido; `trim()`; a API aceita até 200 caracteres (`OBSERVACAO_MAXIMO`) e o campo da tela limita a 80 (`maxlength`) |
| `date` | string ISO 8601 | sim | nome físico mantido; as movimentações novas recebem `agora().toISOString()` do servidor (UTC, com `Z`); a migração da v1.4 não a normaliza; ao ler o arquivo, quando presente, precisa ser texto (`camposDaMovimentacaoValidos`) |

**Movimentação de ajuste (cartão 22).** `type: 'ajuste'` é gravada pelo servidor (`POST /api/produtos/:id/ajustes`) e aceita na leitura do `dados.js` e na importação. Campos: `id`, `produtoId`, `type: 'ajuste'`, `quantity` (o **novo saldo**, inteiro seguro ≥ 0; diferente de entrada/saída, aqui o zero é válido), `saldoAnterior` (inteiro ≥ 0), `diferenca` (`quantity - saldoAnterior`, pode ser negativa), `note` (o motivo, obrigatório, 3 a 200 caracteres, sem espaços nas pontas) e `date`. Na leitura, `validarDadosV15` exige todos esses campos no ajuste e confere `diferenca === quantity - saldoAnterior`. Dados antigos (só entrada/saída) continuam válidos. Exemplo: `{ "id": 4, "produtoId": 2, "type": "ajuste", "quantity": 10, "saldoAnterior": 3, "diferenca": 7, "note": "Contagem do inventário", "date": "2026-12-02T13:00:00.000Z" }`.

Os nomes `type`, `quantity`, `note` e `date` seguem em inglês (a issue #5 sugere `tipo`, `quantidade`, `observacao`, `data`; desvio registrado no PR para decisão do PO). `saldoApos` não entrou (YAGNI; ver D5). O campo `product` deixou de existir. O nome mostrado vem sempre do produto atual, achado pelo id (`produtoDaMovimentacao`).

Exemplo de movimentação nova (criada por `registrarMovimentacao`): `{ "id": 4, "produtoId": 2, "type": "saida", "quantity": 2, "note": "", "date": "2026-11-30T13:00:00.000Z" }`.

**Tabela da v1.4 (histórico; as referências `Lnn` abaixo são do `app.js` da v1.4):**

| Campo | Tipo JS | Obrigatório | Origem no formulário | Validação JS | Validação HTML (index.html L52 da v1.4) | Quem altera |
|---|---|---|---|---|---|---|
| `id` | number (inteiro) | sim | gerado | `Math.max(0,...ids)+1` | sem campo | só a criação |
| `product` | string: o **nome** do produto, não o id | sim | `#move-product` entrega o id (`value`), mas o código grava `p.name` | produto precisa existir: `!p` bloqueia | `<select required>` | só a criação |
| `type` | string: `'entrada'` ou `'saida'` | sim | `#move-type` | nenhuma: o valor é copiado como está | `<select>` com `entrada` e `saida` | só a criação |
| `quantity` | number (inteiro) | sim | `#move-quantity` | `Number.isInteger` e `>= 1`; em saída, não pode superar o estoque | `type="number"`, `min="1"`, `step="1"`, `required`, `value="1"` | só a criação |
| `note` | string (pode ser vazia) | não | `#move-note` | `trim()` | `maxlength="80"` | só a criação |
| `date` | string ISO 8601 | sim | gerado | `new Date().toISOString()` | sem campo | só a criação |

Na exibição, `note` vazia vira "—": `linhaMovimentoTabela` usa `escape(m.note || '—')`. Na v1.4 era `app.js` L48 (v1.4).

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5.** Histórico (v1.4): `app.js` L53 (v1.4): `product:p.name`; `app.js` L51 (v1.4): a exclusão não tocava em `data.movements`; `app.js` L50 (v1.4): a edição alterava `p.name` sem atualizar movimentações antigas. Efeito: renomear ou excluir um produto deixava o histórico com o nome antigo (desatualizado ou órfão), e produtos com o mesmo nome se confundiam.

### 4.1 Importação dos dados do navegador (formatos v1.5 e v1.4)

Quem usou a versão anterior tem o estoque só no `localStorage` do navegador. A tela oferece levá-lo ao servidor (UC-20) e o `dados.js`, que é a fonte da verdade, é **substituído** por inteiro. `POST /api/dados/importar` aceita dois formatos:

| Formato | Chave de origem no navegador | Forma do corpo | Tratamento |
|---|---|---|---|
| v1.5 | `stocklab.demo.v15` | `{products, movements, proximoIdProduto, proximoIdMovimentacao}` | `validarDadosV15`; a tela já a valida em `lerDadosAntigos` e envia os dados normalizados (contadores corrigidos) |
| v1.4 | `stocklab.demo.v14` | `{products, movements}`, com `movements[].product` (o **nome** do produto, em texto) no lugar de `produtoId` e sem contadores | `migrarV14paraV15`, no servidor; a tela envia o JSON como está |

- **Qual chave a tela lê** (`lerDadosAntigos`, `DADOS_ANTIGOS`): a `stocklab.demo.v15`; sem ela, e só se não existir `stocklab.demo.v15.importado` nem `.descartado`, a `stocklab.demo.v14`.
- **Qual formato o servidor reconhece** (`importarDados`): é v1.4 se alguma movimentação tem `product` em texto e não tem `produtoId`, ou se o corpo não tem os contadores e não tem movimentações; senão é v1.5.
- **Validação antes de gravar** (`problemasDaImportacao`): cada produto passa por `validarProduto` (nome e SKU obrigatórios e com limite, preço maior que zero com até 2 casas, estoque inteiro maior ou igual a zero, categoria da lista e SKU único) e cada movimentação precisa de data válida, tipo (`entrada`, `saida` ou `ajuste`, com formato próprio), quantidade inteira maior que zero e, na v1.5, `produtoId` inteiro maior que zero. **A movimentação de um produto já excluído é aceita**: aparece como "Produto removido", o mesmo que a exclusão com `confirmar=true` deixa. O texto do erro lista no máximo 10 problemas ("e mais N problemas"). Depois vêm `validarDadosV15` (v1.5) ou `migrarV14paraV15` (v1.4).
- **Tudo-ou-nada:** qualquer violação responde 400 `Dados para importar inválidos: ... Nada foi alterado.`; nada é gravado e nem backup é criado. No sucesso, `restaurar` guarda o `dados.js` atual em `server/data/backup/`, grava os dados importados e a resposta traz `{mensagem, formato, produtos, movimentacoes}` (e `relatorio` na v1.4). O corpo desta rota pode ter até 5 MB.
- **Contadores:** nunca ficam abaixo do maior id existente + 1; na v1.4, `proximoIdProduto` = maior id de produto + 1 e `proximoIdMovimentacao` = maior id de movimentação + 1 (lista vazia: 1).

**Migração v1.4 → v1.5** (`migrarV14paraV15`, função pura): três regras por movimentação, com igualdade **exata** do nome (sem trim, sensível a maiúsculas; a mesma de `contarMovimentacoes` na #4):

| Produtos com `name === m.product` | Resultado | Exibição |
|---|---|---|
| exatamente 1 | `produtoId` = id dele | nome atual |
| 0 (excluído ou renomeado na v1.4) | `produtoId: null`, `produtoNome`, `semVinculo: 'nome-inexistente'` | "Produto removido" + "nome registrado: <nome>" |
| 2 ou mais | `produtoId: null`, `produtoNome`, `semVinculo: 'nome-repetido'` (não escolhe nenhum) | "Produto não identificado" + "nome registrado: <nome>" |

- **Forma exigida (tudo-ou-nada):** raiz objeto; `products` com `id` inteiro > 0 único, `name` e `sku` em texto; `movements` com `id` inteiro > 0 único e `product` em texto. Qualquer violação recusa **tudo** (`ok: false`).
- **Cópia:** `id`, `type`, `quantity`, `note`, `date` são copiados como estão, só os campos presentes; `product` e campos desconhecidos da movimentação não passam; produtos são copiados com todos os campos; a ordem é preservada. A entrada não é alterada.
- **Relatório:** `{ produtos, movimentacoes, vinculadas, nomeInexistente, nomeRepetido }`, devolvido em `relatorio` pela API; a tela mostra só as contagens de produtos e movimentações.
- **A cópia antiga nunca se perde:** a tela só lê as chaves; depois de importar ou descartar, `guardarDadosAntigos` copia o texto para `<chave>.importado` ou `<chave>.descartado` e só então remove a chave original. Dados ilegíveis (JSON inválido ou fora do formato) só oferecem "Descartar". A faixa só aparece para quem tem a permissão `restaurar`.
- **Limitações:** (1) a importação **substitui** todos os dados do servidor, e só os 10 backups mais recentes ficam; (2) as datas dos exemplos da v1.4 não têm fuso e as novas são UTC; a migração não normaliza `date`; (3) ids de produtos excluídos **na v1.4** são desconhecidos; (4) preço, estoque ou categoria fora do domínio fazem a importação inteira ser recusada, em vez de serem saneados; (5) produto renomeado na v1.4 tem movimentações com o nome antigo, e elas aparecem como "Produto removido".
- **Histórico (até a v1.5 sem o cartão 15):** a migração rodava na carga, uma vez, quando a chave v15 não existia e a v14 existia, gravava a v15 por `persist()` e mostrava o aviso "Os dados da versão 1.4 foram atualizados para a versão 1.5."; a v14 nunca era gravada nem apagada. Uma aba antiga com o código da v1.4 aberta continuava gravando na v14 sem que a v1.5 visse. Nada disso existe mais: a migração passou a ser uma escolha da pessoa (UC-20).

> [!NOTE]
> **Parcialmente corrigido na v1.5 (issue #29) — D7: tipo de movimentação.** O `type` é validado ao registrar (`aplicarMovimentacao`, com a mensagem 'Escolha o tipo de operação: entrada ou saída.') e, ao ler o `dados.js`, quando presente (`camposDaMovimentacaoValidos`). Tipo **ausente** continua aceito na leitura do arquivo (a API e a importação o recusam), e só ele ainda diverge entre as telas: o painel trata como saída apenas `type === 'saida'` (`linhaMovimentoPainel`) e o histórico trata como entrada apenas `type === 'entrada'` (`linhaMovimentoTabela`). Um registro sem `type` aparece como "Entrada" no painel e como "Saída" no histórico. Só um `dados.js` editado à mão chega a esse caso: o formulário oferece só `entrada` e `saida` (`#move-type`). Histórico (v1.4): `app.js` L53 (v1.4) copiava o `type` sem checar a lista.

> [!NOTE]
> **Comportamento atual**
> Existem dois formatos de data no mesmo campo. As movimentações da demonstração não têm fuso (`'2026-11-18T10:05:00'`; `date`, dentro de `dadosExemplo`), e `new Date(...)` as interpreta como hora local do navegador. As movimentações novas recebem `toISOString()` do relógio do servidor (`registrarMovimentacao`), com sufixo `Z` (UTC). A exibição converte ambas para o fuso local com `toLocaleDateString` (`linhaMovimentoPainel`) e `toLocaleString('pt-BR')` (`linhaMovimentoTabela`). O campo `date` não é usado para ordenação: `ultimasMovimentacoes` mostra o histórico na ordem de inserção invertida.

## 5. Diagrama entidade-relacionamento

```mermaid
erDiagram
    DATA ||--o{ PRODUCT : "products"
    DATA ||--o{ MOVEMENT : "movements"
    PRODUCT ||--o{ MOVEMENT : "produtoId (pode apontar para produto removido)"

    DATA {
        string arquivo "server/data/dados.js"
        int proximoIdProduto "nunca reaproveitado"
        int proximoIdMovimentacao "nunca reaproveitado"
    }
    PRODUCT {
        int id PK
        string name "ate 70 caracteres"
        string sku "ate 20 caracteres, unico (comparacao normalizada)"
        string category "Informatica, Escritorio ou Acessorios"
        float price "maior que zero, ate 2 casas"
        int stock "maior ou igual a 0"
    }
    MOVEMENT {
        int id PK
        int produtoId "id do produto ou null (migrada sem vinculo)"
        string produtoNome "so se produtoId for null"
        string semVinculo "nome-inexistente ou nome-repetido"
        string type "entrada, saida ou ajuste"
        int quantity "maior ou igual a 1 (ajuste: novo saldo, maior ou igual a 0)"
        int saldoAnterior "so no ajuste"
        int diferenca "so no ajuste"
        string note "ate 200 caracteres (80 na tela), pode ser vazia"
        string date "ISO 8601"
    }
```

A relação entre `PRODUCT` e `MOVEMENT` é **lógica** (v1.5): existe pela igualdade entre `Movement.produtoId` e `Product.id`. Não há chave estrangeira forte: `produtoId` pode apontar para um produto excluído, e o histórico mostra então "Produto removido"; o nome nunca se perde nem se confunde, pois o id não é reaproveitado (D5 e D10 corrigidos). Histórico (v1.4): a relação era a igualdade entre `Movement.product` e `Product.name`, e o vínculo se perdia ao renomear ou excluir o produto. A entidade `DATA` representa o objeto raiz do `dados.js`; o "arquivo" no diagrama é só uma anotação, não um campo do objeto. Os usuários e as permissões (§9.1) ficam fora do diagrama: são outra chave, sem relação com `PRODUCT` nem `MOVEMENT`.

## 6. Exemplo de JSON armazenado (`dados.js`)

Conteúdo de `server/data/dados.js` na primeira execução ou logo após "Restaurar dados", com os dados de `dadosExemplo`. O arquivo começa com `module.exports = ` e termina com `;`, e o que fica no meio é o JSON gravado por `serializar` (`JSON.stringify(estado, null, 2)`, recuo de 2 espaços, um item por linha). A serialização do JS escreve `2899.90` como `2899.9`, `27.50` como `27.5` e `829.00` como `829`; abaixo, o valor numa forma compacta para leitura. Na v1.4 as movimentações tinham `product` (nome), sem os contadores, e ficavam no `localStorage`.

```json
{
  "products": [
    {"id": 1, "name": "Notebook Slim 14",     "sku": "INF-101", "category": "Informática", "price": 2899.9, "stock": 7},
    {"id": 2, "name": "Mouse sem fio Pro",    "sku": "ACE-202", "category": "Acessórios",  "price": 89.9,   "stock": 3},
    {"id": 3, "name": "Teclado compacto",     "sku": "ACE-203", "category": "Acessórios",  "price": 159.9,  "stock": 12},
    {"id": 4, "name": "Caderno executivo A5", "sku": "ESC-104", "category": "Escritório",  "price": 27.5,   "stock": 4},
    {"id": 5, "name": "Monitor LED 24",       "sku": "INF-105", "category": "Informática", "price": 829,    "stock": 2},
    {"id": 6, "name": "Caneta gel azul",      "sku": "ESC-106", "category": "Escritório",  "price": 7.9,    "stock": 28},
    {"id": 7, "name": "Hub USB-C",            "sku": "ACE-207", "category": "Acessórios",  "price": 119,    "stock": 5},
    {"id": 8, "name": "Webcam Full HD",       "sku": "INF-108", "category": "Informática", "price": 249,    "stock": 0}
  ],
  "movements": [
    {"id": 1, "produtoId": 2, "type": "saida",   "quantity": 2,  "note": "Venda balcão", "date": "2026-11-18T10:05:00"},
    {"id": 2, "produtoId": 6, "type": "entrada", "quantity": 12, "note": "Reposição",    "date": "2026-11-18T11:20:00"},
    {"id": 3, "produtoId": 5, "type": "saida",   "quantity": 1,  "note": "Pedido 387",   "date": "2026-11-19T14:40:00"}
  ],
  "proximoIdProduto": 9,
  "proximoIdMovimentacao": 4
}
```

Exemplo de uma movimentação importada da v1.4 que não pôde ser ligada (o produto "Caneta gel azul" foi excluído na v1.4; aparece como "Produto removido", com "nome registrado: Caneta gel azul"):

```json
{"id": 2, "produtoId": null, "produtoNome": "Caneta gel azul", "semVinculo": "nome-inexistente", "type": "entrada", "quantity": 12, "note": "Reposição", "date": "2026-11-18T11:20:00"}
```

Com o produto 2 excluído, a movimentação 1 continua com `"produtoId": 2` e o histórico mostra o chip "Produto removido" com "id 2".

Exemplo ilustrativo de uma movimentação nova, como `registrarMovimentacao` a cria para uma entrada de 5 unidades do "Hub USB-C" (id 7; o valor de `date` é apenas um exemplo; o real é o instante do registro):

```json
{"id": 4, "produtoId": 7, "type": "entrada", "quantity": 5, "note": "Reposição do fornecedor", "date": "2026-11-26T13:00:00.000Z"}
```

Histórico (v1.4): `{"id": 4, "product": "Hub USB-C", "type": "entrada", "quantity": 5, "note": "Reposição do fornecedor", "date": "2026-11-26T13:00:00.000Z"}`.

Exemplo de corpo de importação no formato **v1.4** (`stocklab.demo.v14`: movimentação com o nome em `product`, sem contadores) e da resposta de `POST /api/dados/importar`:

```json
{"products": [{"id": 1, "name": "Hub USB-C", "sku": "ACE-207", "category": "Acessórios", "price": 119, "stock": 5}],
 "movements": [{"id": 1, "product": "Hub USB-C", "type": "entrada", "quantity": 5, "note": "Reposição", "date": "2026-11-18T11:20:00"}]}
```

```json
{"mensagem": "Dados importados.", "formato": "v14", "produtos": 1, "movimentacoes": 1,
 "relatorio": {"produtos": 1, "movimentacoes": 1, "vinculadas": 1, "nomeInexistente": 0, "nomeRepetido": 0}}
```

No formato **v1.5** (`stocklab.demo.v15`) o corpo é o mesmo JSON do exemplo acima, com `produtoId` e os dois contadores; a resposta traz `"formato": "v15"` e não traz `relatorio`.

### 6.1 Exemplo da chave de acesso (`stocklab.acesso.v15`)

Exemplo **ilustrativo** do valor gravado em `localStorage['stocklab.acesso.v15']` (issue #30; versão 2 desde o cartão 30), com dois usuários e um pedido de acesso. Os campos são os que `validarDadosAcesso` aceita; `salt` e `hash` são marcadores: no armazenamento real são hexadecimais de 32 e de 64 caracteres, e nenhum dos valores abaixo é um hash verdadeiro. O navegador grava tudo numa só linha.

```json
{
  "versao": 2,
  "usuarios": [
    {"id": 1, "usuario": "admin", "nome": "Administrador", "perfil": "administrador", "ativo": true, "geracao": 0,
     "salt": "<32 hex>", "hash": "<64 hex>", "iteracoes": 600000},
    {"id": 2, "usuario": "maria", "nome": "Maria Souza", "perfil": "operador", "ativo": true, "geracao": 0,
     "salt": "<32 hex>", "hash": "<64 hex>", "iteracoes": 600000,
     "permissoesIndividuais": ["movimentar", "exportar"]}
  ],
  "permissoes": {
    "gestor": ["movimentar", "produto_editar", "produto_excluir", "exportar"],
    "operador": ["movimentar"]
  },
  "solicitacoes": [
    {"id": 1, "gestorId": 3, "nome": "Bruno Lima", "usuario": "bruno", "motivo": "Vai cuidar do recebimento.",
     "nivel": "funcionario", "perfil": "operador", "permissoes": ["movimentar"], "situacao": "pendente",
     "criadaEm": "2026-12-05T10:00:00.000Z"}
  ],
  "proximoIdUsuario": 4,
  "proximoIdSolicitacao": 2
}
```

`criarAdministrador` grava o primeiro desses objetos com `versao: 2`, `id: 1`, `usuario: "admin"`, `geracao: 0`, `solicitacoes: []`, `proximoIdUsuario: 2`, `proximoIdSolicitacao: 1` e as permissões de `PERMISSOES_PADRAO`. Um pedido decidido ganha `decididaPor`, `decididaEm` e `concedidas` (ou `motivoRecusa`), e o usuário criado por ele (Liberação de acesso, parte 3) nasce com `"trocarSenha": true` e, só se as concedidas diferirem do padrão do perfil, com `permissoesIndividuais`. O valor de `stocklab.sessao.v15` (`sessionStorage`, `gravarSessao`) tem o formato `{"usuarioId": 1, "geracao": 0}`.

## 7. Dados de demonstração

Produtos (`products`, em `dadosExemplo`; "Situação" pela regra simples, com o mínimo padrão 5):

| id | Nome | SKU | Categoria | Preço (R$) | Estoque | Situação |
|---|---|---|---|---|---|---|
| 1 | Notebook Slim 14 | INF-101 | Informática | 2.899,90 | 7 | Disponível |
| 2 | Mouse sem fio Pro | ACE-202 | Acessórios | 89,90 | 3 | Estoque baixo |
| 3 | Teclado compacto | ACE-203 | Acessórios | 159,90 | 12 | Disponível |
| 4 | Caderno executivo A5 | ESC-104 | Escritório | 27,50 | 4 | Estoque baixo |
| 5 | Monitor LED 24 | INF-105 | Informática | 829,00 | 2 | Estoque baixo |
| 6 | Caneta gel azul | ESC-106 | Escritório | 7,90 | 28 | Disponível |
| 7 | Hub USB-C | ACE-207 | Acessórios | 119,00 | 5 | Disponível (limite exato) |
| 8 | Webcam Full HD | INF-108 | Informática | 249,00 | 0 | Sem estoque |

Movimentações (`movements`, em `dadosExemplo`):

| id | Produto (v1.5: `produtoId`; v1.4: nome) | Tipo | Quantidade | Observação | Data |
|---|---|---|---|---|---|
| 1 | 2 (Mouse sem fio Pro) | saida | 2 | Venda balcão | 2026-11-18T10:05:00 |
| 2 | 6 (Caneta gel azul) | entrada | 12 | Reposição | 2026-11-18T11:20:00 |
| 3 | 5 (Monitor LED 24) | saida | 1 | Pedido 387 | 2026-11-19T14:40:00 |

Contadores dos dados de exemplo: `proximoIdProduto` 9 e `proximoIdMovimentacao` 4, ambos dentro de `dadosExemplo`. A tela não tem cópia dos dados de exemplo: eles chegam pela API (primeira execução ou "Restaurar dados"); até a v1.5 sem o cartão 15 a tela tinha a própria cópia, `initialData`.

Valores derivados exibidos pelo painel (`desenharPainel`):

| Métrica | Cálculo no código | Valor com a demo |
|---|---|---|
| Produtos | `totaisDoPainel`: `produtos` | 8 |
| Unidades | `totaisDoPainel`: `unidades`, a soma de `stock` | 61 |
| Valor em estoque | Σ `price × stock` em centavos, por `calcularValorEmEstoque`; v1.4: soma de `price` (`app.js` L38 (v1.4)) | R$ 25.072,00 (v1.4: R$ 4.382,10) |
| Alertas | `produtosEmAlertaComMinimo` (cartão 11): produtos sem estoque ou com estoque baixo em relação ao mínimo de cada um; sem consumo recente o mínimo é `ESTOQUE_MINIMO_PADRAO`, que vale 5 | 4 (Webcam 0, Monitor 2, Mouse 3, Caderno 4), ou 3 entre 25/11 e 17/12/2026 (ver abaixo) |

Os valores foram conferidos por comando sobre `dadosExemplo` (ver "Conferência dos números"). **O número de alertas depende da data:** a saída de 2 do Mouse sem fio Pro (18/11) e a de 1 do Monitor LED 24 (19/11) entram no consumo médio dos últimos 30 dias, e o histórico do Mouse tem 7 dias ou mais a partir de 25/11; então o mínimo do Mouse passa a ser o calculado (2), seu saldo 3 deixa de ser "Estoque baixo" e o painel mostra 3 alertas até 17/12/2026. Antes de 25/11 e a partir de 18/12/2026 o mínimo do Mouse é o padrão 5 e os alertas são 4. Composição do valor da demonstração (preço × estoque, R$ 25.072,00): 20.299,30 + 269,70 + 1.918,80 + 110,00 + 1.658,00 + 221,20 + 595,00 + 0,00.

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade**
> O painel mostra R$ 25.072,00 com os dados da demonstração (v1.4: R$ 4.382,10). Itens com `price` ou `stock` inválidos (negativos, não finitos, `null` e também strings, mesmo numéricas como `'89.9'`) não entram no card; a tabela de produtos pode exibi-los mesmo assim. A leitura do `dados.js` valida só a forma dos dados (`validarDadosV15`), mas o cadastro, a edição e a importação passam por `validarProduto`, então preço e estoque inválidos só existiriam num arquivo editado à mão.

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes**
> Os estoques iniciais (`products`) são valores fixos e não resultam das movimentações de exemplo (`movements`): por exemplo, o histórico registra uma entrada de 12 canetas e o estoque inicial de canetas é 28, sem qualquer saldo de partida que explique a diferença. Os dois conjuntos são independentes.

## 8. Ciclo de vida das entidades

### 8.1 Situação de um produto

A situação é derivada de `stock` por `obterSituacao`, que usa o mínimo calculado do produto e, sem histórico de saídas nem mínimo manual, o padrão `ESTOQUE_MINIMO_PADRAO` (5) (§3). As transições abaixo ocorrem quando `stock` muda no cadastro (estoque inicial), por movimentação, de entrada ou de saída (`registrarMovimentacao`, a pedido de `saveMovement`), ou por ajuste de inventário (`registrarAjuste`, a pedido do diálogo "Ajustar estoque" ou direto pela API). **A edição de produto não muda o saldo** (`atualizarProduto` recusa `estoque` diferente do atual). Na v1.4 a função era `status` (v1.4).

```mermaid
stateDiagram-v2
    state "Disponível" as Disp
    state "Estoque baixo" as Baixo
    state "Sem estoque" as Zero

    [*] --> Disp: "cadastro com estoque maior ou igual a 5"
    [*] --> Baixo: "cadastro com estoque de 1 a 4"
    [*] --> Zero: "cadastro com estoque 0"

    Zero --> Baixo: "entrada ou ajuste para 1 a 4"
    Zero --> Disp: "entrada ou ajuste para 5 ou mais"
    Baixo --> Disp: "entrada ou ajuste para 5 ou mais"
    Baixo --> Zero: "saída total ou ajuste para 0"
    Disp --> Baixo: "saída ou ajuste para 1 a 4"
    Disp --> Zero: "saída total ou ajuste para 0"

    note right of Disp
        Na v1.4 a saída não gerava transição (D1, corrigido na v1.5)
    end note
```

Histórico (v1.4): a única forma de o estoque diminuir era a edição manual do campo "Quantidade" (`app.js` L50 (v1.4)); uma saída válida registrava a movimentação, mas deixava o produto no mesmo estado (D1). Hoje a saída reduz o estoque (`aplicarMovimentacao`, chamada por `registrarMovimentacao`).

### 8.2 Operações por entidade

A coluna "Permissão" é a que cada função exige com `exigir` (ver [acesso-e-perfis.md](acesso-e-perfis.md)).

| Entidade | Operação | Função | Permissão | Observação |
|---|---|---|---|---|
| Product | criar | `saveProduct` sem id (tela) e `criarProduto` (servidor, `POST /api/produtos`) | `produto_editar` | o id vem de `proximoIdProduto`, no servidor |
| Product | ler | `carregarDados` (`GET /api/produtos`), `renderProducts`, `desenharPainel` e `exportCsv` | nenhuma para ver; `exportar` para o CSV | lista filtrada por `filtrarProdutos` (a tela filtra a cópia em memória; a API aplica a mesma regra) |
| Product | atualizar | `saveProduct` com id (tela) e `atualizarProduto` (servidor, `PUT /api/produtos/:id`) | `produto_editar` | altera nome, SKU, categoria e preço; **não** o estoque (o preço desde a issue #3; v1.4: não alterava o preço e alterava o estoque) |
| Product | excluir | `removeProduct` abre a confirmação, `confirmRemoveProduct` envia a exclusão (`DELETE /api/produtos/:id`, com `?confirmar=true` se há movimentações) e `excluirProduto` (servidor) a executa | `produto_excluir` | confirmação desde a issue #4; as movimentações do produto excluído continuam e aparecem como "Produto removido", com o id (issue #5); renomear um produto reflete no histórico, pois o nome vem do id |
| Movement | criar | `saveMovement` (tela) e `registrarMovimentacao` (servidor, `POST /api/movimentacoes`), que também atualizam o estoque do produto; `registrarAjuste` (`POST /api/produtos/:id/ajustes`, cartão 22) | `movimentar` | grava `produtoId`; v1.4: `app.js` L53 (v1.4) |
| Movement | ler | `carregarDados` (`GET /api/movimentacoes`), `desenharPainel` e `renderMovements`, com o nome pelo id (`produtoDaMovimentacao`) | nenhuma | |
| Movement | atualizar | não existe | | |
| Movement | excluir | não existe; só "Restaurar dados" (`POST /api/dados/restaurar`) e a importação (`POST /api/dados/importar`) apagam o histórico, substituindo todo o conteúdo do `dados.js` (a restauração volta os contadores a 9 e 4) | `restaurar` | o `dados.js` anterior vai para `server/data/backup/`; as chaves de acesso do navegador não são tocadas |

## 9. Integridade e restrições ausentes

Lista factual do que o código não garante:

- **Unicidade de SKU:** garantida no cadastro, na edição e na importação (`validarProduto`, na tela e na API) e **não** ao ler o `dados.js`: um arquivo editado à mão com SKU repetido abre, e a tela só avisa (`atualizarAvisoSku`). D8 corrigido (cartão 21).
- **Chave estrangeira:** `Movement.produtoId` aponta para `Product.id` (v1.5), sem FK forte: nada impede o histórico órfão (a API só exclui produto com movimentações se receber `confirmar=true`), mas ele é exibido como "Produto removido" e o id não é reaproveitado (D5 e D10 corrigidos). Movimentações importadas da v1.4 sem vínculo têm `produtoId: null`. Histórico (v1.4): `Movement.product` guardava texto.
- **Versão de esquema:** não há campo de versão dentro do JSON do `dados.js`; o formato é o da v1.5 e a importação reconhece o da v1.4 pelos campos (`importarDados`, §4.1). Histórico: a marca de versão era o sufixo da chave do `localStorage` (`v15`).
- **Migração:** a importação dos formatos v1.5 e v1.4 (§4.1), por escolha da pessoa e com tudo-ou-nada; `migrarV14paraV15` roda no servidor (e na tela, só para validar e contar). Histórico (v1.4): não existia.
- **Validação na leitura do arquivo:** `validarDadosV15` valida a forma (listas, ids, `name`, `sku`, `produtoId`, campos opcionais do estoque mínimo) e, desde a issue #29, o tipo, a quantidade e a data da movimentação **quando presentes** (`camposDaMovimentacaoValidos`: tipo `entrada` ou `saida`, quantidade inteira maior que zero, data em texto; o `ajuste` tem formato próprio); movimentação sem esses campos continua aceita. Preço, estoque, categoria, observação e unicidade do SKU não são validados ao ler o arquivo, mas o são em toda alteração e na importação. O repositório aplica essa função na subida e a cada gravação. Histórico (v1.4): só se checava a existência de `products` e `movements` (`app.js` L27 (v1.4)).
- **Tipo de movimentação:** validado ao registrar (`aplicarMovimentacao`) e, ao ler o arquivo, quando presente (#29); só o tipo ausente num `dados.js` editado à mão ainda diverge entre painel e histórico (D7, parcial). Histórico (v1.4): não validado (`app.js` L53 (v1.4)).
- **Preço:** validado por `validarPreco` no cadastro e na edição (tela e API) e na importação: maior que zero, até R$ 1.000.000,00 e no máximo 2 casas. Dados antigos fora desse domínio, num arquivo editado à mão, continuam sendo lidos e exibidos; só são barrados quando o produto é editado. **Categoria:** validada contra `CATEGORIAS` (cartão 21). Histórico (v1.4): o JS aceitava qualquer número finito (`app.js` L50 (v1.4)).
- **Identificadores:** contadores no `dados.js` (`proximoIdProduto`, `proximoIdMovimentacao`), com piso pelo maior id usado; ids não são reaproveitados (D10 corrigido). Histórico (v1.4): maior id + 1, podendo ser reutilizado após exclusão.
- **Consistência estoque x histórico:** o estoque é um valor armazenado, não calculado a partir das movimentações; a saída o reduz desde a issue #1 (D1 corrigido), mas nada recalcula o saldo a partir do histórico, e os dados de demo não fecham entre si (D13).
- **Limite de tamanho:** o código não limita a quantidade de registros; o corpo de uma requisição vai até 100 kb (5 MB na importação) e o `dados.js` é regravado inteiro a cada alteração (risco aceito na decisão 001). Histórico: o limite era o do `localStorage` do navegador.
- **Concorrência:** as alterações passam por uma fila no servidor (`atualizar`): duas requisições simultâneas nunca leem o mesmo saldo e gravam uma por cima da outra, e a API confere cada pedido com o que está gravado (SKU repetido de outro navegador, saldo que mudou, produto excluído). A tela não sincroniza em tempo real: relê o servidor depois de cada alteração e ao voltar à aba (`atualizarEmSegundoPlano`); entre uma leitura e o envio a lista pode estar defasada, e quem recusa é a API (409, 422, 404), com a tela relendo e explicando. Só uma instância do servidor deve usar a pasta de dados (o código não trava isso). Histórico (até a v1.5 sem o cartão 15): a relação era por `syncFromStorage` e pelo evento `storage`, com uma janela de corrida entre a leitura e a gravação; antes, duas abas mantinham cópias separadas em memória e a última gravação vencia (`app.js` L27 e L29 (v1.4).

## 9.1 Acesso: usuários e permissões (v1.5, issue #30)

Os usuários e as permissões ficam numa chave própria do `localStorage`, separada dos dados do estoque. A sessão e o controle de tentativas ficam no `sessionStorage`, por aba. O detalhamento (login, PBKDF2, sessão, permissões e a tela Configurações) está em [acesso-e-perfis.md](acesso-e-perfis.md).

| Item | Valor | Observação |
|---|---|---|
| `stocklab.acesso.v15` (`localStorage`) | `{versao, usuarios, permissoes, solicitacoes, proximoIdUsuario, proximoIdSolicitacao}` | Usuários, perfis, hashes de senha, permissões do Gestor e do Operador, permissões individuais (por usuário) e pedidos de acesso. **"Restaurar dados" não apaga** esta chave: ele só grava `stocklab.demo.v15`. |
| `stocklab.acesso.v15.corrompido` (`localStorage`) | cópia literal do texto ilegível ou fora do formato | Criada quando a chave de acesso não pode ser lida (ou não tem nenhum administrador ativo). O sistema volta ao primeiro acesso. |
| `stocklab.acesso.v15.v1` (`localStorage`) | cópia literal dos dados de acesso da versão 1 | Criada **antes** de a versão 1 ser regravada como versão 2 (migração, ver abaixo). Nunca é apagada pelo app. |
| `stocklab.tema.v15` (`localStorage`) | `claro`, `escuro` ou `sistema` | Preferência de tema (Meu perfil > Preferências). Ausente ou com outro valor: `sistema`. Vale por navegador, não por usuário. |
| `stocklab.sessao.v15` (`sessionStorage`) | `{usuarioId, geracao}` | Vale só para a aba. A cada ação, o usuário e o perfil são relidos do `localStorage`. A `geracao` muda quando a senha é trocada ou redefinida e derruba as outras abas do usuário. |
| `stocklab.tentativas.v15` (`sessionStorage`) | `{falhas, liberarEm}` | Atraso progressivo do login: da 5ª falha seguida em diante, espera de 1, 2, 4, 8, 16 e 30 s (teto). `liberarEm` é `Date.now()` + a espera. Zera quando o login dá certo. |
| `stocklab.aviso-login.v15` (`sessionStorage`) | texto | Aviso de uso único mostrado na tela de login (por exemplo, "Sua sessão foi encerrada…"). |

No código, cada chave é uma constante do `app.js`: `KEY_ACESSO`, `KEY_ACESSO_CORROMPIDO`, `KEY_ACESSO_V1`, `KEY_TEMA`, `KEY_SESSAO`, `KEY_TENTATIVAS` e `KEY_AVISO_LOGIN`. `lerAcesso` lê a chave de acesso (e migra a versão 1, ver abaixo); `gravarAcesso` só grava o que passa por `validarDadosAcesso`, que usa `usuarioGravadoValido` em cada usuário. A sessão é lida por `lerSessao` e gravada por `gravarSessao`. Um exemplo do formato está na §6.1.

Formato de cada campo da chave `stocklab.acesso.v15`:

| Campo | Regra |
|---|---|
| `versao` | `2` (a `1` só é aceita por `migrarDadosAcesso`) |
| `usuarios[].id` | inteiro; o próximo vem de `proximoIdUsuario`, que nunca fica abaixo do maior id + 1 |
| `usuarios[].usuario` | `^[a-z0-9._-]{3,32}$`, gravado já normalizado (sem espaços nas pontas, em minúsculas) e único |
| `usuarios[].nome` | de 1 a 60 pontos de código depois do `trim`, sem caracteres de controle |
| `usuarios[].perfil` | `administrador`, `gestor` ou `operador` |
| `usuarios[].ativo` | booleano |
| `usuarios[].geracao` | inteiro maior ou igual a 0 |
| `usuarios[].salt` | 32 caracteres hexadecimais (16 bytes aleatórios por usuário) |
| `usuarios[].hash` | 64 caracteres hexadecimais (PBKDF2-HMAC-SHA-256, 32 bytes). A senha nunca é gravada |
| `usuarios[].iteracoes` | inteiro de 100 000 a 5 000 000 (valor atual: 600 000). O teto evita que um armazenamento editado trave o login |
| `usuarios[].trocarSenha` | **opcional**, booleano; só `true` é guardado. Marca o usuário criado pela Liberação de acesso (cartão 30, parte 3): a senha inicial foi definida pelo administrador e a pessoa precisa trocá-la no primeiro login. A troca de senha apaga o campo. Não muda a versão do formato (2): dados sem o campo continuam válidos |
| `usuarios[].permissoesIndividuais` | **opcional**, só para Gestor e Operador: subconjunto sem repetição dos ids configuráveis (pode ser `[]`). Se existir, **substitui** as permissões do perfil para aquele usuário (`permissoesDoUsuario`); se não existir, vale a matriz do perfil. Mudar o perfil do usuário apaga o campo. No Administrador é inválido. Quem grava é a tela Permissões por integrante (parte 4): `aplicarPermissoesIndividuais` só grava a lista quando ela **difere** do padrão do perfil (igual ao padrão, o campo é apagado), e "Voltar ao padrão do perfil" também o apaga |
| `permissoes.gestor`, `permissoes.operador` | subconjunto ordenado e sem repetição de `movimentar`, `produto_editar`, `produto_excluir`, `exportar` e `restaurar`. `gerenciar_usuarios` não é configurável: é exclusiva e fixa do Administrador |
| `solicitacoes[]` | pedidos de acesso feitos por Gestores (gravados pela tela Solicitar acesso, parte 2 do cartão 30, e decididos pela Liberação de acesso, parte 3). Ids únicos; no máximo um pedido `pendente` por `usuario` |
| `solicitacoes[].id`, `.gestorId` | inteiros positivos (`gestorId` é o id do gestor que pediu) |
| `solicitacoes[].nome`, `.usuario` | nome de exibição (regras do nome) e usuário sugerido (`^[a-z0-9._-]{3,32}$`, já normalizado) |
| `solicitacoes[].motivo` | de 1 a 200 pontos de código, sem espaços nas pontas nem caracteres de controle |
| `solicitacoes[].nivel`, `.perfil`, `.permissoes` | `igual_ao_meu`, `gestor_personalizado` ou `funcionario`; `gestor` ou `operador`; ids configuráveis pedidos (o que `validarSolicitacao` monta) |
| `solicitacoes[].situacao`, `.criadaEm` | `pendente`, `aprovado`, `ajustado` ou `recusado`; data ISO 8601 |
| `solicitacoes[].decididaPor`, `.decididaEm` | só em pedido decidido: id do administrador que decidiu e data ISO (gravados por `solicitacaoDecidida`) |
| `solicitacoes[].concedidas` | só em `aprovado` e `ajustado`: ids configuráveis concedidos (o que `decidirSolicitacao` devolve) |
| `solicitacoes[].motivoRecusa` | só em `recusado`: mesmas regras do `motivo` |
| `proximoIdUsuario`, `proximoIdSolicitacao` | inteiros; nunca ficam abaixo do maior id da lista + 1 |

**Migração da versão 1.** Até o cartão 30 a chave guardava `versao: 1`, sem `permissoesIndividuais`, `solicitacoes` nem `proximoIdSolicitacao`. `migrarDadosAcesso` (`regras.js`) converte essa versão sem perda: os mesmos usuários (senhas, `geracao`, perfis, situação), a mesma matriz e o mesmo `proximoIdUsuario`, com `solicitacoes: []` e `proximoIdSolicitacao: 1`. O `lerAcesso` do app faz isso na primeira leitura: guarda o texto original em `stocklab.acesso.v15.v1` e só então grava a versão 2. Se a cópia ou a gravação falhar, a versão 1 continua como estava e é migrada em memória a cada leitura. Dados da versão 1 que já eram inválidos continuam inválidos: caem no caminho do `.corrompido`.

Regras de integridade: a chave exige pelo menos 1 usuário e pelo menos 1 administrador ativo. Toda gravação relê a chave, aplica a mudança e passa o resultado por `validarDadosAcesso`, que nunca deixa gravar uma estrutura inválida. As permissões são fail-closed: configuração ausente ou inválida vale "nenhuma permissão", e usuário inativo não tem nenhuma.

Limitação: a API não tem login nem confere perfil; sessão e permissões são conferidas só no navegador. Quem tem acesso ao navegador pode editar ou apagar esses dados e forjar a sessão, e quem alcança o servidor lê e altera os dados de produtos e movimentações (ver [docs/api.md](../api.md), Limitações). O login é controle de uso, não proteção forte (ver LEIA-ME).

## 10. Referência cruzada

O cartão #5 do plano v1.5 vinculou as movimentações por `produtoId`; o cartão 15 levou o estoque para `server/data/dados.js` (a chave `stocklab.demo.v15` do navegador passou a ser só origem de importação). Ver [plano-v1.5.md](../plano-v1.5.md), [regras-de-negocio.md](regras-de-negocio.md) (R01 a R04, R09 a R12, R14 a R19 e, para o acesso, R30 a R36), [acesso-e-perfis.md](acesso-e-perfis.md) e [app-js.md](app-js.md).

## Conferência dos números

Comandos usados para os números e valores citados neste arquivo (na pasta do repositório, com os arquivos da develop):

```bash
wc -l app.js api.js regras.js index.html styles.css                    # 2070, 125, 1421, 268 e 78 linhas
# valores da demonstração: dadosExemplo (server/src/dados-exemplo.js) e regras.js
node -e "const d=require('./server/src/dados-exemplo.js').dadosExemplo();const r=require('./regras.js');console.log(d.products.length, r.totaisDoPainel(d.products), r.calcularValorEmEstoque(d.products), r.produtosEmAlertaComMinimo(d.products, [], new Date()).length)"   # 8, 61, 25072 e 4 (sem histórico, mínimo padrão 5; o painel usa o mínimo de cada produto, ver §7)
```
