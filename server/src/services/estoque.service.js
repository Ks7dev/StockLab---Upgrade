'use strict';

const regras = require('../../../regras.js');
const { dadosExemplo } = require('../dados-exemplo.js');

const QUANTIDADE_ULTIMAS = 5;

function criarEstoqueService({ repositorio }) {
  /** Números do painel (Visão geral), todos calculados por regras.js. */
  function gerarResumo() {
    const { products, movements } = repositorio.obterEstado();
    const totais = regras.totaisDoPainel(products);
    return {
      totalProdutos: totais.produtos,
      unidades: totais.unidades,
      valorEmEstoque: regras.calcularValorEmEstoque(products),
      produtosEmAlerta: regras.produtosEmAlerta(products).map((p) => ({
        ...p,
        situacao: regras.situacaoDoEstoque(p.stock),
      })),
      ultimasMovimentacoes: regras
        .ultimasMovimentacoes(movements, QUANTIDADE_ULTIMAS)
        .map((m) => {
          const p = regras.produtoDaMovimentacao(m, products);
          return { ...m, produto: p.vinculado ? p.nome : p.rotulo };
        }),
    };
  }

  /** Volta aos dados de exemplo (apaga produtos e movimentações atuais). */
  async function restaurarDados() {
    await repositorio.restaurar(dadosExemplo());
  }

  return { gerarResumo, restaurarDados };
}

module.exports = { criarEstoqueService };
