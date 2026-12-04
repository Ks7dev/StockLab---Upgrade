const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { iniciarServidor, produtoValido } = require('./ajuda.js');

const RAIZ = path.resolve(__dirname, '..', '..');

async function comServidor(t) {
  const s = await iniciarServidor();
  t.after(() => s.fechar());
  return s;
}

test('arquivos do front são servidos pelas rotas explícitas', async (t) => {
  const s = await comServidor(t);
  const casos = [
    ['/', 'index.html', 'text/html'],
    ['/index.html', 'index.html', 'text/html'],
    ['/app.js', 'app.js', 'javascript'],
    ['/api.js', 'api.js', 'javascript'],
    ['/regras.js', 'regras.js', 'javascript'],
    ['/styles.css', 'styles.css', 'text/css'],
  ];
  for (const [rota, arquivo, tipo] of casos) {
    const r = await s.get(rota);
    assert.equal(r.status, 200, rota);
    assert.match(r.resposta.headers.get('content-type'), new RegExp(tipo));
    assert.equal(r.texto, fs.readFileSync(path.join(RAIZ, arquivo), 'utf8'));
  }
});

test('arquivos internos NÃO são servidos', async (t) => {
  const s = await comServidor(t);
  const rotas = [
    '/server/data/dados.js',
    '/server/data/backup/',
    '/server/app.js',
    '/server/server.js',
    '/.git/config',
    '/.git/HEAD',
    '/package.json',
    '/package-lock.json',
    '/node_modules/express/package.json',
    '/test/api/ajuda.js',
    '/docs/api.md',
    '/CHANGELOG.md',
    '/dados.js',
    '/%2e%2e/package.json',
    '/..%2fpackage.json',
    '/app.js/../package.json',
  ];
  for (const rota of rotas) {
    const r = await s.get(rota);
    assert.equal(r.status, 404, rota);
    assert.ok(!r.texto.includes('"products"'), rota);
  }
  // Nenhum cabeçalho denuncia o framework.
  assert.equal((await s.get('/')).resposta.headers.get('x-powered-by'), null);
});

test('rota /api desconhecida é 404 em JSON', async (t) => {
  const s = await comServidor(t);
  for (const [metodo, caminho] of [
    ['GET', '/api/nao-existe'],
    ['GET', '/api'],
    ['PATCH', '/api/produtos/1'],
    ['GET', '/api/movimentacoes/exportar.csv/x'],
  ]) {
    const r = await s.chamar(metodo, caminho);
    assert.equal(r.status, 404, `${metodo} ${caminho}`);
    assert.equal(r.corpo.erro.mensagem, 'Rota não encontrada.');
    assert.match(r.resposta.headers.get('content-type'), /application\/json/);
  }
});

test('JSON malformado é 400 e não grava nada', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  for (const [metodo, caminho] of [
    ['POST', '/api/produtos'],
    ['PUT', '/api/produtos/1'],
    ['POST', '/api/movimentacoes'],
  ]) {
    const r = await s.chamar(metodo, caminho, '{"nome": ', { bruto: true });
    assert.equal(r.status, 400, caminho);
    assert.equal(r.corpo.erro.mensagem, 'JSON inválido na requisição.');
    assert.ok(!r.texto.includes('SyntaxError'));
  }
  assert.equal(s.textoDoArquivo(), antes);
});

test('corpo acima de 100 kb é 413', async (t) => {
  const s = await comServidor(t);
  const r = await s.post(
    '/api/produtos',
    produtoValido({ nome: 'x'.repeat(150 * 1024) }),
  );
  assert.equal(r.status, 413);
  assert.ok(r.corpo.erro.mensagem);
});

test('erro inesperado é 500 genérico, sem stack', async (t) => {
  const s = await comServidor(t);
  const original = s.repositorio.obterEstado;
  s.repositorio.obterEstado = () => {
    throw new Error('segredo interno /home/fulano');
  };
  const silencio = console.error;
  console.error = () => {};
  t.after(() => {
    console.error = silencio;
    s.repositorio.obterEstado = original;
  });
  const r = await s.get('/api/resumo');
  assert.equal(r.status, 500);
  assert.deepEqual(r.corpo, {
    erro: { mensagem: 'Erro interno do servidor.', campo: null },
  });
  assert.ok(!r.texto.includes('segredo'));
});

