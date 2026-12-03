const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { iniciarServidor } = require('./ajuda.js');

async function comServidor(t) {
  const s = await iniciarServidor();
  t.after(() => s.fechar());
  return s;
}

const estadoV15 = () => ({
  products: [
    {
      id: 7,
      name: 'Produto só do navegador',
      sku: 'NAV-1',
      category: 'Acessórios',
      price: 10,
      stock: 4,
    },
  ],
  movements: [
    {
      id: 3,
      produtoId: 7,
      type: 'entrada',
      quantity: 4,
      note: 'Compra',
      date: '2026-11-10T10:00:00',
    },
  ],
  proximoIdProduto: 20,
  proximoIdMovimentacao: 30,
});

const estadoV14 = () => ({
  products: [
    {
      id: 1,
      name: 'Caneta antiga',
      sku: 'ESC-1',
      category: 'Escritório',
      price: 2,
      stock: 9,
    },
  ],
  movements: [
    {
      id: 1,
      product: 'Caneta antiga',
      type: 'saida',
      quantity: 1,
      note: '',
      date: '2026-10-01T09:00:00',
    },
    {
      id: 2,
      product: 'Sumiu',
      type: 'entrada',
      quantity: 2,
      note: '',
      date: '2026-10-02T09:00:00',
    },
  ],
});

test('POST /api/dados/importar substitui os dados pelo estado da v1.5', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/dados/importar', estadoV15());
  assert.equal(r.status, 200);
  assert.equal(r.corpo.formato, 'v15');
  assert.equal(r.corpo.produtos, 1);
  assert.equal(r.corpo.movimentacoes, 1);
  const produtos = (await s.get('/api/produtos')).corpo;
  assert.deepEqual(
    produtos.map((p) => p.name),
    ['Produto só do navegador'],
  );
  assert.equal((await s.get('/api/movimentacoes')).corpo.length, 1);
  // Os contadores vão junto: ids antigos não são reaproveitados.
  const arquivo = s.dadosDoArquivo();
  assert.equal(arquivo.proximoIdProduto, 20);
  assert.equal(arquivo.proximoIdMovimentacao, 30);
  const novo = await s.post('/api/produtos', {
    nome: 'Depois',
    sku: 'DEP-1',
    categoria: 'Acessórios',
    preco: 1,
    estoque: 1,
  });
  assert.equal(novo.corpo.id, 20);
});

test('importar guarda backup do arquivo que será substituído', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  await s.post('/api/dados/importar', estadoV15());
  const pasta = path.join(s.dir, 'backup');
  const copias = fs.readdirSync(pasta);
  assert.equal(copias.length, 1);
  assert.equal(fs.readFileSync(path.join(pasta, copias[0]), 'utf8'), antes);
});

test('importar aceita o estado da v1.4 e converte as movimentações', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/dados/importar', estadoV14());
  assert.equal(r.status, 200);
  assert.equal(r.corpo.formato, 'v14');
  assert.equal(r.corpo.produtos, 1);
  assert.equal(r.corpo.movimentacoes, 2);
  assert.equal(r.corpo.relatorio.vinculadas, 1);
  assert.equal(r.corpo.relatorio.nomeInexistente, 1);
  const hist = (await s.get('/api/movimentacoes')).corpo;
  const rotulos = hist.map((m) => m.produto).sort();
  assert.deepEqual(rotulos, ['Caneta antiga', 'Produto removido']);
});

test('importar dados inválidos é 400, com mensagem, e não altera nada', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const invalidos = [
    {},
    { products: 'x', movements: [] },
    { products: [], movements: 'x' },
    { products: [{ id: 1, name: 'A' }], movements: [] },
    { products: [], movements: [{ id: 1, produtoId: 'a' }] },
    {
      products: [
        { id: 1, name: 'A', sku: 'A' },
        { id: 1, name: 'B', sku: 'B' },
      ],
      movements: [],
    },
  ];
  for (const corpo of invalidos) {
    const r = await s.post('/api/dados/importar', corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo));
    assert.match(
      r.corpo.erro.mensagem,
      /^Dados para importar inválidos: .+ Nada foi alterado\.$/,
    );
  }
  for (const corpo of [[], null, 'texto', 5]) {
    const r = await s.chamar('POST', '/api/dados/importar', corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo));
  }
  assert.equal(s.textoDoArquivo(), antes);
  assert.equal(fs.existsSync(path.join(s.dir, 'backup')), false);
});

