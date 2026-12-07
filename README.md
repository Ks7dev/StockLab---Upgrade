# StockLab

Painel de estoque para um pequeno comércio (sistema fictício de um projeto de estudo do SENAI): produtos, saldos, movimentações, estoque mínimo, ajuste de inventário e exportação em CSV.

O projeto tem duas partes:

- **Navegador (front):** `index.html`, `api.js`, `app.js`, `regras.js` e `styles.css`. Desde o cartão 15 a tela **precisa do servidor**: produtos e movimentações são lidos e gravados pela API (nada disso fica no `localStorage`). Abrir o `index.html` direto pelo arquivo (`file://`) mostra "Servidor indisponível". Rode `npm start` e abra <http://127.0.0.1:3000>. O login, os perfis e a escolha de tema (Configurações) ficam só no navegador (`localStorage`), e a API ainda não tem autenticação.
- **Servidor Node.js (back-end):** API REST em JSON (Express), em `server/`, com os dados em arquivo, e que também entrega a tela.

Este arquivo explica a parte técnica. Para usar o sistema pelo navegador (login, perfis, regras de estoque), veja o [LEIA-ME.txt](LEIA-ME.txt) e o [tutorial de uso por cargo](docs/tutorial-de-uso.md).

## Requisitos

- [Node.js](https://nodejs.org/) 22 ou mais novo (LTS) e o npm que vem com ele.
- Para os testes de navegador: o Chromium do Playwright (veja a próxima seção).

O `package.json` declara `engines.node >= 22` e o `.npmrc` tem `engine-strict=true`, então o `npm install` recusa uma versão mais antiga do Node. O `.nvmrc` indica a versão `22`; com o [nvm](https://github.com/nvm-sh/nvm) basta rodar `nvm use` na pasta do projeto.

## Instalação

```
npm install
```

Instala o Express (usado pelo servidor), o Playwright e o Prettier (só para testes e formatação), nas versões fixadas no `package-lock.json`.

Só se for rodar os testes de navegador (`npm run test:e2e`), baixe o Chromium uma vez por máquina:

```
npm run setup:navegador
```

## Rodar o servidor

```
npm start      # sobe o servidor
npm run dev    # igual, mas reinicia ao salvar arquivos de server/src ou server/app.js, e liga o modo demonstração (--demo)
```

O servidor escreve no terminal `StockLab no ar: http://127.0.0.1:3000` e o caminho do arquivo de dados. Pare com `Ctrl+C`. Para conferir que está no ar:

```
curl http://127.0.0.1:3000/api/resumo
curl http://127.0.0.1:3000/api/categorias
```

### Migração dos dados do navegador

Quem usou uma versão anterior tem produtos e movimentações só no `localStorage` do navegador. Ao abrir o sistema por <http://127.0.0.1:3000>, uma faixa "Há dados salvos só neste navegador" oferece **Importar para o servidor** (pede confirmação, porque **substitui todos** os dados do servidor; o `dados.js` atual vai antes para `server/data/backup/`) ou **Descartar**. Cada produto e cada movimentação é validado pelas mesmas regras do cadastro; se algo estiver inválido, o servidor recusa tudo ("Nada foi alterado.") e lista os problemas. A chave antiga nunca é apagada: vira `stocklab.demo.v15.importado` (ou `.descartado`, ou o equivalente da v14). Dados ilegíveis só podem ser descartados. Para desligar a rota: `STOCKLAB_IMPORTACAO=0`.

### Várias abas e navegadores

Não há atualização em tempo real: duas abas (ou navegadores) abertas ao mesmo tempo só veem o que o outro fez ao voltar o foco para a aba, ao recarregar ou depois de uma ação própria (a tela relê o servidor). Quando duas pessoas mexem no mesmo dado, quem decide é a API (por exemplo, SKU repetido ou saldo que mudou).

O servidor também entrega o `index.html`, o `api.js`, o `app.js`, o `regras.js` e o `styles.css` em `http://127.0.0.1:3000/`: **é por esse endereço que se usa o sistema**. Os dados vêm do servidor, então um produto cadastrado em um navegador aparece em outro depois de recarregar. Quem usou a versão anterior e tem dados só no navegador vê a faixa "Há dados salvos só neste navegador" e pode importá-los para o servidor (isso **substitui** os dados do servidor, com backup) ou descartá-los; a cópia antiga nunca é apagada, só renomeada para `<chave>.importado` ou `<chave>.descartado`. Nenhum outro arquivo do projeto é servido.

Variáveis de ambiente (todas opcionais):

| Variável | Padrão | Para que serve |
|---|---|---|
| `PORT` | `3000` | Porta do servidor (inteiro de 0 a 65535; senão ele não inicia). |
| `HOST` | `127.0.0.1` | Endereço de escuta. O padrão só aceita conexões deste computador. |
| `STOCKLAB_DADOS_DIR` | `server/data` | Pasta onde ficam o `dados.js` e a pasta `backup/`. |
| `STOCKLAB_DEMO` | desligado | Só com `1` o modo demonstração fica ligado e `POST /api/dados/restaurar` funciona; sem a variável, ou com qualquer outro valor, responde 403. `npm run dev` liga (argumento `--demo`, igual a `STOCKLAB_DEMO=1`); `npm start` não. **Não** afeta a importação. |
| `STOCKLAB_IMPORTACAO` | ligado | Com `0`, `POST /api/dados/importar` responde 403. Deixe ligado para a migração dos dados do navegador; desligue depois de migrar. Independente de `STOCKLAB_DEMO`. |
| `STOCKLAB_HOSTS_PERMITIDOS` | (vazio) | Nomes de host extras aceitos no cabeçalho `Host`, separados por vírgula (ex.: `estoque.local,loja.casa`). Sem isso, só IP literal (v4/v6) e `localhost` são aceitos; qualquer outro nome recebe 403 (proteção contra DNS rebinding). |

**Segurança.** A API **não tem autenticação**: quem alcança a porta lê e altera tudo, inclusive substituir todos os dados por `POST /api/dados/importar` ou `POST /api/dados/restaurar`. Por isso o padrão é escutar só em `127.0.0.1` e recusar `Host` com nome de domínio (uma página qualquer na internet poderia apontar um nome dela para `127.0.0.1` e falar com a API pelo seu navegador). Não exponha o servidor na rede. `STOCKLAB_DEMO` não controla a importação: use `STOCKLAB_IMPORTACAO=0` para isso.

Exemplo (Linux e macOS), em outra porta e com os dados em outra pasta:

```
PORT=4000 STOCKLAB_DADOS_DIR=/tmp/stocklab npm start
```

No PowerShell: `$env:PORT = 4000; npm start`.

## Estrutura de pastas

```
index.html, styles.css    Tela do navegador
api.js                    Cliente HTTP da API (fetch), usado pelo app.js
app.js                    Lógica da tela (dados vêm da API; só o login e o tema usam o localStorage)
regras.js                 Regras de negócio puras, usadas pelo navegador E pelo servidor
server/
  server.js               Ponto de entrada (porta, pasta de dados, encerramento)
  app.js                  Monta o Express: rotas, arquivos do front e erros
  src/
    routes/               Rotas: produtos, movimentações, resumo, dados
    services/             Casos de uso: produtos, movimentações, estoque
    repositories/         dados.repository.js: ler e gravar o arquivo de dados
    middlewares/, utils/  Tratamento de erros e validação
    dados-exemplo.js      Dados de exemplo (servidor novo e "restaurar")
  data/                   Dados reais (fora do Git, veja a próxima seção)
test/
  unit/                   Regras de negócio e repositório
  api/                    API do servidor (sem abrir porta fixa)
  e2e/                    Navegador (Playwright + Chromium)
docs/                     API, decisões, plano, roteiro de testes, documentação do código
CHANGELOG.md, LEIA-ME.txt Histórico de mudanças e guia de uso
```

## Dados do servidor

Os dados ficam em **`server/data/dados.js`** (ou em `STOCKLAB_DADOS_DIR/dados.js`). O formato é `module.exports = <JSON>;`: o servidor só lê o JSON, nunca executa o arquivo. A decisão e os riscos estão em [docs/decisoes/001-dados-em-arquivo.md](docs/decisoes/001-dados-em-arquivo.md).

- Na primeira execução o arquivo é criado com os dados de exemplo (8 produtos e 3 movimentações).
- Toda alteração é gravada de forma atômica (escreve `dados.js.tmp` e renomeia). Antes de cada gravação, o arquivo atual é copiado para `server/data/backup/dados-AAAAMMDD-HHMMSS.js`. Ficam os **10 backups mais recentes** (`MAXIMO_BACKUPS`): depois de várias gravações ou importações, as cópias mais antigas são descartadas, então uma importação feita há muito tempo pode não ter mais o backup do que ela substituiu. Copie o `dados.js` à mão antes de operações que substituem tudo.
- `dados.js`, `backup/` e os arquivos temporários e `.corrompido-*` não vão para o Git.

### Backup

Os backups já são feitos pelo servidor. Para uma cópia sua, com o servidor parado (ou não), copie o arquivo:

```
cp server/data/dados.js dados-meu-backup.js
```

### Restaurar um backup

1. Pare o servidor (`Ctrl+C`).
2. Veja os backups com `ls server/data/backup/`. Cada nome é `dados-AAAAMMDD-HHMMSS.js` (data e hora da cópia; o mais novo é o de data mais recente). Escolha um deles.
3. Copie-o por cima do arquivo de dados, trocando `dados-AAAAMMDD-HHMMSS.js` pelo nome escolhido na listagem:
   ```
   cp server/data/backup/dados-AAAAMMDD-HHMMSS.js server/data/dados.js
   ```
4. Suba de novo com `npm start`. Se o arquivo copiado for inválido, o servidor avisa e não inicia.

O backup guarda o estado **antes** da última alteração, não depois dela.

### Arquivo danificado

Se o `dados.js` não puder ser lido ou não passar na validação, o servidor **não inicia** e **não sobrescreve nada**: mostra o erro, guarda uma cópia ao lado (`dados.js.corrompido-AAAAMMDD-HHMMSS`) e sai. Corrija o arquivo, restaure um backup (passos acima) ou apague o `dados.js` para recomeçar com os dados de exemplo (isso descarta os dados atuais).

### Voltar aos dados de exemplo

Com o servidor no ar: `curl -X POST http://127.0.0.1:3000/api/dados/restaurar`. Isso **apaga** os produtos e as movimentações atuais **do servidor, para todos que o usam** (o arquivo anterior vai para `backup/`). Por isso a rota vem **desligada**: sem `STOCKLAB_DEMO=1` ela responde 403 e não altera nada (o botão "Restaurar dados" da tela mostra esse erro). Para demonstração, use `npm run dev` ou suba com `STOCKLAB_DEMO=1` (Linux/macOS: `STOCKLAB_DEMO=1 npm start`; PowerShell: `$env:STOCKLAB_DEMO = 1; npm start`).

## API

Todas as rotas começam com `/api`. A documentação completa (campos, exemplos, códigos de erro) está em **[docs/api.md](docs/api.md)**.

| Rota | Para que serve |
|---|---|
| `GET /api/categorias` | Categorias aceitas |
| `GET /api/produtos`, `GET /api/produtos/:id` | Lista (com busca e categoria) e detalhe |
| `POST /api/produtos`, `PUT /api/produtos/:id`, `DELETE /api/produtos/:id` | Cadastrar, editar, excluir |
| `GET /api/produtos/:id/estoque-minimo` | Estoque mínimo calculado e situação |
| `POST /api/produtos/:id/ajustes` | Ajuste de inventário (a tela usa esta rota no botão "Ajustar estoque") |
| `GET /api/movimentacoes`, `POST /api/movimentacoes` | Histórico e entrada/saída |
| `GET /api/produtos/exportar.csv`, `GET /api/movimentacoes/exportar.csv` | Exportação em CSV |
| `GET /api/resumo` | Números da Visão geral |
| `POST /api/dados/restaurar` | Volta aos dados de exemplo (só com `STOCKLAB_DEMO=1`; senão 403) |

## Testes

| Comando | O que roda |
|---|---|
| `npm run test:unit` | Regras de negócio (`regras.js`) e repositório de dados |
| `npm run test:api` | API do servidor |
| `npm run test:e2e` | Navegador (precisa do `npm run setup:navegador` antes) |
| `npm test` | Os três, em sequência |
| `npm run format` | Formata o JavaScript com o Prettier |
| `npm run format:check` | Só confere a formatação (sem alterar) |

Os testes unitários e os da API não precisam de navegador e usam pastas temporárias: não tocam em `server/data`.

### Verificação em máquina limpa (04/12/2026)

Feita com uma cópia limpa do `HEAD` da branch `docs/32-revisao-pos-integracao` (cartão 32), commit `9564461`, extraída com `git archive HEAD | tar -x -C <pasta temporária>`, sem `node_modules` nem `server/data`. Node `v22.23.5`, npm `10.9.9`, Linux.

| Passo | Comando | Resultado |
|---|---|---|
| Instalar | `npm ci` | Instalou do `package-lock.json`, 0 vulnerabilidades |
| Subir | `PORT=3457 npm start` | `StockLab no ar: http://127.0.0.1:3457`; criou `server/data/dados.js` com os dados de exemplo |
| Tela | `curl http://127.0.0.1:3457/` | 200, devolveu o `index.html` |
| API | `curl http://127.0.0.1:3457/api/produtos` | 200, JSON com os 8 produtos de exemplo |
| Restaurar desligado | `curl -X POST http://127.0.0.1:3457/api/dados/restaurar` | **403**, "Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1." |
| Encerrar | `kill` no processo | Processo encerrado |

Os testes de navegador (`npm run test:e2e`) não fazem parte desta verificação: rodaram na pasta do projeto (veja o registro em [docs/testes-v1.5.md](docs/testes-v1.5.md)).

## Segurança e limitações

- **A API não tem login nem permissões.** Quem alcança a porta lê, altera e apaga tudo. Por isso o servidor escuta só em `127.0.0.1`; não use `HOST=0.0.0.0`, túnel ou nuvem. Se `HOST` for outro endereço, o servidor avisa no terminal.
- O login e os perfis (Administrador, Gestor, Operador) existem só no navegador e não são proteção forte (veja o LEIA-ME.txt).
- Um único processo e um único arquivo, sem transações: não rode dois servidores sobre a mesma pasta de dados.
- Sem HTTPS e sem limite de requisições. É um software de demonstração: não use com dados reais.

## Links

- [LEIA-ME.txt](LEIA-ME.txt): uso do sistema no navegador, login, regras de estoque
- [docs/tutorial-de-uso.md](docs/tutorial-de-uso.md): tutorial passo a passo para quem usa o sistema, por cargo (Operador, Gestor e Administrador), com capturas de tela (regeradas por `node scripts/capturas-tutorial.js`)
- [CHANGELOG.md](CHANGELOG.md): o que mudou em cada versão
- [docs/api.md](docs/api.md): API REST
- [docs/decisoes/001-dados-em-arquivo.md](docs/decisoes/001-dados-em-arquivo.md): por que os dados ficam em arquivo
- [docs/decisoes/002-autenticacao-na-api.md](docs/decisoes/002-autenticacao-na-api.md): proposta de login e permissões na API (aguarda a pergunta 13)
- [docs/codigo/README.md](docs/codigo/README.md): documentação do código do navegador
