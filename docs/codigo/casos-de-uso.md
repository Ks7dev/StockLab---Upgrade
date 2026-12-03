# Casos de uso do StockLab

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

[Voltar ao README](README.md)

## 1. Escopo

Este documento descreve os casos de uso **como estão implementados na develop com o cartão 21 (PR #43)**, não como deveriam ser: UC-01 a UC-19. Cada passo cita a linha do código no formato `` `função` (`app.js` Lnnn) ``. Onde o comportamento atual diverge do esperado, há uma caixa de defeito com o identificador (D1 a D14) e, quando existe, o cartão do plano v1.5 (`docs/plano-v1.5.md`). As regras citadas vão de R01 a R36.

Documentos relacionados: regras em [regras-de-negocio.md](regras-de-negocio.md); funções em [app-js.md](app-js.md); login, sessão e permissões em [acesso-e-perfis.md](acesso-e-perfis.md); estrutura dos dados em [modelo-de-dados.md](modelo-de-dados.md); elementos de tela em [interface-html.md](interface-html.md).

Convenções dos casos de uso:

- "Toast" é a mensagem de `#toast`, escrita por `notify` (`app.js` L492) e visível por `3500` ms (`app.js` L497).
- `data` é o objeto do estoque mantido em memória (`app.js` L297), com `products`, `movements`, `proximoIdProduto` e `proximoIdMovimentacao`.
- **Pré-condição comum:** toda ação do painel (UC-01 a UC-12 e UC-15 a UC-19) exige **sessão válida** (UC-13). A sessão é relida do armazenamento a cada ação protegida (`sessaoOuEncerrar`, `app.js` L427).
- **Permissão:** as ações que alteram dados ou exportam exigem uma permissão, conferida por `exigir` (`app.js` L436) ou, a partir de um diálogo, por `exigirOuFechar` (`app.js` L448). Sem a permissão, o botão nem aparece (`aplicarPermissoes`, `app.js` L468, e `renderProducts`, `app.js` L615) e, se a ação for disparada mesmo assim, o toast é `Seu perfil não tem permissão para ...` (`semPermissao`, `app.js` L132), com o texto de cada permissão em `ACOES` (`app.js` L123).
- **Sessão encerrada em outra aba:** quando a sessão deixa de valer (a senha do usuário foi trocada ou redefinida, o usuário foi desativado ou o acesso foi apagado), a próxima ação protegida chama `encerrarSessao` (`app.js` L453) por `sessaoOuEncerrar`: a página recarrega para a tela de entrada com o aviso `AVISO_SESSAO_ENCERRADA` (`app.js` L109). O listener `storage` (`app.js` L1347) faz a mesma verificação sem esperar uma ação.

## 2. Atores

| Ator | Tipo | Base no código |
|---|---|---|
| Administrador | primário | perfil `administrador` em `PERFIS` (`regras.js` L493); todas as permissões, fixas |
| Gestor | primário | perfil `gestor` em `PERFIS` (`regras.js` L493); permissões configuráveis |
| Operador | primário | perfil `operador` em `PERFIS` (`regras.js` L493); permissões configuráveis |
| Pessoa sem conta | primário, só no UC-14 | aparece quando o navegador não tem usuários (os estados `vazio` e `corrompido` de `lerAcesso`, `app.js` L370) |
| Navegador | secundário (sistema externo) | `localStorage` com `stocklab.demo.v15` (`KEY`, `app.js` L72) e `stocklab.acesso.v15` (`KEY_ACESSO`, `app.js` L100); `sessionStorage` por aba (`KEY_SESSAO`, `app.js` L102); Web Crypto (`derivarHash`, `app.js` L321) |

O que cada perfil pode fazer **vem das permissões**, não de uma herança fixa entre perfis. O Administrador tem todas, fixas; a matriz padrão (`PERMISSOES_PADRAO`, `regras.js` L520) dá ao Gestor `movimentar`, `produto_editar`, `produto_excluir` e `exportar`, e ao Operador só `movimentar`. O Administrador pode mudar a matriz do Gestor e do Operador (UC-19); `gerenciar_usuarios` é exclusiva e fixa do Administrador (`PERMISSOES_CONFIGURAVEIS`, `regras.js` L509). O avatar e o nome na barra mostram quem está na sessão (`aplicarPermissoes`, `app.js` L468).

### 2.1 Caso de uso, permissão exigida e perfis que a têm por padrão

| Caso de uso | Permissão exigida | Perfis que a têm por padrão |
|---|---|---|
| UC-01 Consultar painel | só sessão válida | todos |
| UC-02 Navegar entre seções | só sessão válida | todos |
| UC-03 Buscar e filtrar produtos | só sessão válida | todos |
| UC-04 Cadastrar produto | `produto_editar` | Administrador, Gestor |
| UC-05 Editar produto | `produto_editar` | Administrador, Gestor |
| UC-06 Excluir produto | `produto_excluir` | Administrador, Gestor |
| UC-07 Registrar movimentação | `movimentar` | todos |
| UC-08 Consultar histórico | só sessão válida | todos |
| UC-09 Exportar CSV | `exportar` | Administrador, Gestor |
| UC-10 Restaurar dados de demonstração | `restaurar` | Administrador |
| UC-11 Cancelar ou fechar diálogo | só sessão válida | todos |
| UC-12 Persistir dados no navegador | incluído nos demais | não se aplica |
| UC-13 Entrar no sistema | nenhuma (há usuários cadastrados) | todos |
| UC-14 Primeiro acesso: criar o administrador | nenhuma (só sem usuários) | Pessoa sem conta |
| UC-15 Sair | só sessão válida | todos |
| UC-16 Alterar o nome de exibição | só sessão válida | todos |
| UC-17 Trocar a própria senha | só sessão válida | todos |
| UC-18 Gerenciar usuários | `gerenciar_usuarios` | só Administrador (fixa) |
| UC-19 Configurar permissões por perfil | `gerenciar_usuarios` | só Administrador (fixa) |

Gestor e Operador são configuráveis em UC-19: a coluna "por padrão" vale até o Administrador mudar a matriz.

## 3. Diagrama de casos de uso

O Mermaid não possui sintaxe nativa de diagrama de casos de uso; por isso usa-se `flowchart LR`. As associações do diagrama mostram o **padrão** de cada perfil.

```mermaid
flowchart LR
  AD["Ator: Administrador"]
  GE["Ator: Gestor"]
  OP["Ator: Operador"]
  PS["Ator: Pessoa sem conta"]
  NAV["Ator secundário: Navegador - localStorage, sessionStorage e Web Crypto"]
  subgraph SYS["Sistema StockLab"]
    UC01(("UC-01 Consultar painel"))
    UC02(("UC-02 Navegar entre seções"))
    UC03(("UC-03 Buscar e filtrar produtos"))
    UC04(("UC-04 Cadastrar produto"))
    UC05(("UC-05 Editar produto"))
    UC06(("UC-06 Excluir produto"))
    UC07(("UC-07 Registrar movimentação"))
    UC08(("UC-08 Consultar histórico"))
    UC09(("UC-09 Exportar CSV"))
    UC10(("UC-10 Restaurar dados de demonstração"))
    UC11(("UC-11 Cancelar ou fechar diálogo"))
    UC12(("UC-12 Persistir dados no navegador"))
    UC13(("UC-13 Entrar no sistema"))
    UC14(("UC-14 Primeiro acesso"))
    UC15(("UC-15 Sair"))
    UC16(("UC-16 Alterar o nome de exibição"))
    UC17(("UC-17 Trocar a própria senha"))
    UC18(("UC-18 Gerenciar usuários"))
    UC19(("UC-19 Configurar permissões por perfil"))
  end
  OP --- UC01
  OP --- UC02
  OP --- UC03
  OP --- UC07
  OP --- UC08
  OP --- UC11
  OP --- UC13
  OP --- UC15
  OP --- UC16
  OP --- UC17
  GE --- UC01
  GE --- UC02
  GE --- UC03
  GE --- UC04
  GE --- UC05
  GE --- UC06
  GE --- UC07
  GE --- UC08
  GE --- UC09
  GE --- UC11
  GE --- UC13
  GE --- UC15
  GE --- UC16
  GE --- UC17
  AD --- UC01
  AD --- UC02
  AD --- UC03
  AD --- UC04
  AD --- UC05
  AD --- UC06
  AD --- UC07
  AD --- UC08
  AD --- UC09
  AD --- UC10
  AD --- UC11
  AD --- UC13
  AD --- UC15
  AD --- UC16
  AD --- UC17
  AD --- UC18
  AD --- UC19
  PS --- UC14
  UC04 -.->|"include"| UC12
  UC05 -.->|"include"| UC12
  UC06 -.->|"include"| UC12
  UC07 -.->|"include"| UC12
  UC10 -.->|"include"| UC12
  UC11 -.->|"extend"| UC04
  UC11 -.->|"extend"| UC05
  UC11 -.->|"extend"| UC06
  UC11 -.->|"extend"| UC07
  UC11 -.->|"extend"| UC18
  UC14 -.->|"extend"| UC13
  UC12 --- NAV
  UC13 --- NAV
  UC14 --- NAV
```

Legenda:

- Elipse (círculo duplo): caso de uso. Retângulo: ator.
- Linha cheia sem seta: associação ator - caso de uso. As ligações de Gestor e Operador mostram a matriz padrão; o Administrador, com todas as permissões, está ligado a tudo menos ao UC-14 (que só existe sem usuários).
- Linha tracejada com rótulo `include`: o caso de origem sempre executa o UC-12 (origem aponta para o incluído). O UC-12 trata o **estoque**; os dados de acesso (usuários, permissões e sessão) são gravados nos próprios UC-13 a UC-19.
- Linha tracejada com rótulo `extend`: o UC-11 estende os diálogos de UC-04, UC-05, UC-06, UC-07 e UC-18 quando a pessoa desiste; o UC-14 estende o UC-13 quando não há usuários cadastrados. Na notação UML a seta de `extend` aponta do estendido para o estendido-base; aqui o desenho segue o modelo do projeto (origem UC-11 ou UC-14, destino o caso estendido).
- O Navegador também participa dos UC-15 a UC-19 (`sessionStorage` e `localStorage` do acesso); só as ligações principais estão desenhadas.

### 3.1 Matriz Ator x Caso de uso

X = sempre (basta a sessão válida, ou a permissão fixa do Administrador), P+ = por permissão, que o perfil tem por padrão, P- = por permissão, que o perfil **não** tem por padrão (o Administrador pode concedê-la em UC-19), - = nunca.

| Caso de uso | Administrador | Gestor | Operador | Pessoa sem conta | Navegador |
|---|---|---|---|---|---|
| UC-01 Consultar painel | X | X | X | - | - |
| UC-02 Navegar entre seções | X | X | X | - | - |
| UC-03 Buscar e filtrar produtos | X | X | X | - | - |
| UC-04 Cadastrar produto | X | P+ | P- | - | - |
| UC-05 Editar produto | X | P+ | P- | - | - |
| UC-06 Excluir produto | X | P+ | P- | - | - |
| UC-07 Registrar movimentação | X | P+ | P+ | - | - |
| UC-08 Consultar histórico | X | X | X | - | - |
| UC-09 Exportar CSV | X | P+ | P- | - | - |
| UC-10 Restaurar dados de demonstração | X | P- | P- | - | - |
| UC-11 Cancelar ou fechar diálogo | X | X | X | - | - |
| UC-12 Persistir dados no navegador | - | - | - | - | X |
| UC-13 Entrar no sistema | X | X | X | - | X |
| UC-14 Primeiro acesso | - | - | - | X | X |
| UC-15 Sair | X | X | X | - | - |
| UC-16 Alterar o nome de exibição | X | X | X | - | - |
| UC-17 Trocar a própria senha | X | X | X | - | - |
| UC-18 Gerenciar usuários | X | - | - | - | - |
| UC-19 Configurar permissões por perfil | X | - | - | - | - |

### 3.2 Visão dos casos de uso afetados por defeitos

Casos de uso com borda vermelha têm ao menos um defeito **aberto** na develop com o cartão 21. Os já corrigidos aparecem sem borda e com o defeito indicado.

| Defeito | Situação na develop | Casos de uso afetados |
|---|---|---|
| D7 | parcialmente corrigido na #29: o tipo inválido não entra mais (R19), mas uma movimentação gravada sem `type` ainda aparece como "Entrada" no painel e como "Saída" no histórico | UC-01, UC-08 |
| D8 | corrigido no cartão 21 (issue #23): `validarProduto` recusa SKU repetido no cadastro e na edição | UC-04, UC-05 |
| D9 | corrigido no cartão 23 (issue #25): a busca ignora maiúsculas, acentos e espaços e inclui a categoria | UC-03, UC-09 |
| D12 | corrigido no cartão 24 (issue #26): CSV pt-BR com vírgula decimal e proteção contra fórmula | UC-09 |
| D13 | aberto, informativo | UC-01 |
| D14 | aberto | UC-03 |
| D11 | corrigido na #29 | UC-02 |
| D1 a D6, D10 | corrigidos na v1.5 | UC-01, UC-04, UC-05, UC-06, UC-07, UC-08 |

```mermaid
flowchart LR
  UC01(("UC-01 Painel: D7 parcial, D13"))
  UC02(("UC-02 Navegar: D11 corrigido"))
  UC03(("UC-03 Buscar: D9 corrigido, D14"))
  UC04(("UC-04 Cadastrar: D8 corrigido"))
  UC05(("UC-05 Editar: D8 corrigido"))
  UC06(("UC-06 Excluir: D4, D5 corrigidos"))
  UC07(("UC-07 Movimentar: D1, D5 corrigidos"))
  UC08(("UC-08 Histórico: D7 parcial"))
  UC09(("UC-09 Exportar: D9 e D12 corrigidos"))
  classDef defeito stroke:#c14440,stroke-width:3px
  class UC01,UC03,UC08,UC09 defeito
```

Os casos de uso UC-10 a UC-19 não têm defeito aberto. D13 e D14 não pertencem a um fluxo específico; ver [app-js.md](app-js.md) e [css.md](css.md).

## 4. Especificação dos casos de uso

### UC-01 — Consultar painel (Visão geral)

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** ver indicadores do estoque, alertas de reposição e as últimas movimentações.
- **Gatilho:** abertura da página com sessão válida, ou o fim do login (UC-13), ou clique em "Visão geral" (`nav-link` em `index.html` L48).
- **Pré-condição:** sessão válida (UC-13). Na carga, a aba `inicio` é a única sem a classe `hidden` (`tab-inicio` em `index.html` L63; as outras seções têm `hidden`, de `tab-produtos` em `index.html` L73 a `tab-perfil` em `index.html` L81).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. Ao abrir a página, `sessaoValida` (`app.js` L1622) devolve a sessão e o script chama `iniciarPainel` (`app.js` L1623); depois do login, `entrarComSenha` a chama com `iniciarPainel(s, true)` (`app.js` L1547).
2. `iniciarPainel` (`app.js` L1395) carrega o estoque na primeira vez, com `carregar` (`app.js` L1401), e o guarda em `data` (`app.js` L1402) (UC-12).
3. `iniciarPainel` aplica as permissões (`aplicarPermissoes`, `app.js` L1406) e desenha a tela (`render`, `app.js` L1407).
4. `render` (`app.js` L606) chama `comProtecao(desenharPainel)` (`app.js` L607), que executa `desenharPainel` (`app.js` L570).
5. Antes das métricas, `desenharPainel` chama `atualizarAvisoSku` (`app.js` L571), que mostra ou esconde o aviso de SKU repetido (A8). O sistema escreve o total de produtos em `#metric-products` (`app.js` L573) e a soma dos saldos em `#metric-units` (`app.js` L574), a partir de `totaisDoPainel`.
6. O sistema escreve a soma de `price × stock` em `#metric-value`, formatada em BRL (`calcularValorEmEstoque`, `app.js` L576).
7. O sistema conta os produtos em alerta em `#metric-alerts` (`produtosEmAlerta`, `app.js` L578) e os lista em `#low-stock-list`, do menor para o maior saldo, com nome, SKU, categoria e "N unidade(s)" (`low-stock-list`, `app.js` L580).
8. O sistema lista em `#recent-movements` as 4 movimentações mais recentes (`ultimasMovimentacoes` com `RECENTES_NO_PAINEL`, `app.js` L587), cada uma desenhada por `linhaMovimentoPainel` (`app.js` L543): seta, produto, tipo, dia e quantidade com sinal.
9. O sistema também redesenha a tabela de produtos (`renderProducts`, `app.js` L591) e o histórico (`renderMovements`, `app.js` L592), embora estejam em abas ocultas.
10. A pessoa clica em "Ver todas →" para abrir a aba de movimentações (`data-open-tab` em `index.html` L71; listener `data-open-tab` em `app.js` L1309) (ver UC-02).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto em alerta: mostra "Nenhum produto em atenção neste momento." (`empty`, `app.js` L584).
- A2. Nenhuma movimentação: mostra "Ainda não há movimentações registradas." (`empty`, `app.js` L589).
- A3. Carga do estoque: sem dados gravados, o painel exibe a demonstração, sem aviso; com a chave v15 ilegível ou fora do formato, a demonstração e o aviso `AVISO_CORROMPIDO` (`app.js` L77), com a cópia em `stocklab.demo.v15.corrompido` (ver UC-12).
- A4. Movimentação cujo produto foi excluído (ou migrada sem vínculo): o nome é substituído pelo chip neutro "Produto removido" (ou "Produto não identificado") e a linha de detalhe mostra "id N" (ou "nome registrado: <nome>") (`removed-detail`, `app.js` L549). O nome de um produto existente é sempre o atual, achado pelo id.
- A5. Erro ao desenhar (por exemplo, um elemento ausente): `comProtecao` registra o erro e mostra `AVISO_FALHA_TELA` (`app.js` L601) em vez de deixar a tela pela metade.
- A6. Sem permissão: não se aplica (só sessão válida).
- A7. Sessão encerrada em outra aba: o evento `storage` (`app.js` L1347) chama `sessaoOuEncerrar` (`app.js` L1349) e, se a sessão não vale mais, a página recarrega para o login com o aviso.
- A8. Dados antigos com SKU repetido: `atualizarAvisoSku` (`app.js` L560) mostra em `#sku-alert` (`index.html` L60) "Há produtos com o mesmo SKU: <SKU> (<quantidade>), .... Edite um deles para corrigir.", a partir de `skusDuplicados` (`regras.js` L890). Só informa: nada é apagado nem recusado na carga. O aviso some quando os SKUs deixam de se repetir (por exemplo, depois de editar um dos produtos).

**Pós-condições:** nenhuma alteração em `data` nem no estoque gravado. Tela atualizada. A carga só grava a migração da v1.4 (`aplicarCarga`, `app.js` L1380) e a cópia `.corrompido` (UC-12).

**Regras de negócio:** R02, R03, R09 (aviso de SKU repetido), R20, R21, R22, R23, R28 (ver [regras-de-negocio.md](regras-de-negocio.md)).

**Rastreabilidade:** `iniciarPainel` (`app.js` L1395), `atualizarAvisoSku` (`app.js` L560), `desenharPainel` (`app.js` L570), `comProtecao` (`app.js` L595), `linhaMovimentoPainel` (`app.js` L543), `money` (`app.js` L230), `number` (`app.js` L232), `escape` (`app.js` L233).

Valores com os dados de demonstração (`initialData`, `app.js` L133): 8 produtos, 61 unidades, "Valor em estoque" R$ 25.072,00 e 4 alertas (Webcam Full HD 0, Monitor LED 24 com 2, Mouse sem fio Pro com 3, Caderno executivo A5 com 4).

> [!NOTE]
> **Parcialmente corrigido — D7.** O tipo inválido não entra mais (R19), mas uma movimentação gravada sem o campo `type` (aceita pela carga) aparece aqui como "Entrada" (`m.type === 'saida'`, `app.js` L545) e no histórico como "Saída" (UC-08). Ver [regras-de-negocio.md](regras-de-negocio.md).

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes.** Os estoques de exemplo não derivam das movimentações de exemplo: "Monitor LED 24" tem estoque 2 e uma saída de 1, e "Caneta gel azul" tem estoque 28 e uma entrada de 12 (`initialData`, `app.js` L133). Efeito apenas informativo.

### UC-02 — Navegar entre seções

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** alternar entre Visão geral, Produtos, Movimentações, Sobre o sistema e Perfil e acesso.
- **Gatilho:** clique em um botão `.nav-link` (`index.html` L48 a `index.html` L52) ou em "Ver todas →" (`data-open-tab`, `index.html` L71).
- **Pré-condição:** sessão válida (UC-13) e painel iniciado.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em um item do menu lateral (`nav-link`, `index.html` L48).
2. O listener chama `tab(b.dataset.tab)` (`app.js` L1307); para "Ver todas →", o listener chama `tab(b.dataset.openTab)` (`app.js` L1311).
3. `tab` (`app.js` L526) ignora um nome que não esteja em `TITULOS_ABAS` (`hasOwnProperty`, `app.js` L528).
4. O sistema marca como `active` só o `.nav-link` da aba (`classList.toggle`, `app.js` L530).
5. O sistema esconde (classe `hidden`) todos os `.tab-content` exceto `tab-<nome>` (`tab-${name}`, `app.js` L532).
6. O sistema lê `TITULOS_ABAS` (`app.js` L533) e atualiza `#crumb` (`app.js` L534), `#page-title` (`app.js` L535) e `#page-description` (`app.js` L536).
7. Na aba Perfil e acesso, o sistema chama `renderPerfil` (`app.js` L537), que mostra os painéis de usuários e de permissões só a quem tem `gerenciar_usuarios` (`pode`, `app.js` L943).
8. O sistema chama `render` (`app.js` L538), recalculando métricas e tabelas.

**Fluxos alternativos / de exceção**

- A1. Nome de aba desconhecido: `tab` retorna sem nenhum efeito (D11 corrigido, `hasOwnProperty`, `app.js` L528). Com o HTML atual os cinco valores de `data-tab` e o `data-open-tab` são válidos.
- A2. Sem permissão: não se aplica; a aba Perfil existe para todos, mas só o Administrador vê os painéis de usuários e de permissões.
- A3. Sessão encerrada em outra aba: tratada pelo listener `storage` (`app.js` L1347), como no UC-01.

**Pós-condições:** aba escolhida visível; `data` e armazenamento inalterados. Os filtros de busca e categoria são preservados (os campos não são limpos). Diálogos abertos não são afetados.

**Regras de negócio:** R25 (filtros preservados entre abas: `render` chama `renderProducts`, que relê os filtros, `app.js` L591).

**Rastreabilidade:** `tab` (`app.js` L526), `TITULOS_ABAS` (`app.js` L499), listeners `tab(b.dataset.tab)` (`app.js` L1307) e `tab(b.dataset.openTab)` (`app.js` L1311).

> [!NOTE]
> **Corrigido na v1.5 (issue #29) — D11.** `tab` agora ignora um nome desconhecido sem efeito colateral (`hasOwnProperty`, `app.js` L528). Antes, a desestruturação do objeto de títulos lançava `TypeError` depois de as classes terem mudado (v1.4).

### UC-03 — Buscar e filtrar produtos

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** reduzir a tabela de produtos por texto e/ou categoria.
- **Gatilho:** digitar em `#search-input` ("Buscar produto ou código", `index.html` L75) ou mudar `#category-filter` (`index.html` L75).
- **Pré-condição:** sessão válida e aba "Produtos" visível (os controles `search-input` e `category-filter` estão em `index.html` L75).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa digita no campo de busca; o evento `input` de `search-input` (`app.js` L1333) chama `comProtecao(renderProducts)`.
2. `renderProducts` (`app.js` L615) chama `filtered` (`app.js` L616), que lê o texto de `search-input` (`app.js` L611) e a categoria de `category-filter` (`app.js` L612).
3. `filtered` (`app.js` L609) delega a `filtrarProdutos` (`app.js` L610): categoria igual (se escolhida) E texto contido no nome, no SKU ou na categoria, sem diferenciar maiúsculas, acentos nem espaços nas pontas (`normalizarTexto`, cartão 23).
4. O sistema atualiza `#table-summary` com "Exibindo X de Y produto(s)" (`table-summary`, `app.js` L617).
5. O sistema reescreve `#product-table` (`product-table`, `app.js` L619) com nome, SKU, categoria, preço, estoque, selo de situação (`situacaoDoEstoque`, `app.js` L622) e, conforme a permissão, os botões "Editar" (`pode('produto_editar')`, `app.js` L624) e "Excluir" (`pode('produto_excluir')`, `app.js` L627).
6. Ao trocar a categoria, o evento `change` repete os passos 2 a 5 (`category-filter`, `app.js` L1336).

**Fluxos alternativos / de exceção**

- A1. Nenhum resultado: linha única com `colspan="6"`: "Nenhum produto encontrado para '<termo>'." (termo escapado) quando há busca, ou "Nenhum produto encontrado." quando só o select de categoria filtra (`app.js` L635).
- A2. Texto vazio ou só espaços: não filtra por texto (`busca`, `regras.js` L439).
- A3. Sem permissão de edição ou de exclusão: a coluna Ações mostra "—" no lugar dos botões (`muted-cell`, `app.js` L632).
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** apenas a tabela de produtos e o resumo mudam. As métricas e os alertas do painel não usam os filtros. Os filtros não são gravados.

**Regras de negócio:** R20, R24, R25, R28.

**Rastreabilidade:** `filtered` (`app.js` L609), `renderProducts` (`app.js` L615), `situacaoDoEstoque` (`regras.js` L397), `filtrarProdutos` (`regras.js` L436); listeners de `search-input` (`app.js` L1333) e `category-filter` (`app.js` L1336); HTML em `search-input` (`index.html` L75).

> [!NOTE]
> **Corrigido no cartão 23 (issue #25) — D9.** `filtrarProdutos` normaliza o termo e os campos com `normalizarTexto`: "notebook" encontra "Notebook Slim 14" e "inf-101" encontra o SKU "INF-101". Histórico: a busca usava `includes` sem normalização.

> [!NOTE]
> **Comportamento atual — D14: foco da busca sem indicador.** O campo de busca não mostra anel de foco (ver [css.md](css.md)).

### UC-04 — Cadastrar produto

- **Atores:** Administrador e Gestor (por padrão; Operador só se o Administrador conceder `produto_editar`).
- **Objetivo:** incluir um novo produto no catálogo.
- **Gatilho:** botão "＋ Novo produto" (`add-btn`, `index.html` L61), no cabeçalho de todas as abas.
- **Pré-condição:** sessão válida (UC-13).
- **Permissão:** `produto_editar`, conferida por `exigir` (`app.js` L699, em `openProduct`) e por `exigirOuFechar` (`app.js` L721, em `saveProduct`).

**Fluxo principal**

1. A pessoa clica em "＋ Novo produto"; o listener chama `openProduct()` sem id (`add-btn`, `app.js` L1318).
2. `openProduct` (`app.js` L698) confere a permissão (`exigir`, `app.js` L699), limpa o formulário (`product-form`, `app.js` L700) e o diálogo (`resetProductDialog`, `app.js` L701), define o título "Novo produto" (`product-dialog-title`, `app.js` L703), esvazia os campos, define a categoria como a primeira da lista (`CATEGORIAS[0]`, "Informática", `app.js` L711) e abre o diálogo com `showModal` (`app.js` L717); o diálogo está em `product-dialog` (`index.html` L125). As opções da categoria não estão no HTML: `preencherCategorias` (`app.js` L1299) as acrescenta a partir de `CATEGORIAS` (`regras.js` L808).
3. A pessoa preenche nome (`maxlength=70`, `input-name` em `index.html` L136), SKU (`maxlength=20`, `input-sku` em `index.html` L141), categoria (`input-category` em `index.html` L146, um `select` com as três categorias da lista), preço (`input-price` em `index.html` L151: `type=number`, `min=0.01`, `max=1000000`, `step=0.01`) e quantidade (`input-stock` em `index.html` L156).
4. A pessoa clica em "Salvar produto" (`product-save-btn`, `index.html` L162). O formulário tem `novalidate` (`product-form`, `index.html` L126): o navegador não bloqueia o envio, quem valida é o JS.
5. O evento `submit` chama `saveProduct` (`app.js` L1319), que executa `event.preventDefault()` (`app.js` L720).
6. `saveProduct` (`app.js` L719) confere a permissão de novo (`exigirOuFechar`, `app.js` L721).
7. O sistema relê o armazenamento (`syncFromStorage`, `app.js` L725): decide sobre o que está gravado, inclusive a unicidade do SKU.
8. O sistema valida o produto (`validarProduto`, `app.js` L733; `regras.js` L834): nome obrigatório e até 70 caracteres; SKU obrigatório, até 20 caracteres e ainda não usado por outro produto (comparado sem espaços nas pontas e em maiúsculas); categoria igual a um item da lista; preço pelas regras de `validarPreco` (`regras.js` L113); quantidade inteira maior ou igual a zero.
9. Como `#product-id` está vazio, o ramo de cadastro usa `data.proximoIdProduto` como id (`novoId`, `app.js` L752), inclui `{id, name, sku, category, price, stock}` (com os valores já normalizados por `validarProduto`: nome sem espaços nas pontas e SKU em maiúsculas) em `data.products` (`push`, `app.js` L753) e sobe o contador (`proximoIdProduto`, `app.js` L754).
10. O sistema grava (`persist`, `app.js` L756, UC-12), redesenha (`render`, `app.js` L757), fecha o diálogo (`close`, `app.js` L758) e exibe "Produto cadastrado." (`notify`, `app.js` L759), este só se a gravação deu certo.

**Fluxos alternativos / de exceção**

- A1. Sem permissão: o botão "＋ Novo produto" não aparece (`add-btn`, `app.js` L476). Se o clique for disparado mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para cadastrar ou editar produtos.` (`semPermissao`, `app.js` L132) e o diálogo não abre; se a permissão se perde com o diálogo aberto, `exigirOuFechar` o fecha (`close`, `app.js` L450).
- A2. Sessão encerrada em outra aba: `exigir` chama `sessaoOuEncerrar` (`app.js` L437) e a página recarrega para o login com o aviso.
- A3. SKU repetido: o erro "SKU já cadastrado." aparece sob o campo SKU (`input-sku-error`, `index.html` L142), o campo recebe `aria-invalid` e foco, e o diálogo permanece aberto, sem gravar (`mostrarErrosProduto`, `app.js` L658). Dois SKUs que só diferem por espaços nas pontas ou por maiúsculas e minúsculas contam como repetidos.
- A4. Outro campo inválido ou vazio: cada campo com erro mostra a sua mensagem sob ele (`input-name-error`, `input-sku-error`, `input-category-error`, `input-price-error` e `input-stock-error`) e o foco vai para o primeiro, na ordem do formulário; o diálogo permanece aberto. Mensagens: "Informe o nome do produto.", "O nome do produto pode ter no máximo 70 caracteres.", "Informe o SKU.", "O SKU pode ter no máximo 20 caracteres.", "Escolha uma categoria da lista.", "Informe uma quantidade inteira maior ou igual a zero." e, no preço, "Informe um preço maior que zero.", "Informe um preço de até R$ 1.000.000,00." ou "Informe o preço com no máximo 2 casas decimais.". Com erro no preço, "Salvar produto" fica desabilitado até a pessoa digitar de novo no preço (`product-save-btn`, `app.js` L665). Com erro em outro campo, também aparece o toast "Revise os campos do produto." (`notify`, `app.js` L667). Digitar num campo (ou trocar a categoria) apaga o erro daquele campo (`limparErroProduto`, `app.js` L646).
- A5. Cancelar: ver UC-11.
- A6. Falha ao gravar no `localStorage`: só o toast "O navegador não conseguiu salvar os dados localmente." (`notify`, `app.js` L309); não há mensagem de sucesso (`gravado`, `app.js` L759).

**Pós-condições:** `data.products` ganha um item; armazenamento atualizado (se possível); tabela e painel redesenhados; diálogo fechado.

**Regras de negócio:** R05, R06, R07, R08, R09, R10, R34 (ver [regras-de-negocio.md](regras-de-negocio.md)).

**Rastreabilidade:** `openProduct` (`app.js` L698), `saveProduct` (`app.js` L719), `mostrarErrosProduto` (`app.js` L658), `persist` (`app.js` L304), `validarProduto` (`regras.js` L834), `validarPreco` (`regras.js` L113); listener de `add-btn` (`app.js` L1318); HTML em `product-dialog` (`index.html` L125).

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8: SKU duplicado.** `saveProduct` (`app.js` L719) recusa SKU repetido (R09) por `validarProduto` (`regras.js` L834). Histórico (v1.4): `saveProduct` não procurava SKU existente, e dois produtos com o mesmo código conviviam no catálogo e no CSV. Dados antigos que já têm SKU repetido continuam sendo lidos; nesse caso o painel mostra o aviso `#sku-alert` (ver UC-01) e a pessoa o corrige editando um dos produtos.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: ids nunca reaproveitados.** O cadastro usa `data.proximoIdProduto` e o incrementa; excluir não o reduz. Histórico (v1.4): `Math.max(0, ...ids) + 1`; se o produto de maior id fosse excluído, o próximo cadastro reutilizava o id.

### UC-05 — Editar produto

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** alterar dados de um produto existente.
- **Gatilho:** botão "Editar" na linha do produto (`data-edit`, `app.js` L625), tratado por delegação em `product-table` (`app.js` L1325).
- **Pré-condição:** sessão válida e ao menos um produto exibido na aba "Produtos".
- **Permissão:** `produto_editar`.

**Fluxo principal**

1. A pessoa clica em "Editar"; o listener em `#product-table` localiza `[data-edit]` e chama `openProduct(Number(id))` (`data-edit`, `app.js` L1326; `openProduct`, `app.js` L1328).
2. `openProduct` (`app.js` L698) confere a permissão (`exigir`, `app.js` L699), limpa o formulário, localiza o produto (`find`, `app.js` L702) e preenche id, nome, SKU, categoria, **preço** e estoque, com o título "Editar produto" (`product-dialog-title`, `app.js` L703). Se a categoria gravada não está na lista (dado antigo), o campo `input-category` fica sem seleção (`app.js` L710–L714) e salvar exige que a pessoa escolha uma.
3. O sistema abre o diálogo (`showModal`, `app.js` L717).
4. A pessoa altera os campos e clica em "Salvar produto" (`product-save-btn`, `index.html` L162).
5. `saveProduct` (`app.js` L719) executa `preventDefault()` (`app.js` L720) e confere a permissão (`exigirOuFechar`, `app.js` L721).
6. O sistema relê o armazenamento (`syncFromStorage`, `app.js` L725) e localiza o produto pelo id (`find`, `app.js` L726).
7. O sistema valida o produto (`validarProduto`, `app.js` L733; `regras.js` L834), com as mesmas regras do cadastro. A unicidade do SKU ignora o próprio produto: salvar sem mudar o SKU, ou mudando só o nome, não gera erro de SKU repetido.
8. Com o produto encontrado e os dados válidos, atribui **nome, SKU, categoria, preço e estoque** já normalizados (`Object.assign`, `app.js` L750).
9. O sistema grava (`persist`, `app.js` L756, UC-12), redesenha, fecha o diálogo e exibe "Produto atualizado." (`notify`, `app.js` L759), este só se gravou.

**Fluxos alternativos / de exceção**

- A1. Sem permissão: o botão "Editar" não aparece na linha (`pode('produto_editar')`, `app.js` L624); a coluna mostra "—" se também faltar a de exclusão. Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para cadastrar ou editar produtos.` (`semPermissao`, `app.js` L132).
- A2. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).
- A3. Produto excluído em outra aba: depois de `syncFromStorage` o produto não existe; o sistema redesenha a tabela sem a linha (`render`, `app.js` L728) e mostra no diálogo o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." (`showProductNotFound`, `app.js` L729), sem campos nem "Salvar", só o botão "Fechar" com foco. Nada é gravado e não há toast de sucesso.
- A4. SKU de outro produto: o erro "SKU já cadastrado." aparece sob o campo SKU e nada é gravado (`mostrarErrosProduto`, `app.js` L658).
- A5. Outro campo inválido: erro por campo, com foco no primeiro, e "Salvar produto" desabilitado se o erro for no preço; com erro fora do preço, também o toast "Revise os campos do produto." (`notify`, `app.js` L667). O diálogo permanece aberto. As mensagens são as do UC-04, A4.
- A6. Falha ao gravar: só o toast "O navegador não conseguiu salvar os dados localmente." (`notify`, `app.js` L309).
- A7. Cancelar: ver UC-11.

**Pós-condições:** nome, SKU, categoria, **preço** e estoque atualizados; armazenamento atualizado; o card "Valor em estoque" e o CSV refletem o novo preço. Renomear reflete no histórico: as movimentações guardam o `produtoId` e o nome mostrado é o do produto atual (`produtoDaMovimentacao`, `regras.js` L361).

**Regras de negócio:** R05, R06, R07, R08, R09, R11, R18 (efeito sobre o histórico), R34.

**Rastreabilidade:** `openProduct` (`app.js` L698), `saveProduct` (`app.js` L719), `validarProduto` (`regras.js` L834), `renderProducts` (`app.js` L615); listener de `product-table` (`app.js` L1325); HTML em `product-form` (`index.html` L126).

> [!NOTE]
> **Corrigido na v1.5 — D2 e D6.** A edição grava o preço (`Object.assign`, `app.js` L750; D2, issue #3) e o produto sumido mostra o alerta em vez de "Produto atualizado." (`showProductNotFound`, `app.js` L729; D6, issue #3). Histórico (v1.4): a edição descartava o preço digitado e anunciava sucesso mesmo sem encontrar o produto.

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8.** A edição também recusa SKU de outro produto (ver UC-04).

### UC-06 — Excluir produto

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** remover um produto do catálogo, depois de confirmar.
- **Gatilho:** botão "Excluir" (`class="danger"`, `data-remove`, gerado em `renderProducts`: `data-remove`, `app.js` L628), por delegação em `product-table` (`app.js` L1325).
- **Pré-condição:** sessão válida e produto exibido na tabela.
- **Permissão:** `produto_excluir`.

**Fluxo principal**

1. A pessoa clica em "Excluir"; o listener localiza `[data-remove]` e chama `removeProduct(Number(id))` (`data-remove`, `app.js` L1327; `removeProduct`, `app.js` L1329).
2. `removeProduct` (`app.js` L793) confere a permissão (`exigir`, `app.js` L794), relê o armazenamento (`syncFromStorage`, `app.js` L796) e conta as movimentações do produto (`contarMovimentacoes`, `app.js` L810).
3. O sistema abre o diálogo "Excluir produto?" (`remove-dialog`, `index.html` L190) com "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita." (`remove-dialog-desc`, `app.js` L811) e dá foco a "Cancelar" (`remove-cancel-btn`, `app.js` L819).
4. A pessoa clica em "Excluir produto" (ou "Excluir mesmo assim", se há movimentações) (`remove-confirm-btn`, `index.html` L201).
5. `confirmRemoveProduct` (`app.js` L821) confere a permissão (`exigirOuFechar`, `app.js` L823), relê o armazenamento (`syncFromStorage`, `app.js` L826), filtra `data.products` (`filter`, `app.js` L833) e grava (`persist`, `app.js` L834, UC-12).
6. Se gravou, o sistema redesenha (`render`, `app.js` L837), fecha o diálogo (`close`, `app.js` L838), devolve o foco à tabela (`restoreRemoveFocus`, `app.js` L843) e exibe "Produto excluído." (`notify`, `app.js` L839).

**Fluxos alternativos / de exceção**

- A1. Cancelar, ✕ ou Esc: o diálogo fecha, nada é excluído nem gravado e o foco volta ao "Excluir" da mesma linha (`restoreRemoveFocus`, `app.js` L843).
- A2. Falha ao gravar: o produto volta à lista (rollback em memória, `data.products = antes`, `app.js` L836); fica só o toast de erro de UC-12 e não aparece "Produto excluído.".
- A3. Produto não encontrado (excluído em outra aba, ao abrir ou ao confirmar): o diálogo mostra "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." com só o botão "Fechar" (`showRemoveNotFound`, `app.js` L807 e `app.js` L829); nada é gravado e a tabela é redesenhada sem o produto.
- A4. Produto com movimentações: o diálogo mostra o aviso âmbar (`remove-warning`, `app.js` L814) e o botão passa a "Excluir mesmo assim" (`remove-confirm-btn`, `app.js` L816). Texto (`movementWarning`, `app.js` L761): "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." (ou o plural, "N movimentações registradas"). A contagem é por id.
- A5. Sem permissão: o botão "Excluir" não aparece (`pode('produto_excluir')`, `app.js` L627). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para excluir produtos.` (`semPermissao`, `app.js` L132); se a permissão se perde com o diálogo aberto, `aplicarPermissoes` o fecha (`close`, `app.js` L486) e `confirmRemoveProduct` também (`exigirOuFechar`, `app.js` L823).
- A6. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).

**Pós-condições:** o produto some de `data.products`, da tabela, das métricas e do alerta; `data.movements` não muda: as movimentações do produto excluído continuam guardadas, com o `produtoId`, e passam a aparecer no histórico e no painel como "Produto removido", com "id N". Não há desfazer; a recuperação possível é UC-10, que restaura a demonstração e perde as demais alterações.

**Regras de negócio:** R12, R18, R34; ver também R10.

**Rastreabilidade:** `removeProduct` (`app.js` L793), `confirmRemoveProduct` (`app.js` L821), `restoreRemoveFocus` (`app.js` L843), `contarMovimentacoes` (`regras.js` L148); HTML em `remove-dialog` (`index.html` L190); testes `test/e2e/exclusao.e2e.test.js` (EX1–EX18).

> [!NOTE]
> **Corrigido na v1.5 — D4 e D5.** O clique em "Excluir" só abre a confirmação (issue #4), e a movimentação guarda o `produtoId` (issue #5), de modo que o histórico mostra "Produto removido" com o id. Histórico (v1.4): o clique chamava `removeProduct` direto, sem confirmação, e a exclusão não pedia nada além do clique.

### UC-07 — Registrar movimentação (entrada/saída)

- **Atores:** Administrador, Gestor e Operador (por padrão, os três têm `movimentar`).
- **Objetivo:** registrar uma entrada ou saída de um produto.
- **Gatilho:** botão "＋ Registrar movimentação" (`move-btn`, `index.html` L79), na aba "Movimentações".
- **Pré-condição:** sessão válida, aba "Movimentações" visível e ao menos um produto cadastrado (verificado em `openMovement` por `data.products.length`, `app.js` L855).
- **Permissão:** `movimentar`, conferida por `exigir` (`app.js` L854) e por `exigirOuFechar` (`app.js` L892).

**Fluxo principal (comum)**

1. A pessoa clica em "＋ Registrar movimentação"; o listener chama `openMovement` (`move-btn`, `app.js` L1339).
2. `openMovement` (`app.js` L853) confere a permissão (`exigir`, `app.js` L854) e verifica que há produtos (`data.products.length`, `app.js` L855).
3. O sistema limpa o formulário (`movement-form`, `app.js` L859), preenche `#move-product` com uma opção por produto ("nome · SKU", valor = id) (`move-product`, `app.js` L860), limpa o erro da quantidade (`limparErros`, `app.js` L866), preenche a prévia do saldo (`updateMovementBalance`, `app.js` L867) e abre o diálogo (`showModal`, `app.js` L868); o diálogo está em `movement-dialog` (`index.html` L167). Valores iniciais: tipo "Entrada" (primeira opção) e quantidade 1 (`move-quantity`, `index.html` L178).
4. A pessoa escolhe produto, tipo (Entrada ou Saída), quantidade (`min=1`, `step=1`) e, opcionalmente, observação (`move-note`, `index.html` L182, `maxlength=80`). A cada mudança, `onMovementFieldChange` (`app.js` L886) limpa o erro e atualiza a prévia `Saldo atual: X un. · Após a entrada: Y un.` (`move-balance`, `index.html` L181; listeners em `move-product`, `app.js` L1341, `move-type`, `app.js` L1342, e `move-quantity`, `app.js` L1343).
5. A pessoa clica em "Registrar movimentação" (`movement-form`, `index.html` L168). O formulário tem `novalidate`: quantidade vazia, 0, negativa ou decimal chega ao JS e recebe a mesma mensagem.
6. O evento `submit` chama `saveMovement` (`app.js` L1340), que executa `preventDefault()` (`app.js` L891) e confere a permissão (`exigirOuFechar`, `app.js` L892).
7. O sistema relê o armazenamento (`syncFromStorage`, `app.js` L893), para decidir sobre o saldo real.
8. O sistema lê tipo, quantidade, observação (com `trim`) e o produto (`note`, `app.js` L896; `selectedMovementProduct`, `app.js` L897).
9. O sistema valida tudo em `aplicarMovimentacao` (`app.js` L898): produto, tipo, quantidade inteira maior que zero e saída dentro do saldo.
10. O sistema atualiza o saldo do produto conforme o tipo (`p.stock`, `app.js` L905) (sub-fluxos abaixo).
11. O sistema inclui em `data.movements` `{id: data.proximoIdMovimentacao, produtoId: p.id, type, quantity, note, date: new Date().toISOString()}` e incrementa o contador (`data.movements.push`, `app.js` L906; `proximoIdMovimentacao`, `app.js` L914).
12. O sistema chama `persist()` (`app.js` L915, UC-12), `render` (`app.js` L916), fecha o diálogo (`close`, `app.js` L917) e exibe "Movimentação registrada com sucesso." (`notify`, `app.js` L918).

**Sub-fluxo Entrada** (`type === 'entrada'`)

- E1. `aplicarMovimentacao` (`regras.js` L21) devolve o saldo somado: `produto.stock + quantidade`. Resultado: movimento gravado e estoque aumentado (R16).

**Sub-fluxo Saída** (`type === 'saida'`)

- S1. Se a quantidade é maior que o saldo, `aplicarMovimentacao` recusa com `maior que o saldo atual` (`regras.js` L73) (alternativo A2).
- S2. Se cabe, `aplicarMovimentacao` (`regras.js` L21) devolve o saldo subtraído. Resultado: movimento gravado e estoque reduzido (R17).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto cadastrado: toast "Cadastre um produto antes de movimentar." (`notify`, `app.js` L856) e o diálogo não abre.
- A2. Saída maior que o saldo: o erro "Saída de X un. maior que o saldo atual (Y un.) de <produto>." aparece sob o campo Quantidade, com foco e `aria-invalid` (`marcarInvalido`, `app.js` L901; mensagem em `maior que o saldo atual`, `regras.js` L73); nada é gravado e o diálogo permanece aberto.
- A3. Quantidade inválida (vazia, 0, negativa, decimal): "Informe uma quantidade inteira maior que zero." sob o campo (`marcarInvalido`, `app.js` L901; mensagem em `Informe uma quantidade inteira maior que zero.`, `regras.js` L53).
- A4. Produto ou tipo inválido (só se o HTML for contornado): mensagem da regra sob o campo (`move-product-error` ou `move-type-error`), "Selecione um produto válido." ou "Escolha o tipo de operação: entrada ou saída." (`notify(result.erro)`, `app.js` L902; `Escolha o tipo de operação: entrada ou saída.`, `regras.js` L41); nada é gravado.
- A5. Sem permissão: o botão "＋ Registrar movimentação" não aparece (`move-btn`, `app.js` L479). Se o evento for disparado mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para registrar movimentações.` (`semPermissao`, `app.js` L132); se a permissão se perde com o diálogo aberto, `exigirOuFechar` o fecha (`close`, `app.js` L450).
- A6. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).
- A7. Cancelar: ver UC-11.
- A8. Falha ao gravar: `persist` mostra o toast de falha (`notify`, `app.js` L309), mas `saveMovement` não checa o retorno (`persist()`, `app.js` L915) e o toast "Movimentação registrada com sucesso." o substitui (R04).

**Pós-condições:**

- Entrada: `data.movements` ganha um item e o estoque do produto aumenta.
- Saída válida: `data.movements` ganha um item e o estoque do produto diminui.
- Armazenamento atualizado; painel, tabela de produtos e histórico redesenhados; diálogo fechado.

**Regras de negócio:** R10, R13, R14, R15, R16, R17, R18, R19, R34.

**Rastreabilidade:** `openMovement` (`app.js` L853), `saveMovement` (`app.js` L890), `updateMovementBalance` (`app.js` L873), `aplicarMovimentacao` (`regras.js` L21), `persist` (`app.js` L304); listener de `move-btn` (`app.js` L1339); HTML em `movement-dialog` (`index.html` L167).

> [!NOTE]
> **Corrigido na v1.5 — D1 e D5.** A saída agora subtrai o estoque e uma saída acima do saldo é bloqueada (D1, issue #1; `aplicarMovimentacao`, `regras.js` L21), e a movimentação guarda o `produtoId` em vez do nome (D5, issue #5; `produtoId`, `app.js` L908). Histórico (v1.4): só `entrada` somava ao estoque e a saída era gravada sem alterar o saldo.

> [!NOTE]
> **Parcialmente corrigido — D7.** O tipo de movimentação é validado (`aplicarMovimentacao` recusa tipo diferente de `entrada` e `saida` com `Escolha o tipo de operação: entrada ou saída.`, `regras.js` L41; R19). O defeito que resta é só de exibição, para uma movimentação sem `type` gravada por fora da interface (UC-01, UC-08).

### UC-08 — Consultar histórico de movimentações

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** ver todas as entradas e saídas registradas.
- **Gatilho:** clique em "Movimentações" (`nav-link`, `index.html` L50) ou em "Ver todas →" (`data-open-tab`, `index.html` L71).
- **Pré-condição:** sessão válida.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa abre a aba "Movimentações" (UC-02) (`tab(b.dataset.tab)`, `app.js` L1307; `tab(b.dataset.openTab)`, `app.js` L1311).
2. `tab` chama `render` (`app.js` L538), que redesenha o painel e chama `renderMovements` (`app.js` L592).
3. `renderMovements` (`app.js` L638) monta a tabela em `movement-table` (`index.html` L79) em ordem inversa à de registro, a mais recente primeiro (`ultimasMovimentacoes`, `app.js` L640), com uma linha por movimentação (`linhaMovimentoTabela`, `app.js` L641).
4. Cada linha mostra data e hora locais (`toLocaleString`, `app.js` L557), o produto, o selo "Entrada" ou "Saída", a quantidade e a observação, exibida como "—" quando vazia (`escape`, `app.js` L557).
5. O produto é o **nome atual**, achado pelo id (`produtoDaMovimentacao`, `app.js` L553).

**Fluxos alternativos / de exceção**

- A1. Sem movimentações: linha "Nenhuma movimentação registrada." (`colspan="5"`, `app.js` L642).
- A2. Produto excluído (`produtoId` sem produto): chip neutro "Produto removido" e, abaixo, "id N" (`removed-detail`, `app.js` L556). Movimentação migrada da v1.4 sem vínculo: "Produto removido" (nome inexistente) ou "Produto não identificado" (nome repetido) e, abaixo, "nome registrado: <nome>". Todo texto é escapado.
- A3. Sem permissão: não se aplica (só sessão válida).
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** nenhuma alteração de estado.

**Regras de negócio:** R18, R19, R28.

**Rastreabilidade:** `renderMovements` (`app.js` L638), `linhaMovimentoTabela` (`app.js` L552), `produtoDaMovimentacao` (`regras.js` L361); HTML em `movement-table` (`index.html` L79).

> [!NOTE]
> **Parcialmente corrigido — D7.** O selo usa `m.type === 'entrada'` (`app.js` L557): qualquer valor diferente de `entrada`, inclusive a ausência do campo, aparece como "Saída", enquanto o painel mostra "Entrada" para o mesmo caso (`m.type === 'saida'`, `app.js` L545). Não ocorre com movimentações gravadas pela interface.

Nota sobre dados de exemplo: as movimentações da demonstração têm data sem fuso (`2026-11-18T10:05:00`, `app.js` L207), enquanto as novas são gravadas em ISO UTC com `Z` (`toISOString`, `app.js` L912).

### UC-09 — Exportar CSV de produtos

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** baixar um arquivo CSV com os produtos exibidos na tabela.
- **Gatilho:** botão "⇩ Exportar CSV (filtro atual)" (`export-btn`, `index.html` L74), listener em `export-btn` (`app.js` L1344).
- **Pré-condição:** sessão válida e aba "Produtos" visível.
- **Permissão:** `exportar`.

**Fluxo principal**

1. A pessoa (opcionalmente) aplica busca e categoria (UC-03).
2. A pessoa clica em "⇩ Exportar CSV" (`export-btn`, `app.js` L1344).
3. `exportCsv` (`app.js` L920) confere a permissão (`exigir`, `app.js` L921).
4. O sistema monta o texto do CSV com os produtos do recorte atual (`montarCsvProdutos(filtered())`, `app.js` L922): cabeçalho `SKU;Nome;Categoria;Preço unitário (R$);Estoque;Valor total (R$);Situação` e uma linha por produto (cartão 24; números com vírgula decimal).
5. Todas as células vão entre aspas duplas (com `"` escapado como `""`), separadas por `;` e as linhas por CRLF (`gerarCsv`, `regras.js`); células de texto iniciadas por `=`, `+`, `-`, `@`, tabulação ou CR ganham um apóstrofo (cartão 24).
6. O sistema cria um `Blob` com o BOM UTF-8 e tipo `text/csv;charset=utf-8` (`new Blob`, `app.js` L923), gera uma URL temporária (`createObjectURL`, `app.js` L924) e dispara o download de `stocklab-produtos-AAAA-MM-DD.csv` (`nomeArquivoCsv`, data local) por um link `<a>` criado em memória (`download`, `app.js` L927).
7. O sistema revoga a URL após 500 ms (`revokeObjectURL`, `app.js` L929) e exibe "Exportação concluída." (`notify`, `app.js` L930).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto no recorte: o arquivo contém só o cabeçalho e o toast aparece do mesmo jeito.
- A2. Bloqueio de download pelo navegador: o código não trata; o toast ainda aparece.
- A3. Sem permissão: o botão "⇩ Exportar CSV" não aparece (`export-btn`, `app.js` L478). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para exportar CSV.` (`semPermissao`, `app.js` L132).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).

**Pós-condições:** arquivo baixado no dispositivo; `data` e armazenamento inalterados.

**Regras de negócio:** R25, R26, R34.

**Rastreabilidade:** `exportCsv` (`app.js` L920), `filtered` (`app.js` L609), `montarCsvProdutos` (`regras.js` L453); listener de `export-btn` (`app.js` L1344); HTML em `export-btn` (`index.html` L74).

> [!NOTE]
> **D12 corrigido (cartão 24).** O preço e o valor total saem em formato pt-BR (`formatarDecimalBR`), por exemplo `2899,90`.

> [!NOTE]
> **Corrigido no cartão 23 (issue #25) — D9.** O recorte exportado usa a mesma busca do UC-03 (sem diferenciar maiúsculas e acentos, também na categoria).

### UC-10 — Restaurar dados da demonstração

- **Atores:** Administrador (por padrão; outro perfil só com `restaurar` concedida).
- **Objetivo:** voltar o **estoque** ao conjunto de dados inicial (8 produtos e 3 movimentações, com contadores de id 9 e 4).
- **Gatilho:** botão "↻ Restaurar dados" (`reset-btn`, `index.html` L61), disponível em todas as abas.
- **Pré-condição:** sessão válida.
- **Permissão:** `restaurar`.

**Fluxo principal**

1. A pessoa clica em "↻ Restaurar dados"; o listener é uma função inline (`reset-btn`, `app.js` L1360).
2. O sistema confere a permissão (`exigir`, `app.js` L1361).
3. O sistema exibe `confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')` (`confirm`, `app.js` L1363).
4. A pessoa confirma.
5. O sistema substitui `data` por `initialData()` (`app.js` L1367; dados em `initialData`, `app.js` L133).
6. O sistema chama `persist()` (`app.js` L1368, UC-12), sem checar o retorno.
7. O sistema limpa `#search-input` e `#category-filter` (`search-input`, `app.js` L1369; `category-filter`, `app.js` L1370).
8. O sistema redesenha (`render`, `app.js` L1371), esconde o aviso da carga (`storage-alert`, `app.js` L1372) e exibe "Dados da demonstração restaurados." (`notify`, `app.js` L1374).

**Fluxos alternativos / de exceção**

- A1. A pessoa cancela o `confirm`: nada acontece (sem toast, sem alteração).
- A2. Falha ao gravar: o toast de erro de UC-12 é logo substituído por "Dados da demonstração restaurados." (`persist()`, `app.js` L1368; `notify`, `app.js` L1374).
- A3. Sem permissão: o botão "↻ Restaurar dados" não aparece (`reset-btn`, `app.js` L477). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para restaurar os dados.` (`semPermissao`, `app.js` L132).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).

**Pós-condições:** `data` igual à demonstração; a chave `stocklab.demo.v15` sobrescrita; filtros limpos; aviso da carga escondido. A chave `stocklab.demo.v14`, a cópia `stocklab.demo.v15.corrompido` e os **dados de acesso (usuários e permissões)** não são apagados nem alterados. A aba atual não muda e diálogos eventualmente abertos não são fechados.

**Regras de negócio:** R01, R27, R34.

**Rastreabilidade:** listener de `reset-btn` (`app.js` L1360), `initialData` (`app.js` L133), `persist` (`app.js` L304); HTML em `reset-btn` (`index.html` L61).

Observação: o texto do `confirm` fala em "neste navegador", coerente com o armazenamento local (R01).

### UC-11 — Cancelar / fechar diálogo

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** abandonar o cadastro, a edição, a exclusão, a movimentação ou a redefinição de senha sem salvar.
- **Gatilho:** botão "Cancelar", botão "✕" (`aria-label="Fechar"`) ou botão "Fechar" dos diálogos, todos com `data-close` (`index.html` L129, `index.html` L161, `index.html` L171, `index.html` L194, `index.html` L210); ou a tecla Esc.
- **Pré-condição:** um dos quatro diálogos aberto (`product-dialog` em UC-04 e UC-05, `remove-dialog` em UC-06, `movement-dialog` em UC-07 ou `senha-usuario-dialog` em UC-18).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em "Cancelar" ou em "✕". Os botões têm `type="button"` e `data-close` com o id do diálogo (`data-close`, `index.html` L129).
2. O listener fecha o diálogo indicado no atributo (`dataset.close`, `app.js` L1316).
3. O diálogo fecha sem validar nem gravar nada.
4. No diálogo de exclusão, o evento `close` chama `restoreRemoveFocus` (`remove-dialog`, `app.js` L1332), que devolve o foco à tabela.

**Fluxos alternativos / de exceção**

- A1. Esc: o próprio navegador fecha o `<dialog>` aberto com `showModal`; é comportamento nativo, e o evento `close` dispara o mesmo `restoreRemoveFocus`.
- A2. Clicar fora do diálogo: o código não trata esse caso.
- A3. O diálogo é fechado pelo sistema quando a pessoa perde a permissão correspondente (`product-dialog`, `app.js` L481, até `senha-usuario-dialog`, `app.js` L484, em `aplicarPermissoes`) ou quando a sessão cai.
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** nenhuma alteração em `data` nem no armazenamento. O formulário não é limpo ao fechar; ele é limpo na próxima abertura (`reset`, `app.js` L700 e `app.js` L859).

**Regras de negócio:** nenhuma específica.

**Rastreabilidade:** listener de `dataset.close` (`app.js` L1316), `restoreRemoveFocus` (`app.js` L843); botões em `data-close` (`index.html` L129).

### UC-12 — Persistir dados no navegador (incluído)

- **Atores:** Navegador (`localStorage`), acionado por UC-04, UC-05, UC-06, UC-07 e UC-10.
- **Objetivo:** manter `data` (o estoque) entre recarregamentos da página.
- **Gatilho:** inclusão a partir dos casos de uso que alteram o estoque (chamada a `persist`); carga do estoque em `iniciarPainel`, depois do login.
- **Pré-condição:** sessão válida.
- **Permissão:** a do caso de uso que a inclui.

**Fluxo principal — gravação**

1. O caso de uso chamador executa `persist` (`app.js` L304): `saveProduct`: `persist()` (`app.js` L756); `confirmRemoveProduct`: `persist()` (`app.js` L834); `saveMovement`: `persist()` (`app.js` L915); o reset: `persist()` (`app.js` L1368); `aplicarCarga` (migração): `persist()` (`app.js` L1382).
2. O sistema serializa `data` como JSON `{products, movements, proximoIdProduto, proximoIdMovimentacao}` e grava em `localStorage['stocklab.demo.v15']` (`KEY`, `app.js` L72; `setItem`, `app.js` L306), devolvendo `true`.

**Fluxo principal — carga (`carregar`, `app.js` L267)**

1. A carga acontece uma única vez por página, em `iniciarPainel` (`carregar()`, `app.js` L1401), **depois** do login: o estoque nem é lido antes.
2. O sistema lê `stocklab.demo.v15` e valida com `validarDadosV15` (`app.js` L251), dentro de `interpretar`.
3. Se é válida, ela passa a ser `data` (contadores normalizados). Nada é gravado e não há aviso.
4. Se não existe v15, mas existe `stocklab.demo.v14`, `migrarV14paraV15` converte os dados (`migrarV14paraV15`, `app.js` L288); `aplicarCarga` grava a v15 **uma vez** e mostra "Os dados da versão 1.4 foram atualizados para a versão 1.5." (com a contagem de movimentações sem produto, se houver). A v14 não é apagada.
5. Se não existe nenhuma das duas, `data` recebe `initialData()` (`app.js` L292). A carga **não grava**: a demonstração só é persistida após a primeira ação que chama `persist` (R03).

**Fluxos alternativos / de exceção**

- A1. **v15 ilegível** (JSON inválido ou fora do formato): o sistema copia o texto para `stocklab.demo.v15.corrompido` (`KEY_CORROMPIDO`, `app.js` L278), abre com os dados de exemplo e mostra `AVISO_CORROMPIDO` (`app.js` L77); a carga não sobrescreve a v15.
- A1a. Se a cópia falhar (`setItem` lança): aviso `AVISO_CORROMPIDO_SEM_COPIA` (`app.js` L281).
- A1b. **v14 ilegível** (sem v15): dados de exemplo, aviso `AVISO_V14_ILEGIVEL` (`app.js` L294), nada gravado.
- A1c. **Falha ao gravar a migração:** dados migrados na tela, toast "O navegador não conseguiu salvar os dados localmente." (`persist`, `app.js` L1382), sem aviso de migração; a v14 fica intacta e a migração roda de novo na próxima carga.
- A2. Falha ao gravar (cota excedida, armazenamento bloqueado): toast "O navegador não conseguiu salvar os dados localmente." (`notify`, `app.js` L309); a alteração continua só em memória e se perde ao recarregar.
- A3. A carga valida a forma, mas não o preço, o estoque nem a categoria; tipo, quantidade e data de uma movimentação, quando presentes, são validados (`camposDaMovimentacaoValidos`, `regras.js` L171).
- A4. Outra aba grava `stocklab.demo.v15`: o evento `storage` relê o estoque (`syncFromStorage`, `app.js` L1356) e redesenha (`render`, `app.js` L1357).

**Pós-condições:** o armazenamento reflete `data` (quando a gravação tem sucesso).

**Regras de negócio:** R01, R02, R03, R04.

**Rastreabilidade:** `carregar` (`app.js` L267), `interpretar` (`app.js` L249), `readStorage` (`app.js` L258), `persist` (`app.js` L304), `syncFromStorage` (`app.js` L300), `aplicarCarga` (`app.js` L1380), `validarDadosV15` (`regras.js` L306), `migrarV14paraV15` (`regras.js` L225).

**Histórico (v1.4):** a carga acontecia ao abrir o script, com `JSON.parse` e uma checagem de `products` e `movements` (`app.js` L27 (v1.4)); falha de leitura caía na demonstração sem aviso (`app.js` L28 (v1.4)); `persist` retornava `void` (`app.js` L29 (v1.4)).

> [!NOTE]
> Os dados de **acesso** (usuários, permissões) ficam em outra chave (`stocklab.acesso.v15`) e são gravados por `gravarAcesso` (`app.js` L385) nos casos de uso UC-14, UC-16, UC-17, UC-18 e UC-19; a sessão fica no `sessionStorage` da aba (`gravarSessao`, `app.js` L408). Ver [acesso-e-perfis.md](acesso-e-perfis.md).

### UC-13 — Entrar no sistema

- **Atores:** Administrador, Gestor e Operador (qualquer usuário cadastrado e ativo).
- **Objetivo:** abrir uma sessão na aba, com usuário e senha.
- **Gatilho:** abrir a página sem sessão válida (`mostrarEntrada`, `app.js` L1624) e enviar o formulário de entrada (`login-form`, `index.html` L21).
- **Pré-condição:** o navegador tem usuários gravados (`lerAcesso` devolve `ok`) e a aba não tem sessão válida.
- **Permissão:** nenhuma.

**Fluxo principal**

1. `mostrarEntrada` (`app.js` L1429) esconde o painel (`layout`, `app.js` L1430), mostra a tela de entrada (`login-screen`, `app.js` L1431) e, com o acesso `ok`, o formulário de login (`login-painel`, `app.js` L1475), com foco no campo de usuário (`login-usuario`, `app.js` L1476).
2. A pessoa informa usuário e senha e clica em "Entrar" (`login-enviar`, `index.html` L25); o evento `submit` chama `entrarComSenha` (`app.js` L1620).
3. `entrarComSenha` (`app.js` L1495) executa `preventDefault()` (`app.js` L1496) e, se já há um cálculo em andamento (`ocupado`), não faz nada (`app.js` L1497).
4. O sistema lê o contador da aba (`lerTentativas`, `app.js` L1498). Se ainda não passou `liberarEm`, mostra a espera e **não calcula nada** (`muitasTentativas`, `app.js` L1502).
5. O sistema trava o formulário (`ocupado`, `app.js` L1506; `login-enviar`, `app.js` L1507), normaliza o usuário (`normalizarUsuario`, `app.js` L1509) e relê o acesso (`lerAcesso`, `app.js` L1511).
6. O sistema procura o usuário (`find`, `app.js` L1514) e confere a senha com o PBKDF2 (`senhaConfere(u ?? CREDENCIAL_FICTICIA, senha)`, `app.js` L1518): se o usuário não existe, usa a credencial fictícia e paga o mesmo custo.
7. Se o usuário existe, está ativo e a senha confere, o sistema apaga o contador de falhas (`KEY_TENTATIVAS`, `app.js` L1541), grava a sessão da aba (`gravarSessao`, `app.js` L1543), limpa o campo de senha (`login-senha`, `app.js` L1544) e a relê (`sessaoValida`, `app.js` L1545).
8. O sistema abre o painel (`iniciarPainel(s, true)`, `app.js` L1547), que carrega o estoque (UC-12) e mostra a Visão geral (UC-01), com foco no título.

**Fluxos alternativos / de exceção**

- A1. Usuário inexistente, usuário inativo ou senha errada: a mesma mensagem, `LOGIN_INVALIDO` "Usuário ou senha inválidos." (`mostrarErro`, `app.js` L1534). O sistema soma uma falha e grava `{falhas, liberarEm}` (`falhas`, `app.js` L1523; `atrasoLogin`, `app.js` L1529), limpa a senha (`login-senha`, `app.js` L1533) e devolve o foco a ela (`app.js` L1535). A mensagem e o tempo não revelam se o usuário existe.
- A2. Muitas tentativas: a partir da 5ª falha seguida na aba, o sistema mostra "Muitas tentativas seguidas. Aguarde N s e tente de novo." (`muitasTentativas`, `app.js` L121) e não calcula o hash. A espera cresce de 1 s até o teto de 30 s (`atrasoLogin`, `regras.js` L800).
- A3. O navegador não tem Web Crypto: `mostrarEntrada` mostra `ERRO_SEM_CRIPTO` (`app.js` L1455) e desabilita os campos (`desabilitarEntrada`, `app.js` L1457).
- A4. `localStorage` bloqueado: mostra `ERRO_ARMAZENAMENTO` (`app.js` L1462) e desabilita os campos.
- A5. Acesso ilegível (`corrompido`): o texto é copiado para `stocklab.acesso.v15.corrompido` (`KEY_ACESSO_CORROMPIDO`, `app.js` L1469) e a tela volta ao primeiro acesso (UC-14) com o aviso `AVISO_ACESSO_CORROMPIDO` (`app.js` L1471).
- A6. Falha no cálculo do hash (exceção da Web Crypto): conta como falha de login (`confere`, `app.js` L1520).
- A7. A sessão gravada não se confirma ao reler (`sessaoValida` devolve `null`): a tela mostra `LOGIN_INVALIDO` (`mostrarErro`, `app.js` L1546).
- A8. Sessão encerrada em outra aba: com a tela de entrada visível, o listener `storage` (`storage`, `app.js` L1444) refaz `mostrarEntrada` quando outra aba mexe no acesso.

**Pós-condições:** sessão `{usuarioId, geracao}` no `sessionStorage` da aba; contador de falhas zerado; painel visível. Nada do estoque é alterado.

**Regras de negócio:** R30, R31, R33.

**Rastreabilidade:** `entrarComSenha` (`app.js` L1495), `mostrarEntrada` (`app.js` L1429), `senhaConfere` (`app.js` L363), `lerTentativas` (`app.js` L1482), `gravarSessao` (`app.js` L408), `iniciarPainel` (`app.js` L1395), `atrasoLogin` (`regras.js` L800); HTML em `login-form` (`index.html` L21). Detalhes em [acesso-e-perfis.md](acesso-e-perfis.md), seção 5.

**Defeitos:** nenhum conhecido. A limitação de segurança (sem servidor) está descrita em R33.

### UC-14 — Primeiro acesso: criar o administrador

- **Atores:** Pessoa sem conta.
- **Objetivo:** criar o único usuário inicial, `admin`, com perfil Administrador, quando o navegador não tem usuários.
- **Gatilho:** abrir a página quando `lerAcesso` devolve `vazio` ou `corrompido`, e enviar o formulário do primeiro acesso (`primeiro-acesso-form`, `index.html` L31).
- **Pré-condição:** nenhum usuário gravado neste navegador.
- **Permissão:** nenhuma.

**Fluxo principal**

1. `mostrarEntrada` (`app.js` L1429) mostra o painel do primeiro acesso (`primeiro-acesso`, `app.js` L1478) e dá foco à senha (`pa-senha`, `app.js` L1479).
2. A pessoa informa o nome de exibição (padrão "Administrador", `pa-nome` em `index.html` L33), a senha e a confirmação, e clica em "Criar administrador e entrar" (`pa-enviar`, `index.html` L37); o evento `submit` chama `criarAdministrador` (`app.js` L1621).
3. `criarAdministrador` (`app.js` L1551) limpa os erros (`limparErros`, `app.js` L1554) e valida o nome (`validarNomeExibicao`, `app.js` L1555) e, depois, a senha e a confirmação (`validarSenha`, `app.js` L1558).
4. Primeira checagem: se o acesso já está `ok` (outra aba criou o administrador), mostra `ADMIN_JA_CRIADO` e volta à entrada (`ADMIN_JA_CRIADO`, `app.js` L1570).
5. O sistema trava o formulário (`ocupado`, `app.js` L1573) e calcula a credencial (`novaCredencial`, `app.js` L1577).
6. Segunda checagem, depois do hash: se outra aba criou o administrador nesse intervalo, mostra `ADMIN_JA_CRIADO` e não grava (`ADMIN_JA_CRIADO`, `app.js` L1586).
7. O sistema monta o usuário `{id: 1, usuario: 'admin', nome, perfil: 'administrador', ativo: true, geracao: 0, salt, hash, iteracoes}` (`id: 1`, `app.js` L1590; `'admin'`, `app.js` L1591) e o acesso com as permissões padrão (`PERMISSOES_PADRAO`, `app.js` L1602) e `proximoIdUsuario: 2` (`app.js` L1605).
8. O sistema grava o acesso (`gravarAcesso`, `app.js` L1607), a sessão (`gravarSessao`, `app.js` L1614) e a relê (`sessaoValida`, `app.js` L1615).
9. O sistema abre o painel (`iniciarPainel(s, true)`, `app.js` L1617).

**Fluxos alternativos / de exceção**

- A1. Nome, senha ou confirmação inválidos: o erro aparece em `pa-erro`, o campo recebe `aria-invalid` e foco (`marcarInvalido`, `app.js` L1566). As regras de senha: 8 a 128 caracteres, não só espaços, confirmação igual (UC-18 e R36).
- A2. Outra aba criou o administrador (antes ou durante o cálculo): aviso `ADMIN_JA_CRIADO` "O administrador já foi criado em outra aba. Entre com usuário e senha." e a tela passa ao login (`mostrarEntrada`, `app.js` L1570).
- A3. Falha ao gravar o acesso (ou a credencial não pôde ser calculada): `FALHA_GRAVAR_ACESSO` em `pa-erro`, sem criar nada (`mostrarErro`, `app.js` L1608).
- A4. Acesso corrompido: o texto bruto é copiado para `stocklab.acesso.v15.corrompido` (`KEY_ACESSO_CORROMPIDO`, `app.js` L1469) e o primeiro acesso abre com `AVISO_ACESSO_CORROMPIDO` (`app.js` L1471); o estoque não é tocado.
- A5. Sem Web Crypto ou `localStorage` bloqueado: os formulários ficam desabilitados (`desabilitarEntrada`, `app.js` L1414), como no UC-13.
- A6. A sessão gravada não se confirma ao reler: mostra `FALHA_GRAVAR_ACESSO` (`mostrarErro`, `app.js` L1618).

**Pós-condições:** o acesso `stocklab.acesso.v15` existe com um usuário; a sessão da aba está aberta; o painel é exibido com os dados de demonstração (UC-12).

**Regras de negócio:** R32, R36.

**Rastreabilidade:** `criarAdministrador` (`app.js` L1551), `novaCredencial` (`app.js` L341), `gravarAcesso` (`app.js` L385), `validarNomeExibicao` (`regras.js` L553), `validarSenha` (`regras.js` L605); HTML em `primeiro-acesso-form` (`index.html` L31). Detalhes em [acesso-e-perfis.md](acesso-e-perfis.md), seção 4.

**Defeitos:** nenhum conhecido.

### UC-15 — Sair

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** encerrar a sessão desta aba.
- **Gatilho:** botão "Sair" (`logout-btn`, `index.html` L57).
- **Pré-condição:** sessão válida.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em "Sair"; o listener chama `encerrarSessao(AVISO_SAIU)` (`logout-btn`, `app.js` L1377).
2. `encerrarSessao` (`app.js` L453) remove a sessão do `sessionStorage` (`removeItem`, `app.js` L455) e guarda o aviso `AVISO_SAIU` (`app.js` L108) para a tela de entrada (`KEY_AVISO_LOGIN`, `app.js` L456).
3. O sistema recarrega a página (`location.reload`, `app.js` L458).
4. Ao recarregar, não há sessão válida (`sessaoValida`, `app.js` L1622): `mostrarEntrada` (`app.js` L1624) lê o aviso guardado uma vez (`KEY_AVISO_LOGIN`, `app.js` L1435), o apaga (`app.js` L1437) e o exibe: "Você saiu do StockLab." (`mostrarAviso`, `app.js` L1473).

**Fluxos alternativos / de exceção**

- A1. `sessionStorage` bloqueado: o `try` ignora a falha e a página recarrega assim mesmo (`try`, `app.js` L454).
- A2. Sessão já encerrada em outra aba: o efeito é o mesmo; a tela de entrada aparece.

**Pós-condições:** só a aba atual perde a sessão (o `sessionStorage` é por aba); os dados do estoque e os usuários não mudam; as outras abas continuam abertas.

**Regras de negócio:** R33.

**Rastreabilidade:** `encerrarSessao` (`app.js` L453), `mostrarEntrada` (`app.js` L1429); listener de `logout-btn` (`app.js` L1377); HTML em `logout-btn` (`index.html` L57).

**Defeitos:** nenhum conhecido.

### UC-16 — Alterar o nome de exibição

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** mudar o nome mostrado na barra e na aba Perfil e acesso.
- **Gatilho:** botão "Salvar nome" (`perfil-nome-salvar`, `index.html` L89), no formulário `perfil-nome-form` (`index.html` L85).
- **Pré-condição:** sessão válida e a aba Perfil e acesso aberta (UC-02).
- **Permissão:** nenhuma além da sessão (`sessaoOuEncerrar`, `app.js` L1022).

**Fluxo principal**

1. A pessoa abre a aba Perfil e acesso; `renderPerfil` (`app.js` L935) preenche o usuário, o perfil e o nome (`perfil-nome`, `app.js` L942).
2. A pessoa edita o nome e envia o formulário; o listener chama `salvarNome` (`perfil-nome-form`, `app.js` L1273).
3. `salvarNome` (`app.js` L1019) executa `preventDefault()` (`app.js` L1020), limpa o erro (`limparErros`, `app.js` L1021) e confere a sessão (`sessaoOuEncerrar`, `app.js` L1022).
4. O sistema valida o nome (`validarNomeExibicao`, `app.js` L1025): 1 a 60 caracteres depois do `trim`, sem caracteres de controle.
5. O sistema relê o acesso (`acessoAtual`, `app.js` L1030), localiza o usuário (`find`, `app.js` L1032) e altera `u.nome` (`app.js` L1037).
6. O sistema grava com `salvarAcesso(acesso, 'Nome atualizado.')` (`salvarAcesso`, `app.js` L1038): grava, revalida a sessão, reaplica as permissões e atualiza o nome e o avatar na barra (`aplicarPermissoes`, `app.js` L1015), e exibe "Nome atualizado.".

**Fluxos alternativos / de exceção**

- A1. Nome inválido (vazio, mais de 60 caracteres ou com caracteres de controle): o erro aparece sob o campo (`perfil-nome-erro`), o campo recebe `aria-invalid` e foco (`marcarInvalido`, `app.js` L1027); nada é gravado.
- A2. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` "O navegador não conseguiu salvar os dados de acesso." (`notify`, `app.js` L1007).
- A3. O usuário sumiu do acesso (outra aba): a sessão é encerrada (`encerrarSessao`, `app.js` L1034).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L1022).

**Pós-condições:** o nome do usuário foi gravado em `stocklab.acesso.v15`; nenhuma sessão é derrubada.

**Regras de negócio:** R36.

**Rastreabilidade:** `salvarNome` (`app.js` L1019), `salvarAcesso` (`app.js` L1004), `acessoAtual` (`app.js` L995), `validarNomeExibicao` (`regras.js` L553); HTML em `perfil-nome-form` (`index.html` L85).

**Defeitos:** nenhum conhecido.

### UC-17 — Trocar a própria senha

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** trocar a senha do usuário da sessão.
- **Gatilho:** botão "Trocar senha" (`perfil-senha-salvar`, `index.html` L98), no formulário `perfil-senha-form` (`index.html` L91).
- **Pré-condição:** sessão válida e a aba Perfil e acesso aberta.
- **Permissão:** nenhuma além da sessão (`sessaoOuEncerrar`, `app.js` L1043).

**Fluxo principal**

1. A pessoa informa a senha atual, a nova senha e a confirmação e envia o formulário; o listener chama `trocarSenha` por `comTrava` (`comTrava`, `app.js` L1276), que permite um envio por vez e desabilita o botão enquanto o hash é calculado (`gestaoOcupada`, `app.js` L972).
2. `trocarSenha` (`app.js` L1040) limpa os erros (`limparErros`, `app.js` L1042) e confere a sessão (`sessaoOuEncerrar`, `app.js` L1043).
3. O sistema confere a **senha atual** com o PBKDF2 (`senhaConfere`, `app.js` L1051).
4. O sistema valida a nova senha e a confirmação (`validarSenha`, `app.js` L1062).
5. O sistema calcula a nova credencial (`novaCredencial`, `app.js` L1073) e, como o cálculo leva tempo, reconfere a sessão e relê o acesso (`sessaoOuEncerrar`, `app.js` L1075; `acessoAtual`, `app.js` L1081).
6. O sistema localiza o usuário ativo (`find`, `app.js` L1083), troca `salt`, `hash` e `iteracoes` (`Object.assign`, `app.js` L1088) e **sobe a geração** (`u.geracao += 1`, `app.js` L1089).
7. O sistema grava com `salvarAcesso(acesso, 'Senha alterada.', u)` (`salvarAcesso`, `app.js` L1090): a sessão **desta aba** é regravada com a nova geração (`gravarSessao`, `app.js` L1011), de modo que ela continua aberta; exibe "Senha alterada." e limpa os três campos (`campos`, `app.js` L1091).

**Fluxos alternativos / de exceção**

- A1. Senha atual errada: o campo é limpo e o erro "A senha atual não confere." aparece sob a seção (`marcarInvalido`, `app.js` L1055; mensagem em `A senha atual não confere.`, `app.js` L1057).
- A2. Nova senha inválida (menos de 8 ou mais de 128 caracteres, só espaços, confirmação diferente): o erro aparece e o foco vai ao campo certo (`marcarInvalido`, `app.js` L1064).
- A3. Falha ao calcular a credencial: toast `FALHA_GRAVAR_ACESSO` (`notify`, `app.js` L1078).
- A4. O usuário foi desativado ou apagado enquanto o hash era calculado: a sessão é encerrada (`encerrarSessao`, `app.js` L1085).
- A5. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` (`notify`, `app.js` L1007) e os campos permanecem.
- A6. Sessão encerrada em outra aba: a página recarrega para o login.

**Pós-condições:** o usuário tem nova credencial e `geracao` uma unidade maior; as **outras abas** do mesmo usuário caem na próxima verificação (`u.geracao !== sessao.geracao`, `app.js` L423) ou no evento `storage`; esta aba continua aberta.

**Regras de negócio:** R33, R36.

**Rastreabilidade:** `trocarSenha` (`app.js` L1040), `comTrava` (`app.js` L971), `senhaConfere` (`app.js` L363), `novaCredencial` (`app.js` L341), `salvarAcesso` (`app.js` L1004), `validarSenha` (`regras.js` L605); HTML em `perfil-senha-form` (`index.html` L91).

**Defeitos:** nenhum conhecido.

### UC-18 — Gerenciar usuários

- **Atores:** Administrador.
- **Objetivo:** criar usuários, mudar o perfil, ativar e desativar e redefinir a senha de outras pessoas.
- **Gatilho:** a seção "Usuários" da aba Perfil e acesso (`painel-usuarios`, `index.html` L102), visível só com a permissão (`painel-usuarios`, `app.js` L944).
- **Pré-condição:** sessão válida de um usuário com `gerenciar_usuarios` (só o Administrador, fixa).
- **Permissão:** `gerenciar_usuarios`, conferida por `exigir` ou `exigirOuFechar` em cada sub-fluxo.

**Fluxo principal (cada sub-fluxo é independente)**

*Criar usuário*

1. A pessoa preenche usuário, nome, perfil, senha inicial e confirmação e envia o formulário (`novo-usuario-form`, `index.html` L104); o listener chama `criarUsuario` por `comTrava` (`novo-usuario-form`, `app.js` L1278).
2. `criarUsuario` (`app.js` L1093) confere a permissão (`exigir`, `app.js` L1109), relê o acesso (`acessoAtual`, `app.js` L1110) e valida usuário, nome e perfil (`validarNovoUsuario`, `app.js` L1118) e a senha (`validarSenha`, `app.js` L1120).
3. O sistema calcula a credencial (`novaCredencial`, `app.js` L1128) e, depois do hash, confere de novo a permissão (`exigir`, `app.js` L1131), relê o acesso (`acessoAtual`, `app.js` L1132) e revalida o usuário contra a lista atual (`validarNovoUsuario`, `app.js` L1134), porque outra aba pode ter mudado usuários ou permissões nesse tempo.
4. O sistema usa `proximoIdUsuario` como id, inclui o usuário com `ativo: true` e `geracao: 0` e sobe o contador (`proximoIdUsuario`, `app.js` L1143; `ativo: true`, `app.js` L1149; `geracao: 0`, `app.js` L1150; `proximoIdUsuario`, `app.js` L1153).
5. O sistema grava e exibe "Usuário <usuário> criado." (`salvarAcesso`, `app.js` L1154) e limpa o formulário (`reset`, `app.js` L1155).

*Mudar o perfil*

6. A pessoa escolhe outro perfil no seletor da linha (`data-perfil-de`, `app.js` L956); o evento `change` chama `mudarPerfil` (`usuarios-tabela`, `app.js` L1286).
7. `mudarPerfil` (`app.js` L1157) confere a permissão (`exigir`, `app.js` L1160), relê o acesso (`acessoAtual`, `app.js` L1161) e valida com `validarAlteracaoUsuario` (`app.js` L1163), que recusa deixar a lista sem administrador ativo.
8. O sistema troca o perfil e grava com "Perfil de <usuário> alterado para <perfil>." (`salvarAcesso`, `app.js` L1170). O perfil novo vale na próxima ação do usuário; nenhuma sessão é derrubada.

*Ativar ou desativar*

9. A pessoa clica em "Desativar" ou "Ativar" (`data-alternar-ativo`, `app.js` L956); o listener chama `alternarAtivo` (`usuarios-tabela`, `app.js` L1290).
10. `alternarAtivo` (`app.js` L1175) confere a permissão (`exigir`, `app.js` L1176), valida a mudança com `validarAlteracaoUsuario` (`app.js` L1180) e grava com "Usuário <usuário> ativado." ou "desativado." (`salvarAcesso`, `app.js` L1189). Desativar derruba as sessões do usuário, porque `sessaoValida` devolve `null` quando `u.ativo !== true` (`app.js` L423).

*Redefinir a senha de outra pessoa*

11. A pessoa clica em "Redefinir senha" na linha de outro usuário (`data-redefinir-senha`, `app.js` L956); `abrirRedefinirSenha` (`app.js` L1194) confere a permissão (`exigir`, `app.js` L1195) e abre o diálogo (`senha-usuario-dialog`, `index.html` L206; `showModal`, `app.js` L1210).
12. A pessoa informa a nova senha e a confirmação e envia (`senha-usuario-form`, `index.html` L207); o listener chama `redefinirSenha` por `comTrava` (`senha-usuario-form`, `app.js` L1282).
13. `redefinirSenha` (`app.js` L1213) confere a permissão antes e depois do hash (`exigirOuFechar`, `app.js` L1215 e `app.js` L1235), valida a senha (`validarSenha`, `app.js` L1222) e calcula a credencial (`novaCredencial`, `app.js` L1233).
14. O sistema troca a credencial do alvo e **sobe a geração** dele (`alvo.geracao += 1`, `app.js` L1250), grava com "Senha de <usuário> redefinida." (`salvarAcesso`, `app.js` L1251) e fecha o diálogo (`close`, `app.js` L1252). As abas abertas pelo alvo caem.

**Fluxos alternativos / de exceção**

- A1. Dados inválidos na criação (usuário fora de `a-z 0-9 . _ -` com 3 a 32 caracteres, repetido, nome vazio ou longo, perfil inválido, senha curta): o erro aparece em `novo-usuario-erro` e o campo certo recebe foco (`marcarInvalido`, `app.js` L1123).
- A2. **Último administrador:** mudar o perfil ou desativar o último administrador ativo é recusado com "É preciso manter pelo menos um administrador ativo." (`É preciso manter pelo menos um administrador ativo.`, `regras.js` L694); o toast aparece e a tabela é redesenhada com o valor gravado (`notify`, `app.js` L1165; `renderPerfil`, `app.js` L1166) (R35).
- A3. O administrador **não redefine a própria senha** pela tabela: a linha do próprio usuário não tem o botão (`data-redefinir-senha`, `app.js` L956) e, se a ação for disparada, o toast é `USE_MEU_PERFIL` "Para trocar a sua senha, use Meu perfil." (`notify`, `app.js` L1197 e `app.js` L1218). A troca da própria senha é o UC-17.
- A4. Usuário alvo apagado ou alterado em outra aba: toast "Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva." e a tabela é redesenhada (`validarAlteracaoUsuario([], id, {})`, `app.js` L1202, em `abrirRedefinirSenha`, e `validarAlteracaoUsuario(acesso.usuarios, id, {})`, `app.js` L1240, em `redefinirSenha`).
- A5. Sem permissão: a seção "Usuários" não aparece (`painel-usuarios`, `app.js` L944). Se a ação for disparada mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para gerenciar usuários e permissões.` (`semPermissao`, `app.js` L132). O diálogo de senha aberto é fechado por `aplicarPermissoes` ou por `exigirOuFechar` (`senha-usuario-dialog`, `app.js` L484).
- A6. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` e a matriz e a tabela são redesenhadas com o que está gravado (`gravarAcesso`, `app.js` L1005).
- A7. Sessão encerrada em outra aba: a página recarrega para o login.

**Pós-condições:** o acesso `stocklab.acesso.v15` foi atualizado. Redefinir a senha e desativar o usuário derrubam as sessões do alvo; mudar o perfil não derruba nenhuma.

**Regras de negócio:** R33, R34, R35, R36.

**Rastreabilidade:** `criarUsuario` (`app.js` L1093), `mudarPerfil` (`app.js` L1157), `alternarAtivo` (`app.js` L1175), `abrirRedefinirSenha` (`app.js` L1194), `redefinirSenha` (`app.js` L1213), `validarNovoUsuario` (`regras.js` L579), `validarAlteracaoUsuario` (`regras.js` L664); HTML em `painel-usuarios` (`index.html` L102).

**Defeitos:** nenhum conhecido.

### UC-19 — Configurar permissões por perfil

- **Atores:** Administrador.
- **Objetivo:** escolher quais das cinco permissões configuráveis o Gestor e o Operador têm.
- **Gatilho:** botão "Salvar permissões" (`permissoes-salvar`, `index.html` L117), na seção "Permissões por perfil" (`painel-permissoes`, `index.html` L116).
- **Pré-condição:** sessão válida de um usuário com `gerenciar_usuarios`.
- **Permissão:** `gerenciar_usuarios` (`exigir`, `app.js` L1261).

**Fluxo principal**

1. `renderPerfil` desenha a matriz em `permissoes-tabela` (`index.html` L118): uma linha por permissão configurável (`PERMISSOES_CONFIGURAVEIS`, `app.js` L965), com a coluna do Administrador marcada e desabilitada (`Administrador: ${ROTULOS_PERMISSAO[p]} (fixo)`, `app.js` L967) e uma caixa para o Gestor e outra para o Operador (`caixa`, `app.js` L962). A linha de `gerenciar_usuarios` mostra "—" nas colunas do Gestor e do Operador, pois não é configurável (`ROTULOS_PERMISSAO.gerenciar_usuarios`, `app.js` L969).
2. A pessoa marca e desmarca as caixas e clica em "Salvar permissões"; o listener chama `salvarPermissoes` (`permissoes-salvar`, `app.js` L1296).
3. `salvarPermissoes` (`app.js` L1254) lê as marcas **antes** de conferir a permissão, porque `exigir` redesenha a aba com o que está gravado (`marcadas`, `app.js` L1256; `exigir`, `app.js` L1261).
4. O sistema valida a configuração (`validarPermissoes`, `app.js` L1262): só ids configuráveis, em ordem canônica, sem repetição.
5. O sistema relê o acesso (`acessoAtual`, `app.js` L1267), troca `acesso.permissoes` (`acesso.permissoes`, `app.js` L1269) e grava com "Permissões salvas." (`salvarAcesso`, `app.js` L1270).
6. O sistema redesenha a tela (`render`, `app.js` L1270), e `aplicarPermissoes` (`app.js` L1015, chamada por `salvarAcesso`) mostra ou esconde os botões desta aba conforme as novas permissões do usuário atual.

**Fluxos alternativos / de exceção**

- A1. Configuração inválida (dados alterados por fora): toast "Permissões inválidas." (`notify`, `app.js` L1264).
- A2. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO`; a matriz volta ao que está gravado (`assinaturaMatriz`, `app.js` L1006).
- A3. Sem permissão: a seção "Permissões por perfil" não aparece (`painel-permissoes`, `app.js` L945); se a ação for disparada, `exigir` mostra o toast de falta de permissão (`semPermissao`, `app.js` L132).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`, `app.js` L437).

**Pós-condições:** as permissões de Gestor e Operador foram gravadas. Nenhuma sessão é derrubada: o efeito vale na **próxima ação** de cada usuário, porque `exigir` relê a configuração a cada ação, e as outras abas atualizam os botões pelo evento `storage` (`storage`, `app.js` L1347).

**Regras de negócio:** R34.

**Rastreabilidade:** `salvarPermissoes` (`app.js` L1254), `renderPerfil` (`app.js` L935), `exigir` (`app.js` L436), `validarPermissoes` (`regras.js` L704), `temPermissao` (`regras.js` L650); HTML em `painel-permissoes` (`index.html` L116).

**Defeitos:** nenhum conhecido.

## 5. Diagrama de sequência — Registrar movimentação (UC-07)

```mermaid
sequenceDiagram
  actor U as Pessoa com movimentar
  participant UI as index.html
  participant JS as app.js
  participant LS as localStorage
  U->>UI: Clica em Registrar movimentação (move-btn)
  UI->>JS: openMovement()
  JS->>JS: exigir('movimentar')
  alt sem permissão ou sessão
    JS-->>U: toast de permissão ou recarga para o login
  else sem produtos
    JS-->>U: toast "Cadastre um produto antes de movimentar."
  else com produtos
    JS->>UI: reset, preenche move-product, prévia do saldo, showModal()
    UI-->>U: Exibe o diálogo
    U->>UI: Escolhe produto, tipo, quantidade e envia
    UI->>JS: saveMovement(event)
    JS->>JS: preventDefault() e exigirOuFechar('movimentar')
    JS->>LS: syncFromStorage() relê o estoque
    JS->>JS: aplicarMovimentacao(p, type, quantity)
    alt quantidade inválida ou saída acima do saldo
      JS-->>U: erro sob o campo Quantidade, diálogo aberto
    else produto ou tipo inválido
      JS-->>U: toast com a mensagem da regra
    else válida
      JS->>JS: p.stock = result.estoque e push do movimento com produtoId
      JS->>LS: persist() - setItem(stocklab.demo.v15)
      JS->>UI: render() e close() do diálogo
      JS-->>U: toast "Movimentação registrada com sucesso."
    end
  end
```

Leitura do diagrama: os ramos de erro encerram a função com `return`, sem gravar e com o diálogo aberto. O ramo válido soma (entrada) ou subtrai (saída) o saldo e grava o movimento com o `produtoId`. Na falha de gravação, `persist` avisa, mas `saveMovement` não checa o retorno (`persist()`, `app.js` L915), e o toast de sucesso o substitui.

## 6. Diagrama de sequência — Excluir produto (UC-06)

```mermaid
sequenceDiagram
  actor U as Pessoa com produto_excluir
  participant UI as index.html
  participant JS as app.js
  participant LS as localStorage
  U->>UI: Clica em Excluir na linha do produto
  UI->>JS: removeProduct(id)
  JS->>JS: exigir('produto_excluir')
  JS->>LS: syncFromStorage()
  JS->>UI: abre remove-dialog (descrição, aviso se há movimentações), foco em Cancelar
  alt Cancelar, ✕ ou Esc
    U->>UI: fecha o diálogo
    UI->>JS: evento close - restoreRemoveFocus
  else Confirma
    U->>UI: Clica em Excluir produto ou Excluir mesmo assim
    UI->>JS: confirmRemoveProduct()
    JS->>JS: exigirOuFechar('produto_excluir')
    JS->>LS: syncFromStorage()
    alt produto não existe mais
      JS->>UI: alerta "Produto não encontrado" e botão Fechar (nada gravado)
    else existe
      JS->>LS: persist()
      alt gravou
        JS->>UI: render(), fecha o diálogo
        JS-->>U: toast "Produto excluído."
      else falhou
        JS->>JS: rollback de data.products
        JS->>UI: render(), fecha o diálogo (só o toast de erro de persist)
      end
    end
  end
```

## 6a. Diagrama de sequência — Entrar no sistema (UC-13)

```mermaid
sequenceDiagram
  actor U as Usuário
  participant T as Tela de entrada
  participant JS as app.js
  participant SS as sessionStorage
  participant LS as localStorage
  participant W as Web Crypto
  U->>T: usuário e senha, clica em Entrar
  T->>JS: entrarComSenha(event)
  JS->>SS: lerTentativas (liberarEm)
  alt ainda dentro da espera
    JS-->>U: Muitas tentativas seguidas. Aguarde N s e tente de novo.
  else liberado
    JS->>LS: lerAcesso()
    JS->>W: PBKDF2 (usuário real ou CREDENCIAL_FICTICIA)
    W-->>JS: hash derivado
    alt confere e usuário ativo
      JS->>SS: remove tentativas e grava a sessão
      JS->>LS: sessaoValida() relê sessão e acesso
      JS->>T: iniciarPainel(s, true)
      JS-->>U: painel com foco no título
    else usuário inexistente, inativo ou senha errada
      JS->>SS: grava falhas e liberarEm (atrasoLogin)
      JS-->>U: Usuário ou senha inválidos.
    end
  end
```

## 7. Diagrama de estados dos diálogos

Vale para `product-dialog` (UC-04, UC-05), `remove-dialog` (UC-06), `movement-dialog` (UC-07) e `senha-usuario-dialog` (UC-18).

```mermaid
stateDiagram-v2
  [*] --> Fechado
  state "Aberto" as Aberto
  Fechado --> Aberto: "showModal depois de exigir a permissão"
  Aberto --> Aberto: "submit inválido ou erro no campo"
  Aberto --> Fechado: "submit válido"
  Aberto --> Fechado: "Cancelar, X, Fechar ou Esc"
  Aberto --> Fechado: "permissão perdida ou sessão encerrada"
```

Notas:

- "submit inválido" cobre a validação do JS: erros por campo (campos do produto em `mostrarErrosProduto`, `app.js` L658; quantidade em `marcarInvalido`, `app.js` L989; senha da redefinição em `marcarInvalido`, `app.js` L1224) e o toast "Revise os campos do produto." (`notify`, `app.js` L667). Os formulários têm `novalidate`, de modo que o navegador não bloqueia o envio.
- Os formulários de produto, movimentação e senha usam `method="dialog"` (`product-form`, `index.html` L126; `movement-form`, `index.html` L168; `senha-usuario-form`, `index.html` L207), mas `event.preventDefault()` (`app.js` L720 e `app.js` L891, nas funções `saveProduct` e `saveMovement`) impede o fechamento automático: o diálogo só fecha pelo `close()` do JS em caso de sucesso. O diálogo de exclusão não é um formulário: fecha, em `confirmRemoveProduct`, pelo `close()` (`app.js` L838).
- Esc fecha o `<dialog>` nativamente (comportamento do navegador, não do `app.js`).
- Um diálogo aberto fecha sozinho quando a pessoa perde a permissão correspondente (`close`, `app.js` L486, em `aplicarPermissoes`) ou quando `exigirOuFechar` nega a ação (`close`, `app.js` L450).

## 8. Rastreabilidade final

| UC | Funções | Linhas (app.js) | Permissão | Regras | Defeitos | Cartão ou issue |
|---|---|---|---|---|---|---|
| UC-01 Consultar painel | `iniciarPainel`, `desenharPainel`, `comProtecao`, `linhaMovimentoPainel` | `iniciarPainel` (`app.js` L1395), `desenharPainel` (`app.js` L570), `comProtecao` (`app.js` L595), `linhaMovimentoPainel` (`app.js` L543) | só sessão válida | R02, R03, R09, R20, R21, R22, R23, R28 | D3 (corrigido), D7 (parcial), D13 | #2, #23, #29 |
| UC-02 Navegar entre seções | `tab`, `renderPerfil` | `tab` (`app.js` L526), `TITULOS_ABAS` (`app.js` L499), `renderPerfil` (`app.js` L935) | só sessão válida | R25 | D11 (corrigido) | #29 |
| UC-03 Buscar e filtrar produtos | `filtered`, `renderProducts`, `filtrarProdutos` | `filtered` (`app.js` L609), `renderProducts` (`app.js` L615) | só sessão válida | R20, R24, R25, R28 | D9 (corrigido), D14 | - |
| UC-04 Cadastrar produto | `openProduct`, `saveProduct` | `openProduct` (`app.js` L698), `saveProduct` (`app.js` L719) | `produto_editar` | R05, R06, R07, R08, R09, R10, R34 | D8 e D10 (corrigidos) | #5, #23 (cartão 21) |
| UC-05 Editar produto | `openProduct`, `saveProduct` | `openProduct` (`app.js` L698), `saveProduct` (`app.js` L719) | `produto_editar` | R05, R06, R07, R08, R09, R11, R18, R34 | D2, D6 e D8 (corrigidos) | #3, #23 (cartão 21) |
| UC-06 Excluir produto | `removeProduct`, `confirmRemoveProduct`, `restoreRemoveFocus` | `removeProduct` (`app.js` L793), `confirmRemoveProduct` (`app.js` L821), `restoreRemoveFocus` (`app.js` L843) | `produto_excluir` | R12, R18, R34 | D4 e D5 (corrigidos) | #4, #5 |
| UC-07 Registrar movimentação | `openMovement`, `saveMovement`, `updateMovementBalance` | `openMovement` (`app.js` L853), `saveMovement` (`app.js` L890), `updateMovementBalance` (`app.js` L873) | `movimentar` | R10, R13, R14, R15, R16, R17, R18, R19, R34 | D1 e D5 (corrigidos), D7 (parcial) | #1, #5, #29 |
| UC-08 Consultar histórico | `renderMovements`, `linhaMovimentoTabela`, `produtoDaMovimentacao` | `renderMovements` (`app.js` L638), `linhaMovimentoTabela` (`app.js` L552) | só sessão válida | R18, R19, R28 | D5 (corrigido), D7 (parcial) | #5, #29 |
| UC-09 Exportar CSV | `exportCsv`, `filtered`, `montarCsvProdutos` | `exportCsv` (`app.js` L920), `filtered` (`app.js` L609) | `exportar` | R25, R26, R34 | D9 e D12 (corrigidos) | - |
| UC-10 Restaurar dados | listener de `reset-btn`, `initialData` | `reset-btn` (`app.js` L1360), `initialData` (`app.js` L133) | `restaurar` | R01, R27, R34 | - | #30 |
| UC-11 Cancelar ou fechar diálogo | listener de `data-close`, `restoreRemoveFocus` | `dataset.close` (`app.js` L1316), `restoreRemoveFocus` (`app.js` L843) | só sessão válida | - | - | - |
| UC-12 Persistir dados | `persist`, `carregar`, `aplicarCarga` | `persist` (`app.js` L304), `carregar` (`app.js` L267), `aplicarCarga` (`app.js` L1380) | incluído nos demais | R01, R02, R03, R04 | D5 (corrigido) | #5 |
| UC-13 Entrar no sistema | `entrarComSenha`, `senhaConfere`, `lerTentativas` | `entrarComSenha` (`app.js` L1495), `senhaConfere` (`app.js` L363), `lerTentativas` (`app.js` L1482) | nenhuma | R30, R31, R33 | - | #30 |
| UC-14 Primeiro acesso | `criarAdministrador`, `novaCredencial`, `gravarAcesso` | `criarAdministrador` (`app.js` L1551), `novaCredencial` (`app.js` L341), `gravarAcesso` (`app.js` L385) | nenhuma (só sem usuários) | R32, R36 | - | #30 |
| UC-15 Sair | `encerrarSessao` | `encerrarSessao` (`app.js` L453), `logout-btn` (`app.js` L1377) | só sessão válida | R33 | - | #30 |
| UC-16 Alterar o nome de exibição | `salvarNome`, `salvarAcesso` | `salvarNome` (`app.js` L1019), `salvarAcesso` (`app.js` L1004) | só sessão válida | R36 | - | #30 |
| UC-17 Trocar a própria senha | `trocarSenha`, `comTrava` | `trocarSenha` (`app.js` L1040), `comTrava` (`app.js` L971) | só sessão válida | R33, R36 | - | #30 |
| UC-18 Gerenciar usuários | `criarUsuario`, `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha` | `criarUsuario` (`app.js` L1093), `mudarPerfil` (`app.js` L1157), `alternarAtivo` (`app.js` L1175), `abrirRedefinirSenha` (`app.js` L1194), `redefinirSenha` (`app.js` L1213) | `gerenciar_usuarios` | R33, R34, R35, R36 | - | #30 |
| UC-19 Configurar permissões por perfil | `salvarPermissoes`, `validarPermissoes` | `salvarPermissoes` (`app.js` L1254) | `gerenciar_usuarios` | R34 | - | #30 |

Observação: D13 (dados de demonstração inconsistentes, `initialData`, `app.js` L133) e D14 (foco da busca sem indicador e variáveis CSS sem uso, `styles.css` `.searchbox input` e `:root`) não pertencem a um caso de uso específico; ver [app-js.md](app-js.md) e [css.md](css.md).
