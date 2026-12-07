# StockLab v1.5 — Roteiro de testes de regressão (1ª entrega)

**Objetivo:** confirmar que as 5 demandas da v1.5 funcionam e que o resto do sistema continua igual.
**Como executar:** subir o servidor em modo demonstração (`npm run dev`, ou `STOCKLAB_DEMO=1 npm start`; com `npm start` puro "Restaurar dados" responde 403, pois vem desligado por padrão) e abrir <http://127.0.0.1:3000> no Chrome e no Firefox (a tela não funciona mais por `file://`, cartão 15); usar "Restaurar dados" antes de cada bloco. Executar em largura de desktop e em largura de celular (DevTools, 390 px).
**Execução automatizada:** `npm test` (unitários + e2e em Chromium headless do Playwright); o roteiro inteiro está em `test/e2e/roteiro.e2e.test.js` (RT1–RT8), em desktop 1280×800 e celular emulado 390×844. A emulação não substitui o celular real.
**Campo de preço:** é `type="number"`; o separador decimal aceito depende do navegador e do idioma. Digitar `99,90` ou `99.90` conforme o que o campo aceitar. Os testes automatizados digitam com ponto.
**CSV:** o arquivo de produtos tem BOM UTF-8, separador `;`, quebra de linha CRLF, todas as células entre aspas e vírgula decimal; as colunas são `SKU`, `Nome`, `Categoria`, `Preço unitário (R$)`, `Estoque`, `Valor total (R$)` e `Situação`, e o nome é `stocklab-produtos-AAAA-MM-DD.csv` (data local). Os resultados esperados de T3.3 e T3.8 abaixo são esses.
**Edição do produto:** o campo "Quantidade" fica somente leitura na edição; o saldo só muda por movimentação ou ajuste (premissa de 04/12/2026). Os casos T3.x só mudam o preço.
**Casos T5.4 e T5.5:** pressupõem dados antigos no `localStorage` (chaves `stocklab.demo.v14` e `stocklab.demo.v15`); colocá-los pelo console do navegador (F12) em <http://127.0.0.1:3000> e recarregar. Não há mais leitura por `file://`.
**Dados de partida (restaurados):** 8 produtos, 61 unidades, 3 movimentações. Produtos em alerta: **4** nos testes automatizados, que fixam o relógio em 20/11/2026; numa execução manual feita **depois de 25/11/2026** são **3**, porque o histórico de saídas do Mouse (18/11) passa de 7 dias, o estoque mínimo dele deixa de ser o padrão (5) e vira o calculado (2), e com 3 un. ele aparece "Disponível" (regra do estoque mínimo, cartão 11; ver o LEIA-ME).

| Produto | SKU | Preço | Estoque |
|---|---|---|---|
| Notebook Slim 14 | INF-101 | 2899,90 | 7 |
| Mouse sem fio Pro | ACE-202 | 89,90 | 3 |
| Teclado compacto | ACE-203 | 159,90 | 12 |
| Caderno executivo A5 | ESC-104 | 27,50 | 4 |
| Monitor LED 24 | INF-105 | 829,00 | 2 |
| Caneta gel azul | ESC-106 | 7,90 | 28 |
| Hub USB-C | ACE-207 | 119,00 | 5 |
| Webcam Full HD | INF-108 | 249,00 | 0 |

## Alterações do roteiro (cartão 09, issue #11)

Resumo do que mudou em relação ao texto anterior (o texto antigo dos resultados esperados não é repetido aqui; o registro antigo continua no fim do documento).

- Cabeçalho: acrescentadas a linha "Execução automatizada" e a nota sobre o separador decimal do campo de preço.
- T1.3: agora com o ponto final da mensagem. T1.5: agora com o texto da mensagem.
- T2.1: acrescentada a legenda do card.
- T3.1: toast "Produto atualizado.". T3.2: valor esperado explícito (R$ 25.102,00). T3.3: formato exato da linha do CSV (na versão atual: preço com vírgula decimal, colunas de valor total e situação; ver T3.3 e T3.8).
- T3.4: era "Informe um preço maior que zero" (sem ponto final); agora o texto completo.
- T3.5: era só "Produto não encontrado"; agora o texto completo da mensagem.
- T3.6, T3.7 e T3.8: casos novos (teto de preço, 2 casas decimais, CSV após alterações). Nenhum caso foi renumerado.
- T4.1: título, texto do diálogo e botões. T4.3: toast "Produto excluído." e contador. T4.5: foco dentro do diálogo e produto mantido após Esc. T4.4: aviso literal (singular e plural) e botão "Excluir mesmo assim".
- T5.2: chip e detalhe "id N". T5.4: aviso de migração literal, complemento e rótulos; chave v14 mantida. T5.5: aviso literal e cópia em `stocklab.demo.v15.corrompido`.
- R1: títulos literais das 4 abas e só a seção da aba aberta visível. R2 e R5: textos dos avisos. R6: detalhado com o que é verificado (antes: "Menu vira barra horizontal; tabelas rolam; diálogos cabem na tela").
- Novas seções: "Cobertura automatizada (Coberto por)", "Registro da execução automatizada" e "Registro manual (pendente)". A tabela "Registro de execução" anterior foi preservada como histórico.

