# Tutorial de uso do StockLab

Este tutorial ensina a usar o StockLab, passo a passo, para quem **usa** o sistema no dia a dia. Não é preciso saber programar. Ele está dividido por **cargo** (perfil): leia a parte comum e depois a parte do seu cargo.

O StockLab é um sistema fictício de controle de estoque para um pequeno comércio de bairro. Os nomes, produtos e valores das imagens são de exemplo.

## Índice

1. [Qual é o meu cargo?](#1-qual-é-o-meu-cargo)
2. [Parte comum a todos os cargos](#2-parte-comum-a-todos-os-cargos)
3. [Operador](#3-operador)
4. [Gestor](#4-gestor)
5. [Administrador](#5-administrador)
6. [Glossário](#6-glossário)
7. [Perguntas frequentes](#7-perguntas-frequentes)

## 1. Qual é o meu cargo?

O nome e o cargo aparecem no canto superior direito da tela, ao lado do botão **Sair** (no celular, só as iniciais do nome aparecem; passe o mouse sobre elas para ver nome e cargo; leitores de tela também anunciam). Existem três cargos:

| Cargo             | Resumo do que faz                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Operador**      | Consulta o painel e os produtos e registra entradas e saídas de estoque.                                         |
| **Gestor**        | Tudo do Operador, mais cadastrar, editar, ajustar e excluir produtos, exportar CSV e pedir acesso para a equipe. |
| **Administrador** | Tudo do Gestor, mais cuidar dos usuários e das permissões e decidir os pedidos de acesso.                        |

Quadro das permissões **padrão** (o Administrador pode mudar o padrão do Gestor e do Operador, e também as permissões de cada pessoa; veja a [seção 5](#5-administrador)):

| Permissão                                            | Administrador | Gestor | Operador |
| ---------------------------------------------------- | ------------- | ------ | -------- |
| Ver o painel, os produtos e as movimentações         | sim           | sim    | sim      |
| Registrar movimentação                               | sim (fixo)    | sim    | sim      |
| Cadastrar e editar produtos (inclui Ajustar estoque) | sim (fixo)    | sim    | não      |
| Excluir produtos                                     | sim (fixo)    | sim    | não      |
| Exportar CSV                                         | sim (fixo)    | sim    | não      |
| Restaurar dados (só no modo demonstração)            | sim (fixo)    | não    | não      |
| Gerenciar usuários e permissões                      | sim (fixo)    | não    | não      |

"Gerenciar usuários e permissões" é exclusiva do Administrador e nunca pode ser dada a outro cargo. Botões que o seu cargo não pode usar **ficam escondidos**.

## 2. Parte comum a todos os cargos

### 2.1 Como abrir o StockLab

O StockLab é aberto pelo navegador (Google Chrome ou Microsoft Edge), no endereço que a pessoa responsável pelo servidor informar. Em uma instalação local, o endereço é `http://127.0.0.1:3000`. Abrir o arquivo `index.html` direto da pasta não funciona: a tela mostra "Servidor indisponível" (veja a [seção 2.9](#29-o-servidor-está-fora-do-ar)).

### 2.2 Primeiro acesso (criação do administrador)

Esta etapa acontece **uma única vez**, no primeiro uso do sistema neste navegador, e é feita por quem vai ser o Administrador. Se você é Gestor ou Operador, pule para a [seção 2.3](#23-entrar-no-sistema-login).

Quando nenhum usuário foi cadastrado neste navegador, aparece a tela **Primeiro acesso**. O usuário é sempre `admin`.

![Tela Primeiro acesso, com os campos Usuário (admin), Nome de exibição, Senha e Confirmar senha e o botão Criar administrador e entrar.](img/tutorial/01-primeiro-acesso.png)

1. Confira o **Nome de exibição** (vem preenchido com "Administrador"; você pode mudar).
2. Digite a **Senha**, com no mínimo 8 caracteres. Não existe senha padrão.
3. Repita a senha em **Confirmar senha**.
4. Clique em **Criar administrador e entrar**.

Guarde essa senha com cuidado: não há recuperação automática (veja [Esqueci a senha](#24-esqueci-a-senha-e-espera-depois-de-erros)).

### 2.3 Entrar no sistema (login)

Nas próximas vezes aparece a tela **Entrar no StockLab**.

![Tela Entrar no StockLab com usuário e senha preenchidos e o texto de ajuda de Esqueci a senha aberto.](img/tutorial/02-entrar.png)

1. Digite o **Usuário** (o nome de usuário que o administrador criou para você, por exemplo `operador`).
2. Digite a **Senha**.
3. Clique em **Entrar**.

Recursos da tela de entrada:

- **Mostrar senha**: mostra as letras da senha para você conferir. O botão passa a se chamar **Ocultar senha**.
- **Aviso de Caps Lock**: se a tecla Caps Lock estiver ligada, aparece sob a senha "O Caps Lock está ativado. Confira as letras da senha."
- **Esqueci a senha**: abre uma orientação (veja a próxima seção).

A sessão vale **só para a aba aberta**: uma aba nova pede o login de novo.

### 2.4 Esqueci a senha e espera depois de erros

- Se o usuário ou a senha estiverem errados (ou se o usuário foi desativado), a mensagem é sempre **"Usuário ou senha inválidos."**, sem dizer qual dos dois falhou.
- Depois de **5 erros seguidos**, o botão **Entrar** fica desabilitado e mostra "Aguarde N s…". A espera começa em 1 segundo e dobra a cada novo erro, até 30 segundos. Quando a contagem acaba, o botão volta a "Entrar".
- Clicando em **Esqueci a senha**, o sistema orienta: "Peça ao administrador para redefinir a sua senha em Configurações, na aba Usuários e permissões. Não há recuperação automática, porque os usuários ficam só neste navegador."
- Se quem esqueceu foi o **único administrador**, a solução envolve a pessoa que mantém o sistema e apaga os dados de acesso do navegador; o procedimento técnico está no arquivo [LEIA-ME.txt](../LEIA-ME.txt), na seção "ESQUECI A SENHA". Os usuários desse navegador são perdidos; os produtos e as movimentações são mantidos.

### 2.5 Troca obrigatória da senha inicial

Quando o administrador **aprova um pedido de acesso** (veja a [seção 4.7](#47-pedir-acesso-para-a-equipe) e a [seção 5.4](#54-liberação-de-acesso-aprovar-ajustar-e-aprovar-recusar)), ele define uma **senha inicial** para a pessoa nova. No primeiro login, a pessoa precisa trocá-la antes de qualquer outra coisa:

1. Entre com o usuário e a senha inicial que o administrador combinou com você.
2. O sistema abre **Configurações**, aba **Meu perfil**, com o aviso: "Defina uma nova senha para continuar usando o StockLab. Em Senha atual, digite a senha inicial que o administrador definiu para você."
3. Em **Trocar senha**, preencha **Senha atual** (a inicial), **Nova senha** e **Confirmar nova senha** e clique em **Trocar senha**. A nova senha precisa ter no mínimo 8 caracteres e ser diferente da inicial.
4. Enquanto a senha não for trocada, as outras abas ficam bloqueadas ("Troque a senha inicial em Configurações, Meu perfil, antes de continuar.").

Usuários criados diretamente pelo administrador em **Usuários e permissões** não passam por essa troca obrigatória, mas qualquer pessoa pode trocar a própria senha quando quiser.

### 2.6 Configurações: Meu perfil

Clique em **Configurações** no menu e abra a aba **Meu perfil**. Ela existe para todos os cargos.

![Aba Meu perfil com os blocos Dados pessoais, Trocar senha, Preferências (tema Claro, Escuro ou Sistema) e Minhas permissões.](img/tutorial/06-meu-perfil.png)

- **Dados pessoais**: você muda o **Nome de exibição** e clica em **Salvar alterações** (aviso "Perfil atualizado."). **Usuário** e **Perfil** são só leitura: só o administrador os altera.
- **Trocar senha**: informe a **Senha atual**, a **Nova senha** (mínimo de 8 caracteres) e **Confirmar nova senha** e clique em **Trocar senha** (aviso "Senha alterada.").
- **Preferências**: escolha o **Tema** entre **Claro**, **Escuro** e **Sistema** (segue a configuração do seu aparelho). Vale na hora e fica salvo neste navegador.
- **Minhas permissões**: lista só de leitura, com **Permitido** ou **Não permitido** para cada ação. Ver o painel, os produtos e as movimentações é sempre permitido.

### 2.7 Navegação pelas abas

O menu fica à esquerda (em telas estreitas, como a do celular, ele vira uma faixa de botões no alto, que você rola para o lado). A imagem mostra a janela inteira, com o menu, o seu nome e o botão **Sair**.

![Janela do StockLab com o menu à esquerda (Visão geral, Produtos, Movimentações, Sobre o sistema, Configurações), o nome e o cargo no alto à direita e o painel Visão geral.](img/tutorial/03-visao-geral.png)

| Aba do menu         | Para que serve                                                                         |
| ------------------- | -------------------------------------------------------------------------------------- |
| **Visão geral**     | Painel com os números do estoque, o "Estoque em atenção" e as "Últimas movimentações". |
| **Produtos**        | Catálogo de produtos, com busca e filtro.                                              |
| **Movimentações**   | Histórico de entradas, saídas e ajustes, e o botão **Registrar movimentação**.         |
| **Sobre o sistema** | Informações sobre o StockLab (só leitura).                                             |
| **Configurações**   | Meu perfil e, conforme o cargo, as demais abas de acesso.                              |

Dentro de **Configurações**, as abas mudam conforme o cargo:

| Cargo         | Abas de Configurações                                                                      |
| ------------- | ------------------------------------------------------------------------------------------ |
| Operador      | Meu perfil                                                                                 |
| Gestor        | Meu perfil, Solicitar acesso, Minhas solicitações                                          |
| Administrador | Meu perfil, Usuários e permissões, Liberação de acesso (com o número de pedidos pendentes) |

Com o teclado, use as setas, **Home** e **End** para trocar de aba.

No alto da tela há também o selo **Demonstração**. Ele aparece em telas largas (no celular fica oculto) e não muda o que você pode fazer.

### 2.8 Mensagens comuns e o que fazer

Os avisos aparecem no canto da tela. Os de sucesso (por exemplo "Produto cadastrado.") somem sozinhos. Os de **erro** ficam até você clicar em **Fechar**. Erros de preenchimento aparecem logo abaixo do campo e dizem o que corrigir.

| Mensagem                                                                    | O que significa e o que fazer                                                                        |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Usuário ou senha inválidos.                                                 | Confira usuário e senha (cuidado com o Caps Lock). Se o problema continuar, use **Esqueci a senha**. |
| Muitas tentativas seguidas. Aguarde N s e tente de novo.                    | Espere a contagem acabar.                                                                            |
| A senha precisa ter pelo menos 8 caracteres.                                | Escolha uma senha mais longa.                                                                        |
| A confirmação não confere com a senha.                                      | Digite a mesma senha nos dois campos.                                                                |
| A senha atual não confere.                                                  | Na troca de senha, digite a senha que você usa hoje.                                                 |
| Seu perfil não tem permissão para ...                                       | Seu cargo (ou as suas permissões) não inclui essa ação. Fale com o administrador.                    |
| Servidor indisponível. Nada foi salvo.                                      | O servidor não respondeu e **nada foi gravado**. Veja a próxima seção.                               |
| Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente. | O administrador mudou o seu perfil, as permissões ou a senha. Entre de novo.                         |
| Informe o nome do produto. / Informe um preço maior que zero. (e outras)    | Erro de campo: corrija o campo indicado e tente de novo.                                             |

### 2.9 O servidor está fora do ar

Os produtos e as movimentações ficam no **servidor**. Se ele estiver desligado, aparece no alto da tela a faixa **Servidor indisponível**: "Não foi possível falar com o servidor do StockLab. Rode "npm start" na pasta do projeto e abra http://127.0.0.1:3000 no navegador."

![Faixa vermelha Servidor indisponível, com o botão Tentar novamente.](img/tutorial/16-servidor-indisponivel.png)

O que fazer:

1. Clique em **Tentar novamente**; às vezes foi uma falha rápida.
2. Se continuar, avise a pessoa que cuida do servidor (a frase com "npm start" é para ela). Você não precisa fazer mais nada: o que você já tinha salvo continua guardado.
3. Se você tentou salvar algo e viu "Servidor indisponível. Nada foi salvo.", **repita a operação** quando o servidor voltar.

### 2.10 Sair do sistema

Clique em **Sair**, no canto superior direito. O sistema volta à tela de entrada com o aviso "Você saiu do StockLab." Saia sempre que deixar o computador, principalmente se ele for compartilhado.

### 2.11 Usando pelo celular

O StockLab se adapta a telas pequenas (a imagem foi feita com 390 px de largura).

![Aba Produtos em uma tela de celular, com a busca, o filtro de categoria e a lista de produtos.](img/tutorial/15-celular-produtos.png)

## 3. Operador

O Operador acompanha o estoque e registra o que entra e o que sai.

### 3.1 Consultar o painel (Visão geral)

Ao entrar, você vê a **Visão geral**:

![Aba Visão geral, com os quatro cartões de números e as listas Estoque em atenção e Últimas movimentações.](img/tutorial/03-visao-geral.png)

- **Produtos cadastrados**: quantos itens existem no catálogo.
- **Unidades em estoque**: soma das quantidades de todos os produtos.
- **Valor em estoque**: soma de preço × quantidade em estoque.
- **Produtos com alerta**: itens abaixo do estoque mínimo (inclui os **sem estoque**).
- **Estoque em atenção**: lista desses produtos, com o saldo de cada um.
- **Últimas movimentações**: as atividades mais recentes. O botão **Ver todas →** abre a aba Movimentações.

### 3.2 Consultar os produtos

Abra **Produtos**. A tabela mostra **Produto** (nome e código SKU), **Categoria**, **Valor unitário**, **Em estoque** e **Situação**. Na coluna **Ações**, o Operador vê um traço (—), porque não tem ações de edição.

![Aba Produtos vista por um Operador, com a busca, o filtro de categoria e a tabela; a coluna Ações mostra apenas um traço.](img/tutorial/04-produtos-operador.png)

### 3.3 Entender as situações e o estoque mínimo

Cada produto tem uma **Situação**:

| Situação          | Quando aparece                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Sem estoque**   | O saldo é zero.                                                                                                                      |
| **Estoque baixo** | O saldo está no estoque mínimo do produto ou abaixo dele (com o mínimo padrão de 5 unidades, o alerta é para saldo **menor que** 5). |
| **Disponível**    | O saldo está acima do estoque mínimo.                                                                                                |

Logo abaixo da situação aparece o texto "mín. N (origem)". A **origem** diz de onde veio o mínimo; passe o mouse sobre o texto para ver a explicação:

- **calculado**: o sistema calcula pelo consumo dos **últimos 30 dias**: consumo médio por dia × prazo de reposição + estoque de segurança. Só vale se o produto teve saídas nesse período e a primeira movimentação dele tem pelo menos 7 dias.
- **manual**: o Gestor informou um mínimo para o produto.
- **padrão**: o produto ainda não tem histórico suficiente nem mínimo manual; vale 5 unidades.

Quem define o prazo de reposição, o estoque de segurança e o mínimo manual é o Gestor (veja a [seção 4.3](#43-cadastrar-e-editar-produtos)). Ajustes de inventário não entram no cálculo do consumo.

### 3.4 Buscar e filtrar

Na aba **Produtos**:

- Digite em **Buscar produto ou código**: a busca olha o nome, o SKU e a categoria, sem diferenciar maiúsculas, minúsculas ou acentos.
- Use **Todas as categorias** para ficar só com uma categoria (Informática, Escritório ou Acessórios).
- Os dois funcionam juntos. O rodapé informa "Exibindo X de Y produto(s)".
- Sem resultado, a tabela mostra "Nenhum produto encontrado para 'termo'." ou "Nenhum produto encontrado."

### 3.5 Registrar uma entrada ou uma saída

Use **entrada** quando chega mercadoria e **saída** quando ela sai (venda, perda, uso).

1. Abra **Movimentações** e clique em **＋ Registrar movimentação**.
2. Em **Produto**, escolha o produto.
3. Em **Tipo de operação**, escolha **Entrada** ou **Saída**.
4. Em **Quantidade**, informe um número inteiro maior que zero.
5. Se quiser, escreva uma **Observação** (até 80 caracteres), como "Reposição do fornecedor".
6. Confira a linha abaixo dos campos: "Saldo atual: N un. · Após a saída: M un."
7. Clique em **Registrar movimentação**. O aviso "Movimentação registrada com sucesso." confirma.

![Diálogo Nova movimentação com o produto, o tipo Saída, a quantidade, a observação e a prévia do saldo.](img/tutorial/05-nova-movimentacao.png)

Erros comuns: "Saída de X un. maior que o saldo atual (Y un.) de <nome do produto>." (você não pode tirar mais do que existe; reduza a quantidade) e "Informe uma quantidade inteira maior que zero." Se não houver nenhum produto cadastrado, o sistema avisa "Cadastre um produto antes de movimentar." e quem cadastra é o Gestor.

O histórico mostra data, produto, operação (**Entrada**, **Saída** ou **Ajuste**), quantidade e observação. Uma movimentação registrada **não pode ser apagada** pelo StockLab; se errou, registre a operação contrária ou peça um ajuste de inventário ao Gestor.

### 3.6 O que este cargo não pode fazer e por quê

O Operador **não pode**:

- **Cadastrar, editar, ajustar o estoque ou excluir produtos.** Mudar o cadastro e corrigir o saldo afetam todo o catálogo; por isso ficam com quem responde pelo estoque (Gestor).
- **Exportar CSV.** A planilha leva os dados do catálogo para fora do sistema, então fica com o Gestor.
- **Pedir ou liberar acesso, criar usuários ou mudar permissões.** Só o Administrador cuida disso.
- **Restaurar dados.** Apagaria os dados de todos; é exclusivo do Administrador e só funciona no modo demonstração.

Esses botões **não aparecem** para o Operador. Se você precisa de uma dessas ações, peça ao Gestor ou ao Administrador. Eles também podem dar a uma pessoa uma permissão a mais, se fizer sentido.

## 4. Gestor

O Gestor faz **tudo o que o Operador faz** (seções 3.1 a 3.5) e mais o que está abaixo.

### 4.1 O que muda na tela

Na aba **Produtos** aparecem os botões **＋ Novo produto** (no alto), **⇩ Exportar CSV (filtro atual)** e, em cada linha, **Editar**, **Ajustar estoque** e **Excluir**.

![Aba Produtos vista por um Gestor, com os botões Novo produto, Exportar CSV (filtro atual) e Editar, Ajustar estoque e Excluir em cada linha.](img/tutorial/07-produtos-gestor.png)

### 4.2 Interpretar o estoque mínimo

Veja a [seção 3.3](#33-entender-as-situações-e-o-estoque-mínimo). O Gestor também **controla** como o mínimo é calculado, pelos campos do cadastro (seção 4.3).

### 4.3 Cadastrar e editar produtos

**Cadastrar:**

1. Em **Produtos**, clique em **＋ Novo produto**.
2. Preencha **Nome do produto** (até 70 caracteres), **Código (SKU)** (até 20 caracteres, único), **Categoria**, **Preço unitário (R$)** e **Quantidade** (o saldo inicial).
3. Se quiser, preencha o grupo **Estoque mínimo (opcional)** (veja abaixo).
4. Clique em **Salvar produto**. O aviso "Produto cadastrado." confirma.

![Diálogo Novo produto com nome, código SKU, categoria, preço, quantidade e o grupo Estoque mínimo (opcional).](img/tutorial/08-novo-produto.png)

**Editar:** clique em **Editar** na linha do produto. O diálogo se chama **Editar produto** e permite mudar nome, SKU, categoria, preço e os campos de estoque mínimo. A **Quantidade** aparece só para leitura: "O saldo não muda aqui. Para entradas e saídas, use Movimentações. Para corrigir o saldo, use Ajuste de inventário." Ao salvar, o aviso é "Produto atualizado."

**Campos do Estoque mínimo (opcional).** Deixe em branco para usar os padrões:

| Campo                           | Para que serve                                                                                  | Padrão e limites             |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------- |
| **Prazo de reposição (dias)**   | Quantos dias o fornecedor leva para entregar. Quanto maior, maior o mínimo calculado.           | 7 dias. De 1 a 365.          |
| **Estoque de segurança (un.)**  | Folga extra, para imprevistos.                                                                  | Consumo de 3 dias. Mínimo 0. |
| **Estoque mínimo manual (un.)** | O mínimo que você decide. Vale **quando não há histórico** de saídas suficiente; sem ele, 5 un. | Mínimo 0.                    |

Resumo: o sistema calcula o mínimo pelo consumo dos últimos 30 dias (consumo por dia × prazo de reposição + estoque de segurança). Enquanto não há histórico, usa o mínimo manual; sem ele, 5 unidades.

Erros de campo que você pode ver: "Informe o nome do produto.", "SKU já cadastrado.", "Escolha uma categoria da lista.", "Informe um preço maior que zero.", "Informe o prazo de reposição em dias, um inteiro de 1 a 365."

### 4.4 Ajustar o estoque (ajuste de inventário)

Use depois de **contar** o estoque e achar uma diferença com o sistema.

1. Em **Produtos**, clique em **Ajustar estoque** na linha do produto (ou no link **Ajustar estoque** dentro de **Editar produto**).
2. O diálogo **Ajuste de inventário** mostra o **Produto** e o **Saldo atual**.
3. Em **Contagem (saldo novo)**, digite o número que você contou. A prévia mostra a diferença, por exemplo "3 → 10 (+7)".
4. Em **Motivo**, explique (obrigatório, de 3 a 200 caracteres), por exemplo "Contagem mensal".
5. Clique em **Registrar ajuste**. O aviso "Ajuste registrado." confirma, e o histórico passa a ter uma linha **Ajuste**.

![Diálogo Ajuste de inventário com saldo atual, contagem, motivo e a prévia da diferença.](img/tutorial/09-ajuste-de-inventario.png)

Se o saldo informado for igual ao atual, o sistema avisa "O saldo informado é igual ao atual; nada a ajustar." O ajuste não entra no consumo médio usado no estoque mínimo.

### 4.5 Excluir um produto

Em **Produtos**, clique em **Excluir** na linha. Abre a pergunta **Excluir produto?**: "Excluir Nome (SKU)? Esta ação não pode ser desfeita." Se o produto já teve movimentações, aparece o aviso de que o histórico passará a mostrar "Produto removido" e o botão vira **Excluir mesmo assim**. Confirme (aviso "Produto excluído.") ou clique em **Cancelar**.

### 4.6 Exportar CSV

Clique em **⇩ Exportar CSV (filtro atual)**. O navegador baixa o arquivo `stocklab-produtos-AAAA-MM-DD.csv` com a lista **como está filtrada na tela** (se você buscou "mouse", só ele sai). As colunas são SKU, Nome, Categoria, Preço unitário (R$), Estoque, Valor total (R$) e Situação. O arquivo usa ponto e vírgula como separador e abre direto no Excel, com os acentos certos. O aviso é "Exportação concluída."

### 4.7 Pedir acesso para a equipe

O Gestor **não cria usuários**: ele pede ao Administrador que libere o acesso de alguém da equipe. Em **Configurações**, abra **Solicitar acesso**.

![Aba Solicitar acesso preenchida, com nome da pessoa, usuário sugerido, motivo, nível de acesso, permissões do pedido e o resumo.](img/tutorial/10-solicitar-acesso.png)

1. Preencha **Nome da pessoa** e **Usuário sugerido** (de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado).
2. Escreva o **Motivo** (até 200 caracteres): por que a pessoa precisa do acesso.
3. Escolha o **Nível de acesso**, entre os três:
   - **Igual ao meu**: todas as permissões que você tem hoje.
   - **Gestor personalizado**: você marca algumas das suas permissões.
   - **Funcionário**: o padrão do Operador, limitado às suas permissões.
4. Em **Permissões do pedido** (no nível personalizado), marque o que a pessoa poderá fazer. Permissões que você não tem aparecem como "Indisponível — você não tem esta permissão", e "Gerenciar usuários e permissões" nunca pode ser pedida.
5. Leia o **resumo** que muda enquanto você preenche, por exemplo "<você> pede acesso de Gestor personalizado para <pessoa>: ...".
6. Clique em **Enviar para o administrador**. O aviso é "Pedido enviado ao administrador."

Depois, o administrador decide. Quando aprovar, ele combina com a pessoa a senha inicial por um canal seguro.

### 4.8 Acompanhar "Minhas solicitações"

Na aba **Minhas solicitações** ficam os seus pedidos, do mais recente ao mais antigo.

![Aba Minhas solicitações com um pedido na situação Pendente, mostrando usuário, nível, permissões pedidas, motivo e data de envio.](img/tutorial/11-minhas-solicitacoes.png)

Cada pedido mostra a **situação**:

| Situação     | Significado                                                                               |
| ------------ | ----------------------------------------------------------------------------------------- |
| **Pendente** | O administrador ainda não decidiu.                                                        |
| **Aprovado** | Foi aprovado como você pediu; o usuário foi criado.                                       |
| **Ajustado** | Foi aprovado com **menos** permissões do que você pediu (veja **Permissões concedidas**). |
| **Recusado** | Não foi liberado. O **Motivo da recusa** aparece no cartão.                               |

Sem pedidos, a aba mostra: "Você ainda não enviou nenhum pedido. Use a aba Solicitar acesso para pedir acesso a uma pessoa da equipe." Se um pedido for recusado, você pode enviar um novo, corrigido.

### 4.9 O que este cargo não pode fazer e por quê

O Gestor **não pode**:

- **Criar usuários, mudar perfis ou permissões de ninguém, redefinir senhas.** Se um gestor pudesse dar permissões, poderia se promover a Administrador. Por isso ele só **pede** acesso, e o Administrador decide.
- **Pedir mais do que ele mesmo tem.** Um pedido nunca passa das suas permissões, e "Gerenciar usuários e permissões" nunca pode ser pedida.
- **Aprovar o próprio pedido ou ver a fila de Liberação de acesso.**
- **Restaurar dados**, a menos que o Administrador conceda essa permissão. A restauração apaga os dados de todos e só funciona no modo demonstração.

Se o administrador tiver tirado alguma permissão do seu cargo (por exemplo, Excluir produtos), o botão correspondente some e você vê "Seu perfil não tem permissão para ..." se tentar a ação por outro caminho.

## 5. Administrador

O Administrador faz **tudo o que o Gestor faz** (seções 3 e 4, exceto pedir acesso, que não é necessário) e mais o que está abaixo. Suas permissões são **fixas**: ninguém consegue retirar nenhuma delas. Em **Configurações**, as abas são **Meu perfil**, **Usuários e permissões** e **Liberação de acesso**.

### 5.1 Usuários e permissões

A aba **Usuários e permissões** tem três partes: criar usuário, **Permissões por integrante** e **Padrões por perfil**.

![Aba Usuários e permissões com o formulário Criar usuário e a seção Permissões por integrante: lista de usuários à esquerda e o detalhe do usuário escolhido à direita.](img/tutorial/12-usuarios-e-permissoes.png)

**Criar um usuário diretamente:**

1. Preencha **Usuário**, **Nome de exibição** e **Perfil** (Administrador, Gestor ou Operador).
2. Defina a **Senha inicial** e repita em **Confirmar senha** (mínimo de 8 caracteres).
3. Clique em **Criar usuário**. O aviso é "Usuário <usuário> criado." Combine a senha com a pessoa por um canal seguro.

**Encontrar um integrante:**

- Use **Buscar usuário** (nome ou usuário, sem diferenciar acentos nem maiúsculas) e o filtro **Perfil** (Todos, Administrador, Gestor, Operador). O texto "N usuários na lista." mostra quantos aparecem.
- Se nada for encontrado, o sistema diz "Nenhum usuário encontrado para 'x'." e oferece **Limpar busca**.
- Clique em um usuário da lista para abrir o **detalhe**; antes disso, aparece "Selecione um usuário na lista."

**No detalhe do integrante:**

- O nome, o usuário ("Usuário: ...", com "(você)" no seu) e a situação (**Ativo** ou **Inativo**).
- **Perfil**: mude o cargo da pessoa. Se ela tiver permissões personalizadas, o sistema pergunta **Mudar o perfil?** ("As permissões personalizadas de ... serão descartadas.") e você confirma em **Mudar perfil** ou cancela.
- **Desativar** / **Ativar**: uma pessoa desativada não consegue entrar ("Usuário ou senha inválidos."). O aviso é "Usuário ... desativado." ou "... ativado." O **último administrador ativo** não pode ser desativado nem rebaixado ("É preciso manter pelo menos um administrador ativo.").
- **Redefinir senha**: abre o diálogo com **Nova senha** e **Confirmar senha** (mínimo de 8 caracteres). A pessoa usa a nova senha no próximo login, e as abas abertas dela são encerradas. Para trocar a **sua** senha, use Meu perfil ("Para trocar a sua senha, use Meu perfil.").
- **Permissões** do integrante: uma caixa para cada permissão. Marque ou desmarque o que a pessoa pode fazer. Se a marcação for diferente do padrão do cargo, aparece a etiqueta **personalizada**. "Gerenciar usuários e permissões" aparece com a nota "Só o administrador tem", e, para um Administrador, todas ficam bloqueadas ("Fixa — o administrador tem todas as permissões").
- **Salvar permissões do integrante** grava ("Permissões atualizadas.").
- **Voltar ao padrão do perfil** apaga as personalizações e deixa o integrante com o padrão do cargo ("Permissões do integrante voltaram ao padrão do perfil."). O botão só aparece quando há algo personalizado.

Se a pessoa estiver com o sistema aberto em outra aba, as novas permissões valem na hora.

### 5.2 Padrões por perfil

Mais abaixo, a tabela **Padrões por perfil** define o que **todo** Gestor e **todo** Operador pode fazer (a menos que o integrante tenha permissões personalizadas). A coluna do Administrador é fixa. Marque as caixas e clique em **Salvar permissões** ("Permissões salvas."). Ver o painel, os produtos e as movimentações é sempre permitido.

![Tabela Padrões por perfil, com uma linha por permissão e colunas Administrador, Gestor e Operador.](img/tutorial/13-padroes-por-perfil.png)

### 5.3 Restaurar dados (modo demonstração)

O botão **↻ Restaurar dados** (no alto da tela) volta os produtos e as movimentações aos **dados de exemplo** (8 produtos e 3 movimentações), depois de uma confirmação: "Restaurar os dados iniciais da demonstração? Todos os produtos e movimentações do servidor serão substituídos pelos dados de exemplo." O aviso de sucesso é "Dados da demonstração restaurados."

Atenção:

- Isso **apaga os produtos e as movimentações do servidor para todas as pessoas**. Os usuários e as permissões não são apagados.
- Só funciona quando o servidor foi iniciado no **modo demonstração** (`npm run dev` ou `STOCKLAB_DEMO=1`). Num servidor normal, o botão aparece, mas a ação é recusada com "Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1." e nada muda.
- Não use em um estoque real.

### 5.4 Liberação de acesso (Aprovar, Ajustar e aprovar, Recusar)

A aba **Liberação de acesso** mostra os pedidos dos gestores, dos mais antigos aos mais novos. O número no nome da aba indica quantos estão pendentes.

![Aba Liberação de acesso com um pedido pendente: usuário, pedido por, nível, permissões pedidas, motivo, data e os botões Aprovar, Ajustar e aprovar e Recusar.](img/tutorial/14-liberacao-de-acesso.png)

Cada cartão traz **Usuário**, **Pedido por**, **Nível**, **Permissões pedidas**, **Motivo** e **Enviado em**. Você tem três escolhas:

- **Aprovar**: cria o usuário com tudo o que foi pedido. No diálogo **Aprovar pedido**, defina a **Senha inicial da pessoa** (mínimo de 8 caracteres) e **Repetir a senha inicial**. Combine a senha com a pessoa por um canal seguro; ela terá de trocá-la no primeiro login ([seção 2.5](#25-troca-obrigatória-da-senha-inicial)). Aviso: "Pedido aprovado: usuário ... criado."
- **Ajustar e aprovar**: igual a Aprovar, mas você **retira** permissões na lista **Permissões concedidas** (nunca acrescenta; precisa retirar pelo menos uma e sobrar pelo menos uma). O pedido fica como **Ajustado**. Aviso: "Pedido ajustado e aprovado: usuário ... criado."
- **Recusar**: o diálogo **Recusar pedido** pede o **Motivo da recusa** (obrigatório, até 200 caracteres). O gestor lê o motivo em **Minhas solicitações**. Aviso: "Pedido de ... recusado."

Na hora de decidir, o sistema confere de novo: se o gestor foi desativado, perdeu permissões desde o pedido ou o usuário já existe, ele avisa e orienta (por exemplo, "O gestor que fez o pedido não está mais ativo; recuse o pedido."). Sem pedidos, aparece "Nenhum pedido pendente."; abaixo ficam as **Últimas decisões**, com quem decidiu, quando e o que foi concedido ou o motivo da recusa.

### 5.5 Backups

O StockLab **não tem tela de backup**. O que existe é automático e fica no servidor: antes de cada gravação, o servidor copia o arquivo de dados para a pasta `server/data/backup/` e guarda as **10 cópias mais recentes**. Restaurar uma cópia é um trabalho de quem mantém o servidor (parar o servidor, copiar o arquivo e subir de novo). Os passos estão no [README](../README.md), nas seções "Backup" e "Restaurar um backup". O botão **Restaurar dados** (seção 5.3) **não** restaura backup: ele volta aos dados de exemplo.

Os usuários e as permissões ficam guardados **no navegador**, não no servidor, então não entram nesses backups.

### 5.6 Faixa "Há dados salvos só neste navegador"

Quem usou versões antigas do StockLab pode ver, no alto da tela, a faixa **Há dados salvos só neste navegador**, com os botões **Importar para o servidor** (pede confirmação: "Isto substitui os dados do servidor (N produtos e M movimentações agora). O servidor guarda um backup dos dados atuais.") e **Descartar**. Só quem tem a permissão **Restaurar dados** (por padrão, o Administrador) vê essa faixa. Importar substitui os produtos e as movimentações do servidor; o servidor guarda um backup antes.

### 5.7 O que este cargo não pode fazer e por quê

O Administrador tem todas as permissões, mas há limites de segurança:

- **Não pode desativar nem rebaixar o último administrador ativo.** Sem administrador, ninguém poderia liberar acessos.
- **Não pode alterar as próprias permissões nem as de outro Administrador.** As permissões do Administrador são fixas.
- **Não pode redefinir a própria senha pela lista de usuários**; usa **Meu perfil**.
- **No Ajustar e aprovar, não pode acrescentar** permissões que o gestor não pediu, nem conceder as que o gestor não tem mais.
- **Não pode recuperar a senha de ninguém sem trocá-la**: o sistema não mostra senhas (elas são guardadas de forma embaralhada); só é possível **redefinir**.
- **Não pode usar Restaurar dados fora do modo demonstração.**

Segurança: o controle de acesso (login, cargos e permissões) vale **na tela, no navegador**. A API do servidor ainda não tem login. Por isso o servidor deve rodar só no computador de uso e não ser exposto na rede. Detalhes no [LEIA-ME.txt](../LEIA-ME.txt), seção "SEGURANCA (LIMITACAO)".

## 6. Glossário

| Termo                       | O que significa                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| **Administrador**           | Cargo que cuida dos usuários, das permissões e da liberação de acessos.                            |
| **Ajuste de inventário**    | Correção do saldo depois de contar o estoque, com motivo. Aparece no histórico como **Ajuste**.    |
| **Categoria**               | Grupo do produto: Informática, Escritório ou Acessórios.                                           |
| **CSV**                     | Arquivo de planilha (texto separado por ponto e vírgula) que abre no Excel.                        |
| **Entrada / Saída**         | Movimentações que aumentam / diminuem o saldo.                                                     |
| **Estoque de segurança**    | Folga em unidades somada ao mínimo calculado, para imprevistos.                                    |
| **Estoque mínimo**          | Saldo abaixo do qual o produto entra em alerta. Pode ser calculado, manual ou padrão (5 un.).      |
| **Gestor**                  | Cargo que cuida dos produtos e do estoque e pede acesso para a equipe.                             |
| **Integrante**              | Pessoa que tem usuário no StockLab.                                                                |
| **Modo demonstração**       | Servidor iniciado com `STOCKLAB_DEMO=1` (ou `npm run dev`), onde Restaurar dados funciona.         |
| **Operador**                | Cargo que consulta o estoque e registra entradas e saídas.                                         |
| **Perfil / cargo**          | Conjunto padrão de permissões (Administrador, Gestor, Operador).                                   |
| **Permissão personalizada** | Permissão de um integrante diferente do padrão do cargo; marcada com a etiqueta **personalizada**. |
| **Prazo de reposição**      | Dias que o fornecedor leva para entregar.                                                          |
| **Saldo**                   | Quantidade em estoque de um produto.                                                               |
| **Situação**                | **Sem estoque**, **Estoque baixo** ou **Disponível**.                                              |
| **SKU (Código)**            | Código único do produto.                                                                           |
| **Senha inicial**           | Senha definida pelo administrador ao aprovar um pedido; deve ser trocada no primeiro login.        |

## 7. Perguntas frequentes

**Esqueci a minha senha. E agora?** Peça ao Administrador para **Redefinir senha** em Configurações, **Usuários e permissões**. Se foi o único administrador, veja a [seção 2.4](#24-esqueci-a-senha-e-espera-depois-de-erros).

**Por que não vejo o botão Novo produto (ou Excluir, ou Exportar CSV)?** Seu cargo não tem essa permissão. Veja **Configurações > Meu perfil > Minhas permissões** e fale com o administrador.

**Registrei uma saída errada. Como desfaço?** Registre uma **entrada** da mesma quantidade com uma observação explicando, ou peça ao Gestor um **Ajuste de inventário**. O histórico não permite apagar movimentações.

**O saldo de um produto não bate com a contagem.** O Gestor faz um **Ajuste de inventário** com o saldo contado e o motivo.

**Por que não consigo editar a Quantidade de um produto?** O saldo só muda por **movimentação** (entrada ou saída) ou por **ajuste de inventário**, para que tudo fique registrado no histórico.

**Por que um produto está em "Estoque baixo" se ainda tem várias unidades?** O mínimo dele pode ser alto, pelo consumo recente. Passe o mouse sobre "mín. N (origem)" para ver a explicação. O Gestor pode mudar o prazo de reposição, o estoque de segurança ou o mínimo manual.

**O que significa "Servidor indisponível"?** O servidor está desligado ou inacessível. Veja a [seção 2.9](#29-o-servidor-está-fora-do-ar).

**Pedi acesso para alguém e ainda está "Pendente".** Só o Administrador decide. Fale com ele; você acompanha em **Minhas solicitações**.

**A pessoa nova entrou, mas só vê Meu perfil.** É a troca obrigatória da senha inicial ([seção 2.5](#25-troca-obrigatória-da-senha-inicial)). Depois de trocar, o resto do sistema é liberado.

**Meus produtos sumiram depois de clicar em Restaurar dados.** O botão volta aos dados de exemplo para todos. Só deve ser usado em demonstração. Se foi um engano, quem mantém o servidor pode recuperar uma das últimas cópias (veja a [seção 5.5](#55-backups)).

**Posso usar em outro navegador ou computador?** Os produtos e as movimentações ficam no servidor, então outro navegador os vê. Os **usuários e as senhas** ficam no navegador onde foram criados; em um navegador novo, é preciso fazer o primeiro acesso de novo.

**Para onde vão os dados?** Nenhum dado é enviado a servidores externos. O StockLab é um cenário de aprendizagem.

---

_As imagens deste tutorial são geradas pelo script `scripts/capturas-tutorial.js` (rode `node scripts/capturas-tutorial.js` na raiz do projeto, com `npm install` feito). Ele sobe um servidor temporário com dados de exemplo e salva os PNGs em `docs/img/tutorial/`. Refaça as capturas sempre que uma tela mudar._
