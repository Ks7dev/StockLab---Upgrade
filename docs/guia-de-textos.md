# Guia de textos do StockLab (mensagens ao usuário)

Cartão 25 (issue #27). Este guia reúne as mensagens que o StockLab mostra hoje e as regras para escrever as próximas. As mensagens de validação vêm de `regras.js` e serão reaproveitadas como respostas da API (campo `erro.mensagem`, ver [api.md](api.md)); por isso elas não citam a tela ("clique em...") nem dependem do campo estar à vista.

O glossário de botões e textos por aba é o cartão 26 (issue #28) e fica fora deste guia.

## 1. Como as mensagens aparecem

| Tipo | Quando usar | Onde aparece | Some sozinho? | Leitor de tela |
|---|---|---|---|---|
| Erro de campo | Um dado digitado é inválido | Sob o campo (`<p class="formulario__erro">`), com `aria-invalid` e foco no primeiro campo inválido | Não; some ao digitar no campo | `role="alert"` |
| Erro (toast) | Algo falhou e o usuário precisa saber (falha de gravação, falta de permissão) | Fila de avisos no canto da tela, com botão "Fechar" | **Não.** Fica até o usuário fechar e nunca é substituído por outro aviso | `role="alert"` |
| Aviso (toast) | Informação que não é falha nem sucesso | Fila de avisos | Sim, em 7 s | `role="status"`, dentro da região `aria-live="polite"` (`#toast`) |
| Sucesso (toast) | A ação terminou **e a gravação foi confirmada** | Fila de avisos | Sim, em 3,5 s | `role="status"`, dentro da região `aria-live="polite"` (`#toast`) |
| Alerta de tela | Situação do painel inteiro (dados ilegíveis, SKU repetido nos dados) | Faixa no alto da página | Até a situação acabar | `role="alert"` |

Regras da fila (`notify(mensagem, tipo)` em `app.js`):

1. Aviso novo entra no fim da fila; nenhum substitui outro. Erro seguido de sucesso: os dois ficam visíveis.
2. Sucesso só depois de a API responder OK (e a tela reler o servidor). Se a gravação falha, só o erro aparece e nada foi salvo.
3. Erro igual a um já visível não se repete.
4. A fila guarda até 5 avisos. Se encher, sai o mais antigo que some sozinho. Se só houver erros, sai o **erro mais antigo** (escolha: a fila nunca cresce sem limite e o erro mais recente é o que o usuário precisa ver; o mesmo texto não se repete, então é raro chegar a 5 erros diferentes).
5. Com um diálogo modal aberto, a fila é exibida dentro dele (o resto da página fica inerte e coberto), e volta ao lugar de origem quando o diálogo fecha. Assim, erro e aviso emitidos com o diálogo aberto ficam visíveis e são anunciados.
6. Ao fechar um erro com o teclado, o foco vai para o próximo "Fechar"; sem outro erro, volta para o elemento que o tinha antes (se ainda estiver na tela) ou para o título da página.

## 2. Regras de escrita

- Frase completa, com ponto final, em português do Brasil.
- Diga o que está errado **e** o que fazer: "Informe um preço maior que zero.", não "Preço inválido".
- Comece por um verbo no imperativo quando o usuário precisa agir ("Informe...", "Escolha...", "Selecione...").
- Uma mensagem por campo, específica daquele campo. Texto genérico ("Dados inválidos") não é usado.
- Sem culpar o usuário e sem jargão técnico ("exceção", "null", "QuotaExceededError").
- Números do contexto entram na frase quando ajudam a corrigir (saldo atual, limite).
- Sucesso é curto e diz o que aconteceu: "Produto cadastrado.".
- Nunca diga sucesso antes de a gravação ser confirmada.
- Mensagem de regra (`regras.js`) não menciona a tela, para valer também na API.

## 3. Mensagens atuais

### 3.1 Produto (`validarProduto`, sob o campo)

| Campo | Mensagem |
|---|---|
| Nome | `Informe o nome do produto.` |
| Nome | `O nome do produto pode ter no máximo 70 caracteres.` |
| SKU | `Informe o SKU.` |
| SKU | `O SKU pode ter no máximo 20 caracteres.` |
| SKU | `SKU já cadastrado.` |
| Categoria | `Escolha uma categoria da lista.` |
| Preço | `Informe um preço maior que zero.` |
| Preço | `Informe um preço de até R$ 1.000.000,00.` |
| Preço | `Informe o preço com no máximo 2 casas decimais.` |
| Quantidade | `Informe uma quantidade inteira maior ou igual a zero.` |
| Prazo de reposição (tela e API) | `Informe o prazo de reposição em dias, um inteiro de 1 a 365.` |
| Estoque de segurança (tela e API) | `Informe o estoque de segurança como um inteiro maior ou igual a zero.` |
| Estoque mínimo manual (tela e API) | `Informe o estoque mínimo manual como um inteiro maior ou igual a zero.` |

Grupo "Estoque mínimo (opcional)" no formulário do produto (cartão 11, #13):

| Elemento | Texto |
|---|---|
| Título do grupo | `Estoque mínimo (opcional)` |
| Dica do grupo | `Deixe em branco para usar os padrões. O mínimo é calculado pelo consumo dos últimos 30 dias; sem histórico de saídas, vale 5 un.` |
| Rótulos | `Prazo de reposição (dias)`, `Estoque de segurança (un.)`, `Estoque mínimo manual (un.)` |
| Dica do prazo | `Padrão: 7 dias. De 1 a 365.` |
| Dica da segurança | `Padrão: consumo de 3 dias. Mínimo 0.` |
| Dica do mínimo manual | `Vale quando não há histórico; sem ele, 5 un. Mínimo 0.` |

Os números das dicas vêm das constantes de `regras.js` (`JANELA_CONSUMO_DIAS`, `ESTOQUE_MINIMO_PADRAO`, `PRAZO_REPOSICAO_PADRAO`, `PRAZO_REPOSICAO_MAXIMO`, `DIAS_SEGURANCA_PADRAO`).

Resumo (aviso, some sozinho): `Revise os campos do produto.`, quando há erro em campo que não é o preço.
Produto sumiu em outra aba (alerta no diálogo): `Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.`

### 3.2 Movimentação (`aplicarMovimentacao`, sob o campo)

| Campo | Mensagem |
|---|---|
| Produto | `Selecione um produto válido.` |
| Tipo de operação | `Escolha o tipo de operação: entrada ou saída.` |
| Quantidade | `Informe uma quantidade inteira maior que zero.` |
| Quantidade (entrada) | `Entrada de X un. ultrapassa o saldo máximo permitido (9007199254740991 un.) de <produto>.` |
| Quantidade (saída) | `Saída de X un. maior que o saldo atual (Y un.) de <produto>.` |

### 3.3 Ajuste de inventário (`aplicarAjuste`, diálogo "Ajuste de inventário")

`Selecione um produto válido.`, `Informe o saldo contado como um número inteiro maior ou igual a zero.`, `Informe o motivo do ajuste.`, `O motivo deve ter pelo menos 3 caracteres.`, `O motivo pode ter no máximo 200 caracteres.`, `O saldo informado é igual ao atual; nada a ajustar.`

Cada erro aparece sob o seu campo: o do saldo sob "Contagem (saldo novo)" e os do motivo sob "Motivo". Textos fixos do diálogo:

| Elemento | Texto |
|---|---|
| Botão da linha e link da edição | `Ajustar estoque` |
| Título | `Ajuste de inventário` |
| Campos | `Produto`, `Saldo atual`, `Contagem (saldo novo)`, `Motivo` (dica: `Obrigatório, de 3 a 200 caracteres.`) |
| Prévia ao vivo | `3 → 10 (+7)`, `10 → 8 (−2)` |
| Nota | `O ajuste não entra no consumo médio usado no estoque mínimo.` |
| Botão de envio | `Registrar ajuste` |
| Confirmação (caixa do navegador) ao abrir o ajuste com alterações não salvas no formulário do produto | `Descartar as alterações do produto e abrir o ajuste de estoque?` |
| Dica na edição do produto | `O saldo não muda aqui. Para entradas e saídas, use Movimentações. Para corrigir o saldo, use Ajuste de inventário.` |

### 3.4 Sucesso (toast `sucesso`, só depois de gravar)

| Ação | Mensagem |
|---|---|
| Cadastrar produto | `Produto cadastrado.` |
| Editar produto | `Produto atualizado.` |
| Ajustar estoque | `Ajuste registrado.` |
| Excluir produto | `Produto excluído.` |
| Registrar movimentação | `Movimentação registrada com sucesso.` |
| Exportar CSV | `Exportação concluída.` |
| Restaurar dados | `Dados da demonstração restaurados.` |
| Salvar Meu perfil (nome de exibição) | `Perfil atualizado.` (cartão 30; antes `Nome atualizado.`) |
| Trocar a própria senha | `Senha alterada.` |
| Criar usuário | `Usuário <usuário> criado.` |
| Mudar perfil | `Perfil de <usuário> alterado para <perfil>.` |
| Ativar ou desativar | `Usuário <usuário> ativado.` / `Usuário <usuário> desativado.` |
| Redefinir senha | `Senha de <usuário> redefinida.` |
| Salvar permissões | `Permissões salvas.` |

### 3.5 Aviso (toast `aviso`)

`Revise os campos do produto.`, `Cadastre um produto antes de movimentar.` e, quando o navegador não deixa guardar o tema (Meu perfil > Preferências, cartão 30), `O navegador não conseguiu salvar o tema. Ele vale só até recarregar a página.`

### 3.6 Erro (toast `erro`, fica até fechar)

| Situação | Mensagem |
|---|---|
| Servidor fora do ar ao salvar | `Servidor indisponível. Nada foi salvo.` |
| Erro da API sem campo do formulário | A mensagem da própria API (por exemplo `Erro interno do servidor.`) |
| Falha ao gravar os dados (só o acesso local) | `O navegador não conseguiu salvar os dados localmente.` |
| Falha ao gravar o acesso | `O navegador não conseguiu salvar os dados de acesso.` |
| Sem permissão | `Seu perfil não tem permissão para <ação>.` (ações: registrar movimentações; cadastrar ou editar produtos; excluir produtos; exportar CSV; restaurar os dados; gerenciar usuários e permissões) |
| Redefinir a própria senha | `Para trocar a sua senha, use Meu perfil.` |
| Alteração de usuário recusada | `É preciso manter pelo menos um administrador ativo.`; `Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.`; `Selecione um perfil válido.`; `Situação inválida.`; `Permissões inválidas.` |

### 3.7 Acesso (erros de campo e alertas dos formulários de login, perfil e usuários)

| Onde | Mensagem |
|---|---|
| Nome | `Informe o nome de exibição.`; `O nome pode ter no máximo 60 caracteres.`; `O nome não pode ter caracteres de controle.` |
| Usuário | `O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.`; `Este usuário já existe.` |
| Perfil | `Selecione um perfil válido.` |
| Senha | `A senha precisa ter pelo menos 8 caracteres.`; `A senha pode ter no máximo 128 caracteres.`; `A senha não pode ter só espaços.`; `A confirmação não confere com a senha.`; `A senha atual não confere.` |
| Login | `Usuário ou senha inválidos.` (a mesma para usuário inexistente, inativo e senha errada); `Muitas tentativas seguidas. Aguarde N s e tente de novo.` (só se o envio for forçado durante a espera) |
| Login (cartão 30) | Botão durante a espera depois da 5ª falha: `Aguarde N s…` (volta a `Entrar` sozinho). Aviso no campo Senha com o Caps Lock ligado: `O Caps Lock está ativado. Confira as letras da senha.`. Botões `Mostrar senha` / `Ocultar senha` e `Esqueci a senha`; orientação do último: `Peça ao administrador para redefinir a sua senha em Configurações, na aba Usuários e permissões. Não há recuperação automática, porque os usuários ficam só neste navegador.` |
| Configurações (cartão 30) | Abas: `Meu perfil`, `Usuários e permissões`, `Liberação de acesso` (nome acessível com pendentes: `Liberação de acesso, N pedidos pendentes`), `Solicitar acesso`, `Minhas solicitações`. Liberação de acesso (Administrador): `Pedidos de acesso enviados pelos gestores, dos mais antigos aos mais novos. Você aprova, ajusta ou recusa cada um.`; cartão com `Usuário`, `Pedido por`, `Nível`, `Permissões pedidas`, `Motivo`, `Enviado em` e botões `Aprovar`, `Ajustar e aprovar`, `Recusar`; fila vazia `Nenhum pedido pendente.`; `Últimas decisões` (`Por <administrador> em <data e hora>. Concedidas: …` ou `Motivo: …`); diálogo `Aprovar pedido`, `Ajustar e aprovar` ou `Recusar pedido` (overline `LIBERAÇÃO DE ACESSO`), `Permissões concedidas` com as notas `Indisponível — não foi pedida`, `Indisponível — o gestor não tem esta permissão` e `Indisponível — nunca pode ser concedida por pedido`, campos `Senha inicial da pessoa` e `Repetir a senha inicial` (dica `Mínimo de 8 caracteres. Combine a senha com a pessoa por um canal seguro: ela precisa trocá-la no primeiro login.`), `Motivo da recusa` (erro `Informe o motivo da recusa.`); aviso `O gestor perdeu permissões desde o pedido (<lista>). O pedido ficará como Ajustado, sem elas.`; sucessos `Pedido aprovado: usuário <usuário> criado.`, `Pedido ajustado e aprovado: usuário <usuário> criado.` e `Pedido de <nome> recusado.`; erros da regra `Este pedido já foi decidido.`, `O gestor que fez o pedido não está mais ativo; recuse o pedido.`, `Este usuário já existe; recuse o pedido.`, `O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido.`, `No ajuste só é possível retirar permissões do pedido.`, `Nenhuma permissão foi retirada; use Aprovar.`, `Marque pelo menos uma permissão.` e `As permissões do gestor mudaram. Confira o que será concedido e confirme de novo.`. Primeiro login com senha inicial: aviso `Defina uma nova senha para continuar usando o StockLab. Em Senha atual, digite a senha inicial que o administrador definiu para você.`, bloqueio `Troque a senha inicial em Configurações, Meu perfil, antes de continuar.` e erro `A nova senha precisa ser diferente da senha inicial.`. Solicitar acesso (Gestor): campos `Nome da pessoa`, `Usuário sugerido`, `Motivo`; níveis `Igual ao meu`, `Gestor personalizado`, `Funcionário`; `Permissões do pedido` (notas `Indisponível — você não tem esta permissão` e `Indisponível — nunca pode ser pedida`); resumo `<gestor> pede acesso de <nível> para <pessoa>: <permissões>.` (antes de escolher o nível: `Escolha o nível de acesso para ver o resumo do pedido.`; personalizado sem marcas: `Marque pelo menos uma permissão para ver o resumo do pedido.`); botão `Enviar para o administrador`; sucesso `Pedido enviado ao administrador.`; erros da regra no campo (`Este usuário já existe.`, `Já existe um pedido pendente para este usuário.`, `Informe o motivo.`, `Escolha o nível de acesso.`, `Marque pelo menos uma permissão.`, `Você não tem esta permissão.`, `Gerenciar usuários e permissões não pode ser pedida.`) e `Só um gestor ativo pode solicitar acesso.` como aviso. Minhas solicitações: situações `Pendente`, `Aprovado`, `Ajustado`, `Recusado`; rótulos `Usuário`, `Nível`, `Permissões pedidas`, `Motivo`, `Enviado em`, `Permissões concedidas`, `Motivo da recusa`; vazio `Você ainda não enviou nenhum pedido. Use a aba Solicitar acesso para pedir acesso a uma pessoa da equipe.`. Meu perfil: `Dados pessoais`, `Trocar senha`, `Preferências` (tema `Claro`, `Escuro`, `Sistema`), `Minhas permissões` (`Permitido` / `Não permitido`; dica `Somente leitura. Ver o painel, os produtos e as movimentações é sempre permitido.`) |
| Permissões por integrante (cartão 30, parte 4; aba Usuários e permissões) | Seção `Permissões por integrante` (dica `Escolha um usuário na lista para ver e ajustar o que ele pode fazer, mudar o perfil, desativar ou redefinir a senha.`); campos `Buscar usuário` (placeholder `Nome ou usuário`) e `Perfil` (`Todos`, `Administrador`, `Gestor`, `Operador`); resultado `N usuários na lista.` / `1 usuário na lista.` e `Nenhum usuário encontrado para 'x'.` (sem texto de busca: `Nenhum usuário encontrado.`) com o botão `Limpar busca`; sem seleção `Selecione um usuário na lista.`; detalhe `Usuário: <usuário>` (`(você)` no próprio), `Ativo` / `Inativo`, `Desativar` / `Ativar`, `Redefinir senha`; grupo `Permissões` com as caixas pelos rótulos das permissões, a etiqueta `personalizada` e as notas `Só o administrador tem` (Gerenciar usuários e permissões) e `Fixa — o administrador tem todas as permissões` (Administrador selecionado); botões `Voltar ao padrão do perfil` e `Salvar permissões do integrante`; sucessos `Permissões atualizadas.` e `Permissões do integrante voltaram ao padrão do perfil.`; aviso no detalhe (`role="status"`) `Os dados de <nome> mudaram em outra aba; suas alterações não salvas foram descartadas.`; erros da regra `As permissões do administrador são fixas.` e `Permissões inválidas.`. Diálogo ao mudar o perfil de quem tem permissões personalizadas: título `Mudar o perfil?`, texto `As permissões personalizadas de <usuário> serão descartadas. Ele passará a ter os padrões do perfil <Perfil>. Deseja mudar o perfil?`, botões `Cancelar` e `Mudar perfil`. A matriz passou a se chamar `Padrões por perfil` (botão `Salvar permissões`, aviso `Permissões salvas.`) |
| Primeiro acesso | `O administrador já foi criado em outra aba. Entre com usuário e senha.` |
| Navegador | `Este navegador não oferece a criptografia necessária para o login. Abra o index.html no Google Chrome ou no Microsoft Edge, direto do arquivo ou por http://localhost.`; `O navegador bloqueou o armazenamento local, e o StockLab não consegue guardar os usuários. Libere o armazenamento do site e recarregue a página.` |
| Sessão | `Você saiu do StockLab.`; `Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.`; `Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador.` |

### 3.8 Alertas de tela

`Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo.`; a mesma sem "e foram guardados à parte"; `Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo.`; `Os dados da versão 1.4 foram atualizados para a versão 1.5.`; `Não foi possível exibir todos os dados na tela. Recarregue a página.`; `Há produtos com o mesmo SKU: INF-101 (2). Edite um deles para corrigir.`

Cartão 15 (dados no servidor):

- Faixa persistente `#server-alert`, título `Servidor indisponível` e orientação `Não foi possível falar com o servidor do StockLab. Rode "npm start" na pasta do projeto e abra http://127.0.0.1:3000 no navegador.`, com o botão "Tentar novamente". Outra falha de leitura usa o título `Não foi possível carregar os dados` e a mensagem da API.
- Indicador `Carregando...` na leitura inicial e em cada envio (o botão de salvar fica desabilitado).
- Faixa `Há dados salvos só neste navegador (versão 1.5|1.4): N produtos e M movimentações. Eles não estão no servidor.` (botões "Importar para o servidor" e "Descartar") ou, quando ilegíveis, `Há dados salvos só neste navegador (versão X), mas não puderam ser lidos e não podem ser importados.`
- Confirmação da importação: `Isto substitui os dados do servidor (N produtos e M movimentações agora).` com o botão `Substituir dados do servidor`.
- Sucesso: `Dados do navegador importados para o servidor: N produtos e M movimentações.`; aviso: `Dados do navegador descartados. Uma cópia ficou guardada neste navegador (<chave>.descartado).` e `Os dados salvos neste navegador já foram importados ou descartados em outra aba.`

### 3.9 Lista vazia (tabela de produtos)

| Situação | Mensagem |
|---|---|
| Busca sem resultado | `Nenhum produto encontrado para '<termo>'.` (o termo digitado, sem espaços nas pontas, escapado) |
| Sem busca (só o filtro de categoria, ou nenhum produto) | `Nenhum produto encontrado.` |

## 4. Ao criar uma mensagem nova

1. Escolha o tipo pela tabela da seção 1.
2. Se é de validação, escreva em `regras.js` (reaproveitada pela API), devolva o `campo` e atualize o teste unitário.
3. Se é toast, chame `notify(texto, 'sucesso' | 'aviso' | 'erro')`; sucesso só depois de a API responder OK (e a tela reler os dados do servidor).
4. Acrescente a mensagem a este guia.
