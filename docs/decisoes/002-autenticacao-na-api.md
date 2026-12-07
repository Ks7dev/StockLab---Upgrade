# Decisão 002: Autenticação e permissões na API

- **Cartão:** 34 (Trello), issue #59
- **Situação:** proposta. Aguarda a pergunta 13 ao cliente (servidor só na máquina da loja ou na rede). Nada aqui foi implementado.
- **Código afetado (previsto):** `server/app.js`, `server/src/routes/*`, novos `server/src/middlewares/sessao.js`, `server/src/services/acesso.service.js` e `server/src/repositories/acesso.repository.js`; no front, `app.js` (login, sessão, Configurações) e `api.js`.

## 1. Contexto

Desde o cartão 15 o estoque fica no servidor, mas login, sessão, usuários, permissões e solicitações de acesso continuam só no navegador (`localStorage` `stocklab.acesso.v15`, `sessionStorage` para a sessão). A API não tem login nem confere perfil.

**Hoje o servidor tem três proteções:**
- escuta só em `127.0.0.1` por padrão (`server/server.js`);
- recusa cabeçalho `Host` que não seja `127.0.0.1`, `localhost` ou um nome de `STOCKLAB_HOSTS_PERMITIDOS`, contra DNS rebinding (`server/app.js`);
- avisa no console se `HOST` apontar para a rede.

Quem roda algo na mesma máquina, ou alcança o servidor quando `HOST` é trocado, lê, altera, exclui, importa e, no modo demonstração, restaura dados sem login. O controle de acesso da tela é só de interface.

**Rotas da API:**

| Método e rota | Permissão que a tela exige hoje |
|---|---|
| `GET /api/produtos`, `GET /api/produtos/:id`, `GET /api/produtos/:id/estoque-minimo`, `GET /api/categorias`, `GET /api/movimentacoes`, `GET /api/resumo` | estar logado (qualquer perfil) |
| `POST /api/movimentacoes` | `movimentar` |
| `POST /api/produtos`, `PUT /api/produtos/:id`, `POST /api/produtos/:id/ajustes` | `produto_editar` |
| `DELETE /api/produtos/:id` | `produto_excluir` |
| `GET /api/produtos/exportar.csv`, `GET /api/movimentacoes/exportar.csv` | `exportar` |
| `POST /api/dados/restaurar`, `POST /api/dados/importar` | `restaurar` (e restaurar só com `STOCKLAB_DEMO=1`) |

## 2. As duas respostas possíveis da pergunta 13

**A) Só na máquina da loja (127.0.0.1).**
- O risco que sobra é outro programa ou outra conta do mesmo computador.
- As proteções atuais cobrem o navegador (Host e CORS ausente).
- A autenticação na API passa a ser **defesa em profundidade**.
- **Recomendação:** fazer a fase 1 (abaixo), sem pressa; a prioridade cai para Média.

**B) Pela rede da loja (outros computadores ou celulares).**
- A autenticação é **pré-requisito**: o servidor não deve ser exposto antes dela.
- Também é preciso servir por HTTPS ou aceitar o risco de HTTP numa rede confiável e registrá-lo.
- **Recomendação:** fazer as fases 1 e 2 antes de qualquer uso em rede; a prioridade continua Alta.

## 3. Decisão proposta

1. **Usuários no servidor.**
   - Arquivo próprio `server/data/acesso.js`, no mesmo formato e com as mesmas garantias da decisão 001: leitura sem executar, gravação atômica, fila, backup e não sobrescrever arquivo inválido.
   - Fica separado de `dados.js` para que importar ou restaurar o estoque nunca apague usuários.
   - Conteúdo: o mesmo modelo v2 do navegador (`usuarios` com `permissoesIndividuais` e `trocarSenha`, `solicitacoes`, `proximoIdSolicitacao`), validado pelas regras puras que já existem em `regras.js`.
2. **Senhas.**
   - O mesmo PBKDF2-HMAC-SHA-256 do front (600 000 iterações, salt de 16 bytes, 256 bits), agora com `crypto.pbkdf2` do Node no servidor.
   - Os hashes atuais são compatíveis, então a migração não exige senha nova.
   - A senha passa a trafegar até o servidor; com a resposta B, isso exige HTTPS ou o risco registrado.
3. **Sessão.**
   - `POST /api/sessao` (login) devolve o cookie `stocklab_sessao`, com 32 bytes aleatórios, `HttpOnly`, `SameSite=Strict`, `Path=/` e `Secure` quando houver HTTPS.
   - Sessões ficam em memória, com expiração por inatividade (proposta: 8 h) e logout em `DELETE /api/sessao`.
   - `GET /api/sessao` devolve o usuário e as permissões efetivas (`permissoesDoUsuario`).
   - Reiniciar o servidor encerra as sessões; isso é aceitável nesta escala.
