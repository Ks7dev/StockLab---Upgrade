const { test } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor } = require('./ajuda.js');

async function comServidor(t) {
  const s = await iniciarServidor();
  t.after(() => s.fechar());
  return s;
}

test('GET /api/movimentacoes: mais recentes primeiro, com nome do produto', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/movimentacoes');
  assert.equal(r.status, 200);
  assert.deepEqual(
    r.corpo.map((m) => m.id),
    [3, 2, 1],
  );
  assert.equal(r.corpo[0].produto, 'Monitor LED 24');
  assert.equal(r.corpo[0].type, 'saida');
});

test('GET /api/movimentacoes: filtros produtoId, tipo e limite', async (t) => {
  const s = await comServidor(t);
  let r = await s.get('/api/movimentacoes?produtoId=6');
  assert.deepEqual(
    r.corpo.map((m) => m.id),
    [2],
  );
  r = await s.get('/api/movimentacoes?tipo=saida');
  assert.deepEqual(
    r.corpo.map((m) => m.id),
    [3, 1],
  );
  r = await s.get('/api/movimentacoes?limite=1');
  assert.deepEqual(
    r.corpo.map((m) => m.id),
    [3],
  );
  r = await s.get('/api/movimentacoes?produtoId=8');
  assert.deepEqual(r.corpo, []);
});

test('GET /api/movimentacoes: filtros inválidos são 400', async (t) => {
  const s = await comServidor(t);
  for (const q of [
    'produtoId=abc',
    'produtoId=0',
    'tipo=troca',
    'limite=0',
    'limite=-2',
    'limite=abc',
    'limite=5000',
    'tipo=entrada&tipo=saida',
  ]) {
    const r = await s.get(`/api/movimentacoes?${q}`);
    assert.equal(r.status, 400, q);
    assert.ok(r.corpo.erro.mensagem);
  }
});

test('POST /api/movimentacoes: entrada soma ao saldo (201)', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'entrada',
    quantidade: 10,
    observacao: '  Compra  ',
  });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.id, 4);
  assert.equal(r.corpo.produtoId, 2);
  assert.equal(r.corpo.type, 'entrada');
  assert.equal(r.corpo.quantity, 10);
  assert.equal(r.corpo.note, 'Compra');
  assert.equal(r.corpo.produto, 'Mouse sem fio Pro');
  assert.equal(r.corpo.saldoApos, 13);
  assert.ok(!Number.isNaN(Date.parse(r.corpo.date)));
  assert.equal((await s.get('/api/produtos/2')).corpo.stock, 13);
  const arquivo = s.dadosDoArquivo();
  assert.equal(arquivo.products.find((p) => p.id === 2).stock, 13);
  assert.equal(arquivo.movements.length, 4);
  assert.equal(arquivo.proximoIdMovimentacao, 5);
  assert.equal((await s.get('/api/movimentacoes')).corpo[0].id, 4);
});

test('POST /api/movimentacoes: saída reduz o saldo; observação é opcional', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/movimentacoes', {
    produtoId: 3,
    tipo: 'saida',
    quantidade: 12,
  });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.note, '');
  assert.equal(r.corpo.saldoApos, 0);
  assert.equal((await s.get('/api/produtos/3')).corpo.situacao.classe, 'zero');
});

test('POST /api/movimentacoes: saída maior que o saldo é 422 e o arquivo não muda', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const r = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'saida',
    quantidade: 4,
  });
  assert.equal(r.status, 422);
  assert.equal(r.corpo.erro.campo, 'quantidade');
  assert.equal(
    r.corpo.erro.mensagem,
    'Saída de 4 un. maior que o saldo atual (3 un.) de Mouse sem fio Pro.',
  );
  assert.equal(s.textoDoArquivo(), antes);
  assert.equal((await s.get('/api/produtos/2')).corpo.stock, 3);
  assert.equal((await s.get('/api/movimentacoes')).corpo.length, 3);
  // Saída exatamente igual ao saldo é permitida.
  const ok = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'saida',
    quantidade: 3,
  });
  assert.equal(ok.status, 201);
});

