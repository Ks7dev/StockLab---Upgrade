'use strict';

const express = require('express');
const { lerId } = require('../utils/validacao.js');

const texto = (v) => (typeof v === 'string' ? v : undefined);

function criarRotasMovimentacoes({ movimentacoesService }) {
  const router = express.Router();

  router.get('/movimentacoes', (req, res) => {
    const { produtoId, tipo, limite } = req.query;
    res.json(
      movimentacoesService.listarMovimentacoes({
        produtoId:
          produtoId === undefined ? undefined : lerId(produtoId, 'produtoId'),
        tipo: tipo === undefined ? undefined : (texto(tipo) ?? ''),
        limite: limite === undefined ? undefined : (texto(limite) ?? ''),
      }),
    );
  });

  router.post('/movimentacoes', async (req, res) => {
    const movimentacao = await movimentacoesService.registrarMovimentacao(
      req.body,
    );
    res
      .status(201)
      .location(`/api/movimentacoes?produtoId=${movimentacao.produtoId}`)
      .json(movimentacao);
  });

  return router;
}

module.exports = { criarRotasMovimentacoes };
