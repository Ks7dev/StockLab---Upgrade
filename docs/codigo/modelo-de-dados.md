# Modelo de dados

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

Voltar para o [README](README.md).

## 1. Visão geral

> [!NOTE]
> **Atualizado na v1.5 (issues #5, #29 e #30).** Pela #5, o objeto raiz ganhou dois contadores de id, a chave passou a `stocklab.demo.v15` e as movimentações guardam o `produtoId` (D5 e D10). Pela #30, os dados do estoque só são carregados depois do login, e os usuários e as permissões ficam em outra chave do `localStorage`, com a sessão no `sessionStorage` (§9.1; ver [acesso-e-perfis.md](acesso-e-perfis.md)). Pela #29, o tipo, a quantidade e a data da movimentação passam a ser validados na carga quando presentes. O texto abaixo descreve a develop; referências da v1.4 vêm marcadas com "(v1.4)".

Todo o estado da aplicação é um único objeto em memória, `data`, com duas listas e dois contadores (v1.5):

```text
data = { products: Product[], movements: Movement[], proximoIdProduto: number, proximoIdMovimentacao: number }
```

Histórico (v1.4): `data = { products: Product[], movements: Movement[] }`, em `app.js` L26 (v1.4).

- `data` (`app.js` L297) é `null` até o login. A carga (`carregar`, `app.js` L267) só roda em `iniciarPainel` (`app.js` L1395), depois que a sessão é validada: `data` vem do `localStorage` (v15 válida, ou migrada da v1.4) ou, se não houver dado utilizável, de `initialData` (`app.js` L122). Na v1.4 a carga era `app.js` L27–L28 (v1.4).
- A cada `persist` (`app.js` L304), o objeto inteiro é serializado com `JSON.stringify` e gravado sob uma única chave (`KEY`, `app.js` L72, a v15; na v1.4, `app.js` L29 (v1.4)).
- Não há banco de dados, servidor, API nem outro armazenamento. A aba "Sobre" informa `Local neste navegador` (`index.html` L80).
- Os formatos de moeda e número usados na exibição (`money`, `app.js` L230, e `number`, `app.js` L232) não alteram o dado armazenado: preços ficam como números JS.

## 2. Armazenamento

| Item | Valor | Fonte |
|---|---|---|
| Chave | v1.5: `stocklab.demo.v15`; v1.4: `stocklab.demo.v14` | `KEY` (`app.js` L72) |
| Chave da v1.4 (só leitura) | `stocklab.demo.v14`: lida uma vez para migrar; **nunca gravada nem apagada** | `KEY_V14` (`app.js` L74); lida em `carregar` (`app.js` L267) |
| Cópia de dados ilegíveis | `stocklab.demo.v15.corrompido`: cópia literal do texto da v15 que não pôde ser lido | `KEY_CORROMPIDO` (`app.js` L76) |
| Conteúdo | v1.5: JSON de `{products, movements, proximoIdProduto, proximoIdMovimentacao}`; v1.4: `{products, movements}` | `persist` (`app.js` L304) |
| Escopo | `localStorage` da origem do navegador: cada navegador/perfil tem a sua cópia. Em `file://` o escopo depende do navegador | `readStorage` (`app.js` L258) e `persist` (`app.js` L304) |
| Leitura | na carga (`carregar`, `app.js` L267) e, durante o uso, antes de cada decisão de gravação (`syncFromStorage`, `app.js` L300, via `readStorage`) e no evento `storage` (`app.js` L1347); toda leitura da v15 passa por `validarDadosV15` (`regras.js` L306) por meio de `interpretar` (`app.js` L249) | `syncFromStorage` (`app.js` L300) |
| Gravação | `persist`, chamada por `saveProduct` (`app.js` L719), `confirmRemoveProduct` (`app.js` L821), `saveMovement` (`app.js` L890) e pelo listener de `reset-btn` (`app.js` L1360), mais a migração na carga | `persist` (`app.js` L304) |
| Gravação na carga | só a **migração** (uma vez, no fim da carga) e a cópia `.corrompido`; nos demais casos a carga não grava (R03) | `aplicarCarga` (`app.js` L1380) |
| Chaves de acesso e sessão | usuários e permissões em `stocklab.acesso.v15` (`localStorage`); sessão e tentativas de login no `sessionStorage`. **Não fazem parte de `data`**: ver §9.1 | `KEY_ACESSO` (`app.js` L100) |

Tratamento de erros:

- **Leitura (v1.5):** `interpretar` (`app.js` L249) faz `JSON.parse` + `validarDadosV15` dentro de `try`; JSON inválido ou fora do formato vale `null`. Na carga, v15 ilegível: cópia em `.corrompido`, dados de exemplo e aviso (R02); durante o uso, `readStorage` devolve `null` e o app mantém o que está em memória.
- **Leitura (v1.4, histórico)**, em `app.js` L27–L28 (v1.4): `JSON.parse(localStorage.getItem(KEY))` dentro de `try`. Se o valor não existia (`null`), se `products` ou `movements` faltavam, ou se o JSON era inválido (exceção), usava-se `initialData()` sem aviso ao usuário.
- **Gravação** (`persist`, `app.js` L304): se `setItem` lançar exceção (por exemplo, cota excedida ou armazenamento bloqueado), mostra o toast "O navegador não conseguiu salvar os dados localmente." e a alteração permanece apenas em memória.

Estados da v1.5 (carga e gravação):

```mermaid
stateDiagram-v2
    [*] --> Carga
    state "Carga" as Carga
    state "v15 valida (usada)" as V15
    state "v15 ilegivel (copia em .corrompido)" as V15Ruim
    state "Migracao da v14 (grava a v15 uma vez)" as Migra
    state "v14 ilegivel (v14 intacta)" as V14Ruim
    state "Demo apenas em memoria" as Demo
    state "Gravado" as Grav

    Carga --> V15: chave v15 valida
    Carga --> V15Ruim: chave v15 ilegivel
    Carga --> Migra: sem v15 e v14 valida
    Carga --> V14Ruim: sem v15 e v14 ilegivel
    Carga --> Demo: sem v15 e sem v14
    V15Ruim --> Demo: aviso, nao sobrescreve
    V14Ruim --> Demo: aviso, nao grava
    Migra --> Grav: persist unico e aviso
    V15 --> Grav: persist apos cadastro, edicao, exclusao ou movimentacao
    Demo --> Grav: 1a acao que chama persist
```

Estados da v1.4 (histórico):

```mermaid
stateDiagram-v2
    [*] --> SemChave
    state "Sem chave salva" as SemChave
    state "Gravado" as Gravado
    state "Demo apenas em memoria" as DemoMem

    SemChave --> DemoMem: Carga - chave ausente ou JSON invalido
    DemoMem --> Gravado: 1a acao que chama persist
    Gravado --> Gravado: persist apos cadastro, edicao, exclusao ou movimentacao
    Gravado --> Gravado: Restaurar demonstracao (initialData e persist)
    Gravado --> DemoMem: Carga - JSON invalido ou sem products e movements
```

> [!NOTE]
> **Atualizado na v1.5 (issue #5) — R03.** A carga só grava a migração da v1.4 (uma vez, no fim da carga) e a cópia `.corrompido`. A demonstração só passa a existir no `localStorage` depois da primeira ação que chama `persist()`. Enquanto isso, recarregar a página recria a demo em memória. Histórico (v1.4): `app.js` L64 (v1.4) apenas chamava `render()`: a carga nunca gravava. Na develop a carga só acontece depois do login (`iniciarPainel`, `app.js` L1395).

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: validação na carga.** `validarDadosV15` (`regras.js`) valida a forma (listas, `id` inteiro > 0 único, `name` e `sku` em texto, `produtoId`) e normaliza os contadores; tipos de preço, estoque, quantidade, tipo e data não são validados. Histórico (v1.4): a carga aceitava qualquer objeto com `products` e `movements` "verdadeiros" (`saved?.products && saved?.movements`, `app.js` L27 (v1.4)); listas vazias eram aceitas, pois um array vazio é verdadeiro em JS.

## 3. Entidade Product

Cada produto é um objeto com seis campos armazenados (dados de demonstração em `initialData`, `app.js` L133; criação no cadastro por `saveProduct`, `app.js` L753). Na v1.4: `app.js` L7–L14 e L50 (v1.4).

| Campo | Tipo JS | Obrigatório | Origem no formulário | Validação JS | Validação HTML (`index.html` L134–L158; v1.4: L51 (v1.4)) | Quem altera |
|---|---|---|---|---|---|---|
| `id` | number (inteiro) | sim | `#product-id` (hidden); no cadastro é gerado | gerado por `data.proximoIdProduto` (`app.js` L752); na edição, `Number(...)` e `if(id)` decidem entre editar e cadastrar (`app.js` L722). Na v1.4: `Math.max(0,...ids)+1` (L50 (v1.4)) | campo oculto, sem regra | cadastro (cria); nunca é alterado depois |
| `name` | string | sim | `#input-name` | `validarProduto` (`regras.js`): `trim()`, obrigatório, até 70 caracteres (pode repetir) | `required`, `maxlength="70"` | cadastro e edição |
| `sku` | string | sim | `#input-sku` | `validarProduto`: `trim()` e maiúsculas (`normalizarSku`), obrigatório, até 20 caracteres depois de normalizar, único entre os produtos (comparação normalizada, ignorando o próprio produto na edição) | `required`, `maxlength="20"` | cadastro e edição |
| `category` | string | sim | `#input-category` | `validarProduto`: um item de `CATEGORIAS` (`regras.js`); fora da lista é recusado | `<select>` vazio no HTML, preenchido por `preencherCategorias` (`app.js`) com `CATEGORIAS`; padrão `CATEGORIAS[0]` (Informática) em `openProduct` | cadastro e edição |
| `price` | number | sim | `#input-price` | v1.5: `validarPreco` (`regras.js`): maior que zero, até R$ 1.000.000,00 e no máximo 2 casas (v1.4: `Number(...)` e `Number.isFinite`, L50 (v1.4)) | v1.5: `type="number"`, `min="0.01"`, `max="1000000"`, `step="0.01"`, `required` (só dica: o formulário tem `novalidate`); v1.4: `step="0.01"`, `min="0"`, `required` | cadastro e edição (v1.5; na v1.4 somente cadastro, ver D2) |
| `stock` | number (inteiro) | sim | `#input-stock` | `validarProduto`: inteiro seguro >= 0 (texto vazio é recusado; `-0` vira `0`) | `type="number"`, `step="1"`, `min="0"`, `required` | cadastro, edição e movimentação (entrada soma, saída subtrai: `p.stock = result.estoque`, `saveMovement`, `app.js` L890) |

O SKU é gravado em maiúsculas e sem espaços nas pontas a cada cadastro ou edição (cartão 21); produtos gravados antes ficam como estão até serem editados.

Campo derivado (não armazenado): a **situação** do produto, calculada por `situacaoDoEstoque` (`regras.js` L397); na v1.4 era `status(p)` (`app.js` L34 (v1.4)):

| Condição | Rótulo | Classe |
|---|---|---|
| `stock === 0` | Sem estoque | `zero` |
| `stock < 5` | Estoque baixo | `low` |
| demais casos (`stock >= 5`) | Disponível | `good` |

O limite `5` é a constante `LIMITE_ESTOQUE_BAIXO` (`regras.js` L390), usada também por `produtosEmAlerta`; na v1.4 era um literal repetido em L34, L39 e L40 (v1.4).

**Campos opcionais do estoque mínimo (cartão 11):** o produto pode ter `prazoReposicaoDias` (inteiro de 1 a 365, padrão 7), `estoqueSeguranca` (inteiro >= 0, padrão `ceil(consumo médio diário × 3)`) e `estoqueMinimoManual` (inteiro >= 0, usado quando não há saídas nos últimos 30 dias ou o histórico do produto tem menos de 7 dias; sem ele, o padrão é 5). Ausentes não são gravados. `validarProduto` e `validarDadosV15` os validam. A situação passa a ser calculada por `obterSituacao` (saldo <= mínimo calculado ou manual; com o mínimo padrão continua `stock < 5`); a tela ainda não tem campos para editá-los.

> [!NOTE]
> **Corrigido na v1.5 (issue #3) — D2: Edição não grava o preço.** Histórico (v1.4): `app.js` L50 (v1.4): no ramo de edição, só `p.name`, `p.sku`, `p.category` e `p.stock` eram atribuídos; `price` era lido e validado, mas descartado.
> Efeito na v1.4: o preço só podia ser definido no cadastro; alterá-lo no diálogo de edição não tinha efeito e a mensagem de sucesso era exibida mesmo assim. Na v1.5, `saveProduct` grava o preço também na edição, após validá-lo com `validarPreco`.
> **O modelo de dados e a chave `stocklab.demo.v14` não mudaram na #3 (a chave passou a `stocklab.demo.v15` na issue #5, sem mudar `price`):** `price` continua sendo um número em reais no mesmo formato. Dados já gravados com preço fora do domínio da v1.5 (zero, mais de 2 casas ou acima de R$ 1.000.000,00) continuam sendo lidos e exibidos como antes; só são barrados quando o produto é editado (o usuário precisa informar um preço válido). A issue #5 **não** sanea preços: a migração da v1.4 copia os produtos como estão (pendência; o preço fora do domínio continua sendo barrado só na edição).

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8: SKU duplicado.** `validarProduto` recusa SKU repetido no cadastro e na edição, comparando sem espaços nas pontas e sem diferenciar maiúsculas (ver R09).
> Ressalva: a carga não recusa dados antigos com SKU repetido; `atualizarAvisoSku` mostra o aviso `#sku-alert` até que um dos produtos seja editado.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: IDs nunca reaproveitados.** Novo produto: `id = data.proximoIdProduto`, e o contador sobe 1; excluir não o reduz. Na carga, o contador nunca é menor que o maior id usado + 1 (piso de `validarDadosV15`).
> Histórico (v1.4): `app.js` L50: `Math.max(0,...data.products.map(p=>p.id))+1`; se o produto de maior id fosse excluído, o próximo cadastro reaproveitava esse id.

> [!NOTE]
> **Corrigido na v1.5 (issue #1) — D1: a saída reduz o estoque.** `saveMovement` (`app.js` L890) grava `p.stock = result.estoque`, o saldo devolvido por `aplicarMovimentacao` (`regras.js` L21), que soma na entrada e subtrai na saída e recusa saída maior que o saldo. Histórico (v1.4): `app.js` L53 (v1.4): `if(type==='entrada')p.stock+=quantity;`, sem ramo para `saida`; o `stock` só subia.

## 4. Entidade Movement

Cada movimentação é criada por `saveMovement` (`app.js`; v1.4: L53) e nunca mais é alterada.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5: a movimentação guarda o `produtoId`.** Tabela da v1.5 abaixo; a da v1.4 fica como histórico.

| Campo | Tipo JS | Obrigatório | Observação |
|---|---|---|---|
| `id` | number (inteiro seguro > 0) | sim | único; vem de `proximoIdMovimentacao` |
| `produtoId` | number (inteiro seguro > 0) ou `null` | sim | **o vínculo**; `null` só em movimentação migrada da v1.4 que não pôde ser ligada |
| `produtoNome` | string | só se `produtoId === null` | nome gravado na v1.4 (preservado para não perder informação) |
| `semVinculo` | `'nome-inexistente'` ou `'nome-repetido'` | só se `produtoId === null` | por que a migração não ligou |
| `type` | string (`'entrada'` / `'saida'`; `'ajuste'` desde o cartão 22) | sim | nome físico mantido; validado ao registrar (`aplicarMovimentacao`, `regras.js` L21) e, na carga, quando presente (`camposDaMovimentacaoValidos`, `regras.js` L171); ver D7 |
| `quantity` | number (inteiro) | sim | nome físico mantido; inteiro ≥ 1 (validado em `aplicarMovimentacao`, `regras.js` L21); na carga, quando presente, inteiro > 0 (`camposDaMovimentacaoValidos`, `regras.js` L171) |
| `note` | string (pode ser vazia) | sim | nome físico mantido; `trim()` |
| `date` | string ISO 8601 | sim | nome físico mantido; não é normalizada pela migração; na carga, quando presente, precisa ser texto (`camposDaMovimentacaoValidos`, `regras.js` L171) |

**Movimentação de ajuste (cartão 22).** `type: 'ajuste'` é gravada pelo servidor (`POST /api/produtos/:id/ajustes`) e aceita na carga do navegador. Campos: `id`, `produtoId`, `type: 'ajuste'`, `quantity` (o **novo saldo**, inteiro seguro ≥ 0; diferente de entrada/saída, aqui o zero é válido), `saldoAnterior` (inteiro ≥ 0), `diferenca` (`quantity - saldoAnterior`, pode ser negativa), `note` (o motivo, obrigatório, 3 a 200 caracteres, sem espaços nas pontas) e `date`. Na carga, `validarDadosV15` exige todos esses campos no ajuste e confere `diferenca === quantity - saldoAnterior`. Dados antigos (só entrada/saída) continuam válidos. Exemplo: `{ "id": 4, "produtoId": 2, "type": "ajuste", "quantity": 10, "saldoAnterior": 3, "diferenca": 7, "note": "Contagem do inventário", "date": "2026-12-02T13:00:00.000Z" }`.

Os nomes `type`, `quantity`, `note` e `date` seguem em inglês (a issue #5 sugere `tipo`, `quantidade`, `observacao`, `data`; desvio registrado no PR para decisão do PO). `saldoApos` não entrou (YAGNI; ver D5). O campo `product` deixou de existir. O nome mostrado vem sempre do produto atual, achado pelo id (`produtoDaMovimentacao`, `regras.js` L361).

Exemplo de movimentação nova (criada por `saveMovement`, `app.js` L890): `{ "id": 4, "produtoId": 2, "type": "saida", "quantity": 2, "note": "", "date": "2026-11-30T13:00:00.000Z" }`.

**Tabela da v1.4 (histórico; as referências `Lnn` abaixo são do `app.js` da v1.4):**

| Campo | Tipo JS | Obrigatório | Origem no formulário | Validação JS | Validação HTML (index.html L52 da v1.4) | Quem altera |
|---|---|---|---|---|---|---|
| `id` | number (inteiro) | sim | gerado | `Math.max(0,...ids)+1` (L53) | sem campo | só a criação |
| `product` | string: o **nome** do produto, não o id | sim | `#move-product` entrega o id (`value`), mas o código grava `p.name` | produto precisa existir: `!p` bloqueia (L53) | `<select required>` (L52) | só a criação |
| `type` | string: `'entrada'` ou `'saida'` | sim | `#move-type` | nenhuma: o valor é copiado como está (L53) | `<select>` com `entrada` e `saida` | só a criação |
| `quantity` | number (inteiro) | sim | `#move-quantity` | `Number.isInteger` e `>= 1` (L53); em saída, não pode superar o estoque (L53) | `type="number"`, `min="1"`, `step="1"`, `required`, `value="1"` | só a criação |
| `note` | string (pode ser vazia) | não | `#move-note` | `trim()` (L53) | `maxlength="80"` | só a criação |
| `date` | string ISO 8601 | sim | gerado | `new Date().toISOString()` (L53) | sem campo | só a criação |

Na exibição, `note` vazia vira "—": `linhaMovimentoTabela` (`app.js` L552) usa `escape(m.note || '—')`. Na v1.4 era `app.js` L48 (v1.4).

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D5.** Histórico (v1.4): `app.js` L53 (v1.4): `product:p.name`; `app.js` L51 (v1.4): a exclusão não tocava em `data.movements`; `app.js` L50 (v1.4): a edição alterava `p.name` sem atualizar movimentações antigas. Efeito: renomear ou excluir um produto deixava o histórico com o nome antigo (desatualizado ou órfão), e produtos com o mesmo nome se confundiam.

### 4.1 Migração v1.4 → v1.5

Função pura `migrarV14paraV15(v14)` (`regras.js` L225), chamada por `carregar` (`app.js` L267) **uma vez**, quando a chave v15 não existe e a v14 existe.

- **Quando roda:** só sem v15. Depois de gravada a v15 (`persist()` no fim da carga), a v14 não é mais consultada. Se a gravação falhar, a migração roda de novo na próxima carga. Duas abas que abrem ao mesmo tempo só com a v14 produzem a **mesma** v15 (função determinística).
- **Tudo-ou-nada:** forma exigida: raiz objeto; `products` com `id` inteiro > 0 único, `name` e `sku` em texto; `movements` com `id` inteiro > 0 único e `product` em texto. Qualquer violação recusa **tudo** (`ok: false`): abre com os dados de exemplo, aviso "Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. ..." e nada é gravado. Preço, estoque, categoria, tipo, quantidade, nota e data não são exigidos.
- **Três regras** por movimentação, com igualdade **exata** do nome (sem trim, sensível a maiúsculas; a mesma de `contarMovimentacoes` na #4):

| Produtos com `name === m.product` | Resultado | Exibição |
|---|---|---|
| exatamente 1 | `produtoId` = id dele | nome atual |
| 0 (excluído ou renomeado na v1.4) | `produtoId: null`, `produtoNome`, `semVinculo: 'nome-inexistente'` | "Produto removido" + "nome registrado: <nome>" |
| 2 ou mais | `produtoId: null`, `produtoNome`, `semVinculo: 'nome-repetido'` (não escolhe nenhum) | "Produto não identificado" + "nome registrado: <nome>" |

- **Cópia:** `id`, `type`, `quantity`, `note`, `date` são copiados como estão, só os campos presentes; `product` e campos desconhecidos da movimentação não passam; produtos são copiados com todos os campos; a ordem é preservada. A entrada não é alterada.
- **Contadores:** `proximoIdProduto` = maior id de produto + 1; `proximoIdMovimentacao` = maior id de movimentação + 1 (lista vazia: 1).
- **Relatório:** `{ produtos, movimentacoes, vinculadas, nomeInexistente, nomeRepetido }`; com N = `nomeInexistente + nomeRepetido` > 0, o aviso informa N.
- **Chave v14 intacta:** só `getItem`; o código não tem `removeItem`. É a cópia de segurança; "Restaurar dados" não a toca. Rollback (voltar ao código anterior) relê a v14, **sem** o que foi feito depois da migração.
- **Limitações:** (1) **aba antiga** com o código da v1.4 aberta continua gravando na v14 e o que ela fizer depois da migração não aparece na v1.5 (o evento `storage` só escuta a v15); (2) as datas dos exemplos da v1.4 não têm fuso e as novas são UTC; a migração não normaliza `date`; (3) ids de produtos excluídos **na v1.4** são desconhecidos; (4) preços e estoques fora do domínio não são saneados; (5) produto renomeado na v1.4 tem movimentações com o nome antigo e elas aparecem como "Produto removido".

> [!NOTE]
> **Parcialmente corrigido na v1.5 (issue #29) — D7: tipo de movimentação.** O `type` é validado ao registrar (`aplicarMovimentacao`, `regras.js` L21, com a mensagem 'Escolha o tipo de operação: entrada ou saída.') e, na carga, quando presente (`camposDaMovimentacaoValidos`, `regras.js` L171). Tipo **ausente** continua aceito, e só ele ainda diverge entre as telas: o painel trata como saída apenas `type === 'saida'` (`linhaMovimentoPainel`, `app.js` L543) e o histórico trata como entrada apenas `type === 'entrada'` (`linhaMovimentoTabela`, `app.js` L552). Um registro sem `type` aparece como "Entrada" no painel e como "Saída" no histórico. Com o HTML atual só `entrada` e `saida` são oferecidos (`index.html` L175). Histórico (v1.4): `app.js` L53 (v1.4) copiava o `type` sem checar a lista.

> [!NOTE]
> **Comportamento atual**
> Existem dois formatos de data no mesmo campo. As movimentações da demonstração não têm fuso (`'2026-11-18T10:05:00'`; `date` em `app.js` L207, L215 e L223, dentro de `initialData`, `app.js` L133), e `new Date(...)` as interpreta como hora local do navegador. As movimentações novas usam `toISOString()` (`saveMovement`, `app.js` L890), com sufixo `Z` (UTC). A exibição converte ambas para o fuso local com `toLocaleDateString` (`linhaMovimentoPainel`, `app.js` L543) e `toLocaleString('pt-BR')` (`linhaMovimentoTabela`, `app.js` L552). O campo `date` não é usado para ordenação: `ultimasMovimentacoes` (`regras.js` L425) mostra o histórico na ordem de inserção invertida.

## 5. Diagrama entidade-relacionamento

```mermaid
erDiagram
    DATA ||--o{ PRODUCT : "products"
    DATA ||--o{ MOVEMENT : "movements"
    PRODUCT ||--o{ MOVEMENT : "produtoId (pode apontar para produto removido)"

    DATA {
        string storage_key "stocklab.demo.v15 no localStorage"
        int proximoIdProduto "nunca reaproveitado"
        int proximoIdMovimentacao "nunca reaproveitado"
    }
    PRODUCT {
        int id PK
        string name "ate 70 caracteres no HTML"
        string sku "ate 20 caracteres, sem unicidade"
        string category "Informatica, Escritorio ou Acessorios"
        float price "gravado no cadastro e na edicao (v1.5)"
        int stock "maior ou igual a 0"
    }
    MOVEMENT {
        int id PK
        int produtoId "id do produto ou null (migrada sem vinculo)"
        string produtoNome "so se produtoId for null"
        string semVinculo "nome-inexistente ou nome-repetido"
        string type "entrada ou saida"
        int quantity "maior ou igual a 1"
        string note "ate 80 caracteres, pode ser vazia"
        string date "ISO 8601"
    }
```

A relação entre `PRODUCT` e `MOVEMENT` é **lógica** (v1.5): existe pela igualdade entre `Movement.produtoId` e `Product.id`. Não há chave estrangeira forte: `produtoId` pode apontar para um produto excluído, e o histórico mostra então "Produto removido"; o nome nunca se perde nem se confunde, pois o id não é reaproveitado (D5 e D10 corrigidos). Histórico (v1.4): a relação era a igualdade entre `Movement.product` e `Product.name`, e o vínculo se perdia ao renomear ou excluir o produto. A entidade `DATA` representa o objeto raiz (`data`, `app.js` L297); a "chave de armazenamento" no diagrama é só uma anotação, não um campo do objeto. Os usuários e as permissões (§9.1) ficam fora do diagrama: são outra chave, sem relação com `PRODUCT` nem `MOVEMENT`.

## 6. Exemplo de JSON armazenado

Valor gravado em `localStorage['stocklab.demo.v15']` logo após "Restaurar demonstração", com os dados de `initialData` (`app.js` L133). Na v1.4, a chave era `stocklab.demo.v14` e as movimentações tinham `product` (nome), sem os contadores. A serialização do JS escreve `2899.90` como `2899.9`, `27.50` como `27.5` e `829.00` como `829`; abaixo está o valor serializado, formatado para leitura (o navegador grava tudo numa só linha).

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

Exemplo de uma movimentação migrada da v1.4 que não pôde ser ligada (o produto "Caneta gel azul" foi excluído na v1.4; aparece como "Produto removido", com "nome registrado: Caneta gel azul"):

```json
{"id": 2, "produtoId": null, "produtoNome": "Caneta gel azul", "semVinculo": "nome-inexistente", "type": "entrada", "quantity": 12, "note": "Reposição", "date": "2026-11-18T11:20:00"}
```

Com o produto 2 excluído, a movimentação 1 continua com `"produtoId": 2` e o histórico mostra o chip "Produto removido" com "id 2".

Exemplo ilustrativo de uma movimentação nova, como `saveMovement` a cria (v1.5) para uma entrada de 5 unidades do "Hub USB-C" (id 7; o valor de `date` é apenas um exemplo; o real é o instante do registro):

```json
{"id": 4, "produtoId": 7, "type": "entrada", "quantity": 5, "note": "Reposição do fornecedor", "date": "2026-11-26T13:00:00.000Z"}
```

Histórico (v1.4): `{"id": 4, "product": "Hub USB-C", "type": "entrada", "quantity": 5, "note": "Reposição do fornecedor", "date": "2026-11-26T13:00:00.000Z"}`.

### 6.1 Exemplo da chave de acesso (`stocklab.acesso.v15`)

Exemplo **ilustrativo** do valor gravado em `localStorage['stocklab.acesso.v15']` (issue #30), com dois usuários. Os campos são os que `validarDadosAcesso` (`regras.js` L748) aceita; `salt` e `hash` são marcadores: no armazenamento real são hexadecimais de 32 e de 64 caracteres, e nenhum dos valores abaixo é um hash verdadeiro. O navegador grava tudo numa só linha.

```json
{
  "versao": 1,
  "usuarios": [
    {"id": 1, "usuario": "admin", "nome": "Administrador", "perfil": "administrador", "ativo": true, "geracao": 0,
     "salt": "<32 hex>", "hash": "<64 hex>", "iteracoes": 600000},
    {"id": 2, "usuario": "maria", "nome": "Maria Souza", "perfil": "operador", "ativo": true, "geracao": 0,
     "salt": "<32 hex>", "hash": "<64 hex>", "iteracoes": 600000}
  ],
  "permissoes": {
    "gestor": ["movimentar", "produto_editar", "produto_excluir", "exportar"],
    "operador": ["movimentar"]
  },
  "proximoIdUsuario": 3
}
```

`criarAdministrador` (`app.js` L1551) grava o primeiro desses objetos com `id: 1`, `usuario: "admin"`, `geracao: 0`, `proximoIdUsuario: 2` e as permissões de `PERMISSOES_PADRAO`. O valor de `stocklab.sessao.v15` (`sessionStorage`, `gravarSessao`, `app.js` L408) tem o formato `{"usuarioId": 1, "geracao": 0}`.

## 7. Dados de demonstração

Produtos (`products`, `app.js` L134):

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

Movimentações (`movements`, `app.js` L200):

| id | Produto (v1.5: `produtoId`; v1.4: nome) | Tipo | Quantidade | Observação | Data |
|---|---|---|---|---|---|
| 1 | 2 (Mouse sem fio Pro) | saida | 2 | Venda balcão | 2026-11-18T10:05:00 |
| 2 | 6 (Caneta gel azul) | entrada | 12 | Reposição | 2026-11-18T11:20:00 |
| 3 | 5 (Monitor LED 24) | saida | 1 | Pedido 387 | 2026-11-19T14:40:00 |

Contadores dos dados de exemplo: `proximoIdProduto` 9 (`app.js` L226) e `proximoIdMovimentacao` 4 (`app.js` L227), ambos dentro de `initialData` (`app.js` L133).

Valores derivados exibidos pelo painel (`desenharPainel`, `app.js` L570):

| Métrica | Cálculo no código | Valor com a demo |
|---|---|---|
| Produtos | `totaisDoPainel` (`regras.js` L413): `produtos` | 8 |
| Unidades | `totaisDoPainel` (`regras.js` L413): `unidades`, a soma de `stock` | 61 |
| Valor em estoque | Σ `price × stock` em centavos, por `calcularValorEmEstoque` (`regras.js` L87); v1.4: soma de `price` (`app.js` L38 (v1.4)) | R$ 25.072,00 (v1.4: R$ 4.382,10) |
| Alertas | `produtosEmAlerta` (`regras.js` L405): produtos com `stock` abaixo de `LIMITE_ESTOQUE_BAIXO` (`regras.js` L390), que vale 5 | 4 (Webcam 0, Monitor 2, Mouse 3, Caderno 4) |

Os quatro valores foram conferidos por comando sobre `initialData` (ver "Conferência dos números"). Composição do valor da demonstração (preço × estoque, R$ 25.072,00): 20.299,30 + 269,70 + 1.918,80 + 110,00 + 1.658,00 + 221,20 + 595,00 + 0,00.

> [!NOTE]
> **Corrigido na v1.5 (issue #2) — D3: "Valor em estoque" soma preço × quantidade**
> O painel mostra R$ 25.072,00 com os dados da demonstração (v1.4: R$ 4.382,10). Itens com `price` ou `stock` inválidos (negativos, não finitos, `null` e também strings, mesmo numéricas como `'89.9'`) não entram no card; a tabela de produtos pode exibi-los mesmo assim. A issue #5 não sanea preços nem estoques: a migração copia os produtos como estão; só a forma dos dados é validada na carga.

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes**
> Os estoques iniciais (`products`, `app.js` L134) são valores fixos e não resultam das movimentações de exemplo (`movements`, `app.js` L200): por exemplo, o histórico registra uma entrada de 12 canetas e o estoque inicial de canetas é 28, sem qualquer saldo de partida que explique a diferença. Os dois conjuntos são independentes.

## 8. Ciclo de vida das entidades

### 8.1 Situação de um produto

A situação é derivada de `stock` por `situacaoDoEstoque` (`regras.js` L397), com o limite `LIMITE_ESTOQUE_BAIXO` (`regras.js` L390, valor 5). As transições abaixo ocorrem quando `stock` muda por cadastro ou edição de estoque (`saveProduct`, `app.js` L719) ou por movimentação, de entrada ou de saída (`saveMovement`, `app.js` L890). Na v1.4 a função era `status` em `app.js` L34 (v1.4).

```mermaid
stateDiagram-v2
    state "Disponível" as Disp
    state "Estoque baixo" as Baixo
    state "Sem estoque" as Zero

    [*] --> Disp: "cadastro com estoque maior ou igual a 5"
    [*] --> Baixo: "cadastro com estoque de 1 a 4"
    [*] --> Zero: "cadastro com estoque 0"

    Zero --> Baixo: "entrada ou edição para 1 a 4"
    Zero --> Disp: "entrada ou edição para 5 ou mais"
    Baixo --> Disp: "entrada ou edição para 5 ou mais"
    Baixo --> Zero: "saída total ou edição para 0"
    Disp --> Baixo: "saída ou edição para 1 a 4"
    Disp --> Zero: "saída total ou edição para 0"

    note right of Disp
        Na v1.4 a saída não gerava transição (D1, corrigido na v1.5)
    end note
```

Histórico (v1.4): a única forma de o estoque diminuir era a edição manual do campo "Quantidade" (`app.js` L50 (v1.4)); uma saída válida registrava a movimentação, mas deixava o produto no mesmo estado (D1). Na develop, `saveMovement` reduz o estoque na saída (`aplicarMovimentacao`, `regras.js` L21).

### 8.2 Operações por entidade

A coluna "Permissão" é a que cada função exige com `exigir` (ver [acesso-e-perfis.md](acesso-e-perfis.md)).

| Entidade | Operação | Função | Permissão | Observação |
|---|---|---|---|---|
| Product | criar | `saveProduct` sem id (`app.js` L719) | `produto_editar` | o id vem de `proximoIdProduto` |
| Product | ler | `renderProducts` (`app.js` L615), `desenharPainel` (`app.js` L570) e `exportCsv` (`app.js` L920) | nenhuma para ver; `exportar` para o CSV | lista filtrada por `filtrarProdutos` (`regras.js` L436) |
| Product | atualizar | `saveProduct` com id (`app.js` L719) | `produto_editar` | altera nome, SKU, categoria, estoque e preço (o preço desde a issue #3; v1.4: não alterava) |
| Product | excluir | `removeProduct` (`app.js` L793) abre a confirmação e `confirmRemoveProduct` (`app.js` L821) exclui | `produto_excluir` | confirmação desde a issue #4; as movimentações do produto excluído continuam e aparecem como "Produto removido", com o id (issue #5); renomear um produto reflete no histórico, pois o nome vem do id |
| Movement | criar | `saveMovement` (`app.js` L890), que também atualiza o estoque do produto | `movimentar` | grava `produtoId`; v1.4: `app.js` L53 (v1.4) |
| Movement | ler | `desenharPainel` (`app.js` L570) e `renderMovements` (`app.js` L638), com o nome pelo id (`produtoDaMovimentacao`, `regras.js` L361) | nenhuma | |
| Movement | atualizar | não existe | | |
| Movement | excluir | não existe; só "Restaurar dados" apaga o histórico, substituindo todo `data` (e voltando os contadores a 9 e 4) | `restaurar` | a v14, a cópia `.corrompido` e as chaves de acesso não são tocadas |

## 9. Integridade e restrições ausentes

Lista factual do que o código não garante:

- **Unicidade de SKU:** não verificada na develop (D8): `saveProduct` (`app.js` L719) não procura SKU existente. O cartão 21 (PR #43) passa a recusar SKU repetido.
- **Chave estrangeira:** `Movement.produtoId` aponta para `Product.id` (v1.5), sem FK forte: nada impede o histórico órfão, mas ele é exibido como "Produto removido" e o id não é reaproveitado (D5 e D10 corrigidos). Movimentações migradas sem vínculo têm `produtoId: null`. Histórico (v1.4): `Movement.product` guardava texto.
- **Versão de esquema:** a única marca de versão é o sufixo da chave (`v15`); não há campo de versão dentro do JSON.
- **Migração:** existe (v1.5): `migrarV14paraV15` (`regras.js` L225), uma vez, v14 intacta (§4.1). Histórico (v1.4): não existia.
- **Validação na carga:** `validarDadosV15` (`regras.js` L306) valida a forma (listas, ids, `name`, `sku`, `produtoId`) e, desde a issue #29, o tipo, a quantidade e a data da movimentação **quando presentes** (`camposDaMovimentacaoValidos`, `regras.js` L171: tipo `entrada` ou `saida`, quantidade inteira maior que zero, data em texto); movimentação sem esses campos continua aceita. Preço, estoque, categoria e observação não são validados na carga. A nota "D5: validação na carga" da seção 2 descreve a #5; a #29 acrescentou a validação dos campos da movimentação. Histórico (v1.4): só se checava a existência de `products` e `movements` (`app.js` L27 (v1.4)).
- **Tipo de movimentação:** validado ao registrar (`aplicarMovimentacao`, `regras.js` L21) e, na carga, quando presente (#29); só o tipo ausente ainda diverge entre painel e histórico (D7, parcial). Histórico (v1.4): não validado (`app.js` L53 (v1.4)).
- **Preço:** validado por `validarPreco` (`regras.js` L113) no cadastro e na edição (`saveProduct`, `app.js` L719): maior que zero, até R$ 1.000.000,00 e no máximo 2 casas. Dados antigos fora desse domínio continuam sendo lidos e exibidos; só são barrados quando o produto é editado. **Categoria:** não é validada contra a lista na develop (`saveProduct` grava o valor do `select`); o cartão 21 (PR #43) muda isso. Histórico (v1.4): o JS aceitava qualquer número finito (`app.js` L50 (v1.4)).
- **Identificadores:** v1.5: contadores persistidos (`proximoIdProduto`, `proximoIdMovimentacao`), com piso pelo maior id usado; ids não são reaproveitados (D10 corrigido). Histórico (v1.4): maior id + 1, podendo ser reutilizado após exclusão.
- **Consistência estoque x histórico:** o estoque é um valor armazenado, não calculado a partir das movimentações; a saída o reduz desde a issue #1 (D1 corrigido), mas nada recalcula o saldo a partir do histórico, e os dados de demo não fecham entre si (D13).
- **Limite de tamanho:** o código não limita a quantidade de registros; o limite é o do `localStorage` do navegador, e a falha de gravação gera apenas o toast descrito na seção 2 (`persist`, `app.js` L304).
- **Concorrência:** tratamento parcial (desde a v1.5/#1 a #4). Antes de decidir qualquer gravação, o app relê a chave (`syncFromStorage`, `app.js` L300) e o evento `storage` (`app.js` L1347) atualiza a tela; ainda existe uma janela de corrida entre a leitura e a gravação (a mesma de antes, inclusive para os contadores de id). Uma aba antiga (código da v1.4) grava na v14 e não é vista pela v1.5. Histórico (v1.4): duas abas mantinham cópias separadas em memória e a última gravação vencia, pois a leitura só ocorria na carga (`app.js` L27 e L29 (v1.4)).

## 9.1 Acesso: usuários e permissões (v1.5, issue #30)

Os usuários e as permissões ficam numa chave própria do `localStorage`, separada dos dados do estoque. A sessão e o controle de tentativas ficam no `sessionStorage`, por aba. O detalhamento (login, PBKDF2, sessão, permissões e a aba Perfil e acesso) está em [acesso-e-perfis.md](acesso-e-perfis.md).

| Item | Valor | Observação |
|---|---|---|
| `stocklab.acesso.v15` (`localStorage`) | `{versao, usuarios, permissoes, proximoIdUsuario}` | Usuários, perfis, hashes de senha e permissões do Gestor e do Operador. **"Restaurar dados" não apaga** esta chave: ele só grava `stocklab.demo.v15`. |
| `stocklab.acesso.v15.corrompido` (`localStorage`) | cópia literal do texto ilegível ou fora do formato | Criada quando a chave de acesso não pode ser lida (ou não tem nenhum administrador ativo). O sistema volta ao primeiro acesso. |
| `stocklab.sessao.v15` (`sessionStorage`) | `{usuarioId, geracao}` | Vale só para a aba. A cada ação, o usuário e o perfil são relidos do `localStorage`. A `geracao` muda quando a senha é trocada ou redefinida e derruba as outras abas do usuário. |
| `stocklab.tentativas.v15` (`sessionStorage`) | `{falhas, liberarEm}` | Atraso progressivo do login: da 5ª falha seguida em diante, espera de 1, 2, 4, 8, 16 e 30 s (teto). `liberarEm` é `Date.now()` + a espera. Zera quando o login dá certo. |
| `stocklab.aviso-login.v15` (`sessionStorage`) | texto | Aviso de uso único mostrado na tela de login (por exemplo, "Sua sessão foi encerrada…"). |

No código, cada chave é uma constante do `app.js`: `KEY_ACESSO` (`app.js` L100), `KEY_ACESSO_CORROMPIDO` (`app.js` L101), `KEY_SESSAO` (`app.js` L102), `KEY_TENTATIVAS` (`app.js` L103) e `KEY_AVISO_LOGIN` (`app.js` L104). `lerAcesso` (`app.js` L370) lê e valida a chave de acesso; `gravarAcesso` (`app.js` L385) só grava o que passa por `validarDadosAcesso` (`regras.js` L748), que usa `usuarioGravadoValido` (`regras.js` L720) em cada usuário. A sessão é lida por `lerSessao` (`app.js` L395) e gravada por `gravarSessao` (`app.js` L408). Um exemplo do formato está na §6.1.

Formato de cada campo da chave `stocklab.acesso.v15`:

| Campo | Regra |
|---|---|
| `versao` | `1` |
| `usuarios[].id` | inteiro; o próximo vem de `proximoIdUsuario`, que nunca fica abaixo do maior id + 1 |
| `usuarios[].usuario` | `^[a-z0-9._-]{3,32}$`, gravado já normalizado (sem espaços nas pontas, em minúsculas) e único |
| `usuarios[].nome` | de 1 a 60 pontos de código depois do `trim`, sem caracteres de controle |
| `usuarios[].perfil` | `administrador`, `gestor` ou `operador` |
| `usuarios[].ativo` | booleano |
| `usuarios[].geracao` | inteiro maior ou igual a 0 |
| `usuarios[].salt` | 32 caracteres hexadecimais (16 bytes aleatórios por usuário) |
| `usuarios[].hash` | 64 caracteres hexadecimais (PBKDF2-HMAC-SHA-256, 32 bytes). A senha nunca é gravada |
| `usuarios[].iteracoes` | inteiro de 100 000 a 5 000 000 (valor atual: 600 000). O teto evita que um armazenamento editado trave o login |
| `permissoes.gestor`, `permissoes.operador` | subconjunto ordenado e sem repetição de `movimentar`, `produto_editar`, `produto_excluir`, `exportar` e `restaurar`. `gerenciar_usuarios` não é configurável: é exclusiva e fixa do Administrador |
| `proximoIdUsuario` | inteiro |

Regras de integridade: a chave exige pelo menos 1 usuário e pelo menos 1 administrador ativo. Toda gravação relê a chave, aplica a mudança e passa o resultado por `validarDadosAcesso`, que nunca deixa gravar uma estrutura inválida. As permissões são fail-closed: configuração ausente ou inválida vale "nenhuma permissão", e usuário inativo não tem nenhuma.

Limitação: sem back-end, quem tem acesso ao navegador pode editar ou apagar esses dados e forjar a sessão. O login é controle de uso, não proteção forte (ver LEIA-ME).

## 10. Referência cruzada

O cartão #5 do plano v1.5 vinculou as movimentações por `produtoId` e criou a chave `stocklab.demo.v15` (feito na v1.5; na v1.4 não existia). Ver [plano-v1.5.md](../plano-v1.5.md), [regras-de-negocio.md](regras-de-negocio.md) (R01 a R04, R09 a R12, R14 a R19 e, para o acesso, R30 a R36), [acesso-e-perfis.md](acesso-e-perfis.md) e [app-js.md](app-js.md).

## Conferência dos números

Comandos usados para os números e valores citados neste arquivo (na pasta do repositório, com os arquivos da develop):

```bash
wc -l app.js regras.js index.html styles.css                            # 1625, 938, 227 e 62 linhas
# valores da demonstração: extrai `initialData` (app.js L133 a L228) e calcula com regras.js
node -e "const fs=require('fs');const L=fs.readFileSync('app.js','utf8').split('\n');const d=eval('('+L.slice(132,228).join('\n').replace(/^  const initialData = /,'').replace(/;\s*$/,'')+')')();const r=require('./regras.js');console.log(d.products.length, r.totaisDoPainel(d.products), r.calcularValorEmEstoque(d.products), r.produtosEmAlerta(d.products).length)"   # 8, 61, 25072 e 4
```
