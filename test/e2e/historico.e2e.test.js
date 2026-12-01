'use strict';
// Issue #5: histórico vinculado ao produto pelo id, migração v14 -> v15 e dados corrompidos.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';
const KEY_V14 = 'stocklab.demo.v14';
const KEY_CORROMPIDO = 'stocklab.demo.v15.corrompido';
const AVISO_CORROMPIDO =
  'Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo.';
const AVISO_V14_ILEGIVEL =
  'Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo.';
const AVISO_MIGRADO =
  'Os dados da versão 1.4 foram atualizados para a versão 1.5.';
const AVISO_MIGRADO_2 = `${AVISO_MIGRADO} Movimentações sem produto correspondente: 2. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado".`;
const AVISO_1 =
  'Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".';
const FALHA_GRAVAR = 'O navegador não conseguiu salvar os dados localmente.';

let browser;
before(async () => {
  browser = await h.iniciarNavegador();
});
after(async () => {
  await browser?.close();
});

// ---------- dados (copiados de app.js e de test/unit/regras.test.js) ----------
const PRODUTOS_EXEMPLO = [
  {
    id: 1,
    name: 'Notebook Slim 14',
    sku: 'INF-101',
    category: 'Informática',
    price: 2899.9,
    stock: 7,
  },
  {
    id: 2,
    name: 'Mouse sem fio Pro',
    sku: 'ACE-202',
    category: 'Acessórios',
    price: 89.9,
    stock: 3,
  },
  {
    id: 3,
    name: 'Teclado compacto',
    sku: 'ACE-203',
    category: 'Acessórios',
    price: 159.9,
    stock: 12,
  },
  {
    id: 4,
    name: 'Caderno executivo A5',
    sku: 'ESC-104',
    category: 'Escritório',
    price: 27.5,
    stock: 4,
  },
  {
    id: 5,
    name: 'Monitor LED 24',
    sku: 'INF-105',
    category: 'Informática',
    price: 829.0,
    stock: 2,
  },
  {
    id: 6,
    name: 'Caneta gel azul',
    sku: 'ESC-106',
    category: 'Escritório',
    price: 7.9,
    stock: 28,
  },
  {
    id: 7,
    name: 'Hub USB-C',
    sku: 'ACE-207',
    category: 'Acessórios',
    price: 119.0,
    stock: 5,
  },
  {
    id: 8,
    name: 'Webcam Full HD',
    sku: 'INF-108',
    category: 'Informática',
    price: 249.0,
    stock: 0,
  },
];
const MOV_V14 = (id, product, type, quantity, note, date) => ({
  id,
  product,
  type,
  quantity,
  note,
  date,
});
const V14_EXEMPLO = {
  products: PRODUTOS_EXEMPLO,
  movements: [
    MOV_V14(
      1,
      'Mouse sem fio Pro',
      'saida',
      2,
      'Venda balcão',
      '2026-11-18T10:05:00',
    ),
    MOV_V14(
      2,
      'Caneta gel azul',
      'entrada',
      12,
      'Reposição',
      '2026-11-18T11:20:00',
    ),
    MOV_V14(
      3,
      'Monitor LED 24',
      'saida',
      1,
      'Pedido 387',
      '2026-11-19T14:40:00',
    ),
  ],
};
const V15_EXEMPLO = {
  products: PRODUTOS_EXEMPLO,
  movements: [
    {
      id: 1,
      produtoId: 2,
      type: 'saida',
      quantity: 2,
      note: 'Venda balcão',
      date: '2026-11-18T10:05:00',
    },
    {
      id: 2,
      produtoId: 6,
      type: 'entrada',
      quantity: 12,
      note: 'Reposição',
      date: '2026-11-18T11:20:00',
    },
    {
      id: 3,
      produtoId: 5,
      type: 'saida',
      quantity: 1,
      note: 'Pedido 387',
      date: '2026-11-19T14:40:00',
    },
  ],
  proximoIdProduto: 9,
  proximoIdMovimentacao: 4,
};
const prod = (id, name) => ({
  id,
  name,
  sku: `SKU-${id}`,
  category: 'Informática',
  price: 10,
  stock: 1,
});
const V14_CASOS = {
  products: [
    prod(1, 'Notebook Slim 14'),
    prod(2, 'Mouse sem fio Pro'),
    prod(5, 'Monitor LED 24'),
    prod(9, 'Cabo HDMI'),
    prod(10, 'Cabo HDMI'),
  ],
  movements: [
    MOV_V14(
      1,
      'Mouse sem fio Pro',
      'saida',
      2,
      'Venda balcão',
      '2026-11-18T10:05:00',
    ),
    MOV_V14(
      2,
      'Caneta gel azul',
      'entrada',
      12,
      'Reposição',
      '2026-11-18T11:20:00',
    ),
    MOV_V14(
      3,
      'Monitor LED 24',
      'saida',
      1,
      'Pedido 387',
      '2026-11-19T14:40:00',
    ),
    MOV_V14(4, 'Cabo HDMI', 'entrada', 3, '', '2026-11-20T09:00:00.000Z'),
    MOV_V14(
      7,
      'Notebook Slim 14',
      'entrada',
      1,
      '',
      '2026-11-21T09:00:00.000Z',
    ),
  ],
};
const V15_CASOS_ESPERADO = {
  products: V14_CASOS.products,
  movements: [
    {
      id: 1,
      produtoId: 2,
      type: 'saida',
      quantity: 2,
      note: 'Venda balcão',
      date: '2026-11-18T10:05:00',
    },
    {
      id: 2,
      produtoId: null,
      produtoNome: 'Caneta gel azul',
      semVinculo: 'nome-inexistente',
      type: 'entrada',
      quantity: 12,
      note: 'Reposição',
      date: '2026-11-18T11:20:00',
    },
    {
      id: 3,
      produtoId: 5,
      type: 'saida',
      quantity: 1,
      note: 'Pedido 387',
      date: '2026-11-19T14:40:00',
    },
    {
      id: 4,
      produtoId: null,
      produtoNome: 'Cabo HDMI',
      semVinculo: 'nome-repetido',
      type: 'entrada',
      quantity: 3,
      note: '',
      date: '2026-11-20T09:00:00.000Z',
    },
    {
      id: 7,
      produtoId: 1,
      type: 'entrada',
      quantity: 1,
      note: '',
      date: '2026-11-21T09:00:00.000Z',
    },
  ],
  proximoIdProduto: 11,
  proximoIdMovimentacao: 8,
};
// Histórico esperado de V14_CASOS, da linha mais nova para a mais antiga.
const LINHAS_CASOS = [
  { nome: 'Notebook Slim 14', chip: null, detalhe: null },
  {
    nome: null,
    chip: 'Produto não identificado',
    detalhe: 'nome registrado: Cabo HDMI',
  },
  { nome: 'Monitor LED 24', chip: null, detalhe: null },
  {
    nome: null,
    chip: 'Produto removido',
    detalhe: 'nome registrado: Caneta gel azul',
  },
  { nome: 'Mouse sem fio Pro', chip: null, detalhe: null },
];

