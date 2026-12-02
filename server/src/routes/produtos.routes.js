'use strict';

const express = require('express');
const regras = require('../../../regras.js');
const { lerId, lerBooleano } = require('../utils/validacao.js');

const texto = (v) => (typeof v === 'string' ? v : undefined);

function criarRotasProdutos({ produtosService }) {
  const router = express.Router();

  router.get('/categorias', (req, res) => {
    res.json(regras.CATEGORIAS);
  });

  router.get('/produtos', (req, res) => {
    res.json(
      produtosService.listarProdutos({
        busca: texto(req.query.busca),
        categoria: texto(req.query.categoria),
      }),
    );
  });

  // Antes de "/produtos/:id", senão "exportar.csv" seria lido como id.
  router.get('/produtos/exportar.csv', (req, res) => {
    const produtos = produtosService.listarProdutos({
      busca: texto(req.query.busca),
      categoria: texto(req.query.categoria),
    });
    // O BOM faz o Excel abrir os acentos corretamente.
    const csv = '\ufeff' + regras.montarCsvProdutos(produtos);
    const arquivo = regras.nomeArquivoCsv('stocklab-produtos', new Date());
    res
      .status(200)
      .type('text/csv; charset=utf-8')
      .set('Content-Disposition', `attachment; filename="${arquivo}"`)
      .send(csv);
  });

  router.get('/produtos/:id', (req, res) => {
    res.json(produtosService.obterProduto(lerId(req.params.id)));
  });

  router.get('/produtos/:id/estoque-minimo', (req, res) => {
    res.json(produtosService.obterEstoqueMinimo(lerId(req.params.id)));
  });

  router.post('/produtos', async (req, res) => {
    const produto = await produtosService.criarProduto(req.body);
    res.status(201).location(`/api/produtos/${produto.id}`).json(produto);
  });

  router.put('/produtos/:id', async (req, res) => {
    const id = lerId(req.params.id);
    res.json(await produtosService.atualizarProduto(id, req.body));
  });

  router.delete('/produtos/:id', async (req, res) => {
    const id = lerId(req.params.id);
    await produtosService.excluirProduto(id, {
      confirmar: lerBooleano(req.query.confirmar),
    });
    res.status(204).end();
  });

  return router;
}

module.exports = { criarRotasProdutos };