test('POST /api/movimentacoes: validações 400', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const base = { produtoId: 2, tipo: 'entrada', quantidade: 1 };
  const casos = [
    [{ ...base, produtoId: undefined }, 'produtoId'],
    [{ ...base, produtoId: '2' }, 'produtoId'],
    [{ ...base, produtoId: 0 }, 'produtoId'],
    [{ ...base, produtoId: 1.5 }, 'produtoId'],
    [{ ...base, tipo: 'troca' }, 'tipo'],
    [{ ...base, tipo: undefined }, 'tipo'],
    [{ ...base, quantidade: 0 }, 'quantidade'],
    [{ ...base, quantidade: -1 }, 'quantidade'],
    [{ ...base, quantidade: 1.5 }, 'quantidade'],
    [{ ...base, quantidade: '3' }, 'quantidade'],
    [{ ...base, quantidade: undefined }, 'quantidade'],
    [{ ...base, observacao: 123 }, 'observacao'],
    [{ ...base, observacao: 'x'.repeat(201) }, 'observacao'],
  ];
  for (const [corpo, campo] of casos) {
    const r = await s.post('/api/movimentacoes', corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo));
    assert.equal(r.corpo.erro.campo, campo, JSON.stringify(corpo));
  }
  for (const corpo of [[], 'x', null]) {
    assert.equal((await s.post('/api/movimentacoes', corpo)).status, 400);
  }
  assert.equal(s.textoDoArquivo(), antes);
});

test('POST /api/movimentacoes: observação de 200 caracteres é aceita', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'entrada',
    quantidade: 1,
    observacao: 'x'.repeat(200),
  });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.note.length, 200);
});

test('POST /api/movimentacoes: produto inexistente é 404', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/movimentacoes', {
    produtoId: 999,
    tipo: 'entrada',
    quantidade: 1,
  });
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro.campo, 'produtoId');
});

test('POST /api/movimentacoes: 10 saídas simultâneas nunca deixam o saldo negativo', async (t) => {
  const s = await comServidor(t);
  // Produto 2 tem saldo 3: só 3 das 10 saídas de 1 un. podem passar.
  const respostas = await Promise.all(
    Array.from({ length: 10 }, () =>
      s.post('/api/movimentacoes', {
        produtoId: 2,
        tipo: 'saida',
        quantidade: 1,
      }),
    ),
  );
  const status = respostas.map((r) => r.status);
  assert.equal(status.filter((x) => x === 201).length, 3);
  assert.equal(status.filter((x) => x === 422).length, 7);
  assert.equal(s.dadosDoArquivo().products.find((p) => p.id === 2).stock, 0);
});

test('GET /api/resumo: números do painel', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/resumo');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.totalProdutos, 8);
  assert.equal(r.corpo.unidades, 61);
  assert.equal(r.corpo.valorEmEstoque, 25072);
  assert.deepEqual(
    r.corpo.produtosEmAlerta.map((p) => p.id),
    [8, 5, 2, 4],
  );
  assert.equal(r.corpo.produtosEmAlerta[0].situacao.classe, 'zero');
  assert.deepEqual(
    r.corpo.ultimasMovimentacoes.map((m) => m.id),
    [3, 2, 1],
  );
  assert.equal(r.corpo.ultimasMovimentacoes[0].produto, 'Monitor LED 24');
  for (let i = 0; i < 4; i += 1) {
    await s.post('/api/movimentacoes', {
      produtoId: 1,
      tipo: 'entrada',
      quantidade: 1,
    });
  }
  const depois = await s.get('/api/resumo');
  assert.equal(depois.corpo.ultimasMovimentacoes.length, 5);
  assert.equal(depois.corpo.unidades, 65);
});

test('GET /api/movimentacoes/exportar.csv: BOM, anexo datado, filtros e erros', async (t) => {
  const s = await comServidor(t);
  const r = await s.get('/api/movimentacoes/exportar.csv');
  assert.equal(r.status, 200);
  assert.equal(
    r.resposta.headers.get('content-type'),
    'text/csv; charset=utf-8',
  );
  assert.match(
    r.resposta.headers.get('content-disposition'),
    /^attachment; filename="stocklab-movimentacoes-\d{4}-\d{2}-\d{2}\.csv"$/,
  );
  const bytes = new Uint8Array(
    await (
      await fetch(s.url + '/api/movimentacoes/exportar.csv')
    ).arrayBuffer(),
  );
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const linhas = r.texto.split('\r\n');
  assert.equal(
    linhas[0],
    '"Data";"Produto";"SKU";"Tipo";"Quantidade";"Observação"',
  );
  assert.equal(linhas.length, 4); // cabeçalho + 3 movimentações de exemplo
  const saidas = await s.get('/api/movimentacoes/exportar.csv?tipo=saida');
  for (const l of saidas.texto.split('\r\n').slice(1)) {
    assert.equal(l.split(';')[3], '"Saída"');
  }
  const todas = (await s.get('/api/movimentacoes')).corpo;
  const doProduto = todas[0].produtoId;
  const esperadas = todas.filter((m) => m.produtoId === doProduto).length;
  const porProduto = await s.get(
    `/api/movimentacoes/exportar.csv?produtoId=${doProduto}`,
  );
  assert.equal(porProduto.texto.split('\r\n').length, 1 + esperadas);
  assert.equal(
    (await s.get('/api/movimentacoes/exportar.csv?tipo=xx')).status,
    400,
  );
  assert.equal(
    (await s.get('/api/movimentacoes/exportar.csv?produtoId=abc')).status,
    400,
  );
});