test('POST /api/dados/restaurar volta aos dados de exemplo', async (t) => {
  const s = await comServidor(t);
  await s.delete('/api/produtos/8');
  await s.post('/api/produtos', produtoValido());
  await s.post('/api/movimentacoes', {
    produtoId: 1,
    tipo: 'saida',
    quantidade: 1,
  });
  const r = await s.post('/api/dados/restaurar');
  assert.equal(r.status, 200);
  const resumo = (await s.get('/api/resumo')).corpo;
  assert.equal(resumo.totalProdutos, 8);
  assert.equal(resumo.unidades, 61);
  assert.equal((await s.get('/api/movimentacoes')).corpo.length, 3);
  const arquivo = s.dadosDoArquivo();
  assert.equal(arquivo.proximoIdProduto, 9);
  assert.equal(arquivo.proximoIdMovimentacao, 4);
});

// `demo: null` deixa valer o ambiente (STOCKLAB_DEMO), como no servidor real.
async function restaurarComAmbiente(t, valor) {
  const anterior = process.env.STOCKLAB_DEMO;
  if (valor === undefined) delete process.env.STOCKLAB_DEMO;
  else process.env.STOCKLAB_DEMO = valor;
  t.after(() => {
    if (anterior === undefined) delete process.env.STOCKLAB_DEMO;
    else process.env.STOCKLAB_DEMO = anterior;
  });
  const s = await iniciarServidor({ demo: null });
  t.after(() => s.fechar());
  await s.delete('/api/produtos/8');
  const antes = s.textoDoArquivo();
  const r = await s.post('/api/dados/restaurar');
  return { s, r, antes };
}

for (const [rotulo, valor] of [
  ['sem STOCKLAB_DEMO', undefined],
  ['com STOCKLAB_DEMO=0', '0'],
  ['com STOCKLAB_DEMO=true (só "1" liga)', 'true'],
  ['com STOCKLAB_DEMO vazio', ''],
]) {
  test(`POST /api/dados/restaurar é 403 ${rotulo} e não muda nada`, async (t) => {
    const { s, r, antes } = await restaurarComAmbiente(t, valor);
    assert.equal(r.status, 403);
    assert.match(r.corpo.erro.mensagem, /desativado neste servidor/);
    assert.match(r.corpo.erro.mensagem, /STOCKLAB_DEMO=1/);
    assert.equal(s.textoDoArquivo(), antes);
    assert.equal((await s.get('/api/produtos')).corpo.length, 7);
  });
}

test('POST /api/dados/restaurar com STOCKLAB_DEMO=1 restaura (200)', async (t) => {
  const { s, r } = await restaurarComAmbiente(t, '1');
  assert.equal(r.status, 200);
  assert.equal((await s.get('/api/produtos')).corpo.length, 8);
});

test('os dados persistem: um servidor novo na mesma pasta enxerga as alterações', async (t) => {
  const s = await comServidor(t);
  await s.post('/api/produtos', produtoValido());
  const {
    criarRepositorio,
  } = require('../../server/src/repositories/dados.repository.js');
  const outro = criarRepositorio({ dir: s.dir });
  outro.carregar();
  assert.equal(outro.obterEstado().products.length, 9);
  assert.equal(fs.existsSync(path.join(s.dir, 'dados.js.tmp')), false);
});

test('criarApp só aceita demo boolean, função ou undefined', () => {
  const { criarApp } = require('../../server/app.js');
  const repositorio = { obterEstado: () => ({}) };
  for (const ok of [undefined, true, false, () => true]) {
    assert.doesNotThrow(() => criarApp({ repositorio, demo: ok }));
  }
  for (const ruim of [null, 'true', '1', 1, 0, {}, []]) {
    assert.throws(
      () => criarApp({ repositorio, demo: ruim }),
      /"demo" deve ser boolean, função ou undefined/,
      `demo=${JSON.stringify(ruim)}`,
    );
  }
});
