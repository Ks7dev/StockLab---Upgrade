# Decisão 001 — Dados do servidor em arquivo `dados.js`, sem banco de dados

- **Cartão:** 12 (Trello)
- **Situação:** aceita
- **Código:** `server/src/repositories/dados.repository.js`

## 1. Contexto

Até a v1.5 o StockLab guarda tudo no `localStorage` do navegador. O novo back-end Node.js (cartões 13 e 14) precisa guardar produtos e movimentações em um lugar que não dependa do navegador. O cliente pediu que os dados fiquem em um arquivo `.js`, simples de abrir e de copiar.

O formato dos dados é o mesmo da chave `stocklab.demo.v15` do navegador: `{ products, movements, proximoIdProduto, proximoIdMovimentacao }`. As regras de negócio continuam em `regras.js`, que o servidor reaproveita (`validarDadosV15` valida o que é lido e gravado).

Escala esperada: um comércio de bairro, dezenas ou poucas centenas de produtos, um servidor, poucos usuários ao mesmo tempo.

## 2. Decisão

1. **Um arquivo:** `server/data/dados.js`, no formato `module.exports = <JSON>;`, escrito com `JSON.stringify(estado, null, 2)`. A pasta pode ser trocada pela variável de ambiente `STOCKLAB_DADOS_DIR` (os testes usam uma pasta temporária).
2. **Leitura sem executar código:** o servidor **não** usa `require` nem `eval` no arquivo. Ele lê o texto, tira o `module.exports =` do começo e o `;` do fim, faz `JSON.parse` e valida o resultado com `validarDadosV15`. Assim o arquivo tem o formato `.js` pedido, mas nada dentro dele é executado. Também só se grava JSON serializado, nunca texto montado à mão.
3. **Memória como fonte da verdade:** o arquivo é lido uma vez na subida. Consultas respondem pela memória.
4. **Gravação a cada alteração:** serializa, escreve `dados.js.tmp`, força ao disco (`fsync`) e troca com `rename`, que é atômico no mesmo disco. Se o servidor cair no meio, sobra o `dados.js` antigo inteiro ou o novo inteiro, nunca um arquivo pela metade.
5. **Uma alteração por vez:** todas as mudanças passam por uma fila (`atualizar`). Cada uma trabalha sobre uma cópia do estado, grava, e só então troca a memória. Duas requisições simultâneas nunca leem o mesmo saldo e gravam por cima uma da outra. Se a regra de negócio recusar a mudança (ex.: saída maior que o saldo), nada é gravado.
6. **Backup:** antes de sobrescrever, o `dados.js` atual é copiado para `server/data/backup/dados-AAAAMMDD-HHMMSS.js` (mesmo segundo: sufixo `-002`, `-003`...). Ficam só os 10 mais recentes.
7. **Arquivo ausente:** é criado a partir dos dados de exemplo (`server/src/dados-exemplo.js`).
8. **Arquivo ilegível ou inválido:** o servidor **não sobrescreve nada**. Ele guarda uma cópia em `dados.js.corrompido-<AAAAMMDD-HHMMSS>`, mostra o erro e **não inicia**. Subir com dados de exemplo por cima apagaria dados que talvez ainda possam ser recuperados à mão ou pelo backup.
9. **Git:** `server/data/dados.js`, `server/data/backup/`, `*.tmp` e `*corrompido*` ficam no `.gitignore`: dados reais não vão para o repositório.

## 3. Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| `dados.json` | Seria o formato mais natural e seguro para ler, mas o cliente pediu um arquivo `.js`. Fica registrada como alternativa: como a leitura já é por `JSON.parse`, trocar para `.json` depois é mudar o prefixo e o nome do arquivo. |
| `require('./dados.js')` | Executa qualquer código que estiver no arquivo e guarda o resultado em cache de módulo. Um arquivo editado à mão com erro ou com código malicioso rodaria no servidor. |
| SQLite ou outro banco | Dá transações e consultas, mas exige dependência nativa, esquema e migração, e foge do pedido do cliente. Pode voltar numa versão futura se o volume crescer. |
| Gravar direto em `dados.js` (sem `.tmp`) | Uma queda no meio da escrita deixaria o arquivo cortado e a perda de todos os dados. |
| Ler e gravar o arquivo a cada requisição | Mais lento e, sem fila, sujeito à corrida entre leitura e gravação. |

## 4. Consequências e riscos aceitos

- **Um só processo.** Só uma instância do servidor pode usar a mesma pasta de dados. Duas instâncias (ou duas abas do terminal com `npm start`) gravariam uma por cima da outra, porque a fila vive na memória do processo. Não há trava de arquivo.
- **Sem transações de verdade.** Uma alteração é tudo ou nada (uma cópia gravada de uma vez), mas não há `rollback` de várias requisições em conjunto.
- **O arquivo cresce.** As movimentações só aumentam e o arquivo inteiro é regravado a cada mudança (e copiado para o backup). Para o volume esperado isso é aceitável; com dezenas de milhares de movimentações vai ficar lento e a decisão deve ser revista.
- **Backups só protegem de erros recentes:** são as últimas 10 gravações, não um histórico longo. Cópias fora da máquina continuam sendo responsabilidade de quem opera o sistema.
- **Edição manual** do arquivo com o servidor ligado não é lida (a memória manda) e será sobrescrita na próxima gravação. Para editar à mão, pare o servidor.
- **Segurança:** a pasta `server/data` nunca é servida pelo servidor web (ver [docs/api.md](../api.md), "Limitações").
