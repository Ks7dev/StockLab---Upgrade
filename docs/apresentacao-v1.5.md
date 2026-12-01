# StockLab 1.5 — Roteiro de fala da apresentação (3 minutos)

Apoio para o ensaio. A atividade pede até 3 minutos por equipe, para defender a ordem de prioridade e o valor da primeira entrega, sem virar relatório de testes. Cada bloco tem um limite de palavras calculado a cerca de 130 palavras por minuto. O projeto é individual: o autor apresenta os quatro blocos.

**Pendente (autor):** ensaiar com cronômetro e registrar o tempo real abaixo. Se passar de 3:00, cortar primeiro no bloco 2.

| Bloco                     | Tempo     | Limite (130 palavras/min) | Palavras da fala              |
| ------------------------- | --------- | ------------------------- | ----------------------------- |
| 1. Problema               | 0:00–0:30 | 65                        | 58                            |
| 2. Demandas e priorização | 0:30–1:30 | 130                       | 125                           |
| 3. Plano e riscos         | 1:30–2:30 | 130                       | 83                            |
| 4. Próximos passos        | 2:30–3:00 | 65                        | 59                            |
| **Total**                 | **3:00**  | **390**                   | **325** (cerca de 2 min 30 s) |

## Bloco 1 — Problema (0:00–0:30)

**Mostrar:** a Visão geral da v1.4, com o card "Valor em estoque".

> Recebi o StockLab 1.4, um controle de estoque que roda no navegador. O problema é que ele mostra números em que ninguém pode confiar: a saída não baixava o saldo, o valor em estoque somava só os preços, aparecendo seis vezes menor, e a edição descartava o preço novo. O gestor decide reposição e compras com base nesses números.

## Bloco 2 — Demandas e priorização (0:30–1:30)

**Mostrar:** o quadro Trello (ou a imagem da seção 5 de `entrega-v1.5.md`).

> Levantei vinte e oito demandas no Trello, cada uma com contexto, tipo, prioridade e proposta. Priorizei cinco correções: a saída que reduz o saldo, o valor em estoque como preço vezes quantidade, a edição que grava o preço, a confirmação antes de excluir e o histórico ligado ao produto pelo id. O critério foi o valor para o usuário, o risco de perder dados, o esforço e as dependências: o valor em estoque e o histórico dependem da saída correta. Com elas, o gestor volta a confiar no saldo e no valor do estoque. Ficaram para depois a migração para Node.js e a reorganização do CSS, que são mudanças de arquitetura, e o estoque mínimo, que depende de saídas corretas e de respostas do cliente.

## Bloco 3 — Plano e riscos (1:30–2:30)

**Mostrar:** a tabela de atividades e o risco principal (seção 6 de `entrega-v1.5.md`); no Figma, o diálogo de confirmação de exclusão.

> O plano teve três atividades em sequência: fundação e cálculos, dados e exclusão, e validação e entrega, com uma branch e um pull request por cartão. Estimei trinta e cinco horas. O risco principal eram os dados antigos no navegador; ele foi tratado com uma migração automática da versão 1.4 para a 1.5, que mantém uma cópia dos dados antigos. O Plano B, adiar as demandas quatro e cinco, não foi preciso: as cinco correções já estão integradas e cobertas por testes automatizados.

## Bloco 4 — Próximos passos (2:30–3:00)

**Mostrar:** a lista Ideias/pendências do quadro.

> Próximos passos: vou enviar as catorze perguntas ao cliente, revisar e fechar a versão 1.5. A pedido do cliente, a 1.5 também ganhou login com perfis de acesso. Na 1.6 vêm o estoque mínimo calculado pelo consumo médio e a reorganização do CSS, com acessibilidade. Na 2.0, o back-end em Node.js com os dados em arquivo, sem banco. Obrigado.

## Registro do ensaio (a preencher pelo autor)

| Data | Tempo total | Observações |
| ---- | ----------- | ----------- |
|      |             |             |
