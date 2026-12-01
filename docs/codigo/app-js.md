# app.js — Referência do código JavaScript

Versão documentada: StockLab v1.4 (app.js 65 linhas, index.html 54 linhas, styles.css minificado)

[Voltar ao README](README.md)

> **Nota de versão (v1.5).** As referências `Lnn` deste documento são da v1.4 original (commit `ceb1b68`); após a formatação
> Prettier da v1.5 os números de linha mudaram. Seções atualizadas na v1.5: 4.6 (`persist`, issue #3), 4.7 (mensagens), 4.10 (`render`, `#metric-value`, issue #2), 4.14 e 4.15
> (`openProduct` e `saveProduct`, issue #3, com as funções auxiliares do diálogo de produto), 4.17, 4.18,
> 5 (eventos do diálogo de movimentação e `#input-price`), 7.2 (nota), 7.3 e a subseção `regras.js` (4.22, com `aplicarMovimentacao`,
> `calcularValorEmEstoque` e `validarPreco`). A issue #4 (exclusão com confirmação) acrescentou a constante `PRODUTO_NAO_ENCONTRADO`, o estado `removeTarget`, as
> funções `movementWarning`, `resetRemoveDialog`, `showRemoveNotFound`, `confirmRemoveProduct` e `restoreRemoveFocus`, mudou `removeProduct` (4.16, agora só abre
> a confirmação) e acrescentou `contarMovimentacoes` à seção 4.22, aos listeners (5) e ao fluxo 7.4. A regra de movimentação e o cálculo do valor em estoque saíram do `app.js` e vivem em `regras.js` (a seção 1 continua
> válida para o restante: `app.js` não exporta nada nem escreve em `window`; apenas lê `window.StockLabRegras`).
>
> **Issue #5 (histórico por id e migração, v1.5).** Acrescentou as constantes `NECESSARIAS`, `KEY_V14`, `KEY_CORROMPIDO` e os 4 avisos da carga, as funções `interpretar`, `readStorage` (validando com `validarDadosV15`), `carregar` e `movimentoPainel`, e o bloco final "Fim da carga". Mudou: a guarda de carga (exige as 7 funções de `regras.js`), `KEY` (agora `stocklab.demo.v15`), `initialData` (movimentações com `produtoId` e contadores 9 e 4), `render` e `renderMovements` (nome pelo id, com `produtoDaMovimentacao`), `saveProduct` e `saveMovement` (contadores de id), `movementWarning` (texto novo) e o reset (esconde o aviso da carga). Nenhum `removeItem`: a chave v14 nunca é apagada. `regras.js` ganhou `migrarV14paraV15`, `validarDadosV15` e `produtoDaMovimentacao`, e `contarMovimentacoes` passou a contar por id (4.22). Código novo é citado pelo nome da função; as `Lnn` continuam sendo da v1.4.

Este documento descreve o que o `app.js` faz hoje, função por função, com a linha do código em cada afirmação.
Defeitos são descritos como estão, em caixas padronizadas, sem correção no texto. Os IDs `UC-xx`, `Rxx` e `Dx`
seguem o catálogo do conjunto (ver [casos-de-uso.md](casos-de-uso.md) e [regras-de-negocio.md](regras-de-negocio.md)).
A estrutura dos dados está em [modelo-de-dados.md](modelo-de-dados.md), os ids e a marcação do HTML em
[interface-html.md](interface-html.md) e as classes de estilo em [css.md](css.md).

## 1. Visão geral

- Todo o código está numa IIFE (função anônima autoinvocada) que vai de `app.js` L2 a L65, com `'use strict'` em L3.
  Nada é exportado e nada é escrito em `window`: não há globais criadas pelo arquivo.
- Não há módulos (`import`/`require`) nem chamadas de rede (`fetch`, `XMLHttpRequest`). O único armazenamento é o `localStorage` (L27, L29).
- O script é carregado com `defer` em `index.html` L9, portanto o DOM já existe quando o código roda. As chamadas `$('...')` de L58 a L63 e a primeira `render()` (L64) dependem disso.
- Estilo do código: funções pequenas, várias instruções por linha (L33, L50 e L53 concentram dezenas de instruções), HTML montado por template string e injetado com `innerHTML`.
- Não há autenticação, perfis nem checagem de permissão: qualquer usuário executa qualquer ação.

### 1.1 Dependências de runtime

| Recurso | Onde é usado |
|---|---|
| DOM: `document.getElementById`, `querySelectorAll`, `classList`, `dataset`, `closest`, `createElement`, `addEventListener` | L22, L33, L55–L63, L54 |
| `localStorage` (`getItem`, `setItem`) | L27, L29 |
| `JSON.parse` / `JSON.stringify` | L27, L29 |
| `Number.prototype.toLocaleString('pt-BR', ...)` e `Date.prototype.toLocaleDateString/toLocaleString('pt-BR')` | L23, L24, L43, L48 |
| `window.confirm` | L63 |
| `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL` | L54 |
| `HTMLDialogElement.showModal()` e `close()` | L49, L50, L52, L53, L57 |
| `setTimeout` / `clearTimeout` | L32, L54 |

## 2. Mapa do arquivo por linhas

| Linhas | Conteúdo |
|---|---|
| L1 | Comentário de cabeçalho: `StockLab v1.4 - cenário fictício para continuidade de projeto.` |
| L2–L3 | Abertura da IIFE e `'use strict'` |
| L4 | Constante `KEY` (chave do `localStorage`) |
| L5–L21 | `initialData`: dados de demonstração (8 produtos, 3 movimentações) |
| L22–L25 | Helpers: `$`, `money`, `number`, `escape` |
| L26–L29 | Estado `data`, carga do `localStorage` (L27–L28) e `persist` (L29) |
| L30–L34 | Estado de UI (`currentTab`, `notificationTimer`), `notify` (L32), `tab` (L33), `status` (L34) |
| L35–L48 | Renderização: `render` (L35–L45), `filtered` (L46), `renderProducts` (L47), `renderMovements` (L48) |
| L49–L51 | Produtos: `openProduct`, `saveProduct`, `removeProduct` |
| L52–L53 | Movimentações: `openMovement`, `saveMovement` |
| L54 | Exportação: `exportCsv` |
| L55–L63 | Registro de listeners |
| L64 | Inicialização: `render()` |
| L65 | Fechamento da IIFE: `})();` |

## 3. Constantes e estado de módulo

| Nome | Linha | Tipo | Valor / papel |
|---|---|---|---|
| `KEY` | L4 | `const string` | v1.5: `'stocklab.demo.v15'`, chave do `localStorage` (R01); v1.4: `'stocklab.demo.v14'` |
| `KEY_V14` | v1.5 | `const string` | `'stocklab.demo.v14'`: só `getItem`, uma vez, para migrar; nunca gravada nem apagada |
| `KEY_CORROMPIDO` | v1.5 | `const string` | `'stocklab.demo.v15.corrompido'`: recebe a cópia literal da v15 ilegível (`setItem` na carga) |
| `AVISO_CORROMPIDO`, `AVISO_CORROMPIDO_SEM_COPIA`, `AVISO_V14_ILEGIVEL`, `AVISO_MIGRADO` | v1.5 | `const string` | Textos do aviso da carga (`#storage-alert`); literais em [regras-de-negocio.md](regras-de-negocio.md) (D5) |
| `NECESSARIAS` | v1.5 | `const string[]` | As 7 funções que `window.StockLabRegras` precisa ter; se faltar alguma (por exemplo `regras.js` antigo em cache), aparece o aviso `.load-error` da #1 |
| `carga` | v1.5 | `const { dados, aviso, migracao? }` | Resultado de `carregar()`; `data = carga.dados` |
| `data` | L26 | `let { products: Product[], movements: Movement[], proximoIdProduto: number, proximoIdMovimentacao: number }` (v1.5; v1.4: sem os contadores) | Estado único da aplicação. Atribuído na carga (L27–L28) e reatribuído em `removeProduct` (L51) e no reset (L63). v1.5: a exclusão reatribui `data.products` em `confirmRemoveProduct` (com rollback se `persist()` falhar) |
| `PRODUTO_NAO_ENCONTRADO` | v1.5 | `const string` | `'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.'`; usada por `showProductNotFound` (issue #3) e `showRemoveNotFound` (issue #4) |
| `removeTarget` | v1.5 | `let { id, index } \| null` | Produto do diálogo de exclusão e posição da linha na tabela (lida antes de qualquer `render`); zerada em `restoreRemoveFocus` |
| `currentTab` | L30 | `let string` | Inicia em `'inicio'` e é atribuída em `tab` (L33). **Variável escrita e não lida**: a busca no arquivo encontra apenas L30 e L33, nenhuma leitura |
| `notificationTimer` | L31 | `let number` | Id do `setTimeout` do toast, usado em L32 para reiniciar o tempo |
| `titles` | L33 | `const` local de `tab` | Objeto `{nome: [crumb, título, descrição]}` para as 4 abas (tabela na seção 4.8) |

Os helpers `$`, `money`, `number`, `escape`, `persist` e `status` são `const` com arrow function; `notify` e `tab` são
declarações `function`, assim como `render`, `filtered` e as demais funções de L35 a L54.

> [!NOTE]
> **Comportamento atual**
> `escape` (L25) e `status` (L34) sombreiam as globais do navegador `escape()` e `window.status`, mas só dentro da IIFE.
> Não há conflito prático, porque o código não usa as globais. Ao ler o código, `escape` significa "escapar HTML" e
> `status` significa "situação do estoque do produto".

## 4. Referência de funções

Convenção dos blocos: **Assinatura** em notação TypeScript inferida do uso (o código é JavaScript puro, sem tipos).
`Product` e `Movement` são descritos em [modelo-de-dados.md](modelo-de-dados.md).

### 4.1 `initialData`

- **Linhas:** L5–L21.
- **Assinatura:** `initialData(): { products: Product[]; movements: Movement[]; proximoIdProduto: number; proximoIdMovimentacao: number }` (v1.5; v1.4: sem os contadores)
- **Parâmetros:** nenhum.
- **Retorno:** objeto novo a cada chamada, com 8 produtos (ids 1 a 8, L7–L14), 3 movimentações (ids 1 a 3, L17–L19; v1.5: com `produtoId` 2, 6 e 5 em vez do nome) e os contadores `proximoIdProduto: 9` e `proximoIdMovimentacao: 4`.
- **Lê:** nada.
- **Escreve / efeitos:** nenhum (função pura).
- **Chamada por:** `carregar` (fallback) e o reset (L63).
- **Chama:** nada.

```js
const initialData = () => ({ products: [ {id:1,name:'Notebook Slim 14',sku:'INF-101',category:'Informática',price:2899.90,stock:7}, ... ], movements:[ ... ] });
```

As datas das movimentações de exemplo não têm fuso (`'2026-11-18T10:05:00'`, L17–L19). Resumo dos totais que o `render` calcula
sobre esses dados: 8 produtos, 61 unidades, 4 alertas e o valor em estoque R$ 25.072,00 (v1.4 exibia R$ 4.382,10; ver D3 em `render`).

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes**
> `app.js` L7–L19: os estoques de exemplo não derivam das movimentações de exemplo. Por exemplo, "Monitor LED 24" tem
> estoque 2 e uma saída de 1 (L11, L19), e "Caneta gel azul" tem estoque 28 e uma entrada de 12 (L12, L18).
> Efeito: apenas informativo; os estoques não são recalculados a partir do histórico em nenhum ponto do código.

### 4.2 `$`

- **Linha:** L22.
- **Assinatura:** `$(id: string): HTMLElement | null`
- **Retorno:** o resultado de `document.getElementById(id)`.
- **Efeitos:** nenhum. Chamada em praticamente todas as linhas de L32 a L63.

```js
const $ = id => document.getElementById(id);
```

Não há checagem de nulo: se o elemento não existir, o acesso seguinte (`.textContent`, `.value`, `.addEventListener`) lança `TypeError` (seção 8).

### 4.3 `money`

- **Linha:** L23.
- **Assinatura:** `money(n: number | string): string`
- **Retorno:** valor em reais no formato pt-BR (por exemplo `R$ 2.899,90`); o tipo de espaço entre `R$` e o número depende do ambiente.
- **Chamada por:** L38 (métrica de valor) e L47 (coluna de preço da tabela).

```js
const money = n => Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
```

### 4.4 `number`

- **Linha:** L24.
- **Assinatura:** `number(n: number | string): string`
- **Retorno:** número com separador de milhar pt-BR.
- **Chamada por:** L36, L37, L39, L41, L43, L47, L48.

```js
const number = n => Number(n).toLocaleString('pt-BR');
```

### 4.5 `escape`

- **Linha:** L25.
- **Assinatura:** `escape(value: unknown): string`
- **Retorno:** `String(value)` com `& < > " '` trocados por `&amp; &lt; &gt; &quot; &#39;`.
- **Chamada por:** L41, L43, L47, L48, L52.

```js
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', ... ,"'":'&#39;'}[ch]));
```

Todo texto digitado pelo usuário que volta ao HTML passa por `escape`: nome, SKU e categoria (L41, L47, L52), nome do produto na
movimentação (L43, L48) e observação (L48). Os pontos que entram no HTML sem `escape` são valores gerados pelo próprio código:
`p.id` em `data-edit`/`data-remove` (L47) e em `value` das opções (L52), o rótulo e a classe de `status` (L47) e os números formatados (R28).

### 4.6 `persist`

- **Linha:** L29.
- **Assinatura:** `persist(): boolean` (v1.5; na v1.4 era `void`)
- **Lê:** `data`, `KEY`.
- **Escreve / efeitos:** `localStorage.setItem(KEY, JSON.stringify(data))`. Se lançar exceção, chama `notify('O navegador não conseguiu salvar os dados localmente.')`; a alteração fica só em memória (R04). Desde a v1.5 (issue #3) retorna `true` se gravou e `false` se a gravação falhou.
- **Chamada por:** `saveProduct` (L50), `removeProduct` (L51), `saveMovement` (L53) e o reset (L63). v1.5: no lugar de `removeProduct`, quem chama é `confirmRemoveProduct`.
- **Chama:** `notify`.

```js
const persist = () => {try {localStorage.setItem(KEY,JSON.stringify(data));}catch {notify('O navegador não conseguiu salvar os dados localmente.');}};
```

> [!NOTE]
> **Comportamento atual**
> `persist` é chamada antes do toast de sucesso nas quatro funções que a usam (L50, L51, L53, L63). Como `notify` só troca o texto de
> `#toast` (L32), a mensagem de erro de gravação é substituída, na mesma execução síncrona, pela mensagem de sucesso. Na prática o
> toast de erro de L29 fica sobrescrito antes de ser pintado, e o usuário vê "Produto cadastrado." (ou equivalente) mesmo sem a gravação ter ocorrido.

> [!NOTE]
> **Atualizado na v1.5 (issue #3).** `persist` retorna `true`/`false` e `saveProduct` só mostra "Produto atualizado." ou "Produto cadastrado." quando o retorno é `true`; se a gravação falha,
> fica só o toast "O navegador não conseguiu salvar os dados localmente.". Os outros chamadores (`saveMovement` e o reset) ignoram o retorno e continuam como na v1.4 (o sucesso falso descrito acima ainda vale para eles).
>
> **Atualizado na v1.5 (issue #5).** A migração da v1.4 chama `persist()` uma vez, no fim da carga (depois de `let notificationTimer`, para o `notify` de falha não cair em zona morta temporal); o aviso de migração só aparece se `persist()` retornou `true`. `persist` grava só `KEY` (v15).
>
> **Atualizado na v1.5 (issue #4).** `confirmRemoveProduct` também checa o retorno de `persist`: se for `false`, desfaz a exclusão em memória (`data.products` volta ao valor anterior), a tela continua mostrando o produto e não aparece "Produto excluído.".

#### Carga do `localStorage` (v1.5, issue #5): `interpretar`, `readStorage`, `carregar`

- **`interpretar(bruto)`:** `JSON.parse` + `validarDadosV15` em `try`; devolve os dados com os contadores normalizados ou `null`.
- **`readStorage()`:** `interpretar(localStorage.getItem(KEY))`; `null` se não houver, estiver ilegível ou o acesso lançar. Usada por `syncFromStorage` e pelo evento `storage`; se for `null`, o app mantém o que está em memória (como na v1.4).
- **`carregar()`:** devolve `{ dados, aviso, migracao? }`. Fluxo: (1) `getItem(KEY)` lançou: dados de exemplo, sem aviso; (2) v15 existe e é válida: usa; (3) v15 existe e é ilegível: `setItem(KEY_CORROMPIDO, bruto)`; dados de exemplo e `AVISO_CORROMPIDO` (se o `setItem` lançar: `AVISO_CORROMPIDO_SEM_COPIA`); a v15 não é sobrescrita; (4) sem v15: `getItem(KEY_V14)`; sem v14: dados de exemplo, sem aviso e sem gravar (R03); com v14: `migrarV14paraV15(JSON.parse(...))`; ilegível: dados de exemplo e `AVISO_V14_ILEGIVEL` (nada gravado); válida: devolve os dados migrados e o relatório.
- **Bloco "Fim da carga"** (depois do registro dos listeners e antes do `render()` final): se há relatório de migração e `persist()` retornou `true`, o aviso é `AVISO_MIGRADO`, acrescido de "Movimentações sem produto correspondente: N. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado"." quando N > 0; se `persist()` falhou, fica só o toast de falha e a migração roda de novo na próxima carga. Qualquer aviso é escrito em `#storage-alert` (`textContent`) e o elemento é exibido.
- **Chave v14:** só `getItem`; não há `removeItem` em `app.js`.

```mermaid
flowchart TD
  A["carregar()"] --> B{"getItem KEY (v15)"}
  B -->|"valida"| U["usa a v15"]
  B -->|"ilegivel"| C["setItem KEY_CORROMPIDO; dados de exemplo; AVISO_CORROMPIDO (ou SEM_COPIA)"]
  B -->|"ausente"| D{"getItem KEY_V14"}
  D -->|"ausente"| E["dados de exemplo; sem aviso; nada gravado"]
  D -->|"ilegivel"| F["dados de exemplo; AVISO_V14_ILEGIVEL; nada gravado"]
  D -->|"valida"| G["migrarV14paraV15; persist no fim da carga; AVISO_MIGRADO se gravou"]
```

### 4.7 `notify`

- **Linha:** L32 (declaração `function`).
- **Assinatura:** `notify(message: string): void`
- **Parâmetros:** `message`, texto do toast.
- **Lê:** `#toast` (`index.html` L28), `notificationTimer`.
- **Escreve / efeitos:** `#toast.textContent = message`; adiciona a classe `visible`; `clearTimeout(notificationTimer)`; agenda a remoção de `visible` em 3500 ms (R29).
- **Chamada por:** L29, L50, L51, L52, L53, L54, L63.
- **Chama:** nada além de `$`.

```js
function notify(message) { const el=$('toast'); el.textContent=message; el.classList.add('visible'); clearTimeout(notificationTimer); notificationTimer=setTimeout(()=>el.classList.remove('visible'),3500); }
```

Mensagens enviadas a `notify` em todo o arquivo:

| Linha | Mensagem |
|---|---|
| L29 | "O navegador não conseguiu salvar os dados localmente." |
| L50 | "Revise os campos do produto." / "Produto atualizado." / "Produto cadastrado." (v1.5: "Produto atualizado." e "Produto cadastrado." só depois de gravar; o preço inválido não usa toast: o erro aparece no campo, ver `validarPreco`) |
| L51 | "Produto excluído." (v1.5: só depois de gravar, em `confirmRemoveProduct`) |
| L52 | "Cadastre um produto antes de movimentar." |
| L53 | "Verifique os dados da movimentação." / "A quantidade solicitada supera o estoque disponível." / "Movimentação registrada com sucesso." |
| L54 | "Exportação concluída." |

> [!NOTE]
> **Mensagens novas na v1.5 (issue #3), fora de `notify`.** Erros do preço no campo `#input-price-error`: "Informe um preço maior que zero.", "Informe um preço de até R$ 1.000.000,00." e "Informe o preço com no máximo 2 casas decimais.".
> Alerta no topo do diálogo de produto (`#product-form-alert`): "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.".
>
> **Mensagens novas na v1.5 (issue #4), fora de `notify`** (texto do aviso atualizado na issue #5: "... Depois de excluído, o histórico passará a mostrar "Produto removido"."; ver 4.16). Aviso de movimentações no diálogo de exclusão (`#remove-warning`, por `movementWarning`), texto da #4: "Este produto tem 1 movimentação registrada. Ela continuará no histórico de movimentações, com o nome do produto." (singular) e "Este produto tem N movimentações registradas. Elas continuarão no histórico de movimentações, com o nome do produto." (plural, N formatado com `number`). Alerta `#remove-alert`: o mesmo texto de `PRODUTO_NAO_ENCONTRADO`.
| L63 | "Dados da demonstração restaurados." |

### 4.8 `tab`

- **Linha:** L33 (declaração `function`).
- **Assinatura:** `tab(name: 'inicio' | 'produtos' | 'movimentacoes' | 'sobre'): void`
- **Parâmetros:** `name`, nome da aba.
- **Retorno:** nenhum.
- **Lê:** `.nav-link` (com `dataset.tab`), `.tab-content` (com `id`), `titles[name]`.
- **Escreve / efeitos, na ordem do código:**
  1. `currentTab = name`.
  2. Cada `.nav-link` recebe/perde `active` conforme `b.dataset.tab === name`.
  3. Cada `.tab-content` recebe/perde `hidden` conforme `s.id !== 'tab-' + name`.
  4. Desestrutura `[crumb, title, desc] = titles[name]` e grava `#crumb`, `#page-title` e `#page-description`.
  5. Chama `render()`.
- **Chamada por:** listeners de `.nav-link` (L55) e `[data-open-tab]` (L56). Não é chamada na carga (L64 chama `render`, não `tab`).
- **Chama:** `render`.

```js
function tab(name){ currentTab=name; for(const b of document.querySelectorAll('.nav-link')) b.classList.toggle('active',b.dataset.tab===name); ... render(); }
```

Textos do objeto `titles` (L33), formato `[crumb, título, descrição]`:

| Aba | crumb | título (`#page-title`) | descrição (`#page-description`) |
|---|---|---|---|
| `inicio` | Visão geral | Visão geral do estoque | Acompanhe os produtos, o saldo disponível e as últimas movimentações. |
| `produtos` | Produtos | Catálogo de produtos | Cadastre e mantenha as informações dos itens comercializados. |
| `movimentacoes` | Movimentações | Entradas e saídas | Consulte o histórico de movimentações e registre novas operações. |
| `sobre` | Sobre o sistema | Conheça o StockLab | Informações para a equipe responsável pela evolução desta solução. |

`tab` não altera `#search-input` nem `#category-filter`: os filtros sobrevivem à troca de aba. A aba exibida na carga é definida
pelo HTML (`nav-link active` em `index.html` L17; `tab-inicio` sem `hidden` em L29; as demais com `hidden` em L39, L45 e L46).

> [!WARNING]
> **Comportamento atual / defeito conhecido — D11: `tab()` com nome inexistente**
> `app.js` L33: `const [crumb,title,desc]=titles[name];` — se `name` não estiver em `titles`, `titles[name]` é `undefined` e a desestruturação lança `TypeError`.
> Efeito: as classes `active` e `hidden` já foram alteradas (passos 2 e 3) e `render()` não é chamado; todas as seções ficam ocultas. Não ocorre com o HTML atual, em que todos os `data-tab` (`index.html` L17–L20) e o `data-open-tab` (L37) usam nomes válidos. Sem cartão no plano v1.5.

### 4.9 `status`

- **Linha:** L34.
- **Assinatura:** `status(p: Product): [label: string, cssClass: 'zero' | 'low' | 'good']`
- **Lê:** `p.stock`.
- **Efeitos:** nenhum.
- **Chamada por:** `renderProducts` (L47).

```js
const status = p => p.stock===0 ? ['Sem estoque','zero'] : p.stock<5 ? ['Estoque baixo','low'] : ['Disponível','good'];
```

Regra (R20): estoque 0 vira "Sem estoque" (`zero`); estoque menor que 5 vira "Estoque baixo" (`low`); caso contrário "Disponível" (`good`).
O limite 5 é um literal repetido em L34, L39 e L40.

### 4.10 `render`

- **Linhas:** L35–L45.
- **Assinatura:** `render(): void`
- **Lê:** `data.products`, `data.movements`.
- **Escreve / efeitos (DOM):**
  - `#metric-products` ← `number(data.products.length)` (L36).
  - `#metric-units` ← `number(soma de p.stock)` (L37).
  - `#metric-value` ← `money(calcularValorEmEstoque(data.products))` (v1.5; v1.4: `money(soma de p.price)`, L38).
  - `#metric-alerts` ← `number(contagem de p.stock<5)` (L39).
  - `#low-stock-list` ← linhas `.item-row` dos produtos com `stock<5`, ordenados por estoque crescente, com `.qty-tag` "N unidade(s)"; lista vazia mostra "Nenhum produto em atenção neste momento." (L40–L41, R21).
  - `#recent-movements` ← as 4 últimas movimentações (`[...data.movements].reverse().slice(0,4)`, L42); lista vazia mostra "Ainda não há movimentações registradas." (L43, R23). **v1.5 (issue #5):** cada linha vem de `movimentoPainel(m)`, que usa `produtoDaMovimentacao(m, data.products)`: produto existente mostra o nome atual (escapado) em `.item-name`; sem produto, mostra o chip `<span class="state-badge neutral">Produto removido</span>` (ou "Produto não identificado") e, em `.item-sub`, `<span class="removed-detail">id N</span> · Saída|Entrada · data` (ou "nome registrado: <nome>"). Todo texto passa por `escape`.
  - Chama `renderProducts()` e `renderMovements()` (L44).
- **Chamada por:** `tab` (L33), `saveProduct` (L50), `removeProduct` (L51), `saveMovement` (L53), reset (L63) e carga (L64).
- **Chama:** `number`, `money`, `escape`, `renderProducts`, `renderMovements`.
- Não usa `localStorage` nem toast. Recalcula tudo a cada chamada, inclusive a cada troca de aba.

```js
// v1.5 (issue #2)
$('metric-value').textContent = money(calcularValorEmEstoque(data.products));
// Histórico (v1.4, L38)
$('metric-value').textContent=money(data.products.reduce((sum,p)=>sum+p.price,0));
```

Detalhes do painel de movimentações recentes (L43): o ícone é `↗` com a classe `saida` quando `m.type==='saida'` e `↙` nos demais casos; o rótulo é
"Saída" ou "Entrada"; a data usa `toLocaleDateString('pt-BR')`; a quantidade vem com `-` para saída e `+` para qualquer outro tipo.
Com os dados de demonstração, a lista mostra, do mais recente ao mais antigo: Monitor LED 24 (saída, -1), Caneta gel azul (entrada, +12), Mouse sem fio Pro (saída, -2).
A lista de atenção mostra Webcam Full HD (0), Monitor LED 24 (2), Mouse sem fio Pro (3) e Caderno executivo A5 (4).

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade**
> O `render` usa `money(calcularValorEmEstoque(data.products))`: com os dados de demonstração o card mostra R$ 25.072,00 (v1.4: R$ 4.382,10, soma só de `p.price`). A legenda em `index.html` (card "Valor em estoque") agora é "Soma de preço × quantidade em estoque." (v1.4: "Avaliação do estoque atual"). Itens com `price`/`stock` inválidos são ignorados (ver 4.22). Cobertura: `test/unit/regras.test.js` (V1–V16) e `test/e2e/valor.e2e.test.js` (EV1–EV13). Editar só o preço ainda não mudava o card porque a edição não gravava o preço (D2, issue #3) (resolvida na v1.5 pela issue #3: a edição grava o preço e o card reflete o novo valor).

> [!WARNING]
> **Comportamento atual / defeito conhecido — D7: tipo desconhecido aparece como "Entrada" no painel**
> `app.js` L43: o teste é `m.type==='saida'`; qualquer outro valor cai no ramo de entrada (rótulo "Entrada", seta `↙`, sinal `+`).
> Efeito: uma movimentação com tipo diferente de `entrada`/`saida` seria exibida como entrada aqui e como saída no histórico (L48). O HTML só oferece `entrada` e `saida` (`index.html` L52), então hoje não ocorre pela interface. Sem cartão no plano v1.5.

### 4.11 `filtered`

- **Linha:** L46.
- **Assinatura:** `filtered(): Product[]`
- **Lê:** `#search-input.value` (com `trim()`), `#category-filter.value`, `data.products`.
- **Retorno:** produtos que satisfazem `(!cat || p.category===cat) && (!query || p.name.includes(query) || p.sku.includes(query))`.
- **Efeitos:** nenhum.
- **Chamada por:** `renderProducts` (L47) e `exportCsv` (L54).
- **Chama:** nada além de `$`.

```js
return data.products.filter(p=>(!cat||p.category===cat)&&(!query||p.name.includes(query)||p.sku.includes(query)));
```

A busca é por substring em nome OU SKU, combinada (E) com a categoria; categoria vazia significa todas (R24).

> [!WARNING]
> **Comportamento atual / defeito conhecido — D9: busca sensível a maiúsculas e acentos**
> `app.js` L46: `p.name.includes(query)` e `p.sku.includes(query)` — não há `toLowerCase()` nem normalização de acentos.
> Efeito: buscar "notebook" não encontra "Notebook Slim 14", e "informatica" não casa com "Informática" (esta última só afeta a busca de texto, pois a categoria é comparada por igualdade exata). Sem cartão no plano v1.5.

### 4.12 `renderProducts`

- **Linha:** L47.
- **Assinatura:** `renderProducts(): void`
- **Lê:** `filtered()`, `data.products.length`.
- **Escreve / efeitos (DOM):**
  - `#table-summary` ← `Exibindo X de Y produto(s)`.
  - `#product-table` ← uma `<tr>` por produto filtrado, com 6 células alinhadas ao cabeçalho de `index.html` L42: nome em `<strong>` e SKU em `<small>`; categoria; `money(price)`; `number(stock)`; `<span class="state-badge ${c}">` com o rótulo de `status`; e `.table-actions` com os botões `data-edit="${p.id}"` ("Editar") e `class="danger" data-remove="${p.id}"` ("Excluir"), ambos `type="button"`.
  - Lista vazia: `<tr><td colspan="6" style="text-align:center;padding:35px">Nenhum produto encontrado.</td></tr>`.
- **Chamada por:** `render` (L44) e pelos listeners de `#search-input` (`input`) e `#category-filter` (`change`) em L60.
- **Chama:** `filtered`, `status`, `escape`, `money`, `number`.

```js
$('table-summary').textContent=`Exibindo ${products.length} de ${data.products.length} produto(s)`;
```

Os filtros afetam só esta tabela e o CSV; as métricas e a lista de atenção não mudam (R25).

### 4.13 `renderMovements`

- **Linha:** L48.
- **Assinatura:** `renderMovements(): void`
- **Lê:** `data.movements`.
- **v1.5 (issue #5):** a célula do produto vem de `produtoDaMovimentacao(m, data.products)`: produto existente, `<strong>${escape(nome)}</strong>` (nome atual, achado pelo id); sem produto, `<span class="state-badge neutral">${escape(rotulo)}</span><small class="removed-detail">${escape(detalhe)}</small>` ("Produto removido" + "id N", ou "Produto não identificado" + "nome registrado: <nome>"). O texto abaixo é da v1.4 (nome gravado na movimentação).
- **Escreve / efeitos (DOM):** `#movement-table` ← todas as movimentações em ordem inversa à de inserção (mais recente primeiro), com 5 células: data e hora (`toLocaleString('pt-BR')`), produto em `<strong>`, badge, quantidade e observação (`escape(m.note||'—')`). O badge é `good` com "Entrada" quando `m.type==='entrada'`, e `low` com "Saída" nos demais casos.
- **Lista vazia:** `<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>`.
- **Chamada por:** `render` (L44).
- **Chama:** `escape`, `number`.

```js
<span class="state-badge ${m.type==='entrada'?'good':'low'}">${m.type==='entrada'?'Entrada':'Saída'}</span>
```

> [!WARNING]
> **Comportamento atual / defeito conhecido — D7: tipo desconhecido aparece como "Saída" no histórico**
> `app.js` L48: o teste é `m.type==='entrada'`; qualquer outro valor cai no ramo "Saída" com badge `low`. No painel (L43) o mesmo tipo aparece como "Entrada".
> Efeito: inconsistência entre as duas telas para um tipo fora de `entrada`/`saida`; não ocorre pela interface atual (`index.html` L52). Sem cartão no plano v1.5.

### 4.14 `openProduct`

- **Linha:** L49.
- **Assinatura:** `openProduct(id?: number): void`
- **Parâmetros:** `id` opcional. Sem argumento, ou com id inexistente, abre em modo cadastro; com id existente, abre em modo edição.
- **Lê:** `data.products` (`find(x => x.id === id)`).
- **Escreve / efeitos (DOM):** `#product-form.reset()`; (v1.5) `resetProductDialog()` logo depois do `reset()`, que restaura o estado normal do diálogo; `#product-dialog-title` ← "Editar produto" ou "Novo produto"; preenche `#product-id` (`p?.id ?? ''`), `#input-name`, `#input-sku`, `#input-category` (padrão `'Informática'`), `#input-price` e `#input-stock` (vazios em cadastro); por fim `#product-dialog.showModal()`.
- **Chamada por:** `#add-btn` (L58, via `()=>openProduct()`) e delegação de `#product-table` (L59, com `Number(edit.dataset.edit)`).
- **Chama:** `$` e, desde a v1.5, `resetProductDialog`.

```js
$('input-category').value=p?.category??'Informática';  ...  $('product-dialog').showModal();
```

O listener de L58 usa `()=>openProduct()` em vez de passar `openProduct` direto; assim o evento de clique não é recebido como `id`.
O campo `#product-id` (`type="hidden"`, `index.html` L51) é o que distingue cadastro de edição na hora de salvar.

#### Funções auxiliares do diálogo de produto (v1.5, issue #3)

Quatro funções novas, declaradas logo antes de `openProduct` em `app.js`. Não existiam na v1.4.

| Função | O que faz |
|---|---|
| `clearPriceError()` | Esvazia e oculta `#input-price-error`, remove `aria-invalid` de `#input-price` e reabilita `#product-save-btn`. Também é o listener de `input` do preço (seção 5). |
| `showPriceError(message)` | Preenche e mostra `#input-price-error`, define `aria-invalid="true"` em `#input-price`, desabilita `#product-save-btn` e dá foco a `#input-price`. |
| `showProductNotFound()` | Preenche `#product-form-alert` com "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." e o mostra; esconde (classe `.hidden`) `#product-fields`, `#product-cancel-btn` e `#product-save-btn`; mostra `#product-close-btn` e dá foco a ele. |
| `resetProductDialog()` | O inverso de `showProductNotFound` mais `clearPriceError()`: alerta vazio e oculto, campos e botões Cancelar/Salvar visíveis, "Fechar" oculto. Chamada por `openProduct`. |

Os botões e `#product-fields` usam a classe `.hidden` (`display:none!important`) porque `.button` e `.form-grid` definem `display` e o atributo `hidden` não os esconderia; os dois parágrafos (`#product-form-alert` e `#input-price-error`) usam o atributo `hidden`.

### 4.15 `saveProduct`

- **Linha:** L50.
- **Assinatura:** `saveProduct(event: SubmitEvent): void`
- **Parâmetros:** `event`, o evento `submit` de `#product-form`; só `preventDefault()` é usado.
- **Retorno:** nenhum.
- **Lê:** `#product-id`, `#input-name` e `#input-sku` (com `trim()`), `#input-category` (sem `trim`), `#input-price` e `#input-stock` (via `Number`), `data.products`.
- **Escreve / efeitos:** em caso de sucesso, altera `data.products` (edição ou `push`), chama `persist()`, `render()`, `#product-dialog.close()` e `notify(id ? 'Produto atualizado.' : 'Produto cadastrado.')`. Em caso de erro de validação, apenas `notify('Revise os campos do produto.')`.
- **Chamada por:** evento `submit` de `#product-form` (L58).
- **Chama:** `notify`, `persist`, `render`.
- **v1.5 (issue #5):** no cadastro, `id = data.proximoIdProduto` e o contador sobe 1 (`data.proximoIdProduto = novoId + 1`); a v1.4 usava `Math.max(0, ...ids) + 1` (D10). Renomear um produto passa a refletir no histórico sem código extra, porque a exibição resolve o nome pelo id.

> [!NOTE]
> **Atualizado na v1.5 (issue #3) — D2 e D6.** O texto abaixo descreve a v1.4 e fica como histórico. Na v1.5, `saveProduct` (que agora também usa `validarPreco`, `showPriceError`, `syncFromStorage` e `showProductNotFound`) segue esta ordem:
>
> 1. `event.preventDefault()` e `id = Number($('product-id').value)`.
> 2. Lê nome e SKU (com `trim()`), categoria, e converte preço e quantidade: campo vazio vira `NaN` (com `novalidate`, `Number('')` seria `0`); `preco = validarPreco(...)`.
> 3. Nome, SKU e quantidade seguem a regra antiga (`Boolean(name) && Boolean(sku) && Number.isInteger(stock) && stock >= 0`).
> 4. Preço inválido: `showPriceError(preco.erro)`. Demais inválidos: `notify('Revise os campos do produto.')`. Se qualquer um falhou, `return`: nada é sincronizado nem gravado e o diálogo fica aberto.
> 5. `syncFromStorage()` relê o armazenamento antes de decidir (como `saveMovement`).
> 6. Edição: `find` do produto; se não existe, `render()`, `showProductNotFound()` e `return` (sem `persist` e sem toast de sucesso; D6). Se existe, atribui `name`, `sku`, `category`, **`price = preco.preco`** e `stock` (D2). Cadastro: `push` com `id` calculado sobre os dados já sincronizados e `price: preco.preco`.
> 7. `const gravado = persist();` `render();` `close()`; `if (gravado) notify(id ? 'Produto atualizado.' : 'Produto cadastrado.')`.
>
> O formulário agora tem `novalidate` (`index.html`): as restrições nativas (`required`, `min`, `max`, `step`) não bloqueiam mais o envio, e nome, SKU e quantidade vazios caem no toast `Revise os campos do produto.` (mensagens por campo para eles ficam para a issue #27).

Passo a passo (todos em L50):

1. `event.preventDefault()`.
2. `id = Number($('product-id').value)`. Valor vazio vira `0`, falsy, e significa cadastro.
3. Lê `name`, `sku` (com `trim()`), `category`, `price = Number(...)` e `stock = Number(...)`.
4. Validação: `!name || !sku || !Number.isFinite(price) || !Number.isInteger(stock) || stock<0`. Se falhar, `notify('Revise os campos do produto.')` e `return` (R05, R06, R07).
5. Se `id` é truthy (edição): `p = data.products.find(x=>x.id===id)`; se `p` existe, atualiza `name`, `sku`, `category` e `stock`.
6. Senão (cadastro): `data.products.push({id: Math.max(0, ...ids) + 1, name, sku, category, price, stock})` (R10).
7. `persist()`, `render()`, `close()` e o toast.

```js
if(id){const p=data.products.find(x=>x.id===id);if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}}else{data.products.push({id:Math.max(0,...data.products.map(p=>p.id))+1,name,sku,category,price,stock});}
```

**Interação com `<form method="dialog">` e `preventDefault()`** (v1.4; na v1.5 vale também, com `novalidate` no formulário e `preventDefault()` na primeira linha de `saveProduct`). O formulário é `method="dialog"` (`index.html` L51). Esse método, por padrão, fecharia o
`<dialog>` ao enviar; `event.preventDefault()` (L50) cancela esse comportamento. Por isso o diálogo só fecha pelo `$('product-dialog').close()` do passo 7,
ou seja, apenas quando a validação passa. Em caso de erro (passo 4) o diálogo continua aberto e o usuário vê o toast. Antes de o evento `submit` ser disparado,
o navegador já aplica as restrições do HTML: `required` em nome, SKU, preço e quantidade, `maxlength` 70 e 20, `min="0"` e `step` (`index.html` L51). Elas
impedem o envio com campos vazios, de modo que `Number('') === 0` (que passaria em `Number.isFinite` e `Number.isInteger`) só chegaria ao JS se o HTML fosse contornado.

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2: edição não grava o preço.** Histórico (v1.4): `app.js` L50: `if(p){p.name=name;p.sku=sku;p.category=category;p.stock=stock;}` — não havia `p.price=price`; o preço só entrava no `push` do cadastro.
> Efeito na v1.4: o campo de preço aparecia preenchido na edição (L49) e era validado com `Number.isFinite`, mas o valor digitado era descartado e o toast dizia "Produto atualizado.". Na v1.5 a edição grava o preço (ver a nota acima).

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D6: "Produto atualizado." mesmo sem produto.** Histórico (v1.4): `app.js` L50: o `if(p){...}` não tinha `else`; depois dele o fluxo seguia para `persist()`, `render()`, `close()` e `notify(id?'Produto atualizado.':...)`.
> Efeito na v1.4: se o id do formulário não existisse em `data.products`, nada era alterado, mas o usuário era informado de que o produto foi atualizado. Na v1.5 o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." substitui o sucesso. O cenário é alcançável com duas abas (T3.5), não só pelo DevTools.

> [!WARNING]
> **Comportamento atual / defeito conhecido — D8: SKU duplicado permitido**
> `app.js` L50: não há comparação do `sku` com os existentes, nem no cadastro nem na edição.
> Efeito: dois produtos podem ter o mesmo SKU (R09). Sem cartão no plano v1.5.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: ids nunca reaproveitados.** `saveProduct` e `saveMovement` usam `data.proximoIdProduto` e `data.proximoIdMovimentacao` e os incrementam; excluir não os reduz; a carga garante um piso pelo maior id usado (`validarDadosV15`).
> Histórico (v1.4): `app.js` L50: `id:Math.max(0,...data.products.map(p=>p.id))+1` (mesma técnica para movimentações em L53); se o produto de maior id fosse excluído, o próximo cadastro recebia o mesmo id.

### 4.16 `removeProduct`

> [!NOTE]
> **Corrigido na v1.5 (issue #4) — D4.** `removeProduct(id)` não exclui mais: abre o diálogo de confirmação `#remove-dialog`. Quem exclui é `confirmRemoveProduct`, depois do clique em "Excluir produto" / "Excluir mesmo assim". O texto da v1.4 está em "Histórico (v1.4)" abaixo.

**v1.5:**

- **Assinatura:** `removeProduct(id: number): void`
- **Lê:** `data.products`, `data.movements`, as linhas `[data-remove]` de `#product-table`.
- **Escreve / efeitos (na ordem):** (1) `syncFromStorage()`; (2) grava `removeTarget = { id, index }`, com o índice da linha lido antes de qualquer `render()`; (3) `resetRemoveDialog()`; (4) se o produto não existe mais: `render()`, `showModal()` e `showRemoveNotFound()`, e termina; (5) senão preenche a descrição "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita." por `textContent`, conta as movimentações com `contarMovimentacoes(data.movements, p)` e, se `n > 0`, mostra o aviso (`movementWarning`) e troca o botão para "Excluir mesmo assim"; (6) `showModal()` e foco em `#remove-cancel-btn`. Não grava nada.
- **Chamada por:** delegação de `#product-table` (com `Number(remove.dataset.remove)`; texto do listener inalterado).
- **v1.5 (issue #5):** `movementWarning(n)` passou a dizer: singular "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." e plural "Este produto tem N movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido"." (texto do protótipo; antes: "Ela continuará no histórico de movimentações, com o nome do produto."). A contagem usa `contarMovimentacoes`, agora por id.
- **Chama:** `syncFromStorage`, `resetRemoveDialog`, `render`, `showRemoveNotFound`, `contarMovimentacoes`, `movementWarning`.

Funções novas da v1.5 (issue #4):

| Função | O que faz |
|---|---|
| `movementWarning(n)` | Texto do aviso: singular se `n === 1`; plural com `number(n)` nos demais casos. |
| `resetRemoveDialog()` | Estado normal do diálogo: descrição e aviso/alerta vazios (aviso e alerta com `hidden`, porque `aria-describedby` lê o aviso mesmo oculto); botão "Excluir produto"; mostra Cancelar e confirmar; esconde "Fechar". |
| `showRemoveNotFound()` | Estado "não encontrado": alerta `PRODUTO_NAO_ENCONTRADO` visível; descrição e aviso vazios e ocultos; esconde Cancelar e confirmar; mostra "Fechar" e dá foco nele. |
| `confirmRemoveProduct()` | Listener de `click` de `#remove-confirm-btn`. Se não há `removeTarget`, sai. `syncFromStorage()` antes de decidir; se o produto sumiu, `render()`, `showRemoveNotFound()` e sai (sem gravar). Senão: filtra `data.products`, `gravado = persist()`, rollback se `!gravado`, `render()`, fecha o diálogo e só então, `if (gravado)`, `notify('Produto excluído.')`. |
| `restoreRemoveFocus()` | Listener do evento `close` de `#remove-dialog` (vale para Cancelar, ✕, Esc, "Fechar" e depois de excluir): foco no "Excluir" da mesma linha; senão no da linha que ocupou a posição (ou da última); senão em `#search-input`; zera `removeTarget`. O evento `close` é assíncrono. |

```js
function removeProduct(id) {
  syncFromStorage();
  /* removeTarget = { id, index }; resetRemoveDialog(); produto ausente -> showRemoveNotFound() */
  /* descrição, contarMovimentacoes, aviso, "Excluir mesmo assim" */
  $('remove-dialog').showModal();
  $('remove-cancel-btn').focus();
}
```

**Histórico (v1.4):**

- **Linha:** L51.
- **Assinatura:** `removeProduct(id: number): void`
- **Parâmetros:** `id`, id do produto.
- **Lê:** `data.products`.
- **Escreve / efeitos:** `data.products = data.products.filter(p => p.id !== id)`; `persist()`; `render()`; `notify('Produto excluído.')`. Não mexe em `data.movements`.
- **Chamada por:** delegação de `#product-table` (L59, com `Number(remove.dataset.remove)`).
- **Chama:** `persist`, `render`, `notify`.

```js
function removeProduct(id){data.products=data.products.filter(p=>p.id!==id);persist();render();notify('Produto excluído.');}
```

> [!WARNING]
> **Histórico (v1.4) — D4: exclusão sem confirmação**
> `app.js` L51 e L59: o clique em "Excluir" chamava `removeProduct` diretamente; não havia `confirm` (o único `confirm` do arquivo está em L63, no reset).
> Efeito: um clique acidental apagava o produto imediatamente e persistia a remoção. Corrigido na v1.5, cartão #4.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: movimentações órfãs.** A exclusão continua não tocando em `data.movements`, mas as movimentações guardam `produtoId`: o histórico mostra "Produto removido" com "id N" para o produto excluído, o nome novo depois de renomear, e produtos com nomes repetidos não se confundem. O aviso do diálogo conta por id (`contarMovimentacoes`).
> Histórico (v1.4): `app.js` L51 e L53: as movimentações guardavam `product: p.name`; o histórico continuava exibindo o nome do produto excluído e mantinha o nome antigo após renomear. Na v1.5 (issue #4) o diálogo contava pelo nome.

### 4.17 `openMovement`

- **Linha:** v1.4 L52 (referência original; a posição mudou com o Prettier).
- **Assinatura:** `openMovement(): void`
- **Lê:** `data.products`.
- **Escreve / efeitos:**
  - Se `data.products.length === 0`: `notify('Cadastre um produto antes de movimentar.')` e `return` (R13); o diálogo não abre.
  - Senão: `#movement-form.reset()`; `#move-product.innerHTML` ← uma `<option value="${p.id}">` por produto, com texto `${escape(p.name)} · ${escape(p.sku)}`; **(v1.5)** `clearMovementError()` e `updateMovementBalance()`; `#movement-dialog.showModal()`.
- **Chamada por:** `#move-btn`.
- **Chama:** `notify`, `escape`, `clearMovementError`, `updateMovementBalance`.

As opções são recriadas a cada abertura, e o `reset()` devolve `#move-type` ao primeiro item ("Entrada") e `#move-quantity` ao valor `1` (atributo `value="1"`).
Na v1.5 o diálogo abre sem erro visível e já com a prévia `#move-balance` preenchida (por exemplo, `Saldo atual: 3 un. · Após a entrada: 4 un.`).

#### Helpers do diálogo de movimentação (v1.5)

| Função | O que faz |
|---|---|
| `selectedMovementProduct()` | Devolve o produto de `#move-product` (`data.products.find(x => x.id === Number(...))`) ou `undefined`. |
| `clearMovementError()` | Esvazia e oculta `#move-quantity-error` (`textContent = ''`, `hidden = true`) e remove `aria-invalid` de `#move-quantity`. |
| `showMovementError(message)` | Mostra `message` em `#move-quantity-error` (via `textContent`), marca `#move-quantity` com `aria-invalid="true"` e devolve o foco a ele. |
| `updateMovementBalance()` | Escreve em `#move-balance` (via `textContent`) `Saldo atual: X un.` e, se `aplicarMovimentacao` aceitar a quantidade digitada, ` · Após a saída: Y un.` (ou `Após a entrada`). Sem produto, esvazia o texto. |
| `onMovementFieldChange()` | `clearMovementError()` e `updateMovementBalance()`; é o handler de `change` de `#move-product` e `#move-type` e de `input` de `#move-quantity`. |

### 4.18 `saveMovement`

- **Linha:** v1.4 L53 (referência original).
- **Assinatura:** `saveMovement(event: SubmitEvent): void`
- **Parâmetros:** `event`, o evento `submit` de `#movement-form`; só `preventDefault()` é usado.
- **Retorno:** nenhum.
- **Lê:** `#move-type`, `#move-quantity` (`Number`), `#move-note` (com `trim()`) e o produto `p = selectedMovementProduct()`.
- **Escreve / efeitos:** em caso de sucesso, `p.stock = result.estoque` (entrada soma, saída subtrai), `data.movements.push(...)`, `persist()`, `render()`, `#movement-dialog.close()` e `notify('Movimentação registrada com sucesso.')`. Em erro, nada é gravado nem persistido e o diálogo continua aberto.
- **Chamada por:** evento `submit` de `#movement-form`.
- **Chama:** `selectedMovementProduct`, `aplicarMovimentacao` (de `regras.js`), `showMovementError`, `notify`, `persist`, `render`.

Passo a passo (v1.5):

1. `event.preventDefault()` é a primeira instrução; depois lê tipo, quantidade (`Number(...)`), observação e produto.
2. `result = aplicarMovimentacao(p, type, quantity)`. Toda a validação (produto, tipo, quantidade inteira maior que zero e saída maior que o saldo) está na regra pura, na ordem produto, tipo, quantidade, saldo (R14, R15).
3. Se `!result.ok`: quando `result.campo === 'quantidade'`, `showMovementError(result.erro)` (mensagem sob o campo Quantidade, com foco e `aria-invalid`); nos demais casos (`produto`, `tipo`), `notify(result.erro)`. Em ambos, `return`: não há `push`, `persist` nem `close`.
4. `p.stock = result.estoque` (R16 para entrada; R17 para saída, que agora subtrai).
5. **v1.5 (issue #5):** `data.movements.push({ id: data.proximoIdMovimentacao, produtoId: p.id, type, quantity, note, date: new Date().toISOString() })` e `data.proximoIdMovimentacao += 1` (R10, R18; D5 e D10 corrigidos). Histórico (v1.4): `data.movements.push({id: Math.max(0, ...ids) + 1, product: p.name, type, quantity, note, date: new Date().toISOString()})`, com os mesmos campos. Como a regra só aceita `entrada` e `saida`, um tipo desconhecido não chega mais ao histórico por esta tela.
6. `persist()`, `render()`, `close()` e o toast de sucesso.

**Interação com `<form method="dialog">` e `preventDefault()`.** `#movement-form` é `method="dialog"`, e `event.preventDefault()` impede o fechamento automático; o diálogo só fecha pelo `close()` do passo 6.
Na v1.5 o formulário tem `novalidate`: o navegador não bloqueia mais quantidade vazia, `0`, negativa ou decimal com balão nativo (cujo texto varia entre Chrome e Firefox). Esses valores chegam ao JS e recebem a mesma mensagem, `Informe uma quantidade inteira maior que zero.`, em `#move-quantity-error` (`role="alert"`). Os atributos `required`, `min="1"` e `step="1"` continuam no input por semântica e teclado.
O erro some quando o usuário altera produto, tipo ou quantidade (`onMovementFieldChange`) e ao reabrir o diálogo.

> [!NOTE]
> **Corrigido na v1.5 (issue #1) — D1: saída agora reduz o estoque**
> `saveMovement` usa `aplicarMovimentacao` e grava `p.stock = result.estoque`: a saída subtrai e uma saída maior que o saldo é bloqueada com `Saída de X un. maior que o saldo atual (Y un.) de <produto>.`, sem alterar saldo nem histórico. Cobertura: `test/unit/regras.test.js` e `test/e2e/movimentacao.e2e.test.js`. Saldos gravados no navegador pela v1.4 são migrados como estão e podem estar inflados; o `LEIA-ME.txt` orienta conferir e corrigir pela edição do produto.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a movimentação guarda o `produtoId`.** `saveMovement` grava `produtoId: p.id` e usa `proximoIdMovimentacao`; o histórico resolve o nome pelo id (renomear reflete; excluir mostra "Produto removido"; nomes repetidos não se confundem). Histórico (v1.4): `app.js` L53: `product:p.name`; renomear (L50) ou excluir (L51) deixava o histórico com o nome antigo ou órfão, e dois produtos com o mesmo nome eram indistinguíveis.

> [!WARNING]
> **Comportamento atual / defeito conhecido — D7: tipo de movimentação não validado**
> `app.js` L53: `type=$('move-type').value` é usado sem checar se é `entrada` ou `saida`.
> Efeito: um tipo desconhecido é gravado sem alterar o estoque e sem passar pela checagem de saída; depois aparece como "Entrada" no painel (L43) e como "Saída" no histórico (L48). O HTML só oferece `entrada` e `saida` (`index.html` L52), então a interface atual não produz esse caso. Sem cartão no plano v1.5.

### 4.19 `exportCsv`

- **Linha:** L54.
- **Assinatura:** `exportCsv(): void`
- **Lê:** `filtered()` (respeita busca e categoria atuais).
- **Escreve / efeitos:** monta o CSV, cria `Blob` e URL temporária, cria um `<a>` com `download='stocklab-produtos.csv'`, chama `a.click()`, agenda `URL.revokeObjectURL` em 500 ms e chama `notify('Exportação concluída.')`. Não usa `localStorage`.
- **Chamada por:** `#export-btn` (L62).
- **Chama:** `filtered`, `notify`.

Montagem do arquivo (R26):

- Cabeçalho: `['Código','Nome','Categoria','Preço','Estoque']`; linhas: `[p.sku, p.name, p.category, p.price, p.stock]` (a coluna "Código" recebe o SKU).
- Cada célula vira `"` + valor com `"` duplicado + `"`; células unidas por `;` e linhas por `\r\n`.
- O conteúdo do `Blob` é `'﻿' + csv` (BOM UTF-8), tipo `text/csv;charset=utf-8`.
- O `<a>` não é inserido no documento; o clique é disparado no elemento solto.
- Se o filtro não retornar produtos, o CSV contém só o cabeçalho.

```js
const csv=[header,...lines].map(a=>a.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(';')).join('\r\n');
```

> [!WARNING]
> **Comportamento atual / defeito conhecido — D12: preço bruto com ponto decimal no CSV**
> `app.js` L54: o preço entra como `p.price` e vira `String(value)`, por exemplo `2899.9`, entre aspas e sem formatação de moeda.
> Efeito: com separador `;` (convenção de planilha pt-BR), o valor `"2899.9"` pode não ser reconhecido como número em uma planilha configurada para vírgula decimal. Sem cartão no plano v1.5.

### 4.20 Handler de delegação da tabela de produtos

- **Linha:** L59 (arrow anônima no `click` de `#product-table`).
- **Assinatura:** `(e: MouseEvent): void`
- **Lê:** `e.target.closest('[data-edit]')` e `e.target.closest('[data-remove]')`.
- **Efeitos:** se achar `data-edit`, chama `openProduct(Number(edit.dataset.edit))`; se achar `data-remove`, chama `removeProduct(Number(remove.dataset.remove))`.
- **Chama:** `openProduct`, `removeProduct`.

```js
$('product-table').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),remove=e.target.closest('[data-remove]');if(edit)openProduct(Number(edit.dataset.edit));if(remove)removeProduct(Number(remove.dataset.remove));});
```

> [!NOTE]
> **Atualizado na v1.5 (issue #4).** O texto do listener não mudou, mas o efeito de `removeProduct` sim: abre o diálogo de confirmação (seção 4.16).

A delegação existe porque os botões são recriados a cada `renderProducts` (L47); o listener fica no `<tbody>`, que é estável. São dois `if` independentes
(não `else if`), mas um clique só atinge um dos botões por vez.

### 4.21 Handler anônimo de reset

- **Linha:** L63 (arrow anônima no `click` de `#reset-btn`).
- **Assinatura:** `(): void`
- **Lê:** resultado de `confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')`.
- **Escreve / efeitos (se confirmado):** `data = initialData()` (v1.5: contadores 9 e 4); `persist()`; `#search-input.value = ''`; `#category-filter.value = ''`; `render()`; v1.5 (issue #5): esvazia e esconde `#storage-alert`; `notify('Dados da demonstração restaurados.')`. Se cancelado, nada acontece. **Não apaga** a chave v14 nem a cópia `.corrompido` (só grava a v15).
- **Chamada por:** clique em `#reset-btn` (`index.html` L27).
- **Chama:** `confirm`, `initialData`, `persist`, `render`, `notify`.

```js
if(confirm('Restaurar os dados iniciais da demonstração? ...')){data=initialData();persist();$('search-input').value='';$('category-filter').value='';render();notify('Dados da demonstração restaurados.');}
```

Não muda de aba (`tab` não é chamada) e não fecha diálogos (R27). Como `#reset-btn` fica no bloco `hero` do `index.html` (L27), fora das seções `.tab-content`, o botão está disponível em todas as abas; o mesmo vale para `#add-btn`.

### 4.22 `regras.js`: `aplicarMovimentacao`, `calcularValorEmEstoque`, `validarPreco`, `contarMovimentacoes`, `migrarV14paraV15`, `validarDadosV15` e `produtoDaMovimentacao` (v1.5)

`regras.js` (raiz do projeto) contém a regra de movimentação como função pura, sem DOM, sem `Date` e sem `localStorage`. É um UMD mínimo (IIFE): no navegador publica `window.StockLabRegras`; no Node, `module.exports`. É carregado por `<script defer src="regras.js">` antes de `app.js`, e `app.js` faz `const { aplicarMovimentacao, calcularValorEmEstoque, validarPreco, contarMovimentacoes, migrarV14paraV15, validarDadosV15, produtoDaMovimentacao } = window.StockLabRegras;` (v1.5, issue #5; a guarda de carga exige as 7 funções) logo após `'use strict'`. Sem `import`/`export` (não funcionam via `file://`). O objeto exportado é congelado e expõe só `aplicarMovimentacao`, `calcularValorEmEstoque`, `validarPreco`, `contarMovimentacoes`, `migrarV14paraV15`, `validarDadosV15` e `produtoDaMovimentacao` (nesta ordem; issue #5: as três últimas; v1.5, issue #4: a desestruturação em `app.js` ganhou `contarMovimentacoes`).

`aplicarMovimentacao(produto, tipo, quantidade)` não altera `produto` e valida nesta ordem: produto, tipo, quantidade, saldo.

| Situação | Retorno |
|---|---|
| Entrada válida | `{ ok: true, estoque: produto.stock + quantidade }` |
| Saída válida (`quantidade <= stock`) | `{ ok: true, estoque: produto.stock - quantidade }` |
| Produto inválido (não objeto, sem `name` texto ou `stock` inteiro >= 0) | `{ ok: false, estoque: null, campo: 'produto', erro: 'Selecione um produto válido.' }` |
| Tipo diferente de `'entrada'`/`'saida'` (exato, sem trim) | `{ ok: false, estoque: stock, campo: 'tipo', erro: 'Tipo de operação inválido.' }` |
| Quantidade que não é número inteiro seguro maior que zero (string, `NaN`, decimal, 0, negativa) | `{ ok: false, estoque: stock, campo: 'quantidade', erro: 'Informe uma quantidade inteira maior que zero.' }` |
| Saída maior que o saldo | `{ ok: false, estoque: stock, campo: 'quantidade', erro: 'Saída de X un. maior que o saldo atual (Y un.) de <produto>.' }` |

No sucesso o objeto tem só `ok` e `estoque`. O nome do produto entra cru na mensagem; a interface a exibe com `textContent`. O saldo nunca fica negativo (decisão provisória; a pergunta ao cliente segue pendente).

#### `calcularValorEmEstoque(produtos)` (issue #2)

Função pura que devolve o valor do estoque: Σ `price × stock`. Chamada por `render` para o card "Valor em estoque" e pensada para ser reutilizada no `GET /api/resumo` do back-end Node.

- **Entrada:** array de objetos com `price` e `stock`. Se não for array (`undefined`, `null`, objeto, texto, número, array-like), retorna `0`.
- **Saída:** número em reais, `>= 0`, finito, nunca `-0` nem `NaN`, com no máximo 2 casas decimais (é `centavos / 100`); pode ir direto para `money()` ou para JSON.
- **Cálculo em centavos inteiros:** cada preço vira `Math.round(price * 100)` e é multiplicado por `stock`; os centavos são somados e divididos por 100 uma única vez no fim. Assim não há erro de ponto flutuante (por exemplo `0.1 + 0.2` vale `0.3` e `89.9 × 3` vale `269.7`). Preço com mais de 2 casas (só por dado adulterado) é arredondado por unidade.
- **Itens inválidos são ignorados** (contribuem 0), sem coerção de tipo: elemento que não é objeto; `price` que não é número finito `>= 0` (inclusive strings numéricas como `'89.9'`, `null`, `NaN`, `Infinity`, negativos e valores cujos centavos não são inteiro seguro); `stock` que não é inteiro seguro `>= 0` (inclusive `'3'`, decimais e negativos). Os demais itens continuam somando.
- **Limite:** exato até `Number.MAX_SAFE_INTEGER` centavos (R$ 90.071.992.547.409,91); acima disso o resultado continua finito e `>= 0`, porém aproximado.
- Não altera a entrada (funciona com array e objetos congelados) e nunca lança.

Consequência conhecida: com dado adulterado a tabela de produtos pode exibir `money('89.9')` (R$ 89,90) ou `R$ NaN` no preço, mas o card não conta esse item; a issue #5 valida a forma dos dados na carga, mas não sanea preços nem estoques.

#### `validarPreco(preco)` (issue #3)

Função pura que valida o preço unitário (em reais) de um produto. Chamada por `saveProduct` no cadastro e na edição; pensada para ser reutilizada no back-end Node (`PUT /api/produtos/:id`). Não lê DOM nem `localStorage`, nunca lança e **não faz coerção de tipo** (texto, mesmo numérico, é recusado).

- **Retorno:** `{ ok: true, preco }` (o mesmo número recebido) ou `{ ok: false, campo: 'preco', erro }`.
- **Ordem das verificações (a primeira que falha vence):**
  1. não é número, não é finito ou é menor ou igual a zero (inclui `NaN`, `-0`, negativos, `Infinity`, `null`, `undefined`, texto): `Informe um preço maior que zero.`;
  2. maior que R$ 1.000.000,00 (constante interna `PRECO_MAXIMO`, inclusiva; não exportada): `Informe um preço de até R$ 1.000.000,00.`;
  3. mais de 2 casas decimais (`Number(preco.toFixed(2)) !== preco`): `Informe o preço com no máximo 2 casas decimais.`. Exemplos recusados: `89.955`, `1.005`, `0.001` e `0.1 + 0.2`.
- **Mais de 2 casas é recusado, não arredondado.** Motivos: é a mesma regra que o `step="0.01"` nativo já impunha; arredondar seria perda silenciosa de dado (o defeito D2); e todo preço gravado fica exato em centavos, o que torna `Math.round(price * 100)` de `calcularValorEmEstoque` uma identidade (tabela, card e CSV mostram o mesmo valor).
- Todo valor em centavos de R$ 0,01 a R$ 1.000.000,00 é aceito (sem falso negativo por ponto flutuante).
- Cobertura: `test/unit/regras.test.js` (P1–P9 e U20, que agora exige a lista exata de três funções) e `test/e2e/produto.e2e.test.js` (EP1–EP17).

#### `contarMovimentacoes(movimentos, produto)` (issue #4; critério por id na issue #5)

Função pura que conta as movimentações de um produto; usada por `removeProduct` para o aviso do diálogo de exclusão. Recebe o **produto** (não o nome) para que a issue #5 trocasse só o critério, sem mudar a assinatura nem o chamador (assim foi feito).

- **Critério atual (v1.5, issue #5):** `m.produtoId === produto.id` (igualdade estrita; `produto.id` inteiro seguro > 0). Renomear não muda a contagem; produtos de mesmo nome não se confundem; produto novo não herda o histórico de um excluído (ids não são reaproveitados); movimentações migradas sem vínculo (`produtoId: null`) não contam para ninguém. Histórico (#4): `m.product === produto.name` (igualdade exata do nome), com as limitações citadas em R12.
- **Entradas inválidas valem 0:** `movimentos` que não é array; `produto` que não é objeto ou sem `id` inteiro seguro > 0. Itens inválidos de `movimentos` (`null`, não objeto, `produtoId` de outro tipo) são ignorados. Nunca lança nem altera as entradas.
- **Retorno:** inteiro `>= 0`.
- Cobertura: `test/unit/regras.test.js` (C1–C9, C5b e U20, que agora exige a lista exata de sete funções) e `test/e2e/exclusao.e2e.test.js` (EX1–EX18).

#### `migrarV14paraV15(v14)` (issue #5)

Função pura que converte `{ products, movements }` da v1.4 (movimentação com `product` = nome) para a v1.5. Devolve `{ ok: true, dados, relatorio }` ou `{ ok: false, erro }`. **Tudo-ou-nada:** forma inválida (raiz, listas, produto sem `id` inteiro > 0 único, `name` ou `sku` em texto, movimentação sem `id` único ou sem `product` em texto) recusa tudo. Por movimentação, com igualdade exata do nome: 1 produto liga ao id; 0 produtos: `produtoId: null` + `produtoNome` + `semVinculo: 'nome-inexistente'`; 2 ou mais: `semVinculo: 'nome-repetido'` (não escolhe). Copia `id`, `type`, `quantity`, `note` e `date` só se presentes; produtos com todos os campos; contadores = maior id + 1; relatório `{ produtos, movimentacoes, vinculadas, nomeInexistente, nomeRepetido }`. Não altera a entrada, a saída não compartilha objetos com ela e não há `spread` em argumentos (volume testado). Cobertura: M1–M11. Detalhes em [modelo-de-dados.md](modelo-de-dados.md) §4.1.

#### `validarDadosV15(dados)` (issue #5)

Função pura que valida a forma da v15 e normaliza os contadores. `{ ok: true, dados }` (raiz nova com exatamente `products`, `movements`, `proximoIdProduto`, `proximoIdMovimentacao`; chaves extras descartadas) ou `{ ok: false, erro }`. Exige produtos como acima e movimentações com `id` inteiro > 0 único e (`produtoId` inteiro > 0, ou `null` com `produtoNome` em texto e `semVinculo` válido); uma movimentação no formato da v1.4 (`{ id, product }`) é inválida. Contadores: `proximoIdProduto = max(gravado válido, maior id de produto + 1, maior produtoId + 1)` e `proximoIdMovimentacao = max(gravado válido, maior id + 1)`. Não valida preço, estoque, tipo, quantidade, nota nem data. Cobertura: VD1–VD8.

#### `produtoDaMovimentacao(movimento, produtos)` (issue #5)

Função pura que diz como exibir o produto de uma movimentação: `{ vinculado: true, nome }` (nome **atual**, achado pelo id, igualdade estrita) ou `{ vinculado: false, rotulo, detalhe }`: `produtoId` sem produto: "Produto removido" + `id N`; `produtoId: null`: "Produto não identificado" (`nome-repetido`) ou "Produto removido" + `nome registrado: <nome>`. Nunca lança e devolve texto **sem escape** (quem monta o HTML escapa). Cobertura: PM1–PM7.

## 5. Listeners (L55–L63)

| Linha | Seletor | Evento | Ação | UC |
|---|---|---|---|---|
| L55 | `.nav-link` (todos) | `click` | `tab(b.dataset.tab)` | UC-02 |
| L56 | `[data-open-tab]` (hoje só o botão "Ver todas" em `index.html` L37) | `click` | `tab(b.dataset.openTab)` | UC-02, UC-08 |
| L57 | `[data-close]` (botões de `index.html` L51 e L52; na v1.5 inclui `#product-cancel-btn` e `#product-close-btn`) | `click` | `$(b.dataset.close).close()` | UC-11 |
| L58 | `#add-btn` | `click` | `openProduct()` | UC-04 |
| L58 | `#product-form` | `submit` | `saveProduct` | UC-04, UC-05 |
| v1.5 | `#input-price` | `input` | `clearPriceError` | UC-04, UC-05 |
| L59 | `#product-table` (delegação) | `click` | `openProduct(Number(...))` ou `removeProduct(Number(...))` (v1.5: abre a confirmação) | UC-05, UC-06 |
| v1.5 | `#remove-confirm-btn` | `click` | `confirmRemoveProduct` | UC-06 |
| v1.5 | `#remove-dialog` | `close` | `restoreRemoveFocus` | UC-06 |
| L60 | `#search-input` | `input` | `renderProducts` | UC-03 |
| L60 | `#category-filter` | `change` | `renderProducts` | UC-03 |
| L61 | `#move-btn` | `click` | `openMovement` | UC-07 |
| L61 | `#movement-form` | `submit` | `saveMovement` | UC-07 |
| v1.5 | `#move-product` | `change` | `onMovementFieldChange` | UC-07 |
| v1.5 | `#move-type` | `change` | `onMovementFieldChange` | UC-07 |
| v1.5 | `#move-quantity` | `input` | `onMovementFieldChange` | UC-07 |
| L62 | `#export-btn` | `click` | `exportCsv` | UC-09 |
| L63 | `#reset-btn` | `click` | arrow inline (seção 4.21) | UC-10 |

v1.5 (issue #5): o listener global `storage` (`window.addEventListener('storage', ...)`) só reage à chave v15 (`e.key === KEY`, ou `null` quando o armazenamento é limpo): relê com `syncFromStorage` e chama `render()`. Gravações na v14 (aba antiga) e na cópia `.corrompido` não o disparam.

Os listeners são registrados uma única vez, na carga. Os de L55, L56 e L57 usam `forEach` sobre elementos já presentes no HTML estático.
UC-01 (consultar painel) não tem listener próprio: é a `render()` de L64 e a aba `inicio`. UC-12 (persistir) é chamado de dentro das funções, não por evento.

## 6. Grafo de chamadas

Origem: eventos (nós `EVT_`) e a inicialização. Destino: funções. Os helpers de formatação (`money`, `number`, `escape`) estão agrupados num só nó.

```mermaid
flowchart LR
  EVT_nav["click nav-link L55"] --> tab
  EVT_open["click data-open-tab L56"] --> tab
  EVT_close["click data-close L57"] --> closeDlg["dialog close L57"]
  EVT_add["click add-btn L58"] --> openProduct
  EVT_psubmit["submit product-form L58"] --> saveProduct
  EVT_table["click product-table L59"] -->|"data-edit"| openProduct
  EVT_table -->|"data-remove"| removeProduct
  EVT_search["input search-input L60"] --> renderProducts
  EVT_cat["change category-filter L60"] --> renderProducts
  EVT_move["click move-btn L61"] --> openMovement
  EVT_msubmit["submit movement-form L61"] --> saveMovement
  EVT_export["click export-btn L62"] --> exportCsv
  EVT_reset["click reset-btn L63"] --> resetHandler["reset L63"]
  initLoad["carga L27 e L64"] -->|"fallback L28"| initialData
  initLoad --> render

  tab --> render
  render --> renderProducts
  render --> renderMovements
  render --> fmt["money, number, escape"]
  renderProducts --> filtered
  renderProducts --> status
  renderProducts --> fmt
  renderMovements --> fmt
  saveProduct --> persist
  saveProduct --> render
  saveProduct --> notify
  removeProduct --> persist
  removeProduct --> render
  removeProduct --> notify
  openMovement --> notify
  saveMovement --> persist
  saveMovement --> render
  saveMovement --> notify
  exportCsv --> filtered
  exportCsv --> notify
  resetHandler --> initialData
  resetHandler --> persist
  resetHandler --> render
  resetHandler --> notify
  persist -->|"em caso de erro L29"| notify
```

## 7. Fluxos

### 7.1 Inicialização

> [!NOTE]
> **Atualizado na v1.5 (issue #5).** A carga é `carregar()`: v15 válida; v15 ilegível (cópia `.corrompido`, aviso, dados de exemplo); migração da v1.4 uma vez; v1.4 ilegível (aviso); ou dados de exemplo (ver 4.6, "Carga do `localStorage`"). Depois dos listeners, o bloco "Fim da carga" grava a migração e mostra o aviso, e só então vem o `render()` final. O diagrama e o texto abaixo são da v1.4.

O script roda depois do parse do HTML (`defer`, `index.html` L9). A carga lê o `localStorage` (L27); se não houver dados válidos ou ocorrer erro, usa a demonstração sem aviso (L28).
Em seguida os listeners são registrados (L55–L63) e `render()` desenha a tela (L64). A carga não grava: a demonstração só é persistida na primeira ação que chame `persist()` (R03).

```mermaid
flowchart TD
  A["Script app.js executa (defer)"] --> B["JSON.parse de localStorage KEY (L27)"]
  B -->|"lançou exceção"| F["data = initialData() sem aviso (L28)"]
  B -->|"sem erro"| C{"saved tem products e movements?"}
  C -->|"sim"| D["data = saved sem validar tipos (L27)"]
  C -->|"não ou null"| F
  D --> G["Registra listeners L55 a L63"]
  F --> G
  G --> H["render() (L64)"]
  H --> I["Aba visível definida pelo HTML: inicio (index.html L17 e L29)"]
```

### 7.2 Salvar produto

Cobre UC-04 (cadastrar) e UC-05 (editar). Na v1.4, o ramo de edição não gravava o preço (D2) e, se o id não existisse, ainda mostrava "Produto atualizado." (D6); ambos corrigidos na v1.5.
O diálogo só fecha no fim do caminho de sucesso (`close()`); em erro de validação ele permanece aberto.

> [!NOTE]
> **Atualizado na v1.5 (issue #3).** O diagrama abaixo é o da v1.4 e foi mantido como histórico. Fluxo da v1.5: `submit` → `preventDefault` e leitura dos campos → `validarPreco` (preço) e regra antiga (nome, SKU, quantidade); se algo for inválido, erro no campo do preço (`showPriceError`) e/ou toast `Revise os campos do produto.` e `return` →
> `syncFromStorage()` → edição: produto existe? **não**: `render()` + `showProductNotFound()` (sem `persist`, sem sucesso); **sim**: atribui nome, SKU, categoria, **preço** e estoque; cadastro: `push` com id calculado sobre os dados sincronizados →
> `gravado = persist()` → `render()` → `close()` → toast de sucesso só se `gravado`. Os nós D2 e D6 do diagrama abaixo não existem mais.

```mermaid
flowchart TD
  S["submit product-form (L58)"] --> PD["preventDefault e leitura dos campos (L50)"]
  PD --> V{"nome e SKU preenchidos, preço finito, estoque inteiro maior ou igual a 0?"}
  V -->|"não"| E1["notify Revise os campos do produto. e return - diálogo aberto"]
  V -->|"sim"| ID{"id preenchido? (Number de product-id diferente de 0)"}
  ID -->|"sim: edição"| F{"produto com esse id existe?"}
  F -->|"sim"| U["atualiza nome, sku, categoria e estoque"]
  U --> DEF2["preço descartado - D2"]
  F -->|"não"| DEF6["nada é alterado - D6"]
  ID -->|"não: cadastro"| P["push com id = proximoIdProduto (v1.5; v1.4: max mais 1, D10), preço incluído"]
  DEF2 --> PS["persist()"]
  DEF6 --> PS
  P --> PS
  PS --> R["render()"]
  R --> C["product-dialog close()"]
  C --> N{"era edição?"}
  N -->|"sim"| N1["notify Produto atualizado. - também no ramo D6"]
  N -->|"não"| N2["notify Produto cadastrado."]

  classDef defect fill:#ffe0e0,stroke:#c00,color:#600
  class DEF2,DEF6 defect
```

### 7.3 Registrar movimentação

Fluxo mais importante da aplicação (UC-07). Desde a v1.5, entrada soma e saída subtrai (D1 corrigido), com a validação centralizada em `aplicarMovimentacao`.
O registro grava o `produtoId` (v1.5, issue #5; na v1.4 gravava o nome, D5) e a data em ISO UTC.

```mermaid
flowchart TD
  S["submit movement-form"] --> PD["preventDefault e leitura dos campos"]
  PD --> AM["result = aplicarMovimentacao(p, type, quantity)"]
  AM --> OK{"result.ok?"}
  OK -->|"não, campo quantidade"| E1["showMovementError sob Quantidade - diálogo aberto, nada gravado"]
  OK -->|"não, produto ou tipo"| E2["notify result.erro - diálogo aberto, nada gravado"]
  OK -->|"sim"| ST["p.stock = result.estoque (entrada soma, saída subtrai)"]
  ST --> PUSH["push do movimento com produtoId = p.id e date ISO UTC (v1.5; v1.4: product = nome, D5)"]
  PUSH --> PS["persist()"]
  PS --> R["render()"]
  R --> C["movement-dialog close()"]
  C --> N["notify Movimentação registrada com sucesso."]
```

### 7.4 Excluir produto

> [!NOTE]
> **Atualizado na v1.5 (issue #4) — D4 corrigido.** "Excluir" só abre a confirmação; a exclusão acontece em `confirmRemoveProduct`, com sincronização antes de decidir e `persist()` checado. O diagrama da v1.4 segue abaixo, como histórico.

```mermaid
flowchart TD
  A["click em data-remove"] --> B["removeProduct(id): syncFromStorage, removeTarget, resetRemoveDialog"]
  B --> P{"produto existe?"}
  P -- "não" --> NF["showRemoveNotFound (só Fechar)"]
  P -- "sim" --> W["descrição + contarMovimentacoes: aviso e Excluir mesmo assim se n > 0"]
  W --> F["showModal, foco em Cancelar"]
  F --> X{"Cancelar, ✕ ou Esc?"}
  X -- "sim" --> CL["close: restoreRemoveFocus"]
  X -- "confirmar" --> C2["confirmRemoveProduct: syncFromStorage"]
  C2 --> Q{"produto ainda existe?"}
  Q -- "não" --> NF
  Q -- "sim" --> G["filter, gravado = persist()"]
  G --> R{"gravado?"}
  R -- "não" --> RB["rollback de data.products; sem toast de sucesso"]
  R -- "sim" --> OK["render, close, notify Produto excluído."]
  RB --> CL
  OK --> CL
```

**Histórico (v1.4):** o clique em "Excluir" ia direto de `removeProduct` ao `filter`, sem confirmação (D4). As movimentações do produto permanecem como estão (D5; na v1.5, issue #5, passam a aparecer como "Produto removido", com o id).

```mermaid
flowchart LR
  A["click em data-remove (L59)"] --> B["removeProduct(id) (L51)"]
  B --> C["data.products filter por id diferente (sem confirm - D4, v1.4)"]
  C --> D["persist()"]
  D --> E["render()"]
  E --> F["notify Produto excluído."]
  C -.-> G["data.movements intacto (v1.4: histórico com nome órfão, D5)"]
```

### 7.5 Exportar CSV

O CSV usa `filtered()`, portanto reflete a busca e a categoria selecionadas no momento do clique. Não grava nada no `localStorage`.

```mermaid
flowchart LR
  A["click export-btn (L62)"] --> B["exportCsv() (L54)"]
  B --> C["filtered() produtos do recorte atual"]
  C --> D["monta CSV: ponto e vírgula, CRLF, aspas em todas as células"]
  D --> E["Blob com BOM e URL temporária"]
  E --> F["link download stocklab-produtos.csv e click"]
  F --> G["revokeObjectURL após 500 ms"]
  F --> H["notify Exportação concluída."]
```

### 7.6 Restaurar dados da demonstração

O botão pede confirmação com `confirm`. Se confirmado, os dados voltam ao estado inicial, são gravados e os filtros são limpos; a aba atual não muda. v1.5 (issue #5): o aviso da carga é escondido e as chaves v14 e `.corrompido` não são tocadas.

```mermaid
flowchart TD
  A["click reset-btn (L63)"] --> B{"confirm: Restaurar os dados iniciais da demonstração?"}
  B -->|"cancelar"| X["nada acontece"]
  B -->|"confirmar"| C["data = initialData()"]
  C --> D["persist()"]
  D --> E["limpa search-input e category-filter"]
  E --> F["render()"]
  F --> G["notify Dados da demonstração restaurados."]
```

### 7.7 Troca de aba

Os dois tipos de gatilho (menu lateral, L55, e botão "Ver todas", L56) chamam `tab(nome)`. A função alterna as classes, atualiza os três textos de cabeçalho
e termina com `render()`, que redesenha métricas, listas e tabelas. Um nome fora de `titles` interrompe no passo dos textos (D11).

```mermaid
sequenceDiagram
  actor U as Usuario
  participant NL as nav-link
  participant T as tab
  participant R as render
  U->>NL: clique (L55)
  NL->>T: tab(b.dataset.tab)
  T->>T: currentTab = name
  T->>T: alterna active e hidden (L33)
  T->>T: grava crumb, page-title e page-description
  T->>R: render()
  R-->>U: métricas, listas e tabelas atualizadas
```

## 8. Dependências do DOM

A tabela completa de ids, atributos `data-*` e elementos esperados pelo JS está em [interface-html.md](interface-html.md) (não repetida aqui).
Pontos relevantes para quem lê o JS:

- **Ids acoplados:** o JS usa os ids literais (`toast`, `crumb`, `page-title`, `metric-*`, `product-table`, `movement-table`, `*-dialog`, `*-form`, `input-*`, `move-*`, entre outros) e os ids `tab-<nome>` montados por template em L33. Renomear um id no HTML exige alterar o JS.
- **Atributos `data-*`:** `data-tab` (L33, L55), `data-open-tab` (L56), `data-close` (L57), `data-edit` e `data-remove` (gerados em L47, lidos em L59).
- **`$(id)` sem o elemento:** `document.getElementById` devolve `null` e o acesso seguinte lança `TypeError`. Não há checagem em nenhum ponto. Como o registro dos listeners é sequencial (L55–L63), um id ausente interrompe o script naquela linha e os listeners seguintes não são registrados.
- **Classes que o JS alterna:** `active` (L33, em `.nav-link`), `hidden` (L33, em `.tab-content`), `visible` (L32, em `#toast`).
- **Classes que o JS gera nos templates:**
  - painel (L41, L43): `item-row`, `item-name`, `item-sub`, `qty-tag`, `empty`, `movement-meta`, `movement-type` (com `saida` quando a movimentação é saída);
  - tabela de produtos (L47): `state-badge` com `good`, `low` ou `zero`, `table-actions` e `danger` (no botão Excluir);
  - histórico (L48): `state-badge` com `good` (entrada) ou `low` (demais).
- **Estilo inline gerado pelo JS:** apenas na linha de lista vazia da tabela de produtos (L47: `style="text-align:center;padding:35px"`).
- Os significados visuais das classes estão em [css.md](css.md).

## 9. Pontos de extensão (onde estão os valores fixos)

| Valor fixo | Onde está |
|---|---|
| Limite de estoque baixo (`5`) | L34 (`p.stock<5`), L39 (contagem) e L40 (lista): literal repetido em três lugares |
| Duração do toast (3500 ms) | L32 |
| Revogação da URL do CSV (500 ms) | L54 |
| Quantidade de movimentações no painel (4) | L42 (`slice(0,4)`) |
| Categoria padrão do cadastro (`'Informática'`) | L49 |
| Lista de categorias | Não está no JS: vem de `index.html` L41 (filtro) e L51 (formulário) |
| Tipos de movimentação | Não estão no JS: vêm de `index.html` L52; o JS compara com os literais `'entrada'` e `'saida'` em L43, L48 e L53 |
| Valores iniciais dos contadores de id (9 e 4) | `initialData` (v1.5) |
| Nome do arquivo CSV (`stocklab-produtos.csv`) | L54 |
| Colunas, separador (`;`), quebra de linha (`\r\n`) e BOM do CSV | L54 |
| Chave do `localStorage` | `KEY` (v15), `KEY_V14` e `KEY_CORROMPIDO` (v1.5); v1.4: L4 |
| Textos do aviso da carga | `AVISO_CORROMPIDO`, `AVISO_CORROMPIDO_SEM_COPIA`, `AVISO_V14_ILEGIVEL`, `AVISO_MIGRADO` (v1.5) |
| Rótulos "Produto removido" e "Produto não identificado" | `produtoDaMovimentacao` (`regras.js`, v1.5) |
| Moeda e idioma (`BRL`, `pt-BR`) | L23, L24, L43, L48 |
| Textos de aba (`titles`) | L33 |
| Textos de toast e do `confirm` | Ver tabela da seção 4.7 e L63 |
| Dados de demonstração | L5–L21 |
