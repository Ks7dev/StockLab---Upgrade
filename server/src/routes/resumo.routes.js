'use strict';

const express = require('express');

function criarRotasResumo({ estoqueService }) {
  const router = express.Router();

  router.get('/resumo', (req, res) => {
    res.json(estoqueService.gerarResumo());
  });

  return router;
}

module.exports = { criarRotasResumo };
