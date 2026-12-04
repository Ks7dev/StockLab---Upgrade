# Acesso: login, sessão, perfis e permissões

Versão documentada: StockLab v1.5, develop após o PR #43 (cartão 21, issue #23; origem `0a670f8` e `fc64997`): `app.js` 1625 linhas, `regras.js` 938, `index.html` 227, `styles.css` 62. As referências `app.js` Lnnn, `regras.js` Lnnn e `index.html` Lnnn são desse código; referências da v1.4 vêm marcadas com "(v1.4)".

[Voltar ao README](README.md)

Este documento descreve o acesso ao StockLab introduzido pela issue #30: a tela de entrada, o primeiro acesso, o login com senha protegida por PBKDF2, a sessão por aba, os três perfis, as permissões configuráveis e a aba **Perfil e acesso**. Ele descreve o que o código faz **hoje** na develop. As regras de negócio correspondentes são R30 a R36 em [regras-de-negocio.md](regras-de-negocio.md).

## 1. Visão geral

O que existe:

- **Login local:** usuário e senha, conferidos no navegador. Não há servidor.
- **Três perfis** (`PERFIS`, `regras.js` L493): Administrador, Gestor e Operador (`ROTULOS_PERFIL`, `regras.js` L494).
- **Seis permissões** (`PERMISSOES`, `regras.js` L499). Cinco são configuráveis para Gestor e Operador (`PERMISSOES_CONFIGURAVEIS`, `regras.js` L509); `gerenciar_usuarios` é exclusiva do Administrador.
- **Aba Perfil e acesso:** todo usuário altera o próprio nome e a própria senha; o Administrador também cria usuários, muda perfis, ativa e desativa, redefine senhas e edita a matriz de permissões.

Onde está no código:

| Parte                                         | Local                                                                                                                                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login, sessão, permissões e cripto no app     | bloco `// ---- Issue #30: login, sessão e permissões ----` (`app.js` L313) em diante; a aba Perfil começa em `// ---- Issue #30: aba Perfil e acesso ----` (`app.js` L932); a tela de entrada vai até o fim do arquivo (L1575) |
| Regras puras de usuários, perfis e permissões | bloco `// ---- Issue #30: usuários, perfis e permissões` (`regras.js` L491) até `atrasoLogin` (`regras.js` L800)                                                                                                               |
| Estrutura da tela de entrada e da aba Perfil  | `index.html` (ver [interface-html.md](interface-html.md))                                                                                                                                                                      |

> [!WARNING]
> **Limitação de segurança.** O login, os perfis e as permissões existem só na tela, no navegador; **a API do servidor ainda não tem login nem confere perfil** (autenticação planejada, cartão 34). Isto é um controle de uso, não uma proteção forte. O próprio `index.html` diz isso na nota da tela de entrada (`A API do servidor ainda não tem login nem confere perfil (autenticação planejada), então isto é um controle de uso, não uma proteção forte.` em `index.html` L41). Quem usa as ferramentas do navegador pode editar o acesso gravado ou forjar a sessão. Ver a seção 12.

## 2. Chaves de armazenamento

| Chave                            | Armazenamento    | Constante                               | Conteúdo                                        |
| -------------------------------- | ---------------- | --------------------------------------- | ----------------------------------------------- |
| `stocklab.demo.v15`              | `localStorage`   | `KEY` (`app.js` L72)                    | Dados do estoque (produtos e movimentações).    |
| `stocklab.demo.v14`              | `localStorage`   | `KEY_V14` (`app.js` L74)                | Dados da v1.4, só lidos para migrar.            |
| `stocklab.demo.v15.corrompido`   | `localStorage`   | `KEY_CORROMPIDO` (`app.js` L76)         | Cópia do estoque ilegível.                      |
| `stocklab.acesso.v15`            | `localStorage`   | `KEY_ACESSO` (`app.js` L100)            | Usuários, permissões e contador de ids.         |
| `stocklab.acesso.v15.corrompido` | `localStorage`   | `KEY_ACESSO_CORROMPIDO` (`app.js` L101) | Cópia do texto de acesso que não pôde ser lido. |
| `stocklab.sessao.v15`            | `sessionStorage` | `KEY_SESSAO` (`app.js` L102)            | `{usuarioId, geracao}` da aba.                  |
| `stocklab.tentativas.v15`        | `sessionStorage` | `KEY_TENTATIVAS` (`app.js` L103)        | `{falhas, liberarEm}` do login da aba.          |
| `stocklab.aviso-login.v15`       | `sessionStorage` | `KEY_AVISO_LOGIN` (`app.js` L104)       | Texto de uso único mostrado na tela de entrada. |

