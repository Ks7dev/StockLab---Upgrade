# Telas de acesso refatoradas (Aula 5)

Material da aula: [SENAI_Aula_05_Integracao_e_Gestao_de_Mudancas.pdf](aulas/SENAI_Aula_05_Integracao_e_Gestao_de_Mudancas.pdf)

**Protótipo (Figma):** https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/Sem-t%C3%ADtulo, página "Protótipos v1.5", seções "Aula 5 · …".

Regra do projeto: toda tela nova precisa estar no Figma antes de ser implementada.

## Situação de cada tela

| #   | Tela                           | Quem usa      | Figma                                                                                                                                                                                                   | Situação                                        |
| --- | ------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1   | Login refatorado               | Todos         | Seção "Aula 5 · Login refatorado"                                                                                                                                                                       | Pronta                                          |
| 2   | Configuração do próprio perfil | Todos         | [Seção "Aula 5 · Configuração do próprio perfil"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=81-78)                                                                                   | Pronta (3 ajustes visuais feitos em 04/12/2026) |
| 3   | Permissões por integrante      | Administrador | [Seção "Aula 5 · Permissões por integrante"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=92-1231): usuário com permissão personalizada, administrador selecionado, busca sem resultado | Pronta                                          |
| 4   | Liberação de acesso            | Administrador | [Seção "Aula 5 · Liberação de acesso"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=91-387): fila com Aprovar, Ajustar e aprovar, Recusar com motivo, fila vazia                        | Pronta                                          |
| 5   | Solicitação de acesso          | Gestor        | [Seção "Aula 5 · Solicitação de acesso"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=88-157): preenchendo, erro de validação, enviado, Minhas solicitações                             | Pronta                                          |

Telas de outros cartões montadas na mesma página (04/12/2026):

- **Cartão 11:** [Seção "Cartão 11 · Formulário de produto com estoque mínimo"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=97-841): campos Prazo de reposição, Estoque de segurança e Estoque mínimo manual; Quantidade somente leitura com o link "Ajustar estoque"; erro de validação.
- **Cartão 22:** [Seção "Cartão 22 · Ajuste de inventário"](https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/?node-id=98-992): diálogo com contagem, motivo e prévia "3 → 10 (+7)"; erros; sucesso com a linha "Ajuste" no histórico.

Componentes novos ficam na seção "Aula 5 · Componentes de acesso": `Sidebar`, `Topbar` (propriedades Tela, Iniciais, Nome e Perfil), `Caixa de seleção` (Marcado, Desmarcado, Bloqueado e Indisponível) e `Aba` (Ativa, Rótulo e Contador). As telas também usam os componentes que já existiam: `Botão`, `Campo de formulário` e `Badge de situação`. As cores e os raios vêm da coleção de variáveis "StockLab tokens".

## Situação da implementação (cartão 30, issue #63)

O cartão 30 é implementado em 4 partes. Situação em 07/12/2026 (as 4 partes feitas; as 5 telas estão implementadas):

| Parte | O que entrega | Situação |
|---|---|---|
| 1 | Modelo de dados do acesso na versão 2 (`permissoesIndividuais` e `solicitacoes`, com migração da versão 1); menu **Configurações** com as abas por perfil; tela 2 (Meu perfil completo, com Preferências e Minhas permissões); tela 1 (Login: Caps Lock, "Esqueci a senha" e espera visível) | **Feita** |
| 2 | Tela 5: aba Solicitar acesso e Minhas solicitações (gestor) | **Feita** |
| 3 | Tela 4: aba Liberação de acesso (administrador) | **Feita** |
| 4 | Tela 3: permissões por integrante (administrador) | **Feita** |

Decisões da parte 4:

