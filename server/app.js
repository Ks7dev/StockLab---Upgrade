'use strict';

const path = require('node:path');
const express = require('express');
const { criarProdutosService } = require('./src/services/produtos.service.js');
const {
  criarMovimentacoesService,
} = require('./src/services/movimentacoes.service.js');
const { criarEstoqueService } = require('./src/services/estoque.service.js');
const { criarRotasProdutos } = require('./src/routes/produtos.routes.js');
const {
  criarRotasMovimentacoes,
} = require('./src/routes/movimentacoes.routes.js');
const { criarRotasResumo } = require('./src/routes/resumo.routes.js');
const { criarRotasDados } = require('./src/routes/dados.routes.js');
const {
  tratarErros,
  naoEncontrado,
} = require('./src/middlewares/tratarErros.js');

// Pasta do projeto (onde ficam index.html, app.js, regras.js e styles.css).
const RAIZ = path.resolve(__dirname, '..');

// Só estes arquivos do front são servidos, um a um. NUNCA usar express.static
// na raiz: ela exporia server/data (dados reais), .git e package.json.
const ARQUIVOS_PUBLICOS = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/app.js': 'app.js',
  '/api.js': 'api.js',
  '/regras.js': 'regras.js',
  '/styles.css': 'styles.css',
};

const LIMITE_IMPORTACAO = '5mb';

/**
 * Monta o aplicativo Express (sem ligar a porta, para os testes).
 * @param {{repositorio: object, agora?: () => Date}} opcoes Repositório já carregado;
 *   `agora` devolve a data de hoje (os testes fixam; o padrão é o relógio).
 */
function criarApp({ repositorio, agora }) {
  const app = express();
  app.disable('x-powered-by');

  const produtosService = criarProdutosService({ repositorio, agora });
  const movimentacoesService = criarMovimentacoesService({
    repositorio,
    agora,
  });
  const estoqueService = criarEstoqueService({ repositorio, agora });

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
    next();
  });

  for (const [rota, arquivo] of Object.entries(ARQUIVOS_PUBLICOS)) {
    app.get(rota, (req, res, next) => {
      res.sendFile(
        path.join(RAIZ, arquivo),
        { dotfiles: 'allow' }, // a pasta do projeto pode ter ponto no caminho
        (erro) => erro && next(erro),
      );
    });
  }

  // A importação dos dados do navegador (cartão 15) pode passar de 100 kb.
  app.use('/api/dados/importar', express.json({ limit: LIMITE_IMPORTACAO }));
  app.use('/api', express.json({ limit: '100kb' }));
  app.use(
    '/api',
    criarRotasProdutos({ produtosService }),
    criarRotasMovimentacoes({ movimentacoesService }),
    criarRotasResumo({ estoqueService }),
    criarRotasDados({ estoqueService }),
  );

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}

module.exports = { criarApp };
