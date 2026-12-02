'use strict';

const regras = require('../../../regras.js');
const { ErroDeNegocio } = require('../utils/erros.js');
const { exigirObjeto } = require('../utils/validacao.js');

const NAO_ENCONTRADO = 'Produto não encontrado.';
const CAMPOS_ESTOQUE_MINIMO = [
  'prazoReposicaoDias',
  'estoqueSeguranca',
  'estoqueMinimoManual',
];

/** Produto como a API devolve: dados gravados + situação e nº de movimentações. */
function apresentar(produto, movimentos, hoje) {
  const minimo = regras.calcularEstoqueMinimo(produto, movimentos, { hoje });
  return {
    ...produto,
    situacao: regras.obterSituacao(produto, minimo),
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

function criarProdutosService({ repositorio, agora = () => new Date() }) {
  function listarProdutos({ busca, categoria } = {}) {
    const hoje = agora();
    const { products, movements } = repositorio.obterEstado();
    return regras
      .filtrarProdutos(products, { busca, categoria })
      .map((p) => apresentar(p, movements, hoje));
  }

  function obterProduto(id) {
    const { products, movements } = repositorio.obterEstado();
    const produto = products.find((p) => p.id === id);
    if (!produto) throw new ErroDeNegocio(404, NAO_ENCONTRADO, 'id');
    return apresentar(produto, movements, agora());
  }

  /**
   * Corpo: { nome, sku, categoria, preco, estoque } (estoque inicial) e, opcionais,
   * { prazoReposicaoDias, estoqueSeguranca, estoqueMinimoManual } (cartão 11).
   */
  function criarProduto(dados) {
    exigirObjeto(dados);
    return repositorio.atualizar((estado) => {
      const r = regras.validarProduto(dados, estado.products, null);
      if (!r.ok) throw erroDeValidacao(r.erros);
      const produto = { id: estado.proximoIdProduto, ...r.produto };
      estado.proximoIdProduto += 1;
      estado.products.push(produto);
      return apresentar(produto, estado.movements, agora());
    });
  }

  /**
   * CSV da lista filtrada (cartão 24). A coluna Situação usa o estoque mínimo
   * (cartão 11), igual à lista da API e à tela. Sem BOM: quem entrega acrescenta.
   */
  function exportarCsv({ busca, categoria } = {}) {
    const { products, movements } = repositorio.obterEstado();
    const filtrados = regras.filtrarProdutos(products, { busca, categoria });
    return regras.montarCsvProdutos(filtrados, {
      movimentacoes: movements,
      hoje: agora(),
    });
  }

  /**
   * Estoque mínimo do produto (cartão 11): o resultado de calcularEstoqueMinimo
   * mais a `situacao` do saldo atual frente a esse mínimo.
   */
  function obterEstoqueMinimo(id) {
    const { products, movements } = repositorio.obterEstado();
    const produto = products.find((p) => p.id === id);
    if (!produto) throw new ErroDeNegocio(404, NAO_ENCONTRADO, 'id');
    const minimo = regras.calcularEstoqueMinimo(produto, movements, {
      hoje: agora(),
    });
    return {
      produtoId: id,
      ...minimo,
      situacao: regras.obterSituacao(produto, minimo),
    };
  }

  /**
   * Corpo: { nome, sku, categoria, preco } e, opcionais, os 3 campos do estoque
   * mínimo (ausente mantém o valor atual; null apaga). O estoque NÃO muda por
   * aqui: se o corpo trouxer `estoque` com valor diferente do saldo atual, é
   * 400 (o ajuste é POST /api/produtos/:id/ajustes, cartão 22). Valor igual ao
   * atual é aceito, para o front poder enviar o produto inteiro. `stock` é ignorado.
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
      for (const campo of CAMPOS_ESTOQUE_MINIMO) {
        if (dados[campo] === undefined) continue;
        if (campo in r.produto) produto[campo] = r.produto[campo];
        else delete produto[campo];
      }
      return apresentar(produto, estado.movements, agora());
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
    exportarCsv,
    obterProduto,
    obterEstoqueMinimo,
    criarProduto,
    atualizarProduto,
    excluirProduto,
  };
}

module.exports = { criarProdutosService };
