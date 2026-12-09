/* StockLab - cliente HTTP da API (cartão 15). Sem DOM: usado pelo navegador e testável no Node. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    raiz.StockLabApi = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MSG_INDISPONIVEL = 'Servidor indisponível';
  const MSG_INESPERADA = 'Resposta inesperada do servidor.';

  /**
   * Erro de qualquer chamada à API. `mensagem` já vem em português, pronta para a tela.
   * - `status`: status HTTP (0 quando nem houve resposta);
   * - `campo`: campo do formulário a que o erro se refere (ou null);
   * - `erros`: lista completa de erros de validação (se a API mandou);
   * - `indisponivel`: true quando o servidor não respondeu (rede, porta fechada, file://).
   */
  class ErroApi extends Error {
    constructor({ status = 0, mensagem, campo = null, erros, indisponivel }) {
      super(mensagem);
      this.name = 'ErroApi';
      this.status = status;
      this.mensagem = mensagem;
      this.campo = campo;
      this.erros = erros;
      this.indisponivel = Boolean(indisponivel);
    }
  }

  /**
   * Cria o cliente. `fetchFn` e `base` existem para os testes; no navegador
   * valem o fetch da janela e o mesmo endereço da página (caminhos /api/...).
   */
  function criarCliente({ fetchFn, base = '' } = {}) {
    const buscar = (...args) => (fetchFn ?? globalThis.fetch)(...args);

    // Uma só porta de entrada: devolve o JSON da resposta (ou null no 204)
    // ou lança ErroApi. Nunca lança outro tipo de erro.
    async function pedir(metodo, caminho, corpo) {
      const init = { method: metodo, headers: {}, cache: 'no-store' };
      if (corpo !== undefined) {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(corpo);
      }
      let resposta;
      try {
        resposta = await buscar(base + caminho, init);
      } catch {
        throw new ErroApi({ mensagem: MSG_INDISPONIVEL, indisponivel: true });
      }
      let texto = '';
      try {
        texto = await resposta.text();
      } catch {
        throw new ErroApi({ mensagem: MSG_INDISPONIVEL, indisponivel: true });
      }
      let json = null;
      try {
        json = texto ? JSON.parse(texto) : null;
      } catch {
        json = undefined; // corpo que não é JSON
      }
      if (resposta.ok) {
        if (json === undefined) {
          throw new ErroApi({
            status: resposta.status,
            mensagem: MSG_INESPERADA,
          });
        }
        return json;
      }
      const erro = json && typeof json === 'object' ? json.erro : null;
      if (erro && typeof erro.mensagem === 'string') {
        throw new ErroApi({
          status: resposta.status,
          mensagem: erro.mensagem,
          campo: typeof erro.campo === 'string' ? erro.campo : null,
          erros: Array.isArray(json.erros) ? json.erros : undefined,
        });
      }
      // Sem o formato { erro } da API: algo no caminho (proxy, outro servidor).
      const fora = [502, 503, 504].includes(resposta.status);
      throw new ErroApi({
        status: resposta.status,
        mensagem: fora ? MSG_INDISPONIVEL : MSG_INESPERADA,
        indisponivel: fora,
      });
    }

    return {
      apiListarProdutos: () => pedir('GET', '/api/produtos'),
      // id nulo/ausente cadastra (POST); com id, edita (PUT). `dados`: { nome, sku, categoria, preco, estoque }.
      apiSalvarProduto: (id, dados) =>
        id
          ? pedir('PUT', `/api/produtos/${encodeURIComponent(id)}`, dados)
          : pedir('POST', '/api/produtos', dados),
      // Com movimentações a API exige confirmar=true (409 sem isso).
      apiExcluirProduto: (id, { confirmar = false } = {}) =>
        pedir(
          'DELETE',
          `/api/produtos/${encodeURIComponent(id)}${confirmar ? '?confirmar=true' : ''}`,
        ),
      apiListarMovimentacoes: () => pedir('GET', '/api/movimentacoes'),
      // `dados`: { produtoId, tipo, quantidade, observacao }.
      apiRegistrarMovimentacao: (dados) =>
        pedir('POST', '/api/movimentacoes', dados),
      // Ajuste de inventário (cartão 22). `dados`: { novoSaldo, motivo }. Devolve { movimentacao, produto }.
      apiRegistrarAjuste: (produtoId, dados) =>
        pedir(
          'POST',
          `/api/produtos/${encodeURIComponent(produtoId)}/ajustes`,
          dados,
        ),
      apiObterResumo: () => pedir('GET', '/api/resumo'),
      apiObterConfig: () => pedir('GET', '/api/config'),
      apiRestaurarDados: () => pedir('POST', '/api/dados/restaurar'),
      // Migração: estado do navegador (v1.5 ou v1.4). Substitui os dados do servidor.
      apiImportarDados: (estado) =>
        pedir('POST', '/api/dados/importar', estado),
    };
  }

  return Object.freeze({
    ErroApi,
    MSG_INDISPONIVEL,
    criarCliente,
    ...criarCliente(),
  });
});