test('importar aceita corpo maior que 100 kb (até 5 MB)', async (t) => {
  const s = await comServidor(t);
  const dados = estadoV15();
  for (let i = 0; i < 1500; i += 1) {
    dados.products.push({
      id: 100 + i,
      name: `Produto ${i} ${'x'.repeat(50)}`,
      sku: `P-${i}`,
      category: 'Acessórios',
      price: 1,
      stock: 1,
    });
  }
  assert.ok(JSON.stringify(dados).length > 150 * 1024);
  const r = await s.post('/api/dados/importar', dados);
  assert.equal(r.status, 200);
  assert.equal(r.corpo.produtos, 1501);
  // Acima do limite de 5 MB continua sendo 413.
  const enorme = estadoV15();
  enorme.products[0].name = 'x'.repeat(6 * 1024 * 1024);
  const r2 = await s.post('/api/dados/importar', enorme);
  assert.equal(r2.status, 413);
  assert.match(r2.corpo.erro.mensagem, /limite de 5 MB/);
});

test('importar com JSON malformado é 400', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const r = await s.chamar('POST', '/api/dados/importar', '{"products": ', {
    bruto: true,
  });
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro.mensagem, 'JSON inválido na requisição.');
  assert.equal(s.textoDoArquivo(), antes);
});

test('importar não depende de STOCKLAB_DEMO e o texto do <script> fica só como dado', async (t) => {
  const anterior = process.env.STOCKLAB_DEMO;
  process.env.STOCKLAB_DEMO = '0';
  t.after(() => {
    if (anterior === undefined) delete process.env.STOCKLAB_DEMO;
    else process.env.STOCKLAB_DEMO = anterior;
  });
  const s = await comServidor(t);
  const dados = estadoV15();
  dados.products[0].name = '<script>alert(1)</script>';
  const r = await s.post('/api/dados/importar', dados);
  assert.equal(r.status, 200);
  // O arquivo recebe só JSON serializado (lido sem executar código).
  assert.equal(
    s.dadosDoArquivo().products[0].name,
    '<script>alert(1)</script>',
  );
});

test('importar valida cada produto e cada movimentação como o cadastro e lista os problemas', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const prod = (extra) => ({
    id: 1,
    name: 'Ok',
    sku: 'OK-1',
    category: 'Acessórios',
    price: 10,
    stock: 1,
    ...extra,
  });
  const casos = [
    [{ stock: 'abc' }, /quantidade inteira maior ou igual a zero/],
    [{ price: null }, /preço maior que zero/],
    [{ stock: -1 }, /quantidade inteira maior ou igual a zero/],
    [{ name: 'n'.repeat(71) }, /no máximo 70 caracteres/],
    [{ sku: '' }, /Informe o SKU/],
    [{ category: 'Outra' }, /categoria da lista/],
    [{ price: 0 }, /preço maior que zero/],
  ];
  for (const [extra, re] of casos) {
    const r = await s.post('/api/dados/importar', {
      products: [prod(extra)],
      movements: [],
    });
    assert.equal(r.status, 400, JSON.stringify(extra));
    assert.match(r.corpo.erro.mensagem, re, JSON.stringify(extra));
    assert.match(r.corpo.erro.mensagem, /Nada foi alterado\.$/);
  }
  // SKU duplicado (sem diferenciar maiúsculas) e movimentação com tipo, quantidade e data inválidos.
  let r = await s.post('/api/dados/importar', {
    products: [prod(), prod({ id: 2, sku: 'ok-1' })],
    movements: [],
  });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro.mensagem, /SKU já cadastrado/);
  r = await s.post('/api/dados/importar', {
    products: [prod()],
    movements: [
      { id: 1, produtoId: 1, type: 'troca', quantity: 0, note: '', date: 'x' },
    ],
  });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro.mensagem, /tipo inválido/);
  assert.match(
    r.corpo.erro.mensagem,
    /quantidade precisa ser um inteiro maior que zero/,
  );
  assert.equal(s.textoDoArquivo(), antes, 'nada foi alterado');
});

