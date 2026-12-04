# Relatório de evolução: Aula 4 (login e perfis)

> **Documento histórico (01/12/2026, v1.5).** Descreve o estado da entrega daquela data. Na `develop` (v2.0 em construção) a API do servidor ainda **não tem login nem confere perfil**; o controle de acesso continua só na tela e a autenticação da API está planejada (cartão 34). As frases abaixo que dizem que a segurança viria "com o back-end" eram a expectativa da época e não valem hoje.

## 1. Identificação

- Projeto: StockLab, upgrade da v1.4 para a v1.5
- Autor: Kauan Sousa — projeto individual
- Data: 01/12/2026
- Cartão Trello 28, issue #30 ("28 - Front - Login e perfis: tela de login, admin, configuração de perfil e permissões"), branch `feat/28-login-perfis-permissoes`, PR para `develop`: #38 (mergeado em 2026-12-01, `6d9ec8f`)
- Tipo: Melhoria, prioridade Alta, milestone v1.5 — Entrega e documentação

## 2. Demanda

- Cartão: 28 (issue #30), "Login e perfis", prioridade **Alta**.
- O pedido do cliente: tela de login, login de administrador, tela de configuração de perfil e permissões por perfil.
- A situação antes: o sistema abria direto no painel, e qualquer pessoa podia excluir, exportar ou restaurar os dados.
- Relação com a Aula 2: o cartão 28 original propunha usuários com senha em hash, sessão simples e a separação gestor ≠ operador. Esta entrega cumpre as três propostas: senha em hash PBKDF2 com salt, sessão por aba e perfis com permissões diferentes. O que mudou em relação à proposta: como o sistema não tem servidor, o login passou a ser um controle de uso, e a proteção forte ficou para a v2.0 (veja o item 6).

## 3. Objetivo

Identificar quem usa o sistema, limitar o que cada perfil pode fazer e não guardar senha em texto. Tudo isso dentro do possível sem servidor: os dados ficam no navegador, então o login organiza o uso entre as pessoas do comércio, mas não impede quem tem acesso ao navegador de mexer no armazenamento.

Explicação em até 2 minutos: antes, o painel abria para qualquer pessoa. Agora o sistema pede o login (no primeiro acesso, cria a senha do admin; não existe senha padrão). A senha vira um hash PBKDF2 com salt e nunca é guardada em texto. Cada pessoa tem um perfil (Administrador, Gestor ou Operador), e o administrador escolhe o que o Gestor e o Operador podem fazer. Os botões sem permissão somem, e a ação também é recusada no código. A limitação é dita com clareza: sem back-end, isto é controle de uso (na v2.0 a API ainda não tem login; ver a nota no topo).

## 4. Alterações

| Arquivo                                        | O que mudou                                                                                                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `regras.js`                                    | Regras puras de usuários e permissões: perfis, validação de usuário, nome e senha, permissões por perfil, proteção do último administrador, validação da chave de acesso e atraso progressivo do login |
| `app.js`                                       | Gate de sessão, login e primeiro acesso, hash PBKDF2 (Web Crypto), sessão por aba, aba "Perfil e acesso", conferência de permissão em cada ação e sincronização entre abas                             |
| `index.html`                                   | Tela de login e de primeiro acesso, barra superior com nome, perfil e "Sair", aba "Perfil e acesso"                                                                                                    |
| `styles.css`                                   | Bloco no fim do arquivo com os estilos do login, da barra de usuário e da matriz de permissões; regra global `[hidden]`                                                                                |
| `test/unit/regras.test.js`                     | Testes unitários das regras novas (de 103 para 129 testes)                                                                                                                                             |
| `test/e2e/helpers.js` e 6 arquivos e2e antigos | Os testes antigos entram logados pelo helper `abrirApp` (primeiro acesso); 1 linha de login em cada segunda aba; o menu passa a ter 5 itens                                                            |
| `test/e2e/acesso.e2e.test.js`                  | Novo: testes de navegador do login, das permissões, dos usuários e da matriz                                                                                                                           |
| `LEIA-ME.txt`                                  | Seções "Login e perfis", "Esqueci a senha" e "Segurança (limitação)"; ajustes no uso, na atualização e nos dados danificados                                                                           |
| `CHANGELOG.md`                                 | Entradas em Adicionado, Alterado, Segurança e Atenção ao atualizar                                                                                                                                     |
| `docs/`                                        | Cartão 28 no milestone v1.5 em `fluxo-de-trabalho.md`, seção 9.1 em `codigo/modelo-de-dados.md`, este relatório e as capturas em `docs/img/`                                                           |

Matriz de permissões:

| Permissão                            | Administrador | Gestor (padrão) | Operador (padrão) | Configurável                         |
| ------------------------------------ | ------------- | --------------- | ----------------- | ------------------------------------ |
| Ver painel, produtos e movimentações | sim           | sim             | sim               | não (sempre)                         |
| Registrar movimentação               | sim (fixo)    | sim             | sim               | sim                                  |
| Cadastrar e editar produtos          | sim (fixo)    | sim             | não               | sim                                  |
| Excluir produtos                     | sim (fixo)    | sim             | não               | sim                                  |
| Exportar CSV                         | sim (fixo)    | sim             | não               | sim                                  |
| Restaurar dados                      | sim (fixo)    | não             | não               | sim                                  |
| Gerenciar usuários e permissões      | sim (fixo)    | não             | não               | **não** (exclusiva do administrador) |

Decisões principais:

- **PBKDF2-SHA-256 com 600 000 iterações**, salt aleatório por usuário e as iterações gravadas por usuário (custo medido: cerca de 93 ms por login).
- **Sessão por aba** (`sessionStorage`): uma aba nova pede o login de novo. A cada ação, o usuário e o perfil são relidos do armazenamento.
- **Gerenciar usuários é exclusivo e fixo do Administrador**: se um Gestor pudesse gerenciar usuários, poderia se promover a administrador.
- **Último administrador ativo protegido**: não pode ser desativado nem rebaixado.
- **Atraso progressivo** a partir da 5ª falha seguida na aba (1 s até 30 s) e mensagem sempre genérica ("Usuário ou senha inválidos.").

## 5. Evidências

Antes (versão 1.4/develop, `6e11f45`): o painel abre direto, sem login, com "Restaurar dados" e "Novo produto" à vista.

![Painel da Visão geral aberto direto, sem tela de login, com os botões Restaurar dados e Novo produto visíveis](img/aula4-antes-painel-sem-login.png)

Depois (branch `feat/28-login-perfis-permissoes`):

![Tela de Primeiro acesso com usuário admin, nome de exibição e os campos de senha preenchidos e mascarados](img/aula4-depois-primeiro-acesso.png)

Primeiro acesso: o sistema pede a senha do administrador, sem senha padrão.

![Tela Entrar no StockLab com o usuário oper1 digitado e o aviso Você saiu do StockLab](img/aula4-depois-login.png)

Login depois de "Sair": usuário e senha, com o usuário `oper1` digitado.

![Aba Perfil e acesso do administrador com Meu perfil, a tabela de usuários e a matriz de permissões](img/aula4-depois-perfil-admin.png)

Aba "Perfil e acesso" do administrador: meu perfil, usuários (admin, gestor1 e oper1) e a matriz de permissões do Gestor e do Operador.

![Catálogo de produtos visto pelo Operador, sem os botões Novo produto, Exportar e Restaurar dados e com traço na coluna Ações](img/aula4-depois-operador.png)

Visão do Operador na aba Produtos: sem "Novo produto", "Exportar CSV" e "Restaurar dados", e sem "Editar" e "Excluir" nas linhas.

Testes (`npm test`, executado em 01/12/2026):

| Situação              | Unitários           | E2E                 | Tempo do e2e       |
| --------------------- | ------------------- | ------------------- | ------------------ |
| Antes (`6e11f45`)     | 103                 | 112                 | 64 s               |
| Depois (esta entrega) | 129, todos passando | 136, todos passando | cerca de 2 min 4 s |

O e2e ficou mais lento porque cada entrada no sistema agora passa pelo PBKDF2 e pelo login.

Commits da branch (`git log --oneline 6e11f45..HEAD`):

```text
c8c2b27 feat: cria a aba Perfil e acesso e aplica as permissões por perfil (#30)
5d4485b feat: exige login com primeiro acesso do admin e senha com PBKDF2 (#30)
60da84d feat: cria regras puras de usuários, perfis e permissões (#30)
```

O commit desta documentação vem depois desses três.

## 6. Resultado

Critérios de aceite da issue #30:

- ✔ Sem sessão, o sistema abre na tela de login e nenhum dado do estoque aparece
- ✔ Primeiro acesso: criar a senha do admin (sem senha padrão no código); login e "Sair" funcionam
- ✔ Senha errada ou usuário desativado é recusado com mensagem genérica; a senha é guardada só como hash PBKDF2 com salt
- ✔ "Meu perfil": troca de nome e de senha (exige a senha atual)
- ✔ O admin cria usuários, muda o perfil, desativa e redefine a senha; o último admin ativo não pode ser desativado nem rebaixado
- ✔ Permissões por perfil configuráveis (Gestor e Operador); botões escondidos e ação bloqueada também no código
- ✔ "Restaurar dados" não apaga os usuários nem as permissões
- ✔ `npm test` passa: regras novas com testes unitários, e2e de login e permissões, suíte antiga adaptada para entrar logada
- ✔ LEIA-ME e CHANGELOG atualizados, com a limitação de segurança; capturas antes e depois

Revisão de segurança (01/12/2026, commit `c8c2b27`): 18 ataques do plano, com 28 verificações automatizadas fora da suíte. Todas passaram.

- Sem sessão, nenhum dado aparece.
- Ações do Operador forçadas pelo DOM e pelo console são recusadas, sem download, sem `confirm()` e sem gravação.
- Sessões forjadas inválidas voltam ao login.
- O nome com `<img onerror>` aparece como texto.
- Nenhuma senha em texto no armazenamento nem na URL.
- Tempo de login para usuário inexistente e para senha errada: cerca de 222 ms e 228 ms.
- Atraso progressivo ativo.
- Desativação cruzada simultânea dos dois admins (5 rodadas): sempre sobra um admin ativo.
- A aba de um usuário desativado volta ao login.
- "Restaurar dados" preserva os usuários.
- Iterações absurdas no armazenamento são tratadas como dado corrompido, sem travar.

Riscos aceitos: sessão forjada com o id e a geração corretos do admin, e edição manual do `localStorage`. Ver a limitação abaixo.

> **Limitação de segurança (leia antes de usar):** sem back-end, quem tem acesso ao navegador pode alterar o `localStorage`, apagar os usuários ou forjar a sessão da aba. Isto é **controle de uso, não proteção forte**. (Texto de 01/12/2026; hoje a API do servidor ainda não tem login nem confere perfil, autenticação planejada no cartão 34.)

## 7. Próxima ação

- Verificação manual no Firefox via `file://` (Web Crypto).
- Feito: PR #38 mergeado e validado na `develop` (129/129 unitários, 136/136 e2e).
- v2.0: autenticação no back-end Node.js (cartões 13 e 14), com sessão no servidor.
