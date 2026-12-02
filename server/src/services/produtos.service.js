'use strict';

const regras = require('../../../regras.js');
const { ErroDeNegocio } = require('../utils/erros.js');
const { exigirObjeto } = require('../utils/validacao.js');

const NAO_ENCONTRADO = 'Produto não encontrado.';

/** Produto como a API devolve: dados gravados + situação e nº de movimentações. */
function apresentar(produto, movimentos) {
  return {
    ...produto,
    situacao: regras.situacaoDoEstoque(produto.stock),
    movimentacoes: regras.contarMovimentacoes(movimentos, produto),
  };
}

const ehSkuDuplicado = (e) =>
  e.campo === 'sku' && e.mensagem.includes('já cadastrado');

/**
 * Converte a lista de erros de validarProduto em ErroDeNegocio: 409 quando o
 * único problema é SKU repetido; 400 nos demais casos. Traz todos os erros em
 * `erros` e o primeiro em mensagem/campo.
 */
function erroDeValidacao(erros) {
  const [primeiro] = erros;
  const status = erros.every(ehSkuDuplicado) ? 409 : 400;
  return new ErroDeNegocio(status, primeiro.mensagem, primeiro.campo, erros);
}

function criarProdutosService({ repositorio }) {
  function listarProdutos({ busca, categoria } = {}) {
    const { products, movements } = repositorio.obterEstado();
    return regras
      .filtrarProdutos(products, { busca, categoria })
      .map((p) => apresentar(p, movements));
  }

  function obterProduto(id) {
    const { products, movements } = repositorio.obterEstado();
    const produto = products.find((p) => p.id === id);
    if (!produto) throw new ErroDeNegocio(404, NAO_ENCONTRADO, 'id');
    return apresentar(produto, movements);
  }

  /** Corpo: { nome, sku, categoria, preco, estoque } (estoque inicial). */
  function criarProduto(dados) {
    exigirObjeto(dados);
    return repositorio.atualizar((estado) => {
      const r = regras.validarProduto(dados, estado.products, null);
      if (!r.ok) throw erroDeValidacao(r.erros);
      const produto = { id: estado.proximoIdProduto, ...r.produto };
      estado.proximoIdProduto += 1;
      estado.products.push(produto);
      return apresentar(produto, estado.movements);
    });
  }

  /**
   * Corpo: { nome, sku, categoria, preco }. O estoque NÃO muda por aqui: se o
   * corpo trouxer `estoque` com valor diferente do saldo atual, é 400 (o
   * ajuste é POST /api/produtos/:id/ajustes, cartão 22). Valor igual ao atual
   * é aceito, para o front poder enviar o produto inteiro. `stock` é ignorado.
   */
  function atualizarProduto(id, dados) {
    exigirObjeto(dados);
    return repositorio.atualizar((estado) => {
      const produto = estado.products.find((p) => p.id === id);
      if (!produto) throw new ErroDeNegocio(404, NAO_ENCONTRADO, 'id');
      if (dados.estoque !== undefined && dados.estoque !== produto.stock) {
        throw new ErroDeNegocio(
          400,
          'O estoque não é alterado na edição. Use POST /api/produtos/:id/ajustes.',
          'estoque',
        );
      }
      const r = regras.validarProduto(
        { ...dados, estoque: produto.stock },
        estado.products,
        id,
      );
      if (!r.ok) throw erroDeValidacao(r.erros);
      produto.name = r.produto.name;
      produto.sku = r.produto.sku;
      produto.category = r.produto.category;
      produto.price = r.produto.price;
      return apresentar(produto, estado.movements);
    });
  }

  /**
   * Exclui o produto. Com movimentações, exige `confirmar` (como o diálogo do
   * navegador). As movimentações ficam no histórico como "Produto removido".
   */
  function excluirProduto(id, { confirmar = false } = {}) {
    return repositorio.atualizar((estado) => {
      const indice = estado.products.findIndex((p) => p.id === id);
      if (indice === -1) throw new ErroDeNegocio(404, NAO_ENCONTRADO, 'id');
      const produto = estado.products[indice];
      const n = regras.contarMovimentacoes(estado.movements, produto);
      if (n > 0 && !confirmar) {
        throw new ErroDeNegocio(
          409,
          `O produto ${produto.name} (${produto.sku}) tem ${n} ${
            n === 1 ? 'movimentação' : 'movimentações'
          } no histórico. Para excluir mesmo assim, envie confirmar=true.`,
          'confirmar',
        );
      }
      estado.products.splice(indice, 1);
    });
  }

  return {
    listarProdutos,
    obterProduto,
    criarProduto,
    atualizarProduto,
    excluirProduto,
  };
}

module.exports = { criarProdutosService };
