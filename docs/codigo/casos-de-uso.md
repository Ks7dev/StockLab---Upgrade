# Casos de uso do StockLab

Versão documentada: StockLab v1.5 na `develop` de 2026-12-07 (front integrado à API desde os cartões 15 e 31; revisado até o cartão 20): `app.js` 3585 linhas, `api.js` 132, `regras.js` 2018, `index.html` 536, `styles.css` 2405 e o servidor em `server/`. Os passos citam funções e constantes, não números de linha; números de linha só aparecem em referências da v1.4, marcadas com "(v1.4)".

[Voltar ao README](README.md)

## 1. Escopo

Este documento descreve os casos de uso **como estão implementados na develop com o front integrado à API (cartões 15 e 31)**, não como deveriam ser: UC-01 a UC-20. Cada passo cita a função do código no formato `` `função` ``. Onde o comportamento atual diverge do esperado, há uma caixa de defeito com o identificador (D1 a D14) e, quando existe, o cartão do plano v1.5 (`docs/plano-v1.5.md`). As regras citadas vão de R01 a R36.

> [!NOTE]
> **Como o estoque chega à tela (cartão 15).** Produtos e movimentações ficam no servidor (`server/data/dados.js`) e a tela os lê e altera pela API (`api.js`); ela **não** grava mais o estoque no navegador. A página só funciona aberta pelo servidor (`npm start`, <http://127.0.0.1:3000>). Login, perfis, permissões e sessão continuam locais (`localStorage` e `sessionStorage`), e a API não tem autenticação. Menções ao `localStorage` do estoque, a `persist`, `syncFromStorage` e ao evento `storage` do estoque aparecem aqui só como histórico "até a v1.5".

Documentos relacionados: regras em [regras-de-negocio.md](regras-de-negocio.md); funções em [app-js.md](app-js.md); login, sessão e permissões em [acesso-e-perfis.md](acesso-e-perfis.md); estrutura dos dados em [modelo-de-dados.md](modelo-de-dados.md); elementos de tela em [interface-html.md](interface-html.md).

Convenções dos casos de uso:

- "Toast" é a mensagem de `#toast`, escrita por `notify` e visível por `3500` ms nos avisos de sucesso (`AVISOS`, em `notify`).
- `data` é a cópia do estoque que a tela mantém em memória: `products` e `movements`, lidos do servidor por `carregarDados` (`GET /api/produtos` e `GET /api/movimentacoes`) e relidos depois de cada alteração (`releituraAposAlteracao`). Os contadores de id (`proximoIdProduto`, `proximoIdMovimentacao`) ficam só no servidor.
- **"Carregando..."**: durante cada envio ao servidor (`enviar`), o botão fica desabilitado e o diálogo mostra "Carregando..." (`product-carregando`, `movement-carregando`, `remove-carregando`, `importar-carregando`, `restaurar-carregando`); a carga inicial usa `#carregando`. Um segundo envio igual é ignorado enquanto o primeiro não termina (`emTrabalho`).
- **Servidor indisponível:** se a requisição não obtém resposta, a faixa `#server-alert` ("Servidor indisponível" + orientação para rodar `npm start`) fica visível até uma chamada dar certo ou "Tentar novamente" (`server-retry-btn`, que repete `carregarInicial`); a alteração em curso mostra o toast "Servidor indisponível. Nada foi salvo." (`NADA_SALVO`). Respostas de erro da API (400, 404, 409, 422, 500) provam que o servidor está no ar e apagam a faixa.
- **Erro sob o campo:** a API devolve o campo do problema (`campo`, ou a lista `erros`) e a tela o mostra sob o campo do formulário (`mostrarErrosProduto`, `mostrarErroMovimentacao`), sem fechar o diálogo.
- **Pré-condição comum:** toda ação do painel (UC-01 a UC-12 e UC-15 a UC-19) exige **sessão válida** (UC-13). A sessão é relida do armazenamento a cada ação protegida (`sessaoOuEncerrar`). As ações que usam o estoque também precisam do servidor: sem dados carregados (`carregado` falso), os botões "Novo produto", "Registrar movimentação", "Restaurar dados" e "Exportar CSV" ficam desabilitados (`atualizarBotoesDeDados`).
- **Permissão:** as ações que alteram dados ou exportam exigem uma permissão, conferida por `exigir` ou, a partir de um diálogo, por `exigirOuFechar`. Sem a permissão, o botão nem aparece (`aplicarPermissoes`, e `renderProducts`) e, se a ação for disparada mesmo assim, o toast é `Seu perfil não tem permissão para ...` (`semPermissao`), com o texto de cada permissão em `ACOES`.
- **Sessão encerrada em outra aba:** quando a sessão deixa de valer (a senha do usuário foi trocada ou redefinida, o usuário foi desativado ou o acesso foi apagado), a próxima ação protegida chama `encerrarSessao` por `sessaoOuEncerrar`: a página recarrega para a tela de entrada com o aviso `AVISO_SESSAO_ENCERRADA`. O listener `storage` (que hoje só olha a chave do acesso, `KEY_ACESSO`) faz a mesma verificação sem esperar uma ação.

## 2. Atores

| Ator | Tipo | Base no código |
|---|---|---|
| Administrador | primário | perfil `administrador` em `PERFIS`; todas as permissões, fixas |
| Gestor | primário | perfil `gestor` em `PERFIS`; permissões configuráveis |
| Operador | primário | perfil `operador` em `PERFIS`; permissões configuráveis |
| Pessoa sem conta | primário, só no UC-14 | aparece quando o navegador não tem usuários (os estados `vazio` e `corrompido` de `lerAcesso`) |
| Servidor | secundário (sistema externo) | API Express em `server/` (`/api/produtos`, `/api/movimentacoes`, `/api/resumo`, `/api/dados/restaurar`, `/api/dados/importar`); guarda o estoque em `server/data/dados.js` e aplica as regras de `regras.js` (UC-01, UC-04 a UC-10, UC-12 e UC-20) |
| Navegador | secundário (sistema externo) | `localStorage` com `stocklab.acesso.v15` (`KEY_ACESSO`); `sessionStorage` por aba (`KEY_SESSAO`); Web Crypto (`derivarHash`); e as chaves antigas do estoque `stocklab.demo.v15` e `stocklab.demo.v14`, só lidas para a importação (UC-20) |

O que cada perfil pode fazer **vem das permissões**, não de uma herança fixa entre perfis. O Administrador tem todas, fixas; a matriz padrão (`PERMISSOES_PADRAO`) dá ao Gestor `movimentar`, `produto_editar`, `produto_excluir` e `exportar`, e ao Operador só `movimentar`. O Administrador pode mudar a matriz do Gestor e do Operador (UC-19); `gerenciar_usuarios` é exclusiva e fixa do Administrador (`PERMISSOES_CONFIGURAVEIS`). O avatar e o nome na barra mostram quem está na sessão (`aplicarPermissoes`).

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
| UC-12 Manter os dados no servidor | incluído nos demais | não se aplica |
| UC-13 Entrar no sistema | nenhuma (há usuários cadastrados) | todos |
| UC-14 Primeiro acesso: criar o administrador | nenhuma (só sem usuários) | Pessoa sem conta |
| UC-15 Sair | só sessão válida | todos |
| UC-16 Alterar o nome de exibição | só sessão válida | todos |
| UC-17 Trocar a própria senha | só sessão válida | todos |
| UC-18 Gerenciar usuários | `gerenciar_usuarios` | só Administrador (fixa) |
| UC-19 Configurar permissões por perfil | `gerenciar_usuarios` | só Administrador (fixa) |
| UC-20 Importar ou descartar os dados antigos do navegador | `restaurar` | Administrador |

Gestor e Operador são configuráveis em UC-19: a coluna "por padrão" vale até o Administrador mudar a matriz.

## 3. Diagrama de casos de uso

O Mermaid não possui sintaxe nativa de diagrama de casos de uso; por isso usa-se `flowchart LR`. As associações do diagrama mostram o **padrão** de cada perfil.

```mermaid
flowchart LR
  AD["Ator: Administrador"]
  GE["Ator: Gestor"]
  OP["Ator: Operador"]
  PS["Ator: Pessoa sem conta"]
  NAV["Ator secundário: Navegador - localStorage do acesso, sessionStorage e Web Crypto"]
  SRV["Ator secundário: Servidor - API e dados.js"]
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
    UC12(("UC-12 Manter os dados no servidor"))
    UC13(("UC-13 Entrar no sistema"))
    UC14(("UC-14 Primeiro acesso"))
    UC15(("UC-15 Sair"))
    UC16(("UC-16 Alterar o nome de exibição"))
    UC17(("UC-17 Trocar a própria senha"))
    UC18(("UC-18 Gerenciar usuários"))
    UC19(("UC-19 Configurar permissões por perfil"))
    UC20(("UC-20 Importar ou descartar dados antigos do navegador"))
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
  AD --- UC20
  PS --- UC14
  UC04 -.->|"include"| UC12
  UC05 -.->|"include"| UC12
  UC06 -.->|"include"| UC12
  UC07 -.->|"include"| UC12
  UC10 -.->|"include"| UC12
  UC20 -.->|"include"| UC12
  UC11 -.->|"extend"| UC04
  UC11 -.->|"extend"| UC05
  UC11 -.->|"extend"| UC06
  UC11 -.->|"extend"| UC07
  UC11 -.->|"extend"| UC18
  UC14 -.->|"extend"| UC13
  UC12 --- SRV
  UC20 --- SRV
  UC20 --- NAV
  UC13 --- NAV
  UC14 --- NAV
```

Legenda:

- Elipse (círculo duplo): caso de uso. Retângulo: ator.
- Linha cheia sem seta: associação ator - caso de uso. As ligações de Gestor e Operador mostram a matriz padrão; o Administrador, com todas as permissões, está ligado a tudo menos ao UC-14 (que só existe sem usuários).
- Linha tracejada com rótulo `include`: o caso de origem sempre executa o UC-12 (origem aponta para o incluído). O UC-12 trata o **estoque** (a gravação no servidor); os dados de acesso (usuários, permissões e sessão) são gravados nos próprios UC-13 a UC-19.
- Linha tracejada com rótulo `extend`: o UC-11 estende os diálogos de UC-04, UC-05, UC-06, UC-07 e UC-18 quando a pessoa desiste; o UC-14 estende o UC-13 quando não há usuários cadastrados. Na notação UML a seta de `extend` aponta do estendido para o estendido-base; aqui o desenho segue o modelo do projeto (origem UC-11 ou UC-14, destino o caso estendido).
- O Navegador participa dos UC-13 a UC-19 (`sessionStorage` e `localStorage` do acesso) e do UC-20 (chaves antigas do estoque); o Servidor participa de todos os casos que lêem ou alteram o estoque (UC-01, UC-04 a UC-10 e UC-20); só as ligações principais estão desenhadas.

### 3.1 Matriz Ator x Caso de uso

X = sempre (basta a sessão válida, ou a permissão fixa do Administrador), P+ = por permissão, que o perfil tem por padrão, P- = por permissão, que o perfil **não** tem por padrão (o Administrador pode concedê-la em UC-19), - = nunca.

| Caso de uso | Administrador | Gestor | Operador | Pessoa sem conta | Navegador | Servidor |
|---|---|---|---|---|---|---|
| UC-01 Consultar painel | X | X | X | - | - | X |
| UC-02 Navegar entre seções | X | X | X | - | - | - |
| UC-03 Buscar e filtrar produtos | X | X | X | - | - | - |
| UC-04 Cadastrar produto | X | P+ | P- | - | - | X |
| UC-05 Editar produto | X | P+ | P- | - | - | X |
| UC-06 Excluir produto | X | P+ | P- | - | - | X |
| UC-07 Registrar movimentação | X | P+ | P+ | - | - | X |
| UC-08 Consultar histórico | X | X | X | - | - | X |
| UC-09 Exportar CSV | X | P+ | P- | - | - | - |
| UC-10 Restaurar dados de demonstração | X | P- | P- | - | - | X |
| UC-11 Cancelar ou fechar diálogo | X | X | X | - | - | - |
| UC-12 Manter os dados no servidor | - | - | - | - | - | X |
| UC-13 Entrar no sistema | X | X | X | - | X | - |
| UC-14 Primeiro acesso | - | - | - | X | X | - |
| UC-15 Sair | X | X | X | - | - | - |
| UC-16 Alterar o nome de exibição | X | X | X | - | - | - |
| UC-17 Trocar a própria senha | X | X | X | - | - | - |
| UC-18 Gerenciar usuários | X | - | - | - | - | - |
| UC-19 Configurar permissões por perfil | X | - | - | - | - | - |
| UC-20 Importar ou descartar dados antigos do navegador | X | P- | P- | - | X | X |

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

Os casos de uso UC-10 a UC-20 não têm defeito aberto. D13 e D14 não pertencem a um fluxo específico; ver [app-js.md](app-js.md) e [css.md](css.md).

## 4. Especificação dos casos de uso

### UC-01 — Consultar painel (Visão geral)

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** ver indicadores do estoque, alertas de reposição e as últimas movimentações.
- **Gatilho:** abertura da página com sessão válida, ou o fim do login (UC-13), ou clique em "Visão geral" (`navegacao__link`).
- **Pré-condição:** sessão válida (UC-13). Na carga, a aba `inicio` é a única sem a classe `oculto` (`tab-inicio`; as outras seções têm `oculto`, de `tab-produtos` a `tab-perfil`).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. Ao abrir a página, `sessaoValida` devolve a sessão e o script chama `iniciarPainel`; depois do login, `entrarComSenha` a chama com `iniciarPainel(s, true)`.
2. Na primeira vez, `iniciarPainel` liga os eventos (`ligarEventosPainel`) e chama `carregarInicial`: o sistema mostra "Carregando..." (`#carregando`), pede ao servidor os produtos e as movimentações (`carregarDados`: `GET /api/produtos` e `GET /api/movimentacoes`, por `chamarApi`) e guarda o resultado em `data`. Só com as duas leituras certas `data` é trocado.
3. Sem esperar a resposta, `iniciarPainel` aplica as permissões (`aplicarPermissoes`) e desenha a tela ainda sem dados (`render`). Quando a carga termina, `carregarInicial` esconde o "Carregando...", habilita os botões que dependem dos dados (`atualizarBotoesDeDados`), confere se há dados antigos no navegador (`lerDadosAntigos`, UC-20) e desenha a tela de novo (`render`).
4. `render` chama `comProtecao(desenharPainel)`, que executa `desenharPainel`.
5. Antes das métricas, `desenharPainel` chama `atualizarAvisoSku`, que mostra ou esconde o aviso de SKU repetido (A8). O sistema escreve o total de produtos em `#metric-products` e a soma dos saldos em `#metric-units`, a partir de `totaisDoPainel`.
6. O sistema escreve a soma de `price × stock` em `#metric-value`, formatada em BRL (`calcularValorEmEstoque`).
7. O sistema conta os produtos em alerta em `#metric-alerts` (`produtosEmAlertaComMinimo`) e os lista em `#low-stock-list`, do menor para o maior saldo, com nome, SKU, categoria e "N unidade(s)" (`low-stock-list`).
8. O sistema lista em `#recent-movements` as 4 movimentações mais recentes (`ultimasMovimentacoes` com `RECENTES_NO_PAINEL`), cada uma desenhada por `linhaMovimentoPainel`: seta, produto, tipo, dia e quantidade com sinal.
9. O sistema também redesenha a tabela de produtos (`renderProducts`) e o histórico (`renderMovements`), embora estejam em abas ocultas.
10. A pessoa clica em "Ver todas →" para abrir a aba de movimentações (`data-open-tab`; listener `data-open-tab`) (ver UC-02).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto em alerta: mostra "Nenhum produto em atenção neste momento." (`estado-vazio`).
- A2. Nenhuma movimentação: mostra "Ainda não há movimentações registradas." (`estado-vazio`).
- A3. **Servidor indisponível ou falha na carga:** se `carregarDados` falha, `carregarInicial` chama `mostrarFalhaDeCarga`: a faixa `#server-alert` mostra "Servidor indisponível" com a orientação de rodar `npm start` e abrir <http://127.0.0.1:3000> (ou, para outro erro, "Não foi possível carregar os dados" com a mensagem da API); o painel fica sem dados (zeros e listas vazias), os botões de dados ficam desabilitados e "Tentar novamente" (`server-retry-btn`) repete a carga. A faixa some quando uma chamada dá certo. O `dados.js` ilegível não chega aqui: o servidor nem sobe (UC-12).
- A3a. Primeira execução sem dados: o servidor cria o `dados.js` com os dados de exemplo (`dadosExemplo`) e a tela os exibe, sem aviso (UC-12).
- A4. Movimentação cujo produto foi excluído (ou migrada sem vínculo): o nome é substituído pelo chip neutro "Produto removido" (ou "Produto não identificado") e a linha de detalhe mostra "id N" (ou "nome registrado: <nome>") (`item-lista__detalhe-removido`). O nome de um produto existente é sempre o atual, achado pelo id.
- A5. Erro ao desenhar (por exemplo, um elemento ausente): `comProtecao` registra o erro e mostra `AVISO_FALHA_TELA` em vez de deixar a tela pela metade.
- A6. Sem permissão: não se aplica (só sessão válida).
- A7. Sessão encerrada em outra aba: o evento `storage` (da chave do acesso) chama `sessaoOuEncerrar` e, se a sessão não vale mais, a página recarrega para o login com o aviso.
- A9. Dados alterados em outro navegador: ao voltar para a aba (`visibilitychange`), `atualizarEmSegundoPlano` relê o servidor e redesenha (não roda se há uma requisição em curso). Falhas dessa releitura são silenciosas.
- A10. Dados antigos no navegador: com a permissão `restaurar`, a faixa `#migracao-alert` oferece importá-los ou descartá-los (UC-20).
- A8. Dados antigos com SKU repetido: `atualizarAvisoSku` mostra em `#sku-alert` "Há produtos com o mesmo SKU: <SKU> (<quantidade>), .... Edite um deles para corrigir.", a partir de `skusDuplicados`. Só informa: nada é apagado nem recusado na carga. O aviso some quando os SKUs deixam de se repetir (por exemplo, depois de editar um dos produtos).

**Pós-condições:** nenhuma alteração no estoque do servidor: o painel só lê. `data` passa a refletir o servidor. Tela atualizada. A tela não grava nada no navegador ao carregar.

**Regras de negócio:** R01, R02, R03, R09 (aviso de SKU repetido), R20, R21, R22, R23, R28 (ver [regras-de-negocio.md](regras-de-negocio.md)).

**Rastreabilidade:** `iniciarPainel`, `carregarInicial`, `carregarDados`, `chamarApi`, `mostrarFalhaDeCarga`, `atualizarEmSegundoPlano`, `atualizarAvisoSku`, `desenharPainel`, `comProtecao`, `linhaMovimentoPainel`, `money`, `number`, `escape`.

Valores com os dados de demonstração (`dadosExemplo`, em `server/src/dados-exemplo.js`): 8 produtos, 61 unidades, "Valor em estoque" R$ 25.072,00 e, sem consumo recente (mínimo padrão 5), 4 produtos em alerta (Webcam Full HD 0, Monitor LED 24 com 2, Mouse sem fio Pro com 3, Caderno executivo A5 com 4). O painel, porém, usa o estoque mínimo de cada produto (`produtosEmAlertaComMinimo`, cartão 11), que depende da data: com a demonstração são 4 alertas na maior parte do tempo e 3 entre 2026-11-25 e 2026-12-17 (o resultado exato vem de `calcularEstoqueMinimo` com a data de hoje).

> [!NOTE]
> **Parcialmente corrigido — D7.** O tipo inválido não entra mais (R19), mas uma movimentação gravada sem o campo `type` (aceita na leitura do `dados.js`) aparece aqui como "Entrada" (`m.type === 'saida'`) e no histórico como "Saída" (UC-08). Ver [regras-de-negocio.md](regras-de-negocio.md).

> [!NOTE]
> **Comportamento atual — D13: dados de demonstração inconsistentes.** Os estoques de exemplo não derivam das movimentações de exemplo: "Monitor LED 24" tem estoque 2 e uma saída de 1, e "Caneta gel azul" tem estoque 28 e uma entrada de 12 (`dadosExemplo`). Efeito apenas informativo.

### UC-02 — Navegar entre seções

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** alternar entre Visão geral, Produtos, Movimentações, Sobre o sistema e Configurações.
- **Gatilho:** clique em um botão `.navegacao__link` ou em "Ver todas →" (`data-open-tab`).
- **Pré-condição:** sessão válida (UC-13) e painel iniciado.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em um item do menu lateral (`navegacao__link`).
2. O listener chama `tab(b.dataset.tab)`; para "Ver todas →", o listener chama `tab(b.dataset.openTab)`.
3. `tab` ignora um nome que não esteja em `TITULOS_ABAS` (`hasOwnProperty`).
4. O sistema marca como `navegacao__link--ativo` só o `.navegacao__link` da aba (`classList.toggle`).
5. O sistema esconde (classe `oculto`) todos os `.aba` exceto `tab-<nome>` (`tab-${name}`).
6. O sistema lê `TITULOS_ABAS` e atualiza `#crumb`, `#page-title` e `#page-description`.
7. Na aba Configurações, o sistema chama `renderPerfil`, que mostra os painéis de usuários e de permissões só a quem tem `gerenciar_usuarios` (`pode`).
8. O sistema chama `render`, recalculando métricas e tabelas.

**Fluxos alternativos / de exceção**

- A1. Nome de aba desconhecido: `tab` retorna sem nenhum efeito (D11 corrigido, `hasOwnProperty`). Com o HTML atual os cinco valores de `data-tab` e o `data-open-tab` são válidos.
- A2. Sem permissão: não se aplica; a aba Perfil existe para todos, mas só o Administrador vê os painéis de usuários e de permissões.
- A3. Sessão encerrada em outra aba: tratada pelo listener `storage`, como no UC-01.

**Pós-condições:** aba escolhida visível; `data` e armazenamento inalterados. Os filtros de busca e categoria são preservados (os campos não são limpos). Diálogos abertos não são afetados.

**Regras de negócio:** R25 (filtros preservados entre abas: `render` chama `renderProducts`, que relê os filtros).

**Rastreabilidade:** `tab`, `TITULOS_ABAS`, listeners `tab(b.dataset.tab)` e `tab(b.dataset.openTab)`.

> [!NOTE]
> **Corrigido na v1.5 (issue #29) — D11.** `tab` agora ignora um nome desconhecido sem efeito colateral (`hasOwnProperty`). Antes, a desestruturação do objeto de títulos lançava `TypeError` depois de as classes terem mudado (v1.4).

### UC-03 — Buscar e filtrar produtos

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** reduzir a tabela de produtos por texto e/ou categoria.
- **Gatilho:** digitar em `#search-input` ("Buscar produto ou código", `index.html`) ou mudar `#category-filter`.
- **Pré-condição:** sessão válida e aba "Produtos" visível (os controles `search-input` e `category-filter` estão em `index.html`, no cabeçalho da aba).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa digita no campo de busca; o evento `input` de `search-input` chama `comProtecao(renderProducts)`.
2. `renderProducts` chama `filtered`, que lê o texto de `search-input` e a categoria de `category-filter`.
3. `filtered` delega a `filtrarProdutos`: categoria igual (se escolhida) E texto contido no nome, no SKU ou na categoria, sem diferenciar maiúsculas, acentos nem espaços nas pontas (`normalizarTexto`, cartão 23).
4. O sistema atualiza `#table-summary` com "Exibindo X de Y produto(s)" (`table-summary`).
5. O sistema reescreve `#product-table` (`product-table`) com nome, SKU, categoria, preço, estoque, selo de situação (`obterSituacao`) e, conforme a permissão, os botões "Editar" (`pode('produto_editar')`) e "Excluir" (`pode('produto_excluir')`).
6. Ao trocar a categoria, o evento `change` repete os passos 2 a 5 (`category-filter`).

**Fluxos alternativos / de exceção**

- A1. Nenhum resultado: linha única com `colspan="6"`: "Nenhum produto encontrado para '<termo>'." (termo escapado) quando há busca, ou "Nenhum produto encontrado." quando só o select de categoria filtra (`renderProducts`).
- A2. Texto vazio ou só espaços: não filtra por texto (`busca`).
- A3. Sem permissão de edição ou de exclusão: a coluna Ações mostra "—" no lugar dos botões (`celula-discreta`).
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** apenas a tabela de produtos e o resumo mudam. As métricas e os alertas do painel não usam os filtros. Os filtros não são gravados.

**Regras de negócio:** R20, R24, R25, R28.

**Rastreabilidade:** `filtered`, `renderProducts`, `obterSituacao`, `filtrarProdutos`; listeners de `search-input` e `category-filter`; HTML em `search-input`.

> [!NOTE]
> **Corrigido no cartão 23 (issue #25) — D9.** `filtrarProdutos` normaliza o termo e os campos com `normalizarTexto`: "notebook" encontra "Notebook Slim 14" e "inf-101" encontra o SKU "INF-101". Histórico: a busca usava `includes` sem normalização.

> [!NOTE]
> **Comportamento atual — D14: foco da busca sem indicador.** O campo de busca não mostra anel de foco (ver [css.md](css.md)).

### UC-04 — Cadastrar produto

- **Atores:** Administrador e Gestor (por padrão; Operador só se o Administrador conceder `produto_editar`).
- **Objetivo:** incluir um novo produto no catálogo.
- **Gatilho:** botão "＋ Novo produto" (`add-btn`), no cabeçalho de todas as abas.
- **Pré-condição:** sessão válida (UC-13).
- **Permissão:** `produto_editar`, conferida por `exigir` (em `openProduct`) e por `exigirOuFechar` (em `saveProduct`).

**Fluxo principal**

1. A pessoa clica em "＋ Novo produto"; o listener chama `openProduct()` sem id (`add-btn`).
2. `openProduct` confere a permissão (`exigir`), limpa o formulário (`product-form`) e o diálogo (`resetProductDialog`), define o título "Novo produto" (`product-dialog-title`), esvazia os campos, define a categoria como a primeira da lista (`CATEGORIAS[0]`, "Informática") e abre o diálogo com `showModal`; o diálogo está em `product-dialog`. As opções da categoria não estão no HTML: `preencherCategorias` as acrescenta a partir de `CATEGORIAS`.
3. A pessoa preenche nome (`maxlength=70`, `input-name`), SKU (`maxlength=20`, `input-sku`), categoria (`input-category`, um `select` com as três categorias da lista), preço (`input-price`: `type=number`, `min=0.01`, `max=1000000`, `step=0.01`) e quantidade (`input-stock`).
4. A pessoa clica em "Salvar produto" (`product-save-btn`). O formulário tem `novalidate` (`product-form`): o navegador não bloqueia o envio, quem valida é o JS.
5. O evento `submit` chama `saveProduct`, que executa `event.preventDefault()`.
6. `saveProduct` confere a permissão de novo (`exigirOuFechar`).
7. O sistema valida o produto **na tela**, para responder sem ir ao servidor (`validarProduto`; `regras.js`): nome obrigatório e até 70 caracteres; SKU obrigatório, até 20 caracteres e ainda não usado por outro produto da lista carregada (comparado sem espaços nas pontas e em maiúsculas); categoria igual a um item da lista; preço pelas regras de `validarPreco`; quantidade inteira maior ou igual a zero.
8. Com tudo válido, `enviar` trava o envio duplo, desabilita "Salvar produto" e mostra "Carregando..." (`product-carregando`); a tela envia `POST /api/produtos` com `{nome, sku, categoria, preco, estoque}` (`apiSalvarProduto`, `corpoDoProduto`).
9. O servidor valida de novo (`criarProduto`, com `validarProduto` das mesmas regras e a lista gravada), gera o id a partir de `proximoIdProduto` (e o sobe em 1), inclui o produto com os valores normalizados (nome sem espaços nas pontas, SKU em maiúsculas) e grava o `dados.js` (UC-12). Resposta 201.
10. A tela relê os produtos e as movimentações (`releituraAposAlteracao`), redesenha (`render`), fecha o diálogo (`close`) e exibe "Produto cadastrado." (`notify`).

**Fluxos alternativos / de exceção**

- A1. Sem permissão: o botão "＋ Novo produto" não aparece (`add-btn`). Se o clique for disparado mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para cadastrar ou editar produtos.` (`semPermissao`) e o diálogo não abre; se a permissão se perde com o diálogo aberto, `exigirOuFechar` o fecha (`close`).
- A2. Sessão encerrada em outra aba: `exigir` chama `sessaoOuEncerrar` e a página recarrega para o login com o aviso.
- A3. SKU repetido: o erro "SKU já cadastrado." aparece sob o campo SKU (`input-sku-error`), o campo recebe `aria-invalid` e foco, e o diálogo permanece aberto, sem enviar (`mostrarErrosProduto`). Dois SKUs que só diferem por espaços nas pontas ou por maiúsculas e minúsculas contam como repetidos. Se o SKU repetido foi cadastrado em **outro navegador** depois da última leitura, quem recusa é o servidor (409): o erro aparece sob o mesmo campo e a tela relê a lista, que passa a mostrar o outro produto (`falhaDeProduto`).
- A4. Outro campo inválido ou vazio: cada campo com erro mostra a sua mensagem sob ele (`input-name-error`, `input-sku-error`, `input-category-error`, `input-price-error` e `input-stock-error`) e o foco vai para o primeiro, na ordem do formulário; o diálogo permanece aberto. Mensagens: "Informe o nome do produto.", "O nome do produto pode ter no máximo 70 caracteres.", "Informe o SKU.", "O SKU pode ter no máximo 20 caracteres.", "Escolha uma categoria da lista.", "Informe uma quantidade inteira maior ou igual a zero." e, no preço, "Informe um preço maior que zero.", "Informe um preço de até R$ 1.000.000,00." ou "Informe o preço com no máximo 2 casas decimais.". Com erro no preço, "Salvar produto" fica desabilitado até a pessoa digitar de novo no preço (`product-save-btn`). Com erro em outro campo, também aparece o toast "Revise os campos do produto." (`notify`). Digitar num campo (ou trocar a categoria) apaga o erro daquele campo (`limparErroProduto`).
- A5. Cancelar: ver UC-11.
- A6. **Servidor indisponível:** a requisição não obtém resposta; o toast de erro é "Servidor indisponível. Nada foi salvo." (`NADA_SALVO`), a faixa `#server-alert` aparece, o diálogo continua aberto e não há mensagem de sucesso (`falhaDeProduto`).
- A7. **Erro do servidor ao gravar** (por exemplo, falha ao escrever o `dados.js`): a API responde 500 "Erro interno do servidor.", a memória do servidor não muda e a tela mostra o erro em toast (`notify(erro.mensagem, 'erro')`), sem mensagem de sucesso (R04).
- A8. Erro de validação do servidor que a tela não previu: aparece sob o campo indicado (`campo` ou a lista `erros`); se o campo não é do formulário, vira toast de erro.
- A9. A resposta chegou, mas a releitura falhou: o produto **está** salvo; aparece o aviso "Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado." (`AVISO_SALVO_SEM_TELA`).

**Pós-condições:** o `dados.js` do servidor ganha um produto (e o contador de id sobe); `data.products` é relido; tabela e painel redesenhados; diálogo fechado. Se qualquer passo falha, nada é gravado.

**Regras de negócio:** R05, R06, R07, R08, R09, R10, R34 (ver [regras-de-negocio.md](regras-de-negocio.md)).

**Rastreabilidade:** `openProduct`, `saveProduct`, `enviar`, `falhaDeProduto`, `mostrarErrosProduto`, `apiSalvarProduto`, `releituraAposAlteracao`, `validarProduto`, `validarPreco`; no servidor, `criarProduto` (`produtos.service.js`); listener de `add-btn`; HTML em `product-dialog`.

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8: SKU duplicado.** `saveProduct` (na tela) e `criarProduto` (no servidor) recusam SKU repetido (R09) por `validarProduto`. Histórico (v1.4): `saveProduct` não procurava SKU existente, e dois produtos com o mesmo código conviviam no catálogo e no CSV. Um `dados.js` editado à mão com SKU repetido continua sendo lido (a validação da leitura não confere a unicidade); nesse caso o painel mostra o aviso `#sku-alert` (ver UC-01) e a pessoa o corrige editando um dos produtos.

> [!NOTE]
> **Corrigido na v1.5 (issue #5) — D10: ids nunca reaproveitados.** O servidor usa `proximoIdProduto` e o incrementa; excluir não o reduz. Histórico (v1.4): `Math.max(0, ...ids) + 1`; se o produto de maior id fosse excluído, o próximo cadastro reutilizava o id.

### UC-05 — Editar produto

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** alterar dados de um produto existente.
- **Gatilho:** botão "Editar" na linha do produto (`data-edit`), tratado por delegação em `product-table`.
- **Pré-condição:** sessão válida e ao menos um produto exibido na aba "Produtos".
- **Permissão:** `produto_editar`.

**Fluxo principal**

1. A pessoa clica em "Editar"; o listener em `#product-table` localiza `[data-edit]` e chama `openProduct(Number(id))` (`data-edit`; `openProduct`).
2. `openProduct` confere a permissão (`exigir`), limpa o formulário, localiza o produto (`find`) e preenche id, nome, SKU, categoria, **preço** e estoque (o campo de estoque fica **somente leitura**: o saldo só muda por movimentação), com o título "Editar produto" (`product-dialog-title`). Se a categoria gravada não está na lista (dado antigo), o campo `input-category` fica sem seleção (`openProduct`) e salvar exige que a pessoa escolha uma.
3. O sistema abre o diálogo (`showModal`).
4. A pessoa altera os campos e clica em "Salvar produto" (`product-save-btn`).
5. `saveProduct` executa `preventDefault()` e confere a permissão (`exigirOuFechar`).
6. O sistema localiza o produto pelo id na lista carregada (`find`); se ele não está mais lá, ver A3.
7. O sistema valida o produto na tela (`validarProduto`), com as mesmas regras do cadastro. A unicidade do SKU ignora o próprio produto: salvar sem mudar o SKU, ou mudando só o nome, não gera erro de SKU repetido.
8. Com os dados válidos, `enviar` mostra "Carregando..." e a tela envia `PUT /api/produtos/:id` com `{nome, sku, categoria, preco}` (`apiSalvarProduto`; o **estoque não vai** na edição, `corpoDoProduto`).
9. O servidor valida (`atualizarProduto`), atribui nome, SKU, categoria e preço normalizados, **recusa um estoque diferente do gravado** e grava o `dados.js` (UC-12).
10. A tela relê os dados, redesenha, fecha o diálogo e exibe "Produto atualizado." (`notify`).

**Fluxos alternativos / de exceção**

- A1. Sem permissão: o botão "Editar" não aparece na linha (`pode('produto_editar')`); a coluna mostra "—" se também faltar a de exclusão. Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para cadastrar ou editar produtos.` (`semPermissao`).
- A2. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).
- A3. Produto excluído em outro navegador: se a lista da tela já foi atualizada (`visibilitychange`), o produto não existe e o sistema redesenha a tabela sem a linha (`render`); se não foi, o servidor responde 404 "Produto não encontrado." e a tela relê os dados (`releituraAposAlteracao`). Nos dois casos o diálogo mostra o alerta "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." (`showProductNotFound`), sem campos nem "Salvar", só o botão "Fechar" com foco. Nada é gravado e não há toast de sucesso.
- A4. SKU de outro produto: o erro "SKU já cadastrado." aparece sob o campo SKU e nada é gravado (`mostrarErrosProduto`), seja pela validação local, seja pelo 409 do servidor (outro navegador usou o SKU; a tela relê a lista).
- A5. Outro campo inválido: erro por campo, com foco no primeiro, e "Salvar produto" desabilitado se o erro for no preço; com erro fora do preço, também o toast "Revise os campos do produto." (`notify`). O diálogo permanece aberto. As mensagens são as do UC-04, A4.
- A6. Servidor indisponível ("Servidor indisponível. Nada foi salvo.") ou erro 500 ("Erro interno do servidor."): toast de erro, diálogo aberto, sem mensagem de sucesso (como no UC-04, A6 e A7).
- A7. Cancelar: ver UC-11.

**Pós-condições:** nome, SKU, categoria e **preço** atualizados no `dados.js` (o estoque não muda); o card "Valor em estoque" e o CSV refletem o novo preço. Renomear reflete no histórico: as movimentações guardam o `produtoId` e o nome mostrado é o do produto atual (`produtoDaMovimentacao`).

**Regras de negócio:** R05, R06, R07, R08, R09, R11, R18 (efeito sobre o histórico), R34.

**Rastreabilidade:** `openProduct`, `saveProduct`, `validarProduto`, `renderProducts`, `falhaDeProduto`, `apiSalvarProduto`; no servidor, `atualizarProduto`; listener de `product-table`; HTML em `product-form`.

> [!NOTE]
> **Corrigido na v1.5 — D2 e D6.** A edição grava o preço (`atualizarProduto`; D2, issue #3) e o produto sumido mostra o alerta em vez de "Produto atualizado." (`showProductNotFound`; D6, issue #3). Histórico (v1.4): a edição descartava o preço digitado e anunciava sucesso mesmo sem encontrar o produto.

> [!NOTE]
> **Corrigido no cartão 21 (issue #23) — D8.** A edição também recusa SKU de outro produto (ver UC-04).

### UC-06 — Excluir produto

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** remover um produto do catálogo, depois de confirmar.
- **Gatilho:** botão "Excluir" (`class="acoes-tabela__perigo"`, `data-remove`, gerado em `renderProducts`: `data-remove`), por delegação em `product-table`.
- **Pré-condição:** sessão válida e produto exibido na tabela.
- **Permissão:** `produto_excluir`.

**Fluxo principal**

1. A pessoa clica em "Excluir"; o listener localiza `[data-remove]` e chama `removeProduct(Number(id))` (`data-remove`; `removeProduct`).
2. `removeProduct` confere a permissão (`exigir`) e conta as movimentações do produto na lista carregada (`contarMovimentacoes`). Nada é enviado ao servidor ainda.
3. O sistema abre o diálogo "Excluir produto?" (`remove-dialog`) com "Excluir <nome> (<SKU>)? Esta ação não pode ser desfeita." (`remove-dialog-desc`) e dá foco a "Cancelar" (`remove-cancel-btn`).
4. A pessoa clica em "Excluir produto" (ou "Excluir mesmo assim", se há movimentações) (`remove-confirm-btn`).
5. `confirmRemoveProduct` confere a permissão (`exigirOuFechar`); `enviar` mostra "Carregando..." (`remove-carregando`) e a tela envia `DELETE /api/produtos/:id`, com `?confirmar=true` quando o produto tem movimentações (`apiExcluirProduto`). A API só exclui produto com movimentações com essa confirmação.
6. O servidor remove o produto (`excluirProduto`) e grava o `dados.js` (UC-12); as movimentações continuam.
7. A tela relê os dados, redesenha (`render`), fecha o diálogo (`close`), devolve o foco à tabela (`restoreRemoveFocus`) e exibe "Produto excluído." (`notify`).

**Fluxos alternativos / de exceção**

- A1. Cancelar, ✕ ou Esc: o diálogo fecha, nada é excluído nem gravado e o foco volta ao "Excluir" da mesma linha (`restoreRemoveFocus`).
- A2. Servidor indisponível ou erro 500: o toast de erro ("Servidor indisponível. Nada foi salvo." ou a mensagem da API) aparece, o diálogo **continua aberto**, nada é excluído e não aparece "Produto excluído." (`falhaDeRemocao`).
- A3. Produto não encontrado (excluído em outro navegador, ao abrir, ou, pelo 404 da API, ao confirmar): o diálogo mostra "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva." com só o botão "Fechar" (`showRemoveNotFound`); nada é gravado e a tabela é redesenhada sem o produto.
- A4. Produto com movimentações: o diálogo mostra o aviso âmbar (`remove-warning`) e o botão passa a "Excluir mesmo assim" (`remove-confirm-btn`). Texto (`movementWarning`): "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." (ou o plural, "N movimentações registradas"). A contagem é por id. Se, entre a abertura do diálogo e a confirmação, outro navegador registrou a primeira movimentação do produto, a API responde 409 (campo `confirmar`): a tela relê os dados, mostra o aviso atualizado no diálogo e o toast "O histórico do produto mudou. Leia o aviso e confirme de novo." (`falhaDeRemocao`).
- A5. Sem permissão: o botão "Excluir" não aparece (`pode('produto_excluir')`). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para excluir produtos.` (`semPermissao`); se a permissão se perde com o diálogo aberto, `aplicarPermissoes` o fecha (`close`) e `confirmRemoveProduct` também (`exigirOuFechar`).
- A6. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).

**Pós-condições:** o produto some do `dados.js`, de `data.products`, da tabela, das métricas e do alerta; as movimentações do produto excluído continuam guardadas, com o `produtoId`, e passam a aparecer no histórico e no painel como "Produto removido", com "id N". Não há desfazer; a recuperação possível é UC-10, que restaura a demonstração e perde as demais alterações (o servidor guarda um backup do `dados.js` anterior).

**Regras de negócio:** R12, R18, R34; ver também R10.

**Rastreabilidade:** `removeProduct`, `confirmRemoveProduct`, `falhaDeRemocao`, `apiExcluirProduto`, `restoreRemoveFocus`, `contarMovimentacoes`; no servidor, `excluirProduto`; HTML em `remove-dialog`; testes `test/e2e/exclusao.e2e.test.js` (EX1–EX18).

> [!NOTE]
> **Corrigido na v1.5 — D4 e D5.** O clique em "Excluir" só abre a confirmação (issue #4), e a movimentação guarda o `produtoId` (issue #5), de modo que o histórico mostra "Produto removido" com o id. Histórico (v1.4): o clique chamava `removeProduct` direto, sem confirmação, e a exclusão não pedia nada além do clique.

### UC-07 — Registrar movimentação (entrada/saída)

- **Atores:** Administrador, Gestor e Operador (por padrão, os três têm `movimentar`).
- **Objetivo:** registrar uma entrada ou saída de um produto.
- **Gatilho:** botão "＋ Registrar movimentação" (`move-btn`), na aba "Movimentações".
- **Pré-condição:** sessão válida, aba "Movimentações" visível e ao menos um produto cadastrado (verificado em `openMovement` por `data.products.length`, na lista carregada do servidor).
- **Permissão:** `movimentar`, conferida por `exigir` e por `exigirOuFechar`.

**Fluxo principal (comum)**

1. A pessoa clica em "＋ Registrar movimentação"; o listener chama `openMovement` (`move-btn`).
2. `openMovement` confere a permissão (`exigir`) e verifica que há produtos (`data.products.length`).
3. O sistema limpa o formulário (`movement-form`), preenche `#move-product` com uma opção por produto ("nome · SKU", valor = id) (`move-product`), limpa o erro da quantidade (`limparErros`), preenche a prévia do saldo (`updateMovementBalance`) e abre o diálogo (`showModal`); o diálogo está em `movement-dialog`. Valores iniciais: tipo "Entrada" (primeira opção) e quantidade 1 (`move-quantity`).
4. A pessoa escolhe produto, tipo (Entrada ou Saída), quantidade (`min=1`, `step=1`) e, opcionalmente, observação (`move-note`, `maxlength=80`). A cada mudança, `onMovementFieldChange` limpa o erro e atualiza a prévia `Saldo atual: X un. · Após a entrada: Y un.` (`move-balance`; listeners em `move-product`, `move-type`, e `move-quantity`).
5. A pessoa clica em "Registrar movimentação" (`movement-form`). O formulário tem `novalidate`: quantidade vazia, 0, negativa ou decimal chega ao JS e recebe a mesma mensagem.
6. O evento `submit` chama `saveMovement`, que executa `preventDefault()` e confere a permissão (`exigirOuFechar`).
7. O sistema lê tipo, quantidade, observação (com `trim`) e o produto (`note`; `selectedMovementProduct`).
8. O sistema confere na tela, com o saldo da lista carregada, em `aplicarMovimentacao`: produto, tipo, quantidade inteira maior que zero e saída dentro do saldo. Se falha, ver A2 a A4; nada vai ao servidor.
9. Com a conferência certa, `enviar` mostra "Carregando..." (`movement-carregando`) e a tela envia `POST /api/movimentacoes` com `{produtoId, tipo, quantidade, observacao}` (`apiRegistrarMovimentacao`).
10. O servidor confere de novo, com o saldo **gravado** (`registrarMovimentacao`, dentro da fila de gravação, por `aplicarMovimentacao`) e atualiza o saldo do produto conforme o tipo (`produto.stock`) (sub-fluxos abaixo).
11. O servidor inclui em `movements` `{id: proximoIdMovimentacao, produtoId, type, quantity, note, date: agora().toISOString()}`, sobe o contador e grava o `dados.js` (UC-12). Resposta 201, com o `saldoApos`.
12. A tela relê os dados (`releituraAposAlteracao`), redesenha (`render`), fecha o diálogo (`close`) e exibe "Movimentação registrada com sucesso." (`notify`).

**Sub-fluxo Entrada** (`type === 'entrada'`)

- E1. `aplicarMovimentacao` devolve o saldo somado: `produto.stock + quantidade`. Resultado: movimento gravado e estoque aumentado (R16).

**Sub-fluxo Saída** (`type === 'saida'`)

- S1. Se a quantidade é maior que o saldo, `aplicarMovimentacao` recusa com `maior que o saldo atual` (alternativo A2).
- S2. Se cabe, `aplicarMovimentacao` devolve o saldo subtraído. Resultado: movimento gravado e estoque reduzido (R17).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto cadastrado: toast "Cadastre um produto antes de movimentar." (`notify`) e o diálogo não abre.
- A2. Saída maior que o saldo: o erro "Saída de X un. maior que o saldo atual (Y un.) de <produto>." aparece sob o campo Quantidade, com foco e `aria-invalid` (`marcarInvalido`; mensagem em `maior que o saldo atual`); nada é gravado e o diálogo permanece aberto.
- A3. Quantidade inválida (vazia, 0, negativa, decimal): "Informe uma quantidade inteira maior que zero." sob o campo (`marcarInvalido`; mensagem em `Informe uma quantidade inteira maior que zero.`).
- A4. Produto ou tipo inválido (só se o HTML for contornado): mensagem da regra sob o campo (`move-product-error` ou `move-type-error`), "Selecione um produto válido." ou "Escolha o tipo de operação: entrada ou saída." (`notify(result.erro)`; `Escolha o tipo de operação: entrada ou saída.`); nada é gravado.
- A5. Sem permissão: o botão "＋ Registrar movimentação" não aparece (`move-btn`). Se o evento for disparado mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para registrar movimentações.` (`semPermissao`); se a permissão se perde com o diálogo aberto, `exigirOuFechar` o fecha (`close`).
- A6. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).
- A7. Cancelar: ver UC-11.
- A8. **Servidor indisponível:** toast "Servidor indisponível. Nada foi salvo." e faixa `#server-alert`; o diálogo continua aberto e não há mensagem de sucesso (`falhaDeMovimentacao`).
- A9. **Saldo mudou em outro navegador:** a tela aceitou a saída, mas o servidor, com o saldo real, responde 422 (campo `quantidade`). A tela relê os dados, atualiza a prévia do saldo (`updateMovementBalance`) e mostra a mensagem do servidor sob o campo Quantidade, com o diálogo aberto.
- A10. **Produto excluído em outro navegador:** o servidor responde 404; a tela relê os dados e mostra, sob o campo Produto, "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.".
- A11. **Erro 500 ao gravar:** a API responde "Erro interno do servidor.", o saldo na memória do servidor não muda, a tela mostra toast de erro e não mostra o de sucesso (R04).
- A12. Observação: o campo da tela limita a 80 caracteres (`maxlength`), mas a API aceita até 200 (`OBSERVACAO_MAXIMO`, em `movimentacoes.service.js`); a API recusa mais que isso (400, campo `observacao`).

**Pós-condições:**

- Entrada: o `dados.js` ganha uma movimentação e o estoque do produto aumenta.
- Saída válida: o `dados.js` ganha uma movimentação e o estoque do produto diminui.
- A tela é relida do servidor; painel, tabela de produtos e histórico redesenhados; diálogo fechado. Se qualquer passo falha, nada é gravado.
- O ajuste de inventário **não** é feito neste caso de uso: tem diálogo próprio ("Ajustar estoque", cartão 22, `POST /api/produtos/:id/ajustes`), e o histórico o exibe (UC-08).

**Regras de negócio:** R10, R13, R14, R15, R16, R17, R18, R19, R34.

**Rastreabilidade:** `openMovement`, `saveMovement`, `updateMovementBalance`, `aplicarMovimentacao`, `enviar`, `falhaDeMovimentacao`, `apiRegistrarMovimentacao`, `releituraAposAlteracao`; no servidor, `registrarMovimentacao` (`movimentacoes.service.js`); listener de `move-btn`; HTML em `movement-dialog`.

> [!NOTE]
> **Corrigido na v1.5 — D1 e D5.** A saída agora subtrai o estoque e uma saída acima do saldo é bloqueada (D1, issue #1; `aplicarMovimentacao`), e a movimentação guarda o `produtoId` em vez do nome (D5, issue #5; `produtoId`). Histórico (v1.4): só `entrada` somava ao estoque e a saída era gravada sem alterar o saldo.

> [!NOTE]
> **Parcialmente corrigido — D7.** O tipo de movimentação é validado (`aplicarMovimentacao` recusa tipo diferente de `entrada` e `saida` com `Escolha o tipo de operação: entrada ou saída.`; R19). O defeito que resta é só de exibição, para uma movimentação sem `type` gravada por fora da interface (UC-01, UC-08).

### UC-08 — Consultar histórico de movimentações

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** ver todas as entradas e saídas registradas.
- **Gatilho:** clique em "Movimentações" (`navegacao__link`) ou em "Ver todas →" (`data-open-tab`).
- **Pré-condição:** sessão válida.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa abre a aba "Movimentações" (UC-02) (`tab(b.dataset.tab)`; `tab(b.dataset.openTab)`).
2. `tab` chama `render`, que redesenha o painel e chama `renderMovements`, a partir de `data.movements`, já lido do servidor (`carregarDados`) na carga ou depois da última alteração.
3. `renderMovements` monta a tabela em `movement-table` em ordem inversa à de registro, a mais recente primeiro (`ultimasMovimentacoes`), com uma linha por movimentação (`linhaMovimentoTabela`).
4. Cada linha mostra data e hora locais (`toLocaleString`), o produto, o selo "Entrada", "Saída" ou, no ajuste de inventário, "Ajuste" com a diferença com sinal (por exemplo `+3` ou `−2`) e o motivo, a quantidade e a observação, exibida como "—" quando vazia (`escape`).
5. O produto é o **nome atual**, achado pelo id (`produtoDaMovimentacao`).

**Fluxos alternativos / de exceção**

- A1. Sem movimentações: linha "Nenhuma movimentação registrada." (`colspan="5"`).
- A2. Produto excluído (`produtoId` sem produto): chip neutro "Produto removido" e, abaixo, "id N" (`item-lista__detalhe-removido`). Movimentação migrada da v1.4 sem vínculo: "Produto removido" (nome inexistente) ou "Produto não identificado" (nome repetido) e, abaixo, "nome registrado: <nome>". Todo texto é escapado.
- A3. Sem permissão: não se aplica (só sessão válida).
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** nenhuma alteração de estado.

**Regras de negócio:** R18, R19, R28.

**Rastreabilidade:** `renderMovements`, `linhaMovimentoTabela`, `produtoDaMovimentacao`; HTML em `movement-table`.

> [!NOTE]
> **Parcialmente corrigido — D7.** O selo usa `m.type === 'entrada'`: qualquer valor diferente de `entrada`, inclusive a ausência do campo, aparece como "Saída", enquanto o painel mostra "Entrada" para o mesmo caso (`m.type === 'saida'`). Não ocorre com movimentações gravadas pela interface.

Nota sobre dados de exemplo: as movimentações da demonstração têm data sem fuso (`2026-11-18T10:05:00`), enquanto as novas são gravadas pelo servidor em ISO UTC com `Z` (`toISOString`).

### UC-09 — Exportar CSV de produtos

- **Atores:** Administrador e Gestor (por padrão).
- **Objetivo:** baixar um arquivo CSV com os produtos exibidos na tabela.
- **Gatilho:** botão "⇩ Exportar CSV (filtro atual)" (`export-btn`), listener em `export-btn`.
- **Pré-condição:** sessão válida e aba "Produtos" visível.
- **Permissão:** `exportar`.

**Fluxo principal**

1. A pessoa (opcionalmente) aplica busca e categoria (UC-03).
2. A pessoa clica em "⇩ Exportar CSV" (`export-btn`).
3. `exportCsv` confere a permissão (`exigir`).
4. O sistema monta o texto do CSV **no navegador**, com os produtos do recorte atual da lista já carregada (`montarCsvProdutos(filtered(), …)`; não há chamada ao servidor): cabeçalho `SKU;Nome;Categoria;Preço unitário (R$);Estoque;Valor total (R$);Situação` e uma linha por produto (cartão 24; números com vírgula decimal).
5. Todas as células vão entre aspas duplas (com `"` escapado como `""`), separadas por `;` e as linhas por CRLF (`gerarCsv`, `regras.js`); células de texto iniciadas por `=`, `+`, `-`, `@`, tabulação ou CR ganham um apóstrofo (cartão 24).
6. O sistema cria um `Blob` com o BOM UTF-8 e tipo `text/csv;charset=utf-8` (`new Blob`), gera uma URL temporária (`createObjectURL`) e dispara o download de `stocklab-produtos-AAAA-MM-DD.csv` (`nomeArquivoCsv`, data local) por um link `<a>` criado em memória (`download`).
7. O sistema revoga a URL após 500 ms (`revokeObjectURL`) e exibe "Exportação concluída." (`notify`).

**Fluxos alternativos / de exceção**

- A1. Nenhum produto no recorte: o arquivo contém só o cabeçalho e o toast aparece do mesmo jeito.
- A2. Bloqueio de download pelo navegador: o código não trata; o toast ainda aparece.
- A3. Sem permissão: o botão "⇩ Exportar CSV" não aparece (`export-btn`). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para exportar CSV.` (`semPermissao`).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).

**Pós-condições:** arquivo baixado no dispositivo; `data` e o `dados.js` inalterados. O botão fica desabilitado enquanto os dados não foram carregados (`atualizarBotoesDeDados`).

**Regras de negócio:** R25, R26, R34.

**Rastreabilidade:** `exportCsv`, `filtered`, `montarCsvProdutos`; listener de `export-btn`; HTML em `export-btn`.

> [!NOTE]
> **D12 corrigido (cartão 24).** O preço e o valor total saem em formato pt-BR (`formatarDecimalBR`), por exemplo `2899,90`.

> [!NOTE]
> **Corrigido no cartão 23 (issue #25) — D9.** O recorte exportado usa a mesma busca do UC-03 (sem diferenciar maiúsculas e acentos, também na categoria).

### UC-10 — Restaurar dados da demonstração

- **Atores:** Administrador (por padrão; outro perfil só com `restaurar` concedida).
- **Objetivo:** voltar o **estoque do servidor** ao conjunto de dados inicial (8 produtos e 3 movimentações, com contadores de id 9 e 4).
- **Gatilho:** botão "↻ Restaurar dados" (`reset-btn`), disponível em todas as abas.
- **Pré-condição:** sessão válida.
- **Permissão:** `restaurar`.

**Fluxo principal**

1. A pessoa clica em "↻ Restaurar dados"; o listener é uma função inline (`reset-btn`).
2. O sistema confere a permissão (`exigir`).
3. O sistema exibe `confirm('Restaurar os dados iniciais da demonstração? Todos os produtos e movimentações do servidor serão substituídos pelos dados de exemplo.')` (`confirm`).
4. A pessoa confirma.
5. `enviar` desabilita o botão e mostra "Carregando..." (`restaurar-carregando`); a tela envia `POST /api/dados/restaurar` (`apiRestaurarDados`).
6. O servidor substitui o conteúdo do `dados.js` por `dadosExemplo()`, guardando o arquivo anterior em `server/data/backup/` (UC-12).
7. A tela relê os dados (`releituraAposAlteracao`), limpa `#search-input` e `#category-filter` (`search-input`; `category-filter`), redesenha (`render`), esconde o aviso `storage-alert` e exibe "Dados da demonstração restaurados." (`notify`).

**Fluxos alternativos / de exceção**

- A1. A pessoa cancela o `confirm`: nada acontece (sem toast, sem alteração).
- A2. **Servidor indisponível** ou erro da API: toast de erro ("Servidor indisponível. Nada foi salvo." ou a mensagem da API); nada muda e não aparece "Dados da demonstração restaurados." (`restaurarDados`). Com o servidor sem `STOCKLAB_DEMO=1` (o padrão de `npm start`), a API recusa com 403 ("Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1."); o botão continua aparecendo e o toast mostra essa mensagem.
- A3. Sem permissão: o botão "↻ Restaurar dados" não aparece (`reset-btn`). Se o evento for disparado mesmo assim, o toast é `Seu perfil não tem permissão para restaurar os dados.` (`semPermissao`).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).

**Pós-condições:** o `dados.js` igual à demonstração (o anterior fica em `server/data/backup/`); `data` relido; filtros limpos. Os **dados de acesso (usuários e permissões)** e as chaves antigas do estoque no navegador (UC-20) não são apagados nem alterados. A aba atual não muda e diálogos eventualmente abertos não são fechados.

**Regras de negócio:** R01, R27, R34.

**Rastreabilidade:** `restaurarDados`, `apiRestaurarDados`, `enviar`; no servidor, `POST /api/dados/restaurar` e `dadosExemplo`; HTML em `reset-btn`.

Observação: o texto do `confirm` fala nos dados "do servidor", pois o que se perde é o estoque compartilhado por todos os navegadores (R01).

### UC-11 — Cancelar / fechar diálogo

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** abandonar o cadastro, a edição, a exclusão, a movimentação, a importação dos dados antigos ou a redefinição de senha sem salvar.
- **Gatilho:** botão "Cancelar", botão "✕" (`aria-label="Fechar"`) ou botão "Fechar" dos diálogos, todos com `data-close`; ou a tecla Esc.
- **Pré-condição:** um dos cinco diálogos aberto (`product-dialog` em UC-04 e UC-05, `remove-dialog` em UC-06, `movement-dialog` em UC-07, `importar-dialog` em UC-20 ou `senha-usuario-dialog` em UC-18).
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em "Cancelar" ou em "✕". Os botões têm `type="button"` e `data-close` com o id do diálogo (`data-close`).
2. O listener fecha o diálogo indicado no atributo (`dataset.close`).
3. O diálogo fecha sem validar nem gravar nada.
4. No diálogo de exclusão, o evento `close` chama `restoreRemoveFocus` (`remove-dialog`), que devolve o foco à tabela.

**Fluxos alternativos / de exceção**

- A1. Esc: o próprio navegador fecha o `<dialog>` aberto com `showModal`; é comportamento nativo, e o evento `close` dispara o mesmo `restoreRemoveFocus`.
- A2. Clicar fora do diálogo: o código não trata esse caso.
- A3. O diálogo é fechado pelo sistema quando a pessoa perde a permissão correspondente (`product-dialog`, até `senha-usuario-dialog`, em `aplicarPermissoes`) ou quando a sessão cai.
- A4. Sessão encerrada em outra aba: como no UC-01.

**Pós-condições:** nenhuma alteração em `data`, no servidor nem no armazenamento. O formulário não é limpo ao fechar; ele é limpo na próxima abertura (`reset`).

**Regras de negócio:** nenhuma específica.

**Rastreabilidade:** listener de `dataset.close`, `restoreRemoveFocus`; botões em `data-close`.

### UC-12 — Manter os dados no servidor (incluído)

- **Atores:** Servidor (API e `server/data/dados.js`), acionado por UC-04, UC-05, UC-06, UC-07, UC-10 e UC-20.
- **Objetivo:** manter o estoque (produtos, movimentações e contadores de id) entre recarregamentos da página, entre navegadores e entre reinícios do servidor.
- **Gatilho:** inclusão a partir dos casos de uso que alteram o estoque (uma requisição `POST`, `PUT` ou `DELETE` à API); leitura do estoque em `carregarInicial`, depois do login.
- **Pré-condição:** sessão válida; servidor no ar (`npm start`).
- **Permissão:** a do caso de uso que a inclui.

**Fluxo principal — subida do servidor (`criarRepositorio`, `carregar`)**

1. Ao iniciar, o servidor lê `server/data/dados.js` (`module.exports = <JSON>;`, lido como texto, sem executar) e valida com `validarDadosV15`.
2. Se o arquivo não existe (primeira execução), o servidor o cria com os dados de exemplo (`dadosExemplo`). A tela nunca grava na carga (R03).
3. Se o arquivo existe e é válido, ele vira o estado em memória do servidor.

**Fluxo principal — gravação (`atualizar`)**

1. A requisição entra numa fila: uma alteração por vez, sobre uma **cópia** do estado.
2. O serviço aplica a regra (`criarProduto`, `atualizarProduto`, `excluirProduto`, `registrarMovimentacao`, `restaurar`, `importarDados`), com as mesmas funções de `regras.js` que a tela usa. Erro de regra lança `ErroDeNegocio` (400, 404, 409 ou 422): nada é gravado nem alterado.
3. O resultado é validado de novo (`validarDadosV15`).
4. O repositório guarda uma cópia do arquivo atual em `server/data/backup/` (`dados-AAAAMMDD-HHMMSS.js`; ficam as 10 mais recentes) e grava o novo conteúdo de forma atômica: escreve `dados.js.tmp`, força ao disco e renomeia (`gravar`).
5. Só se a gravação deu certo a memória do servidor é trocada e a API responde. A tela então relê os dados (`releituraAposAlteracao`).

**Fluxos alternativos / de exceção**

- A1. **`dados.js` ilegível** (JavaScript inválido, JSON fora do formato): o servidor **não sobe**; mantém o arquivo como está, guarda uma cópia `dados.js.corrompido-<carimbo>` e imprime a orientação de corrigir o arquivo ou usar um backup (`ErroDadosCorrompidos`). Nunca sobrescreve dados que não consegue ler. A tela, sem servidor, mostra "Servidor indisponível" (UC-01, A3).
- A2. **Falha ao gravar** (disco cheio, permissão): a API responde 500 "Erro interno do servidor."; a memória do servidor não muda e o `dados.js` continua o anterior (o `.tmp` é removido). A tela mostra o erro e nenhuma mensagem de sucesso (R04).
- A3. A validação da leitura confere a forma, mas não o preço, o estoque, a categoria nem a unicidade do SKU; tipo, quantidade e data de uma movimentação, quando presentes, são validados (`camposDaMovimentacaoValidos`). Alterações pela API validam tudo (R05 a R09).
- A4. **Dois navegadores:** como a fila serializa as alterações e a API confere cada pedido com o saldo gravado, duas pessoas não sobrescrevem uma à outra; a tela do outro navegador só atualiza ao voltar à aba (`atualizarEmSegundoPlano`) ou depois da própria próxima alteração, e a API recusa o que ficou defasado (409, 422 ou 404).
- A5. Só uma instância do servidor deve usar a pasta de dados.

**Pós-condições:** o `dados.js` reflete o estado confirmado pela API; o estado anterior ficou em `backup/`.

**Regras de negócio:** R01, R02, R03, R04.

**Rastreabilidade:** `carregar`, `atualizar`, `gravar`, `guardarBackup` (`server/src/repositories/dados.repository.js`); `validarDadosV15`; no front, `carregarDados`, `releituraAposAlteracao`, `atualizarEmSegundoPlano`.

**Histórico (até a v1.5 sem o cartão 15):** o estoque ficava em `localStorage['stocklab.demo.v15']`, gravado por `persist` e relido por `syncFromStorage` (e pelo evento `storage`); a carga (`carregar`, `readStorage`) copiava um JSON ilegível para `stocklab.demo.v15.corrompido` e abria os dados de exemplo com `AVISO_CORROMPIDO`; a falha de gravação mostrava o toast "O navegador não conseguiu salvar os dados localmente." e o toast de sucesso o substituía em algumas ações (R04). A migração v1.4 para v1.5 rodava na carga (`aplicarCarga`). Na v1.4: `app.js` L27 a L29 (v1.4).

> [!NOTE]
> Os dados de **acesso** (usuários, permissões) ficam em outra chave do navegador (`stocklab.acesso.v15`) e são gravados por `gravarAcesso` nos casos de uso UC-14, UC-16, UC-17, UC-18 e UC-19; a sessão fica no `sessionStorage` da aba (`gravarSessao`). Ver [acesso-e-perfis.md](acesso-e-perfis.md).

### UC-13 — Entrar no sistema

- **Atores:** Administrador, Gestor e Operador (qualquer usuário cadastrado e ativo).
- **Objetivo:** abrir uma sessão na aba, com usuário e senha.
- **Gatilho:** abrir a página sem sessão válida (`mostrarEntrada`) e enviar o formulário de entrada (`login-form`).
- **Pré-condição:** o navegador tem usuários gravados (`lerAcesso` devolve `ok`) e a aba não tem sessão válida.
- **Permissão:** nenhuma.

**Fluxo principal**

1. `mostrarEntrada` esconde o painel (`layout`), mostra a tela de entrada (`login-screen`) e, com o acesso `ok`, o formulário de login (`login-painel`), com foco no campo de usuário (`login-usuario`).
2. A pessoa informa usuário e senha e clica em "Entrar" (`login-enviar`); o evento `submit` chama `entrarComSenha`.
3. `entrarComSenha` executa `preventDefault()` e, se já há um cálculo em andamento (`ocupado`), não faz nada.
4. O sistema lê o contador da aba (`lerTentativas`). Se ainda não passou `liberarEm`, mostra a espera e **não calcula nada** (`muitasTentativas`).
5. O sistema trava o formulário (`ocupado`; `login-enviar`), normaliza o usuário (`normalizarUsuario`) e relê o acesso (`lerAcesso`).
6. O sistema procura o usuário (`find`) e confere a senha com o PBKDF2 (`senhaConfere(u ?? CREDENCIAL_FICTICIA, senha)`): se o usuário não existe, usa a credencial fictícia e paga o mesmo custo.
7. Se o usuário existe, está ativo e a senha confere, o sistema apaga o contador de falhas (`KEY_TENTATIVAS`), grava a sessão da aba (`gravarSessao`), limpa o campo de senha (`login-senha`) e a relê (`sessaoValida`).
8. O sistema abre o painel (`iniciarPainel(s, true)`), que carrega o estoque (UC-12) e mostra a Visão geral (UC-01), com foco no título.

**Fluxos alternativos / de exceção**

- A1. Usuário inexistente, usuário inativo ou senha errada: a mesma mensagem, `LOGIN_INVALIDO` "Usuário ou senha inválidos." (`mostrarErro`). O sistema soma uma falha e grava `{falhas, liberarEm}` (`falhas`; `atrasoLogin`), limpa a senha (`login-senha`) e devolve o foco a ela. A mensagem e o tempo não revelam se o usuário existe.
- A2. Muitas tentativas: a partir da 5ª falha seguida na aba, o sistema mostra "Muitas tentativas seguidas. Aguarde N s e tente de novo." (`muitasTentativas`) e não calcula o hash. A espera cresce de 1 s até o teto de 30 s (`atrasoLogin`).
- A3. O navegador não tem Web Crypto: `mostrarEntrada` mostra `ERRO_SEM_CRIPTO` e desabilita os campos (`desabilitarEntrada`).
- A4. `localStorage` bloqueado: mostra `ERRO_ARMAZENAMENTO` e desabilita os campos.
- A5. Acesso ilegível (`corrompido`): o texto é copiado para `stocklab.acesso.v15.corrompido` (`KEY_ACESSO_CORROMPIDO`) e a tela volta ao primeiro acesso (UC-14) com o aviso `AVISO_ACESSO_CORROMPIDO`.
- A6. Falha no cálculo do hash (exceção da Web Crypto): conta como falha de login (`confere`).
- A7. A sessão gravada não se confirma ao reler (`sessaoValida` devolve `null`): a tela mostra `LOGIN_INVALIDO` (`mostrarErro`).
- A8. Sessão encerrada em outra aba: com a tela de entrada visível, o listener `storage` (`storage`) refaz `mostrarEntrada` quando outra aba mexe no acesso.

**Pós-condições:** sessão `{usuarioId, geracao}` no `sessionStorage` da aba; contador de falhas zerado; painel visível. Nada do estoque é alterado.

**Regras de negócio:** R30, R31, R33.

**Rastreabilidade:** `entrarComSenha`, `mostrarEntrada`, `senhaConfere`, `lerTentativas`, `gravarSessao`, `iniciarPainel`, `atrasoLogin`; HTML em `login-form`. Detalhes em [acesso-e-perfis.md](acesso-e-perfis.md), seção 5.

**Defeitos:** nenhum conhecido. A limitação de segurança (a API não tem login nem confere perfil; sessão e permissões só no navegador, ver [docs/api.md](../api.md), Limitações) está descrita em R33.

### UC-14 — Primeiro acesso: criar o administrador

- **Atores:** Pessoa sem conta.
- **Objetivo:** criar o único usuário inicial, `admin`, com perfil Administrador, quando o navegador não tem usuários.
- **Gatilho:** abrir a página quando `lerAcesso` devolve `vazio` ou `corrompido`, e enviar o formulário do primeiro acesso (`primeiro-acesso-form`).
- **Pré-condição:** nenhum usuário gravado neste navegador.
- **Permissão:** nenhuma.

**Fluxo principal**

1. `mostrarEntrada` mostra o painel do primeiro acesso (`primeiro-acesso`) e dá foco à senha (`pa-senha`).
2. A pessoa informa o nome de exibição (padrão "Administrador", `pa-nome`), a senha e a confirmação, e clica em "Criar administrador e entrar" (`pa-enviar`); o evento `submit` chama `criarAdministrador`.
3. `criarAdministrador` limpa os erros (`limparErros`) e valida o nome (`validarNomeExibicao`) e, depois, a senha e a confirmação (`validarSenha`).
4. Primeira checagem: se o acesso já está `ok` (outra aba criou o administrador), mostra `ADMIN_JA_CRIADO` e volta à entrada (`ADMIN_JA_CRIADO`).
5. O sistema trava o formulário (`ocupado`) e calcula a credencial (`novaCredencial`).
6. Segunda checagem, depois do hash: se outra aba criou o administrador nesse intervalo, mostra `ADMIN_JA_CRIADO` e não grava (`ADMIN_JA_CRIADO`).
7. O sistema monta o usuário `{id: 1, usuario: 'admin', nome, perfil: 'administrador', ativo: true, geracao: 0, salt, hash, iteracoes}` (`id: 1`; `'admin'`) e o acesso com as permissões padrão (`PERMISSOES_PADRAO`) e `proximoIdUsuario: 2`.
8. O sistema grava o acesso (`gravarAcesso`), a sessão (`gravarSessao`) e a relê (`sessaoValida`).
9. O sistema abre o painel (`iniciarPainel(s, true)`).

**Fluxos alternativos / de exceção**

- A1. Nome, senha ou confirmação inválidos: o erro aparece em `pa-erro`, o campo recebe `aria-invalid` e foco (`marcarInvalido`). As regras de senha: 8 a 128 caracteres, não só espaços, confirmação igual (UC-18 e R36).
- A2. Outra aba criou o administrador (antes ou durante o cálculo): aviso `ADMIN_JA_CRIADO` "O administrador já foi criado em outra aba. Entre com usuário e senha." e a tela passa ao login (`mostrarEntrada`).
- A3. Falha ao gravar o acesso (ou a credencial não pôde ser calculada): `FALHA_GRAVAR_ACESSO` em `pa-erro`, sem criar nada (`mostrarErro`).
- A4. Acesso corrompido: o texto bruto é copiado para `stocklab.acesso.v15.corrompido` (`KEY_ACESSO_CORROMPIDO`) e o primeiro acesso abre com `AVISO_ACESSO_CORROMPIDO`; o estoque não é tocado.
- A5. Sem Web Crypto ou `localStorage` bloqueado: os formulários ficam desabilitados (`desabilitarEntrada`), como no UC-13.
- A6. A sessão gravada não se confirma ao reler: mostra `FALHA_GRAVAR_ACESSO` (`mostrarErro`).

**Pós-condições:** o acesso `stocklab.acesso.v15` existe com um usuário; a sessão da aba está aberta; o painel é exibido com os dados de demonstração (UC-12).

**Regras de negócio:** R32, R36.

**Rastreabilidade:** `criarAdministrador`, `novaCredencial`, `gravarAcesso`, `validarNomeExibicao`, `validarSenha`; HTML em `primeiro-acesso-form`. Detalhes em [acesso-e-perfis.md](acesso-e-perfis.md), seção 4.

**Defeitos:** nenhum conhecido.

### UC-15 — Sair

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** encerrar a sessão desta aba.
- **Gatilho:** botão "Sair" (`logout-btn`).
- **Pré-condição:** sessão válida.
- **Permissão:** nenhuma além da sessão.

**Fluxo principal**

1. A pessoa clica em "Sair"; o listener chama `encerrarSessao(AVISO_SAIU)` (`logout-btn`).
2. `encerrarSessao` remove a sessão do `sessionStorage` (`removeItem`) e guarda o aviso `AVISO_SAIU` para a tela de entrada (`KEY_AVISO_LOGIN`).
3. O sistema recarrega a página (`location.reload`).
4. Ao recarregar, não há sessão válida (`sessaoValida`): `mostrarEntrada` lê o aviso guardado uma vez (`KEY_AVISO_LOGIN`), o apaga e o exibe: "Você saiu do StockLab." (`mostrarAviso`).

**Fluxos alternativos / de exceção**

- A1. `sessionStorage` bloqueado: o `try` ignora a falha e a página recarrega assim mesmo (`try`).
- A2. Sessão já encerrada em outra aba: o efeito é o mesmo; a tela de entrada aparece.

**Pós-condições:** só a aba atual perde a sessão (o `sessionStorage` é por aba); os dados do estoque e os usuários não mudam; as outras abas continuam abertas.

**Regras de negócio:** R33.

**Rastreabilidade:** `encerrarSessao`, `mostrarEntrada`; listener de `logout-btn`; HTML em `logout-btn`.

**Defeitos:** nenhum conhecido.

### UC-16 — Alterar o nome de exibição

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** mudar o nome mostrado na barra e na aba Configurações.
- **Gatilho:** botão "Salvar nome" (`perfil-nome-salvar`), no formulário `perfil-nome-form`.
- **Pré-condição:** sessão válida e a aba Configurações aberta (UC-02).
- **Permissão:** nenhuma além da sessão (`sessaoOuEncerrar`).

**Fluxo principal**

1. A pessoa abre a aba Configurações; `renderPerfil` preenche o usuário, o perfil e o nome (`perfil-nome`).
2. A pessoa edita o nome e envia o formulário; o listener chama `salvarNome` (`perfil-nome-form`).
3. `salvarNome` executa `preventDefault()`, limpa o erro (`limparErros`) e confere a sessão (`sessaoOuEncerrar`).
4. O sistema valida o nome (`validarNomeExibicao`): 1 a 60 caracteres depois do `trim`, sem caracteres de controle.
5. O sistema relê o acesso (`acessoAtual`), localiza o usuário (`find`) e altera `u.nome`.
6. O sistema grava com `salvarAcesso(acesso, 'Perfil atualizado.')`: grava, revalida a sessão, reaplica as permissões e atualiza o nome e o avatar na barra (`aplicarPermissoes`), e exibe "Perfil atualizado.".

**Fluxos alternativos / de exceção**

- A1. Nome inválido (vazio, mais de 60 caracteres ou com caracteres de controle): o erro aparece sob o campo (`perfil-nome-erro`), o campo recebe `aria-invalid` e foco (`marcarInvalido`); nada é gravado.
- A2. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` "O navegador não conseguiu salvar os dados de acesso." (`notify`).
- A3. O usuário sumiu do acesso (outra aba): a sessão é encerrada (`encerrarSessao`).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).

**Pós-condições:** o nome do usuário foi gravado em `stocklab.acesso.v15`; nenhuma sessão é derrubada.

**Regras de negócio:** R36.

**Rastreabilidade:** `salvarNome`, `salvarAcesso`, `acessoAtual`, `validarNomeExibicao`; HTML em `perfil-nome-form`.

**Defeitos:** nenhum conhecido.

### UC-17 — Trocar a própria senha

- **Atores:** Administrador, Gestor e Operador.
- **Objetivo:** trocar a senha do usuário da sessão.
- **Gatilho:** botão "Trocar senha" (`perfil-senha-salvar`), no formulário `perfil-senha-form`.
- **Pré-condição:** sessão válida e a aba Configurações aberta.
- **Permissão:** nenhuma além da sessão (`sessaoOuEncerrar`).

**Fluxo principal**

1. A pessoa informa a senha atual, a nova senha e a confirmação e envia o formulário; o listener chama `trocarSenha` por `comTrava` (`comTrava`), que permite um envio por vez e desabilita o botão enquanto o hash é calculado (`gestaoOcupada`).
2. `trocarSenha` limpa os erros (`limparErros`) e confere a sessão (`sessaoOuEncerrar`).
3. O sistema confere a **senha atual** com o PBKDF2 (`senhaConfere`).
4. O sistema valida a nova senha e a confirmação (`validarSenha`).
5. O sistema calcula a nova credencial (`novaCredencial`) e, como o cálculo leva tempo, reconfere a sessão e relê o acesso (`sessaoOuEncerrar`; `acessoAtual`).
6. O sistema localiza o usuário ativo (`find`), troca `salt`, `hash` e `iteracoes` (`Object.assign`) e **sobe a geração** (`u.geracao += 1`).
7. O sistema grava com `salvarAcesso(acesso, 'Senha alterada.', u)` (`salvarAcesso`): a sessão **desta aba** é regravada com a nova geração (`gravarSessao`), de modo que ela continua aberta; exibe "Senha alterada." e limpa os três campos (`campos`).

**Fluxos alternativos / de exceção**

- A1. Senha atual errada: o campo é limpo e o erro "A senha atual não confere." aparece sob a seção (`marcarInvalido`; mensagem em `A senha atual não confere.`).
- A2. Nova senha inválida (menos de 8 ou mais de 128 caracteres, só espaços, confirmação diferente): o erro aparece e o foco vai ao campo certo (`marcarInvalido`).
- A3. Falha ao calcular a credencial: toast `FALHA_GRAVAR_ACESSO` (`notify`).
- A4. O usuário foi desativado ou apagado enquanto o hash era calculado: a sessão é encerrada (`encerrarSessao`).
- A5. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` (`notify`) e os campos permanecem.
- A6. Sessão encerrada em outra aba: a página recarrega para o login.

**Pós-condições:** o usuário tem nova credencial e `geracao` uma unidade maior; as **outras abas** do mesmo usuário caem na próxima verificação (`u.geracao !== sessao.geracao`) ou no evento `storage`; esta aba continua aberta.

**Regras de negócio:** R33, R36.

**Rastreabilidade:** `trocarSenha`, `comTrava`, `senhaConfere`, `novaCredencial`, `salvarAcesso`, `validarSenha`; HTML em `perfil-senha-form`.

**Defeitos:** nenhum conhecido.

### UC-18 — Gerenciar usuários

- **Atores:** Administrador.
- **Objetivo:** criar usuários, mudar o perfil, ativar e desativar e redefinir a senha de outras pessoas.
- **Gatilho:** a seção "Usuários" da aba Configurações (`painel-usuarios`), visível só com a permissão (`painel-usuarios`). Desde a parte 4 do cartão 30, perfil, ativar ou desativar e redefinir senha ficam no detalhe do usuário escolhido na lista "Permissões por integrante" (`int-lista`, `int-detalhe`); a tabela de usuários deixou de existir.
- **Pré-condição:** sessão válida de um usuário com `gerenciar_usuarios` (só o Administrador, fixa).
- **Permissão:** `gerenciar_usuarios`, conferida por `exigir` ou `exigirOuFechar` em cada sub-fluxo.

**Fluxo principal (cada sub-fluxo é independente)**

*Criar usuário*

1. A pessoa preenche usuário, nome, perfil, senha inicial e confirmação e envia o formulário (`novo-usuario-form`); o listener chama `criarUsuario` por `comTrava` (`novo-usuario-form`).
2. `criarUsuario` confere a permissão (`exigir`), relê o acesso (`acessoAtual`) e valida usuário, nome e perfil (`validarNovoUsuario`) e a senha (`validarSenha`).
3. O sistema calcula a credencial (`novaCredencial`) e, depois do hash, confere de novo a permissão (`exigir`), relê o acesso (`acessoAtual`) e revalida o usuário contra a lista atual (`validarNovoUsuario`), porque outra aba pode ter mudado usuários ou permissões nesse tempo.
4. O sistema usa `proximoIdUsuario` como id, inclui o usuário com `ativo: true` e `geracao: 0` e sobe o contador (`proximoIdUsuario`; `ativo: true`; `geracao: 0`; `proximoIdUsuario`).
5. O sistema grava e exibe "Usuário <usuário> criado." (`salvarAcesso`) e limpa o formulário (`reset`).

*Mudar o perfil*

6. A pessoa escolhe outro perfil no seletor do detalhe (`int-perfil`, `data-perfil-de`); o evento `change` chama `mudarPerfil` (`int-detalhe`). Se o usuário tem permissões personalizadas, o app abre antes um diálogo de confirmação (`perfil-dialog`) avisando que elas serão descartadas; Cancelar ou Esc mantém tudo.
7. `mudarPerfil` confere a permissão (`exigir`), relê o acesso (`acessoAtual`) e valida com `validarAlteracaoUsuario`, que recusa deixar a lista sem administrador ativo.
8. O sistema troca o perfil e grava com "Perfil de <usuário> alterado para <perfil>." (`salvarAcesso`). O perfil novo vale na próxima ação do usuário; nenhuma sessão é derrubada.

*Ativar ou desativar*

9. A pessoa clica em "Desativar" ou "Ativar" (`data-alternar-ativo`); o listener chama `alternarAtivo` (`int-detalhe`).
10. `alternarAtivo` confere a permissão (`exigir`), valida a mudança com `validarAlteracaoUsuario` e grava com "Usuário <usuário> ativado." ou "desativado." (`salvarAcesso`). Desativar derruba as sessões do usuário, porque `sessaoValida` devolve `null` quando `u.ativo !== true`.

*Redefinir a senha de outra pessoa*

11. A pessoa clica em "Redefinir senha" na linha de outro usuário (`data-redefinir-senha`); `abrirRedefinirSenha` confere a permissão (`exigir`) e abre o diálogo (`senha-usuario-dialog`; `showModal`).
12. A pessoa informa a nova senha e a confirmação e envia (`senha-usuario-form`); o listener chama `redefinirSenha` por `comTrava` (`senha-usuario-form`).
13. `redefinirSenha` confere a permissão antes e depois do hash (`exigirOuFechar`), valida a senha (`validarSenha`) e calcula a credencial (`novaCredencial`).
14. O sistema troca a credencial do alvo e **sobe a geração** dele (`alvo.geracao += 1`), grava com "Senha de <usuário> redefinida." (`salvarAcesso`) e fecha o diálogo (`close`). As abas abertas pelo alvo caem.

**Fluxos alternativos / de exceção**

- A1. Dados inválidos na criação (usuário fora de `a-z 0-9 . _ -` com 3 a 32 caracteres, repetido, nome vazio ou longo, perfil inválido, senha curta): o erro aparece em `novo-usuario-erro` e o campo certo recebe foco (`marcarInvalido`).
- A2. **Último administrador:** mudar o perfil ou desativar o último administrador ativo é recusado com "É preciso manter pelo menos um administrador ativo." (`É preciso manter pelo menos um administrador ativo.`); o toast aparece e a tabela é redesenhada com o valor gravado (`notify`; `renderPerfil`) (R35).
- A3. O administrador **não redefine a própria senha** pela tabela: a linha do próprio usuário não tem o botão (`data-redefinir-senha`) e, se a ação for disparada, o toast é `USE_MEU_PERFIL` "Para trocar a sua senha, use Meu perfil." (`notify`). A troca da própria senha é o UC-17.
- A4. Usuário alvo apagado ou alterado em outra aba: toast "Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva." e a tabela é redesenhada (`validarAlteracaoUsuario([], id, {})`, em `abrirRedefinirSenha`, e `validarAlteracaoUsuario(acesso.usuarios, id, {})`, em `redefinirSenha`).
- A5. Sem permissão: a seção "Usuários" não aparece (`painel-usuarios`). Se a ação for disparada mesmo assim, `exigir` mostra o toast `Seu perfil não tem permissão para gerenciar usuários e permissões.` (`semPermissao`). O diálogo de senha aberto é fechado por `aplicarPermissoes` ou por `exigirOuFechar` (`senha-usuario-dialog`).
- A6. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO` e a matriz e a tabela são redesenhadas com o que está gravado (`gravarAcesso`).
- A7. Sessão encerrada em outra aba: a página recarrega para o login.

**Pós-condições:** o acesso `stocklab.acesso.v15` foi atualizado. Redefinir a senha e desativar o usuário derrubam as sessões do alvo; mudar o perfil não derruba nenhuma.

**Regras de negócio:** R33, R34, R35, R36.

**Rastreabilidade:** `criarUsuario`, `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha`, `validarNovoUsuario`, `validarAlteracaoUsuario`; HTML em `painel-usuarios`.

**Defeitos:** nenhum conhecido.

### UC-19 — Configurar permissões por perfil

- **Atores:** Administrador.
- **Objetivo:** escolher quais das cinco permissões configuráveis o Gestor e o Operador têm.
- **Gatilho:** botão "Salvar permissões" (`permissoes-salvar`), na seção "Padrões por perfil" (`painel-permissoes`, antes "Permissões por perfil"). As permissões de uma pessoa em particular são ajustadas em "Permissões por integrante" (`int-salvar`, `permissoesIndividuais`; ver `acesso-e-perfis.md`, seção 9).
- **Pré-condição:** sessão válida de um usuário com `gerenciar_usuarios`.
- **Permissão:** `gerenciar_usuarios` (`exigir`).

**Fluxo principal**

1. `renderPerfil` desenha a matriz em `permissoes-tabela`: uma linha por permissão configurável (`PERMISSOES_CONFIGURAVEIS`), com a coluna do Administrador marcada e desabilitada (`Administrador: ${ROTULOS_PERMISSAO[p]} (fixo)`) e uma caixa para o Gestor e outra para o Operador (`caixa`). A linha de `gerenciar_usuarios` mostra "—" nas colunas do Gestor e do Operador, pois não é configurável (`ROTULOS_PERMISSAO.gerenciar_usuarios`).
2. A pessoa marca e desmarca as caixas e clica em "Salvar permissões"; o listener chama `salvarPermissoes` (`permissoes-salvar`).
3. `salvarPermissoes` lê as marcas **antes** de conferir a permissão, porque `exigir` redesenha a aba com o que está gravado (`marcadas`; `exigir`).
4. O sistema valida a configuração (`validarPermissoes`): só ids configuráveis, em ordem canônica, sem repetição.
5. O sistema relê o acesso (`acessoAtual`), troca `acesso.permissoes` (`acesso.permissoes`) e grava com "Permissões salvas." (`salvarAcesso`).
6. O sistema redesenha a tela (`render`), e `aplicarPermissoes` (chamada por `salvarAcesso`) mostra ou esconde os botões desta aba conforme as novas permissões do usuário atual.

**Fluxos alternativos / de exceção**

- A1. Configuração inválida (dados alterados por fora): toast "Permissões inválidas." (`notify`).
- A2. Falha ao gravar: toast `FALHA_GRAVAR_ACESSO`; a matriz volta ao que está gravado (`assinaturaMatriz`).
- A3. Sem permissão: a seção "Padrões por perfil" não aparece (`painel-permissoes`); se a ação for disparada, `exigir` mostra o toast de falta de permissão (`semPermissao`).
- A4. Sessão encerrada em outra aba: a página recarrega para o login (`sessaoOuEncerrar`).

**Pós-condições:** as permissões de Gestor e Operador foram gravadas. Nenhuma sessão é derrubada: o efeito vale na **próxima ação** de cada usuário, porque `exigir` relê a configuração a cada ação, e as outras abas atualizam os botões pelo evento `storage` (`storage`).

**Regras de negócio:** R34.

**Rastreabilidade:** `salvarPermissoes`, `renderPerfil`, `exigir`, `validarPermissoes`, `temPermissao`; HTML em `painel-permissoes`.

**Defeitos:** nenhum conhecido.

### UC-20 — Importar ou descartar os dados antigos do navegador

- **Atores:** Administrador (por padrão; outro perfil só com `restaurar` concedida). Servidor e Navegador como secundários.
- **Objetivo:** levar para o servidor o estoque que ficou só no `localStorage` do navegador (chaves `stocklab.demo.v15` ou `stocklab.demo.v14`, de quem usou a versão anterior), ou descartá-lo.
- **Gatilho:** faixa `#migracao-alert` ("Há dados salvos só neste navegador."), com os botões "Importar para o servidor" (`migracao-importar-btn`) e "Descartar" (`migracao-descartar-btn`).
- **Pré-condição:** sessão válida, dados carregados do servidor e dados antigos legíveis ou não no navegador (`lerDadosAntigos`, chamada por `carregarInicial`).
- **Permissão:** `restaurar`; a faixa só aparece a quem a tem (`atualizarAvisoMigracao`).

**Fluxo principal — importar**

1. Na carga, `lerDadosAntigos` lê a chave `stocklab.demo.v15` ou, se não houver, a `stocklab.demo.v14` (esta só se a v15 nunca foi importada nem descartada), valida (`validarDadosV15`) ou converte (`migrarV14paraV15`) para contar os produtos e as movimentações. É o único ponto da tela que toca no `localStorage` do estoque, e só lê.
2. A faixa mostra a versão e as contagens: "Há dados salvos só neste navegador (versão 1.5): N produtos e M movimentações. Eles não estão no servidor.".
3. A pessoa clica em "Importar para o servidor"; `abrirImportacao` confere a permissão, relê a chave (`migracaoPendente`) e abre o diálogo `importar-dialog`, com a descrição e o aviso "Isto substitui os dados do servidor (X produtos e Y movimentações agora). O servidor guarda um backup dos dados atuais.", foco em "Cancelar".
4. A pessoa clica em "Substituir dados do servidor" (`importar-confirm-btn`); `importarDadosAntigos` confere a permissão e a chave de novo, e `enviar` mostra "Carregando..." (`importar-carregando`).
5. A tela envia `POST /api/dados/importar` com o JSON (`apiImportarDados`). O servidor reconhece o formato (v1.5 ou v1.4, que passa por `migrarV14paraV15`), valida tudo, substitui o `dados.js` inteiro (o anterior vai para `backup/`) e responde com o `formato` e, na v1.4, o `relatorio` da migração (UC-12; ver [modelo-de-dados.md](modelo-de-dados.md), seção 4.1).
6. A tela relê os dados, **renomeia** a chave antiga para `<chave>.importado` (`guardarDadosAntigos`; a cópia não é apagada), fecha o diálogo, esconde a faixa e exibe "Dados do navegador importados para o servidor: N produtos e M movimentações.".

**Fluxo principal — descartar**

1. A pessoa clica em "Descartar" (`descartarDadosAntigos`); a tela confere a permissão e a chave (`migracaoPendente`).
2. A tela renomeia a chave para `<chave>.descartado` (`guardarDadosAntigos`), esconde a faixa e exibe o aviso "Dados do navegador descartados. Uma cópia ficou guardada neste navegador (<chave>.descartado).". O servidor não é chamado.

**Fluxos alternativos / de exceção**

- A1. Dados antigos ilegíveis: a faixa informa "...mas não puderam ser lidos e não podem ser importados." e só mostra "Descartar" (`corpo` nulo).
- A2. **Importação recusada** (formato inválido, produto sem nome, SKU repetido, preço fora do domínio etc.): o servidor responde 400 com a lista de problemas e a mensagem "Nada foi alterado."; a importação é **tudo ou nada**. A tela mostra a mensagem em toast e mantém a chave e o diálogo.
- A3. Servidor indisponível: toast "Servidor indisponível. Nada foi salvo."; o diálogo continua aberto.
- A4. Corpo maior que 5 MB: recusado pela API.
- A5. Servidor iniciado com `STOCKLAB_IMPORTACAO=0`: 403 "Importar dados do navegador está desativado neste servidor (STOCKLAB_IMPORTACAO=0)."; o botão continua aparecendo.
- A6. Outra aba já importou ou descartou: `migracaoPendente` relê a chave, esconde a faixa e avisa "Os dados salvos neste navegador já foram importados ou descartados em outra aba.".
- A7. A importação deu certo, mas o navegador não conseguiu renomear a chave: aviso "Os dados foram importados, mas o navegador não conseguiu marcar a cópia antiga como importada. O aviso pode voltar.".
- A8. Descartar sem conseguir guardar a cópia: erro "O navegador não conseguiu guardar a cópia. Os dados continuam salvos como estavam.".
- A9. Cancelar: ver UC-11.
- A10. Sem permissão: a faixa não aparece; se a ação for disparada, `exigir` mostra o toast de permissão.

**Pós-condições:** importar: o `dados.js` passa a ter os dados do navegador e a chave antiga fica como `.importado`; descartar: o servidor não muda e a chave fica como `.descartado`. Nada é apagado do navegador.

**Regras de negócio:** R01, R27, R34.

**Rastreabilidade:** `lerDadosAntigos`, `guardarDadosAntigos`, `migracaoPendente`, `atualizarAvisoMigracao`, `abrirImportacao`, `importarDadosAntigos`, `descartarDadosAntigos`, `apiImportarDados`; no servidor, `POST /api/dados/importar` e `importarDados`; HTML em `migracao-alert` e `importar-dialog`; teste `test/unit/sem-armazenamento-local.test.js`.

## 5. Diagrama de sequência — Registrar movimentação (UC-07)

```mermaid
sequenceDiagram
  actor U as Pessoa com movimentar
  participant UI as index.html
  participant JS as app.js
  participant API as API (server)
  participant DB as dados.js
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
    JS->>JS: aplicarMovimentacao(p, type, quantity) com o saldo da tela
    alt quantidade inválida, saída acima do saldo, produto ou tipo inválido
      JS-->>U: erro sob o campo, diálogo aberto (nada é enviado)
    else conferência local certa
      JS->>UI: enviar(): botão desabilitado e "Carregando..."
      JS->>API: POST /api/movimentacoes {produtoId, tipo, quantidade, observacao}
      alt servidor sem resposta
        JS-->>U: toast "Servidor indisponível. Nada foi salvo." e faixa de servidor
      else 404, 422 ou 400
        API-->>JS: erro com o campo
        JS->>API: GET /api/produtos e /api/movimentacoes (releitura, no 404 e no 422)
        JS-->>U: erro sob o campo, diálogo aberto
      else 201
        API->>API: fila: registrarMovimentacao com o saldo gravado
        API->>DB: backup do arquivo atual e gravação atômica
        API-->>JS: movimentação e saldoApos
        JS->>API: GET /api/produtos e /api/movimentacoes
        JS->>UI: render() e close() do diálogo
        JS-->>U: toast "Movimentação registrada com sucesso."
      end
    end
  end
```

Leitura do diagrama: os ramos de erro encerram a função sem gravar e com o diálogo aberto. Quem decide é o servidor, com o saldo gravado: se o saldo mudou em outro navegador, a saída que a tela aceitou volta como 422 e a tela relê os dados. Na falha de gravação do servidor (500) a memória do servidor não muda e a tela mostra o erro, sem a mensagem de sucesso.

## 6. Diagrama de sequência — Excluir produto (UC-06)

```mermaid
sequenceDiagram
  actor U as Pessoa com produto_excluir
  participant UI as index.html
  participant JS as app.js
  participant API as API (server)
  U->>UI: Clica em Excluir na linha do produto
  UI->>JS: removeProduct(id)
  JS->>JS: exigir('produto_excluir')
  JS->>UI: abre remove-dialog (descrição, aviso se há movimentações), foco em Cancelar
  alt Cancelar, ✕ ou Esc
    U->>UI: fecha o diálogo
    UI->>JS: evento close - restoreRemoveFocus
  else Confirma
    U->>UI: Clica em Excluir produto ou Excluir mesmo assim
    UI->>JS: confirmRemoveProduct()
    JS->>JS: exigirOuFechar('produto_excluir')
    alt produto não existe mais na tela
      JS->>UI: alerta "Produto não encontrado" e botão Fechar (nada enviado)
    else existe
      JS->>UI: enviar(): "Carregando..."
      JS->>API: DELETE /api/produtos/:id (com confirmar=true se há movimentações)
      alt servidor sem resposta ou erro 500
        JS-->>U: toast de erro, diálogo aberto
      else 404
        JS->>UI: releitura e alerta "Produto não encontrado" com Fechar
      else 409 confirmar (apareceram movimentações)
        JS->>UI: releitura, aviso atualizado e toast "O histórico do produto mudou..."
      else 204
        JS->>API: GET /api/produtos e /api/movimentacoes
        JS->>UI: render(), fecha o diálogo
        JS-->>U: toast "Produto excluído."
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

Vale para `product-dialog` (UC-04, UC-05), `remove-dialog` (UC-06), `movement-dialog` (UC-07), `importar-dialog` (UC-20) e `senha-usuario-dialog` (UC-18). Os diálogos que falam com o servidor ficam abertos, com "Carregando...", até a resposta; um erro da API os mantém abertos.

```mermaid
stateDiagram-v2
  [*] --> Fechado
  state "Aberto" as Aberto
  Fechado --> Aberto: "showModal depois de exigir a permissão"
  Aberto --> Aberto: "submit inválido, erro da API ou servidor indisponível"
  Aberto --> Fechado: "submit válido e API respondeu com sucesso"
  Aberto --> Fechado: "Cancelar, X, Fechar ou Esc"
  Aberto --> Fechado: "permissão perdida ou sessão encerrada"
```

Notas:

- "submit inválido" cobre a validação do JS: erros por campo (campos do produto em `mostrarErrosProduto`; quantidade em `marcarInvalido`; senha da redefinição em `marcarInvalido`) e o toast "Revise os campos do produto." (`notify`). Os formulários têm `novalidate`, de modo que o navegador não bloqueia o envio.
- Os formulários de produto, movimentação e senha usam `method="dialog"` (`product-form`; `movement-form`; `senha-usuario-form`), mas `event.preventDefault()` (nas funções `saveProduct` e `saveMovement`) impede o fechamento automático: o diálogo só fecha pelo `close()` do JS em caso de sucesso. O diálogo de exclusão não é um formulário: fecha, em `confirmRemoveProduct`, pelo `close()`.
- Esc fecha o `<dialog>` nativamente (comportamento do navegador, não do `app.js`).
- Um diálogo aberto fecha sozinho quando a pessoa perde a permissão correspondente (`close`, em `aplicarPermissoes`) ou quando `exigirOuFechar` nega a ação (`close`).

## 8. Rastreabilidade final

| UC | Funções | Permissão | Regras | Defeitos | Cartão ou issue |
|---|---|---|---|---|---|
| UC-01 Consultar painel | `iniciarPainel`, `carregarInicial`, `carregarDados`, `desenharPainel`, `comProtecao`, `linhaMovimentoPainel` | só sessão válida | R02, R03, R09, R20, R21, R22, R23, R28 | D3 (corrigido), D7 (parcial), D13 | #2, #23, #29 |
| UC-02 Navegar entre seções | `tab`, `renderPerfil` | só sessão válida | R25 | D11 (corrigido) | #29 |
| UC-03 Buscar e filtrar produtos | `filtered`, `renderProducts`, `filtrarProdutos` | só sessão válida | R20, R24, R25, R28 | D9 (corrigido), D14 | - |
| UC-04 Cadastrar produto | `openProduct`, `saveProduct`, `falhaDeProduto`; servidor: `criarProduto` | `produto_editar` | R05, R06, R07, R08, R09, R10, R34 | D8 e D10 (corrigidos) | #5, #23 (cartão 21) |
| UC-05 Editar produto | `openProduct`, `saveProduct`, `falhaDeProduto`; servidor: `atualizarProduto` | `produto_editar` | R05, R06, R07, R08, R09, R11, R18, R34 | D2, D6 e D8 (corrigidos) | #3, #23 (cartão 21) |
| UC-06 Excluir produto | `removeProduct`, `confirmRemoveProduct`, `falhaDeRemocao`, `restoreRemoveFocus`; servidor: `excluirProduto` | `produto_excluir` | R12, R18, R34 | D4 e D5 (corrigidos) | #4, #5 |
| UC-07 Registrar movimentação | `openMovement`, `saveMovement`, `falhaDeMovimentacao`, `updateMovementBalance`; servidor: `registrarMovimentacao` | `movimentar` | R10, R13, R14, R15, R16, R17, R18, R19, R34 | D1 e D5 (corrigidos), D7 (parcial) | #1, #5, #29 |
| UC-08 Consultar histórico | `renderMovements`, `linhaMovimentoTabela`, `produtoDaMovimentacao` | só sessão válida | R18, R19, R28 | D5 (corrigido), D7 (parcial) | #5, #29 |
| UC-09 Exportar CSV | `exportCsv`, `filtered`, `montarCsvProdutos` | `exportar` | R25, R26, R34 | D9 e D12 (corrigidos) | - |
| UC-10 Restaurar dados | `restaurarDados`, `apiRestaurarDados`; servidor: `dadosExemplo` | `restaurar` | R01, R27, R34 | - | #30, #17 |
| UC-11 Cancelar ou fechar diálogo | listener de `data-close`, `restoreRemoveFocus` | só sessão válida | - | - | - |
| UC-12 Manter os dados no servidor | `atualizar`, `gravar`, `carregar` (`dados.repository.js`) | incluído nos demais | R01, R02, R03, R04 | D5 (corrigido) | #5, #17 |
| UC-13 Entrar no sistema | `entrarComSenha`, `senhaConfere`, `lerTentativas` | nenhuma | R30, R31, R33 | - | #30 |
| UC-14 Primeiro acesso | `criarAdministrador`, `novaCredencial`, `gravarAcesso` | nenhuma (só sem usuários) | R32, R36 | - | #30 |
| UC-15 Sair | `encerrarSessao` | só sessão válida | R33 | - | #30 |
| UC-16 Alterar o nome de exibição | `salvarNome`, `salvarAcesso` | só sessão válida | R36 | - | #30 |
| UC-17 Trocar a própria senha | `trocarSenha`, `comTrava` | só sessão válida | R33, R36 | - | #30 |
| UC-18 Gerenciar usuários | `criarUsuario`, `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha`, `redefinirSenha` | `gerenciar_usuarios` | R33, R34, R35, R36 | - | #30 |
| UC-19 Configurar permissões por perfil | `salvarPermissoes`, `validarPermissoes` | `gerenciar_usuarios` | R34 | - | #30 |
| UC-20 Importar ou descartar dados antigos do navegador | `lerDadosAntigos`, `abrirImportacao`, `importarDadosAntigos`, `descartarDadosAntigos`, `guardarDadosAntigos`; servidor: `importarDados` | `restaurar` | R01, R27, R34 | - | #17 |

Observação: D13 (dados de demonstração inconsistentes, `dadosExemplo`) e D14 (foco da busca sem indicador e variáveis CSS sem uso, `styles.css` `.caixa-busca input` e `:root`) não pertencem a um caso de uso específico; ver [app-js.md](app-js.md) e [css.md](css.md).
