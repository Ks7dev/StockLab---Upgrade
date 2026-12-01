# Regras de negócio e catálogo de defeitos

Versão documentada: StockLab v1.4 (app.js 65 linhas, index.html 54 linhas, styles.css minificado)

[Voltar ao README](README.md)

> **Nota de versão (v1.5).** Este documento descreve a v1.4, exceto onde marcado "v1.5". A issue #1 corrigiu D1: R15 e R17 e o fluxo da
> seção 3.3 foram atualizados. A issue #2 corrigiu D3: R22 e a seção D3 foram atualizadas (o card "Valor em estoque" agora soma preço × quantidade
> com `calcularValorEmEstoque`, em `regras.js`). A issue #3 corrigiu D2 e D6: R06 e R11, as seções D2 e D6 e a seção 6 foram atualizadas (a edição grava o
> preço; o preço é validado por `validarPreco`, em `regras.js`; produto excluído em outra aba mostra "Produto não encontrado" sem gravar). A issue #4 corrigiu D4: R12 e as seções D4,
> D5 e D6 foram atualizadas ("Excluir" abre uma confirmação; o aviso de movimentações usa `contarMovimentacoes`, em `regras.js`). A issue #5 corrigiu D5 e D10: R01, R02, R03, R10, R12 e R18, as seções D4, D5 e D10, a matriz e as constantes foram atualizadas (a movimentação guarda o `produtoId`; o histórico mostra o nome atual, ou "Produto removido"; os ids não são reaproveitados; os dados da v1.4 são migrados para a chave `stocklab.demo.v15`; dados ilegíveis não deixam a tela em branco). As referências `Lnn` são da v1.4 original (commit `ceb1b68`), pois o `app.js` foi reformatado com Prettier.

Este documento é o ponto único de verdade das regras de negócio e dos defeitos do StockLab v1.4. Os demais
documentos de `docs/codigo/` apenas referenciam os IDs `R..` (regras) e `D..` (defeitos) definidos aqui.

## 1. Como ler este documento

"Regra" significa **a regra como o código a aplica hoje**, não o que deveria acontecer. Onde o comportamento
esperado e o implementado divergem, a divergência aparece como defeito (`D..`). Referências de linha usam o
formato `app.js L53` e `index.html L51`; para o CSS (uma linha só) usa-se o seletor, por exemplo `styles.css .searchbox input`.

**Status da regra**

| Status | Significado |
|---|---|
| Correto | Faz o que se espera dela. |
| Defeituoso | O código contradiz o comportamento esperado; liga a um `D..`. |
| Limitação | Funciona, mas com restrição que o leitor precisa conhecer. |
| Ausente | Regra esperada que não existe no código. |

**Gravidade do defeito**

| Gravidade | Significado |
|---|---|
| Alta | Produz informação errada nos dados ou indicadores principais. |
| Média | Risco operacional ou inconsistência de dados. |
| Baixa | Impacto restrito, ou só alcançável fora do uso normal da interface. |
| Informativo | Observação sobre os dados de demonstração. |

## 2. Resumo

| Status | Quantidade | Regras |
|---|---|---|
| Correto | 22 | R01, R05, R06, R07, R10, R11, R12, R13, R14, R15, R16, R17, R18, R20, R21, R22, R23, R25, R26, R27, R28, R29 |
| Defeituoso | 0 | — |
| Limitação | 6 | R02, R03, R04, R08, R19, R24 |
| Ausente | 1 | R09 |
| **Total** | **29** | |

