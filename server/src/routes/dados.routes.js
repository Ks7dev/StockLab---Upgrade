'use strict';

const express = require('express');
const { ErroDeNegocio } = require('../utils/erros.js');
const { exigirObjeto } = require('../utils/validacao.js');

/**
 * Modo demonstração: DESLIGADO por padrão. Só liga com STOCKLAB_DEMO=1 (qualquer
 * outro valor, ou a variável ausente, deixa desligado). `demo` (true/false), vindo
 * de criarApp (ou uma função que o devolve), tem prioridade sobre o ambiente; os
 * testes usam isso. Só `undefined` (usa o ambiente), boolean ou função são aceitos:
 * outro tipo é erro de programação e falha na criação, em vez de cair no ambiente.
 */
function validarDemo(demo) {
  if (demo === undefined || typeof demo === 'boolean') return;
  if (typeof demo === 'function') return;
  throw new TypeError(
    `criarApp: "demo" deve ser boolean, função ou undefined (recebeu ${demo === null ? 'null' : typeof demo}).`,
  );
}

const demoHabilitado = (demo) => {
  const valor = typeof demo === 'function' ? demo() : demo;
  if (valor === undefined) return process.env.STOCKLAB_DEMO === '1';
  if (typeof valor !== 'boolean') {
    throw new TypeError('criarApp: a função "demo" deve devolver boolean.');
  }
  return valor;
};

/** Importação dos dados do navegador: ligada, a menos que STOCKLAB_IMPORTACAO seja "0". */
const importacaoHabilitada = () => process.env.STOCKLAB_IMPORTACAO !== '0';

function criarRotasDados({ estoqueService, demo }) {
  validarDemo(demo);
  const router = express.Router();
  router.get('/config', (req, res) => {
    res.json({ demo: demoHabilitado(demo) });
  });

  router.post('/dados/restaurar', async (req, res) => {
    if (!demoHabilitado(demo)) {
      throw new ErroDeNegocio(
        403,
        'Restaurar os dados de exemplo está desativado neste servidor. Para demonstração, inicie com STOCKLAB_DEMO=1.',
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
