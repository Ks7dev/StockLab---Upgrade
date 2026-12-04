'use strict';

const net = require('node:net');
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
 * Nome (sem porta) do cabeçalho Host: "127.0.0.1:3000" -> "127.0.0.1",
 * "[::1]:3000" -> "::1", "Localhost" -> "localhost". Vazio se não houver.
 */
function nomeDoHost(host) {
  if (typeof host !== 'string') return '';
  const h = host.trim().toLowerCase();
  if (h.startsWith('[')) {
    const fim = h.indexOf(']');
    return fim > 0 ? h.slice(1, fim) : '';
  }
  return h.replace(/:\d*$/, '');
}

/**
 * Proteção contra DNS rebinding: uma página qualquer na internet pode apontar um
 * nome dela para 127.0.0.1 e, com isso, falar com esta API (que não tem login)
 * a partir do navegador de quem a usa. Por isso só aceita Host que seja IP literal
 * (v4 ou v6), `localhost` ou um nome listado em STOCKLAB_HOSTS_PERMITIDOS
 * (separados por vírgula). Lida a cada requisição, para os testes poderem mudá-la.
 */
function hostPermitido(req) {
  const nome = nomeDoHost(req.headers.host);
  if (!nome) return false;
  if (net.isIP(nome) || nome === 'localhost') return true;
  return (process.env.STOCKLAB_HOSTS_PERMITIDOS || '')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .includes(nome);
}

/**
 * Monta o aplicativo Express (sem ligar a porta, para os testes).
 * @param {{repositorio: object, agora?: () => Date, demo?: boolean | (() => boolean)}} opcoes Repositório
 *   já carregado; `agora` devolve a data de hoje (os testes fixam; o padrão é o relógio);
 *   `demo` liga/desliga "restaurar dados" (se omitido, vale STOCKLAB_DEMO=1 no ambiente).
 */
function criarApp({ repositorio, agora, demo }) {
  const app = express();
  app.disable('x-powered-by');

  const produtosService = criarProdutosService({ repositorio, agora });
  const movimentacoesService = criarMovimentacoesService({
    repositorio,
    agora,
  });
  const estoqueService = criarEstoqueService({ repositorio, agora });

  app.use((req, res, next) => {
    if (hostPermitido(req)) return next();
    res.status(403).json({
      erro: {
        mensagem:
          'Endereço de acesso não permitido. Abra o StockLab por http://127.0.0.1:3000 ou http://localhost:3000, ou liste o nome em STOCKLAB_HOSTS_PERMITIDOS.',
        campo: null,
      },
    });
  });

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
    criarRotasDados({ estoqueService, demo }),
  );

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}

module.exports = { criarApp };