O formato campo a campo do acesso está em [modelo-de-dados.md](modelo-de-dados.md) §9.1; ele não se repete aqui. O conteúdo é validado por `validarDadosAcesso` (`regras.js` L748) em toda leitura (`lerAcesso`, `app.js` L370) e em toda gravação (`gravarAcesso`, `app.js` L385).

> [!NOTE]
> "Restaurar dados" (`POST /api/dados/restaurar`) restaura os dados **do servidor**, para todos, e só funciona no modo demonstração (`npm run dev` ou `STOCKLAB_DEMO=1`; com `npm start` puro a API responde 403). Não apaga usuários nem permissões, que ficam no `localStorage` (`stocklab.acesso.v15`).

## 3. Tela de entrada

`mostrarEntrada` (`app.js` L1429) decide o que a tela de entrada mostra. Ela é chamada no fim do script, quando não há sessão válida (`app.js` L1624), e de novo quando uma aba precisa voltar à entrada.

```mermaid
flowchart TD
    A["mostrarEntrada"] --> B{"temCripto"}
    B -->|"não"| C["ERRO_SEM_CRIPTO, formulários desabilitados"]
    B -->|"sim"| D{"lerAcesso: estado"}
    D -->|"indisponivel"| E["ERRO_ARMAZENAMENTO, formulários desabilitados"]
    D -->|"corrompido"| F["copia para KEY_ACESSO_CORROMPIDO e mostra AVISO_ACESSO_CORROMPIDO"]
    F --> H["Primeiro acesso: criar o administrador"]
    D -->|"vazio"| H
    D -->|"ok"| G["Login: usuário e senha"]
```

Detalhes:

- **Sem Web Crypto** (`temCripto` falso, `app.js` L315): mostra `ERRO_SEM_CRIPTO` (`app.js` L117), exibe o painel de login e desabilita os campos (`desabilitarEntrada`, `app.js` L1414).
- **`localStorage` bloqueado** (`lerAcesso` devolve 'indisponivel'): mostra `ERRO_ARMAZENAMENTO` (`app.js` L119) e desabilita os campos.
- **Acesso corrompido:** o texto bruto é copiado para `stocklab.acesso.v15.corrompido` (dentro de um `try`) e a tela volta ao primeiro acesso com `AVISO_ACESSO_CORROMPIDO` (`app.js` L111). O estoque não é tocado.
- **Aviso guardado:** `encerrarSessao` grava o texto em `KEY_AVISO_LOGIN` antes de recarregar; `mostrarEntrada` lê esse texto uma vez, apaga a chave e o exibe (uso único). Um aviso passado como parâmetro (por exemplo `ADMIN_JA_CRIADO`) tem prioridade sobre o guardado.
- **Listener `storage`** (`app.js` L1444): enquanto a tela de entrada está visível, uma mudança em `KEY_ACESSO` (ou limpeza geral, chave nula) refaz `mostrarEntrada`. Assim, se outra aba criou o administrador, esta aba passa do primeiro acesso ao login. O listener é registrado uma vez só (`ouvindoEntrada`).

## 4. Primeiro acesso

`criarAdministrador` (`app.js` L1551) cria o único usuário inicial. Passo a passo:

1. Limpa os erros e valida o nome de exibição (`validarNomeExibicao`, `regras.js` L553) e, depois, a senha e a confirmação (`validarSenha`, `regras.js` L605). Havendo erro, mostra-o no bloco `pa-erro` e marca o campo com `marcarInvalido` (`app.js` L989): `aria-invalid` e foco.
2. **Primeira checagem:** se o acesso já está `ok` (outra aba criou o administrador), mostra `ADMIN_JA_CRIADO` (`app.js` L113) e volta à entrada.
3. Calcula a credencial com `novaCredencial` (`app.js` L341), desabilitando o botão e travando reenvios (`ocupado`).
4. **Segunda checagem**, depois do cálculo do hash: se outra aba criou o administrador nesse intervalo, mostra `ADMIN_JA_CRIADO` e não grava.
5. Monta o usuário e o acesso:

   | Campo                                | Valor                                          |
   | ------------------------------------ | ---------------------------------------------- |
   | `id`                                 | `1` (`app.js` L1590)                           |
   | `usuario`                            | `'admin'` (`app.js` L1591)                     |
   | `nome`, `perfil`, `ativo`, `geracao` | nome informado, `'administrador'`, `true`, `0` |
   | `salt`, `hash`, `iteracoes`          | da credencial calculada                        |
   | `permissoes`                         | cópia de `PERMISSOES_PADRAO`                   |
   | `proximoIdUsuario`                   | `2`                                            |

6. Grava com `gravarAcesso`; se falhar (ou se a credencial não pôde ser calculada), mostra `FALHA_GRAVAR_ACESSO` (`app.js` L115).
7. Grava a sessão (`gravarSessao`), relê com `sessaoValida` e chama `iniciarPainel(s, true)`.

## 5. Login

`entrarComSenha` (`app.js` L1495), passo a passo:

1. Lê o contador da aba (`lerTentativas`, `app.js` L1482). Se ainda não passou `liberarEm`, mostra `muitasTentativas(s)` (`app.js` L121) e **não calcula nada**.
2. Normaliza o usuário (`normalizarUsuario`, `regras.js` L545: sem espaços nas pontas e em minúsculas) e procura-o no acesso.
3. Chama `senhaConfere(u ?? CREDENCIAL_FICTICIA, senha)` (`app.js` L1518): usuário inexistente também paga o PBKDF2.
4. Se o usuário não existe, está inativo (`ativo !== true`) ou a senha não confere: soma uma falha, grava `{falhas, liberarEm: agora + atrasoLogin(falhas)}` em `KEY_TENTATIVAS` (`atrasoLogin(falhas)`, `app.js` L1529), limpa a senha e mostra sempre `LOGIN_INVALIDO` (`app.js` L107): 'Usuário ou senha inválidos.'.
5. Se confere: apaga `KEY_TENTATIVAS` (o contador zera), grava a sessão, relê com `sessaoValida` e chama `iniciarPainel(s, true)`.

**Mensagem única e mesmo custo.** Usuário inexistente, usuário inativo e senha errada produzem a mesma mensagem e o mesmo trabalho (um PBKDF2 completo): nem o texto nem o tempo revelam se o usuário existe. `CREDENCIAL_FICTICIA` (`app.js` L358) fornece `salt`, `hash` e `iteracoes` fixos para o caso de não haver usuário.

### Atraso progressivo

`atrasoLogin` (`regras.js` L800) devolve a espera, em milissegundos, antes da próxima tentativa, dado o número de falhas seguidas **na aba**:

| Falhas seguidas | Espera antes da próxima tentativa |
| --------------- | --------------------------------- |
| 0 a 4           | nenhuma                           |
| 5ª              | 1 s                               |
| 6ª              | 2 s                               |
| 7ª              | 4 s                               |
| 8ª              | 8 s                               |
| 9ª              | 16 s                              |
| 10ª em diante   | 30 s (teto)                       |