## Demanda 1 — Saída reduz o saldo

| ID | Passos | Resultado esperado |
|---|---|---|
| T1.1 | Registrar **saída de 2** do Mouse (saldo 3) | Saldo do Mouse = **1**; histórico mostra a saída; "Unidades em estoque" cai de 61 para 59 |
| T1.2 | Registrar **entrada de 5** do Mouse (saldo 1) | Saldo = 6 |
| T1.3 | Registrar **saída de 7** do Mouse (saldo 6) | Bloqueada com a mensagem "Saída de 7 un. maior que o saldo atual (6 un.) de Mouse sem fio Pro."; saldo continua 6; nada entra no histórico |
| T1.4 | Registrar **saída de 6** do Mouse (saldo 6) | Saldo = 0; situação vira "Sem estoque"; aparece em "Estoque em atenção" |
| T1.5 | Quantidade 0, negativa ou decimal | Recusada com a mensagem "Informe uma quantidade inteira maior que zero."; nada muda |
| T1.6 | Entrada em produto com saldo 0 (Webcam) de 3 | Saldo = 3; situação "Estoque baixo" |

## Demanda 2 — Valor em estoque

| ID | Passos | Resultado esperado |
|---|---|---|
| T2.1 | Abrir a Visão geral com dados restaurados | "Valor em estoque" = **R$ 25.072,00**; legenda do card: "Soma de preço × quantidade em estoque." |
| T2.2 | Registrar saída de 2 do Mouse (R$ 89,90) | Valor cai R$ 179,80 → R$ 24.892,20 |
| T2.3 | Registrar entrada de 12 da Caneta (R$ 7,90) | Valor sobe R$ 94,80 |
| T2.4 | Excluir todos os produtos | Valor = R$ 0,00 |

## Demanda 3 — Edição salva o preço

| ID | Passos | Resultado esperado |
|---|---|---|
| T3.1 | Editar o Mouse: preço 89,90 → 99,90 e salvar | Aviso "Produto atualizado."; tabela mostra R$ 99,90; **continua** após recarregar a página |
| T3.2 | Conferir o card de valor após T3.1 | Valor reflete o novo preço (3 un. × R$ 10,00 a mais: R$ 25.102,00) |
| T3.3 | Exportar CSV após T3.1 | Cabeçalho `"SKU";"Nome";"Categoria";"Preço unitário (R$)";"Estoque";"Valor total (R$)";"Situação"` e linha do Mouse com o preço novo, vírgula decimal e sem R$: `"ACE-202";"Mouse sem fio Pro";"Acessórios";"99,90";"3";"299,70";"Estoque baixo"`; a linha antiga (`"89,90"`) não aparece mais. A coluna `Situação` do Mouse é a dos testes automatizados (relógio em 20/11/2026); numa execução manual depois de 25/11/2026 ela sai `"Disponível"` (mínimo calculado 2, ver "Dados de partida"). `Preço unitário`, `Estoque` e `Valor total` não dependem da data |
| T3.4 | Editar com preço 0 ou negativo | Erro no campo: "Informe um preço maior que zero."; o diálogo continua aberto e não salva |
| T3.5 | Abrir a edição em duas abas, excluir o produto numa e salvar na outra | Mensagem "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva."; não mostra "Produto atualizado." e o Mouse não volta a existir |
| T3.6 | Editar com preço 1000000,01 | Erro no campo: "Informe um preço de até R$ 1.000.000,00."; não salva |
| T3.7 | Editar com preço 89,955 | Erro no campo: "Informe o preço com no máximo 2 casas decimais."; não salva |
| T3.8 | CSV após alterações: saída de 2 do Mouse, entrada de 12 da Caneta, preço do Mouse 99,90, excluir a Webcam; exportar o CSV (sem filtro) | Card "Valor em estoque" = **R$ 24.997,00**; CSV com cabeçalho + 7 produtos (linhas separadas por CRLF), Mouse `"ACE-202";"Mouse sem fio Pro";"Acessórios";"99,90";"1";"99,90";"Estoque baixo"`, Caneta `"ESC-106";"Caneta gel azul";"Escritório";"7,90";"40";"316,00";"Disponível"` e sem INF-108; o mesmo CSV depois de recarregar a página |

