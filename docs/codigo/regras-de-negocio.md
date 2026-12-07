# Regras de negócio e catálogo de defeitos

Versão documentada: StockLab v1.5 com o front integrado à API (cartões 15 e 31): `app.js` 2070 linhas, `api.js` 125, `regras.js` 1421, `index.html` 268, `styles.css` 78 e o servidor em `server/`. As referências citam funções e constantes; números de linha só aparecem no código da v1.4, marcados com "(v1.4)".

[Voltar ao README](README.md)

> **Nota de versão.** Este documento descreve a develop com o front integrado à API: a v1.5 com as issues #1 a #5, a refatoração do `app.js` (issue #29), o acesso por login, perfis e permissões (issue #30), o produto com SKU único e categorias fixas (issue #23) e, desde o cartão 15 (issue #17), o estoque no servidor (`server/data/dados.js`), lido e alterado pela API. As regras R01 a R04 passaram a descrever o servidor; o que valia para o `localStorage` ficou marcado como "Histórico (até a v1.5)". O histórico da v1.4 foi mantido e vem marcado com "(v1.4)". Algumas correções antigas aparecem como "Corrigido na v1.5 (issue #n)" nas regras e nos defeitos correspondentes. As regras de negócio em si moram em `regras.js` e são as mesmas na tela e no servidor.

Este documento é o ponto único de verdade das regras de negócio e dos defeitos do StockLab v1.5. Os demais
documentos de `docs/codigo/` apenas referenciam os IDs `R..` (regras) e `D..` (defeitos) definidos aqui.

## 1. Como ler este documento

"Regra" significa **a regra como o código a aplica hoje**, não o que deveria acontecer. Onde o comportamento
esperado e o implementado divergem, a divergência aparece como defeito (`D..`). As referências ao código usam o nome da função ou da constante (por exemplo `saveProduct`, `validarProduto`, `atualizar`); números de linha só aparecem no código da v1.4, sempre marcados "(v1.4)"; para o CSS (78 linhas) usa-se o seletor, por exemplo `.searchbox input` ou `#page-title:focus`.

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
| Correto | 33 | R01, R04, R05, R06, R07, R08, R09, R10, R11, R12, R13, R14, R15, R16, R17, R18, R19, R20, R21, R22, R23, R24, R25, R26, R27, R28, R29, R30, R31, R32, R34, R35, R36 |
| Defeituoso | 0 | — |
| Limitação | 3 | R02, R03, R33 |
| Ausente | 0 | — |
| **Total** | **36** | |