- **Uma tela só.** A tabela de usuários da aba Usuários e permissões foi absorvida pela nova seção "Permissões por integrante" (nada foi removido): a lista à esquerda (`int-lista`, botões com `aria-pressed` e `aria-current` no selecionado) e, à direita, o detalhe do selecionado com **Perfil**, situação, **Desativar/Ativar**, **Redefinir senha** (ausente para o próprio administrador) e as permissões. Em telas estreitas (até 1050 px) o detalhe fica abaixo da lista. Criar usuário continua no formulário acima; a matriz passou a se chamar **Padrões por perfil** e fica logo abaixo, na mesma aba.
- **Busca e filtro.** A busca compara nome e usuário sem acento nem maiúsculas (`filtrarUsuarios`, que usa `normalizarTexto`) e o filtro é por perfil (Todos, Administrador, Gestor, Operador). O resultado é anunciado numa região `role="status"` (`aria-live="polite"`): "3 usuários na lista." ou "Nenhum usuário encontrado para 'x'.", e então aparece **Limpar busca** (limpa busca e filtro e devolve o foco ao campo de busca). Sem usuário aberto, o detalhe mostra "Selecione um usuário na lista.".
- **Permissões.** Um `fieldset` com `legend` "Permissões" e uma caixa por permissão (rótulos de `ROTULOS_PERMISSAO`). A que difere do padrão do perfil ganha a etiqueta **personalizada** na hora em que é marcada ou desmarcada (antes de salvar), com as cores `--int-tag-fg` e `--int-tag-bg` nos dois temas (contraste AA); a etiqueta entra na descrição da caixa (`aria-describedby`). **Voltar ao padrão do perfil** só aparece quando o usuário tem permissões personalizadas gravadas e apaga `permissoesIndividuais`. Administrador: todas as caixas marcadas e bloqueadas, com a nota "Fixa — o administrador tem todas as permissões", sem botão de salvar. "Gerenciar usuários e permissões" nunca se configura (nota "Só o administrador tem").
- **Salvar.** "Salvar permissões do integrante" lê as marcas, exige a permissão, relê o acesso e chama `aplicarPermissoesIndividuais` (que usa `validarPermissoesIndividuais`: administrador fixo, só permissões configuráveis). `permissoesIndividuais` só é gravada quando difere do padrão do perfil; igual ao padrão, o campo é apagado. Avisos: "Permissões atualizadas." e, em Voltar ao padrão, "Permissões do integrante voltaram ao padrão do perfil.". Forçar o DOM (liberar a caixa do administrador ou de Gerenciar usuários) não adianta: a regra recusa e nada é gravado.
- **Mudar o perfil.** Se o usuário tem permissões personalizadas, o app pede confirmação antes ("As permissões personalizadas de ana serão descartadas. Ele passará a ter os padrões do perfil Operador. Deseja mudar o perfil?", botões Cancelar e Mudar perfil, foco em Cancelar). Cancelar ou Esc devolve o seletor ao perfil gravado; confirmar relê o acesso e aplica `validarAlteracaoUsuario`, que apaga `permissoesIndividuais`. Sem personalização, o perfil muda direto, como antes.
- **Outra aba.** O usuário editado, logado em outra aba, recebe as novas permissões pelo evento `storage` (a mesma reaplicação do acesso). Na aba do administrador, o redesenho por `storage` preserva o foco da lista e o texto da busca; o detalhe só se refaz quando os dados gravados daquele usuário mudam. Se o usuário aberto mudou em outra aba e havia marcas (ou perfil) não salvos diferentes do gravado, o gravado vence e o detalhe mostra o aviso `int-aviso` (`role="status"`): "Os dados de <nome> mudaram em outra aba; suas alterações não salvas foram descartadas.". O aviso some ao mexer de novo, selecionar outro usuário ou salvar. Com o diálogo de mudar o perfil aberto, ele é fechado (nada é aplicado com dados velhos). Se a permissão falha ao mudar o perfil, o seletor volta ao valor gravado.
- **`trocarSenha`** continua só para quem nasce da liberação de acesso; não foi estendido a usuários criados pela aba nem a senhas redefinidas.

Decisões da parte 3:

- **Fila.** Só pedidos `pendente`, do mais antigo ao mais novo (pelo `id`). Cada cartão mostra a pessoa, o usuário, quem pediu (`Pedido por`), o nível, as permissões pedidas, o motivo e a data, com os botões **Aprovar**, **Ajustar e aprovar** e **Recusar** (nome acessível "Aprovar o pedido de Ana Souza"). Tudo é montado com `createElement` e `textContent`. Sem pedidos: "Nenhum pedido pendente.". O contador da aba segue o que está gravado, inclusive pelo evento `storage`.
- **Diálogo único de decisão** (`decisao-dialog`, `aria-labelledby` no título, foco no primeiro campo, Esc, Cancelar e Fechar devolvem o foco ao botão do mesmo cartão; se o cartão sumiu, vai ao primeiro botão da fila ou ao título da aba). Aprovar: lista de permissões só para conferir e senha inicial. Ajustar e aprovar: o administrador só desmarca; o que não foi pedido aparece "Indisponível — não foi pedida", o que o gestor perdeu "Indisponível — o gestor não tem esta permissão" e Gerenciar usuários "Indisponível — nunca pode ser concedida por pedido". Recusar: motivo obrigatório, com as mesmas regras do motivo do pedido.
- **Senha inicial.** Definida pelo administrador, com confirmação e as regras de `validarSenha` (mínimo de 8). Vai para PBKDF2 (`novaCredencial`) e o texto nunca é gravado.
- **Revalidação.** Ao confirmar, o app relê o acesso e chama `decidirSolicitacao` com o administrador de agora, o gestor de agora e a lista de usuários de agora, antes e depois do cálculo do hash. Pedido já decidido em outra aba, gestor que ficou inativo e usuário criado por fora fecham o diálogo com o aviso da regra e não gravam nada.
- **Gestor que perdeu permissões.** Aprovar recorta ao que o gestor tem hoje e a situação vira Ajustado; o diálogo mostra o aviso antes e a lista já recortada. Se o gestor mudar de novo com o diálogo aberto (em Aprovar ou em Ajustar e aprovar), a confirmação é recusada ("As permissões do gestor mudaram. Confira o que será concedido e confirme de novo.") e a lista é refeita; o administrador confirma o que está vendo. Se ele perdeu todas as permissões pedidas, Aprovar e Ajustar nem abrem ("O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido."), e Recusar continua possível.
- **Permissões individuais.** O usuário criado recebe `permissoesIndividuais` **só quando as concedidas diferem do padrão do perfil** (`usuarioDaSolicitacao`). Assim a pessoa tem exatamente as permissões concedidas; quando coincidem com o padrão, ela continua acompanhando a configuração do perfil, como qualquer usuário. Gestor e Operador de pedido "Igual ao meu" ou "Funcionário" normalmente não ganham o campo.
- **Troca da senha inicial.** O usuário nasce com `trocarSenha: true` (campo opcional novo). No login, a pessoa vai para Configurações > Meu perfil, com o aviso e o foco em Senha atual; enquanto a flag existir, os outros itens do menu, as outras abas de Configurações (inclusive Solicitar acesso, mesmo forçando o DOM) e todas as ações com permissão (`exigir`) mostram "Troque a senha inicial em Configurações, Meu perfil, antes de continuar." (vale também depois de recarregar). A nova senha não pode ser igual à inicial; ao trocar, a flag é apagada. Usuários criados pela aba Usuários e permissões e senhas redefinidas pelo administrador continuam sem essa exigência (fica como melhoria).
- **Histórico.** O pedido decidido ganha `decididaPor`, `decididaEm` e `concedidas` (ou `motivoRecusa`) (`solicitacaoDecidida`). A aba mostra as 5 decisões mais recentes em "Últimas decisões": pessoa, decisão, por quem, quando e o que foi concedido ou o motivo.

Decisões da parte 2:

- **Solicitar acesso.** Um formulário com Nome da pessoa, Usuário sugerido, Motivo e três cartões de nível (`radiogroup`: Igual ao meu, Gestor personalizado, Funcionário), sem nível pré-escolhido. A lista de permissões mostra as seis; só se marcam as do gestor, e só no nível personalizado (nos outros dois ela mostra o resultado do nível, bloqueado). Sem a permissão: "Indisponível — você não tem esta permissão"; "Gerenciar usuários e permissões": "Indisponível — nunca pode ser pedida". O resumo (`resumoSolicitacao`, com o nome de exibição completo do gestor) é uma região `aria-live="polite"` que muda enquanto o formulário é preenchido.
- **Envio.** "Enviar para o administrador" relê o acesso, confere que quem envia é um gestor ativo e chama `validarSolicitacao`; as mensagens da regra aparecem no próprio campo (foco no primeiro erro, `aria-invalid`, `aria-describedby`). Sucesso: aviso "Pedido enviado ao administrador." e formulário limpo. Forçar o DOM para marcar uma permissão indisponível não adianta: a regra recusa. Não foi preciso acrescentar regra pura: `validarSolicitacao` já exige gestor ativo e usuário inexistente.
- **Gravação.** O pedido gravado é o de `validarSolicitacao` mais `id` (`proximoIdSolicitacao`, que sobe 1) e `criadaEm` (ISO), pelo mesmo `salvarAcesso` das demais telas. O contador de pendentes da aba Liberação de acesso conta os novos pedidos e acompanha, pelo evento `storage`, o que outra aba grava.
- **Minhas solicitações.** Só os pedidos do próprio gestor, do mais recente ao mais antigo, montados com `textContent`. Etiquetas Pendente (âmbar), Aprovado (verde), Ajustado (violeta, variáveis `--ajustado-fg` e `--ajustado-bg` nos dois temas) e Recusado (vermelho), todas com contraste AA; mostra o motivo da recusa e, no aprovado e no ajustado, as permissões concedidas. Sem pedidos, um texto orienta a usar Solicitar acesso.