Observações de classificação: R26 carrega ressalva ("correto / limitação por D12") e foi contada como Correto.
Na v1.5 (issue #1), R15 passou a efetiva e R17 passou de Defeituoso a Correto (D1 corrigido). Na v1.5 (issue #2), R22 passou de Defeituoso a Correto (D3 corrigido). Na v1.5 (issue #3), R06 passou de Limitação a Correto e R11 passou de Defeituoso a Correto (D2 e D6 corrigidos). Na v1.5 (issue #4), R12 passou de Defeituoso a Limitação (D4 corrigido; D5 continuava pendente). Na v1.5 (issue #5), R10, R12 e R18 passaram a Correto (D5 e D10 corrigidos); R01, R02 e R03 continuam com o status anterior, com o texto atualizado.

Defeitos com cartão no plano v1.5 (ver [plano-v1.5.md](../plano-v1.5.md)):

| Defeito | Título | Cartão |
|---|---|---|
| D1 | Saída não reduz o estoque | #1 (**corrigido na v1.5**) |
| D2 | Edição não grava o preço | #3 (**corrigido na v1.5**) |
| D3 | "Valor em estoque" soma só os preços unitários | #2 (**corrigido na v1.5**) |
| D4 | Exclusão de produto sem confirmação | #4 (**corrigido na v1.5**) |
| D5 | Movimentação referencia o produto pelo nome | #5 (**corrigido na v1.5**) |
| D10 | IDs por `max+1` podem ser reutilizados | #5 (**corrigido na v1.5**, junto com D5) |

D6 é citado no cartão #3 (corrigido na v1.5 junto com D2). D10 não tinha cartão próprio; a issue #5 o corrigiu junto com D5, porque o vínculo por id exige que os ids não sejam reaproveitados. D7, D8, D9 e D11 a D14 não têm cartão (o plano os deixa fora do escopo ou não os menciona).

## 3. Regras por domínio

### 3.1 Armazenamento

### R01 — Persistência em `localStorage`

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: nova chave `stocklab.demo.v15`.** Os dados ficam em `localStorage['stocklab.demo.v15']`, como JSON `{products, movements, proximoIdProduto, proximoIdMovimentacao}` (os dois contadores resolvem D10). A chave `stocklab.demo.v14` é só **lida**, uma vez, para migrar; o código **nunca** a grava nem a apaga (ela fica como cópia de segurança). A chave `stocklab.demo.v15.corrompido` recebe uma cópia literal do texto da v15 quando ele não pôde ser lido (R02).

**Regra implementada (v1.5):** os dados ficam em `localStorage['stocklab.demo.v15']`, serializados como JSON `{products, movements, proximoIdProduto, proximoIdMovimentacao}`. Constantes `KEY`, `KEY_V14` e `KEY_CORROMPIDO` em `app.js`; `persist` grava só `KEY`.

**Histórico (v1.4):** os dados ficavam em `localStorage['stocklab.demo.v14']`, como JSON `{products, movements}`. Código `app.js` L4 e L29 (v1.4).

```js
const KEY = 'stocklab.demo.v14';
const persist = () => {try {localStorage.setItem(KEY,JSON.stringify(data));}catch {notify('O navegador não conseguiu salvar os dados localmente.');}};
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-12 (e todos que o incluem: UC-04, UC-05, UC-06, UC-07, UC-10).

### R02 — Carga: usa o salvo ou recai na demonstração

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a carga valida a forma, migra a v1.4 e avisa.** A carga (`carregar`, em `app.js`) segue este fluxo: (1) se a v15 existe e passa em `validarDadosV15` (`regras.js`), usa-a, sem aviso e sem gravar; (2) se a v15 existe e é ilegível (JSON inválido ou fora do formato), copia o texto para `stocklab.demo.v15.corrompido`, abre com os dados de exemplo e mostra o aviso "Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo." (se a cópia falhar: "Os dados salvos neste navegador não puderam ser lidos. O StockLab abriu com os dados de exemplo."); a carga **não** sobrescreve a v15 ilegível, só a primeira ação do usuário grava; (3) se não há v15, mas há v1.4, `migrarV14paraV15` converte os dados (ver D5 e [modelo-de-dados.md](modelo-de-dados.md) §4.1), grava a v15 uma vez e mostra "Os dados da versão 1.4 foram atualizados para a versão 1.5." (com a contagem das movimentações sem produto, se houver); (4) se a v1.4 é ilegível, abre com os dados de exemplo, mostra "Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo." e não grava nada; (5) sem nenhuma das chaves, abre com os dados de exemplo sem gravar. Toda releitura durante o uso (`readStorage`, usada por `syncFromStorage` e pelo evento `storage`) também valida; se a v15 estiver ilegível, mantém o que está em memória.

**Regra implementada (v1.5):** a carga usa a v15 quando ela passa em `validarDadosV15`: raiz objeto; `products` com `id` inteiro > 0 único, `name` e `sku` em texto; `movements` com `id` inteiro > 0 único e `produtoId` inteiro > 0 (ou `null` com `produtoNome` e `semVinculo`). Os contadores de id são normalizados (R10). **Não** são validados preço, estoque, categoria, tipo, quantidade, observação nem data (continua Limitação: um preço fora do domínio é aceito; a #5 não saneia preços).

**Código:** `carregar`, `interpretar`, `readStorage` (`app.js`) e `validarDadosV15`, `migrarV14paraV15` (`regras.js`).

**Histórico (v1.4):** na carga, usava o objeto salvo se `products` e `movements` existissem (verificação de valor "truthy"). Se não existisse, ou se o `JSON.parse` falhasse, usava `initialData()` sem avisar o usuário. O conteúdo não tinha os tipos validados. Código `app.js` L27–L28 (v1.4).

```js
try { const saved = JSON.parse(localStorage.getItem(KEY)); data = saved?.products && saved?.movements ? saved : initialData(); }
catch { data = initialData(); }
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-12.

> [!NOTE]
> **Histórico (v1.4)**
> `app.js` L27 (v1.4): um JSON válido com `products` e `movements` de formato errado (por exemplo, texto em vez de lista) era aceito
> como estava; o erro só aparecia depois, ao renderizar (tela em branco). Dados corrompidos que não eram JSON válido caíam silenciosamente na demonstração
> e eram sobrescritos na primeira gravação. Na v1.5 (issue #5): a forma é validada, há aviso e a cópia `.corrompido`. Continua Limitação porque preço, estoque e tipo não são validados.

### R03 — A carga não grava

> [!NOTE]
> **Atualizado na v1.5 (issue #5) — D5: duas exceções controladas.** (1) A **migração** da v1.4 grava a v15 **uma única vez**, no fim da carga (`persist()` antes do `render()` final); se a gravação falhar, aparece o aviso de falha de `persist` e a migração roda de novo na próxima carga. (2) A cópia `stocklab.demo.v15.corrompido` é gravada na carga quando a v15 está ilegível (R02). Fora isso, abrir a aplicação continua só lendo: os dados de exemplo (sem nenhuma chave, v14 ilegível ou v15 ilegível) só são gravados depois da primeira ação que chama `persist()`.

**Regra implementada:** abrir a aplicação só lê, exceto a migração e a cópia `.corrompido` (nota acima). A demonstração só é gravada no `localStorage` depois da primeira ação que chama `persist()`.

**Código:** fim de `app.js` (bloco "Fim da carga (issue #5)"). Na v1.4: `app.js` L64 (a carga terminava em `render()`, sem `persist()`).

```js
render();
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-12.

### R04 — Falha ao gravar só avisa

**Regra implementada:** se `setItem` lançar erro (cota cheia, armazenamento bloqueado), `persist()` mostra um toast de erro. A alteração
permanece apenas em memória e se perde ao recarregar.

**Código:** `app.js` L29 (bloco `catch`) e, por exemplo, L50.

```js
persist();render();$('product-dialog').close();notify(id?'Produto atualizado.':'Produto cadastrado.');
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-12 e seus incluidores.

> [!NOTE]
> **Comportamento atual**
> Em todos os fluxos (`app.js` L50, L51, L53, L63) `persist()` é seguido de um `notify(...)` de sucesso. Como `notify`
> (L32) substitui o texto do mesmo elemento `#toast`, a mensagem de erro de gravação é sobrescrita imediatamente pela mensagem de sucesso,
> e o usuário praticamente não a vê. A mensagem de sucesso é exibida mesmo quando a gravação falhou.

### 3.2 Produto

### R05 — Nome e SKU obrigatórios, com limite de tamanho

> [!NOTE]
> **Atualizado no cartão 21 (issue #23).** Nome e SKU passaram a ser validados no JS por `validarProduto` (`regras.js`), chamada por `saveProduct` (`app.js`): o limite de 70 caracteres do nome e de 20 do SKU deixou de depender só do `maxlength` do HTML, o SKU é normalizado (sem espaços nas pontas e em maiúsculas) e cada erro aparece no próprio campo.

**Regra implementada (cartão 21):** `validarProduto` agrega todos os erros do formulário, no máximo um por campo, na ordem `nome`, `sku`, `categoria`, `preco`, `estoque`. Para nome e SKU:

- nome: lido com `trim()`; vazio (ou que não seja texto) gera `Informe o nome do produto.`; mais de 70 pontos de código gera `O nome do produto pode ter no máximo 70 caracteres.`. Nome repetido é aceito (o vínculo com as movimentações é por id);
- SKU: normalizado por `normalizarSku` (`trim().toUpperCase()`); vazio gera `Informe o SKU.`; mais de 20 caracteres **depois de normalizar** gera `O SKU pode ter no máximo 20 caracteres.` (por exemplo, `'ß'.repeat(11)` vira 22 caracteres); a unicidade está em R09.

Os demais campos do produto têm as mensagens `Escolha uma categoria da lista.` (R08), as de `validarPreco` (R06) e `Informe uma quantidade inteira maior ou igual a zero.` (R07).
`mostrarErrosProduto` (`app.js`) escreve cada mensagem no `#…-error` do campo (`#input-name-error`, `#input-sku-error`, `#input-category-error`, `#input-price-error`, `#input-stock-error`, em `index.html`), marca o campo com `aria-invalid="true"` e foca o primeiro campo com erro.
Se houver erro em algum campo que não seja o preço, mostra também o toast `Revise os campos do produto.`. Digitar no campo apaga o erro dele (`limparErroProduto`). O `maxlength="70"` do nome e o `maxlength="20"` do SKU continuam no HTML.

**Código:** `validarProduto` (`regras.js`); `saveProduct` e `mostrarErrosProduto` (`app.js`); `index.html` (campos do produto).

```js
const nome = typeof d.nome === 'string' ? d.nome.trim() : '';
if (!nome) erro('nome', 'Informe o nome do produto.');
else if (tamanho(nome) > PRODUTO_NOME_MAXIMO)
  erro('nome', 'O nome do produto pode ter no máximo 70 caracteres.');

const sku = normalizarSku(d.sku);
if (!sku) erro('sku', 'Informe o SKU.');
else if (tamanho(sku) > SKU_MAXIMO)
  erro('sku', 'O SKU pode ter no máximo 20 caracteres.');
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-04, UC-05.

**Histórico (até a v1.5 sem o cartão 21):** `validarCamposProduto` só exigia nome e SKU não vazios (após `trim()`); o limite de 70 e de 20 caracteres vinha apenas do `maxlength` do HTML, e o erro era só o toast `Revise os campos do produto.`. `validarCamposProduto` continua exportada, marcada como obsoleta (o formulário não a usa mais).

### R06 — Preço: maior que zero, até R$ 1.000.000,00 e com no máximo 2 casas

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2.** O preço passou a ser validado pela função pura `validarPreco` (`regras.js`), chamada por `saveProduct` (`app.js`) no cadastro **e** na edição.
> Ordem das verificações (a primeira que falha vence): número finito maior que zero (`Informe um preço maior que zero.`); até R$ 1.000.000,00, inclusive (`Informe um preço de até R$ 1.000.000,00.`);
> no máximo 2 casas decimais (`Informe o preço com no máximo 2 casas decimais.`). Não há coerção de tipo e valores com mais de 2 casas são **recusados**, não arredondados (ver D2). O erro aparece no próprio campo (`#input-price-error`).

**Regra implementada (v1.5):** o preço precisa ser um número finito maior que zero, de no máximo R$ 1.000.000,00 e com no máximo 2 casas decimais. O campo vazio ou não numérico cai na primeira mensagem.
O HTML do preço usa `min="0.01" max="1000000" step="0.01"` apenas como dica (o formulário tem `novalidate`); a regra efetiva é a do JS.

**Código:** `validarPreco` (`regras.js`), usada em `saveProduct` (`app.js`).

```js
const preco = validarPreco(precoBruto === '' ? NaN : Number(precoBruto));
if (!preco.ok) showPriceError(preco.erro);
```

**Status:** Correto (v1.5). **Defeito relacionado:** D2. **UC afetado:** UC-04, UC-05.

**Histórico (v1.4):** o preço precisava ser um número finito. O HTML exigia `min="0" step="0.01" required` (`index.html` L51), mas o JS
não repetia o limite inferior: zero ou negativo passavam se o HTML fosse contornado (por exemplo, pelo DevTools). Código (`app.js` L50): `price=Number($('input-price').value) ... !Number.isFinite(price)`. Status na v1.4: Limitação.

### R07 — Estoque: inteiro maior ou igual a zero

**Regra implementada:** o estoque precisa ser inteiro e não negativo. O HTML também usa `min="0" step="1" required` (`index.html` L51).

**Código:** `app.js` L50.

```js
!Number.isInteger(stock)||stock<0
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-04, UC-05.

### R08 — Categoria vem da lista `CATEGORIAS`

> [!NOTE]
> **Corrigido no cartão 21 (issue #23).** A lista de categorias passou a existir uma única vez, em `regras.js`, e o JS passou a validar a escolha.

**Regra implementada (cartão 21):** `CATEGORIAS` (`regras.js`) é a lista única (Informática, Escritório, Acessórios). `preencherCategorias` (`app.js`, chamada no início de `ligarEventosPainel`) preenche `#category-filter` e `#input-category` a partir dela: o `<select id="input-category">` do `index.html` vem vazio e o HTML não tem mais cópias das opções.
`validarProduto` recusa categoria fora da lista (comparação exata, sem `trim`, sensível a maiúsculas) com `Escolha uma categoria da lista.`. Ao abrir um novo cadastro, `openProduct` usa `CATEGORIAS[0]` (Informática). Na edição de um produto cuja categoria não está na lista, o select abre **sem seleção** e salvar pede uma categoria.

**Código:** `CATEGORIAS` e `validarProduto` (`regras.js`); `preencherCategorias` e `openProduct` (`app.js`).

```js
const CATEGORIAS = Object.freeze(['Informática', 'Escritório', 'Acessórios']);
// em validarProduto:
const categoria = CATEGORIAS.includes(d.categoria) ? d.categoria : '';
if (!categoria) erro('categoria', 'Escolha uma categoria da lista.');
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-03, UC-04, UC-05.

**Histórico (até a v1.5 sem o cartão 21):** a categoria era o valor do select `#input-category`, com as opções escritas no `index.html` (e uma segunda lista no filtro `#category-filter`); o padrão era "Informática" e o JS não validava se a categoria pertencia à lista. Status na época: Limitação.

### R09 — SKU único (comparação normalizada)

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8.** O cadastro e a edição passaram a recusar SKU repetido, com o erro no próprio campo (`#input-sku-error`).

**Regra implementada (cartão 21):** no cadastro e na edição o SKU não pode repetir o de outro produto. A comparação normaliza os dois lados (`normalizarSku`: sem espaços nas pontas e sem diferenciar maiúsculas) e, na edição, ignora o próprio produto (`p.id !== idAtual`, igualdade estrita). A mensagem é `SKU <SKU normalizado> já cadastrado.`.
A verificação é feita sobre o que está gravado: `saveProduct` chama `syncFromStorage` antes de `validarProduto`, para achar também o SKU cadastrado em outra aba. O SKU é gravado em maiúsculas e sem espaços nas pontas a cada cadastro ou edição.

**Ressalva:** a carga **não** exige a unicidade. Dados antigos com SKU repetido abrem normalmente e nada é apagado; `atualizarAvisoSku` (`app.js`), chamada a cada desenho do painel, usa `skusDuplicados` (`regras.js`) e mostra no `#sku-alert` (`index.html`) "Há produtos com o mesmo SKU: INF-101 (2), …. Edite um deles para corrigir.". O aviso some quando o conflito é resolvido editando um dos produtos.

**Código:** `validarProduto` (`regras.js`), no trecho da unicidade.

```js
else if (
  lista.some(
    (p) => ehObjeto(p) && p.id !== idAtual && normalizarSku(p.sku) === sku,
  )
)
  erro('sku', `SKU ${sku} já cadastrado.`);
```

**Status:** Correto (com ressalva: a carga só avisa). **Defeito relacionado:** D8 (corrigido no cartão 21). **UC afetado:** UC-04, UC-05.

**Histórico (até a v1.5 sem o cartão 21):** não existia verificação de duplicidade; dois produtos podiam ter o mesmo SKU. Status na época: Ausente.

### R10 — Novo id é o maior id atual mais 1

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: ids nunca reaproveitados.** O objeto salvo guarda dois contadores, `proximoIdProduto` e `proximoIdMovimentacao`. Novo produto: `id = data.proximoIdProduto` e o contador sobe 1; nova movimentação: idem. Excluir não decrementa nada. Na carga, `validarDadosV15` aplica um piso: `proximoIdProduto = max(gravado válido, maior id de produto + 1, maior produtoId das movimentações + 1)` e `proximoIdMovimentacao = max(gravado válido, maior id de movimentação + 1)`; um contador ausente, inválido ou **menor** que o usado nunca vence.

**Regra implementada (v1.5):** `saveProduct` e `saveMovement` usam os contadores; "Restaurar dados" volta os contadores a 9 e 4 junto com os dados de exemplo.

**Código:** `saveProduct`, `saveMovement` (`app.js`) e `validarDadosV15` (`regras.js`).

**Histórico (v1.4):** produtos (L50) e movimentações (L53) recebiam `max(id) + 1`; lista vazia gerava id 1. Código `app.js` L50 e L53 (v1.4).

```js
id:Math.max(0,...data.products.map(p=>p.id))+1
id:Math.max(0,...data.movements.map(m=>m.id))+1
```

**Status:** Correto (v1.5). **Defeito relacionado:** D10 (corrigido). **UC afetado:** UC-04, UC-07.

### R11 — Edição grava todos os campos, inclusive o preço

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2.** Em `saveProduct` (`app.js`), a edição passou a atribuir também `p.price = preco.preco` (valor já validado por `validarPreco`). Se o produto não existe mais, nada é gravado e o diálogo mostra o alerta "Produto não encontrado" (D6).

**Regra implementada (v1.5):** na edição, o código atualiza nome, SKU, categoria, **preço** e estoque do produto encontrado após sincronizar com o armazenamento. A mensagem "Produto atualizado." só aparece depois de `persist()` retornar `true`.

**Código:** `saveProduct` (`app.js`).

```js
p.name = name;
p.sku = sku;
p.category = category;
p.price = preco.preco;
p.stock = stock;
```

**Status:** Correto (v1.5). **Defeito relacionado:** D2, D6. **UC afetado:** UC-05.

**Histórico (v1.4):** na edição, o código atualizava nome, SKU, categoria e estoque. O preço era lido e validado, mas não era copiado para o produto. Status na v1.4: Defeituoso.

```js
if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}
```

> [!WARNING]
> **Histórico (v1.4) — D2: Edição não grava o preço**
> `app.js` L50: `if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}` — não havia `p.price=price`.
> Efeito: o usuário alterava o preço, via "Produto atualizado." e o valor antigo permanecia. Corrigido na v1.5, cartão #3.

### R12 — Exclusão com confirmação; movimentações mantidas no histórico como "Produto removido"

> [!NOTE]
> **Corrigido na v1.5 (issue #4) — D4: a exclusão agora pede confirmação.** "Excluir" abre o diálogo `#remove-dialog` (`removeProduct`, em `app.js`); só "Excluir produto" / "Excluir mesmo assim" (`confirmRemoveProduct`) apaga. As movimentações continuam não sendo alteradas.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: o histórico vincula pelo id.** O aviso do diálogo passou a dizer o que acontece de fato: singular "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." e plural "Este produto tem N movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido"." (texto do protótipo). `contarMovimentacoes` agora conta por `m.produtoId === produto.id`. Depois de excluído, o histórico e o painel mostram o chip neutro "Produto removido" com o detalhe "id N".

**Regra implementada (v1.5):** clicar em "Excluir" abre a confirmação "Excluir produto?" com a descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.". Se o produto tem movimentações, o diálogo mostra um aviso âmbar com a contagem e o botão passa a "Excluir mesmo assim". Ao abrir e ao confirmar, o código sincroniza com o armazenamento (`syncFromStorage`) antes de decidir; se o produto não existe mais, mostra "Produto não encontrado" e não grava nada. A mensagem "Produto excluído." só aparece depois de `persist()` retornar `true`; se a gravação falhar, o produto volta à lista (rollback em memória). As movimentações não são alteradas (continuam com o `produtoId`) e passam a aparecer no histórico como "Produto removido", com o id.

**Código:** `removeProduct`, `confirmRemoveProduct`, `restoreRemoveFocus` (`app.js`) e `contarMovimentacoes` (`regras.js`).

**Status:** Correto (v1.5). **Defeito relacionado:** D4 (corrigido), D5 (corrigido). **UC afetado:** UC-06.

> [!NOTE]
> **Histórico (até a issue #4): limitação da contagem por nome.** `contarMovimentacoes(movimentos, produto)` contava as movimentações com `m.product === produto.name` (igualdade exata). Logo: (a) dois produtos com o mesmo nome mostravam a mesma contagem; (b) um produto renomeado contava 0 para as movimentações gravadas com o nome antigo; (c) um produto novo com o nome de um excluído "herdava" o histórico dele. O aviso da #4 dizia que a movimentação continuaria "com o nome do produto". Tudo isso foi resolvido na #5 (D5 e D10). Detalhes e textos literais em D4 e D5.

**Histórico (v1.4):** clicar em "Excluir" removia o produto na hora, persistia e re-renderizava. As movimentações não eram alteradas. Código `app.js` L51 e L59 (v1.4). Status na v1.4: Defeituoso.

```js
function removeProduct(id){data.products=data.products.filter(p=>p.id!==id);persist();render();notify('Produto excluído.');}
```

> [!WARNING]
> **Histórico (v1.4) — D4: Exclusão de produto sem confirmação**
> `app.js` L51 e L59: `removeProduct(Number(remove.dataset.remove))` era chamado direto no clique, sem `confirm` nem diálogo.
> Efeito: um clique acidental apagava o produto de forma irreversível. Corrigido na v1.5, cartão #4.

### 3.3 Movimentação

O diagrama resume as decisões de `saveMovement` (v1.4 L53) e, desde a v1.5, de `aplicarMovimentacao` (`regras.js`), na ordem em que são avaliadas.

```mermaid
flowchart TD
    A["Envio do formulario de movimentacao"] --> B{"aplicarMovimentacao: produto valido, tipo entrada ou saida, quantidade inteira maior que zero"}
    B -->|"Nao"| E1["Erro: mensagem sob Quantidade (ou toast para produto e tipo). Dialogo aberto, nada gravado"]
    B -->|"Sim"| C{"Tipo e saida e quantidade maior que o saldo"}
    C -->|"Sim"| E2["Erro sob Quantidade: Saida de X un. maior que o saldo atual. Dialogo aberto, nada gravado"]
    C -->|"Nao"| D{"Tipo e entrada"}
    D -->|"Sim"| F["Soma a quantidade ao estoque"]
    D -->|"Nao"| G["Subtrai a quantidade do estoque"]
    F --> H["Acrescenta movimentacao com nome do produto e data ISO UTC"]
    G --> H
    H --> I["persist, render, fecha dialogo, toast de sucesso"]
```

### R13 — Só abre movimentação com produto cadastrado

**Regra implementada:** o diálogo de movimentação só abre se existir ao menos um produto.

**Código:** `app.js` L52.

```js
if(!data.products.length){notify('Cadastre um produto antes de movimentar.');return;}
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R14 — Produto existente e quantidade inteira maior ou igual a 1

**Regra implementada:** a movimentação exige que o produto escolhido exista e que a quantidade seja inteira e maior ou igual a 1.
O HTML também usa `min="1" step="1" required` (`index.html` L52).

**v1.5 (issue #1):** a validação passou para `aplicarMovimentacao` (`regras.js`), que recusa quantidade que não seja número inteiro seguro maior que zero, com a mensagem `Informe uma quantidade inteira maior que zero.` exibida sob o campo Quantidade. O `#movement-form` agora tem `novalidate`, então 0, negativo, decimal e vazio chegam ao JS e recebem essa mensagem em qualquer navegador. O texto e o código abaixo são da v1.4.

**Código (v1.4):** `app.js` L53.

```js
if(!p||!Number.isInteger(quantity)||quantity<1){notify('Verifique os dados da movimentação.');return;}
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R15 — Saída maior que o estoque é bloqueada

**Regra implementada:** se o tipo for `saida` e a quantidade for maior que o estoque registrado do produto, a operação é recusada e o diálogo continua aberto.

**Código:** `app.js` L53.

```js
if(type==='saida'&&quantity>p.stock){notify('A quantidade solicitada supera o estoque disponível.');return;}
```

**Status:** Correto (v1.5: agora efetiva, porque a saída reduz o saldo, R17).
**Defeito relacionado:** D1 (corrigido). **UC afetado:** UC-07.

**v1.5 (issue #1):** a checagem passou para `aplicarMovimentacao` (`regras.js`) e a mensagem agora é específica e aparece sob o campo Quantidade:
`Saída de X un. maior que o saldo atual (Y un.) de <produto>.` (ex.: `Saída de 7 un. maior que o saldo atual (6 un.) de Mouse sem fio Pro.`). O diálogo continua aberto e nada é gravado. A mensagem antiga (`A quantidade solicitada supera o estoque disponível.`) foi removida.

### R16 — Entrada soma ao estoque

**Regra implementada:** em movimentação de entrada, a quantidade é somada a `p.stock`.

**Código:** `app.js` L53.

```js
if(type==='entrada')p.stock+=quantity;
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R17 — Saída subtrai do estoque

**Regra implementada (v1.5):** em movimentação de saída, a quantidade é subtraída de `p.stock` (`p.stock = result.estoque`, com `result` vindo de `aplicarMovimentacao`). Na v1.4 não existia ramo para `saida`: o registro entrava no histórico e o saldo ficava igual.

**Código:** `regras.js` (`aplicarMovimentacao`) e `saveMovement` em `app.js`.

**Status:** Correto (v1.5). **Defeito relacionado:** D1 (corrigido). **UC afetado:** UC-07.

> [!NOTE]
> **Corrigido na v1.5 (issue #1) — D1: Saída não reduzia o estoque**
> Histórico do defeito na v1.4: `app.js` L53 só tinha `if(type==='entrada')p.stock+=quantity;`, sem ramo para `saida`; unidades e alertas ficavam acima do real e o bloqueio de R15 não funcionava na prática.
> Ver a seção D1 do catálogo, com a correção e os testes.

### R18 — A movimentação guarda o id do produto

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a movimentação guarda o `produtoId`.** `saveMovement` grava `{ id: data.proximoIdMovimentacao, produtoId: p.id, type, quantity, note, date }` (o campo `product` deixou de existir) e incrementa o contador. O nome mostrado no painel e no histórico vem **sempre** do produto atual, achado pelo id (`produtoDaMovimentacao`, em `regras.js`): renomear reflete no histórico; produto excluído aparece como "Produto removido".

**Regra implementada (v1.5):** o registro grava `produtoId: p.id` (inteiro) e `date: new Date().toISOString()` (UTC, com sufixo `Z`). Os nomes `type`, `quantity`, `note` e `date` foram mantidos em inglês (a issue sugere `tipo`, `quantidade`, `observacao`, `data`; desvio registrado no PR).

**Código:** `saveMovement` (`app.js`).

**Histórico (v1.4):** o registro gravava `product: p.name` (texto) e `date: new Date().toISOString()`. Código `app.js` L53 (v1.4).

```js
data.movements.push({id:Math.max(0,...data.movements.map(m=>m.id))+1,product:p.name,type,quantity,note,date:new Date().toISOString()});
```

**Status:** Correto (v1.5). **Defeito relacionado:** D5 (corrigido). **UC afetado:** UC-07, UC-08, UC-05, UC-06.

> [!WARNING]
> **Histórico (v1.4) — D5: Movimentação referencia o produto pelo nome**
> `app.js` L53: `product:p.name` — o vínculo era um texto, não o id; renomear (L50) ou excluir (L51) não atualizava o histórico.
> Efeito: histórico desatualizado, órfão ou confundido entre produtos de mesmo nome. Corrigido na v1.5, cartão #5.

### R19 — Tipo de movimentação não é validado no JS

**Regra implementada:** o JS aceita qualquer texto em `type`. Só `entrada` soma ao estoque; qualquer outro valor é gravado sem alterar o saldo.
O HTML só oferece `entrada` e `saida` (`index.html` L52).

**Código:** `app.js` L53.

```js
type=$('move-type').value
```

**Status:** Limitação. **Defeito relacionado:** D7. **UC afetado:** UC-07, UC-08, UC-01.

### 3.4 Indicadores e situação

A situação do produto é função do estoque (`status`, `app.js` L34).

```mermaid
flowchart LR
    S["Estoque do produto"] --> Z{"igual a 0"}
    Z -->|"Sim"| ZERO["Sem estoque - classe zero"]
    Z -->|"Nao"| L{"menor que 5"}
    L -->|"Sim"| LOW["Estoque baixo - classe low"]
    L -->|"Nao"| GOOD["Disponivel - classe good"]
```

### R20 — Situação do produto

**Regra implementada:** estoque 0 vira "Sem estoque" (`zero`); estoque menor que 5 vira "Estoque baixo" (`low`); caso contrário "Disponível" (`good`).
O limite 5 é um literal repetido em três lugares (L34, L39, L40).

**Código:** `app.js` L34.

```js
const status = p => p.stock===0 ? ['Sem estoque','zero'] : p.stock<5 ? ['Estoque baixo','low'] : ['Disponível','good'];
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-03 (coluna Situação), UC-01.

### R21 — Alertas de estoque

**Regra implementada:** o indicador de alertas e a lista "Estoque em atenção" contam os produtos com estoque menor que 5, inclusive os zerados.
A lista é ordenada por estoque crescente.

**Código:** `app.js` L39–L41.

```js
$('metric-alerts').textContent=number(data.products.filter(p=>p.stock<5).length);
const low=data.products.filter(p=>p.stock<5).sort((a,b)=>a.stock-b.stock);
```

**Status:** Correto. **Defeito relacionado:** nenhum (mas depende de D1 para refletir saídas). **UC afetado:** UC-01.

### R22 — "Valor em estoque" soma preço × quantidade

**Regra implementada (v1.5):** o indicador mostra a soma de `price × stock` de todos os produtos, calculada em centavos inteiros por `calcularValorEmEstoque(data.products)` (`regras.js`) e formatada por `money()`.
Itens inválidos (`price` não finito ou negativo, `stock` que não seja inteiro seguro ≥ 0, qualquer valor que não seja número — inclusive strings numéricas — e elementos que não sejam objetos) são ignorados, sem coerção de tipo; lista vazia ou entrada que não seja array vale R$ 0,00. A legenda do card é "Soma de preço × quantidade em estoque.".

**Código (v1.5):** `render` em `app.js` (linha do `metric-value`) e `calcularValorEmEstoque` em `regras.js`.

```js
$('metric-value').textContent = money(calcularValorEmEstoque(data.products));
```

**Status:** Correto (v1.5). **Defeito relacionado:** D3 (corrigido). **UC afetado:** UC-01.

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade**
> Com a demonstração, o card mostra R$ 25.072,00 (antes: R$ 4.382,10). Cobertura: `test/unit/regras.test.js` (V1–V16) e `test/e2e/valor.e2e.test.js` (EV1–EV13).

**Histórico (v1.4):**

- **Regra implementada:** o indicador somava `price` de cada produto, sem multiplicar por `stock`.
- **Código:** `app.js` L38.

```js
$('metric-value').textContent=money(data.products.reduce((sum,p)=>sum+p.price,0));
```

- **Status:** Defeituoso. **Defeito relacionado:** D3.

### R23 — Painel mostra as 4 movimentações mais recentes

**Regra implementada:** o painel copia a lista, inverte a ordem de inserção e mantém as 4 primeiras. A ordem é a de inserção, não a ordenação por data.

**Código:** `app.js` L42.

```js
const latest=[...data.movements].reverse().slice(0,4);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-01.

### 3.5 Consulta e exportação

### R24 — Busca por texto e categoria

**Regra implementada:** a busca é substring (`includes`) em nome OU SKU, combinada (E) com a categoria escolhida. O texto da busca passa por `trim()`, mas a
comparação é sensível a maiúsculas e a acentos.

**Código:** `app.js` L46.

```js
return data.products.filter(p=>(!cat||p.category===cat)&&(!query||p.name.includes(query)||p.sku.includes(query)));
```

**Status:** Limitação. **Defeito relacionado:** D9. **UC afetado:** UC-03, UC-09.

### R25 — Filtros afetam só a tabela e o CSV

**Regra implementada:** os filtros alimentam `renderProducts` (L47) e `exportCsv` (L54). As métricas e os alertas do painel (L36–L41) usam `data.products` inteiro e não mudam.

**Código:** `app.js` L47, L54 e L60.

```js
$('search-input').addEventListener('input',renderProducts);$('category-filter').addEventListener('change',renderProducts);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-03, UC-09, UC-01.

### R26 — Exportação CSV

**Regra implementada:** exporta os produtos filtrados com as colunas Código, Nome, Categoria, Preço, Estoque. Separador `;`, quebra de linha CRLF,
BOM UTF-8 no início, todas as células entre aspas (aspas internas duplicadas). Nome do arquivo `stocklab-produtos.csv`.

**Código:** `app.js` L54.

```js
const header=['Código','Nome','Categoria','Preço','Estoque'];const lines=filtered().map(p=>[p.sku,p.name,p.category,p.price,p.stock]);
const csv=[header,...lines].map(a=>a.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(';')).join('\r\n');
const blob=new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8'});
```

**Status:** Correto, com a limitação do formato do preço (D12). **Defeito relacionado:** D12. **UC afetado:** UC-09.

### 3.6 Sistema e interface

### R27 — Restaurar a demonstração exige confirmação

**Regra implementada:** pede `confirm`; se aceito, recria `initialData()`, grava, limpa busca e categoria, re-renderiza e avisa. Não troca de aba.

**Código:** `app.js` L63.

```js
if(confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')){data=initialData();persist();$('search-input').value='';$('category-filter').value='';render();notify('Dados da demonstração restaurados.');}
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-10.

### R28 — Escape de texto do usuário

**Regra implementada:** textos de produto e movimentação inseridos via `innerHTML` passam por `escape` (troca `& < > " '` por entidades), o que impede injeção de HTML.
O `escape` é definido em L25 e usado em L41, L43, L47, L48 e L52.

**Código:** `app.js` L25.

```js
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-03, UC-07, UC-08.

### R29 — Duração do toast

**Regra implementada:** o toast some após 3500 ms; uma nova mensagem cancela o temporizador anterior e reinicia a contagem.

**Código:** `app.js` L32.

```js
clearTimeout(notificationTimer); notificationTimer=setTimeout(()=>el.classList.remove('visible'),3500);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** todos que exibem mensagem.

## 4. Catálogo de defeitos

Os cenários abaixo partem dos dados de demonstração (`app.js` L5–L21) e foram derivados da leitura do código, não de execução.

### D1 — Saída não reduz o estoque (corrigido na v1.5, issue #1)

**Histórico (v1.4):**

- **Onde:** `app.js` L53. **Gravidade:** Alta. **Plano v1.5:** cartão #1.
- **Código:**

```js
if(type==='saida'&&quantity>p.stock){notify('A quantidade solicitada supera o estoque disponível.');return;}if(type==='entrada')p.stock+=quantity;
```

- **Comportamento atual:** o registro de saída entra no histórico, mas `p.stock` só é alterado no ramo `entrada`.
- **Cenário de reprodução:**
  1. Abra Movimentações e clique em "Registrar movimentação".
  2. Escolha "Mouse sem fio Pro · ACE-202" (estoque 3), tipo "Saída", quantidade 2, e registre.
  3. Em Produtos, o Mouse continua com estoque 3 e situação "Estoque baixo".
  4. Repita quantas vezes quiser: a verificação `quantity>p.stock` compara sempre com 3, então saídas de 2 nunca são bloqueadas.
- **Efeito:** saldo, indicador de unidades (`app.js` L37), alertas (L39–L41) e a situação (L34) ficam acima do real; o bloqueio de R15 só age para quantidades maiores que o saldo original.

**Correção (v1.5, issue #1):**

- `regras.js` expõe a função pura `aplicarMovimentacao(produto, tipo, quantidade)`, que não altera o produto e valida na ordem produto, tipo, quantidade, saldo. Retorna `{ ok: true, estoque }` no sucesso (entrada soma, saída subtrai) ou `{ ok: false, estoque, campo, erro }`.
- Mensagens: `Selecione um produto válido.`, `Tipo de operação inválido.`, `Informe uma quantidade inteira maior que zero.` e `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`. Quantidade aceita: número inteiro seguro maior que zero (texto não é aceito; a interface converte com `Number`).
- `saveMovement` grava `p.stock = result.estoque` só quando `ok`; em erro o diálogo permanece aberto e nada é gravado. O diálogo mostra a prévia `Saldo atual: X un. · Após a saída: Y un.` e o erro sob Quantidade (`#move-quantity-error`).
- **Decisão registrada:** o saldo nunca fica negativo (saída maior que o saldo é bloqueada). A pergunta ao cliente ("a saída pode deixar o saldo negativo?") continua pendente; o padrão adotado é não.
- **Testes:** `test/unit/regras.test.js` (regra pura, `npm run test:unit`) e `test/e2e/movimentacao.e2e.test.js` (T1.1 a T1.6 no navegador, `npm run test:e2e`).
- **Atenção:** saldos já gravados no navegador pela v1.4 (chave `stocklab.demo.v14`) podem estar inflados. Na v1.5 (issue #5) a migração copia esses saldos como estão (não os corrige) e mantém a chave v14; o usuário deve conferir os saldos com a contagem física e corrigi-los pela edição do produto (ver `LEIA-ME.txt`, seção "ATENCAO AO ATUALIZAR DA VERSAO 1.4", e `CHANGELOG.md`).

### D2 — Edição não grava o preço (corrigido na v1.5, issue #3)

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2.** A edição de produto grava o preço, recusa preço inválido com erro no campo e só mostra "Produto atualizado." depois de gravar. Ver "Correção (v1.5, issue #3)" abaixo.

**Histórico (v1.4):**

- **Onde:** `app.js` L50. **Gravidade:** Alta. **Plano v1.5:** cartão #3.
- **Código:**

```js
if(id){const p=data.products.find(x=>x.id===id);if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}}
```

- **Comportamento atual:** o campo `#input-price` é preenchido na abertura (L49) e validado como número finito (L50), mas o valor não é copiado para o produto.
- **Cenário de reprodução:**
  1. Em Produtos, clique em "Editar" no "Mouse sem fio Pro" (preço R$ 89,90).
  2. Mude o preço para 99,90 e clique em "Salvar produto".
  3. Aparece o toast "Produto atualizado." e a tabela continua mostrando R$ 89,90.
- **Efeito:** edição de preço é perdida em silêncio; o painel (R22) e o CSV também seguem com o preço antigo.

**Correção (v1.5, issue #3):**

- `regras.js` expõe a função pura `validarPreco(preco)`, sem coerção de tipo, que retorna `{ ok: true, preco }` ou `{ ok: false, campo: 'preco', erro }`. Mensagens, na ordem de verificação: `Informe um preço maior que zero.` (vazio, não numérico, zero ou negativo), `Informe um preço de até R$ 1.000.000,00.` e `Informe o preço com no máximo 2 casas decimais.`.
- Fluxo de `saveProduct` (`app.js`): (1) lê os campos, converte campo vazio de preço e de quantidade em `NaN` e valida o preço com `validarPreco`; (2) se o preço for inválido, mostra o erro no campo (`#input-price-error`, `aria-invalid`, foco no campo, botão "Salvar produto" desabilitado até o usuário digitar de novo) e, se nome, SKU ou quantidade forem inválidos, mostra o toast `Revise os campos do produto.`; em qualquer erro nada é sincronizado nem gravado e o diálogo continua aberto;
  (3) `syncFromStorage()` relê o armazenamento antes de decidir; (4) edição: atribui nome, SKU, categoria, **preço** e estoque (ou, se o produto não existe, vai para D6); cadastro: o `id` é calculado sobre os dados sincronizados; (5) `persist()` agora retorna `true`/`false`; (6) o toast de sucesso (`Produto atualizado.` ou `Produto cadastrado.`) só aparece se a gravação deu certo. Se o navegador não conseguir gravar, fica só o aviso de `persist` ("O navegador não conseguiu salvar os dados localmente.").
- **Decisão registrada: recusar mais de 2 casas, não arredondar.** (a) É a mesma regra que o `step="0.01"` nativo já impunha; com `novalidate`, a recusa passa ao JS. (b) Arredondar seria perda silenciosa de dado, justamente o defeito desta issue. (c) Contrato com `calcularValorEmEstoque`, que usa `Math.round(price * 100)`: com todo preço gravado exato em centavos, essa conta é identidade, e tabela, card e CSV mostram o mesmo número.
- **Teto de R$ 1.000.000,00 (inclusivo):** 1e8 centavos, bem abaixo do maior inteiro seguro; é uma constante interna (`PRECO_MAXIMO`) e fica registrada como decisão a confirmar com o cliente.
- O CSV continua exportando o valor bruto (D12); o card "Valor em estoque" (D3) passa a refletir a edição do preço.
- Dados antigos já gravados com preço fora do domínio (zero, 3 casas ou acima do teto) continuam sendo exibidos como antes; ao editar o produto, o usuário precisa informar um preço válido. A issue #5 **não** sanea preços: a migração copia os produtos como estão (pendência).
- **Testes:** `test/unit/regras.test.js` (P1–P9, U20) e `test/e2e/produto.e2e.test.js` (EP1–EP17).

### D3 — "Valor em estoque" soma só os preços unitários (corrigido na v1.5, issue #2)

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3.** O card passou a mostrar Σ preço × quantidade (R$ 25.072,00 na demonstração), calculado por `calcularValorEmEstoque` (`regras.js`) em centavos inteiros, e a legenda agora é "Soma de preço × quantidade em estoque.".
> A issue #2 cita "D2" por engano; o defeito do indicador é D3 (D2 = edição não grava o preço, issue #3).

**Histórico (v1.4):**

- **Onde:** `app.js` L38. **Gravidade:** Alta. **Plano v1.5:** cartão #2.
- **Código:**

```js
$('metric-value').textContent=money(data.products.reduce((sum,p)=>sum+p.price,0));
```

- **Comportamento atual:** soma `price` de cada produto, sem multiplicar por `stock`.
- **Cenário de reprodução:** abra a Visão geral com a demonstração: o card mostra R$ 4.382,10. A conta preço × estoque dá R$ 25.072,00:

| Produto | Preço (R$) | Estoque | Preço × estoque (R$) |
|---|---|---|---|
| Notebook Slim 14 | 2.899,90 | 7 | 20.299,30 |
| Mouse sem fio Pro | 89,90 | 3 | 269,70 |
| Teclado compacto | 159,90 | 12 | 1.918,80 |
| Caderno executivo A5 | 27,50 | 4 | 110,00 |
| Monitor LED 24 | 829,00 | 2 | 1.658,00 |
| Caneta gel azul | 7,90 | 28 | 221,20 |
| Hub USB-C | 119,00 | 5 | 595,00 |
| Webcam Full HD | 249,00 | 0 | 0,00 |
| **Soma dos preços (exibido)** | **4.382,10** | | |
| **Soma de preço × estoque** | | **61 unidades** | **25.072,00** |

- **Efeito:** o valor exibido não muda ao entrar ou sair estoque e subestima o patrimônio da demonstração em cerca de 83%.

**Correção (v1.5):** `calcularValorEmEstoque(produtos)` soma `Math.round(price * 100) * stock` em centavos inteiros e divide por 100 no fim (sem erro de ponto flutuante), ignorando itens inválidos. `render` usa `money(calcularValorEmEstoque(data.products))`.
**Testes:** `test/unit/regras.test.js` (V1–V16, U20) e `test/e2e/valor.e2e.test.js` (EV1–EV13). Pendência relacionada: editar só o preço ainda não altera o card, porque a edição não grava o preço (D2, issue #3) (resolvida na v1.5 pela issue #3).

### D4 — Exclusão de produto sem confirmação (corrigido na v1.5, issue #4)

> [!NOTE]
> **Corrigido na v1.5 (issue #4) — D4.** "Excluir" não apaga mais na hora: abre o diálogo de confirmação `#remove-dialog`.

**Correção (v1.5, issue #4):**

- **Diálogo** (`role="alertdialog"`): título "Excluir produto?"; descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita."; botões "Cancelar" e "Excluir produto" (vermelho, destrutivo). Nome e SKU entram por `textContent` (nunca `innerHTML`).
- **Produto com movimentações:** aviso âmbar; o botão passa a "Excluir mesmo assim". Sem movimentações, não há aviso. Texto original da #4 (histórico): "Este produto tem 1 movimentação registrada. Ela continuará no histórico de movimentações, com o nome do produto." / "Este produto tem N movimentações registradas. Elas continuarão no histórico de movimentações, com o nome do produto." **Texto atual (v1.5, issue #5):** "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." / "Este produto tem N movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido"."
- **Sincronização:** `syncFromStorage()` ao abrir e ao confirmar, antes de decidir. Os dados gravados por outra aba não são sobrescritos.
- **Produto não encontrado** (excluído em outra aba, ao abrir ou ao confirmar): alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." com só o botão "Fechar"; nada é gravado e não aparece "Produto excluído.".
- **Gravação:** `persist()` é checado; se falhar, o produto volta à lista (rollback em memória), o aviso de falha de `persist` fica e não há "Produto excluído.".
- **Foco e teclado:** o foco inicial vai para "Cancelar" (o botão seguro); Esc cancela sem excluir; ao fechar (`restoreRemoveFocus`), o foco volta ao "Excluir" da mesma linha, ou ao da linha que ocupou o lugar dela, ou ao campo de busca se não restar linha.
- **Contagem** (`contarMovimentacoes`, `regras.js`): até a #4, por nome (`m.product === produto.name`), com 3 limitações (nome repetido, produto renomeado e produto novo que herda o histórico). **Desde a #5, por id** (`m.produtoId === produto.id`, igualdade estrita), sem essas limitações; movimentações migradas sem vínculo (`produtoId: null`) não contam para nenhum produto.
- **Nota para a issue #5 (feita na v1.5, issue #5):** a 2ª frase do aviso foi trocada pelo texto do protótipo, o critério de `contarMovimentacoes` passou a ser o id e os testes EX4, EX5, C4 e C5 foram atualizados.
- **Pergunta ao cliente (aberta):** excluir ou inativar produto que tem histórico? Se o cliente quiser inativar (`ativo: false`), vira nova demanda; a #4 entrega só a confirmação.
- **Testes:** `test/unit/regras.test.js` (C1–C9, U20) e `test/e2e/exclusao.e2e.test.js` (EX1–EX18); EV4, EV7 e EP8 foram adaptados ao diálogo. Na #5, EX3, EX4, EX9 e os textos do aviso (EX4, EX5) foram adaptados (ver D5).

**Histórico (v1.4):**

- **Onde:** `app.js` L51 e L59. **Gravidade:** Média. **Plano v1.5:** cartão #4.
- **Código:**

```js
if(remove)removeProduct(Number(remove.dataset.remove));
```

- **Comportamento atual:** o clique em "Excluir" chama `removeProduct` diretamente.
- **Cenário de reprodução:** em Produtos, clique em "Excluir" em qualquer linha: o produto some na hora, com o toast "Produto excluído.". A única forma de recuperá-lo
  é "Restaurar dados" (R27), que apaga também todas as outras alterações feitas no navegador.
- **Efeito:** perda acidental de dados, sem desfazer.

### D5 — Movimentação referencia o produto pelo nome (corrigido na v1.5, issue #5)

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5.** A movimentação guarda `produtoId`; o histórico resolve o nome pelo id; os dados da v1.4 são migrados para a chave `stocklab.demo.v15`.

**Correção (v1.5, issue #5):**

- **Modelo da movimentação:** `{ id, produtoId, type, quantity, note, date }`; o campo `product` deixou de existir. `produtoId` é inteiro seguro > 0, ou `null` só em movimentação migrada que não pôde ser ligada a um produto; nesse caso ela também guarda `produtoNome` (o nome gravado na v1.4) e `semVinculo` (`'nome-inexistente'` ou `'nome-repetido'`). **Sem snapshot do nome** nas movimentações novas: o protótipo mostra só o chip e o id, e guardar o nome reabriria a confusão "nome antigo × nome atual". **Sem `saldoApos`** (a issue o sugere): adiado por YAGNI (a #13 usa a soma das saídas por produto; a migração não teria como preenchê-lo de forma verdadeira para a v1.4; acrescentar um campo opcional depois é aditivo). **Nomes físicos mantidos:** `type`, `quantity`, `note` e `date` ficaram em inglês, em vez de `tipo`, `quantidade`, `observacao` e `data` da issue (simetria com `products`, menor superfície de mudança no cartão de maior risco); os campos novos seguem o vocabulário em português. Os dois desvios foram registrados no PR para decisão do PO.
- **Exibição pelo id** (`produtoDaMovimentacao`, `regras.js`, usada em `render` e `renderMovements`): produto existe: o **nome atual** (renomear reflete no histórico, T5.1); `produtoId` sem produto: chip neutro "Produto removido" com o detalhe "id N" (T5.2); migrada sem vínculo: chip "Produto removido" (nome inexistente) ou "Produto não identificado" (nome repetido) com o detalhe "nome registrado: <nome>". Todo texto é escapado (`escape`).
- **Contagem por id:** `contarMovimentacoes` usa `m.produtoId === produto.id`. O aviso do diálogo de exclusão ganhou o texto novo (ver D4).
- **Aviso da carga** (`#storage-alert`, `role="alert"`): migração "Os dados da versão 1.4 foram atualizados para a versão 1.5." (com N > 0 sem vínculo: "... Movimentações sem produto correspondente: N. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado"."); v15 ilegível "Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo."; v1.4 ilegível "Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo."
- **Chave nova:** `stocklab.demo.v15` (R01). A v14 é só lida, **nunca** gravada nem apagada, nem por "Restaurar dados".
- **Migração** (`migrarV14paraV15`, função pura): roda **uma vez** (depois de gravada a v15, a v14 não é mais consultada) e é **tudo-ou-nada** (forma inválida recusa tudo; nada é migrado). Três regras, por movimentação, com igualdade **exata** do nome (sem trim, sensível a maiúsculas): 1 produto com o nome, liga ao id; nenhum produto com o nome (excluído ou renomeado na v1.4), `produtoId: null` + `nome-inexistente`; 2 ou mais produtos, `produtoId: null` + `nome-repetido` (**não escolhe** nenhum). `id`, `type`, `quantity`, `note` e `date` são copiados como estão; produtos são copiados com todos os campos; contadores = maior id + 1. Detalhes em [modelo-de-dados.md](modelo-de-dados.md) §4.1.
- **Dados corrompidos (T5.5):** v15 ilegível: cópia em `stocklab.demo.v15.corrompido` **antes** de qualquer gravação, dados de exemplo e aviso; a carga não sobrescreve a v15. Se a cópia falhar: aviso sem "guardados à parte". A tela nunca fica em branco (forma validada antes de renderizar).
- **Limitações:** (1) uma **aba antiga** ainda aberta com o código da v1.4 continua gravando na v14; o que for feito nela depois da migração não aparece na v1.5 (fechar abas antigas antes de abrir a nova; ver LEIA-ME); (2) voltar ao código anterior (rollback) relê a v14, sem o que foi feito depois da migração; (3) as datas dos exemplos da v1.4 não têm fuso e as novas são UTC (a migração não normaliza `date`); (4) os ids de produtos excluídos **na v1.4** são desconhecidos (a v1.4 não guardava contador): a migração parte de `maior id + 1`; (5) preços e estoques fora do domínio não são saneados (a migração copia os produtos como estão); (6) produto renomeado **na v1.4** tem movimentações com o nome antigo, e elas aparecem como "Produto removido" mesmo que o produto exista (a v1.4 não guardava o vínculo); (7) movimentações sem vínculo não contam para nenhum produto (impacta o consumo médio da #13).
- **Testes:** `test/unit/regras.test.js` (M1–M11, VD1–VD8, PM1–PM7, C1–C9, C5b, U20) e `test/e2e/historico.e2e.test.js` (EH1–EH16); EX3, EX4, EX9 e os textos do aviso adaptados.

**Histórico (v1.4):**

- **Onde:** `app.js` L53 (gravava `product:p.name`) e L51 (excluir não tocava em `movements`). **Gravidade:** Média. **Plano v1.5:** cartão #5.
- **Código:**

```js
product:p.name,type,quantity,note,date:new Date().toISOString()
```

- **Comportamento (v1.4):** o histórico exibia o texto gravado (L43, L48), sem consultar `data.products`.
- **Cenário de reprodução:**
  1. Edite "Monitor LED 24" e renomeie para "Monitor LED 27". O histórico continua exibindo "Monitor LED 24" (movimentação 3 de exemplo).
  2. Exclua o produto: a movimentação continua no histórico com o nome antigo, sem produto correspondente.
  3. Cadastre um novo produto chamado "Monitor LED 24": as movimentações antigas passam a parecer dele, pois o vínculo é só o texto.
- **Efeito:** histórico desatualizado, órfão ou ambíguo.
- **v1.5 (issue #4):** o diálogo de exclusão avisa quantas movimentações o produto tem, contadas pelo nome (`contarMovimentacoes`). O vínculo por nome continuava pendente.
- **v1.5 (issue #5):** corrigido (ver acima).

### D6 — "Produto atualizado." mesmo se o id não for encontrado (corrigido na v1.5, issue #3)

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D6.** Se o produto não existe mais na hora de salvar, a edição não grava nada, não mostra sucesso e exibe o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.".

**Histórico (v1.4):**

- **Onde:** `app.js` L50. **Gravidade:** Baixa. **Plano v1.5:** citado no cartão #3 ("Produto não encontrado").
- **Código:**

```js
const p=data.products.find(x=>x.id===id);if(p){...}}else{...}persist();render();$('product-dialog').close();notify(id?'Produto atualizado.':'Produto cadastrado.');
```

- **Comportamento atual:** se `find` não achar o produto, nada é alterado, mas o fluxo segue, grava e mostra o toast de sucesso.
- **Cenário de reprodução:** pela interface normal não é alcançável (o id vem de uma linha existente, e o diálogo é modal); só com alteração manual do campo oculto `#product-id` (`index.html` L51) por DevTools.
- **Efeito:** mensagem de sucesso enganosa.

**Correção (v1.5, issue #3):**

- `saveProduct` chama `syncFromStorage()` antes de decidir (o mesmo padrão de `saveMovement`, issue #1) e só então procura o produto com `find`. Se não achar: `render()` (a linha some da tabela) e `showProductNotFound()`, sem `persist()` e sem toast de sucesso. Sem esse sincronismo, a aba que ainda não tinha processado o evento `storage` regravaria os dados inteiros e **recriaria** o produto excluído.
- Texto do alerta (`#product-form-alert`, `role="alert"`, no topo do diálogo): `Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.`. Os campos e os botões Cancelar e "Salvar produto" ficam ocultos; resta só o botão "Fechar" (`#product-close-btn`), que recebe o foco. Ao abrir o diálogo de novo, `resetProductDialog()` restaura o estado normal.
- **Observação:** o cenário **é alcançável com duas abas** (T3.5): numa aba abre-se a edição do produto e, em outra, exclui-se o produto; ao salvar na primeira, aparece o alerta. Não depende só do DevTools, como se supunha na v1.4.
- Não coberto aqui: o diálogo aberto não é fechado nem avisado quando o produto some (o handler do evento `storage` não foi alterado), e a exclusão ainda não sincroniza antes de agir (issue #4) (resolvido na v1.5 pela issue #4).
- **Testes:** `test/e2e/produto.e2e.test.js` (EP8 com duas abas, EP9 sem evento `storage`, EP10).

### D7 — Tipo de movimentação não validado; divergência entre painel e histórico

- **Onde:** `app.js` L53, L43 e L48. **Gravidade:** Baixa (o HTML só oferece `entrada` e `saida`, `index.html` L52).
- **Código:**

```js
m.type==='saida'?'Saída':'Entrada'        // L43 (painel)
m.type==='entrada'?'Entrada':'Saída'      // L48 (histórico)
```

- **Comportamento atual:** o painel trata qualquer valor diferente de `saida` como Entrada (e prefixa `+`); o histórico trata qualquer valor diferente de `entrada` como Saída.
  Um tipo desconhecido aparece como "Entrada" no painel e "Saída" no histórico, sem alterar o saldo (L53).
- **Cenário de reprodução:** só alcançável alterando o HTML ou o DevTools, por exemplo mudando o `value` da opção "Saída" no select `#move-type` para `ajuste`, e registrando.
- **Efeito:** a mesma movimentação aparece com rótulos contraditórios. Sem cartão no plano v1.5.

### D8 — SKU duplicado permitido (corrigido no cartão 21, issue #23)

> [!NOTE]
> **Corrigido no cartão 21 (issue #23).** `validarProduto` (`regras.js`) recusa SKU repetido no cadastro e na edição, comparando sem espaços nas pontas e sem diferenciar maiúsculas (ver R09). A carga não recusa dados antigos com SKU repetido: `atualizarAvisoSku` mostra o aviso `#sku-alert` até que um dos produtos seja editado.
> **Testes:** `test/unit/regras.test.js` (CT1, VP1–VP12, SD1–SD3 e VD12); `test/e2e/produto.e2e.test.js` (EP18–EP30).

**Histórico (v1.4):**

- **Onde:** `app.js` L50 (v1.4). **Gravidade:** Média. **Plano v1.5:** fora do escopo ("SKU único").
- **Código:** não havia comparação do `sku` com `data.products` em L50 (v1.4) (ver R09).
- **Cenário de reprodução:** cadastre "Teste" com SKU `INF-101`, já usado pelo Notebook Slim 14: o cadastro era aceito. A busca por `INF-101` (R24) mostrava os dois.
- **Efeito:** código deixa de identificar o item de forma única.

### D9 — Busca sensível a maiúsculas e acentos

- **Onde:** `app.js` L46. **Gravidade:** Baixa. **Plano v1.5:** fora do escopo.
- **Código:**

```js
(!query||p.name.includes(query)||p.sku.includes(query))
```

- **Cenário de reprodução:** digite `notebook` (minúsculas): nenhum resultado, pois o nome é "Notebook Slim 14". Digite `informatica` na busca: não encontra por categoria (a categoria só filtra via select) e SKU/nome sem acento não casam com texto acentuado. Para acentos, busque `Teclado compacto` por `compácto`: não encontra.
- **Efeito:** busca pouco tolerante; o usuário pode achar que o produto não existe.

### D10 — IDs por `max+1` podem ser reutilizados (corrigido na v1.5, issue #5)

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10.** Com o vínculo por id (D5), reaproveitar o id de um produto excluído faria o produto novo herdar o histórico do excluído; por isso D10 foi corrigido junto.

**Correção (v1.5, issue #5):** o objeto salvo guarda `proximoIdProduto` e `proximoIdMovimentacao`; novo produto/movimentação usa o contador e o incrementa; excluir não decrementa. Piso defensivo na carga (`validarDadosV15`): o contador nunca é menor que o maior id usado + 1 (nem que o maior `produtoId` das movimentações + 1), mesmo em dado editado à mão. "Restaurar dados" volta os contadores a 9 e 4. Limitação: ids de produtos excluídos na v1.4 são desconhecidos; a migração parte de `maior id + 1` (sem efeito: movimentações sem vínculo têm `produtoId: null`). Testes: VD2–VD4, C5b e EH4.

**Histórico (v1.4):**

- **Onde:** `app.js` L50 e L53. **Gravidade:** Baixa. **Plano v1.5:** fora do escopo (corrigido junto com D5, cartão #5).
- **Código:**

```js
id:Math.max(0,...data.products.map(p=>p.id))+1
```

- **Cenário de reprodução (v1.4):** exclua o produto de maior id ("Webcam Full HD", id 8) e cadastre um novo: ele recebia o id 8. Como as movimentações usavam o nome (D5), isso não vinculava nada de forma indevida, mas
  o id é reaproveitado. Para movimentações o efeito é só teórico, pois a interface não exclui movimentações (apenas "Restaurar dados" recria tudo).
- **Efeito:** risco futuro se algo passar a referenciar o id (por exemplo, o cartão #5).

### D11 — `tab()` com nome inexistente lança `TypeError`

- **Onde:** `app.js` L33. **Gravidade:** Baixa. **Plano v1.5:** não tratado.
- **Código:**

```js
const [crumb,title,desc]=titles[name];
```

- **Comportamento atual:** `tab` atribui `currentTab`, alterna as classes dos botões e das seções, e só depois desestrutura `titles[name]`. Para nome fora de `inicio`, `produtos`, `movimentacoes`, `sobre`,
  o valor é `undefined` e a desestruturação lança `TypeError`, antes de `render()`. Nesse ponto todas as seções já ficaram ocultas.
- **Cenário de reprodução:** só alcançável se um elemento com `data-tab` ou `data-open-tab` inválido for adicionado ao HTML (os listeners estão em L55 e L56). Com o HTML atual não ocorre.
- **Efeito:** tela em branco na área de conteúdo até uma navegação válida.

### D12 — CSV exporta preço bruto com ponto decimal

- **Onde:** `app.js` L54. **Gravidade:** Baixa. **Plano v1.5:** fora do escopo ("melhorias do CSV").
- **Código:**

```js
const lines=filtered().map(p=>[p.sku,p.name,p.category,p.price,p.stock]);
```

- **Exemplo de linha real (Notebook Slim 14):**

```text
"INF-101";"Notebook Slim 14";"Informática";"2899.9";"7"
```

- **Comportamento atual:** `String(2899.9)` gera `2899.9` (ponto decimal, sem zero final, sem símbolo); todas as células entre aspas.
- **Efeito:** em planilha com configuração pt-BR e separador `;`, o ponto pode não ser lido como decimal e a célula pode ser tratada como texto.

### D13 — Dados de demonstração inconsistentes

- **Onde:** `app.js` L7–L19. **Gravidade:** Informativo. **Plano v1.5:** não tratado.
- **Comportamento atual:** o estoque de cada produto é um literal; não é derivado das movimentações de exemplo. Por exemplo, o Mouse tem estoque 3 e uma saída de 2 registrada (L8, L17), sem relação calculada entre os dois.
- **Efeito:** o histórico de demonstração não "fecha" com os saldos. É um dado de exemplo, não um erro de lógica.

### D14 — Foco da busca sem indicador e variáveis CSS sem uso

- **Onde:** `styles.css .searchbox input` e `:root`. **Gravidade:** Baixa. **Plano v1.5:** fora do escopo ("reestruturação do CSS e acessibilidade").
- **Código:**

```css
.searchbox input{width:100%;border:0;outline:none;height:40px;font:inherit;color:var(--text)}
:root{--navy:#0d1730;...;--purple:#e9e7fd;...;--white:#fff;--green:#167e59;--red:#be4a42;...}
```

- **Comportamento atual:** `outline:none` remove o contorno de foco do campo de busca. Em `styles.css` não há uso de `var(--purple)`, `var(--white)`, `var(--green)` nem `var(--red)`: as variáveis são declaradas e não consumidas.
- **Efeito:** usuários de teclado perdem a indicação de foco nesse campo; o CSS carrega valores mortos.

## 5. Matriz de rastreabilidade

| Regra | Defeito | UC | Linha |
|---|---|---|---|
| R01 | D5 (corrigido) | UC-12 | `KEY`, `KEY_V14`, `KEY_CORROMPIDO`, `persist` (`app.js`); v1.4: `app.js` L4, L29 |
| R02 | D5 (corrigido) | UC-01, UC-12 | `carregar`, `interpretar`, `readStorage` (`app.js`) e `validarDadosV15`, `migrarV14paraV15` (`regras.js`); v1.4: `app.js` L27–L28 |
| R03 | — | UC-01, UC-12 | fim de `app.js` ("Fim da carga"); v1.4: `app.js` L64 |
| R04 | — | UC-12 | `app.js` L29 |
| R05 | — | UC-04, UC-05 | `app.js` L50; `index.html` L51 |
| R06 | D2 (corrigido) | UC-04, UC-05 | `validarPreco` (`regras.js`) e `saveProduct` (`app.js`); v1.4: `app.js` L50; `index.html` L51 |
| R07 | — | UC-04, UC-05 | `app.js` L50; `index.html` L51 |
| R08 | — | UC-03, UC-04, UC-05 | `app.js` L49, L50; `index.html` L41, L51 |
| R09 | D8 | UC-04, UC-05 | `app.js` L50 |
| R10 | D10 (corrigido) | UC-04, UC-07 | `saveProduct`, `saveMovement` (`app.js`) e `validarDadosV15` (`regras.js`); v1.4: `app.js` L50, L53 |
| R11 | D2, D6 (corrigidos) | UC-05 | `saveProduct` (`app.js`); v1.4: `app.js` L50 |
| R12 | D4 (corrigido), D5 (corrigido) | UC-06 | `removeProduct`, `confirmRemoveProduct` (`app.js`) e `contarMovimentacoes` (`regras.js`); v1.4: `app.js` L51, L59 |
| R13 | — | UC-07 | `app.js` L52 |
| R14 | — | UC-07 | `app.js` L53 |
| R15 | D1 | UC-07 | `app.js` L53 |
| R16 | — | UC-07 | `app.js` L53 |
| R17 | D1 | UC-07 | `app.js` L53 |
| R18 | D5 (corrigido) | UC-07, UC-08 | `saveMovement` (`app.js`) e `produtoDaMovimentacao` (`regras.js`); v1.4: `app.js` L53 |
| R19 | D7 | UC-07, UC-08, UC-01 | `app.js` L53, L43, L48 |
| R20 | — | UC-01, UC-03 | `app.js` L34, L39, L40 |
| R21 | — | UC-01 | `app.js` L39–L41 |
| R22 | D3 (corrigido) | UC-01 | `render` (`app.js`) e `calcularValorEmEstoque` (`regras.js`); v1.4: `app.js` L38 |
| R23 | — | UC-01 | `app.js` L42–L43 |
| R24 | D9 | UC-03, UC-09 | `app.js` L46 |
| R25 | — | UC-03, UC-09, UC-01 | `app.js` L47, L54, L60 |
| R26 | D12 | UC-09 | `app.js` L54 |
| R27 | — | UC-10 | `app.js` L63 |
| R28 | — | UC-01, UC-03, UC-07, UC-08 | `app.js` L25, L41, L43, L47, L48, L52 |
| R29 | — | todos com mensagem | `app.js` L32 |

Defeitos sem regra própria: D11 (`app.js` L33, UC-02), D13 (`app.js` L7–L19, UC-10 e UC-01), D14 (`styles.css`, UC-03).

## 6. Constantes de negócio embutidas

| Constante | Valor | Onde | Observação |
|---|---|---|---|
| Limite de alerta de estoque | 5 | `app.js` L34, L39, L40 | Três ocorrências do literal; mudar o limite exige alterar as três. |
| Categorias | Informática, Escritório, Acessórios | `index.html` L41 (filtro), L51 (cadastro) | Duas listas a manter em paralelo; o JS não as valida. |
| Categoria padrão | "Informática" | `app.js` L49 | Usada ao abrir um novo cadastro. |
| Duração do toast | 3500 ms | `app.js` L32 | |
| Movimentações recentes no painel | 4 | `app.js` L42 | `slice(0,4)` |
| Nome do arquivo CSV | `stocklab-produtos.csv` | `app.js` L54 | |
| Teto de preço unitário | R$ 1.000.000,00 | `regras.js` (`PRECO_MAXIMO`) | Inclusivo; decisão a confirmar com o cliente. |
| Casas decimais do preço | 2 | `regras.js` (`validarPreco`) | Mais de 2 casas é recusado, não arredondado. |
| Chave do armazenamento | `stocklab.demo.v15` | `KEY` (`app.js`) | v1.5 (issue #5). Na v1.4 era `stocklab.demo.v14` (`app.js` L4). |
| Chave da v1.4 (só leitura) | `stocklab.demo.v14` | `KEY_V14` (`app.js`) | Lida uma vez para migrar; nunca gravada nem apagada. |
| Cópia de dados ilegíveis | `stocklab.demo.v15.corrompido` | `KEY_CORROMPIDO` (`app.js`) | Cópia literal da v15 que não pôde ser lida. |
| Rótulos do histórico sem produto | "Produto removido", "Produto não identificado" | `produtoDaMovimentacao` (`regras.js`) | Detalhe: "id N" ou "nome registrado: <nome>". |