Observações de classificação: R26 carrega ressalva ("correto / limitação por D12") e foi contada como Correto.
Na v1.5 (issue #1), R15 passou a efetiva e R17 passou de Defeituoso a Correto (D1 corrigido). Na v1.5 (issue #2), R22 passou de Defeituoso a Correto (D3 corrigido). Na v1.5 (issue #3), R06 passou de Limitação a Correto e R11 passou de Defeituoso a Correto (D2 e D6 corrigidos). Na v1.5 (issue #4), R12 passou de Defeituoso a Limitação (D4 corrigido; D5 continuava pendente). Na v1.5 (issue #5), R10, R12 e R18 passaram a Correto (D5 e D10 corrigidos); R01, R02 e R03 continuam com o status anterior, com o texto atualizado. Na refatoração (issue #29), R19 passou de Limitação a Correto (o tipo é validado em `aplicarMovimentacao` e na leitura do arquivo). R30 a R36 são novas (issue #30). Com o cartão 21 (issue #23), R08 passou de Limitação a Correto e R09 de Ausente a Correto (D8 corrigido); R09 carrega a ressalva de que a leitura do `dados.js` só avisa sobre SKU repetido (arquivo editado à mão), e foi contada como Correto. Com o cartão 23 (issue #25), R24 passou de Limitação a Correto (D9 corrigido). Com o cartão 15 (issue #17), R01 a R04 passaram a descrever o servidor sem mudar de status: R02 continua Limitação (a leitura valida a forma, não o preço, o estoque nem a categoria) e R03 também (a primeira execução do servidor grava o arquivo de exemplo, e a importação dos dados do navegador é uma gravação pedida pela pessoa).

Defeitos com cartão no plano v1.5 (ver [plano-v1.5.md](../plano-v1.5.md)):

| Defeito | Título | Cartão |
|---|---|---|
| D1 | Saída não reduz o estoque | #1 (**corrigido na v1.5**) |
| D2 | Edição não grava o preço | #3 (**corrigido na v1.5**) |
| D3 | "Valor em estoque" soma só os preços unitários | #2 (**corrigido na v1.5**) |
| D4 | Exclusão de produto sem confirmação | #4 (**corrigido na v1.5**) |
| D5 | Movimentação referencia o produto pelo nome | #5 (**corrigido na v1.5**) |
| D7 | Rótulos divergentes entre painel e histórico | #29 (**parcialmente corrigido na v1.5**) |
| D8 | SKU duplicado permitido | #23, cartão 21 (**corrigido no cartão 21**) |
| D10 | IDs por `max+1` podem ser reutilizados | #5 (**corrigido na v1.5**, junto com D5) |
| D11 | `tab()` com nome inexistente lança `TypeError` | #29 (**corrigido na v1.5**) |

D6 é citado no cartão #3 (corrigido na v1.5 junto com D2). D10 não tinha cartão próprio; a issue #5 o corrigiu junto com D5, porque o vínculo por id exige que os ids não sejam reaproveitados. D7 foi corrigido em parte e D11 por inteiro na refatoração (issue #29, que não era um cartão de defeito). D8 tem o cartão 21 (PR #43, em revisão). D9 tem o cartão 23 (issue #25) e D12 o cartão 24 (issue #26); D13 e D14 não têm cartão (o plano os deixa fora do escopo ou não os menciona).

## 3. Regras por domínio

### 3.1 Armazenamento

### R01 — O estoque fica no servidor (`server/data/dados.js`)

> [!NOTE]
> **Atualizado no cartão 15 (issue #17): o estoque saiu do navegador.** Produtos, movimentações e os dois contadores de id ficam em `server/data/dados.js`, um arquivo `module.exports = <JSON>;` lido como texto (sem executar) e gravado pelo servidor. A tela só lê e altera pela API (`api.js`); não grava o estoque no navegador. As chaves `stocklab.demo.v15` e `stocklab.demo.v14` do `localStorage` sobrevivem só como origem de uma **importação** pedida pela pessoa (UC-20; [modelo-de-dados.md](modelo-de-dados.md) §4.1), e a tela nunca as apaga: renomeia para `.importado` ou `.descartado`.

**Regra implementada:** os dados ficam em `server/data/dados.js`, como `{products, movements, proximoIdProduto, proximoIdMovimentacao}`. Toda alteração passa por `atualizar` (`server/src/repositories/dados.repository.js`): uma fila, uma alteração por vez, sobre uma cópia; valida (`validarDadosV15`), guarda o arquivo atual em `server/data/backup/` (ficam as 10 mais recentes) e grava de forma atômica (`dados.js.tmp` + renomeação); só então a memória do servidor muda. "Restaurar dados" e a importação substituem o conteúdo inteiro na mesma fila (R27). O acesso (usuários, perfis e permissões) **continua no navegador**, em `stocklab.acesso.v15` (`KEY_ACESSO`; ver R30 a R36), e a API não tem autenticação.

**Histórico (até a v1.5 sem o cartão 15):** os dados ficavam em `localStorage['stocklab.demo.v15']`, como o mesmo JSON, gravado por `persist` (constantes `KEY`, `KEY_V14` e `KEY_CORROMPIDO`). **Histórico (v1.4):** `localStorage['stocklab.demo.v14']`, como `{products, movements}`; código `app.js` L4 e L29 (v1.4).

```js
// v1.4
const KEY = 'stocklab.demo.v14';
const persist = () => {try {localStorage.setItem(KEY,JSON.stringify(data));}catch {notify('O navegador não conseguiu salvar os dados localmente.');}};
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-12 (e todos que o incluem: UC-04, UC-05, UC-06, UC-07, UC-10 e UC-20).

### R02 — Leitura do `dados.js`: valida a forma e não sobrescreve o que não lê

> [!NOTE]
> **Atualizado no cartão 15 (issue #17).** Quem lê é o servidor, na subida (`carregar`, no repositório): (1) se `dados.js` existe e passa em `validarDadosV15` (`regras.js`), é o estado inicial; (2) se existe e **não** pode ser lido (JavaScript ou JSON inválido, ou fora do formato), o servidor guarda uma cópia `dados.js.corrompido-<carimbo>`, **não sobe**, e imprime a orientação de corrigir o arquivo ou usar um backup de `server/data/backup`; ele nunca sobrescreve dados que não consegue ler; (3) se não existe (primeira execução), cria o arquivo com os dados de exemplo (`dadosExemplo`, R03). A tela só vê o resultado: com o servidor fora do ar, mostra a faixa "Servidor indisponível" (UC-01, A3). O formato da v1.4 e a migração `migrarV14paraV15` agora só rodam na importação (UC-20).

**Regra implementada:** a leitura usa o arquivo quando ele passa em `validarDadosV15`: raiz objeto; `products` com `id` inteiro > 0 único, `name` e `sku` em texto; `movements` com `id` inteiro > 0 único e `produtoId` inteiro > 0 (ou `null` com `produtoNome` e `semVinculo`). Os contadores de id são normalizados (R10). Desde a refatoração (issue #29), também recusa tipo, quantidade e data fora do formato **quando presentes** (`camposDaMovimentacaoValidos`): tipo 'entrada' ou 'saida', quantidade inteira maior que zero e data em texto. **Não** são validados preço, estoque, categoria, observação nem a unicidade do SKU (continua Limitação: um arquivo editado à mão com preço fora do domínio ou SKU repetido é aceito; a API valida tudo nas alterações, e a tela avisa o SKU repetido por `atualizarAvisoSku`).

**Código:** `carregar` e `interpretar` (`server/src/repositories/dados.repository.js`), `validarDadosV15` e `migrarV14paraV15` (`regras.js`); no front, `carregarInicial` e `carregarDados`.

**Histórico (até a v1.5 sem o cartão 15):** a tela lia `localStorage['stocklab.demo.v15']` (`carregar`, `interpretar`, `readStorage`), copiava um texto ilegível para `stocklab.demo.v15.corrompido`, abria os dados de exemplo e mostrava o aviso `AVISO_CORROMPIDO`; migrava a v1.4 na carga, gravando a v15 uma vez; e relia o estoque em cada decisão (`syncFromStorage`) e pelo evento `storage`. **Histórico (v1.4):** usava o objeto salvo se `products` e `movements` existissem (verificação de valor "truthy"); se não existisse, ou se o `JSON.parse` falhasse, usava `initialData()` sem avisar. Código `app.js` L27–L28 (v1.4).

```js
// v1.4
try { const saved = JSON.parse(localStorage.getItem(KEY)); data = saved?.products && saved?.movements ? saved : initialData(); }
catch { data = initialData(); }
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-12.

> [!NOTE]
> **Histórico (v1.4)**
> `app.js` L27 (v1.4): um JSON válido com `products` e `movements` de formato errado (por exemplo, texto em vez de lista) era aceito
> como estava; o erro só aparecia depois, ao renderizar (tela em branco). Dados corrompidos que não eram JSON válido caíam silenciosamente na demonstração
> e eram sobrescritos na primeira gravação. Na v1.5 (issue #5): a forma é validada, há aviso e a cópia `.corrompido`. Continua Limitação porque preço, estoque e tipo ausente não são validados na leitura.

### R03 — A tela não grava ao carregar

> [!NOTE]
> **Atualizado no cartão 15 (issue #17).** Abrir a tela só **lê** (`carregarDados`). Quem pode gravar sem uma ação de edição é o servidor, e só na primeira execução: sem `dados.js`, ele o cria com os dados de exemplo (R02). A importação dos dados do navegador e "Restaurar dados" são ações pedidas pela pessoa (R27). A carga do estoque só acontece depois do login: `iniciarPainel` chama `carregarInicial` na primeira vez.

**Regra implementada:** a tela nunca grava o estoque ao carregar; só lê produtos e movimentações do servidor. O servidor grava o arquivo de exemplo se ele não existir e, depois disso, só em resposta a uma alteração, restauração ou importação.

**Código:** `carregarInicial` (front) e `carregar` (servidor). Histórico (até a v1.5 sem o cartão 15): `aplicarCarga` gravava a migração da v1.4 e a cópia `.corrompido`; os dados de exemplo só eram gravados na primeira ação que chamava `persist()`. Na v1.4 era `app.js` L64 (v1.4): a carga terminava em `render()`, sem `persist()`.

```js
// v1.4
render();
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-12.

### R04 — Falha ao gravar: erro fiel, sem mensagem de sucesso

**Regra implementada:** se o servidor não consegue gravar o `dados.js` (disco cheio, permissão), a API responde 500 "Erro interno do servidor.", a memória do servidor **não** muda e o arquivo continua o anterior (o `.tmp` é removido). A tela mostra o erro em um toast do tipo `erro`, que **não some sozinho** e fica na fila até a pessoa fechar (issue #27), e **não** mostra a mensagem de sucesso. Se o servidor nem responde, o toast é "Servidor indisponível. Nada foi salvo." e a faixa `#server-alert` explica como iniciá-lo. Os quatro fluxos que gravam (`saveProduct`, `confirmRemoveProduct`, `saveMovement` e o reset) só mostram o sucesso depois da resposta de sucesso (`enviar`); se a alteração foi gravada mas a releitura falhou, o aviso é "Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado.".

**Código:** `gravar` e `atualizar` (`dados.repository.js`), `tratarErros` (`server/src/middlewares/tratarErros.js`); no front, `enviar`, `chamarApi`, `NADA_SALVO`, `AVISO_SALVO_SEM_TELA` e `notify(..., 'erro')`. Histórico (até a v1.5 sem o cartão 15): `persist` devolvia `true` ou `false` e mostrava "O navegador não conseguiu salvar os dados localmente.". Na v1.4: `app.js` L29 e L50 (v1.4).

```js
// v1.4
persist();render();$('product-dialog').close();notify(id?'Produto atualizado.':'Produto cadastrado.');
```

**Status:** Correto (corrigido na issue #27; a falha de gravação continua possível, mas o erro é fiel e permanece). **Defeito relacionado:** nenhum. **UC afetado:** UC-12 e seus incluidores.

> [!NOTE]
> **Comportamento atual**
> Na v1.4, todos os fluxos faziam `persist()` seguido de um `notify(...)` de sucesso (`app.js` L50, L51, L53 e L63, v1.4). **Corrigido na issue #27 (cartão 25):** o sucesso só aparece se gravou. O teste `MS1` a `MS4` (`test/e2e/mensagens.e2e.test.js`) cobre a falha de gravação.

### 3.2 Produto

### R05 — Nome e SKU obrigatórios, com limite de tamanho

> [!NOTE]
> **Atualizado no cartão 21 (issue #23).** Nome e SKU passaram a ser validados no JS por `validarProduto` (`regras.js`), chamada por `saveProduct` (na tela, para responder sem ir ao servidor) e por `criarProduto` e `atualizarProduto` (no servidor, que decide): o limite de 70 caracteres do nome e de 20 do SKU deixou de depender só do `maxlength` do HTML, o SKU é normalizado (sem espaços nas pontas e em maiúsculas) e cada erro aparece no próprio campo.

**Regra implementada (cartão 21):** `validarProduto` agrega todos os erros do formulário, no máximo um por campo, na ordem `nome`, `sku`, `categoria`, `preco`, `estoque`. Para nome e SKU:

- nome: lido com `trim()`; vazio (ou que não seja texto) gera `Informe o nome do produto.`; mais de 70 pontos de código gera `O nome do produto pode ter no máximo 70 caracteres.`. Nome repetido é aceito (o vínculo com as movimentações é por id);
- SKU: normalizado por `normalizarSku` (`trim().toUpperCase()`); vazio gera `Informe o SKU.`; mais de 20 caracteres **depois de normalizar** gera `O SKU pode ter no máximo 20 caracteres.` (por exemplo, `'ß'.repeat(11)` vira 22 caracteres); a unicidade está em R09.

Os demais campos do produto têm as mensagens `Escolha uma categoria da lista.` (R08), as de `validarPreco` (R06) e `Informe uma quantidade inteira maior ou igual a zero.` (R07).
`mostrarErrosProduto` (`app.js`) escreve cada mensagem no `#…-error` do campo (`#input-name-error`, `#input-sku-error`, `#input-category-error`, `#input-price-error`, `#input-stock-error`, em `index.html`), marca o campo com `aria-invalid="true"` e foca o primeiro campo com erro.
Se houver erro em algum campo que não seja o preço, mostra também o aviso (tipo `aviso`, some sozinho) `Revise os campos do produto.`. Digitar no campo apaga o erro dele (`limparErroProduto`). O `maxlength="70"` do nome e o `maxlength="20"` do SKU continuam no HTML.

**Código:** `validarProduto` (`regras.js`); `saveProduct` e `mostrarErrosProduto` (`app.js`); `criarProduto` e `atualizarProduto` (`produtos.service.js`); `index.html` (campos do produto).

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
> **Corrigido na v1.5 (issue #3) — D2.** O preço passou a ser validado pela função pura `validarPreco` (`regras.js`), chamada por `saveProduct` (`app.js`) e pelo servidor no cadastro **e** na edição.
> Ordem das verificações (a primeira que falha vence): número finito maior que zero (`Informe um preço maior que zero.`); até R$ 1.000.000,00, inclusive (`Informe um preço de até R$ 1.000.000,00.`);
> no máximo 2 casas decimais (`Informe o preço com no máximo 2 casas decimais.`). Não há coerção de tipo e valores com mais de 2 casas são **recusados**, não arredondados (ver D2). O erro aparece no próprio campo (`#input-price-error`).

**Regra implementada (v1.5):** o preço precisa ser um número finito maior que zero, de no máximo R$ 1.000.000,00 e com no máximo 2 casas decimais. O campo vazio ou não numérico cai na primeira mensagem.
O HTML do preço usa `min="0.01" max="1000000" step="0.01"` apenas como dica (o formulário tem `novalidate`); a regra efetiva é a do JS.

**Código:** `validarPreco`, chamada por `validarProduto`, que `saveProduct` (tela) e os serviços de produto (servidor) usam; o erro do preço é mostrado por `mostrarErrosProduto`.

```js
// em validarProduto (regras.js); o app passa o preço vazio como NaN
const preco = validarPreco(d.preco);
if (!preco.ok) erro('preco', preco.erro);
```

**Status:** Correto (v1.5). **Defeito relacionado:** D2. **UC afetado:** UC-04, UC-05.

**Histórico (v1.4):** o preço precisava ser um número finito. O HTML exigia `min="0" step="0.01" required`, mas o JS
não repetia o limite inferior: zero ou negativo passavam se o HTML fosse contornado (por exemplo, pelo DevTools). Código (`app.js` L50, v1.4): `price=Number($('input-price').value) ... !Number.isFinite(price)`. Status na v1.4: Limitação.

### R07 — Estoque: inteiro maior ou igual a zero

**Regra implementada:** o estoque inicial, informado só no **cadastro**, precisa ser inteiro e não negativo; na edição o campo é somente leitura e o saldo só muda por movimentação (R16 e R17) ou por ajuste de inventário (diálogo "Ajustar estoque", cartão 22, ver R19). O HTML também limita o campo (`input-stock`) com `min="0" step="1" required`. Desde o cartão 21, `validarProduto` aceita número ou texto não vazio, exige inteiro seguro maior ou igual a zero e não deixa o texto vazio virar 0; `-0` vira 0.

**Código:** `validarProduto`, chamada por `saveProduct` (tela) e `criarProduto` (servidor); a `validarCamposProduto`, que fazia isso até a v1.5 sem o cartão 21, está obsoleta e sem uso; `app.js` L50 (v1.4).

```js
// validarProduto (cartão 21)
if (!Number.isSafeInteger(estoque) || estoque < 0)
  erro('estoque', 'Informe uma quantidade inteira maior ou igual a zero.');
// v1.4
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

**Regra implementada (cartão 21):** no cadastro e na edição o SKU não pode repetir o de outro produto. A comparação normaliza os dois lados (`normalizarSku`: sem espaços nas pontas e sem diferenciar maiúsculas) e, na edição, ignora o próprio produto (`p.id !== idAtual`, igualdade estrita). A mensagem é `SKU já cadastrado.`.
A verificação é feita duas vezes: na tela, sobre a lista carregada (resposta imediata), e no servidor, sobre o que está gravado (`criarProduto` e `atualizarProduto` chamam `validarProduto`), para achar também o SKU cadastrado em outro navegador depois da última leitura; nesse caso a API responde 409 e a tela mostra o erro sob o campo SKU e relê a lista. O SKU é gravado em maiúsculas e sem espaços nas pontas a cada cadastro ou edição.

**Ressalva:** a carga **não** exige a unicidade. Dados antigos com SKU repetido abrem normalmente e nada é apagado; `atualizarAvisoSku` (`app.js`), chamada a cada desenho do painel, usa `skusDuplicados` (`regras.js`) e mostra no `#sku-alert` (`index.html`) "Há produtos com o mesmo SKU: INF-101 (2), …. Edite um deles para corrigir.". O aviso some quando o conflito é resolvido editando um dos produtos.

**Código:** `validarProduto` (`regras.js`), no trecho da unicidade.

```js
else if (
  lista.some(
    (p) => ehObjeto(p) && p.id !== idAtual && normalizarSku(p.sku) === sku,
  )
)
  erro('sku', 'SKU já cadastrado.');
```

**Status:** Correto (com ressalva: a carga só avisa). **Defeito relacionado:** D8 (corrigido no cartão 21). **UC afetado:** UC-04, UC-05.

**Histórico (até a v1.5 sem o cartão 21):** não existia verificação de duplicidade; dois produtos podiam ter o mesmo SKU. Status na época: Ausente.

### R10 — Novo id é o maior id atual mais 1

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: ids nunca reaproveitados.** O `dados.js` guarda dois contadores, `proximoIdProduto` e `proximoIdMovimentacao`. Novo produto: o **servidor** usa `proximoIdProduto` como id e o contador sobe 1; nova movimentação: idem. Excluir não decrementa nada. Na leitura do arquivo, `validarDadosV15` aplica um piso: `proximoIdProduto = max(gravado válido, maior id de produto + 1, maior produtoId das movimentações + 1)` e `proximoIdMovimentacao = max(gravado válido, maior id de movimentação + 1)`; um contador ausente, inválido ou **menor** que o usado nunca vence.

**Regra implementada (v1.5):** `criarProduto` e `registrarMovimentacao`, no servidor, usam os contadores (a tela não gera id; só envia o id na edição); "Restaurar dados" volta os contadores a 9 e 4 junto com os dados de exemplo.

**Código:** `criarProduto`, `registrarMovimentacao` e `validarDadosV15`.

**Histórico (v1.4):** produtos (L50) e movimentações (L53) recebiam `max(id) + 1`; lista vazia gerava id 1. Código `app.js` L50 e L53 (v1.4).

```js
// v1.4
id:Math.max(0,...data.products.map(p=>p.id))+1
id:Math.max(0,...data.movements.map(m=>m.id))+1
```

**Status:** Correto (v1.5). **Defeito relacionado:** D10 (corrigido). **UC afetado:** UC-04, UC-07.

### R11 — Edição grava todos os campos, inclusive o preço

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2.** A edição passou a atribuir também o preço, já validado por `validarPreco` (hoje em `atualizarProduto`, no servidor, e enviado por `saveProduct`). Se o produto não existe mais (404 da API), nada é gravado e o diálogo mostra o alerta "Produto não encontrado" (D6).

**Regra implementada (v1.5):** na edição, `saveProduct` envia nome, SKU, categoria e **preço** (`PUT /api/produtos/:id`) e `atualizarProduto` os atribui ao produto gravado. O **estoque não é alterado pela edição**: o campo da tela é somente leitura, a tela não o envia e a API recusa um valor diferente do gravado (o saldo só muda por movimentação, R16 e R17). A mensagem "Produto atualizado." só aparece depois da resposta de sucesso da API.

**Código:** `saveProduct` e `atualizarProduto`.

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
// v1.4
if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}
```

> [!WARNING]
> **Histórico (v1.4) — D2: Edição não grava o preço**
> `app.js` L50 (v1.4): `if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}` — não havia `p.price=price`.
> Efeito: o usuário alterava o preço, via "Produto atualizado." e o valor antigo permanecia. Corrigido na v1.5, cartão #3.

### R12 — Exclusão com confirmação; movimentações mantidas no histórico como "Produto removido"

> [!NOTE]
> **Corrigido na v1.5 (issue #4) — D4: a exclusão agora pede confirmação.** "Excluir" abre o diálogo `#remove-dialog` (`removeProduct`, em `app.js`); só "Excluir produto" / "Excluir mesmo assim" (`confirmRemoveProduct`) apaga. As movimentações continuam não sendo alteradas.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: o histórico vincula pelo id.** O aviso do diálogo passou a dizer o que acontece de fato: singular "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." e plural "Este produto tem N movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido"." (texto do protótipo). `contarMovimentacoes` agora conta por `m.produtoId === produto.id`. Depois de excluído, o histórico e o painel mostram o chip neutro "Produto removido" com o detalhe "id N".

**Regra implementada (v1.5):** clicar em "Excluir" abre a confirmação "Excluir produto?" com a descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita.". Se o produto tem movimentações, o diálogo mostra um aviso âmbar com a contagem e o botão passa a "Excluir mesmo assim". Ao confirmar, a tela envia `DELETE /api/produtos/:id`, com `confirmar=true` se o produto tem movimentações (sem essa confirmação a API recusa com 409; se a primeira movimentação apareceu em outro navegador depois da última leitura, a tela relê os dados e pede a confirmação de novo). Se o produto não existe mais (404, ou já ausente da lista), mostra "Produto não encontrado" e não grava nada. A mensagem "Produto excluído." só aparece depois da resposta de sucesso da API; com o servidor fora do ar ou em erro, o diálogo continua aberto e nada é excluído. As movimentações não são alteradas (continuam com o `produtoId`) e passam a aparecer no histórico como "Produto removido", com o id.

**Código:** `removeProduct`, `confirmRemoveProduct`, `restoreRemoveFocus` e `contarMovimentacoes`. Exige a permissão `produto_excluir` (`exigir('produto_excluir')`).

**Status:** Correto (v1.5). **Defeito relacionado:** D4 (corrigido), D5 (corrigido). **UC afetado:** UC-06.

> [!NOTE]
> **Histórico (até a issue #4): limitação da contagem por nome.** `contarMovimentacoes(movimentos, produto)` contava as movimentações com `m.product === produto.name` (igualdade exata). Logo: (a) dois produtos com o mesmo nome mostravam a mesma contagem; (b) um produto renomeado contava 0 para as movimentações gravadas com o nome antigo; (c) um produto novo com o nome de um excluído "herdava" o histórico dele. O aviso da #4 dizia que a movimentação continuaria "com o nome do produto". Tudo isso foi resolvido na #5 (D5 e D10). Detalhes e textos literais em D4 e D5.

**Histórico (v1.4):** clicar em "Excluir" removia o produto na hora, persistia e re-renderizava. As movimentações não eram alteradas. Código `app.js` L51 e L59 (v1.4). Status na v1.4: Defeituoso.

```js
// v1.4
function removeProduct(id){data.products=data.products.filter(p=>p.id!==id);persist();render();notify('Produto excluído.');}
```

> [!WARNING]
> **Histórico (v1.4) — D4: Exclusão de produto sem confirmação**
> `app.js` L51 e L59 (v1.4): `removeProduct(Number(remove.dataset.remove))` era chamado direto no clique, sem `confirm` nem diálogo.
> Efeito: um clique acidental apagava o produto de forma irreversível. Corrigido na v1.5, cartão #4.

### 3.3 Movimentação

O diagrama resume as decisões de `saveMovement` e de `aplicarMovimentacao`, na ordem em que são avaliadas. A tela confere com o saldo que ela tem; o servidor repete a conferência com o saldo gravado (`registrarMovimentacao`) e é quem decide: uma saída aceita pela tela pode voltar como 422 se o saldo mudou em outro navegador.

```mermaid
flowchart TD
    A["Envio do formulario de movimentacao"] --> B{"aplicarMovimentacao: produto valido, tipo entrada ou saida, quantidade inteira maior que zero"}
    B -->|"Nao"| E1["Erro: mensagem sob Quantidade (ou sob Produto e Tipo). Dialogo aberto, nada gravado"]
    B -->|"Sim"| C{"Tipo e saida e quantidade maior que o saldo"}
    C -->|"Sim"| E2["Erro sob Quantidade: Saida de X un. maior que o saldo atual. Dialogo aberto, nada gravado"]
    C -->|"Nao"| D{"Tipo e entrada"}
    D -->|"Sim"| F["Soma a quantidade ao estoque"]
    D -->|"Nao"| G["Subtrai a quantidade do estoque"]
    F --> H["Acrescenta movimentacao com o id do produto e data ISO UTC"]
    G --> H
    H --> I["Servidor grava o dados.js; a tela relê, redesenha, fecha o dialogo e mostra o toast de sucesso"]
```

### R13 — Só abre movimentação com produto cadastrado

**Regra implementada:** o diálogo de movimentação só abre com a permissão `movimentar` e se existir ao menos um produto na lista carregada do servidor (a API também recusa, com 404, uma movimentação para produto que não existe mais).

**Código:** `openMovement`: `exigir('movimentar')` e a guarda `'Cadastre um produto antes de movimentar.'`. Na v1.4: `app.js` L52 (v1.4).

```js
// v1.4
if(!data.products.length){notify('Cadastre um produto antes de movimentar.');return;}
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R14 — Produto existente e quantidade inteira maior ou igual a 1

**Regra implementada:** a movimentação exige que o produto escolhido exista e que a quantidade seja inteira e maior ou igual a 1.
O HTML também usa `min="1" step="1" required` (`index.html` L52, v1.4).

**v1.5 (issue #1):** a validação passou para `aplicarMovimentacao`, que recusa quantidade que não seja número inteiro seguro maior que zero, com a mensagem `Informe uma quantidade inteira maior que zero.` exibida sob o campo Quantidade. O `#movement-form` agora tem `novalidate`, então 0, negativo, decimal e vazio chegam ao JS e recebem essa mensagem em qualquer navegador. O texto e o código abaixo são da v1.4.

**Código:** `'Informe uma quantidade inteira maior que zero.'`, em `aplicarMovimentacao`, chamada por `saveMovement` (tela) e por `registrarMovimentacao` (servidor). Na v1.4: `app.js` L53 (v1.4).

```js
// v1.4
if(!p||!Number.isInteger(quantity)||quantity<1){notify('Verifique os dados da movimentação.');return;}
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R15 — Saída maior que o estoque é bloqueada

**Regra implementada:** se o tipo for `saida` e a quantidade for maior que o estoque registrado do produto, a operação é recusada e o diálogo continua aberto.

**Código:** a mensagem de saída acima do saldo está em `aplicarMovimentacao`. Na v1.4: `app.js` L53 (v1.4).

```js
// v1.4
if(type==='saida'&&quantity>p.stock){notify('A quantidade solicitada supera o estoque disponível.');return;}
```

**Status:** Correto (v1.5: agora efetiva, porque a saída reduz o saldo, R17).
**Defeito relacionado:** D1 (corrigido). **UC afetado:** UC-07.

**v1.5 (issue #1):** a checagem passou para `aplicarMovimentacao` (`regras.js`) e a mensagem agora é específica e aparece sob o campo Quantidade:
`Saída de X un. maior que o saldo atual (Y un.) de <produto>.` (ex.: `Saída de 7 un. maior que o saldo atual (6 un.) de Mouse sem fio Pro.`). O diálogo continua aberto e nada é gravado. A mensagem antiga (`A quantidade solicitada supera o estoque disponível.`) foi removida.

### R16 — Entrada soma ao estoque

**Regra implementada:** em movimentação de entrada, a quantidade é somada a `p.stock` (hoje o novo saldo vem de `aplicarMovimentacao`).

**Código:** `aplicarMovimentacao`, usada por `saveMovement` (tela) e `registrarMovimentacao` (servidor). Na v1.4: `app.js` L53 (v1.4).

```js
// v1.4
if(type==='entrada')p.stock+=quantity;
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-07.

### R17 — Saída subtrai do estoque

**Regra implementada (v1.5):** em movimentação de saída, a quantidade é subtraída do estoque (`produto.stock = r.estoque`, em `registrarMovimentacao`, com `r` vindo de `aplicarMovimentacao`). Na v1.4 não existia ramo para `saida`: o registro entrava no histórico e o saldo ficava igual.

**Código:** `aplicarMovimentacao` e `registrarMovimentacao`, que faz `produto.stock = r.estoque`.

**Status:** Correto (v1.5). **Defeito relacionado:** D1 (corrigido). **UC afetado:** UC-07.

> [!NOTE]
> **Corrigido na v1.5 (issue #1) — D1: Saída não reduzia o estoque**
> Histórico do defeito na v1.4: `app.js` L53 só tinha `if(type==='entrada')p.stock+=quantity;`, sem ramo para `saida`; unidades e alertas ficavam acima do real e o bloqueio de R15 não funcionava na prática.
> Ver a seção D1 do catálogo, com a correção e os testes.

### R18 — A movimentação guarda o id do produto

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a movimentação guarda o `produtoId`.** `registrarMovimentacao`, no servidor, grava `{ id: proximoIdMovimentacao, produtoId, type, quantity, note, date }` (o campo `product` deixou de existir) e incrementa o contador. O nome mostrado no painel e no histórico vem **sempre** do produto atual, achado pelo id (`produtoDaMovimentacao`, em `regras.js`): renomear reflete no histórico; produto excluído aparece como "Produto removido".

**Regra implementada (v1.5):** o registro grava `produtoId` (inteiro) e `date: agora().toISOString()` (a hora do **servidor**, UTC, com sufixo `Z`). A observação é limpa com `trim`; a API aceita até 200 caracteres (`OBSERVACAO_MAXIMO`) e o campo da tela limita a 80. Os nomes `type`, `quantity`, `note` e `date` foram mantidos em inglês (a issue sugere `tipo`, `quantidade`, `observacao`, `data`; desvio registrado no PR).

**Código:** `saveMovement` (`app.js`), `registrarMovimentacao` (`movimentacoes.service.js`) e `produtoDaMovimentacao`.

**Histórico (v1.4):** o registro gravava `product: p.name` (texto) e `date: new Date().toISOString()`. Código `app.js` L53 (v1.4).

```js
// v1.4
data.movements.push({id:Math.max(0,...data.movements.map(m=>m.id))+1,product:p.name,type,quantity,note,date:new Date().toISOString()});
```

**Status:** Correto (v1.5). **Defeito relacionado:** D5 (corrigido). **UC afetado:** UC-07, UC-08, UC-05, UC-06.

> [!WARNING]
> **Histórico (v1.4) — D5: Movimentação referencia o produto pelo nome**
> `app.js` L53 (v1.4): `product:p.name` — o vínculo era um texto, não o id; renomear (L50) ou excluir (L51) não atualizava o histórico.
> Efeito: histórico desatualizado, órfão ou confundido entre produtos de mesmo nome. Corrigido na v1.5, cartão #5.

### R19 — Tipo de movimentação validado

> [!NOTE]
> **Corrigido na refatoração (issue #29).** Na v1.4 o JS aceitava qualquer texto em `type` (R19 era Limitação, ligada ao D7). Hoje o tipo é validado em dois pontos.

**Regra implementada:** `aplicarMovimentacao` recusa tipo diferente de 'entrada' e 'saida' com `'Escolha o tipo de operação: entrada ou saída.'`, mostrada sob o campo `move-type` (`move-type-error`), com foco nele. A leitura do `dados.js` também recusa um tipo presente fora desse formato (`camposDaMovimentacaoValidos`). O HTML só oferece `entrada` e `saida` (`move-type`).

**Cartão 22 (ajuste de inventário):** `aplicarMovimentacao` continua aceitando só entrada e saída. O tipo `ajuste` tem função própria, `aplicarAjuste(produto, novoSaldo, motivo)`: o novo saldo é inteiro seguro ≥ 0 e diferente do atual (`O saldo informado é igual ao atual; nada a ajustar.`) e o motivo é obrigatório, com 3 a 200 caracteres (`MOTIVO_AJUSTE_MINIMO`, `MOTIVO_AJUSTE_MAXIMO`). A carga dos dados aceita o `ajuste` com seus campos próprios (`saldoAnterior`, `diferenca`). `rotuloTipoMovimentacao` dá o rótulo (`Entrada`, `Saída`, `Ajuste`). O histórico e o painel mostram o ajuste com a diferença com sinal e o motivo. O navegador tem o diálogo "Ajuste de inventário" (`abrirAjuste`, `saveAjuste` em `app.js`), aberto pelo botão "Ajustar estoque" da linha do produto e pelo link do formulário de edição, só para quem tem a permissão `produto_editar`. Ele valida com `aplicarAjuste` (a mesma regra do servidor, sem duplicar), mostra a prévia ao vivo de `previaAjuste` ("3 → 10 (+7)") e grava por `POST /api/produtos/:id/ajustes`. O campo quantidade da edição já é somente leitura (R07). O ajuste não entra no consumo médio do estoque mínimo (só a saída entra).

**Código:** `aplicarMovimentacao`, chamada por `saveMovement`.

```js
if (tipo !== 'entrada' && tipo !== 'saida') {
```

**Histórico (v1.4):** o JS aceitava qualquer texto em `type`; só `entrada` somava ao estoque e qualquer outro valor era gravado sem alterar o saldo. Código `app.js` L53 (v1.4): `type=$('move-type').value`.

**Status:** Correto. **Defeito relacionado:** D7 (parcialmente corrigido). **UC afetado:** UC-07, UC-08, UC-01.

### 3.4 Indicadores e situação

A situação do produto é função do estoque: `obterSituacao` compara o saldo com o estoque mínimo (`ESTOQUE_MINIMO_PADRAO` quando não há histórico).

```mermaid
flowchart LR
    S["Estoque do produto"] --> Z{"igual a 0"}
    Z -->|"Sim"| ZERO["Sem estoque - classe zero"]
    Z -->|"Nao"| L{"menor que o minimo (padrao 5)"}
    L -->|"Sim"| LOW["Estoque baixo - classe low"]
    L -->|"Nao"| GOOD["Disponivel - classe good"]
```

### R20 — Situação do produto

**Regra implementada:** estoque 0 vira "Sem estoque" (`zero`); estoque menor que 5 vira "Estoque baixo" (`low`); caso contrário "Disponível" (`good`). O padrão é uma constante só, `ESTOQUE_MINIMO_PADRAO` (valor 5), usada por `obterSituacao` e, por ela, pela tabela de produtos (`renderProducts`).

**Código:** `obterSituacao`.

**Estoque mínimo por produto (cartão 11):** a tela, a API e o painel não usam mais o 5 fixo e sim `obterSituacao`, que compara o saldo com o resultado de `calcularEstoqueMinimo`: `ceil(consumoMedioDiario × prazoReposicaoDias + estoqueSeguranca)`, com consumo médio = saídas dos últimos 30 dias ÷ 30, prazo padrão 7 e segurança padrão `ceil(consumo × 3)`. Sem saídas na janela ou com a 1ª movimentação do produto há menos de 7 dias, vale `estoqueMinimoManual` e, sem ele, `ESTOQUE_MINIMO_PADRAO` (5). Com mínimo calculado ou manual, saldo menor ou igual ao mínimo é "Estoque baixo"; com o mínimo padrão continua `saldo < 5` (sem mudar os dados existentes). O rótulo "Disponível" foi mantido (o cartão diz "Normal"). Os três campos opcionais são editados no formulário do produto (grupo "Estoque mínimo (opcional)"), que valida com `validarProduto` antes de enviar; o servidor valida de novo.

```js
if (estoque === 0) return { rotulo: 'Sem estoque', classe: 'zero' };
if (estoque < ESTOQUE_MINIMO_PADRAO)
  return { rotulo: 'Estoque baixo', classe: 'low' };
return { rotulo: 'Disponível', classe: 'good' };
```

**Histórico (v1.4):** `const status = p => p.stock===0 ? ['Sem estoque','zero'] : p.stock<5 ? ['Estoque baixo','low'] : ['Disponível','good'];` (v1.4), com o literal 5 repetido em três lugares (L34, L39 e L40, v1.4).

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-03 (coluna Situação), UC-01.

### R21 — Alertas de estoque

**Regra implementada:** o indicador de alertas e a lista "Estoque em atenção" contam os produtos sem estoque ou abaixo do estoque mínimo de cada um (padrão 5), inclusive os zerados. A lista é ordenada por estoque crescente (sort estável).

**Código:** `produtosEmAlertaComMinimo` (pelo estoque mínimo de cada produto, em `desenharPainel` e, na API, em `GET /api/resumo`). A antiga `produtosEmAlerta` (5 fixo) foi removida. Como o mínimo depende das saídas dos últimos 30 dias, a contagem varia com a data: com os dados de exemplo, o padrão 5 daria sempre 4, e o painel mostra 3 entre 2026-11-25 e 2026-12-17 e 4 fora desse período.

```js
return produtos
  .filter((p) => /* situação 'zero' ou 'low' por obterSituacao */)
  .sort((a, b) => a.stock - b.stock);
```

**Histórico (v1.4):** `app.js` L39–L41 (v1.4): `data.products.filter(p=>p.stock<5)`.

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-01.

### R22 — "Valor em estoque" soma preço × quantidade

**Regra implementada (v1.5):** o indicador mostra a soma de `price × stock` de todos os produtos, calculada em centavos inteiros por `calcularValorEmEstoque(data.products)` (`regras.js`, sobre a lista lida do servidor) e formatada por `money()`; a API devolve o mesmo valor em `GET /api/resumo`.
Itens inválidos (`price` não finito ou negativo, `stock` que não seja inteiro seguro ≥ 0, qualquer valor que não seja número — inclusive strings numéricas — e elementos que não sejam objetos) são ignorados, sem coerção de tipo; lista vazia ou entrada que não seja array vale R$ 0,00. A legenda do card é "Soma de preço × quantidade em estoque.".

**Código (v1.5):** `desenharPainel` e `calcularValorEmEstoque`.

```js
$('metric-value').textContent = money(calcularValorEmEstoque(data.products));
```

**Status:** Correto (v1.5). **Defeito relacionado:** D3 (corrigido). **UC afetado:** UC-01.

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade**
> Com a demonstração, o card mostra R$ 25.072,00 (antes: R$ 4.382,10). Cobertura: `test/unit/regras.test.js` (V1–V16) e `test/e2e/valor.e2e.test.js` (EV1–EV13).

**Histórico (v1.4):**

- **Regra implementada:** o indicador somava `price` de cada produto, sem multiplicar por `stock`.
- **Código:** `app.js` L38 (v1.4).

```js
// v1.4
$('metric-value').textContent=money(data.products.reduce((sum,p)=>sum+p.price,0));
```

- **Status:** Defeituoso. **Defeito relacionado:** D3.

### R23 — Painel mostra as 4 movimentações mais recentes

**Regra implementada:** a API entrega as movimentações da mais nova para a mais antiga e a tela as inverte ao carregar (`carregarDados`), para manter a ordem de gravação que `ultimasMovimentacoes` espera. O painel pede as últimas movimentações em ordem de registro (da mais recente para a mais antiga) e mostra as `RECENTES_NO_PAINEL` (4) primeiras. A ordem é a de inserção, não a ordenação por data. O histórico da aba Movimentações usa a mesma função, sem limite.

**Código:** `ultimasMovimentacoes` e `RECENTES_NO_PAINEL`, usados em `desenharPainel`.

```js
const todas = [...movimentos].reverse();
return n === undefined ? todas : todas.slice(0, n);
```

**Histórico (v1.4):** `app.js` L42 (v1.4): `const latest=[...data.movements].reverse().slice(0,4);`.

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-01.

### 3.5 Consulta e exportação

### R24 — Busca por texto e categoria

**Regra implementada (cartão 23):** a busca é substring em nome OU SKU OU categoria, combinada (E) com a categoria escolhida no select, que continua sendo comparação exata. O termo e os três campos passam por `normalizarTexto` (`regras.js`): sem acentos (`normalize('NFD')` e remoção das marcas combinantes U+0300 a U+036F), em minúsculas e sem espaços nas pontas. Assim `mouse`, `MOUSE` e ` Mouse ` encontram "Mouse sem fio Pro", `escritorio` encontra a categoria Escritório, `compácto` encontra "Teclado compacto" e `ace-202` encontra o SKU `ACE-202`. Um termo só de espaços vale como sem busca. A mesma função roda na tela, em `GET /api/produtos` e no CSV (o servidor chama `filtrarProdutos`), então a tabela e o CSV trazem os mesmos itens (R25). Sem resultado e com busca, a tabela mostra `Nenhum produto encontrado para '<termo>'.`, com o termo escapado (R28).

**Código:** `normalizarTexto` e `filtrarProdutos` (`regras.js`), chamada por `filtered` (`app.js`); mensagem vazia em `renderProducts` (`app.js`).

```js
(!categoria || p.category === categoria) &&
(!busca ||
  normalizarTexto(p.name).includes(busca) ||
  normalizarTexto(p.sku).includes(busca) ||
  normalizarTexto(p.category).includes(busca))
```

**Histórico (v1.4):** `app.js` L46 (v1.4): `return data.products.filter(p=>(!cat||p.category===cat)&&(!query||p.name.includes(query)||p.sku.includes(query)));`.

**Testes:** `test/unit/regras.test.js` (RP7, RP7b, RP7c); `test/api/produtos.test.js` (busca e CSV); `test/e2e/busca.e2e.test.js` (EB1 a EB7).

**Status:** Correto (era Limitação até o cartão 23). **Defeito relacionado:** D9. **UC afetado:** UC-03, UC-09.

### R25 — Filtros afetam só a tabela e o CSV

**Regra implementada:** os filtros alimentam `renderProducts` e `exportCsv`, por `filtered`. As métricas e os alertas do painel usam `data.products` inteiro e não mudam. A busca e o filtro de categoria redesenham a tabela por `comProtecao(renderProducts)`.

**Código:** `comProtecao(renderProducts)`.

```js
$('search-input').addEventListener('input', () =>
  comProtecao(renderProducts),
);
```

**Histórico (v1.4):** `app.js` L47, L54 e L60 (v1.4): `$('search-input').addEventListener('input',renderProducts);`.

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-03, UC-09, UC-01.

### R26 — Exportação CSV

**Regra implementada:** exporta os produtos filtrados com as colunas SKU, Nome, Categoria, Preço unitário (R$), Estoque, Valor total (R$) e Situação, e exige a permissão `exportar`. Separador `;`, quebra de linha CRLF, BOM UTF-8 no início (acrescentado por `exportCsv`), todas as células entre aspas (aspas internas duplicadas), números com vírgula decimal e proteção contra injeção de fórmula (apóstrofo antes de `=`, `+`, `-`, `@`, tabulação e CR). Nome do arquivo `stocklab-produtos-AAAA-MM-DD.csv`. Cartão 24. A tela monta o CSV **no navegador**, a partir da lista já carregada (não chama o servidor); a API tem exportações próprias, que usam as mesmas funções de `regras.js` (`montarCsvProdutos`, `montarCsvMovimentacoes`).

**Código:** `montarCsvProdutos` (`regras.js`, com o cabeçalho `SKU;Nome;Categoria;...`) e `exportCsv`, com `exigir('exportar')` e o nome gerado por `nomeArquivoCsv`.

```js
const cabecalho = ['Código', 'Nome', 'Categoria', 'Preço', 'Estoque'];
```

**Histórico (v1.4):** `app.js` L54 (v1.4): montagem do CSV dentro do próprio handler.

**Status:** Correto; o formato do preço (D12) foi corrigido no cartão 24. **Defeito relacionado:** D12. **UC afetado:** UC-09.

### 3.6 Sistema e interface

### R27 — Restaurar a demonstração exige a permissão `restaurar` e confirmação

**Regra implementada:** o botão "Restaurar dados" fica escondido sem a permissão `restaurar` (`aplicarPermissoes`, `reset-btn`) e o clique chama `exigir('restaurar')`. Com a permissão, pede `confirm` ("Restaurar os dados iniciais da demonstração? Todos os produtos e movimentações do servidor serão substituídos pelos dados de exemplo."); se aceito, a tela envia `POST /api/dados/restaurar`, o servidor substitui o `dados.js` por `dadosExemplo()` (o arquivo anterior vai para `server/data/backup/`; contadores 9 e 4) e a tela relê os dados, limpa busca e categoria, esconde o aviso `#storage-alert`, re-renderiza e avisa. Não troca de aba e **não apaga usuários** nem as chaves do acesso no navegador. Por padrão só o Administrador tem a permissão. Servidor sem `STOCKLAB_DEMO=1` (desligado por padrão; `npm run dev` liga): a API recusa com 403 (o botão continua aparecendo e o toast mostra a mensagem). A importação dos dados antigos do navegador (UC-20, `POST /api/dados/importar`) também exige `restaurar`, substitui tudo, é tudo ou nada e pode ser desligada com `STOCKLAB_IMPORTACAO=0`.

**Código:** `restaurarDados` (`app.js`), `apiRestaurarDados` (`api.js`) e a rota `/api/dados/restaurar` (`server/src/routes/dados.routes.js`); `importarDadosAntigos` para a importação.

```js
if (!exigir('restaurar')) return;
if (confirm('Restaurar os dados iniciais da demonstração? ...')) {
  await chamarApi(() => apiRestaurarDados());
  await releituraAposAlteracao();
```

**Histórico (v1.4):** `app.js` L63 (v1.4): sem permissão, só `confirm`.

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-10.

### R28 — Escape de texto do usuário

**Regra implementada:** textos de produto e movimentação inseridos via `innerHTML` passam por `escape` (troca `& < > " '` por entidades), o que impede injeção de HTML.
O `escape` é usado em toda linha desenhada por `innerHTML`, por exemplo em `linhaMovimentoPainel` e `linhaMovimentoTabela`. Na v1.4 era `app.js` L25 (v1.4).

**Código:** `escape`.

```js
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-01, UC-03, UC-07, UC-08.

### R29 — Fila e duração dos avisos (toast)

**Regra implementada (issue #27):** `notify(mensagem, tipo)` põe cada aviso na fila de `#toast`; um aviso novo não substitui os anteriores. Tipos: `sucesso` (some após 3500 ms), `aviso` (some após 7000 ms) e `erro` (não some sozinho: fica até o usuário clicar em "Fechar"). Erro tem `role="alert"`; sucesso e aviso têm `role="status"` e ficam no contêiner `#toast`, que é `aria-live="polite"`. A fila guarda até 5 avisos (se encher, sai o mais antigo que some sozinho; só com erros, sai o erro mais antigo). Com um `<dialog>` modal aberto, a fila é movida para dentro dele para continuar visível e o mesmo erro já visível não se repete. Na v1.4: um único `#toast`, texto sobrescrito e temporizador reiniciado a cada mensagem (`app.js` L32, v1.4). Textos em [docs/guia-de-textos.md](../guia-de-textos.md).

**Código:** `notify`, `fecharAviso` e `AVISOS` (`app.js`, perto de `TITULOS_ABAS`). Na v1.4: `app.js` L32 (v1.4).

```js
clearTimeout(notificationTimer); notificationTimer=setTimeout(()=>el.classList.remove('visible'),3500);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** todos que exibem mensagem.

### 3.7 Acesso (issue #30)

As regras R30 a R36 valem desde a issue #30 (login local, perfis e permissões). O detalhe de cada fluxo, com diagramas, está em [acesso-e-perfis.md](acesso-e-perfis.md). A API não tem login nem confere perfil: sessão e permissões são conferidas só no navegador (ver R33 e [docs/api.md](../api.md), Limitações).

### R30 — Login com mensagem única e custo igual

**Regra implementada:** o login confere o usuário e a senha e, em qualquer falha (usuário inexistente, usuário inativo ou senha errada), mostra a mesma mensagem, `LOGIN_INVALIDO`: "Usuário ou senha inválidos.". Usuário inexistente ou inativo também paga o PBKDF2, contra uma `CREDENCIAL_FICTICIA`: a mensagem e o tempo não revelam se o usuário existe. O hash é comparado em tempo constante (`hashesIguais`).

**Código:** `entrarComSenha`.

```js
confere = await senhaConfere(u ?? CREDENCIAL_FICTICIA, senha);
// ...
if (!u || u.ativo !== true || !confere) {
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-13.

### R31 — Atraso progressivo por aba

**Regra implementada:** a partir da 5ª falha seguida na aba, o login exige uma espera antes da próxima tentativa; durante a espera, nenhum hash é calculado e a tela mostra `muitasTentativas`. O contador fica no `sessionStorage` (`KEY_TENTATIVAS`) e é zerado no login certo.

| Falhas seguidas | Espera |
|---|---|
| 0 a 4 | nenhuma |
| 5ª | 1 s |
| 6ª | 2 s |
| 7ª | 4 s |
| 8ª | 8 s |
| 9ª | 16 s |
| 10ª em diante | 30 s (teto) |

**Código:** `atrasoLogin`, usada em `entrarComSenha` por `atrasoLogin(falhas)`.

```js
return Math.min(1000 * 2 ** Math.min(falhas - 5, 5), 30000);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-13.

### R32 — Primeiro acesso cria o administrador `admin`

**Regra implementada:** sem usuários gravados (`lerAcesso` = 'vazio' ou 'corrompido'), a tela de entrada pede nome e senha e cria o usuário `admin`, com perfil Administrador, `geracao` 0, as permissões padrão de `PERMISSOES_PADRAO` e `proximoIdUsuario: 2`. O código relê o acesso antes e depois de calcular o hash: se outra aba criou o administrador, mostra `ADMIN_JA_CRIADO` e não grava.

**Código:** `criarAdministrador`; o usuário é montado em `id: 1` e `usuario: 'admin'`.

```js
const usuario = {
  id: 1,
  usuario: 'admin',
  nome: nome.nome,
  perfil: 'administrador',
  ativo: true,
  geracao: 0,
  ...cred,
};
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-14.

### R33 — Sessão por aba, relida a cada ação, com geração

**Regra implementada:** a sessão é `{usuarioId, geracao}` no `sessionStorage` da aba (`KEY_SESSAO`). `sessaoValida` relê a sessão **e** o acesso: vale se o usuário existe, está ativo e a `geracao` é igual. `exigir` relê a sessão a cada ação. Trocar ou redefinir a senha sobe a `geracao` do usuário e derruba as outras abas dele; desativar o usuário também derruba; mudar o perfil não derruba (a aba é atualizada). Sair remove a sessão e recarrega a página.

**Limitação:** a API não tem login nem confere perfil; sessão e permissões são conferidas só no navegador, então quem usa as ferramentas do navegador pode forjar a sessão ou editar o acesso gravado, e quem alcança o servidor lê e altera os dados (ver [docs/api.md](../api.md), Limitações, e [acesso-e-perfis.md](acesso-e-perfis.md), seção 12). Por isso a regra é uma Limitação.

**Código:** `sessaoValida`, `exigir`, `encerrarSessao`.

```js
if (!u || u.ativo !== true || u.geracao !== sessao.geracao) return null;
```

**Status:** Limitação. **Defeito relacionado:** nenhum. **UC afetado:** UC-13, UC-15, UC-17, UC-18.

### R34 — Permissões por perfil, falha fechada

**Regra implementada:** o perfil define as permissões. O Administrador tem todas, fixas; `gerenciar_usuarios` é exclusiva dele e não entra na matriz. Gestor e Operador têm as permissões configuráveis gravadas (padrão: Gestor = `movimentar`, `produto_editar`, `produto_excluir` e `exportar`; Operador = `movimentar`; `restaurar` só do Administrador). Perfil desconhecido, configuração inválida ou usuário inativo: nenhuma permissão. Ver painel, produtos, movimentações, Sobre e a própria aba Perfil não exige permissão. Cada ação chama `exigir`, então esconder ou mostrar botões pelo DOM não muda o resultado.

**Código:** `permissoesDoPerfil` e `temPermissao`.

```js
if (!ehObjeto(usuario) || usuario.ativo !== true) return false;
return permissoesDoPerfil(usuario.perfil, permissoes).includes(permissao);
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-18, UC-19 (e todos os que exigem permissão).

### R35 — Sempre há um administrador ativo

**Regra implementada:** mudar o perfil ou desativar um usuário só é aceito se sobrar pelo menos um administrador ativo; senão a mudança é recusada com "É preciso manter pelo menos um administrador ativo.". A leitura do acesso também recusa um acesso sem administrador ativo ("Nenhum administrador ativo."), tratando-o como corrompido.

**Código:** `validarAlteracaoUsuario` e `validarDadosAcesso`.

```js
if (adminsAtivos === 0)
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-18.

### R36 — Validação de usuário, nome e senha

**Regra implementada:** o usuário é normalizado (sem espaços nas pontas e em minúsculas) e precisa seguir `USUARIO_FORMATO` (`/^[a-z0-9._-]{3,32}$/`) e ser único. O nome de exibição tem de 1 a 60 caracteres, sem caracteres de controle. A senha tem de 8 a 128 caracteres, não pode ter só espaços e precisa da confirmação idêntica; não sofre `trim`. As mensagens literais estão em [acesso-e-perfis.md](acesso-e-perfis.md), seção 11.

**Código:** `validarNovoUsuario`, `validarNomeExibicao` e `validarSenha`.

```js
const USUARIO_FORMATO = /^[a-z0-9._-]{3,32}$/;
```

**Status:** Correto. **Defeito relacionado:** nenhum. **UC afetado:** UC-14, UC-16, UC-17, UC-18.

## 4. Catálogo de defeitos

Os cenários abaixo partem dos dados de demonstração (`dadosExemplo`, que na v1.4 era `initialData`) e foram derivados da leitura do código, não de execução.

> [!NOTE]
> **Leitura do catálogo depois do cartão 15.** As seções "Correção (v1.5, ...)" descrevem as correções **como foram feitas**, com o estoque no `localStorage` (`persist`, `syncFromStorage` e o evento `storage`); esses nomes aparecem abaixo só como histórico "até a v1.5 sem o cartão 15". Hoje o servidor guarda o estoque (R01 a R04), as mesmas conferências rodam na API com o saldo gravado (`registrarMovimentacao`, `atualizarProduto`, `excluirProduto`) e a tela relê os dados em vez de sincronizar com o armazenamento. Os defeitos continuam corrigidos.

### D1 — Saída não reduz o estoque (corrigido na v1.5, issue #1)

**Histórico (v1.4):**

- **Onde:** `app.js` L53 (v1.4). **Gravidade:** Alta. **Plano v1.5:** cartão #1.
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
- **Efeito:** saldo, indicador de unidades (`app.js` L37, v1.4), alertas (L39–L41, v1.4) e a situação (L34, v1.4) ficam acima do real; o bloqueio de R15 só age para quantidades maiores que o saldo original.

**Correção (v1.5, issue #1):**

- `regras.js` expõe a função pura `aplicarMovimentacao(produto, tipo, quantidade)`, que não altera o produto e valida na ordem produto, tipo, quantidade, saldo. Retorna `{ ok: true, estoque }` no sucesso (entrada soma, saída subtrai) ou `{ ok: false, estoque, campo, erro }`.
- Mensagens: `Selecione um produto válido.`, `Escolha o tipo de operação: entrada ou saída.`, `Informe uma quantidade inteira maior que zero.` e `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`. Quantidade aceita: número inteiro seguro maior que zero (texto não é aceito; a interface converte com `Number`).
- `saveMovement` grava `p.stock = result.estoque` só quando `ok`; em erro o diálogo permanece aberto e nada é gravado. O diálogo mostra a prévia `Saldo atual: X un. · Após a saída: Y un.` e o erro sob Quantidade (`#move-quantity-error`).
- **Decisão registrada:** o saldo nunca fica negativo (saída maior que o saldo é bloqueada). A pergunta ao cliente ("a saída pode deixar o saldo negativo?") continua pendente; o padrão adotado é não.
- **Testes:** `test/unit/regras.test.js` (regra pura, `npm run test:unit`) e `test/e2e/movimentacao.e2e.test.js` (T1.1 a T1.6 no navegador, `npm run test:e2e`).
- **Atenção:** saldos já gravados no navegador pela v1.4 (chave `stocklab.demo.v14`) podem estar inflados. A migração (na v1.5, issue #5, ao carregar; hoje, ao importar os dados do navegador, UC-20) copia esses saldos como estão (não os corrige) e mantém a chave v14; o usuário deve conferir os saldos com a contagem física e corrigi-los pela edição do produto (ver `LEIA-ME.txt`, seção "ATENCAO AO ATUALIZAR DA VERSAO 1.4", e `CHANGELOG.md`).

### D2 — Edição não grava o preço (corrigido na v1.5, issue #3)

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2.** A edição de produto grava o preço, recusa preço inválido com erro no campo e só mostra "Produto atualizado." depois de gravar. Ver "Correção (v1.5, issue #3)" abaixo.

**Histórico (v1.4):**

- **Onde:** `app.js` L50 (v1.4). **Gravidade:** Alta. **Plano v1.5:** cartão #3.
- **Código:**

```js
if(id){const p=data.products.find(x=>x.id===id);if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}}
```

- **Comportamento atual:** o campo `#input-price` é preenchido na abertura (`app.js` L49, v1.4) e validado como número finito (`app.js` L50, v1.4), mas o valor não é copiado para o produto.
- **Cenário de reprodução:**
  1. Em Produtos, clique em "Editar" no "Mouse sem fio Pro" (preço R$ 89,90).
  2. Mude o preço para 99,90 e clique em "Salvar produto".
  3. Aparece o toast "Produto atualizado." e a tabela continua mostrando R$ 89,90.
- **Efeito:** edição de preço é perdida em silêncio; o painel (R22) e o CSV também seguem com o preço antigo.

**Correção (v1.5, issue #3):**

- `regras.js` expõe a função pura `validarPreco(preco)`, sem coerção de tipo, que retorna `{ ok: true, preco }` ou `{ ok: false, campo: 'preco', erro }`. Mensagens, na ordem de verificação: `Informe um preço maior que zero.` (vazio, não numérico, zero ou negativo), `Informe um preço de até R$ 1.000.000,00.` e `Informe o preço com no máximo 2 casas decimais.`.
- Fluxo de `saveProduct` na v1.5 (até o cartão 15, `app.js`): (1) lê os campos, converte campo vazio de preço e de quantidade em `NaN` e valida o preço com `validarPreco`; (2) se o preço for inválido, mostra o erro no campo (`#input-price-error`, `aria-invalid`, foco no campo, botão "Salvar produto" desabilitado até o usuário digitar de novo) e, se nome, SKU ou quantidade forem inválidos, mostra o toast `Revise os campos do produto.`; em qualquer erro nada é sincronizado nem gravado e o diálogo continua aberto;
  (3) `syncFromStorage()` relia o armazenamento antes de decidir; (4) edição: atribui nome, SKU, categoria, **preço** e estoque (ou, se o produto não existe, vai para D6); cadastro: o `id` é calculado sobre os dados sincronizados; (5) `persist()` retornava `true`/`false`; (6) o toast de sucesso (`Produto atualizado.` ou `Produto cadastrado.`) só aparecia se a gravação deu certo. **Hoje:** a tela valida (`validarProduto`) e envia à API (`PUT` ou `POST /api/produtos`); o servidor valida de novo, atribui nome, SKU, categoria e preço (o estoque só no cadastro) e grava; o toast de sucesso só aparece depois da resposta de sucesso, e com falha o erro aparece sob o campo ou em toast (R04, R11).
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

- **Onde:** `app.js` L38 (v1.4). **Gravidade:** Alta. **Plano v1.5:** cartão #2.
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
- **Sincronização:** até a v1.5 sem o cartão 15, `syncFromStorage()` ao abrir e ao confirmar, antes de decidir. **Hoje** a API decide com o que está gravado (404 se o produto sumiu, 409 se apareceram movimentações) e a tela relê os dados; nada gravado por outro navegador é sobrescrito, porque as alterações passam pela fila do servidor.
- **Produto não encontrado** (excluído em outro navegador, ao abrir ou, pelo 404 da API, ao confirmar): alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." com só o botão "Fechar"; nada é gravado e não aparece "Produto excluído.".
- **Gravação:** até a v1.5 sem o cartão 15, `persist()` era checado e, se falhasse, o produto voltava à lista (rollback em memória). **Hoje** a tela só considera excluído o que a API confirmou: com falha, o diálogo continua aberto, o erro permanece e não há "Produto excluído." (R04).
- **Foco e teclado:** o foco inicial vai para "Cancelar" (o botão seguro); Esc cancela sem excluir; ao fechar (`restoreRemoveFocus`), o foco volta ao "Excluir" da mesma linha, ou ao da linha que ocupou o lugar dela, ou ao campo de busca se não restar linha.
- **Contagem** (`contarMovimentacoes`, `regras.js`): até a #4, por nome (`m.product === produto.name`), com 3 limitações (nome repetido, produto renomeado e produto novo que herda o histórico). **Desde a #5, por id** (`m.produtoId === produto.id`, igualdade estrita), sem essas limitações; movimentações migradas sem vínculo (`produtoId: null`) não contam para nenhum produto.
- **Nota para a issue #5 (feita na v1.5, issue #5):** a 2ª frase do aviso foi trocada pelo texto do protótipo, o critério de `contarMovimentacoes` passou a ser o id e os testes EX4, EX5, C4 e C5 foram atualizados.
- **Pergunta ao cliente (aberta):** excluir ou inativar produto que tem histórico? Se o cliente quiser inativar (`ativo: false`), vira nova demanda; a #4 entrega só a confirmação.
- **Testes:** `test/unit/regras.test.js` (C1–C9, U20) e `test/e2e/exclusao.e2e.test.js` (EX1–EX18); EV4, EV7 e EP8 foram adaptados ao diálogo. Na #5, EX3, EX4, EX9 e os textos do aviso (EX4, EX5) foram adaptados (ver D5).

**Histórico (v1.4):**

- **Onde:** `app.js` L51 e L59 (v1.4). **Gravidade:** Média. **Plano v1.5:** cartão #4.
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
> **Corrigido na v1.5 (issue #5) — D5.** A movimentação guarda `produtoId`; o histórico resolve o nome pelo id; os dados da v1.4 eram migrados para a chave `stocklab.demo.v15` (hoje, pela importação do UC-20).

**Correção (v1.5, issue #5):**

- **Modelo da movimentação:** `{ id, produtoId, type, quantity, note, date }`; o campo `product` deixou de existir. `produtoId` é inteiro seguro > 0, ou `null` só em movimentação migrada que não pôde ser ligada a um produto; nesse caso ela também guarda `produtoNome` (o nome gravado na v1.4) e `semVinculo` (`'nome-inexistente'` ou `'nome-repetido'`). **Sem snapshot do nome** nas movimentações novas: o protótipo mostra só o chip e o id, e guardar o nome reabriria a confusão "nome antigo × nome atual". **Sem `saldoApos`** (a issue o sugere): adiado por YAGNI (a #13 usa a soma das saídas por produto; a migração não teria como preenchê-lo de forma verdadeira para a v1.4; acrescentar um campo opcional depois é aditivo). **Nomes físicos mantidos:** `type`, `quantity`, `note` e `date` ficaram em inglês, em vez de `tipo`, `quantidade`, `observacao` e `data` da issue (simetria com `products`, menor superfície de mudança no cartão de maior risco); os campos novos seguem o vocabulário em português. Os dois desvios foram registrados no PR para decisão do PO.
- **Exibição pelo id** (`produtoDaMovimentacao`, `regras.js`, usada em `render` e `renderMovements`): produto existe: o **nome atual** (renomear reflete no histórico, T5.1); `produtoId` sem produto: chip neutro "Produto removido" com o detalhe "id N" (T5.2); migrada sem vínculo: chip "Produto removido" (nome inexistente) ou "Produto não identificado" (nome repetido) com o detalhe "nome registrado: <nome>". Todo texto é escapado (`escape`).
- **Contagem por id:** `contarMovimentacoes` usa `m.produtoId === produto.id`. O aviso do diálogo de exclusão ganhou o texto novo (ver D4).
- **Aviso da carga** (até a v1.5 sem o cartão 15; `#storage-alert`, `role="alert"`): migração "Os dados da versão 1.4 foram atualizados para a versão 1.5." (com N > 0 sem vínculo: "... Movimentações sem produto correspondente: N. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado"."); v15 ilegível "Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo."; v1.4 ilegível "Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo." Hoje a tela mostra, no lugar desses avisos, a faixa de dados antigos do navegador (`#migracao-alert`, UC-20) e, para o `dados.js` ilegível, o servidor não sobe (R02).
- **Chave nova (histórico):** `stocklab.demo.v15` (R01). A v14 é só lida, **nunca** gravada nem apagada, nem por "Restaurar dados". Hoje o estoque está no `dados.js` e as chaves do navegador só alimentam a importação (UC-20); a tela as renomeia para `.importado` ou `.descartado` depois da decisão.
- **Migração** (`migrarV14paraV15`, função pura): na v1.5 rodava **uma vez** na carga (depois de gravada a v15, a v14 não era mais consultada); hoje roda na **importação** (`POST /api/dados/importar`, UC-20), pedida pela pessoa, e é **tudo-ou-nada** (forma inválida recusa tudo; nada é migrado). Três regras, por movimentação, com igualdade **exata** do nome (sem trim, sensível a maiúsculas): 1 produto com o nome, liga ao id; nenhum produto com o nome (excluído ou renomeado na v1.4), `produtoId: null` + `nome-inexistente`; 2 ou mais produtos, `produtoId: null` + `nome-repetido` (**não escolhe** nenhum). `id`, `type`, `quantity`, `note` e `date` são copiados como estão; produtos são copiados com todos os campos; contadores = maior id + 1. Detalhes em [modelo-de-dados.md](modelo-de-dados.md) §4.1.
- **Dados corrompidos (T5.5):** até a v1.5 sem o cartão 15, v15 ilegível: cópia em `stocklab.demo.v15.corrompido` **antes** de qualquer gravação, dados de exemplo e aviso; a carga não sobrescrevia a v15. **Hoje:** `dados.js` ilegível: cópia `dados.js.corrompido-<carimbo>` e o servidor não sobe (R02). A tela nunca fica em branco (forma validada antes de renderizar).
- **Limitações:** (1) uma **aba antiga** ainda aberta com o código da v1.4 continua gravando na v14; o que for feito nela depois da migração não aparece na v1.5 (fechar abas antigas antes de abrir a nova; ver LEIA-ME); (2) voltar ao código anterior (rollback) relê a v14, sem o que foi feito depois da migração; (3) as datas dos exemplos da v1.4 não têm fuso e as novas são UTC (a migração não normaliza `date`); (4) os ids de produtos excluídos **na v1.4** são desconhecidos (a v1.4 não guardava contador): a migração parte de `maior id + 1`; (5) preços e estoques fora do domínio não são saneados (a migração copia os produtos como estão); (6) produto renomeado **na v1.4** tem movimentações com o nome antigo, e elas aparecem como "Produto removido" mesmo que o produto exista (a v1.4 não guardava o vínculo); (7) movimentações sem vínculo não contam para nenhum produto (impacta o consumo médio da #13).
- **Testes:** `test/unit/regras.test.js` (M1–M11, VD1–VD8, PM1–PM7, C1–C9, C5b, U20) e `test/e2e/historico.e2e.test.js` (EH1–EH16); EX3, EX4, EX9 e os textos do aviso adaptados.

**Histórico (v1.4):**

- **Onde:** `app.js` L53 (v1.4, gravava `product:p.name`) e L51 (v1.4) (excluir não tocava em `movements`). **Gravidade:** Média. **Plano v1.5:** cartão #5.
- **Código:**

```js
product:p.name,type,quantity,note,date:new Date().toISOString()
```

- **Comportamento (v1.4):** o histórico exibia o texto gravado (`app.js` L43 e L48, v1.4), sem consultar `data.products`.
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

- **Onde:** `app.js` L50 (v1.4). **Gravidade:** Baixa. **Plano v1.5:** citado no cartão #3 ("Produto não encontrado").
- **Código:**

```js
const p=data.products.find(x=>x.id===id);if(p){...}}else{...}persist();render();$('product-dialog').close();notify(id?'Produto atualizado.':'Produto cadastrado.');
```

- **Comportamento atual:** se `find` não achar o produto, nada é alterado, mas o fluxo segue, grava e mostra o toast de sucesso.
- **Cenário de reprodução:** pela interface normal não é alcançável (o id vem de uma linha existente, e o diálogo é modal); só com alteração manual do campo oculto `#product-id` (`index.html` L51, v1.4) por DevTools.
- **Efeito:** mensagem de sucesso enganosa.

**Correção (v1.5, issue #3):**

- Na v1.5, `saveProduct` chamava `syncFromStorage()` antes de decidir (o mesmo padrão de `saveMovement`, issue #1) e só então procurava o produto com `find`. Se não achava: `render()` (a linha some da tabela) e `showProductNotFound()`, sem `persist()` e sem toast de sucesso. Sem esse sincronismo, a aba que ainda não tinha processado o evento `storage` regravaria os dados inteiros e **recriaria** o produto excluído. **Hoje** isso não é possível: a API só atualiza o que existe no `dados.js` (404 "Produto não encontrado." se sumiu) e a tela mostra o mesmo alerta (`showProductNotFound`).
- Texto do alerta (`#product-form-alert`, `role="alert"`, no topo do diálogo): `Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.`. Os campos e os botões Cancelar e "Salvar produto" ficam ocultos; resta só o botão "Fechar" (`#product-close-btn`), que recebe o foco. Ao abrir o diálogo de novo, `resetProductDialog()` restaura o estado normal.
- **Observação:** o cenário **é alcançável com dois navegadores ou duas abas** (T3.5): numa aba abre-se a edição do produto e, em outra, exclui-se o produto; ao salvar na primeira, aparece o alerta. Não depende só do DevTools, como se supunha na v1.4.
- Não coberto aqui: o diálogo aberto não é fechado nem avisado quando o produto some (só quando se tenta salvar), e a exclusão ainda não sincronizava antes de agir (issue #4) (resolvido na v1.5 pela issue #4).
- **Testes:** `test/e2e/produto.e2e.test.js` (EP8 com duas abas, EP9 sem evento `storage`, EP10).

### D7 — Tipo de movimentação: rótulos divergentes entre painel e histórico (parcialmente corrigido na v1.5, issue #29)

> [!NOTE]
> **Parcialmente corrigido na refatoração (issue #29).** O tipo inválido não entra mais: `aplicarMovimentacao` o recusa e a carga também (R19). Mas uma movimentação gravada **sem** o campo `type` (aceita pela carga, caso M5) ainda aparece como "Entrada" no painel (`linhaMovimentoPainel`; `m.type === 'saida' ? 'Saída' : 'Entrada'`) e como "Saída" no histórico (`linhaMovimentoTabela`; `m.type === 'entrada' ? 'Entrada' : 'Saída'`). O texto abaixo descreve a v1.4.

- **Onde:** `app.js` L53, L43 e L48 (v1.4). **Gravidade:** Baixa (o HTML só oferece `entrada` e `saida`, v1.4).
- **Código:**

```js
// v1.4
m.type==='saida'?'Saída':'Entrada'        // app.js L43 (v1.4, painel)
m.type==='entrada'?'Entrada':'Saída'      // app.js L48 (v1.4, histórico)
```

- **Comportamento atual:** o painel trata qualquer valor diferente de `saida` como Entrada (e prefixa `+`); o histórico trata qualquer valor diferente de `entrada` como Saída.
  Um tipo desconhecido aparece como "Entrada" no painel e "Saída" no histórico, sem alterar o saldo (`app.js` L53, v1.4).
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

### D9 — Busca sensível a maiúsculas e acentos (corrigido no cartão 23, issue #25)

> [!NOTE]
> **Corrigido no cartão 23 (issue #25).** `normalizarTexto` (`regras.js`) tira acentos, converte para minúsculas e remove espaços nas pontas do termo e de nome, SKU e categoria; `filtrarProdutos` usa a função (ver R24). Tela, API e CSV compartilham a regra.
> **Testes:** `test/unit/regras.test.js` (RP7, RP7b, RP7c); `test/api/produtos.test.js`; `test/e2e/busca.e2e.test.js` (EB1 a EB7).

**Histórico (v1.4):**

- **Onde:** `filtrarProdutos`; na v1.4, `app.js` L46 (v1.4). **Gravidade:** Baixa. **Plano v1.5:** fora do escopo.
- **Código:**

```js
// v1.4
(!query||p.name.includes(query)||p.sku.includes(query))
```

- **Cenário de reprodução:** digite `notebook` (minúsculas): nenhum resultado, pois o nome é "Notebook Slim 14". Digite `informatica` na busca: não encontra por categoria (a categoria só filtra via select) e SKU/nome sem acento não casam com texto acentuado. Para acentos, busque `Teclado compacto` por `compácto`: não encontra.
- **Efeito:** busca pouco tolerante; o usuário pode achar que o produto não existe.

### D10 — IDs por `max+1` podem ser reutilizados (corrigido na v1.5, issue #5)

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10.** Com o vínculo por id (D5), reaproveitar o id de um produto excluído faria o produto novo herdar o histórico do excluído; por isso D10 foi corrigido junto.

**Correção (v1.5, issue #5):** o objeto salvo guarda `proximoIdProduto` e `proximoIdMovimentacao`; novo produto/movimentação usa o contador e o incrementa; excluir não decrementa. Piso defensivo na carga (`validarDadosV15`): o contador nunca é menor que o maior id usado + 1 (nem que o maior `produtoId` das movimentações + 1), mesmo em dado editado à mão. "Restaurar dados" volta os contadores a 9 e 4. Limitação: ids de produtos excluídos na v1.4 são desconhecidos; a migração parte de `maior id + 1` (sem efeito: movimentações sem vínculo têm `produtoId: null`). Testes: VD2–VD4, C5b e EH4.

**Histórico (v1.4):**

- **Onde:** `app.js` L50 e L53 (v1.4). **Gravidade:** Baixa. **Plano v1.5:** fora do escopo (corrigido junto com D5, cartão #5).
- **Código:**

```js
// v1.4
id:Math.max(0,...data.products.map(p=>p.id))+1
```

- **Cenário de reprodução (v1.4):** exclua o produto de maior id ("Webcam Full HD", id 8) e cadastre um novo: ele recebia o id 8. Como as movimentações usavam o nome (D5), isso não vinculava nada de forma indevida, mas
  o id é reaproveitado. Para movimentações o efeito é só teórico, pois a interface não exclui movimentações (apenas "Restaurar dados" recria tudo).
- **Efeito:** risco futuro se algo passar a referenciar o id (por exemplo, o cartão #5).

### D11 — `tab()` com nome inexistente lança `TypeError` (corrigido na v1.5, issue #29)

> [!NOTE]
> **Corrigido na refatoração (issue #29).** `tab` começa com uma guarda: um nome que não é chave de `TITULOS_ABAS` é ignorado, sem efeito colateral (`Object.prototype.hasOwnProperty.call(TITULOS_ABAS, name)`). Nomes como `inexistente`, `constructor` e `__proto__` também são ignorados. a variável que guardava a aba atual deixou de existir e os títulos agora vêm de `TITULOS_ABAS`. Cobertura: RF4 e RF5 em `test/e2e/refatoracao.e2e.test.js`.

**Histórico (v1.4):**

- **Onde:** `app.js` L33 (v1.4). **Gravidade:** Baixa. **Plano v1.5:** não tratado.
- **Código:**

```js
// v1.4
const [crumb,title,desc]=titles[name];
```

- **Comportamento (v1.4):** a função `tab` alternava as classes dos botões e das seções, e só depois desestruturava `titles[name]`. Para nome fora de `inicio`, `produtos`, `movimentacoes`, `sobre`, o valor era `undefined` e a desestruturação lançava `TypeError`, antes de `render()`. Nesse ponto todas as seções já ficavam ocultas.
- **Cenário de reprodução (v1.4):** só alcançável se um elemento com `data-tab` ou `data-open-tab` inválido fosse adicionado ao HTML.
- **Efeito (v1.4):** tela em branco na área de conteúdo até uma navegação válida.

### D12 — CSV exporta preço bruto com ponto decimal

- **Onde:** `montarCsvProdutos`; na v1.4, `app.js` L54 (v1.4). **Gravidade:** Baixa. **Plano v1.5:** fora do escopo ("melhorias do CSV"). **Status:** corrigido no cartão 24 (o trecho abaixo é o código antigo).
- **Código:**

```js
// v1.4
const lines=filtered().map(p=>[p.sku,p.name,p.category,p.price,p.stock]);
```

- **Exemplo de linha real (Notebook Slim 14):**

```text
"INF-101";"Notebook Slim 14";"Informática";"2899.9";"7"
```

- **Comportamento atual:** `String(2899.9)` gera `2899.9` (ponto decimal, sem zero final, sem símbolo); todas as células entre aspas.
- **Efeito:** em planilha com configuração pt-BR e separador `;`, o ponto pode não ser lido como decimal e a célula pode ser tratada como texto.

### D13 — Dados de demonstração inconsistentes

- **Onde:** `dadosExemplo` (`server/src/dados-exemplo.js`); na v1.4, `initialData`, `app.js` L7–L19 (v1.4). **Gravidade:** Informativo. **Plano v1.5:** não tratado.
- **Comportamento atual:** o estoque de cada produto é um literal; não é derivado das movimentações de exemplo. Por exemplo, o Mouse tem estoque 3 e uma saída de 2 registrada (L8 e L17 do `app.js` da v1.4, hoje em `dadosExemplo`), sem relação calculada entre os dois.
- **Efeito:** o histórico de demonstração não "fecha" com os saldos. É um dado de exemplo, não um erro de lógica.

### D14 — Foco da busca sem indicador e variáveis CSS sem uso

- **Onde:** `.searchbox input` e `:root`. **Gravidade:** Baixa. **Plano v1.5:** fora do escopo ("reestruturação do CSS e acessibilidade").
- **Código:**

```css
.searchbox input{width:100%;border:0;outline:none;height:40px;font:inherit;color:var(--text)}
:root{--navy:#0d1730;...;--purple:#e9e7fd;...;--white:#fff;--green:#167e59;--red:#be4a42;...}
```

- **Comportamento atual:** `outline:none` remove o contorno de foco do campo de busca. Em `styles.css` não há uso de `var(--purple)`, `var(--white)` nem `var(--green)`: as três variáveis são declaradas e não consumidas. `var(--red)` é usada 8 vezes (por exemplo em `.field-error`, `.form-alert` e `.button.danger`) e não é mais variável morta.
- **Efeito:** usuários de teclado perdem a indicação de foco nesse campo; o CSS carrega valores mortos.
- **Observação:** `#page-title:focus{outline:none}` é intencional: o título recebe foco programático depois do login (`iniciarPainel(s, true)` chama `focus()` em `page-title`) e não é um controle de teclado.

## 5. Matriz de rastreabilidade

| Regra | Defeito | UC | Código |
|---|---|---|---|
| R01 | D5 (corrigido) | UC-12 | `atualizar`, `gravar`, `guardarBackup` (`dados.repository.js`); histórico: `KEY`, `KEY_V14`, `KEY_CORROMPIDO`, `persist`; v1.4: `app.js` L4, L29 (v1.4) |
| R02 | D5 (corrigido) | UC-01, UC-12 | `carregar` e `interpretar` (`dados.repository.js`), `validarDadosV15`, `migrarV14paraV15`, `camposDaMovimentacaoValidos`; histórico: `readStorage`; v1.4: `app.js` L27–L28 (v1.4) |
| R03 | — | UC-01, UC-12 | `iniciarPainel`, `carregarInicial`, `carregarDados`; histórico: `aplicarCarga`; v1.4: `app.js` L64 (v1.4) |
| R04 | — | UC-12 | `gravar`, `atualizar`, `tratarErros` (servidor); `enviar`, `chamarApi`, `saveProduct`, `confirmRemoveProduct`, `saveMovement` e `restaurarDados` (`app.js`); histórico: `persist`; v1.4: `app.js` L29 (v1.4) |
| R05 | — | UC-04, UC-05 | `validarProduto`, `saveProduct`, `mostrarErrosProduto`, `criarProduto`, `atualizarProduto`; v1.4: `app.js` L50, `index.html` L51 (v1.4) |
| R06 | D2 (corrigido) | UC-04, UC-05 | `validarPreco`, `validarProduto`, `saveProduct` e os serviços de produto; v1.4: `app.js` L50, `index.html` L51 (v1.4) |
| R07 | — | UC-04, UC-05 | `validarProduto`, `saveProduct`, `criarProduto` (`validarCamposProduto`, obsoleta); v1.4: `app.js` L50, `index.html` L51 (v1.4) |
| R08 | — | UC-03, UC-04, UC-05 | `CATEGORIAS`, `validarProduto`, `preencherCategorias`, `openProduct`; v1.4: `app.js` L49, L50 (v1.4), `index.html` L41, L51 (v1.4) |
| R09 | D8 (corrigido) | UC-04, UC-05 | `validarProduto`, `skusDuplicados`, `atualizarAvisoSku`; v1.4: `app.js` L50 (v1.4) |
| R10 | D10 (corrigido) | UC-04, UC-07 | `criarProduto`, `registrarMovimentacao` e `validarDadosV15`; v1.4: `app.js` L50, L53 (v1.4) |
| R11 | D2, D6 (corrigidos) | UC-05 | `saveProduct`, `atualizarProduto`; v1.4: `app.js` L50 (v1.4) |
| R12 | D4 (corrigido), D5 (corrigido) | UC-06 | `removeProduct`, `confirmRemoveProduct`, `falhaDeRemocao`, `excluirProduto` e `contarMovimentacoes`; v1.4: `app.js` L51, L59 (v1.4) |
| R13 | — | UC-07 | `openMovement`; v1.4: `app.js` L52 (v1.4) |
| R14 | — | UC-07 | `aplicarMovimentacao`, `saveMovement`, `registrarMovimentacao`; v1.4: `app.js` L53 (v1.4) |
| R15 | D1 | UC-07 | `aplicarMovimentacao`, `saveMovement`, `registrarMovimentacao`; v1.4: `app.js` L53 (v1.4) |
| R16 | — | UC-07 | `aplicarMovimentacao`, `saveMovement`, `registrarMovimentacao`; v1.4: `app.js` L53 (v1.4) |
| R17 | D1 | UC-07 | `aplicarMovimentacao`, `saveMovement`, `registrarMovimentacao`; v1.4: `app.js` L53 (v1.4) |
| R18 | D5 (corrigido) | UC-07, UC-08 | `registrarMovimentacao` e `produtoDaMovimentacao`; v1.4: `app.js` L53 (v1.4) |
| R19 | D7 (parcial) | UC-07, UC-08, UC-01 | `aplicarMovimentacao`, `camposDaMovimentacaoValidos`; v1.4: `app.js` L53, L43, L48 (v1.4) |
| R20 | — | UC-01, UC-03 | `obterSituacao`, `ESTOQUE_MINIMO_PADRAO`; v1.4: `app.js` L34, L39, L40 (v1.4) |
| R21 | — | UC-01 | `produtosEmAlertaComMinimo`; v1.4: `app.js` L39–L41 (v1.4) |
| R22 | D3 (corrigido) | UC-01 | `desenharPainel`, `calcularValorEmEstoque` e `gerarResumo` (API); v1.4: `app.js` L38 (v1.4) |
| R23 | — | UC-01 | `ultimasMovimentacoes`, `RECENTES_NO_PAINEL`, `carregarDados`; v1.4: `app.js` L42–L43 (v1.4) |
| R24 | D9 | UC-03, UC-09 | `filtrarProdutos`; v1.4: `app.js` L46 (v1.4) |
| R25 | — | UC-03, UC-09, UC-01 | `renderProducts`, `exportCsv`, `comProtecao(renderProducts)`; v1.4: `app.js` L47, L54, L60 (v1.4) |
| R26 | D12 | UC-09 | `montarCsvProdutos`, `exportCsv`; v1.4: `app.js` L54 (v1.4) |
| R27 | — | UC-10, UC-20 | `restaurarDados`, `apiRestaurarDados`, `importarDadosAntigos`, `exigir('restaurar')`; servidor: `restaurarDados` e `importarDados` (`estoque.service.js`); v1.4: `app.js` L63 (v1.4) |
| R28 | — | UC-01, UC-03, UC-07, UC-08 | `escape`; v1.4: `app.js` L25 (v1.4), L41, L43, L47, L48, L52 |
| R29 | — | todos com mensagem | `notify` (`app.js`, fila de avisos, issue #27); v1.4: `app.js` L32 (v1.4) |
| R30 | — | UC-13 | `entrarComSenha`, `CREDENCIAL_FICTICIA`, `LOGIN_INVALIDO` |
| R31 | — | UC-13 | `atrasoLogin`, `lerTentativas` |
| R32 | — | UC-14 | `criarAdministrador` |
| R33 | — | UC-13, UC-15, UC-17, UC-18 | `sessaoValida`, `exigir`, `encerrarSessao` |
| R34 | — | UC-18, UC-19 | `permissoesDoPerfil`, `temPermissao`, `aplicarPermissoes` |
| R35 | — | UC-18 | `validarAlteracaoUsuario`, `validarDadosAcesso` |
| R36 | — | UC-14, UC-16, UC-17, UC-18 | `validarNovoUsuario`, `validarNomeExibicao`, `validarSenha` |

Defeitos sem regra própria: D11 (corrigido, `tab`, UC-02), D13 (`dadosExemplo`, UC-10 e UC-01), D14 (`styles.css`, UC-03).

## 6. Constantes de negócio embutidas

| Constante | Valor | Onde | Observação |
|---|---|---|---|
| Estoque mínimo padrão | 5 | `ESTOQUE_MINIMO_PADRAO` | Uma ocorrência só; usada por `calcularEstoqueMinimo` e `obterSituacao`. Na v1.4 eram três literais (`app.js` L34, L39, L40, v1.4). |
| Categorias | Informática, Escritório, Acessórios | `CATEGORIAS` | Lista única, usada por `preencherCategorias` para `category-filter` e `input-category` e por `validarProduto`. Na develop sem o cartão 21 eram duas listas escritas no HTML. |
| Categoria padrão | "Informática" | `CATEGORIAS[0]`, em `openProduct` | Usada ao abrir um novo cadastro. |
| Limites do nome e do SKU | 70 e 20 caracteres | `PRODUTO_NOME_MAXIMO` e `SKU_MAXIMO` | O SKU é medido depois de normalizado (`normalizarSku`); o `maxlength` do HTML repete os valores. |
| Duração do aviso | sucesso 3500 ms; aviso 7000 ms; erro até fechar | `AVISOS` (`app.js`), em `notify` | |
| Limite da observação da movimentação | 80 na tela; 200 na API | `maxlength` de `move-note`; `OBSERVACAO_MAXIMO` (`movimentacoes.service.js`) | A API aceita mais do que o campo da tela. |
| Corpo das requisições | 100 kb; 5 MB na importação | `express.json` (`server/app.js`, `LIMITE_IMPORTACAO`) | |
| Backups do `dados.js` | os 10 mais recentes | `MAXIMO_BACKUPS` (`dados.repository.js`) | Em `server/data/backup/`, um por gravação. |
| Movimentações recentes no painel | 4 | `RECENTES_NO_PAINEL` | Passada a `ultimasMovimentacoes`. |
| Nome do arquivo CSV | `stocklab-produtos-AAAA-MM-DD.csv` | `nomeArquivoCsv('stocklab-produtos', hoje)`, em `exportCsv` | Data local. |
| Teto de preço unitário | R$ 1.000.000,00 | `PRECO_MAXIMO` | Inclusivo; decisão a confirmar com o cliente. |
| Casas decimais do preço | 2 | `regras.js` (`validarPreco`) | Mais de 2 casas é recusado, não arredondado. |
| Arquivo do estoque | `server/data/dados.js` | `criarRepositorio` (`dados.repository.js`) | Desde o cartão 15; o estoque saiu do `localStorage`. |
| Cópia de dados ilegíveis | `dados.js.corrompido-<carimbo>` | `carregar` (`dados.repository.js`) | O servidor não sobe e mantém o arquivo como está (R02). |
| Chaves antigas do estoque (só importação) | `stocklab.demo.v15` e `stocklab.demo.v14` | `DADOS_ANTIGOS` (`app.js`) | Só lidas por `lerDadosAntigos`; renomeadas para `.importado` ou `.descartado` (UC-20). Na v1.4 a chave era `stocklab.demo.v14` (`app.js` L4, v1.4). |
| Rótulos do histórico sem produto | "Produto removido", "Produto não identificado" | `produtoDaMovimentacao` (`regras.js`) | Detalhe: "id N" ou "nome registrado: <nome>". |
| Chave dos usuários e permissões | `stocklab.acesso.v15` | `KEY_ACESSO` | Em `localStorage`. |
| Cópia de acesso ilegível | `stocklab.acesso.v15.corrompido` | `KEY_ACESSO_CORROMPIDO` | Cópia do texto de acesso que não pôde ser lido. |
| Chave da sessão (por aba) | `stocklab.sessao.v15` | `KEY_SESSAO` | Em `sessionStorage`. |
| Chave das tentativas de login (por aba) | `stocklab.tentativas.v15` | `KEY_TENTATIVAS` | Em `sessionStorage`. |
| Aviso da tela de entrada (uso único) | `stocklab.aviso-login.v15` | `KEY_AVISO_LOGIN` | Em `sessionStorage`. |
| Iterações do PBKDF2 | 600 000 | `ITERACOES_PBKDF2` | Faixa aceita na leitura: 100 000 a 5 000 000 (`ITERACOES_MINIMO`, e `ITERACOES_MAXIMO`). |
| Formato do usuário | 3 a 32 caracteres, `a-z 0-9 . _ -` | `USUARIO_FORMATO` | |
| Nome de exibição | até 60 caracteres | `NOME_MAXIMO` | |
| Senha | 8 a 128 caracteres | `SENHA_MINIMO` e `SENHA_MAXIMO` | |
| Atraso do login | 0 até 4 falhas; 1, 2, 4, 8 e 16 s; teto de 30 s | `atrasoLogin` | Ver R31. |