test('importar limita a lista de problemas mostrados', async (t) => {
  const s = await comServidor(t);
  const products = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    name: `P${i}`,
    sku: `S-${i}`,
    category: 'Acessórios',
    price: -1,
    stock: 1,
  }));
  const r = await s.post('/api/dados/importar', { products, movements: [] });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro.mensagem, /\(e mais 15 problemas\.\)/);
  assert.equal(r.corpo.erros.length, 10);
});

test('backup da v1.4 sem movimentações é reconhecido como v14', async (t) => {
  const s = await comServidor(t);
  const { movements, ...resto } = estadoV14();
  const r = await s.post('/api/dados/importar', { ...resto, movements: [] });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.formato, 'v14');
  const v15 = await s.post('/api/dados/importar', estadoV15());
  assert.equal(v15.corpo.formato, 'v15');
});

test('STOCKLAB_IMPORTACAO=0 desliga a importação (403) e não muda nada; STOCKLAB_DEMO=0 não a desliga', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const anterior = process.env.STOCKLAB_IMPORTACAO;
  const anteriorDemo = process.env.STOCKLAB_DEMO;
  t.after(() => {
    if (anterior === undefined) delete process.env.STOCKLAB_IMPORTACAO;
    else process.env.STOCKLAB_IMPORTACAO = anterior;
    if (anteriorDemo === undefined) delete process.env.STOCKLAB_DEMO;
    else process.env.STOCKLAB_DEMO = anteriorDemo;
  });
  process.env.STOCKLAB_DEMO = '0';
  const ligada = await s.post('/api/dados/importar', estadoV15());
  assert.equal(ligada.status, 200, 'STOCKLAB_DEMO=0 não desliga a importação');
  await s.post('/api/dados/importar', { products: [], movements: [] });
  process.env.STOCKLAB_IMPORTACAO = '0';
  const depois = s.textoDoArquivo();
  const r = await s.post('/api/dados/importar', estadoV15());
  assert.equal(r.status, 403);
  assert.match(r.corpo.erro.mensagem, /STOCKLAB_IMPORTACAO=0/);
  assert.equal(s.textoDoArquivo(), depois);
  assert.notEqual(antes, depois);
});

test('movimentação de produto já excluído é aceita e aparece como "Produto removido"', async (t) => {
  const s = await comServidor(t);
  const dados = estadoV15();
  dados.movements.push({
    id: 4,
    produtoId: 99, // não está entre os produtos importados
    type: 'saida',
    quantity: 2,
    note: 'Produto excluído depois',
    date: '2026-11-11T10:00:00',
  });
  const r = await s.post('/api/dados/importar', dados);
  assert.equal(r.status, 200);
  assert.equal(r.corpo.movimentacoes, 2);
  const hist = (await s.get('/api/movimentacoes')).corpo;
  assert.ok(
    hist.some((m) => m.produto === 'Produto removido' && m.produtoId === 99),
  );
});

test('o DELETE com confirmar=true também mantém as movimentações (Produto removido)', async (t) => {
  const s = await comServidor(t);
  const antes = (await s.get('/api/movimentacoes')).corpo.length;
  assert.ok(antes > 0);
  const d = await s.delete('/api/produtos/2?confirmar=true');
  assert.equal(d.status, 204);
  const hist = (await s.get('/api/movimentacoes')).corpo;
  assert.equal(hist.length, antes);
  assert.ok(hist.some((m) => m.produto === 'Produto removido'));
});

test('importar ainda recusa vínculo ausente ou não inteiro, e data, tipo ou quantidade inválidos', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const mov = (extra) => ({
    id: 1,
    produtoId: 1,
    type: 'entrada',
    quantity: 1,
    note: '',
    date: '2026-11-11T10:00:00',
    ...extra,
  });
  const produtos = estadoV15().products;
  const ruins = [
    mov({ produtoId: undefined }),
    mov({ produtoId: 1.5 }),
    mov({ produtoId: '1' }),
    mov({ produtoId: 0 }),
    mov({ date: 'ontem' }),
    mov({ date: undefined }),
    mov({ type: 'troca' }),
    mov({ quantity: 0 }),
  ];
  for (const m of ruins) {
    const r = await s.post('/api/dados/importar', {
      products: produtos,
      movements: [m],
    });
    assert.equal(r.status, 400, JSON.stringify(m));
    assert.match(r.corpo.erro.mensagem, /Nada foi alterado\.$/);
  }
  assert.equal(s.textoDoArquivo(), antes);
});