// ---------- helpers locais ----------
async function comApp(fn, opts) {
  const app = await h.abrirApp(browser, opts);
  try {
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}
const bruto = (page, k) =>
  page.evaluate((chave) => localStorage.getItem(chave), k);
const gravado = async (page) => JSON.parse(await bruto(page, KEY));
const semear = (page, k, texto) =>
  page.evaluate(([chave, v]) => localStorage.setItem(chave, v), [k, texto]);
const semearJson = (page, k, obj) => semear(page, k, JSON.stringify(obj));
const aviso = (page) =>
  page.locator('#storage-alert').evaluate((el) => ({
    visivel: !el.hidden && el.getClientRects().length > 0,
    texto: el.textContent,
  }));
const irPara = (page, aba) => page.click(`.nav-link[data-tab="${aba}"]`);
const irParaProdutos = (page) => irPara(page, 'produtos');
const irParaHistorico = (page) => irPara(page, 'movimentacoes');
const celulasProduto = async (page) => {
  await irParaHistorico(page);
  return page
    .locator('#movement-table tr')
    .evaluateAll((trs) =>
      trs.map((tr) => tr.querySelectorAll('td')[1]?.textContent ?? ''),
    );
};
const linhasProduto = async (page) => {
  await irParaHistorico(page);
  return page.locator('#movement-table tr').evaluateAll((trs) =>
    trs.map((tr) => {
      const td = tr.querySelectorAll('td')[1];
      const t = (s) => td.querySelector(s)?.textContent ?? null;
      return {
        nome: t('strong'),
        chip: t('.state-badge.neutral'),
        detalhe: t('.removed-detail'),
      };
    }),
  );
};
const linhaDaNota = (page, nota) =>
  page.locator('#movement-table tr', { hasText: nota }).first();
const qtdLinhas = async (page) => {
  await irParaHistorico(page);
  return page.locator('#movement-table tr').count();
};
const metricaProdutos = (page) => h.texto(page, '#metric-products');
async function reabrir(page) {
  await page.reload();
}
// Abre um contexto novo, semeia uma chave com texto cru e recarrega.
async function abrirSemeado(sementes, opts) {
  const app = await h.abrirApp(browser, opts);
  for (const [k, texto] of sementes) await semear(app.page, k, texto);
  await app.page.reload();
  return app;
}
async function cadastrar(page, { nome, sku, preco = '10', qtd = '5' }) {
  await irParaProdutos(page);
  await page.click('#add-btn');
  await page.fill('#input-name', nome);
  await page.fill('#input-sku', sku);
  await page.fill('#input-price', preco);
  await page.fill('#input-stock', qtd);
  await page.click('#product-save-btn');
  await page.waitForSelector('#product-dialog:not([open])', {
    state: 'attached',
  });
}
async function renomear(page, id, nome) {
  await irParaProdutos(page);
  await page.click(`#product-table [data-edit="${id}"]`);
  await page.fill('#input-name', nome);
  await page.click('#product-save-btn');
  await page.waitForSelector('#product-dialog:not([open])', {
    state: 'attached',
  });
}
async function cancelarExclusao(page) {
  await page.click('#remove-cancel-btn');
  await page.waitForSelector('#remove-dialog:not([open])', {
    state: 'attached',
  });
}
const vazio = async (page, sel) =>
  assert.equal(await page.locator(sel).evaluate((el) => el.textContent), '');

// Contraste WCAG entre duas cores computadas "rgb(r, g, b)".
function luminancia(cor) {
  const [r, g, b] = cor
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map(Number)
    .map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
const cores = (page, sel) =>
  page.locator(sel).evaluate((el) => {
    const s = getComputedStyle(el);
    return { cor: s.color, fundo: s.backgroundColor };
  });
async function exigeContraste(page, sel, fundoFixo) {
  const { cor, fundo } = await cores(page, sel);
  const c = contraste(cor, fundoFixo ?? fundo);
  assert.ok(
    c >= 4.5,
    `${sel}: ${c.toFixed(2)}:1 (${cor} sobre ${fundoFixo ?? fundo})`,
  );
}

const CASO_V14_NO_FORMATO = JSON.stringify({
  products: [],
  movements: [
    { id: 1, product: 'Mouse sem fio Pro', type: 'saida', quantity: 1 },
  ],
});
const CORROMPIDOS = [
  '{isto não é json',
  'null',
  '[]',
  '{"products":"x","movements":[]}',
  '{"products":[null],"movements":[]}',
  '{"products":[{"id":1,"name":"A","sku":"a"},{"id":1,"name":"B","sku":"b"}],"movements":[]}',
  '{"products":[],"movements":[{"id":1,"produtoId":"1"}]}',
  CASO_V14_NO_FORMATO,
];

// ---------- testes ----------
test('EH1 (T5.1): renomear o produto reflete no histórico e no painel, sem mexer na movimentação', () =>
  comApp(async ({ page }) => {
    await renomear(page, 2, 'Mouse Gamer');
    await irParaHistorico(page);
    const linha = linhaDaNota(page, 'Venda balcão');
    const texto = await linha.textContent();
    assert.match(texto, /18\/11\/2026/);
    assert.match(texto, /10:05/);
    assert.match(texto, /Saída/);
    assert.match(texto, /Mouse Gamer/);
    assert.doesNotMatch(
      await page.locator('#movement-table').textContent(),
      /Mouse sem fio Pro/,
    );
    await irPara(page, 'inicio');
    assert.match(
      await page.locator('#recent-movements').textContent(),
      /Mouse Gamer/,
    );
    assert.deepStrictEqual((await gravado(page)).movements[0], {
      id: 1,
      produtoId: 2,
      type: 'saida',
      quantity: 2,
      note: 'Venda balcão',
      date: '2026-11-18T10:05:00',
    });
  }));

test('EH2 (T5.2): produto excluído aparece com o chip "Produto removido" e o id, com contraste AA', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.excluirProduto(page, 2);
    assert.equal(await qtdLinhas(page), 3);
    const chips = page.locator('#movement-table .state-badge.neutral');
    assert.equal(await chips.count(), 1);
    assert.equal(
      (await chips.first().textContent()).trim(),
      'Produto removido',
    );
    assert.equal(
      await page.locator('#movement-table .removed-detail').count(),
      1,
    );
    assert.equal(
      await h.texto(page, '#movement-table .removed-detail'),
      'id 2',
    );
    assert.equal(
      (await cores(page, '#movement-table .state-badge.neutral')).fundo,
      'rgb(238, 240, 245)',
    );
    await exigeContraste(page, '#movement-table .state-badge.neutral');
    await exigeContraste(
      page,
      '#movement-table .removed-detail',
      'rgb(255, 255, 255)',
    );

    await irPara(page, 'inicio');
    assert.equal(
      await h.texto(page, '#recent-movements .state-badge.neutral'),
      'Produto removido',
    );
    assert.equal(
      await h.texto(page, '#recent-movements .removed-detail'),
      'id 2',
    );
    assert.equal(
      (await cores(page, '#recent-movements .state-badge.neutral')).fundo,
      'rgb(238, 240, 245)',
    );
    await exigeContraste(page, '#recent-movements .state-badge.neutral');
    await exigeContraste(
      page,
      '#recent-movements .removed-detail',
      'rgb(255, 255, 255)',
    );
    assert.equal((await gravado(page)).movements[0].produtoId, 2);
  }));

