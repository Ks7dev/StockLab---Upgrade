const { test } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, produtoValido } = require('./ajuda.js');

async function comServidor(t) {
  const s = await iniciarServidor();
  t.after(() => s.fechar());
  return s;
}

test('GET /api/categorias devolve a lista de CATEGORIAS', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/categorias');
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, ['Informática', 'Escritório', 'Acessórios']);
});

test('GET /api/produtos lista com situacao e movimentacoes', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/produtos');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.length, 8);
  const mouse = r.corpo.find((p) => p.id === 2);
  assert.equal(mouse.name, 'Mouse sem fio Pro');
  assert.deepEqual(mouse.situacao, { rotulo: 'Estoque baixo', classe: 'low' });
  assert.equal(mouse.movimentacoes, 1);
  const webcam = r.corpo.find((p) => p.id === 8);
  assert.equal(webcam.situacao.classe, 'zero');
  assert.equal(webcam.movimentacoes, 0);
});

test('GET /api/produtos filtra por busca e categoria', async (t) => {
  const s = await comServidor(t);
  let r = await s.get('/api/produtos?busca=Mouse');
  assert.deepEqual(
    r.corpo.map((p) => p.id),
    [2],
  );
  r = await s.get('/api/produtos?busca=ACE-20');
  assert.deepEqual(
    r.corpo.map((p) => p.id),
    [2, 3, 7],
  );
  r = await s.get(
    `/api/produtos?categoria=${encodeURIComponent('Escritório')}`,
  );
  assert.deepEqual(
    r.corpo.map((p) => p.id),
    [4, 6],
  );
  r = await s.get('/api/produtos?busca=nada-assim');
  assert.deepEqual(r.corpo, []);
});

test('GET /api/produtos?busca= ignora maiúsculas, acentos e espaços; busca na categoria (cartão 23)', async (t) => {
  const s = await comServidor(t);
  const ids = async (busca) =>
    (await s.get(`/api/produtos?busca=${encodeURIComponent(busca)}`)).corpo.map(
      (p) => p.id,
    );
  assert.deepEqual(await ids('MOUSE'), [2]);
  assert.deepEqual(await ids(' Mouse '), [2]);
  assert.deepEqual(await ids('ace-202'), [2]);
  assert.deepEqual(await ids('compácto'), [3]);
  assert.deepEqual(await ids('escritorio'), [4, 6]);
  assert.deepEqual(await ids('ESCRITÓRIO'), [4, 6]);
});

test('exportar.csv?busca= traz os mesmos itens da lista (cartão 23, R25)', async (t) => {
  const s = await comServidor(t);
  for (const busca of ['MOUSE', 'escritorio', ' compácto ', 'ace-20']) {
    const q = encodeURIComponent(busca);
    const lista = (await s.get(`/api/produtos?busca=${q}`)).corpo;
    const csv = await s.get(`/api/produtos/exportar.csv?busca=${q}`);
    const linhas = csv.texto.split('\r\n').slice(1);
    assert.equal(linhas.length, lista.length, busca);
    assert.deepEqual(
      linhas.map((l) => l.split(';')[0]),
      lista.map((p) => `"${p.sku}"`),
      busca,
    );
  }
});

test('GET /api/produtos/:id: 200, 404 e 400', async (t) => {
  const s = await comServidor(t);
  let r = await s.get('/api/produtos/1');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.sku, 'INF-101');
  assert.equal(r.corpo.situacao.classe, 'good');
  r = await s.get('/api/produtos/999');
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro.mensagem, 'Produto não encontrado.');
  for (const id of [
    'abc',
    '0',
    '-1',
    '1.5',
    '01',
    '1e3',
    '99999999999999999999',
  ]) {
    r = await s.get(`/api/produtos/${id}`);
    assert.equal(r.status, 400, `id ${id}`);
    assert.equal(r.corpo.erro.campo, 'id');
  }
});