## Demanda 4 — Exclusão com confirmação

| ID | Passos | Resultado esperado |
|---|---|---|
| T4.1 | Clicar "Excluir" na Webcam | Diálogo "Excluir produto?" com o texto "Excluir Webcam Full HD (INF-108)? Esta ação não pode ser desfeita.", botões "Cancelar" e "Excluir produto" e o botão ✕ (Fechar); nada foi apagado ainda |
| T4.2 | Cancelar | Diálogo fecha; produto continua na lista |
| T4.3 | Confirmar | Produto some; aviso "Produto excluído."; a Visão geral passa a mostrar 7 produtos |
| T4.4 | Excluir o Mouse (tem movimentações) | Diálogo mostra o aviso "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." (com N movimentações: "Este produto tem N movimentações registradas. …"); o botão de confirmar vira "Excluir mesmo assim" |
| T4.5 | Teclado: abrir o diálogo, tab até o botão, Esc | Foco visível dentro do diálogo; Esc cancela e o produto continua na lista |

## Demanda 5 — Movimentação por id

| ID | Passos | Resultado esperado |
|---|---|---|
| T5.1 | Renomear o Mouse para "Mouse Gamer" | Histórico mostra "Mouse Gamer" nas movimentações antigas |
| T5.2 | Excluir um produto com movimentações | Histórico mostra o chip "Produto removido" e o detalhe "id N" (N = id do produto excluído; o Mouse tem id 2) |
| T5.3 | Cadastrar dois produtos com o mesmo nome e movimentar um | A movimentação aparece só no produto certo |
| T5.4 | **Migração (cartão 15):** colocar no `localStorage` a chave `stocklab.demo.v14` com dados antigos e abrir o sistema pelo servidor | Faixa "Há dados salvos só neste navegador (versão 1.4): N produtos e M movimentações. Eles não estão no servidor."; "Importar para o servidor" pede confirmação ("Isto substitui os dados do servidor"); depois de confirmar, os dados migrados aparecem na tela e no servidor, as movimentações apontam para o id correto, nenhum produto ou movimentação se perde e a chave vira `stocklab.demo.v14.importado` (a original deixa de existir, a cópia é mantida) |
| T5.5 | Dados corrompidos na chave nova | O sistema abre com os dados do servidor (8 produtos de exemplo), sem tela em branco, e a faixa diz "Há dados salvos só neste navegador (versão 1.5), mas não puderam ser lidos e não podem ser importados.", só com o botão "Descartar"; o conteúdo original continua na chave, que "Restaurar dados" não altera |

## Regressão (o que não pode mudar)