test('EH3 (T5.3): produtos de mesmo nome não se confundem; renomear um não muda o outro', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, { nome: 'Mouse sem fio Pro', sku: 'ACE-999' });
    assert.equal((await gravado(page)).products.at(-1).id, 9);
    await h.registrarMovimentacao(page, {
      produtoId: 9,
      tipo: 'entrada',
      quantidade: 4,
    });
    const movs = (await gravado(page)).movements;
    assert.equal(movs.length, 4);
    const ultima = movs.at(-1);
    assert.equal(ultima.id, 4);
    assert.equal(ultima.produtoId, 9);
    assert.equal(ultima.type, 'entrada');
    assert.equal(ultima.quantity, 4);
    assert.equal('product' in ultima, false);

    await irParaProdutos(page);
    await h.abrirExclusao(page, 9);
    assert.equal(await h.texto(page, '#remove-warning'), AVISO_1);
    await cancelarExclusao(page);
    await h.abrirExclusao(page, 2);
    assert.equal(await h.texto(page, '#remove-warning'), AVISO_1);
    await cancelarExclusao(page);

    await renomear(page, 9, 'Mouse B');
    await irParaHistorico(page);
    const celulas = await celulasProduto(page);
    assert.equal(celulas.length, 4);
    assert.equal(celulas[0].trim(), 'Mouse B');
    assert.equal(celulas[3].trim(), 'Mouse sem fio Pro');
  }));