test('POST /api/produtos cria (201, Location) e grava no arquivo', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/produtos', produtoValido({ sku: ' ace-300 ' }));
  assert.equal(r.status, 201);
  assert.equal(r.corpo.id, 9);
  assert.equal(r.corpo.sku, 'ACE-300');
  assert.equal(r.corpo.stock, 10);
  assert.equal(r.corpo.movimentacoes, 0);
  assert.equal(r.resposta.headers.get('location'), '/api/produtos/9');
  const arquivo = s.dadosDoArquivo();
  assert.equal(arquivo.products.length, 9);
  assert.equal(arquivo.proximoIdProduto, 10);
  assert.equal((await s.get('/api/produtos/9')).status, 200);
});

test('POST /api/produtos: validação 400 com primeiro erro e lista completa', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const r = await s.post('/api/produtos', {
    nome: '  ',
    sku: '',
    categoria: 'Outra',
    preco: -1,
    estoque: -3,
  });
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro.campo, 'nome');
  assert.equal(r.corpo.erro.mensagem, 'Informe o nome do produto.');
  assert.deepEqual(
    r.corpo.erros.map((e) => e.campo),
    ['nome', 'sku', 'categoria', 'preco', 'estoque'],
  );
  assert.equal(s.textoDoArquivo(), antes);
});

test('POST /api/produtos: corpo que não é objeto é 400', async (t) => {
  const s = await comServidor(t);
  for (const corpo of [[], 'texto', 5, null]) {
    const r = await s.post('/api/produtos', corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo));
  }
  // Sem Content-Type JSON o corpo nem é lido.
  const sem = await fetch(s.url + '/api/produtos', {
    method: 'POST',
    body: 'nome=x',
  });
  assert.equal(sem.status, 400);
});

test('POST /api/produtos: SKU duplicado é 409 (ignora caixa e espaços)', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const r = await s.post('/api/produtos', produtoValido({ sku: ' inf-101 ' }));
  assert.equal(r.status, 409);
  assert.equal(r.corpo.erro.campo, 'sku');
  assert.equal(r.corpo.erro.mensagem, 'SKU já cadastrado.');
  assert.equal(s.textoDoArquivo(), antes);
});

test('POST /api/produtos: SKU duplicado junto de outro erro é 400', async (t) => {
  const s = await comServidor(t);
  const r = await s.post(
    '/api/produtos',
    produtoValido({ sku: 'INF-101', nome: '' }),
  );
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erros.length, 2);
});

test('PUT /api/produtos/:id atualiza nome, SKU, categoria e preço', async (t) => {
  const s = await comServidor(t);
  const r = await s.put('/api/produtos/2', {
    nome: 'Mouse Pro 2',
    sku: 'ace-299',
    categoria: 'Informática',
    preco: 99.5,
  });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.name, 'Mouse Pro 2');
  assert.equal(r.corpo.sku, 'ACE-299');
  assert.equal(r.corpo.category, 'Informática');
  assert.equal(r.corpo.price, 99.5);
  assert.equal(r.corpo.stock, 3);
  const gravado = s.dadosDoArquivo().products.find((p) => p.id === 2);
  assert.equal(gravado.price, 99.5);
});

test('PUT /api/produtos/:id: estoque diferente do atual é 400; igual é aceito; stock é ignorado', async (t) => {
  const s = await comServidor(t);
  const corpo = {
    nome: 'Mouse sem fio Pro',
    sku: 'ACE-202',
    categoria: 'Acessórios',
    preco: 89.9,
  };
  let r = await s.put('/api/produtos/2', { ...corpo, estoque: 500 });
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro.campo, 'estoque');
  assert.equal(
    r.corpo.erro.mensagem,
    'O estoque não é alterado na edição. Use POST /api/produtos/:id/ajustes.',
  );
  r = await s.put('/api/produtos/2', { ...corpo, estoque: 'x' });
  assert.equal(r.status, 400);
  r = await s.put('/api/produtos/2', { ...corpo, estoque: 3 });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.stock, 3);
  r = await s.put('/api/produtos/2', { ...corpo, stock: 500 });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.stock, 3);
  assert.equal(s.dadosDoArquivo().products.find((p) => p.id === 2).stock, 3);
});

