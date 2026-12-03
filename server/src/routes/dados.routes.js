'use strict';

const express = require('express');
const { ErroDeNegocio } = require('../utils/erros.js');
const { exigirObjeto } = require('../utils/validacao.js');

/** Modo demonstração: ligado, a menos que STOCKLAB_DEMO seja "0". */
const demoHabilitado = () => process.env.STOCKLAB_DEMO !== '0';

/** Importação dos dados do navegador: ligada, a menos que STOCKLAB_IMPORTACAO seja "0". */
const importacaoHabilitada = () => process.env.STOCKLAB_IMPORTACAO !== '0';

function criarRotasDados({ estoqueService }) {
  const router = express.Router();

  router.post('/dados/restaurar', async (req, res) => {
    if (!demoHabilitado()) {
      throw new ErroDeNegocio(
        403,
        'Restaurar os dados de exemplo está desativado neste servidor (STOCKLAB_DEMO=0).',
      );
    }
    await estoqueService.restaurarDados();
    res.json({ mensagem: 'Dados de exemplo restaurados.' });
  });

  // Migração (cartão 15): dados que ficaram só no navegador (v1.5 ou v1.4).
  // Substitui TODOS os dados do servidor (o arquivo atual vai para backup/).
  router.post('/dados/importar', async (req, res) => {
    if (!importacaoHabilitada()) {
      throw new ErroDeNegocio(
        403,
        'Importar dados do navegador está desativado neste servidor (STOCKLAB_IMPORTACAO=0).',
      );
    }
    exigirObjeto(req.body);
    res.json(await estoqueService.importarDados(req.body));
  });

  return router;
}

module.exports = { criarRotasDados };