test('EH4 (D10): ids nunca são reaproveitados e produto novo não herda histórico', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.excluirProduto(page, 8);
    await cadastrar(page, { nome: 'Novo A', sku: 'NOV-1' });
    let dados = await gravado(page);
    assert.equal(dados.products.at(-1).id, 9);
    assert.equal(dados.proximoIdProduto, 10);

    await h.excluirProduto(page, 2);
    await cadastrar(page, { nome: 'Mouse sem fio Pro', sku: 'ACE-202' });
    dados = await gravado(page);
    assert.equal(dados.products.at(-1).id, 10);
    assert.equal(dados.proximoIdProduto, 11);

    await h.abrirExclusao(page, 10);
    assert.equal(await page.locator('#remove-warning').isVisible(), false);
    await vazio(page, '#remove-warning');
    assert.equal(
      (await page.locator('#remove-confirm-btn').textContent()).trim(),
      'Excluir produto',
    );
    await cancelarExclusao(page);

    const linhas = await linhasProduto(page);
    const mov1 = linhas.at(-1);
    assert.equal(mov1.chip, 'Produto removido');
    assert.equal(mov1.detalhe, 'id 2');
    assert.equal(mov1.nome, null);

    await irParaProdutos(page);
    await h.excluirProduto(page, 10);
    await page.reload();
    await cadastrar(page, { nome: 'Novo C', sku: 'NOV-3' });
    dados = await gravado(page);
    assert.equal(dados.products.at(-1).id, 11);
    assert.equal(dados.proximoIdProduto, 12);
  }));