O contador fica no `sessionStorage` e vale por aba: uma aba nova começa do zero.

```mermaid
sequenceDiagram
    actor U as Usuário
    participant T as Tela de entrada
    participant A as app.js
    participant S as sessionStorage
    participant L as localStorage
    participant W as Web Crypto
    U->>T: usuário e senha
    T->>A: entrarComSenha
    A->>S: lerTentativas (liberarEm)
    A->>L: lerAcesso
    A->>W: PBKDF2 (usuário real ou CREDENCIAL_FICTICIA)
    W-->>A: hash derivado
    alt confere e usuário ativo
        A->>S: remove tentativas, grava sessão
        A->>T: iniciarPainel
    else falha
        A->>S: grava falhas e liberarEm
        A->>T: Usuário ou senha inválidos.
    end
```

## 6. Senha e PBKDF2

| Item       | Valor                                                             | Onde                               |
| ---------- | ----------------------------------------------------------------- | ---------------------------------- |
| Algoritmo  | PBKDF2-HMAC-SHA-256 pela Web Crypto                               | `derivarHash` (`app.js` L321)      |
| Iterações  | 600 000                                                           | `ITERACOES_PBKDF2` (`app.js` L106) |
| Salt       | 16 bytes aleatórios por credencial, em 32 caracteres hexadecimais | `novaCredencial` (`app.js` L341)   |
| Hash       | 256 bits (32 bytes), em 64 caracteres hexadecimais                | `derivarHash` (`app.js` L321)      |
| Comparação | em tempo constante (mesmo tamanho: 64 hex)                        | `hashesIguais` (`app.js` L350)     |

Cada usuário guarda o próprio `salt`, o `hash` e o número de `iteracoes` usado. Nenhuma senha é gravada em texto.

**Faixa aceita de iterações.** Ao ler o acesso, `usuarioGravadoValido` (`regras.js` L720) só aceita `iteracoes` entre `ITERACOES_MINIMO` (`regras.js` L535, 100 000) e `ITERACOES_MAXIMO` (`regras.js` L536, 5 000 000); `salt` precisa ter 32 e `hash` 64 caracteres hexadecimais. O código não registra o motivo dos limites; o efeito é que um acesso gravado fora dessa faixa é tratado como corrompido.

## 7. Sessão por aba e geração

A sessão é um objeto `{usuarioId, geracao}` no `sessionStorage` da aba. Ela **não** guarda perfil nem permissões: estes são relidos do acesso a cada ação.

| Função             | Linha         | O que faz                                                                                                                |
| ------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `lerSessao`        | `app.js` L395 | Lê e valida a forma da sessão (`usuarioId` e `geracao` inteiros seguros); inválida vira `null`.                          |
| `gravarSessao`     | `app.js` L408 | Grava `{usuarioId: u.id, geracao: u.geracao}`.                                                                           |
| `sessaoValida`     | `app.js` L417 | Relê sessão **e** acesso; vale se o usuário existe, está ativo (`ativo === true`) e a `geracao` é igual. Não grava nada. |
| `sessaoOuEncerrar` | `app.js` L427 | Devolve a sessão válida ou chama `encerrarSessao(AVISO_SESSAO_ENCERRADA)`.                                               |
| `encerrarSessao`   | `app.js` L453 | Remove a sessão, guarda o aviso em `KEY_AVISO_LOGIN` e recarrega a página (`location.reload()`, `app.js` L458).          |

O que **derruba** a sessão (a aba volta à entrada, com `AVISO_SESSAO_ENCERRADA`, 'Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.'):

- `trocarSenha` (`app.js` L1040) ou `redefinirSenha` (`app.js` L1213) sobem `geracao` em 1 (`u.geracao += 1`, `app.js` L1089; `alvo.geracao += 1`, `app.js` L1250): as **outras** abas daquele usuário caem no próximo `sessaoValida` ou no evento `storage`. Na aba que trocou a senha, `salvarAcesso` grava a sessão nova com a geração atual.
- **Desativar** o usuário (`alternarAtivo`): `sessaoValida` exige `ativo === true`.
- Acesso apagado ou corrompido: `lerAcesso` não devolve 'ok'.

