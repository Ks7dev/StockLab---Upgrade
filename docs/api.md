# API REST do StockLab (v2.0, em construção)

API JSON do servidor Node.js (`server/`). Cartões 13 e 14. Os dados ficam em `server/data/dados.js` ([decisão 001](decisoes/001-dados-em-arquivo.md)). Todas as regras de negócio vêm de `regras.js`, as mesmas do navegador.

> **A tela do navegador usa esta API** (cartão 15, `api.js`): produtos e movimentações não ficam mais no `localStorage`. O login e os perfis da tela continuam locais, **a API não tem autenticação** (escuta só em `127.0.0.1`; não a exponha na rede). Abrir o `index.html` por `file://` mostra "Servidor indisponível": use `npm start` e <http://127.0.0.1:3000>.

## Como subir

```
npm install
npm start          # http://127.0.0.1:3000
npm run dev        # reinicia ao salvar server/src ou server/app.js e liga o modo demonstração (--demo)
```

| Variável | Padrão | Para que serve |
|---|---|---|
| `PORT` | `3000` | Porta do servidor. |
| `HOST` | `127.0.0.1` | Endereço de escuta. Só este computador consegue acessar. |
| `STOCKLAB_DADOS_DIR` | `server/data` | Pasta do `dados.js` (e de `backup/`). |
| `STOCKLAB_DEMO` | (desligado) | Só com `1` (ou o argumento `--demo`, usado por `npm run dev`) `POST /api/dados/restaurar` funciona; senão responde 403. **Não** afeta a importação. |
| `STOCKLAB_IMPORTACAO` | (ligado) | Com `0`, `POST /api/dados/importar` responde 403. Independente de `STOCKLAB_DEMO`. |
| `STOCKLAB_HOSTS_PERMITIDOS` | (vazio) | Nomes de host extras aceitos no cabeçalho `Host` (separados por vírgula). |

**Segurança (sem autenticação).** Esta API **não tem login**: quem alcança a porta lê e altera tudo, inclusive substitui todos os dados (`POST /api/dados/importar` e `POST /api/dados/restaurar`). Duas defesas existem, nenhuma é autenticação: (1) escuta só em `127.0.0.1` por padrão; (2) **proteção contra DNS rebinding**: para **todas** as rotas, uma requisição cujo `Host` tenha um nome que não seja IP literal (v4 ou v6) nem `localhost`, e que não esteja em `STOCKLAB_HOSTS_PERMITIDOS`, recebe **403** (`Endereço de acesso não permitido...`). Não exponha o servidor na rede.

**Backups.** Antes de cada gravação o `dados.js` atual é copiado para `server/data/backup/`, e só os **10 mais recentes** ficam (`MAXIMO_BACKUPS`): depois de várias gravações ou importações, as cópias antigas são descartadas, inclusive a de antes de uma importação.

## Convenções

- Corpo e respostas em JSON (`Content-Type: application/json`), exceto o CSV e o 204.
- Os nomes dos campos dos produtos e das movimentações são os do arquivo de dados (`name`, `sku`, `category`, `price`, `stock`, `produtoId`, `type`, `quantity`, `note`, `date`). O **corpo enviado** em POST/PUT de produto usa `nome`, `sku`, `categoria`, `preco`, `estoque` (os mesmos campos do formulário).
- Ids: inteiros maiores que zero. Id malformado (`abc`, `0`, `-1`, `1.5`) responde **400**; id que não existe responde **404**.
- Corpo de requisição: no máximo 100 kb.
- Toda resposta de `/api` leva `Cache-Control: no-store`.
- Toda alteração é gravada no arquivo antes da resposta. Se a regra de negócio recusar o pedido, nada é gravado.

### Formato de erro

```json
{
  "erro": { "mensagem": "SKU já cadastrado.", "campo": "sku" },
  "erros": [{ "campo": "sku", "mensagem": "SKU já cadastrado." }]
}
```

`erro.campo` é `null` quando o erro não é de um campo. `erros` (lista completa) só aparece nos erros de validação de produto; `erro` traz o primeiro deles. Erros inesperados respondem `500` com `"Erro interno do servidor."`, sem detalhes (o detalhe fica só no log do servidor).

