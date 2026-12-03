'use strict';

const regras = require('../../../regras.js');
const { ErroDeNegocio } = require('../utils/erros.js');
const { exigirObjeto } = require('../utils/validacao.js');

const OBSERVACAO_MAXIMO = 200;
const LIMITE_MAXIMO = 1000;

/** Rótulo do produto no histórico: nome atual ou "Produto removido"/"não identificado". */
function rotuloDoProduto(movimento, produtos) {
  const p = regras.produtoDaMovimentacao(movimento, produtos);
  return p.vinculado ? p.nome : p.rotulo;
}

const apresentar = (movimento, produtos) => ({
  ...movimento,
  produto: rotuloDoProduto(movimento, produtos),
});

function criarMovimentacoesService({ repositorio, agora = () => new Date() }) {
  /** `produtoId` já chega como número; `tipo` e `limite` chegam como texto. */
  function listarMovimentacoes({ produtoId, tipo, limite } = {}) {
    if (
      tipo !== undefined &&
      tipo !== 'entrada' &&
      tipo !== 'saida' &&
      tipo !== 'ajuste'
    ) {
      throw new ErroDeNegocio(
        400,
        'Tipo inválido: use entrada, saida ou ajuste.',
        'tipo',
      );
    }
    let maximo;
    if (limite !== undefined) {
      maximo = /^[1-9]\d{0,3}$/.test(String(limite)) ? Number(limite) : NaN;
      if (!(maximo >= 1 && maximo <= LIMITE_MAXIMO)) {
        throw new ErroDeNegocio(
          400,
          `Limite inválido: informe um inteiro de 1 a ${LIMITE_MAXIMO}.`,
          'limite',
        );
      }
    }
    const { products, movements } = repositorio.obterEstado();
    let lista = regras.ultimasMovimentacoes(movements);
    if (produtoId !== undefined)
      lista = lista.filter((m) => m.produtoId === produtoId);
    if (tipo !== undefined) lista = lista.filter((m) => m.type === tipo);
    if (maximo !== undefined) lista = lista.slice(0, maximo);
    return lista.map((m) => apresentar(m, products));
  }

  /** CSV do histórico (mesmos filtros de `listarMovimentacoes`, sem limite). */
  function exportarCsvMovimentacoes({ produtoId, tipo } = {}) {
    const lista = listarMovimentacoes({ produtoId, tipo });
    return regras.montarCsvMovimentacoes(
      lista,
      repositorio.obterEstado().products,
    );
  }

  /**
   * Corpo: { produtoId, tipo, quantidade, observacao }. A conta do saldo é de
   * `aplicarMovimentacao`; saída maior que o saldo vira 422.
   */
  function registrarMovimentacao(dados) {
    exigirObjeto(dados);
    const { produtoId, tipo, quantidade } = dados;
    if (!Number.isSafeInteger(produtoId) || produtoId <= 0) {
      throw new ErroDeNegocio(400, 'Selecione um produto válido.', 'produtoId');
    }
    if (tipo === 'ajuste') {
      throw new ErroDeNegocio(
        400,
        'Ajuste de inventário não é registrado aqui. Use POST /api/produtos/:id/ajustes.',
        'tipo',
      );
    }
    let observacao = dados.observacao;
    if (observacao === undefined || observacao === null) observacao = '';
    if (typeof observacao !== 'string') {
      throw new ErroDeNegocio(
        400,
        'A observação deve ser um texto.',
        'observacao',
      );
    }
    observacao = observacao.trim();
    if (Array.from(observacao).length > OBSERVACAO_MAXIMO) {
      throw new ErroDeNegocio(
        400,
        `A observação pode ter no máximo ${OBSERVACAO_MAXIMO} caracteres.`,
        'observacao',
      );
    }
    return repositorio.atualizar((estado) => {
      const produto = estado.products.find((p) => p.id === produtoId);
      if (!produto) {
        throw new ErroDeNegocio(404, 'Produto não encontrado.', 'produtoId');
      }
      const r = regras.aplicarMovimentacao(produto, tipo, quantidade);
      if (!r.ok) {
        // Quantidade válida que não cabe no saldo: o pedido está certo, mas
        // não pode ser feito (422). Quantidade ou tipo malformados: 400.
        const quantidadeValida =
          Number.isSafeInteger(quantidade) && quantidade > 0;
        const status = r.campo === 'quantidade' && quantidadeValida ? 422 : 400;
        throw new ErroDeNegocio(status, r.erro, r.campo);
      }
      produto.stock = r.estoque;
      const movimento = {
        id: estado.proximoIdMovimentacao,
        produtoId,
        type: tipo,
        quantity: quantidade,
        note: observacao,
        date: new Date().toISOString(),
      };
      estado.proximoIdMovimentacao += 1;
      estado.movements.push(movimento);
      return {
        ...apresentar(movimento, estado.products),
        saldoApos: produto.stock,
      };
    });
  }

  /**
   * Ajuste de inventário (cartão 22). Corpo: { novoSaldo, motivo }. Lê o saldo
   * dentro da fila do repositório, então usa sempre o saldo gravado.
   */
  function registrarAjuste(produtoId, dados) {
    exigirObjeto(dados);
    return repositorio.atualizar((estado) => {
      const produto = estado.products.find((p) => p.id === produtoId);
      if (!produto) {
        throw new ErroDeNegocio(404, 'Produto não encontrado.', 'id');
      }
      const r = regras.aplicarAjuste(produto, dados.novoSaldo, dados.motivo);
      if (!r.ok) {
        const campo = r.campo === 'quantidade' ? 'novoSaldo' : r.campo;
        throw new ErroDeNegocio(400, r.erro, campo);
      }
      produto.stock = r.estoque;
      const movimento = {
        id: estado.proximoIdMovimentacao,
        produtoId,
        type: 'ajuste',
        quantity: r.estoque,
        saldoAnterior: r.saldoAnterior,
        diferenca: r.diferenca,
        note: r.motivo,
        date: new Date().toISOString(),
      };
      estado.proximoIdMovimentacao += 1;
      estado.movements.push(movimento);
      return {
        movimentacao: apresentar(movimento, estado.products),
        produto: {
          ...produto,
          situacao: regras.obterSituacao(
            produto,
            regras.calcularEstoqueMinimo(produto, estado.movements, {
              hoje: agora(),
            }),
          ),
          movimentacoes: regras.contarMovimentacoes(estado.movements, produto),
        },
      };
    });
  }

  return {
    listarMovimentacoes,
    registrarMovimentacao,
    exportarCsvMovimentacoes,
    registrarAjuste,
  };
}

module.exports = { criarMovimentacoesService };