O que **não** derruba: mudar o perfil ou as permissões. A aba é atualizada (`aplicarPermissoes`, `app.js` L468) sem sair.

**Sair.** O botão dispara `encerrarSessao(AVISO_SAIU)` (listener `logout-btn`, `app.js` L1377; `AVISO_SAIU`, `app.js` L108: 'Você saiu do StockLab.').

```mermaid
stateDiagram-v2
    [*] --> Entrada
    Entrada --> Painel: "login ou primeiro acesso: gravarSessao e iniciarPainel"
    Painel --> Painel: "mudança de perfil ou de permissões: aplicarPermissoes"
    Painel --> Encerrada: "Sair, senha trocada, usuário desativado ou acesso alterado"
    Encerrada --> Entrada: "encerrarSessao recarrega a página"
```

## 8. Permissões

Ids e rótulos (`ROTULOS_PERMISSAO`, `regras.js` L512):

| Id                   | Rótulo                          |
| -------------------- | ------------------------------- |
| `movimentar`         | Registrar movimentação          |
| `produto_editar`     | Cadastrar e editar produtos     |
| `produto_excluir`    | Excluir produtos                |
| `exportar`           | Exportar CSV                    |
| `restaurar`          | Restaurar dados                 |
| `gerenciar_usuarios` | Gerenciar usuários e permissões |

### Matriz padrão

`PERMISSOES_PADRAO` (`regras.js` L520) vale no primeiro acesso e é editável na aba Perfil e acesso.

| Permissão                       | Administrador | Gestor           | Operador         |
| ------------------------------- | ------------- | ---------------- | ---------------- |
| Registrar movimentação          | sim (fixo)    | sim              | sim              |
| Cadastrar e editar produtos     | sim (fixo)    | sim              | não              |
| Excluir produtos                | sim (fixo)    | sim              | não              |
| Exportar CSV                    | sim (fixo)    | sim              | não              |
| Restaurar dados                 | sim (fixo)    | não              | não              |
| Gerenciar usuários e permissões | sim (fixo)    | não configurável | não configurável |

Ver o painel, os produtos, as movimentações, a aba Sobre e a própria aba Perfil (nome e senha) não exige permissão: vale para todo usuário com sessão válida.

### Funções

- `permissoesDoPerfil` (`regras.js` L639): Administrador recebe todas, fixas (`[...PERMISSOES]`). Gestor e Operador recebem as da configuração que sejam configuráveis. Perfil desconhecido ou configuração inválida: nenhuma (falha fechada).
- `temPermissao` (`regras.js` L650): verdadeiro só para usuário **ativo** (`ativo === true`) cujo perfil tem a permissão.
- `pode` (`app.js` L433): usa a última leitura (`atual`) e serve **só para desenhar** (esconder botões, decidir o que mostrar).
- `exigir` (`app.js` L436): é a entrada de toda ação. Relê a sessão e o acesso (`sessaoOuEncerrar`), atualiza `atual`, reaplica as permissões na tela e, sem a permissão, avisa com `semPermissao` (`app.js` L132: `Seu perfil não tem permissão para ${ACOES[p]}.`, com os textos de `ACOES`, `app.js` L123) e devolve falso.
- `exigirOuFechar` (`app.js` L448): o mesmo, para ações vindas de um diálogo; sem permissão, fecha o diálogo.
- `aplicarPermissoes` (`app.js` L468): mostra nome, perfil e avatar na barra; esconde `add-btn` (`app.js` L476), `reset-btn` (`app.js` L477), `export-btn` (`app.js` L478) e `move-btn` (`app.js` L479) sem a permissão; fecha diálogos abertos cujo perfil perdeu a permissão; e redesenha a aba Perfil se ela estiver visível. As linhas da tabela de produtos só mostram Editar e Excluir com `pode('produto_editar')` (`app.js` L624) e `pode('produto_excluir')` (`app.js` L627).