test('EH5 (T5.4): V14_CASOS migra sem perda, uma única vez, com a chave v14 intacta', async () => {
  const v14 = JSON.stringify(V14_CASOS);
  const { context, page, erros } = await abrirSemeado([[KEY_V14, v14]]);
  try {
    assert.deepStrictEqual(await gravado(page), V15_CASOS_ESPERADO);
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.deepStrictEqual(await aviso(page), {
      visivel: true,
      texto: AVISO_MIGRADO_2,
    });
    assert.deepStrictEqual(await linhasProduto(page), LINHAS_CASOS);
    assert.equal(await metricaProdutos(page), '5');

    await page.reload();
    assert.equal((await aviso(page)).visivel, false);
    assert.deepStrictEqual(await gravado(page), V15_CASOS_ESPERADO);

    // Migra uma vez: outra v14 válida não é mais considerada.
    await semearJson(page, KEY_V14, {
      products: [PRODUTOS_EXEMPLO[0]],
      movements: [],
    });
    await page.reload();
    assert.deepStrictEqual(await gravado(page), V15_CASOS_ESPERADO);
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH6 (T5.4): dados de exemplo da v1.4 migram para o V15_EXEMPLO', async () => {
  const v14 = JSON.stringify(V14_EXEMPLO);
  await comApp(async ({ page }) => {
    await semear(page, KEY_V14, v14);
    await page.reload();
    assert.deepStrictEqual(await gravado(page), V15_EXEMPLO);
    assert.deepStrictEqual(await aviso(page), {
      visivel: true,
      texto: AVISO_MIGRADO,
    });
    assert.equal(await metricaProdutos(page), '8');
    assert.deepStrictEqual(
      (await celulasProduto(page)).map((c) => c.trim()),
      ['Monitor LED 24', 'Caneta gel azul', 'Mouse sem fio Pro'],
    );
    assert.equal(await bruto(page, KEY_V14), v14);
  });
});

test('EH7 (T5.5): v15 corrompida abre a demo com aviso e cópia, sem sobrescrever nem tela branca', async () => {
  for (const [i, caso] of CORROMPIDOS.entries()) {
    const { context, page, erros } = await abrirSemeado([[KEY, caso]]);
    try {
      const rotulo = `caso ${i}: ${caso}`;
      assert.equal(erros.length, 0, `${rotulo} pageerror: ${erros.join('; ')}`);
      assert.equal(await metricaProdutos(page), '8', rotulo);
      assert.equal(await qtdLinhas(page), 3, rotulo);
      assert.deepStrictEqual(
        await aviso(page),
        { visivel: true, texto: AVISO_CORROMPIDO },
        rotulo,
      );
      assert.equal(await bruto(page, KEY_CORROMPIDO), caso, rotulo);
      assert.equal(await bruto(page, KEY), caso, rotulo);
      if (i === 0) {
        await h.registrarMovimentacao(page, {
          produtoId: 6,
          tipo: 'entrada',
          quantidade: 1,
        });
        const dados = await gravado(page);
        assert.equal(dados.movements.length, 4);
        assert.equal(dados.proximoIdMovimentacao, 5);
        assert.equal(dados.movements.at(-1).produtoId, 6);
        assert.equal(await bruto(page, KEY_CORROMPIDO), caso);
      }
      assert.equal(erros.length, 0, `${rotulo} pageerror: ${erros.join('; ')}`);
    } finally {
      await context.close();
    }
  }
});

test('EH8: v1.4 ilegível abre a demo com aviso próprio e mantém a v14 como estava', async () => {
  for (const caso of ['xx', '{"products":[null],"movements":[]}']) {
    const { context, page, erros } = await abrirSemeado([[KEY_V14, caso]]);
    try {
      assert.equal(await metricaProdutos(page), '8', caso);
      assert.equal(await qtdLinhas(page), 3, caso);
      assert.deepStrictEqual(
        await aviso(page),
        { visivel: true, texto: AVISO_V14_ILEGIVEL },
        caso,
      );
      assert.equal(await bruto(page, KEY_V14), caso);
      assert.equal(await bruto(page, KEY), null, caso);
      assert.equal(erros.length, 0, `${caso} pageerror: ${erros.join('; ')}`);
    } finally {
      await context.close();
    }
  }
});

test('EH9: com a v15 válida a v14 é ignorada', async () => {
  const v14 = JSON.stringify(V14_CASOS);
  const v15 = {
    ...V15_EXEMPLO,
    products: PRODUTOS_EXEMPLO.map((p) =>
      p.id === 2 ? { ...p, name: 'Mouse V15' } : p,
    ),
  };
  const texto15 = JSON.stringify(v15);
  const { context, page, erros } = await abrirSemeado([
    [KEY, texto15],
    [KEY_V14, v14],
  ]);
  try {
    assert.equal(await metricaProdutos(page), '8');
    assert.ok(
      (await celulasProduto(page)).some((c) => c.trim() === 'Mouse V15'),
    );
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.equal(await bruto(page, KEY), texto15);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH10 duas abas: movimentação, migração concorrente e aba antiga gravando na v14', async () => {
  // (a) movimentação em A aparece em B sem recarregar
  {
    const { context, page: abaA, erros } = await h.abrirApp(browser);
    try {
      const abaB = await context.newPage();
      const errosB = [];
      abaB.on('pageerror', (e) => errosB.push(e));
      await abaB.goto(h.URL_APP);
      await h.entrar(abaB);
      await irParaHistorico(abaB);
      await h.registrarMovimentacao(abaA, {
        produtoId: 2,
        tipo: 'saida',
        quantidade: 1,
      });
      await abaB.waitForFunction(
        () => document.querySelectorAll('#movement-table tr').length === 4,
      );
      assert.match(
        await abaB.locator('#movement-table tr').first().textContent(),
        /Mouse sem fio Pro/,
      );
      assert.equal(
        erros.length + errosB.length,
        0,
        `pageerror: ${[...erros, ...errosB].join('; ')}`,
      );
    } finally {
      await context.close();
    }
  }
  // (b) e (c) migração em B, A recarrega; aba antiga grava na v14
  {
    const { context, page: abaA, erros } = await h.abrirApp(browser);
    try {
      const abaB = await context.newPage();
      const errosB = [];
      abaB.on('pageerror', (e) => errosB.push(e));
      await semearJson(abaA, KEY_V14, V14_CASOS);
      await abaB.goto(h.URL_APP);
      await h.entrar(abaB);
      assert.deepStrictEqual(await aviso(abaB), {
        visivel: true,
        texto: AVISO_MIGRADO_2,
      });
      await abaA.reload();
      assert.equal((await aviso(abaA)).visivel, false);
      assert.deepStrictEqual(await gravado(abaA), V15_CASOS_ESPERADO);

      const antes = await linhasProduto(abaA);
      await abaB.evaluate(
        ([k, v]) => localStorage.setItem(k, v),
        [KEY_V14, JSON.stringify({ products: [], movements: [] })],
      );
      await abaA.waitForTimeout(300);
      assert.deepStrictEqual(await linhasProduto(abaA), antes);
      assert.deepStrictEqual(await gravado(abaA), V15_CASOS_ESPERADO);
      await abaA.reload();
      assert.deepStrictEqual(await linhasProduto(abaA), antes);
      assert.deepStrictEqual(await gravado(abaA), V15_CASOS_ESPERADO);
      assert.equal(
        erros.length + errosB.length,
        0,
        `pageerror: ${[...erros, ...errosB].join('; ')}`,
      );
    } finally {
      await context.close();
    }
  }
});

test('EH11: falha ao gravar a migração mostra os dados migrados, só o toast e nada gravado', async () => {
  const v14 = JSON.stringify(V14_CASOS);
  const { context, page, erros } = await h.abrirApp(browser);
  try {
    await semear(page, KEY_V14, v14);
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('cheio', 'QuotaExceededError');
      };
    });
    await page.reload();
    assert.deepStrictEqual(await linhasProduto(page), LINHAS_CASOS);
    assert.equal(await h.texto(page, '#toast'), FALHA_GRAVAR);
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await bruto(page, KEY), null);
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH12: o nome registrado na v1.4 é exibido como texto, nunca como HTML', () =>
  comApp(async ({ page }) => {
    const xss = '<img src=x onerror="window.__xss=1">';
    await semearJson(page, KEY_V14, {
      products: [prod(1, 'A')],
      movements: [
        MOV_V14(1, xss, 'entrada', 1, '', '2026-11-20T09:00:00.000Z'),
      ],
    });
    await page.reload();
    await irParaHistorico(page);
    assert.equal(
      await h.texto(page, '#movement-table .removed-detail'),
      `nome registrado: ${xss}`,
    );
    assert.equal(await page.locator('#movement-table img').count(), 0);
    await irPara(page, 'inicio');
    assert.equal(await page.locator('#recent-movements img').count(), 0);
    assert.equal(
      await h.texto(page, '#recent-movements .removed-detail'),
      `nome registrado: ${xss}`,
    );
    assert.equal(await page.evaluate(() => window.__xss), undefined);
  }));

