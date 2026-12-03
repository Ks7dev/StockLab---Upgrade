# Telas de acesso refatoradas (Aula 5)

Material da aula: [SENAI_Aula_05_Integracao_e_Gestao_de_Mudancas.pdf](aulas/SENAI_Aula_05_Integracao_e_Gestao_de_Mudancas.pdf)

**Protótipo (Figma):** https://www.figma.com/design/BjoS4TYbN8XDma920m1Z2W/Sem-t%C3%ADtulo, página "Protótipos v1.5", seções "Aula 5 · …".

Regra do projeto: toda tela nova precisa estar no Figma antes de ser implementada.

## Situação de cada tela

| #   | Tela                           | Quem usa      | Figma                                                                            | Situação                                           |
| --- | ------------------------------ | ------------- | -------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Login refatorado               | Todos         | Seção "Aula 5 · Login refatorado" (entrada; senha errada com atraso progressivo) | Pronta                                             |
| 2   | Configuração do próprio perfil | Todos         | Seção "Aula 5 · Configuração do próprio perfil"                                  | Montada. Faltam 3 ajustes visuais (ver Pendências) |
| 3   | Permissões por integrante      | Administrador | Não criada                                                                       | Pendente                                           |
| 4   | Liberação de acesso            | Administrador | Não criada                                                                       | Pendente                                           |
| 5   | Solicitação de acesso          | Gestor        | Não criada                                                                       | Pendente                                           |

Componentes novos ficam na seção "Aula 5 · Componentes de acesso": `Sidebar`, `Topbar` (propriedades Tela, Iniciais, Nome e Perfil), `Caixa de seleção` (Marcado, Desmarcado, Bloqueado e Indisponível) e `Aba` (Ativa, Rótulo e Contador). As telas também usam os componentes que já existiam: `Botão`, `Campo de formulário` e `Badge de situação`. As cores e os raios vêm da coleção de variáveis "StockLab tokens".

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

- À esquerda, a lista de usuários com busca e filtro por perfil.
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
  - **Ajustar e aprovar:** o administrador pode retirar permissões, mas não pode passar do que o gestor tem.
  - **Recusar:** pede um motivo.
- O histórico guarda quem pediu, quem decidiu, quando e o que foi concedido.

## Regras já prontas (`regras.js`)

As regras das telas 3, 4 e 5 já estão em `regras.js`, com testes em `test/unit/solicitacoes.test.js`. Falta só a tela, que depende do Figma.

| Regra                                                                                              | Função                                                                         |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Permissões efetivas do integrante (individuais ou, sem elas, as do perfil)                         | `permissoesDoUsuario`                                                          |
| Marcar "personalizada" e "Voltar ao padrão do perfil"                                              | `permissoesPersonalizadas` (voltar ao padrão = apagar `permissoesIndividuais`) |
| Salvar permissões de um integrante; administrador fixo                                             | `validarPermissoesIndividuais`                                                 |
| Níveis Igual ao meu, Gestor personalizado e Funcionário                                            | `permissoesDoNivel`, `NIVEIS_SOLICITACAO`, `ROTULOS_NIVEL`                     |
| Validar e montar o pedido (usuário único, sem pedido pendente repetido, motivo até 200 caracteres) | `validarSolicitacao`                                                           |
| Frase de resumo do pedido                                                                          | `resumoSolicitacao`                                                            |
| Aprovar, Ajustar e aprovar, Recusar                                                                | `decidirSolicitacao`, `SITUACOES_SOLICITACAO`                                  |

Decisões tomadas nas regras:

- Na aprovação, o teto são as permissões que o gestor tem **no dia da decisão**. Se ele perdeu alguma desde o pedido, ela sai e o pedido fica como "Ajustado".
- Se o gestor que pediu ficou inativo, o pedido só pode ser recusado.
- Um pedido recusado não impede um novo pedido para o mesmo usuário.

## Pendências e riscos

- **Telas 3, 4 e 5 não estão no Figma.** A cota de chamadas do Figma MCP (plano Starter) acabou durante a montagem e continuava esgotada na nova tentativa de 03/12/2026. Elas devem ser montadas, com os mesmos componentes, assim que a cota voltar ou num plano com mais chamadas. Uma nova tentativa em 02/12/2026 às 9h30 (horário de Brasília) ainda encontrou o limite ativo, e nada foi alterado no arquivo. Combinado com o time: montar uma tela por vez, na ordem correção do perfil → solicitação do gestor → liberação do admin → permissões do admin. Pela regra do projeto, elas não podem ser implementadas antes disso.
- **Ajustes pendentes na tela 2:**
  - a coluna da direita (Preferências e Minhas permissões) ficou com altura fixa e precisa passar para "Hug";
  - as descrições dos cartões precisam de largura "Fill";
  - o rodapé "Ambiente local" do componente `Sidebar` precisa de um fundo escuro (`color/text`).
- **Sem servidor, as solicitações e as permissões individuais ficam no `localStorage`.** Continua sendo um controle de uso, não uma proteção forte.
- **O modelo de dados vai mudar.** As regras já tratam `permissoesIndividuais` no usuário e o formato do pedido. Falta a gravação: a validação de `stocklab.acesso.v15` (`validarDadosAcesso`) ainda aceita só a versão 1, e a lista `solicitacoes` e a migração entram junto com as telas.
