'use strict';

const { ErroDeNegocio } = require('../utils/erros.js');

/** Resposta para uma rota inexistente (qualquer caminho). */
function naoEncontrado(req, res) {
  res.status(404).json({
    erro: { mensagem: 'Rota não encontrada.', campo: null },
  });
}

/**
 * Último middleware: todo erro vira { erro: { mensagem, campo } }.
 * Erros desconhecidos viram 500 com texto genérico, sem stack nem detalhes
 * (o detalhe vai só para o log do servidor).
 */
function tratarErros(erro, req, res, next) {
  if (res.headersSent) return next(erro);
  if (erro instanceof ErroDeNegocio) {
    const corpo = { mensagem: erro.message, campo: erro.campo };
    const resposta = { erro: corpo };
    if (erro.erros) resposta.erros = erro.erros;
    return res.status(erro.status).json(resposta);
  }
  if (erro && erro.type === 'entity.parse.failed') {
    return res.status(400).json({
      erro: { mensagem: 'JSON inválido na requisição.', campo: null },
    });
  }
  if (erro && erro.type === 'entity.too.large') {
    return res.status(413).json({
      erro: {
        mensagem: `Requisição grande demais (limite de ${
          Number.isFinite(erro.limit) ? Math.round(erro.limit / 1024) : 100
        } kb).`,
        campo: null,
      },
    });
  }
  if (erro && erro.status >= 400 && erro.status < 500) {
    // Outros erros do corpo da requisição (charset, codificação...).
    return res.status(400).json({
      erro: { mensagem: 'Requisição inválida.', campo: null },
    });
  }
  console.error('Erro inesperado:', erro);
  return res.status(500).json({
    erro: { mensagem: 'Erro interno do servidor.', campo: null },
  });
}

module.exports = { tratarErros, naoEncontrado };