test('PUT /api/produtos/:id: manter o próprio SKU é permitido; SKU de outro é 409', async (t) => {
  const s = await comServidor(t);
  const base = {
    nome: 'Mouse',
    categoria: 'Acessórios',
    preco: 10,
  };
  let r = await s.put('/api/produtos/2', { ...base, sku: 'ACE-202' });
  assert.equal(r.status, 200);
  const antes = s.textoDoArquivo();
  r = await s.put('/api/produtos/2', { ...base, sku: 'INF-101' });
  assert.equal(r.status, 409);
  assert.equal(r.corpo.erro.campo, 'sku');
  assert.equal(s.textoDoArquivo(), antes);
});

test('PUT /api/produtos/:id: 400, 404 e id inválido', async (t) => {
  const s = await comServidor(t);
  const ok = { nome: 'A', sku: 'Z-1', categoria: 'Escritório', preco: 1 };
  let r = await s.put('/api/produtos/2', { ...ok, preco: 'caro' });
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro.campo, 'preco');
  r = await s.put('/api/produtos/999', ok);
  assert.equal(r.status, 404);
  r = await s.put('/api/produtos/abc', ok);
  assert.equal(r.status, 400);
  r = await s.put('/api/produtos/2', [1]);
  assert.equal(r.status, 400);
});

test('DELETE: sem movimentações exclui direto (204)', async (t) => {
  const s = await comServidor(t);
  const r = await s.delete('/api/produtos/8');
  assert.equal(r.status, 204);
  assert.equal(r.texto, '');
  assert.equal((await s.get('/api/produtos/8')).status, 404);
  assert.equal(s.dadosDoArquivo().products.length, 7);
});

test('DELETE: com movimentações é 409 sem confirmar e 204 com confirmar=true', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  let r = await s.delete('/api/produtos/2');
  assert.equal(r.status, 409);
  assert.equal(r.corpo.erro.campo, 'confirmar');
  assert.match(r.corpo.erro.mensagem, /tem 1 movimentação/);
  r = await s.delete('/api/produtos/2?confirmar=false');
  assert.equal(r.status, 409);
  assert.equal(s.textoDoArquivo(), antes);
  assert.equal((await s.get('/api/produtos/2')).status, 200);

  r = await s.delete('/api/produtos/2?confirmar=true');
  assert.equal(r.status, 204);
  assert.equal((await s.get('/api/produtos/2')).status, 404);
  // O histórico é mantido e mostra "Produto removido".
  const hist = await s.get('/api/movimentacoes?produtoId=2');
  assert.equal(hist.corpo.length, 1);
  assert.equal(hist.corpo[0].produto, 'Produto removido');
});

test('DELETE: 404 e id inválido', async (t) => {
  const s = await comServidor(t);
  assert.equal((await s.delete('/api/produtos/999')).status, 404);
  assert.equal((await s.delete('/api/produtos/x')).status, 400);
});

test('GET /api/produtos/exportar.csv: CSV pt-BR com BOM, anexo datado e filtros', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/produtos/exportar.csv');
  assert.equal(r.status, 200);
  assert.equal(
    r.resposta.headers.get('content-type'),
    'text/csv; charset=utf-8',
  );
  assert.match(
    r.resposta.headers.get('content-disposition'),
    /^attachment; filename="stocklab-produtos-\d{4}-\d{2}-\d{2}\.csv"$/,
  );
  // fetch().text() remove o BOM: confere os bytes.
  const bytes = new Uint8Array(
    await (await fetch(s.url + '/api/produtos/exportar.csv')).arrayBuffer(),
  );
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.ok(
    r.texto.startsWith(
      '"SKU";"Nome";"Categoria";"Preço unitário (R$)";"Estoque";"Valor total (R$)";"Situação"',
    ),
  );
  assert.equal(r.texto.split('\r\n').length, 9); // cabeçalho + 8 produtos
  const filtrado = await s.get('/api/produtos/exportar.csv?busca=Mouse');
  assert.equal(filtrado.texto.split('\r\n').length, 2);
  assert.equal(
    filtrado.texto.split('\r\n')[1],
    '"ACE-202";"Mouse sem fio Pro";"Acessórios";"89,90";"3";"269,70";"Estoque baixo"',
  );
});