Esconder um botão não basta: como cada ação chama `exigir` de novo, forçar o DOM (mostrar o botão por DevTools) não dá permissão.

### Ação, permissão e função

| Ação                                                                                 | Permissão            | Funções                                                                                                      |
| ------------------------------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------ |
| Abrir e salvar produto (novo ou edição)                                              | `produto_editar`     | `openProduct` (`app.js` L698), `saveProduct` (`app.js` L719)                                                 |
| Excluir produto                                                                      | `produto_excluir`    | `removeProduct` (`app.js` L793), `confirmRemoveProduct` (`app.js` L821)                                      |
| Registrar movimentação                                                               | `movimentar`         | `openMovement` (`app.js` L853), `saveMovement` (`app.js` L890)                                               |
| Exportar CSV                                                                         | `exportar`           | `exportCsv` (`app.js` L920)                                                                                  |
| Restaurar dados                                                                      | `restaurar`          | listener do `reset-btn` (`app.js` L1360)                                                                     |
| Criar usuário, mudar perfil, ativar ou desativar, redefinir senha, salvar permissões | `gerenciar_usuarios` | `criarUsuario`, `mudarPerfil`, `alternarAtivo`, `abrirRedefinirSenha` e `redefinirSenha`, `salvarPermissoes` |

## 9. Aba Perfil e acesso

`renderPerfil` (`app.js` L935) desenha a aba. Mostra a todos o usuário, o perfil e o campo de nome; só para quem tem `gerenciar_usuarios` mostra os painéis de usuários e de permissões (`painel-usuarios` e `painel-permissoes`).

| Função                | Linha          | O que faz                                                                                                | Mensagem de sucesso                                                       |
| --------------------- | -------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `renderPerfil`        | `app.js` L935  | Desenha usuário, perfil, tabela de usuários e matriz. Preserva marcas não salvas da matriz (ver abaixo). |                                                                           |
| `comTrava`            | `app.js` L971  | Um envio por vez (`gestaoOcupada`); desabilita o botão enquanto roda.                                    |                                                                           |
| `limparErros`         | `app.js` L982  | Esvazia e esconde os blocos de erro e tira `aria-invalid`.                                               |                                                                           |
| `marcarInvalido`      | `app.js` L989  | Mostra o erro, marca `aria-invalid` e foca o campo.                                                      |                                                                           |
| `acessoAtual`         | `app.js` L995  | Relê o acesso; se não estiver 'ok', encerra a sessão.                                                    |                                                                           |
| `salvarAcesso`        | `app.js` L1004 | Grava o acesso, reaplica a sessão e a tela e avisa. Falha de gravação: `FALHA_GRAVAR_ACESSO`.            | a que for passada                                                         |
| `salvarNome`          | `app.js` L1019 | Valida (`validarNomeExibicao`) e grava o nome do próprio usuário.                                        | `Nome atualizado.`                                                        |
| `trocarSenha`         | `app.js` L1040 | Exige a senha atual ('A senha atual não confere.'), valida a nova, grava e sobe a geração.               | `Senha alterada.`                                                         |
| `criarUsuario`        | `app.js` L1093 | Valida usuário, nome, perfil e senha; confere de novo depois do hash; grava com `proximoIdUsuario`.      | `Usuário ${n.usuario} criado.`                                            |
| `mudarPerfil`         | `app.js` L1157 | Valida com `validarAlteracaoUsuario` e troca o perfil.                                                   | `Perfil de ${v.usuario.usuario} alterado para ${ROTULOS_PERFIL[perfil]}.` |
| `alternarAtivo`       | `app.js` L1175 | Ativa ou desativa (com a mesma validação).                                                               | `Usuário ${v.usuario.usuario} ativado.` ou `... desativado.`              |
| `abrirRedefinirSenha` | `app.js` L1194 | Abre o diálogo de nova senha para outro usuário.                                                         |                                                                           |
| `redefinirSenha`      | `app.js` L1213 | Valida a senha, grava e sobe a geração do alvo.                                                          | `Senha de ${alvo.usuario} redefinida.`                                    |
| `salvarPermissoes`    | `app.js` L1254 | Lê as marcas, valida com `validarPermissoes` e grava a matriz.                                           | `Permissões salvas.`                                                      |
| `ligarEventosPerfil`  | `app.js` L1272 | Liga formulários, tabela de usuários e botão de permissões.                                              |                                                                           |