test('EH13: em 390 px o aviso e o chip cabem na tela', async () => {
  const { context, page, erros } = await h.abrirApp(browser, {
    viewport: { width: 390, height: 844 },
  });
  try {
    await semearJson(page, KEY_V14, V14_CASOS);
    await page.reload();
    const caixa = await page.locator('#storage-alert').boundingBox();
    assert.ok(caixa, 'aviso sem caixa');
    assert.ok(
      caixa.x >= 0 && caixa.x + caixa.width <= 390,
      `aviso fora da tela: ${JSON.stringify(caixa)}`,
    );
    assert.equal(await page.locator('#storage-alert').isVisible(), true);
    await irParaHistorico(page);
    assert.equal(
      await page
        .locator('#movement-table .state-badge.neutral')
        .first()
        .isVisible(),
      true,
    );
    assert.ok(
      (await page.evaluate(() => document.documentElement.scrollWidth)) <= 390,
    );
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH14: "Restaurar dados" limpa o aviso e mantém a cópia dos dados corrompidos', async () => {
  const caso = CORROMPIDOS[0];
  const { context, page, erros } = await abrirSemeado([[KEY, caso]]);
  try {
    assert.equal((await aviso(page)).visivel, true);
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    assert.equal((await aviso(page)).visivel, false);
    await vazio(page, '#storage-alert');
    assert.deepStrictEqual(await gravado(page), V15_EXEMPLO);
    assert.equal(await bruto(page, KEY_CORROMPIDO), caso);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH15: abertura sem dados não grava nada e não mostra aviso', () =>
  comApp(async ({ page }) => {
    for (const k of [KEY, KEY_V14, KEY_CORROMPIDO])
      assert.equal(await bruto(page, k), null, k);
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await metricaProdutos(page), '8');
  }));

test('EH16: regras.js antigo (sem as funções novas) mostra o aviso de carga, sem erro de script', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  try {
    const page = await context.newPage();
    const erros = [];
    page.on('pageerror', (e) => erros.push(e));
    await page.route('**/regras.js', (rota) =>
      rota.fulfill({
        contentType: 'text/javascript',
        body: 'window.StockLabRegras = { aplicarMovimentacao() {} };',
      }),
    );
    await page.goto(h.URL_APP);
    const alerta = page.locator('.load-error[role="alert"]');
    await alerta.waitFor({ state: 'visible' });
    assert.match(await alerta.textContent(), /regras\.js/);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});