test('exportar.csv de produtos: nome com fórmula recebe apóstrofo', async (t) => {
  const s = await comServidor(t);
  const c = await s.post(
    '/api/produtos',
    produtoValido({ nome: '=SOMA(1;1)', sku: 'ZZ-1' }),
  );
  assert.equal(c.status, 201);
  const r = await s.get('/api/produtos/exportar.csv?busca=ZZ-1');
  assert.equal(r.status, 200);
  assert.match(r.texto, /;"'=SOMA\(1;1\)";/);
  assert.ok(!r.texto.includes(';"=SOMA'));
});

// ---- Cartão 11: estoque mínimo ----

const HOJE_FIXO = () => new Date('2026-12-01T12:00:00Z');

test('GET /api/produtos/:id/estoque-minimo: padrão para produto sem histórico', async (t) => {
  const s = await iniciarServidor({ agora: HOJE_FIXO });
  t.after(() => s.fechar());
  const r = await s.get('/api/produtos/3/estoque-minimo');
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, {
    produtoId: 3,
    estoqueMinimo: 5,
    origem: 'padrao',
    consumoMedioDiario: 0,
    dias: 30,
    prazoReposicaoDias: 7,
    estoqueSeguranca: 0,
    situacao: { rotulo: 'Disponível', classe: 'good' },
  });
});

test('GET /api/produtos/:id/estoque-minimo: calculado pelas saídas e usado na situação', async (t) => {
  const s = await iniciarServidor({ agora: HOJE_FIXO });
  t.after(() => s.fechar());
  // Mouse (id 2): 1ª movimentação em 2026-11-18 (13 dias); 2 un. de saída no exemplo.
  let r = await s.get('/api/produtos/2/estoque-minimo');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.origem, 'calculado');
  assert.equal(r.corpo.dias, 30);
  assert.equal(r.corpo.consumoMedioDiario, 2 / 30);
  assert.equal(r.corpo.estoqueSeguranca, 1);
  assert.equal(r.corpo.estoqueMinimo, 2); // ceil(2/30 x 7 + 1)
  // saldo 3 > mínimo 2: Disponível (pela regra antiga seria "Estoque baixo")
  assert.deepEqual(r.corpo.situacao, { rotulo: 'Disponível', classe: 'good' });
  r = await s.get('/api/produtos/2');
  assert.equal(r.corpo.situacao.classe, 'good');
  // Monitor (id 5): saldo 2 <= mínimo 2
  r = await s.get('/api/produtos/5');
  assert.equal(r.corpo.situacao.classe, 'low');
  r = await s.get('/api/resumo');
  assert.deepEqual(
    r.corpo.produtosEmAlerta.map((p) => p.id),
    [8, 5, 4],
  );
});

test('GET /api/produtos/:id/estoque-minimo: 400 e 404', async (t) => {
  const s = await iniciarServidor({ agora: HOJE_FIXO });
  t.after(() => s.fechar());
  let r = await s.get('/api/produtos/abc/estoque-minimo');
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro.campo, 'id');
  r = await s.get('/api/produtos/0/estoque-minimo');
  assert.equal(r.status, 400);
  r = await s.get('/api/produtos/999/estoque-minimo');
  assert.equal(r.status, 404);
});

