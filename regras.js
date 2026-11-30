/* StockLab v1.5 - regras de negócio puras (sem DOM), usadas pelo navegador e pelo Node. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    raiz.StockLabRegras = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * Aplica uma movimentação de estoque sem alterar o produto recebido.
   * Ordem de validação: produto, tipo, quantidade, saldo.
   * @param {{name: string, stock: number}} produto Produto com saldo inteiro seguro >= 0.
   * @param {'entrada'|'saida'} tipo Tipo da operação (exato, sem trim).
   * @param {number} quantidade Número inteiro seguro maior que zero (string não é aceita).
   * @returns {{ok: true, estoque: number} | {ok: false, estoque: number|null, campo: string, erro: string}}
   *   Novo saldo em caso de sucesso; em caso de erro, o saldo atual (null se o produto for inválido).
   */
  function aplicarMovimentacao(produto, tipo, quantidade) {
    const produtoValido =
      produto !== null &&
      typeof produto === 'object' &&
      typeof produto.name === 'string' &&
      Number.isSafeInteger(produto.stock) &&
      produto.stock >= 0;
    if (!produtoValido) {
      return {
        ok: false,
        estoque: null,
        campo: 'produto',
        erro: 'Selecione um produto válido.',
      };
    }
    if (tipo !== 'entrada' && tipo !== 'saida') {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'tipo',
        erro: 'Tipo de operação inválido.',
      };
    }
    if (
      typeof quantidade !== 'number' ||
      !Number.isSafeInteger(quantidade) ||
      quantidade <= 0
    ) {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'quantidade',
        erro: 'Informe uma quantidade inteira maior que zero.',
      };
    }
    if (tipo === 'entrada') {
      const novoSaldo = produto.stock + quantidade;
      if (!Number.isSafeInteger(novoSaldo)) {
        return {
          ok: false,
          estoque: produto.stock,
          campo: 'quantidade',
          erro: `Entrada de ${quantidade} un. ultrapassa o saldo máximo permitido (${Number.MAX_SAFE_INTEGER} un.) de ${produto.name}.`,
        };
      }
      return { ok: true, estoque: novoSaldo };
    }
    if (quantidade > produto.stock) {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'quantidade',
        erro: `Saída de ${quantidade} un. maior que o saldo atual (${produto.stock} un.) de ${produto.name}.`,
      };
    }
    return { ok: true, estoque: produto.stock - quantidade };
  }

  /**
   * Valor do estoque: soma de preço × quantidade, calculada em centavos inteiros.
   * Itens inválidos (preço não finito/negativo, saldo não inteiro seguro/negativo,
   * tipos errados) são ignorados. Exato até Number.MAX_SAFE_INTEGER centavos.
   * Reutilizável no back-end Node (ex.: GET /api/resumo).
   * @param {Array<{price: number, stock: number}>} produtos
   * @returns {number} Valor em reais (>= 0, finito, no máximo 2 casas decimais).
   */
  function calcularValorEmEstoque(produtos) {
    if (!Array.isArray(produtos)) return 0;
    let centavos = 0;
    for (const produto of produtos) {
      if (produto === null || typeof produto !== 'object') continue;
      const { price, stock } = produto;
      if (!Number.isFinite(price) || price < 0) continue;
      if (!Number.isSafeInteger(stock) || stock < 0) continue;
      const precoEmCentavos = Math.round(price * 100);
      if (!Number.isSafeInteger(precoEmCentavos)) continue;
      centavos += precoEmCentavos * stock;
    }
    return centavos / 100;
  }

  // Teto do preço unitário: R$ 1.000.000,00 (1e8 centavos, inteiro seguro com folga).
  const PRECO_MAXIMO = 1000000;

  /**
   * Valida o preço unitário de um produto (em reais), sem coerção de tipo.
   * Ordem: número finito maior que zero; até R$ 1.000.000,00; no máximo 2 casas decimais.
   * Não arredonda: preço aceito já é um valor exato em centavos, o que mantém
   * Math.round(price * 100) de calcularValorEmEstoque sem perda.
   * @param {number} preco
   * @returns {{ok: true, preco: number} | {ok: false, campo: 'preco', erro: string}}
   */
  function validarPreco(preco) {
    if (typeof preco !== 'number' || !Number.isFinite(preco) || preco <= 0) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe um preço maior que zero.',
      };
    }
    if (preco > PRECO_MAXIMO) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe um preço de até R$ 1.000.000,00.',
      };
    }
    if (Number(preco.toFixed(2)) !== preco) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe o preço com no máximo 2 casas decimais.',
      };
    }
    return { ok: true, preco };
  }

  /**
   * Conta as movimentações de um produto, sem alterar as entradas.
   * Até a issue #5 o vínculo é o nome gravado na movimentação: conta as
   * movimentações com m.product === produto.name (igualdade exata, sem trim,
   * sensível a maiúsculas). Por isso produtos de mesmo nome somam as mesmas
   * movimentações e um produto renomeado não conta as gravadas com o nome antigo.
   * Na #5 (vínculo por id) só o critério desta função muda.
   * Entradas inválidas valem 0, itens inválidos são ignorados e nunca lança.
   * @param {Array<{product: string}>} movimentos
   * @param {{name: string}} produto
   * @returns {number} Inteiro >= 0.
   */
  function contarMovimentacoes(movimentos, produto) {
    if (!Array.isArray(movimentos)) return 0;
    if (produto === null || typeof produto !== 'object') return 0;
    const nome = produto.name;
    if (typeof nome !== 'string' || nome === '') return 0;
    let total = 0;
    for (const m of movimentos) {
      if (m !== null && typeof m === 'object' && m.product === nome) total += 1;
    }
    return total;
  }

  // ---- Issue #5: vínculo da movimentação pelo id do produto e migração v14 -> v15 ----

  const ehObjeto = (x) =>
    x !== null && typeof x === 'object' && !Array.isArray(x);
  const ehId = (x) => Number.isSafeInteger(x) && x > 0;
  const SEM_VINCULO = ['nome-inexistente', 'nome-repetido'];

  // Produtos com id inteiro > 0 único, nome e SKU em texto. Preço, estoque e
  // categoria não são exigidos aqui (calcularValorEmEstoque já ignora os inválidos).
  function produtosValidos(produtos) {
    if (!Array.isArray(produtos)) return false;
    const ids = new Set();
    for (let i = 0; i < produtos.length; i += 1) {
      const p = produtos[i];
      if (!ehObjeto(p) || !ehId(p.id) || ids.has(p.id)) return false;
      if (typeof p.name !== 'string' || typeof p.sku !== 'string') return false;
      ids.add(p.id);
    }
    return true;
  }

  // Maior valor inteiro > 0 do campo na lista (0 se não houver); sem spread.
  function maiorId(lista, campo) {
    let maior = 0;
    for (const item of lista) {
      if (ehObjeto(item) && ehId(item[campo]) && item[campo] > maior) {
        maior = item[campo];
      }
    }
    return maior;
  }

  /**
   * Converte os dados da v1.4 ({products, movements} com movement.product = nome)
   * para o formato da v1.5 (movement.produtoId). Pura: não altera a entrada e a
   * saída não compartilha objetos com ela. Regras, por movimentação, com igualdade
   * exata do nome (sem trim, sensível a maiúsculas):
   * - 1 produto com o nome: produtoId = id desse produto;
   * - nenhum produto: produtoId null, produtoNome = nome, semVinculo 'nome-inexistente';
   * - 2 ou mais produtos: produtoId null, produtoNome = nome, semVinculo 'nome-repetido'
   *   (não escolhe um deles).
   * Produtos são copiados como estão; id, type, quantity, note e date das
   * movimentações também (só os campos presentes). Contadores: maior id + 1.
   * Forma inválida (raiz, listas, produto sem id/nome/SKU, id repetido,
   * movimentação sem id ou sem nome) recusa tudo: nada é migrado.
   * @param {*} v14 Objeto lido da chave stocklab.demo.v14 (já com JSON.parse).
   * @returns {{ok: true, dados: object, relatorio: {produtos: number, movimentacoes: number, vinculadas: number, nomeInexistente: number, nomeRepetido: number}} | {ok: false, erro: string}}
   */
  function migrarV14paraV15(v14) {
    if (!ehObjeto(v14))
      return { ok: false, erro: 'Dados da v1.4 ausentes ou fora do formato.' };
    if (!produtosValidos(v14.products))
      return { ok: false, erro: 'Lista de produtos da v1.4 inválida.' };
    if (!Array.isArray(v14.movements))
      return { ok: false, erro: 'Lista de movimentações da v1.4 inválida.' };
    const idsMov = new Set();
    for (let i = 0; i < v14.movements.length; i += 1) {
      const m = v14.movements[i];
      if (
        !ehObjeto(m) ||
        !ehId(m.id) ||
        idsMov.has(m.id) ||
        typeof m.product !== 'string'
      ) {
        return { ok: false, erro: 'Lista de movimentações da v1.4 inválida.' };
      }
      idsMov.add(m.id);
    }
    const porNome = new Map();
    for (const p of v14.products) {
      porNome.set(p.name, [...(porNome.get(p.name) ?? []), p.id]);
    }
    const relatorio = {
      produtos: v14.products.length,
      movimentacoes: v14.movements.length,
      vinculadas: 0,
      nomeInexistente: 0,
      nomeRepetido: 0,
    };
    const movements = v14.movements.map((m) => {
      const ids = porNome.get(m.product) ?? [];
      const nova = { id: m.id };
      if (ids.length === 1) {
        nova.produtoId = ids[0];
        relatorio.vinculadas += 1;
      } else {
        nova.produtoId = null;
        nova.produtoNome = m.product;
        nova.semVinculo =
          ids.length === 0 ? 'nome-inexistente' : 'nome-repetido';
        if (ids.length === 0) relatorio.nomeInexistente += 1;
        else relatorio.nomeRepetido += 1;
      }
      for (const campo of ['type', 'quantity', 'note', 'date']) {
        if (Object.prototype.hasOwnProperty.call(m, campo))
          nova[campo] = m[campo];
      }
      return nova;
    });
    const products = v14.products.map((p) => ({ ...p }));
    return {
      ok: true,
      dados: {
        products,
        movements,
        proximoIdProduto: maiorId(products, 'id') + 1,
        proximoIdMovimentacao: maiorId(movements, 'id') + 1,
      },
      relatorio,
    };
  }

  /**
   * Valida a forma mínima dos dados da v1.5 (chave stocklab.demo.v15) para que a
   * tela não quebre, e normaliza os contadores de id (D10: ids nunca reaproveitados).
   * Exige: raiz objeto; products e movements listas; produto com id inteiro > 0
   * único, name e sku em texto; movimentação com id inteiro > 0 único e
   * produtoId inteiro > 0 ou null (com null: produtoNome em texto e semVinculo
   * 'nome-inexistente' ou 'nome-repetido'). Não valida preço, estoque, tipo,
   * quantidade, observação nem data (como na v1.4).
   * Contadores: proximoIdProduto = maior entre o gravado (se inteiro >= 1), o maior
   * id de produto + 1 e o maior produtoId das movimentações + 1; proximoIdMovimentacao
   * = maior entre o gravado e o maior id de movimentação + 1.
   * Pura: não altera a entrada; devolve uma raiz nova com as mesmas listas.
   * @param {*} dados
   * @returns {{ok: true, dados: {products: Array, movements: Array, proximoIdProduto: number, proximoIdMovimentacao: number}} | {ok: false, erro: string}}
   */
  function validarDadosV15(dados) {
    if (!ehObjeto(dados))
      return { ok: false, erro: 'Dados ausentes ou fora do formato.' };
    if (!produtosValidos(dados.products))
      return { ok: false, erro: 'Lista de produtos inválida.' };
    if (!Array.isArray(dados.movements))
      return { ok: false, erro: 'Lista de movimentações inválida.' };
    const ids = new Set();
    for (let i = 0; i < dados.movements.length; i += 1) {
      const m = dados.movements[i];
      const vinculoOk =
        ehObjeto(m) &&
        (ehId(m.produtoId) ||
          (m.produtoId === null &&
            typeof m.produtoNome === 'string' &&
            SEM_VINCULO.includes(m.semVinculo)));
      if (!vinculoOk || !ehId(m.id) || ids.has(m.id)) {
        return { ok: false, erro: 'Lista de movimentações inválida.' };
      }
      ids.add(m.id);
    }
    const contador = (x) => (Number.isSafeInteger(x) && x >= 1 ? x : 1);
    return {
      ok: true,
      dados: {
        products: dados.products,
        movements: dados.movements,
        proximoIdProduto: Math.max(
          contador(dados.proximoIdProduto),
          maiorId(dados.products, 'id') + 1,
          maiorId(dados.movements, 'produtoId') + 1,
        ),
        proximoIdMovimentacao: Math.max(
          contador(dados.proximoIdMovimentacao),
          maiorId(dados.movements, 'id') + 1,
        ),
      },
    };
  }

  /**
   * Como exibir o produto de uma movimentação (issue #5): o nome vem sempre do
   * produto atual, achado pelo id (igualdade estrita). Sem produto com esse id:
   * "Produto removido" e o id. Movimentação migrada sem vínculo: "Produto removido"
   * (nome inexistente) ou "Produto não identificado" (nome repetido) e o nome registrado.
   * Nunca lança; textos sem escape (quem monta HTML escapa).
   * @param {*} movimento
   * @param {Array<{id: number, name: string}>} produtos
   * @returns {{vinculado: true, nome: string} | {vinculado: false, rotulo: string, detalhe: string}}
   */
  function produtoDaMovimentacao(movimento, produtos) {
    const m = ehObjeto(movimento) ? movimento : {};
    if (ehId(m.produtoId)) {
      if (Array.isArray(produtos)) {
        for (const p of produtos) {
          if (ehObjeto(p) && p.id === m.produtoId) {
            return { vinculado: true, nome: String(p.name) };
          }
        }
      }
      return {
        vinculado: false,
        rotulo: 'Produto removido',
        detalhe: `id ${m.produtoId}`,
      };
    }
    return {
      vinculado: false,
      rotulo:
        m.semVinculo === 'nome-repetido'
          ? 'Produto não identificado'
          : 'Produto removido',
      detalhe: `nome registrado: ${typeof m.produtoNome === 'string' ? m.produtoNome : ''}`,
    };
  }

  return Object.freeze({
    aplicarMovimentacao,
    calcularValorEmEstoque,
    validarPreco,
    contarMovimentacoes,
    migrarV14paraV15,
    validarDadosV15,
    produtoDaMovimentacao,
  });
});