Decisões da parte 1:

- **Abas.** O item de menu continua com `data-tab="perfil"` (e `#tab-perfil`); as abas são `role="tablist"`, com setas, Home e End (a aba é ativada junto com o foco). O Operador tem uma única aba, Meu perfil. O contador de pendentes só aparece quando há pedidos pendentes. A aba escolhida é lembrada enquanto a página está aberta.
- **Meu perfil.** O botão de Dados pessoais salva o nome e mostra "Perfil atualizado."; a troca de senha mantém "Senha alterada.". "Minhas permissões" lista as seis permissões com "Permitido" ou "Não permitido".
- **Tema.** Claro, Escuro e Sistema; salvo em `stocklab.tema.v15` no navegador (vale por navegador, não por usuário), aplicado na hora e ao carregar, inclusive na tela de entrada. O tema escuro foi conferido com contraste AA em todas as telas e diálogos.
- **Login.** "Mostrar senha" foi acrescentado porque o Figma o prevê (campo Senha "com mostrar/ocultar"). A contagem "Aguarde N s…" fica no botão Entrar e é retomada ao recarregar a aba.
- **Dados.** Ver "Pendências e riscos" abaixo e [modelo-de-dados.md](codigo/modelo-de-dados.md), seção 9.1. Mudar o perfil de um usuário apaga as permissões individuais dele.

## Navegação

O item de menu "Perfil e acesso" passa a se chamar **Configurações**, e a tela é dividida em abas conforme o perfil:

- **Administrador:** Meu perfil · Usuários e permissões · Liberação de acesso (com o número de pedidos pendentes)
- **Gestor:** Meu perfil · Solicitar acesso · Minhas solicitações
- **Operador:** Meu perfil

## 1. Login

- Usuário, senha (com mostrar/ocultar) e o botão Entrar.
- Usuário inexistente, usuário inativo e senha errada mostram sempre "Usuário ou senha inválidos.".
- Depois da 5ª falha, o botão fica desabilitado durante a espera ("Aguarde 8 s…").
- Aviso de Caps Lock no campo Senha.
- "Esqueci a senha" orienta a pedir ao administrador. Não existe recuperação automática porque não há servidor.

## 2. Meu perfil

- **Dados pessoais:** só o nome de exibição pode ser editado. O usuário e o perfil aparecem como somente leitura.
- **Trocar senha:** pede a senha atual, a nova senha (mínimo de 8 caracteres) e a confirmação, com o erro mostrado no próprio campo.
- **Preferências:** tema Claro, Escuro ou Sistema, salvo no navegador.
- **Minhas permissões:** lista somente leitura do que o usuário pode fazer.
- Ao salvar, aparece a confirmação "Perfil atualizado.".

## 3. Permissões por integrante (administrador)

- À esquerda, a lista de usuários com busca e filtro por perfil (implementada na parte 4; ver as decisões acima).
- À direita, o usuário selecionado: perfil (Gestor ou Operador), situação (ativo ou inativo) e uma caixa de seleção para cada permissão.
- Quando uma permissão difere do padrão do perfil, ela aparece marcada como "personalizada", com a opção "Voltar ao padrão do perfil".
- As permissões do administrador continuam fixas (caixa no estado Bloqueado).
- A tabela de padrões por perfil (Gestor e Operador), que já existe na v1.5, continua disponível.

## 4. Solicitação de acesso (gestor)

O gestor pede acesso para uma pessoa da equipe. O pedido vai para o administrador, e **o gestor não cria usuários**.

- **Campos:** nome da pessoa, usuário sugerido e motivo.
- **Nível de acesso:** três cartões de opção.
  1. **Igual ao meu:** todas as permissões que o gestor tem hoje.
  2. **Gestor personalizado:** o gestor marca algumas das próprias permissões.
  3. **Funcionário:** as permissões padrão do Operador.
- **Lista de permissões:** mostra só as permissões do gestor. As que ele não tem aparecem como "Indisponível", com a explicação "você não tem esta permissão".
- **Regra:** um pedido nunca concede uma permissão que o gestor não tem. "Gerenciar usuários e permissões" nunca pode ser pedida.
- **Resumo:** "Gabriela pede acesso de Gestor personalizado para Ana Souza: movimentar, cadastrar/editar." e o botão **Enviar para o administrador**.
- **Minhas solicitações:** cada pedido mostra a situação Pendente, Aprovado, Ajustado ou Recusado.

## 5. Liberação de acesso (administrador)