test('exportar.csv de movimentações: observação com fórmula recebe apóstrofo', async (t) => {
  const s = await comServidor(t);
  const m = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'entrada',
    quantidade: 1,
    observacao: '=1+1',
  });
  assert.equal(m.status, 201);
  const r = await s.get('/api/movimentacoes/exportar.csv?produtoId=2');
  assert.match(r.texto, /;"'=1\+1"/);
});

test('POST /api/produtos/:id/ajustes: grava ajuste, atualiza o saldo e persiste (201)', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/produtos/2/ajustes', {
    novoSaldo: 10,
    motivo: '  Contagem do inventário  ',
  });
  assert.equal(r.status, 201);
  assert.match(r.resposta.headers.get('location'), /tipo=ajuste/);
  const m = r.corpo.movimentacao;
  assert.equal(m.id, 4);
  assert.equal(m.type, 'ajuste');
  assert.equal(m.quantity, 10);
  assert.equal(m.saldoAnterior, 3);
  assert.equal(m.diferenca, 7);
  assert.equal(m.note, 'Contagem do inventário');
  assert.equal(m.produto, 'Mouse sem fio Pro');
  assert.equal(r.corpo.produto.stock, 10);
  assert.equal(r.corpo.produto.movimentacoes, 2);
  const arquivo = s.dadosDoArquivo();
  assert.equal(arquivo.products.find((p) => p.id === 2).stock, 10);
  assert.equal(arquivo.movements.at(-1).type, 'ajuste');
  const lista = await s.get('/api/movimentacoes?tipo=ajuste');
  assert.deepEqual(
    lista.corpo.map((x) => x.id),
    [4],
  );
  // o segundo ajuste parte do saldo gravado (10), com diferença negativa
  const r2 = await s.post('/api/produtos/2/ajustes', {
    novoSaldo: 0,
    motivo: 'Perda',
  });
  assert.equal(r2.corpo.movimentacao.saldoAnterior, 10);
  assert.equal(r2.corpo.movimentacao.diferenca, -10);
});

test('POST /api/produtos/:id/ajustes: validação por campo (400), produto inexistente (404)', async (t) => {
  const s = await comServidor(t);
  const antes = s.textoDoArquivo();
  const casos = [
    [{ novoSaldo: -1, motivo: 'Motivo ok' }, 'novoSaldo'],
    [{ novoSaldo: 1.5, motivo: 'Motivo ok' }, 'novoSaldo'],
    [{ novoSaldo: '5', motivo: 'Motivo ok' }, 'novoSaldo'],
    [{ motivo: 'Motivo ok' }, 'novoSaldo'],
    [{ novoSaldo: 3, motivo: 'Motivo ok' }, 'novoSaldo'],
    [{ novoSaldo: 5 }, 'motivo'],
    [{ novoSaldo: 5, motivo: '   ' }, 'motivo'],
    [{ novoSaldo: 5, motivo: 'ab' }, 'motivo'],
    [{ novoSaldo: 5, motivo: 'a'.repeat(201) }, 'motivo'],
  ];
  for (const [corpo, campo] of casos) {
    const r = await s.post('/api/produtos/2/ajustes', corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo));
    assert.equal(r.corpo.erro.campo, campo, JSON.stringify(corpo));
  }
  const igual = await s.post('/api/produtos/2/ajustes', {
    novoSaldo: 3,
    motivo: 'Motivo ok',
  });
  assert.equal(
    igual.corpo.erro.mensagem,
    'O saldo informado é igual ao atual; nada a ajustar.',
  );
  const ok = { novoSaldo: 1, motivo: 'Motivo ok' };
  assert.equal((await s.post('/api/produtos/999/ajustes', ok)).status, 404);
  assert.equal((await s.post('/api/produtos/abc/ajustes', ok)).status, 400);
  assert.equal(s.textoDoArquivo(), antes);
});

test('POST /api/movimentacoes com tipo ajuste é 400 e aponta o endpoint novo', async (t) => {
  const s = await comServidor(t);
  const r = await s.post('/api/movimentacoes', {
    produtoId: 2,
    tipo: 'ajuste',
    quantidade: 5,
  });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro.mensagem, /POST \/api\/produtos\/:id\/ajustes/);
  assert.equal((await s.get('/api/produtos/2')).corpo.stock, 3);
});

test('DELETE de produto com ajuste exige confirmação (o ajuste conta como movimentação)', async (t) => {
  const s = await comServidor(t);
  await s.post('/api/produtos/2/ajustes', { novoSaldo: 7, motivo: 'Contagem' });
  const r = await s.delete('/api/produtos/2');
  assert.equal(r.status, 409);
  assert.match(r.corpo.erro.mensagem, /2 movimentações/);
});
