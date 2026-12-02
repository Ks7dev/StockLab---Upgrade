'use strict';

/**
 * Erro previsto pelas regras do sistema. O middleware de erros o transforma em
 * uma resposta JSON { erro: { mensagem, campo } } com o status informado.
 */
class ErroDeNegocio extends Error {
  /**
   * @param {number} status Status HTTP (400, 404, 409, 422...).
   * @param {string} mensagem Texto mostrado ao usuário.
   * @param {string|null} [campo] Campo relacionado ao erro, se houver.
   * @param {Array<{campo: string, mensagem: string}>} [erros] Todos os erros de validação.
   */
  constructor(status, mensagem, campo = null, erros = undefined) {
    super(mensagem);
    this.name = 'ErroDeNegocio';
    this.status = status;
    this.campo = campo;
    this.erros = erros;
  }
}

/**
 * Erro de inicialização: o arquivo de dados existe, mas não pode ser lido.
 * O servidor não sobe, para nunca sobrescrever dados que talvez ainda
 * possam ser recuperados à mão.
 */
class ErroDadosCorrompidos extends Error {
  constructor(mensagem, copia = null) {
    super(mensagem);
    this.name = 'ErroDadosCorrompidos';
    this.copia = copia;
  }
}

module.exports = { ErroDeNegocio, ErroDadosCorrompidos };