- Fila dos pedidos pendentes. Cada cartão mostra a pessoa, o gestor que pediu, o nível, as permissões, o motivo e a data.
- **Ações:**
  - **Aprovar:** cria o usuário com uma senha inicial definida pelo administrador, que a pessoa troca no primeiro login.
  - **Ajustar e aprovar:** o administrador pode retirar permissões, mas não pode passar do que o gestor tem. As não pedidas aparecem "Indisponível — não foi pedida"; é preciso manter pelo menos uma.
  - **Recusar:** pede um motivo.
- Fila vazia: "Nenhum pedido pendente." e a lista "Últimas decisões".
- O histórico guarda quem pediu, quem decidiu, quando e o que foi concedido.

## Regras já prontas (`regras.js`)

As regras das telas 3, 4 e 5 estão em `regras.js`, com testes em `test/unit/solicitacoes.test.js` (e `test/unit/integrantes.test.js`, para a parte 4). A gravação no armazenamento e a migração (parte 1) e as telas 5 (parte 2), 4 (parte 3) e 3 (parte 4) estão prontas.

| Regra                                                                                              | Função                                                                         |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Permissões efetivas do integrante (individuais ou, sem elas, as do perfil)                         | `permissoesDoUsuario`                                                          |
| Marcar "personalizada" e "Voltar ao padrão do perfil"                                              | `permissoesPersonalizadas` (voltar ao padrão = apagar `permissoesIndividuais`) |
| Salvar permissões de um integrante; administrador fixo                                             | `validarPermissoesIndividuais`                                                 |
| Gravar só o que difere do padrão do perfil (parte 4)                                               | `aplicarPermissoesIndividuais`                                                 |
| Busca e filtro da lista de usuários (parte 4)                                                      | `filtrarUsuarios`                                                              |
| Níveis Igual ao meu, Gestor personalizado e Funcionário                                            | `permissoesDoNivel`, `NIVEIS_SOLICITACAO`, `ROTULOS_NIVEL`                     |
| Validar e montar o pedido (usuário único, sem pedido pendente repetido, motivo até 200 caracteres) | `validarSolicitacao`                                                           |
| Frase de resumo do pedido                                                                          | `resumoSolicitacao`                                                            |
| Aprovar, Ajustar e aprovar, Recusar                                                                | `decidirSolicitacao`, `SITUACOES_SOLICITACAO`                                  |
| Usuário que nasce do pedido (`trocarSenha`; `permissoesIndividuais` só se diferem do perfil)       | `usuarioDaSolicitacao`                                                         |
| Pedido decidido, para o histórico                                                                  | `solicitacaoDecidida`                                                          |

Decisões tomadas nas regras:

- Na aprovação, o teto são as permissões que o gestor tem **no dia da decisão**. Se ele perdeu alguma desde o pedido, ela sai e o pedido fica como "Ajustado".
- Se o gestor que pediu ficou inativo, o pedido só pode ser recusado. O mesmo vale se ele perdeu todas as permissões pedidas (parte 3).
- Se o usuário pedido já existe quando o administrador decide, só resta recusar ("Este usuário já existe; recuse o pedido.").
- Um pedido recusado não impede um novo pedido para o mesmo usuário.

## Pendências e riscos

- **Figma concluído em 04/12/2026.** As telas 3, 4 e 5 e os 3 ajustes da tela 2 foram montados com os componentes e variáveis existentes, uma tela por vez, sem atingir o limite do plano Starter. Antes disso, a cota tinha acabado em 01/12 e nas tentativas de 02/12 e 03/12 (histórico no cartão 30). As telas já podem ser implementadas.
- **Sem servidor, as solicitações e as permissões individuais ficam no `localStorage`.** Continua sendo um controle de uso, não uma proteção forte.
- **Modelo de dados na versão 2 (parte 1 do cartão 30).** `stocklab.acesso.v15` guarda `permissoesIndividuais` (opcional, por usuário) e a lista `solicitacoes` (com `proximoIdSolicitacao`). `validarDadosAcesso` valida a versão 2 e `migrarDadosAcesso` converte a versão 1 sem perda (o texto antigo fica em `stocklab.acesso.v15.v1`). O pedido gravado é o que `validarSolicitacao` monta mais `id` e `criadaEm`; ao decidir, ganha `decididaPor`, `decididaEm` e `concedidas` (aprovado e ajustado) ou `motivoRecusa` (recusado). As telas que gravam pedidos (Solicitar acesso, parte 2), que os decidem (Liberação de acesso, parte 3) e que gravam permissões individuais (Permissões por integrante, parte 4) estão prontas. O usuário também pode ter `trocarSenha: true` (parte 3).
