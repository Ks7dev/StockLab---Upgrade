'use strict';

const express = require('express');
const regras = require('../../../regras.js');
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

  // Declarada antes de qualquer rota "/movimentacoes/:id".
  router.get('/movimentacoes/exportar.csv', (req, res) => {
    const { produtoId, tipo } = req.query;
    const csv = movimentacoesService.exportarCsvMovimentacoes({
      produtoId:
        produtoId === undefined ? undefined : lerId(produtoId, 'produtoId'),
      tipo: tipo === undefined ? undefined : (texto(tipo) ?? ''),
    });
    const arquivo = regras.nomeArquivoCsv('stocklab-movimentacoes', new Date());
    res
      .status(200)
      .type('text/csv; charset=utf-8')
      .set('Content-Disposition', `attachment; filename="${arquivo}"`)
      .send('\ufeff' + csv);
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

  router.post('/produtos/:id/ajustes', async (req, res) => {
    const id = lerId(req.params.id);
    const resultado = await movimentacoesService.registrarAjuste(id, req.body);
    res
      .status(201)
      .location(`/api/movimentacoes?produtoId=${id}&tipo=ajuste`)
      .json(resultado);
  });

  return router;
}

module.exports = { criarRotasMovimentacoes };