| ID | O que conferir | Esperado |
|---|---|---|
| R1 | Navegar pelas 4 abas principais (Configurações, a quinta, tem casos próprios em `acesso.e2e.test.js`) | Títulos e conteúdo corretos ("Visão geral do estoque", "Catálogo de produtos", "Entradas e saídas", "Conheça o StockLab"); só a seção da aba aberta fica visível |
| R2 | Cadastrar produto novo válido | Aviso "Produto cadastrado."; aparece na lista; contadores sobem |
| R3 | Buscar por "ACE" e filtrar por categoria | Lista filtrada |
| R4 | Exportar CSV com filtro ativo | Arquivo com só os itens filtrados |
| R5 | "Restaurar dados" (confirmar a pergunta do navegador; exige o modo demonstração: `npm run dev` ou `STOCKLAB_DEMO=1`) | Aviso "Dados da demonstração restaurados."; volta aos 8 produtos e 3 movimentações |
| R6 | Largura de celular (390 px; 360 px desde o cartão 20) | O menu fica no topo e quebra em linhas, com as 5 abas à vista sem rolar; as tabelas de Produtos e Movimentações viram cartões, com o rótulo da coluna ao lado de cada valor; a página não rola na horizontal em nenhuma aba (nem a 768 e 1280 px); os diálogos de movimentação, de produto e de exclusão cabem na tela (a automação confere a largura a 390 px e, a 360 px, também a altura e que os botões de ação ficam alcançáveis) |
| R7 | **Ajuste de inventário (cartão 22):** em Produtos, "Ajustar estoque" no Mouse (saldo 3); contagem 10 e motivo "Contagem mensal" | A prévia mostra "3 → 10 (+7)"; aviso "Ajuste registrado."; o saldo do Mouse vira 10; o histórico e a Visão geral mostram "Ajuste" com "+7" e o motivo. Sem motivo, contagem decimal, negativa ou igual ao saldo: erro no próprio campo e nada é gravado. O Operador não vê o botão |
| R8 | **Campos do estoque mínimo (cartão 11, #13):** cadastrar um produto com "Estoque mínimo manual" 12; depois editar e apagar o valor; editar o Mouse com prazo 0, 366 e 1,5 | Linha mostra "mín. 12 (manual)"; ao apagar o manual volta a "mín. 5 (padrão)"; prazo inválido mostra "Informe o prazo de reposição em dias, um inteiro de 1 a 365." no campo, com o foco nele, e não salva; em 390 px nada passa da largura da tela |
| R9 | **Configurações por perfil (cartão 30, #63):** entrar como Administrador, Gestor e Operador e abrir "Configurações" | Administrador: abas Meu perfil, Usuários e permissões e Liberação de acesso (com o número de pedidos pendentes, se houver); Gestor: Meu perfil, Solicitar acesso e Minhas solicitações; Operador: só Meu perfil. Setas, Home e End do teclado trocam de aba e levam o foco; o foco é visível |
| R10 | **Meu perfil (cartão 30):** em Meu perfil, mudar o nome; trocar a senha com a atual errada, com nova curta e com confirmação diferente; trocar a senha de verdade; conferir "Minhas permissões" | Usuário e perfil são somente leitura. Nome salvo: aviso "Perfil atualizado.". Os erros de senha aparecem no campo, com foco nele; senha trocada: "Senha alterada.". A lista mostra "Permitido" ou "Não permitido" para cada uma das 6 permissões, conforme o perfil |
| R11 | **Tema (cartão 30):** em Preferências, escolher Escuro, recarregar, sair, escolher Claro; com Sistema, mudar o modo do aparelho | O tema vale na hora, fica depois de recarregar (inclusive na tela de entrada), e com Sistema acompanha o aparelho; os textos continuam legíveis (contraste mínimo 4,5:1) |
| R12 | **Login (cartão 30):** com o Caps Lock ligado, digitar no campo Senha; clicar "Mostrar senha" e "Esqueci a senha"; errar a senha 5 vezes | Aviso "O Caps Lock está ativado. Confira as letras da senha." enquanto estiver ligado; a senha aparece e some; "Esqueci a senha" orienta a pedir ao administrador, sem alterar dados; depois da 5ª falha o botão fica desabilitado com "Aguarde 1 s…" e volta sozinho; a mensagem é sempre "Usuário ou senha inválidos." |
| R13 | **Migração dos dados de acesso (cartão 30):** gravar no `localStorage` os dados de acesso da versão 1 (`versao: 1`, usuários e matriz de permissões) e abrir o sistema | Os usuários, as senhas e a matriz continuam como estavam; a chave passa a `versao: 2` com `solicitacoes: []`, e o texto original fica em `stocklab.acesso.v15.v1` |
| R14 | **Solicitar acesso e Minhas solicitações (cartão 30, parte 2):** entrar como Gestor, abrir Configurações > Solicitar acesso, enviar um pedido de cada nível (Igual ao meu, Gestor personalizado, Funcionário); tentar usuário que já existe, pedido repetido, motivo vazio e personalizado sem permissão; abrir Minhas solicitações; entrar como Administrador e olhar o contador de Liberação de acesso; entrar como Operador | Os três níveis gravam o pedido e mostram "Pedido enviado ao administrador." com o formulário limpo; as permissões que o gestor não tem aparecem "Indisponível" e não se marcam; os erros aparecem no campo com foco nele; Minhas solicitações mostra o pedido como Pendente, do mais recente ao mais antigo (vazio: texto orientando a pedir); o contador do administrador sobe; Operador e Administrador não veem as abas do gestor; cabe em 390 px e no tema escuro |
| R15 | **Liberação de acesso (cartão 30, parte 3):** com um pedido pendente de um Gestor, entrar como Administrador, abrir Configurações > Liberação de acesso, conferir o cartão e **Aprovar** com senha curta, confirmação diferente e senha válida; entrar como a pessoa criada com a senha inicial; trocar a senha | O cartão mostra pessoa, usuário, quem pediu, nível, permissões, motivo e data; a senha inicial segue as regras de senha (erro no campo, com foco); o pedido some da fila e aparece em Últimas decisões como Aprovado; o contador baixa; a pessoa entra em Meu perfil com o aviso de senha inicial, não consegue abrir outras páginas até trocar a senha (e a nova não pode ser a inicial) e depois tem exatamente as permissões concedidas; o Gestor vê "Aprovado" e as permissões concedidas em Minhas solicitações |
| R16 | **Ajustar e aprovar e Recusar (cartão 30, parte 3):** em outro pedido, usar **Ajustar e aprovar** (desmarcar uma permissão; tentar não retirar nada, retirar todas e, pelo DevTools, marcar uma indisponível); em outro, **Recusar** sem motivo e com motivo | Só dá para retirar: as não pedidas aparecem "Indisponível — não foi pedida", Gerenciar usuários "Indisponível — nunca pode ser concedida por pedido"; sem retirada, "Nenhuma permissão foi retirada; use Aprovar."; lista vazia, "Marque pelo menos uma permissão."; forçar o DOM é recusado e nada é gravado; situação Ajustado com as permissões concedidas; recusa sem motivo: "Informe o motivo da recusa."; com motivo, o Gestor vê "Recusado" e o motivo |
| R17 | **Decisão com o acesso mudando (cartão 30, parte 3):** abrir Aprovar e, em outra aba, recusar o mesmo pedido, desativar o gestor, criar o usuário pedido ou tirar permissões do gestor; confirmar na primeira aba | Nada é gravado de forma errada: "Este pedido já foi decidido.", "O gestor que fez o pedido não está mais ativo; recuse o pedido.", "Este usuário já existe; recuse o pedido."; com o gestor sem uma das permissões, a aprovação sai como Ajustado, só com o que ele ainda tem (e pede nova confirmação se mudou com o diálogo aberto); sem nenhuma, só Recusar. Gestor e Operador não veem a aba. Diálogo com foco, Esc e foco de volta; cabe em 390 px e no tema escuro |
| R18 | **Permissões por integrante (cartão 30, parte 4):** como Administrador, em Configurações > Usuários e permissões, abrir um Gestor na lista, desmarcar "Excluir produtos" e marcar "Restaurar dados" (ainda sem salvar) e depois "Salvar permissões do integrante"; entrar como esse Gestor em outra aba; clicar em "Voltar ao padrão do perfil"; no Operador, marcar exatamente o padrão do perfil e salvar | A etiqueta "personalizada" aparece nas duas permissões que diferem do padrão assim que são marcadas; aviso "Permissões atualizadas."; o Gestor, ao entrar, perde os botões de excluir e ganha "Restaurar dados"; se já estava logado em outra aba, a tela dele muda sozinha. "Voltar ao padrão do perfil" devolve as caixas ao padrão, some as etiquetas e avisa "Permissões do integrante voltaram ao padrão do perfil."; marcar exatamente o padrão não deixa nada personalizado |
| R19 | **Administrador e Gerenciar usuários (cartão 30, parte 4):** abrir o Administrador na lista; abrir um Gestor e olhar "Gerenciar usuários e permissões"; pelo DevTools, liberar uma caixa do Administrador (ou a de Gerenciar usuários do Gestor) e salvar | Administrador: todas as caixas marcadas e bloqueadas, nota "Fixa — o administrador tem todas as permissões" e sem botão de salvar. Gerenciar usuários e permissões do Gestor: bloqueada, desmarcada, com a nota "Só o administrador tem". Forçar o DOM não adianta: "As permissões do administrador são fixas." ou "Permissões inválidas." e nada é gravado. Quem não é Administrador não vê a aba |
| R20 | **Busca, filtro e mudança de perfil (cartão 30, parte 4):** buscar "joao" (com usuário "João da Silva"), "ÁVILA", um nome que não existe e depois "Limpar busca"; filtrar por Gestor; mudar o perfil de um usuário com permissões personalizadas e cancelar, depois repetir e confirmar; mudar o perfil de um usuário sem personalização; abrir a aba em 390 px e no tema escuro | A busca ignora acento e maiúsculas e olha nome e usuário; o filtro por perfil se soma à busca; o resultado é anunciado ("N usuários na lista."); sem resultado: "Nenhum usuário encontrado para 'x'." e "Limpar busca" limpa e leva o foco ao campo. Com personalização, o app avisa que as permissões personalizadas serão descartadas: Cancelar (ou Esc) mantém tudo, confirmar muda o perfil e apaga as personalizadas; sem personalização muda direto. Lista e detalhe se empilham em 390 px sem rolagem horizontal; a etiqueta "personalizada" tem contraste AA nos dois temas; a lista funciona só com o teclado (Tab, Enter e Espaço). Com marcas não salvas, mudar o mesmo usuário em outra aba mostra "Os dados de <nome> mudaram em outra aba; suas alterações não salvas foram descartadas." e fecha o diálogo de perfil aberto |

**Fora do roteiro (anotado):** na execução do cartão 09 a tela ainda mostrava "VERSÃO 1.4" no cabeçalho (`index.html`, linha 29) e "1.4 (demonstração)" no campo Versão da aba Sobre (linha 48); o cartão 17 (issue #19) trocou os dois textos para 1.5. Não é falha de R1.

## Cobertura automatizada (Coberto por)

Cada linha mostra onde o caso é verificado por código. Unitário = `test/unit/regras.test.js`. E2E detalhado = arquivo › id do teste em `test/e2e/`. Roteiro = `test/e2e/roteiro.e2e.test.js` (RTn, rodado em desktop e em celular emulado). "Fica manual" lista o que só uma pessoa confere. Todos os casos continuam com a conferência manual em Firefox e em celular real pendente (ver o registro manual); a coluna só repete isso quando há um motivo específico.

| ID | Unitário (test/unit/regras.test.js) | E2E detalhado (arquivo › id) | Roteiro (test/e2e/roteiro.e2e.test.js) | Fica manual |
|---|---|---|---|---|
| T1.1 | U1 | movimentacao › E1 | RT1 | Firefox, celular real |
| T1.2 | U2 | movimentacao › E1 | RT1 | Firefox, celular real |
| T1.3 | U3 | movimentacao › E1 | RT1 | Firefox, celular real |
| T1.4 | U4 | movimentacao › E1 | RT1 | Firefox, celular real |
| T1.5 | U5–U7, U8, U9 | movimentacao › E2 | RT1 | Firefox, celular real |
| T1.6 | U11 | movimentacao › E3 | RT1 | Firefox, celular real |
| T2.1 | V1 | valor › EV1 | RT2 | Firefox, celular real |
| T2.2 | V6 | valor › EV2 | RT2 | Firefox, celular real |
| T2.3 | V6 | valor › EV3 | RT2 | Firefox, celular real |
| T2.4 | V2 | valor › EV4 | RT2 | Firefox, celular real |
| T3.1 | — | produto › EP1 | RT3 | Firefox, celular real |
| T3.2 | — | produto › EP2 | RT3 | Firefox, celular real |
| T3.3 | — | produto › EP3 | RT3 | Firefox, celular real |
| T3.4 | P2 | produto › EP4 | RT3 | Validação nativa do campo de preço no Firefox; celular real |
| T3.5 | — | produto › EP8 (também EP9, EP10) | RT3 | Firefox, celular real |
| T3.6 | P4 | produto › EP5 (preço 1000000.01), EP7 | RT3 | Validação nativa do campo de preço no Firefox; celular real |
| T3.7 | P5 | produto › EP5 (preço 89.955) | RT3 | Validação nativa do campo de preço no Firefox; celular real |
| T3.8 | — | — | RT4 | Firefox, celular real; sem teste detalhado, só o roteiro cobre |
| T4.1 | — | exclusao › EX1 | RT5 | Firefox, celular real |
| T4.2 | — | exclusao › EX2 | RT5 | Firefox, celular real |
| T4.3 | — | exclusao › EX3 | RT5 | Firefox, celular real |
| T4.4 | C1 | exclusao › EX4, EX5 | RT5 | Leitor de tela (leitura do aviso); Firefox, celular real |
| T4.5 | — | exclusao › EX7 (também EX15) | RT5 | Leitor de tela; aparência do foco; Firefox, celular real |
| T5.1 | PM1, C5 | historico › EH1 | RT6 | Firefox, celular real |
| T5.2 | PM2 | historico › EH2 | RT6 | Aparência do chip; Firefox, celular real |
| T5.3 | C4, M4 | historico › EH3 | RT6 | Firefox, celular real |
| T5.4 | M1, M2 | historico › EH5, EH6 | RT6 | Leitor de tela (leitura do aviso); Firefox, celular real |
| T5.5 | VD5 | historico › EH7, EH8, EH14 | RT6 | Leitor de tela (leitura do aviso); Firefox, celular real |
| R1 | — | regressao › R1 | RT7 | Aparência; Firefox, celular real |
| R2 | — | regressao › R2 | RT7 | Firefox, celular real |
| R3 | — | regressao › R3 | RT7 | Firefox, celular real |
| R4 | — | regressao › R4 | RT7 | Firefox, celular real |
| R5 | — | regressao › R5 | RT7 | Firefox, celular real |
| R6 | — | regressao › R6 (parcial); responsivo › RS1–RS4 (360, 768 e 1280 px); exclusao › EX16; historico › EH13; produto › EP17a, EP17b; valor › EV12 | RT8 | Celular real (barras do navegador, toque, teclado virtual); Firefox 390 px; aparência |
| R7 | AJ1–AJ3, AJ8 | ajuste › EA1–EA14 | — | Firefox, celular real |
| R8 | — | estoque-minimo-form › EMN1–EMN10 | — | Firefox, celular real |
| R9 | — | configuracoes › CF4, CF5, CF6, CF7, CF9 | — | Leitor de tela (anúncio das abas); Firefox, celular real |
| R10 | — | configuracoes › CF10, CF11, CF12, CF16, CF18; acesso › AC20 | — | Leitor de tela; Firefox, celular real |
| R11 | — | configuracoes › CF13, CF14, CF15, CF17 | — | Aparência do tema escuro; Firefox, celular real |
| R12 | AU25 | configuracoes › LG1–LG5; acesso › AC7 | — | Caps Lock físico (o teste dispara o evento); leitor de tela; Firefox, celular real |
| R13 | DA1–DA10 | configuracoes › CF1, CF2, CF3, CF8 | — | Firefox |
| R14 | SO5–SO8 | solicitacoes › SL1–SL11 | — | Leitor de tela (anúncio do resumo e dos erros); Firefox, celular real |
| R15 | SO9–SO14, DA11 | liberacao › LB1–LB3, LB10 | — | Leitor de tela; Firefox, celular real |
| R16 | SO10, SO10b | liberacao › LB4, LB6 | — | Leitor de tela; Firefox, celular real |
| R17 | SO11–SO12 | liberacao › LB5, LB7–LB9, LB11–LB13 | — | Leitor de tela (diálogo e avisos); Firefox, celular real |
| R18 | IN1–IN3 (`integrantes.test.js`) | integrantes › PI1–PI3, PI12 | — | Firefox, celular real |
| R19 | IN3 (`integrantes.test.js`) | integrantes › PI4, PI5, PI9 | — | Leitor de tela; Firefox |
| R20 | IN4 (`integrantes.test.js`) | integrantes › PI6–PI8, PI10, PI11, PI13–PI17 | — | Leitor de tela (anúncio do resultado); Firefox, celular real |

Todos os 48 casos (T1.1 a T3.8, T4.1 a T5.5 e R1 a R20) têm cobertura automatizada; os casos R9 a R13 (cartão 30, parte 1) são cobertos por `test/e2e/configuracoes.e2e.test.js` e `test/unit/acesso-dados.test.js`; o R14 (parte 2) por `test/e2e/solicitacoes.e2e.test.js` e `test/unit/solicitacoes.test.js`; os R15 a R17 (parte 3) por `test/e2e/liberacao.e2e.test.js`, `test/unit/solicitacoes.test.js` e `test/unit/acesso-dados.test.js`; os R18 a R20 (parte 4) por `test/e2e/integrantes.e2e.test.js` e `test/unit/integrantes.test.js`; o R8 (cartão 11) é coberto por `test/e2e/estoque-minimo-form.e2e.test.js`; o R7 (cartão 22) é coberto por `test/e2e/ajuste.e2e.test.js` e os demais também pelo roteiro automatizado. Só T3.8 não tem teste detalhado nem unitário: é coberto apenas por RT4. Nenhum caso fica sem cobertura automática em Chromium; o que fica sem automação é a execução em Firefox, em celular real e com leitor de tela.

## Registro da execução automatizada

Execução feita em Chromium headless do Playwright (não é o Chrome instalado de uma pessoa nem um celular real). Resultado do arquivo `test/e2e/roteiro.e2e.test.js`; todos os blocos abaixo passaram nas duas larguras também na execução de 04/12/2026 (os números atuais estão no rodapé):

| Bloco (casos) | Chromium headless 1280×800 | Chromium headless 390×844 emulado | Teste |
|---|---|---|---|
| Demanda 1 (T1.1–T1.6) | ok | ok | RT1 |
| Demanda 2 (T2.1–T2.4) | ok | ok | RT2 |
| Demanda 3 (T3.1–T3.7) | ok | ok | RT3 |
| CSV após alterações (T3.8) | ok | ok | RT4 |
| Demanda 4 (T4.1–T4.5) | ok | ok | RT5 |
| Demanda 5 (T5.1–T5.5) | ok | ok | RT6 |
| Regressão (R1–R5) | ok | ok | RT7 |
| Layout em celular (R6) | ok | ok | RT8 |

Rodapé da execução registrada em 2026-12-04 (desde então a suíte cresceu: na `develop` de 2026-12-07, depois dos cartões 19 e 20, são 248 unitários, 76 da API e 311 e2e, todos passando): código do commit `9564461` (os commits seguintes só mudam documentação) da branch `docs/32-revisao-pos-integracao` (sobre a `develop` em `66df8f1`); Chromium 158.0.8127.36 headless (Playwright 1.63.0); Node v22.23.5; Linux. `npm test` inteiro: 214 unitários (214/214 passando, 0,20 s), 76 da API (76/76, 1,04 s) e 199 e2e (199/199, 165,7 s), 0 falhas, 0 cancelados, 0 ignorados, 0 todo. Os e2e sobem o servidor real (`criarApp`) por arquivo de teste, com dados temporários, e incluem os 16 testes do roteiro (RT1–RT8 × 2 perfis). O comando antigo `node --test test/e2e/roteiro.e2e.test.js` continua válido para rodar só o roteiro. Nenhum defeito do aplicativo foi encontrado nesta execução. Registro anterior (2026-11-30, `e66b1f9`, 103 unitários e 112 e2e, antes da API e da integração): histórico.

## Registro manual (pendente)

Pendente: este ambiente só tem Chromium headless; Firefox, Chrome real, celular real e leitor de tela não foram executados e não devem ser marcados sem execução real (issue #11). A emulação de 390 px do Playwright não conta como "Celular real". "Chrome 390 px (DevTools)" é a execução manual no Chrome com o DevTools em 390 px.

| ID | Chrome desktop | Chrome 390 px (DevTools) | Firefox desktop | Firefox 390 px | Celular real | Leitor de tela | Responsável | Data | Observações |
|---|---|---|---|---|---|---|---|---|---|
| T1 (T1.1–T1.6) | ☐ | ☐ | ☐ | ☐ | ☐ | — | Kauan Sousa | | |
| T2 (T2.1–T2.4) | ☐ | ☐ | ☐ | ☐ | ☐ | — | Kauan Sousa | | |
| T3 (T3.1–T3.8) | ☐ | ☐ | ☐ | ☐ | ☐ | — | Kauan Sousa | | Conferir a validação nativa do campo de preço (T3.4, T3.6, T3.7), sobretudo no Firefox |
| T4 (T4.1–T4.5) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | | Leitor de tela em T4.4 e T4.5 |
| T5 (T5.1–T5.5) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | | Leitor de tela nos avisos de T5.4 e T5.5 |
| R1 – R5 | ☐ | ☐ | ☐ | ☐ | ☐ | — | Kauan Sousa | | |
| R6 | ☐ | ☐ | ☐ | ☐ | ☐ | — | Kauan Sousa | | Menu em linhas, tabelas em cartões e diálogos em 360 e 390 px |

**Critério de aceite vigente:** todos os casos passam no Chromium automatizado (feito) e na execução manual em Chrome e Firefox, desktop e 390 px (pendente). Qualquer falha vira um cartão em *Em andamento* antes da apresentação.

### Registro anterior (até o cartão 07, histórico)

Mantido sem alterações (antigo título "Registro de execução"), exceto a coluna Responsável, que passou a "Kauan Sousa" na adaptação para projeto individual. O registro vigente está nas seções "Registro da execução automatizada" e "Registro manual (pendente)" acima.

| ID | Chrome | Firefox | Desktop | Celular | Responsável | Observações |
|---|---|---|---|---|---|---|
| T1.1 – T1.6 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | Automatizado (Chromium headless): `npm run test:e2e`; Firefox e celular: manual pendente |
| T2.1 – T2.4 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | Automatizado (Chromium headless): npm run test:e2e (test/e2e/valor.e2e.test.js); Firefox e celular: manual pendente |
| T3.1 – T3.5 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | Automatizado (Chromium headless): npm run test:e2e (test/e2e/produto.e2e.test.js, EP1–EP17); mensagem exibida em T3.5: "Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva."; Firefox e celular: manual pendente |
| T4.1 – T4.5 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | Automatizado (Chromium headless): npm run test:e2e (test/e2e/exclusao.e2e.test.js, EX1–EX18); aviso exibido em T4.4: "Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido"." (texto atualizado na issue #5; na #4 era "Ela continuará no histórico de movimentações, com o nome do produto."); Firefox e celular: manual pendente |
| T5.1 – T5.5 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | Automatizado (Chromium headless): npm run test:e2e (test/e2e/historico.e2e.test.js, EH1–EH16) e npm run test:unit (M1–M11, VD1–VD8, PM1–PM7, C1–C9); excluído: chip "Produto removido" com "id N"; migradas sem produto: "Produto removido"/"Produto não identificado" com o nome registrado; Firefox e celular: manual pendente |
| R1 – R6 | ☐ | ☐ | ☐ | ☐ | Kauan Sousa | |

**Critério de aceite:** todos os casos T1–T5 e R1–R6 passam nos dois navegadores. Qualquer falha vira um cartão em *Em andamento* antes da apresentação.

*Observação (atualizada em 2026-11-30):* os casos T1–T5 foram automatizados e executados em Chromium headless a cada cartão (suíte na `develop` 85a1e89: 103 testes unitários e 96 e2e, todos passando). As colunas acima seguem desmarcadas porque a execução manual (Chrome e Firefox, desktop e celular) e os casos R1–R6 ainda não foram registrados; isso é escopo do cartão 09 (issue #11).
