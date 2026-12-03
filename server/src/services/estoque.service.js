'use strict';

const regras = require('../../../regras.js');
const { dadosExemplo } = require('../dados-exemplo.js');
const { ErroDeNegocio } = require('../utils/erros.js');

const QUANTIDADE_ULTIMAS = 5;

function criarEstoqueService({ repositorio, agora = () => new Date() }) {
  /** Números do painel (Visão geral), todos calculados por regras.js. */
  function gerarResumo() {
    const { products, movements } = repositorio.obterEstado();
    const hoje = agora();
    const totais = regras.totaisDoPainel(products);
    return {
      totalProdutos: totais.produtos,
      unidades: totais.unidades,
      valorEmEstoque: regras.calcularValorEmEstoque(products),
      produtosEmAlerta: regras
        .produtosEmAlertaComMinimo(products, movements, hoje)
        .map((p) => {
          const minimo = regras.calcularEstoqueMinimo(p, movements, { hoje });
          return { ...p, situacao: regras.obterSituacao(p, minimo) };
        }),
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

  /**
   * Importa os dados que ficaram só no navegador (cartão 15): o estado da v1.5
   * (`{ products, movements, proximoIdProduto, proximoIdMovimentacao }`) ou o da
   * v1.4 (movimentações com `product` em texto), que passa por migrarV14paraV15.
   * Valida com a mesma regra que o repositório usa ao carregar dados.js
   * (validarDadosV15) ANTES de tocar em qualquer coisa; o repositório guarda
   * backup do arquivo atual e substitui os dados, na fila de gravação.
   */
  async function importarDados(corpo) {
    const ehV14 =
      corpo !== null &&
      typeof corpo === 'object' &&
      Array.isArray(corpo.movements) &&
      corpo.movements.some(
        (m) =>
          m !== null &&
          typeof m === 'object' &&
          typeof m.product === 'string' &&
          !('produtoId' in m),
      );
    let resultado;
    let relatorio;
    if (ehV14) {
      const migracao = regras.migrarV14paraV15(corpo);
      relatorio = migracao.relatorio;
      resultado = migracao;
    } else {
      resultado = regras.validarDadosV15(corpo);
    }
    if (!resultado.ok) {
      throw new ErroDeNegocio(
        400,
        `Dados para importar inválidos: ${resultado.erro} Nada foi alterado.`,
      );
    }
    await repositorio.restaurar(resultado.dados);
    const resposta = {
      mensagem: 'Dados importados.',
      formato: ehV14 ? 'v14' : 'v15',
      produtos: resultado.dados.products.length,
      movimentacoes: resultado.dados.movements.length,
    };
    if (relatorio) resposta.relatorio = relatorio;
    return resposta;
  }

  return { gerarResumo, restaurarDados, importarDados };
}

module.exports = { criarEstoqueService };
