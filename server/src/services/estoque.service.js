'use strict';

const regras = require('../../../regras.js');
const { dadosExemplo } = require('../dados-exemplo.js');
const { ErroDeNegocio } = require('../utils/erros.js');

const QUANTIDADE_ULTIMAS = 5;
const MAXIMO_PROBLEMAS = 10;

const recortar = (texto, n = 30) =>
  texto.length > n ? `${texto.slice(0, n)}...` : texto;

/**
 * Problemas dos produtos e das movimentações a importar, em texto. Cada produto
 * passa por regras.validarProduto (as do cadastro: nome e SKU obrigatórios e
 * com limite, preço maior que zero, estoque inteiro maior ou igual a zero,
 * categoria da lista, SKU único) e cada movimentação precisa ter tipo,
 * quantidade e data válidos e um vínculo de produto válido; o produto pode já ter
 * sido excluído (aparece como "Produto removido").
 * Estrutura geral inválida (listas ausentes etc.) fica com a validação do formato.
 */
function problemasDaImportacao(corpo, ehV14) {
  const problemas = [];
  if (corpo === null || typeof corpo !== 'object') return problemas;
  const produtos = Array.isArray(corpo.products) ? corpo.products : [];
  const ids = new Set();
  produtos.forEach((p, i) => {
    if (p === null || typeof p !== 'object') {
      problemas.push(`Produto na posição ${i + 1}: formato inválido.`);
      return;
    }
    if (typeof p.id === 'number') ids.add(p.id);
    const rotulo = `${recortar(String(p.name ?? 'sem nome'))} (id ${p.id})`;
    const r = regras.validarProduto(
      {
        nome: p.name,
        sku: p.sku,
        categoria: p.category,
        preco: p.price,
        estoque: p.stock,
        prazoReposicaoDias: p.prazoReposicaoDias,
        estoqueSeguranca: p.estoqueSeguranca,
        estoqueMinimoManual: p.estoqueMinimoManual,
      },
      produtos,
      p.id,
    );
    if (!r.ok)
      for (const e of r.erros)
        problemas.push(`Produto ${rotulo}: ${e.mensagem}`);
  });
  const movimentos = Array.isArray(corpo.movements) ? corpo.movements : [];
  movimentos.forEach((m, i) => {
    if (m === null || typeof m !== 'object') return; // a validação do formato recusa
    const rotulo = `Movimentação ${m.id ?? `na posição ${i + 1}`}`;
    // Movimentação de produto já excluído é dado legítimo ("Produto removido"):
    // o produto não precisa estar na lista, mas o vínculo precisa ser um id válido
    // (ou, na migração da v1.4, o nome registrado).
    if (!ehV14 && m.produtoId !== null && !Number.isSafeInteger(m.produtoId))
      problemas.push(`${rotulo}: o produto precisa ser um número inteiro.`);
    else if (!ehV14 && typeof m.produtoId === 'number' && m.produtoId < 1)
      problemas.push(
        `${rotulo}: o produto precisa ser um número maior que zero.`,
      );
    if (typeof m.date !== 'string' || Number.isNaN(Date.parse(m.date)))
      problemas.push(`${rotulo}: data inválida.`);
    if (m.type === 'ajuste') return; // o formato do ajuste é conferido por validarDadosV15
    if (m.type !== 'entrada' && m.type !== 'saida')
      problemas.push(`${rotulo}: tipo inválido (use entrada ou saída).`);
    if (!(Number.isSafeInteger(m.quantity) && m.quantity > 0))
      problemas.push(
        `${rotulo}: a quantidade precisa ser um inteiro maior que zero.`,
      );
  });
  return problemas;
}

/** Lista curta dos problemas, com a contagem do que ficou de fora. */
function resumirProblemas(problemas) {
  const mostrados = problemas.slice(0, MAXIMO_PROBLEMAS).join(' ');
  const resto = problemas.length - MAXIMO_PROBLEMAS;
  return resto > 0
    ? `${mostrados} (e mais ${resto} ${resto === 1 ? 'problema' : 'problemas'}.)`
    : mostrados;
}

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
    const lista = (x) => (Array.isArray(x) ? x : []);
    const movimentos = lista(corpo?.movements);
    const temV14 = movimentos.some(
      (m) =>
        m !== null &&
        typeof m === 'object' &&
        typeof m.product === 'string' &&
        !('produtoId' in m),
    );
    // A v1.4 não tem contadores de id; sem movimentações, é só o que a distingue.
    const semContadores =
      corpo !== null &&
      typeof corpo === 'object' &&
      !('proximoIdProduto' in corpo) &&
      !('proximoIdMovimentacao' in corpo);
    const ehV14 = temV14 || (semContadores && movimentos.length === 0);

    // Mesmas regras do cadastro e da movimentação, item a item, antes de tudo.
    const problemas = problemasDaImportacao(corpo, ehV14);
    if (problemas.length) {
      throw new ErroDeNegocio(
        400,
        `Dados para importar inválidos: ${resumirProblemas(problemas)} Nada foi alterado.`,
        null,
        problemas.slice(0, MAXIMO_PROBLEMAS).map((mensagem) => ({
          campo: null,
          mensagem,
        })),
      );
    }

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