Detalhes:

- **Um envio por vez.** Troca de senha, criação de usuário e redefinição passam por `comTrava`, porque o cálculo do hash é assíncrono.
- **Conferência depois do hash.** `criarUsuario` e `redefinirSenha` chamam `exigir` e releem o acesso depois do cálculo, pois outra aba pode ter mudado usuários ou permissões nesse tempo.
- **Marcas não salvas da matriz.** `assinaturaMatriz` (`app.js` L933) guarda as permissões que a matriz desenhou. `renderPerfil` só redesenha a matriz quando as permissões gravadas mudam; assim, redesenhar a aba por outro motivo não apaga as caixas que o administrador marcou e ainda não salvou. `salvarPermissoes` lê as marcas **antes** de chamar `exigir`, que redesenha a aba.
- **Troca da própria senha** usa `sessaoOuEncerrar`, não `exigir`: não depende de permissão.
- **Auto-desativação.** Se o administrador desativa o próprio usuário (havendo outro administrador ativo), a sessão cai em `salvarAcesso`, porque `sessaoValida` exige `ativo === true`.

## 10. Último administrador

Sempre há pelo menos um administrador ativo, em duas camadas:

- `validarAlteracaoUsuario` (`regras.js` L664) simula a mudança de perfil ou de situação sobre a lista relida do armazenamento. Se a lista ficar sem administrador ativo, recusa com `'É preciso manter pelo menos um administrador ativo.'` (`regras.js` L694). Também recusa usuário inexistente, perfil inválido e situação que não seja booleana. Não altera a entrada.
- `validarDadosAcesso` (`regras.js` L748) recusa, na leitura, um acesso sem administrador ativo (`'Nenhum administrador ativo.'`, `regras.js` L766); nesse caso o acesso é tratado como corrompido (seção 3).

O administrador **não redefine a própria senha** pela tabela de usuários: a linha do próprio usuário não tem o botão "Redefinir senha" e `abrirRedefinirSenha` e `redefinirSenha` respondem com `USE_MEU_PERFIL` (`app.js` L131: 'Para trocar a sua senha, use Meu perfil.'). A troca da própria senha é feita na seção de senha da aba, que exige a senha atual.

## 11. Validações

