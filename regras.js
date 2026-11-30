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

  return Object.freeze({
    aplicarMovimentacao,
    calcularValorEmEstoque,
    validarPreco,
    contarMovimentacoes,
  });
});