test('POST/PUT /api/produtos aceitam os campos do estoque mínimo e validam', async (t) => {
  const s = await iniciarServidor({ agora: HOJE_FIXO });
  t.after(() => s.fechar());
  let r = await s.post(
    '/api/produtos',
    produtoValido({
      prazoReposicaoDias: 14,
      estoqueSeguranca: 4,
      estoqueMinimoManual: 12,
    }),
  );
  assert.equal(r.status, 201);
  assert.equal(r.corpo.prazoReposicaoDias, 14);
  assert.equal(r.corpo.estoqueMinimoManual, 12);
  // estoque 10 <= mínimo manual 12
  assert.equal(r.corpo.situacao.classe, 'low');
  const id = r.corpo.id;
  r = await s.get(`/api/produtos/${id}/estoque-minimo`);
  assert.equal(r.corpo.origem, 'manual');
  assert.equal(r.corpo.estoqueMinimo, 12);
  assert.equal(r.corpo.prazoReposicaoDias, 14);
  assert.equal(r.corpo.estoqueSeguranca, 4);

  // PUT sem os campos mantém; com null apaga; com valor troca
  const base = {
    nome: 'Cabo HDMI 2m',
    sku: 'ACE-300',
    categoria: 'Acessórios',
    preco: 39.9,
  };
  r = await s.put(`/api/produtos/${id}`, base);
  assert.equal(r.status, 200);
  assert.equal(r.corpo.estoqueMinimoManual, 12);
  r = await s.put(`/api/produtos/${id}`, { ...base, estoqueMinimoManual: 3 });
  assert.equal(r.corpo.estoqueMinimoManual, 3);
  assert.equal(r.corpo.situacao.classe, 'good');
  r = await s.put(`/api/produtos/${id}`, {
    ...base,
    estoqueMinimoManual: null,
  });
  assert.equal('estoqueMinimoManual' in r.corpo, false);
  assert.equal(r.corpo.prazoReposicaoDias, 14);

  for (const [campo, valor] of [
    ['prazoReposicaoDias', 0],
    ['prazoReposicaoDias', 400],
    ['estoqueSeguranca', -1],
    ['estoqueMinimoManual', 1.5],
  ]) {
    r = await s.post(
      '/api/produtos',
      produtoValido({ sku: 'NOVO-1', [campo]: valor }),
    );
    assert.equal(r.status, 400, `${campo}=${valor}`);
    assert.equal(r.corpo.erro.campo, campo);
    r = await s.put(`/api/produtos/${id}`, { ...base, [campo]: valor });
    assert.equal(r.status, 400, `PUT ${campo}=${valor}`);
  }
});

test('integração 11 + 24 + 22: Situação do CSV e do ajuste seguem o estoque mínimo da lista', async (t) => {
  const s = await comServidor(t);
  // Mínimo manual alto deixa o produto 2 em alerta pela regra do cartão 11.
  const ed = await s.put('/api/produtos/2', {
    ...(await s.get('/api/produtos/2')).corpo,
    nome: 'Mouse sem fio Pro',
    sku: 'ACE-202',
    categoria: 'Acessórios',
    preco: (await s.get('/api/produtos/2')).corpo.price,
    estoqueMinimoManual: 50,
  });
  assert.equal(ed.status, 200);
  const lista = (await s.get('/api/produtos')).corpo;
  const csv = (await s.get('/api/produtos/exportar.csv')).texto;
  for (const p of lista) {
    const linha = csv.split('\r\n').find((l) => l.startsWith(`"${p.sku}";`));
    assert.ok(linha, p.sku);
    assert.equal(linha.split(';').at(-1), `"${p.situacao.rotulo}"`, p.sku);
  }
  const ajuste = await s.post('/api/produtos/2/ajustes', {
    novoSaldo: 40,
    motivo: 'Contagem do inventário',
  });
  assert.equal(ajuste.status, 201);
  const depois = (await s.get('/api/produtos/2')).corpo;
  assert.deepStrictEqual(ajuste.corpo.produto.situacao, depois.situacao);
  assert.equal(depois.situacao.rotulo, 'Estoque baixo'); // 40 <= 50
});