| Status | Quando |
|---|---|
| 400 | Dado inválido, id malformado, JSON malformado, corpo que não é objeto. |
| 403 | `restaurar` desativado (sem `STOCKLAB_DEMO=1`); `importar` desativado (`STOCKLAB_IMPORTACAO=0`); `Host` não permitido (qualquer rota). |
| 404 | Produto não existe; rota desconhecida. |
| 409 | SKU repetido; exclusão de produto com movimentações sem `confirmar=true`. |
| 413 | Corpo maior que 100 kb (5 MB em `POST /api/dados/importar`). |
| 422 | Movimentação válida no formato, mas que não cabe no saldo. |
| 500 | Erro inesperado. |

## Endpoints

| Método e rota | Sucesso | Erros | Descrição |
|---|---|---|---|
| `GET /api/categorias` | 200 | | Lista `CATEGORIAS`. |
| `GET /api/produtos?busca=&categoria=` | 200 | | Lista de produtos, cada um com `situacao` e `movimentacoes`. |
| `GET /api/produtos/:id` | 200 | 400, 404 | Um produto. |
| `GET /api/produtos/:id/estoque-minimo` | 200 | 400, 404 | Estoque mínimo do produto (consumo médio e prazo de reposição) e a `situacao` pelo saldo atual. |
| `POST /api/produtos` | 201 + `Location` | 400, 409 | Cadastra produto. |
| `PUT /api/produtos/:id` | 200 | 400, 404, 409 | Edita nome, SKU, categoria e preço. **Não altera o estoque** (`estoque` diferente do atual é 400). |
| `DELETE /api/produtos/:id[?confirmar=true]` | 204 | 400, 404, 409 | Exclui produto. |
| `GET /api/produtos/exportar.csv?busca=&categoria=` | 200 | | CSV da lista filtrada. |
| `GET /api/movimentacoes?produtoId=&tipo=&limite=` | 200 | 400 | Histórico, mais recentes primeiro. |
| `GET /api/movimentacoes/exportar.csv?produtoId=&tipo=` | 200 | 400 | CSV do histórico filtrado. |
| `POST /api/movimentacoes` | 201 | 400, 404, 422 | Registra entrada ou saída. |
| `POST /api/produtos/:id/ajustes` | 201 + `Location` | 400, 404 | Ajuste de inventário: define o saldo contado e registra a movimentação `ajuste`. |
| `GET /api/resumo` | 200 | | Números da Visão geral. |
| `POST /api/dados/restaurar` | 200 | 403 | Volta aos dados de exemplo. |
| `POST /api/dados/importar` | 200 | 400, 413 | Substitui os dados do servidor pelos que estavam só no navegador (v1.5 ou v1.4). |

### GET /api/categorias

```
GET /api/categorias
200  ["Informática", "Escritório", "Acessórios"]
```

### GET /api/produtos

Filtros opcionais: `busca` (nome, SKU ou categoria) e `categoria` (nome exato), com a mesma regra da aba Produtos (`filtrarProdutos`). A `busca` ignora maiúsculas, acentos e espaços nas pontas (`normalizarTexto`): `busca=MOUSE`, `busca=%20Mouse%20` e `busca=escritorio` funcionam. Desde o cartão 23 ela também procura na categoria; antes diferenciava maiúsculas e acentos e só olhava nome e SKU.

```
GET /api/produtos?busca=Mouse
200
[
  {
    "id": 2,
    "name": "Mouse sem fio Pro",
    "sku": "ACE-202",
    "category": "Acessórios",
    "price": 89.9,
    "stock": 3,
    "situacao": { "rotulo": "Estoque baixo", "classe": "low" },
    "movimentacoes": 1
  }
]
```