4. **Permissão por rota.**
   - Um middleware confere a sessão em todo `/api` e outro exige a permissão da tabela da seção 1.
   - Responde `401` quando não há sessão e `403` quando falta permissão, no formato de erro atual (`{ erro: { mensagem, campo } }`).
   - Releitura a cada requisição: usuário desativado ou com permissão retirada perde o acesso na hora, como a tela já faz entre abas.
5. **CSRF.**
   - `SameSite=Strict`, mais a conferência do cabeçalho `Origin` (ou `Sec-Fetch-Site: same-origin`) em todo método que não seja GET.
   - O `api.js` já faz tudo por `fetch` na mesma origem; não é preciso token.
6. **Tentativas de login.** A mesma regra de espera do front (`atrasoLogin`: 1, 2, 4… até 30 s depois de 5 erros), aplicada no servidor por usuário e por endereço.
7. **Usuários, solicitações e liberação pela API.**
   - Rotas para Usuários e permissões, Solicitação de acesso e Liberação de acesso, todas com `gerenciar_usuarios`, exceto o envio de solicitação (gestor) e Meu perfil (o próprio usuário).
   - As regras puras (`decidirSolicitacao`, `aplicarPermissoesIndividuais`, `validarPermissoesIndividuais` etc.) passam a rodar também no servidor, que tem a palavra final.
8. **Migração.**
   - No primeiro acesso depois da atualização, se o servidor não tiver usuários e o navegador tiver `stocklab.acesso.v15`, a tela oferece "Levar os usuários deste navegador para o servidor", no mesmo padrão da importação de dados do cartão 15.
   - Depois de importados, o navegador guarda só a preferência de tema.
   - Sem usuários em nenhum dos dois lugares, vale o primeiro acesso de hoje (criar o administrador), agora no servidor.
9. **Tema.** Continua só no navegador (`stocklab.tema.v15`); não é dado de segurança.

## 4. Fases

| Fase | Conteúdo | Estimativa |
|---|---|---|
| 1 | Seções 3.1 a 3.6: repositório de acesso, login/logout/sessão, middleware nas rotas de estoque, CSRF, espera de login; tela de login usando a API; testes de API (401/403 por rota e perfil) e e2e | 10 h |
| 2 | Seções 3.7 e 3.8: usuários, solicitações e liberação pela API; migração do navegador; docs e tutorial | 10 h |
| 3 (só resposta B) | HTTPS (certificado local) ou risco registrado; `STOCKLAB_HOSTS_PERMITIDOS` documentado para a rede da loja; teste manual em 2 computadores | 4 h |

## 5. Critérios de aceite (fases 1 e 2)

- Nenhuma rota de `/api` responde dados sem sessão válida (`401`), exceto `POST /api/sessao` e o primeiro acesso sem usuários.
- Cada rota da seção 1 responde `403` para perfil sem a permissão, também com permissões individuais; teste de API por rota e perfil.
- Usuário desativado ou com permissão retirada recebe `401` ou `403` na requisição seguinte.
- Cookie `HttpOnly` e `SameSite=Strict`; requisição de escrita com `Origin` de outro site recebe `403`.
- 5 senhas erradas ativam a espera também chamando a API direto.
- Senha nunca aparece em log nem em resposta; hash e salt nunca saem do servidor.
- Usuários do navegador migram sem senha nova; importar ou restaurar o estoque não mexe em `acesso.js`.
- Suíte atual passando; README, LEIA-ME, `docs/api.md`, `docs/codigo/acesso-e-perfis.md` e tutorial atualizados.

## 6. Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Token JWT no `localStorage` | Exposto a qualquer script da página (XSS); cookie `HttpOnly` não é. Revogar na hora (usuário desativado) exige lista de bloqueio, que a sessão em memória já resolve. |
| HTTP Basic | Sem logout de verdade, senha a cada requisição, janela nativa do navegador fora do padrão da tela. |
| Usuários dentro de `dados.js` | Importar ou restaurar o estoque apagaria usuários; mistura dado de negócio com credencial. |
| Biblioteca de sessão (`express-session`, Passport) | Resolve pouco além do que cabe em um middleware pequeno nesta escala, e acrescenta dependências. Pode ser revista na fase 3. |
| Manter só no navegador | Aceitável só com a resposta A e sabendo que não há defesa em profundidade; com a resposta B, inaceitável. |

## 7. Consequências e riscos

- **Sessões em memória:** reiniciar o servidor pede novo login.
- **Com a resposta B sem HTTPS:** senha e cookie trafegam em texto claro na rede local. Isso só é aceitável se registrado, e numa rede só da loja.
- **Duas fontes de verdade durante a migração** (navegador e servidor): a tela deixa de ler `stocklab.acesso.v15` assim que o servidor tiver usuários.
- **Muitos testes e2e mudam**, porque hoje montam usuários direto no `localStorage`. Os helpers passam a criar usuários pela API.