| Campo            | Regra                                                                                                        | Mensagem                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Nome de exibição | vazio depois do `trim`                                                                                       | `'Informe o nome de exibição.'` (`regras.js` L556)                                                                                    |
| Nome de exibição | mais de 60 caracteres (`NOME_MAXIMO`, `regras.js` L532; conta pontos de código, `tamanho`, `regras.js` L540) | `'O nome pode ter no máximo 60 caracteres.'` (`regras.js` L561)                                                                       |
| Nome de exibição | caracteres de controle (`CONTROLE`, `regras.js` L542)                                                        | `'O nome não pode ter caracteres de controle.'` (`regras.js` L567)                                                                    |
| Usuário          | formato `/^[a-z0-9._-]{3,32}$/` (`USUARIO_FORMATO`, `regras.js` L529), depois de normalizar                  | `ERRO_USUARIO` (`regras.js` L530): 'O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.' |
| Usuário          | já existe (sem diferenciar maiúsculas)                                                                       | `'Este usuário já existe.'` (`regras.js` L588)                                                                                        |
| Perfil           | fora de `PERFIS`                                                                                             | `'Selecione um perfil válido.'` (`regras.js` L595)                                                                                    |
| Senha            | menos de 8 caracteres (`SENHA_MINIMO`, `regras.js` L533)                                                     | `'A senha precisa ter pelo menos 8 caracteres.'` (`regras.js` L610)                                                                   |
| Senha            | mais de 128 caracteres (`SENHA_MAXIMO`, `regras.js` L534)                                                    | `'A senha pode ter no máximo 128 caracteres.'` (`regras.js` L616)                                                                     |
| Senha            | só espaços                                                                                                   | `'A senha não pode ter só espaços.'` (`regras.js` L622)                                                                               |
| Confirmação      | diferente da senha                                                                                           | `'A confirmação não confere com a senha.'` (`regras.js` L628)                                                                         |
| Permissões       | chave ausente, lista que não é array ou id fora de `PERMISSOES_CONFIGURAVEIS`                                | `'Permissões inválidas.'` (`regras.js` L705)                                                                                          |

A ordem de `validarNovoUsuario` (`regras.js` L579) é usuário (formato, depois unicidade), nome e perfil; a senha é validada em seguida, por `validarSenha`. A senha **não** sofre `trim`.

## 12. Limitações de segurança

- **A API não tem autenticação nem confere perfil.** O login, os perfis e as permissões são conferidos só no navegador; quem chamar a API diretamente (por exemplo com `curl`) lê, altera e apaga os dados sem usuário nem senha, mesmo que a tela esconda o botão. Autenticação na API está planejada (cartão 34) e ainda não existe; até lá o servidor escuta só em `127.0.0.1` e não deve ser exposto na rede. As senhas ficam só como hash PBKDF2, mas o acesso e a sessão ficam em armazenamentos que o usuário do navegador controla.
- **Sessão forjável.** Quem tem as ferramentas do navegador pode gravar uma sessão `{usuarioId, geracao}` válida na aba.
- **Dados editáveis.** Quem tem as ferramentas do navegador pode alterar ou apagar usuários e permissões em `stocklab.acesso.v15`. Alterações inválidas são recusadas pela leitura (`validarDadosAcesso`), mas alterações válidas valem.
- **Recuperação da senha do único administrador.** O LEIA-ME (seção ESQUECI A SENHA) manda apagar a chave `stocklab.acesso.v15` nas ferramentas do desenvolvedor: o sistema volta ao primeiro acesso, os produtos e as movimentações são mantidos e os usuários são perdidos.
- **Web Crypto.** O login depende dela (Chrome ou Edge, pelo endereço do servidor, `http://127.0.0.1:3000` ou `http://localhost:3000`; abrir o `index.html` por `file://` mostra "Servidor indisponível"); sem ela os formulários ficam desabilitados.

O LEIA-ME (seção SEGURANCA) registra a mesma limitação e diz que a API ainda não tem login nem confere perfil, com autenticação planejada no cartão 34 (ver [docs/api.md](../api.md), Limitações).

## 13. Referências

- Regras R30 a R36 em [regras-de-negocio.md](regras-de-negocio.md) (R27 trata da permissão `restaurar`).
- Casos de uso UC-13 a UC-19 em [casos-de-uso.md](casos-de-uso.md).
- Formato dos dados de acesso: [modelo-de-dados.md](modelo-de-dados.md) §9.1.
- Funções do `app.js`: [app-js.md](app-js.md).
- Testes: `test/e2e/acesso.e2e.test.js` (login, sessão, perfis e a aba Perfil), `test/e2e/seguranca.e2e.test.js`, `test/e2e/refatoracao.e2e.test.js` (inclui o diálogo aberto à força sem permissão) e os testes de `regras.js` em `test/unit/regras.test.js`.
