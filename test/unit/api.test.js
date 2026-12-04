const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ErroApi, criarCliente } = require('../../api.js');

// fetch falso: devolve o que o teste mandar e guarda as chamadas.
function falso(resposta) {
  const chamadas = [];
  const fetchFn = async (url, init) => {
    chamadas.push({ url, init });
    if (resposta instanceof Error) throw resposta;
    return resposta;
  };
  return { cliente: criarCliente({ fetchFn }), chamadas };
}
const resp = (status, corpo, bruto) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () =>
    bruto !== undefined
      ? bruto
      : corpo === undefined
        ? ''
        : JSON.stringify(corpo),
});

test('apiListarProdutos faz GET /api/produtos e devolve o JSON', async () => {
  const { cliente, chamadas } = falso(resp(200, [{ id: 1 }]));
  assert.deepEqual(await cliente.apiListarProdutos(), [{ id: 1 }]);
  assert.equal(chamadas[0].url, '/api/produtos');
  assert.equal(chamadas[0].init.method, 'GET');
  assert.equal(chamadas[0].init.body, undefined);
});

test('apiSalvarProduto: sem id é POST; com id é PUT, ambos com corpo JSON', async () => {
  const dados = { nome: 'A', sku: 'A-1' };
  let f = falso(resp(201, { id: 9 }));
  await f.cliente.apiSalvarProduto(null, dados);
  assert.equal(f.chamadas[0].url, '/api/produtos');
  assert.equal(f.chamadas[0].init.method, 'POST');
  assert.equal(f.chamadas[0].init.body, JSON.stringify(dados));
  assert.equal(f.chamadas[0].init.headers['Content-Type'], 'application/json');
  f = falso(resp(200, { id: 3 }));
  await f.cliente.apiSalvarProduto(3, dados);
  assert.equal(f.chamadas[0].url, '/api/produtos/3');
  assert.equal(f.chamadas[0].init.method, 'PUT');
});

test('apiExcluirProduto: DELETE, com ?confirmar=true só quando pedido; 204 vira null', async () => {
  let f = falso(resp(204));
  assert.equal(await f.cliente.apiExcluirProduto(4), null);
  assert.equal(f.chamadas[0].url, '/api/produtos/4');
  assert.equal(f.chamadas[0].init.method, 'DELETE');
  f = falso(resp(204));
  await f.cliente.apiExcluirProduto(4, { confirmar: true });
  assert.equal(f.chamadas[0].url, '/api/produtos/4?confirmar=true');
});

test('movimentações, resumo, restaurar e importar usam as rotas certas', async () => {
  const casos = [
    [(c) => c.apiListarMovimentacoes(), 'GET', '/api/movimentacoes'],
    [
      (c) => c.apiRegistrarMovimentacao({ produtoId: 1 }),
      'POST',
      '/api/movimentacoes',
    ],
    [
      (c) => c.apiRegistrarAjuste(7, { novoSaldo: 10, motivo: 'Contagem' }),
      'POST',
      '/api/produtos/7/ajustes',
    ],
    [(c) => c.apiObterResumo(), 'GET', '/api/resumo'],
    [(c) => c.apiRestaurarDados(), 'POST', '/api/dados/restaurar'],
    [
      (c) => c.apiImportarDados({ products: [] }),
      'POST',
      '/api/dados/importar',
    ],
  ];
  for (const [chamar, metodo, url] of casos) {
    const f = falso(resp(200, {}));
    await chamar(f.cliente);
    assert.equal(f.chamadas[0].init.method, metodo, url);
    assert.equal(f.chamadas[0].url, url);
  }
});

test('erro da API { erro: { mensagem, campo } } vira ErroApi com status, mensagem e campo', async () => {
  const corpo = {
    erro: { mensagem: 'SKU já cadastrado.', campo: 'sku' },
    erros: [{ campo: 'sku', mensagem: 'SKU já cadastrado.' }],
  };
  const { cliente } = falso(resp(409, corpo));
  await assert.rejects(cliente.apiSalvarProduto(null, {}), (e) => {
    assert.ok(e instanceof ErroApi);
    assert.equal(e.status, 409);
    assert.equal(e.mensagem, 'SKU já cadastrado.');
    assert.equal(e.message, 'SKU já cadastrado.');
    assert.equal(e.campo, 'sku');
    assert.deepEqual(e.erros, corpo.erros);
    assert.equal(e.indisponivel, false);
    return true;
  });
});

test('erro sem campo tem campo null', async () => {
  const { cliente } = falso(
    resp(500, { erro: { mensagem: 'Erro interno do servidor.', campo: null } }),
  );
  await assert.rejects(cliente.apiListarProdutos(), (e) => {
    assert.equal(e.status, 500);
    assert.equal(e.campo, null);
    assert.equal(e.indisponivel, false);
    return true;
  });
});

test('falha de rede vira "Servidor indisponível"', async () => {
  const { cliente } = falso(new TypeError('Failed to fetch'));
  await assert.rejects(cliente.apiListarProdutos(), (e) => {
    assert.ok(e instanceof ErroApi);
    assert.equal(e.status, 0);
    assert.equal(e.mensagem, 'Servidor indisponível');
    assert.equal(e.indisponivel, true);
    return true;
  });
});

test('resposta fora do formato da API: 502/503/504 é indisponível; o resto é inesperado', async () => {
  for (const status of [502, 503, 504]) {
    const { cliente } = falso(
      resp(status, undefined, '<html>Bad gateway</html>'),
    );
    await assert.rejects(cliente.apiListarProdutos(), (e) => {
      assert.equal(e.mensagem, 'Servidor indisponível');
      assert.equal(e.indisponivel, true);
      return true;
    });
  }
  let f = falso(resp(404, undefined, '<html>Not found</html>'));
  await assert.rejects(f.cliente.apiListarProdutos(), (e) => {
    assert.equal(e.mensagem, 'Resposta inesperada do servidor.');
    assert.equal(e.indisponivel, false);
    assert.equal(e.status, 404);
    return true;
  });
  // 200 que não é JSON (outro servidor na mesma porta).
  f = falso(resp(200, undefined, '<html>oi</html>'));
  await assert.rejects(f.cliente.apiListarProdutos(), (e) => {
    assert.equal(e.mensagem, 'Resposta inesperada do servidor.');
    return true;
  });
});