`situacao` vem de `obterSituacao`, que compara o saldo com o estoque mínimo do produto (`Sem estoque`, `Estoque baixo`, `Disponível`; veja [GET /api/produtos/:id/estoque-minimo](#get-apiprodutosidestoque-minimo)) e `movimentacoes` é a quantidade de movimentações do produto.

### POST /api/produtos

Corpo: `nome`, `sku`, `categoria`, `preco`, `estoque` (estoque inicial). Todos obrigatórios; as regras são as de `validarProduto` (nome até 70 caracteres, SKU até 20 e único sem diferenciar maiúsculas, categoria da lista, preço com até 2 casas, estoque inteiro maior ou igual a zero). O SKU é gravado sem espaços nas pontas e em maiúsculas.

Campos **opcionais** do estoque mínimo (cartão 11): `prazoReposicaoDias` (inteiro de 1 a 365), `estoqueSeguranca` (inteiro maior ou igual a zero) e `estoqueMinimoManual` (inteiro maior ou igual a zero). Ausentes (ou `null`) valem o padrão; inválidos dão 400 com o `campo`.

```
POST /api/produtos
{ "nome": "Cabo HDMI 2m", "sku": "ace-300", "categoria": "Acessórios", "preco": 39.9, "estoque": 10 }

201  Location: /api/produtos/9
{ "id": 9, "name": "Cabo HDMI 2m", "sku": "ACE-300", "category": "Acessórios",
  "price": 39.9, "stock": 10, "situacao": { "rotulo": "Disponível", "classe": "good" },
  "movimentacoes": 0 }
```

Erro de validação (400), com o primeiro erro em `erro` e todos em `erros`:

```
POST /api/produtos
{ "nome": "", "sku": "X-1", "categoria": "Outra", "preco": 10, "estoque": 1 }

400
{ "erro": { "mensagem": "Informe o nome do produto.", "campo": "nome" },
  "erros": [
    { "campo": "nome", "mensagem": "Informe o nome do produto." },
    { "campo": "categoria", "mensagem": "Escolha uma categoria da lista." } ] }
```

SKU repetido (409) quando o **único** problema é o SKU já existir; se houver outro erro junto, a resposta é 400 com todos em `erros`:

```
409  { "erro": { "mensagem": "SKU já cadastrado.", "campo": "sku" },
       "erros": [ { "campo": "sku", "mensagem": "SKU já cadastrado." } ] }
```

### PUT /api/produtos/:id

Corpo: `nome`, `sku`, `categoria`, `preco` (todos obrigatórios). Mesmas validações do cadastro; o produto pode manter o próprio SKU.

Aceita também os 3 campos opcionais do estoque mínimo: campo ausente mantém o valor atual, `null` apaga (volta ao padrão) e um valor troca.

**O estoque não muda por aqui.** Se o corpo trouxer `estoque` com valor **diferente** do saldo atual, a resposta é **400** com `campo: "estoque"` e a mensagem `O estoque não é alterado na edição. Use POST /api/produtos/:id/ajustes.` Se for **igual** ao atual (ou ausente), o pedido segue normalmente, então um front que envia o produto inteiro continua funcionando. `stock` é ignorado. O saldo só muda por movimentação (`POST /api/movimentacoes`) ou por ajuste (`POST /api/produtos/:id/ajustes`, cartão 22).

```
PUT /api/produtos/2
{ "nome": "Mouse sem fio Pro", "sku": "ACE-202", "categoria": "Acessórios", "preco": 99.5, "estoque": 3 }

200  { "id": 2, ..., "price": 99.5, "stock": 3, ... }

PUT /api/produtos/2   (com "estoque": 500)
400  { "erro": { "mensagem": "O estoque não é alterado na edição. Use POST /api/produtos/:id/ajustes.", "campo": "estoque" } }
```

### DELETE /api/produtos/:id

- Produto sem movimentações: exclui direto (**204**, sem corpo).
- Produto com movimentações: **409** sem `?confirmar=true`. A mensagem diz quantas são. Com `?confirmar=true`, exclui (204) e as movimentações ficam no histórico como "Produto removido".
- Só o texto exato `true` confirma.

```
DELETE /api/produtos/2
409  { "erro": { "mensagem": "O produto Mouse sem fio Pro (ACE-202) tem 1 movimentação no histórico. Para excluir mesmo assim, envie confirmar=true.", "campo": "confirmar" } }

DELETE /api/produtos/2?confirmar=true
204
```

### GET /api/produtos/:id/estoque-minimo

Estoque mínimo do produto, calculado com as movimentações gravadas e a data de hoje do servidor:

- `consumoMedioDiario` = soma das saídas dos últimos `dias` dias (30) ÷ `dias`. Só `saida` conta.
- `estoqueMinimo` = `ceil(consumoMedioDiario × prazoReposicaoDias + estoqueSeguranca)`. `prazoReposicaoDias` padrão 7; `estoqueSeguranca` padrão `ceil(consumoMedioDiario × 3)`.
- `origem`: `calculado` quando há saídas na janela **e** a 1ª movimentação do produto tem 7 dias ou mais; senão `manual` (usa `estoqueMinimoManual`) ou, sem ele, `padrao` (5).
- `situacao`: saldo 0 = `Sem estoque`; saldo menor ou igual ao mínimo (`calculado` ou `manual`) = `Estoque baixo`; senão `Disponível` (o cartão chama de "Normal"; o rótulo antigo foi mantido). Com origem `padrao` vale a regra da v1.5, saldo **menor que** 5, para não mudar a situação dos dados existentes.

```
GET /api/produtos/2/estoque-minimo

200
{ "produtoId": 2, "estoqueMinimo": 2, "origem": "calculado",
  "consumoMedioDiario": 0.0667, "dias": 30, "prazoReposicaoDias": 7, "estoqueSeguranca": 1,
  "situacao": { "rotulo": "Disponível", "classe": "good" } }
```

Id inválido: 400 (`campo: "id"`). Produto inexistente: 404.

### GET /api/produtos/exportar.csv

Mesmo filtro de `GET /api/produtos` (`busca`, `categoria`). Resposta `text/csv; charset=utf-8`, com BOM no começo (o Excel abre os acentos certo) e `Content-Disposition: attachment; filename="stocklab-produtos-AAAA-MM-DD.csv"` (data local do servidor). O conteúdo é o de `montarCsvProdutos` (cartão 24): colunas `SKU;Nome;Categoria;Preço unitário (R$);Estoque;Valor total (R$);Situação`, separador `;`, linhas com `\r\n`, todas as células entre aspas, números com vírgula decimal e 2 casas, sem separador de milhar (`1234,50`).

Proteção contra injeção de fórmula: célula de texto que começa com `=`, `+`, `-`, `@`, tabulação ou CR recebe um apóstrofo na frente (`'=SOMA(1;1)`), para a planilha não executá-la. Um número negativo formatado como texto (`-2`) também recebe o apóstrofo.

### GET /api/movimentacoes/exportar.csv

Filtros opcionais `produtoId` e `tipo` (mesmas regras e erros 400 de `GET /api/movimentacoes`; `limite` não se aplica). Mais recentes primeiro. Mesmo formato do CSV de produtos (BOM, `;`, `\r\n`, proteção contra fórmulas) e `Content-Disposition: attachment; filename="stocklab-movimentacoes-AAAA-MM-DD.csv"`. Colunas: `Data` (dd/mm/aaaa hh:mm, hora local do servidor), `Produto`, `SKU` (vazio se o produto foi removido), `Tipo` (`Entrada`/`Saída`), `Quantidade`, `Observação`.

### GET /api/movimentacoes

Filtros opcionais: `produtoId` (id), `tipo` (`entrada`, `saida` ou `ajuste`) e `limite` (1 a 1000). Mais recentes primeiro. `produto` é o rótulo do produto no histórico (`produtoDaMovimentacao`): o nome atual, ou "Produto removido" / "Produto não identificado".

```
GET /api/movimentacoes?tipo=saida&limite=1
200
[ { "id": 3, "produtoId": 5, "type": "saida", "quantity": 1, "note": "Pedido 387",
    "date": "2026-11-19T14:40:00", "produto": "Monitor LED 24" } ]
```

### POST /api/movimentacoes

Corpo: `produtoId` (número), `tipo` (`entrada` ou `saida`), `quantidade` (inteiro maior que zero, como número JSON), `observacao` (opcional, texto, sem espaços nas pontas, até 200 caracteres). O cálculo é de `aplicarMovimentacao`. `saldoApos` é o estoque do produto depois da movimentação.

```
POST /api/movimentacoes
{ "produtoId": 2, "tipo": "entrada", "quantidade": 10, "observacao": "Compra" }

201  Location: /api/movimentacoes?produtoId=2
{ "id": 4, "produtoId": 2, "type": "entrada", "quantity": 10, "note": "Compra",
  "date": "2026-12-02T13:00:00.000Z", "produto": "Mouse sem fio Pro", "saldoApos": 13 }
```

| Status | Caso |
|---|---|
| 400 | `produtoId` ausente ou malformado, `tipo` inválido, `quantidade` zero, negativa, decimal ou texto, `observacao` que não é texto ou com mais de 200 caracteres. |
| 404 | Produto não existe. |
| 422 | Quantidade válida, mas que não cabe no saldo: saída maior que o saldo (o saldo nunca fica negativo) ou entrada que passaria do máximo inteiro seguro. Nada é gravado. |

```
422  { "erro": { "mensagem": "Saída de 4 un. maior que o saldo atual (3 un.) de Mouse sem fio Pro.", "campo": "quantidade" } }
```

Movimentações simultâneas passam por uma fila: duas saídas ao mesmo tempo nunca gastam o mesmo saldo duas vezes.

`tipo: "ajuste"` aqui é **400** (`campo: "tipo"`), com a mensagem `Ajuste de inventário não é registrado aqui. Use POST /api/produtos/:id/ajustes.`

### POST /api/produtos/:id/ajustes

Ajuste de inventário (cartão 22): o produto passa a ter o saldo contado e fica registrada uma movimentação `ajuste` com o motivo. Corpo: `novoSaldo` (inteiro seguro maior ou igual a zero, número JSON) e `motivo` (obrigatório, de 3 a 200 caracteres, sem espaços nas pontas). A conta é de `aplicarAjuste` e o saldo usado é o gravado no momento (dentro da fila de gravação). Um `novoSaldo` igual ao saldo atual é recusado: não há o que ajustar.

A movimentação `ajuste` guarda: `quantity` = **novo saldo** (o saldo depois do ajuste, não a diferença), `saldoAnterior` e `diferenca` (`quantity - saldoAnterior`, pode ser negativa), `note` = o motivo.

```
POST /api/produtos/2/ajustes
{ "novoSaldo": 10, "motivo": "Contagem do inventário" }

201  Location: /api/movimentacoes?produtoId=2&tipo=ajuste
{ "movimentacao": { "id": 4, "produtoId": 2, "type": "ajuste", "quantity": 10,
    "saldoAnterior": 3, "diferenca": 7, "note": "Contagem do inventário",
    "date": "2026-12-02T13:00:00.000Z", "produto": "Mouse sem fio Pro" },
  "produto": { "id": 2, ..., "stock": 10, "movimentacoes": 2, ... } }
```

| Status | Caso |
|---|---|
| 400 | `novoSaldo` ausente, negativo, decimal ou texto (`campo: "novoSaldo"`); `novoSaldo` igual ao saldo atual (`campo: "novoSaldo"`, `O saldo informado é igual ao atual; nada a ajustar.`); `motivo` ausente, vazio, com menos de 3 ou mais de 200 caracteres (`campo: "motivo"`). |
| 404 | Produto não existe. |

### GET /api/resumo

```
200
{ "totalProdutos": 8, "unidades": 61, "valorEmEstoque": 25072,
  "produtosEmAlerta": [ { "id": 8, "name": "Webcam Full HD", ..., "stock": 0,
                          "situacao": { "rotulo": "Sem estoque", "classe": "zero" } }, ... ],
  "ultimasMovimentacoes": [ { "id": 3, ..., "produto": "Monitor LED 24" }, ... ] }
```

`produtosEmAlerta`: produtos sem estoque ou em estoque baixo pelo estoque mínimo de cada um (`obterSituacao`), do menor para o maior saldo. `ultimasMovimentacoes`: as 5 mais recentes. `valorEmEstoque` é a soma de preço × quantidade.

### POST /api/dados/restaurar

Volta aos dados de exemplo (8 produtos e 3 movimentações), **apagando** os produtos e movimentações atuais (o arquivo antigo vai para `server/data/backup/`). Sem corpo. Responde 200 `{ "mensagem": "Dados de exemplo restaurados." }`.

**Desligado por padrão**, porque apaga os dados do servidor para todos e a API não tem autenticação. Só com `STOCKLAB_DEMO=1` no ambiente (ou `npm run dev`) funciona; sem a variável, ou com qualquer outro valor, responde **403** (`Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1.`) e não altera nada.

### POST /api/dados/importar

Migração do cartão 15: quem usou o StockLab antes da API tem produtos e movimentações só no `localStorage` do navegador. O front lê esses dados e os envia aqui, depois da confirmação da pessoa. **Substitui todos os dados do servidor** (produtos, movimentações e contadores de id); o `dados.js` atual vai antes para `server/data/backup/`. Não depende de `STOCKLAB_DEMO`: ele **não** a liga nem a desliga; para isso use `STOCKLAB_IMPORTACAO=0` (responde **403** e não altera nada). Como a API não tem autenticação, quem alcançar a porta pode usá-la.

O corpo é um dos dois formatos do navegador:

- **v1.5** (`stocklab.demo.v15`): `{ "products": [...], "movements": [...], "proximoIdProduto": 9, "proximoIdMovimentacao": 4 }`.
- **v1.4** (`stocklab.demo.v14`): movimentações com o nome do produto em texto (`product`) em vez de `produtoId`. O servidor converte com `migrarV14paraV15` (as movimentações cujo nome não identifica um produto único viram "Produto removido" ou "Produto não identificado").

A validação é feita **antes** de qualquer gravação; dado inválido responde 400 `Dados para importar inválidos: ... Nada foi alterado.` e nada muda (nem backup é criado). Cada produto passa pelas mesmas regras do cadastro (`validarProduto`: nome e SKU obrigatórios e com limite de tamanho, preço maior que zero, estoque inteiro maior ou igual a zero, categoria da lista e SKU único) e cada movimentação precisa ter tipo, quantidade e data válidos e um vínculo de produto válido (`produtoId` inteiro maior que zero). **A movimentação de um produto já excluído é aceita** (o produto não precisa estar na lista): ela continua no histórico como "Produto removido", o mesmo que `DELETE /api/produtos/:id?confirmar=true` faz, que mantém as movimentações. A resposta lista os problemas (no máximo 10 no texto e em `erros`, com "e mais N problemas"); depois vem a validação do formato (`validarDadosV15`). Os contadores de id são normalizados: nunca ficam abaixo do maior id existente + 1.

```
POST /api/dados/importar
{ "products": [ { "id": 7, "name": "Produto só do navegador", "sku": "NAV-1", "category": "Acessórios", "price": 10, "stock": 4 } ],
  "movements": [], "proximoIdProduto": 20, "proximoIdMovimentacao": 30 }

200
{ "mensagem": "Dados importados.", "formato": "v15", "produtos": 1, "movimentacoes": 0 }

400
{ "erro": { "mensagem": "Dados para importar inválidos: Lista de produtos inválida. Nada foi alterado.", "campo": null } }
```

Na resposta de uma importação v1.4 vem também `relatorio` (`produtos`, `movimentacoes`, `vinculadas`, `nomeInexistente`, `nomeRepetido`). **Limite do corpo desta rota: 5 MB** (as demais seguem em 100 kb); acima disso, 413.

## Limitações

- **Sem autenticação.** O login do StockLab ainda existe só no navegador; a API não sabe quem está chamando e não confere permissões (perfis Administrador, Gestor e Operador). Por isso o servidor escuta em `127.0.0.1` por padrão: só quem usa o próprio computador acessa. **Não exponha a API na rede** (`HOST=0.0.0.0`, túnel, nuvem) enquanto o login e as permissões do lado do servidor não existirem (autenticação planejada no cartão 34). Qualquer um que alcance a porta consegue ler, alterar e apagar todos os dados.
- Só os arquivos `index.html`, `api.js`, `app.js`, `regras.js` e `styles.css` são servidos pela web. `server/data` (dados reais), `.git` e `package.json` não são acessíveis.
- O arquivo `dados.js` só recebe dados serializados como JSON e é lido sem executar código. Os riscos do formato em arquivo (um processo, sem transações, arquivo que cresce) estão na [decisão 001](decisoes/001-dados-em-arquivo.md).
- Sem limite de requisições por minuto e sem HTTPS.
- A data das movimentações novas é a hora do servidor em UTC (ISO 8601 com `Z`); os dados de exemplo usam datas sem fuso.
