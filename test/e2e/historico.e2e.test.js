'use strict';
// Issue #5: histórico vinculado ao produto pelo id. Issue #17: os dados antigos que
// ficaram só no navegador (v1.5 e v1.4) são migrados para o servidor pela tela.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';
const KEY_V14 = 'stocklab.demo.v14';
const AVISO_ILEGIVEL = (versao) =>
  `Há dados salvos só neste navegador (versão ${versao}), mas não puderam ser lidos e não podem ser importados.`;
const AVISO_MIGRADO_2 =
  'Dados do navegador importados para o servidor: 5 produtos e 5 movimentações.';
const AVISO_1 =
  'Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".';
const ERRO_500 = 'Erro interno do servidor.';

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
// O estoque mora no servidor.
const gravado = async () => h.estado();
// Dados antigos que sobraram só no navegador (versões 1.4 e 1.5).
const semear = (page, k, texto) =>
  page.evaluate(([chave, v]) => localStorage.setItem(chave, v), [k, texto]);
const semearJson = (page, k, obj) => semear(page, k, JSON.stringify(obj));
// Faixa "Há dados salvos só neste navegador".
const aviso = (page) =>
  page.locator('#migracao-alert').evaluate((el) => ({
    visivel: !el.hidden && el.getClientRects().length > 0,
    texto: el.querySelector('#migracao-texto').textContent,
  }));
const irPara = (page, aba) => page.click(`.navegacao__link[data-tab="${aba}"]`);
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
        chip: t('.selo.selo--neutro'),
        detalhe: t('.item-lista__detalhe-removido'),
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
// Abre um contexto novo, semeia chaves do navegador com texto cru e recarrega.
async function abrirSemeado(sementes, opts) {
  const app = await h.abrirApp(browser, opts);
  for (const [k, texto] of sementes) await semear(app.page, k, texto);
  await h.recarregar(app.page);
  return app;
}
// Importa os dados antigos pela tela: botão da faixa e confirmação explícita.
async function importarPelaTela(page) {
  await page.click('#migracao-importar-btn');
  await page.waitForSelector('#importar-dialog[open]');
  await page.click('#importar-confirm-btn');
  await page.waitForSelector('#importar-dialog:not([open])', {
    state: 'attached',
  });
  await h.esperarEnvio(page);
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
    assert.deepStrictEqual((await gravado()).movements[0], {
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
    const chips = page.locator('#movement-table .selo.selo--neutro');
    assert.equal(await chips.count(), 1);
    assert.equal(
      (await chips.first().textContent()).trim(),
      'Produto removido',
    );
    assert.equal(
      await page
        .locator('#movement-table .item-lista__detalhe-removido')
        .count(),
      1,
    );
    assert.equal(
      await h.texto(page, '#movement-table .item-lista__detalhe-removido'),
      'id 2',
    );
    assert.equal(
      (await cores(page, '#movement-table .selo.selo--neutro')).fundo,
      'rgb(238, 240, 245)',
    );
    await exigeContraste(page, '#movement-table .selo.selo--neutro');
    await exigeContraste(
      page,
      '#movement-table .item-lista__detalhe-removido',
      'rgb(255, 255, 255)',
    );

    await irPara(page, 'inicio');
    assert.equal(
      await h.texto(page, '#recent-movements .selo.selo--neutro'),
      'Produto removido',
    );
    assert.equal(
      await h.texto(page, '#recent-movements .item-lista__detalhe-removido'),
      'id 2',
    );
    assert.equal(
      (await cores(page, '#recent-movements .selo.selo--neutro')).fundo,
      'rgb(238, 240, 245)',
    );
    await exigeContraste(page, '#recent-movements .selo.selo--neutro');
    await exigeContraste(
      page,
      '#recent-movements .item-lista__detalhe-removido',
      'rgb(255, 255, 255)',
    );
    assert.equal((await gravado()).movements[0].produtoId, 2);
  }));

test('EH3 (T5.3): produtos de mesmo nome não se confundem; renomear um não muda o outro', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, { nome: 'Mouse sem fio Pro', sku: 'ACE-999' });
    assert.equal((await gravado()).products.at(-1).id, 9);
    await h.registrarMovimentacao(page, {
      produtoId: 9,
      tipo: 'entrada',
      quantidade: 4,
    });
    const movs = (await gravado()).movements;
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
    let dados = await gravado();
    assert.equal(dados.products.at(-1).id, 9);
    assert.equal(dados.proximoIdProduto, 10);

    await h.excluirProduto(page, 2);
    await cadastrar(page, { nome: 'Mouse sem fio Pro', sku: 'ACE-202' });
    dados = await gravado();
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
    await h.recarregar(page);
    await cadastrar(page, { nome: 'Novo C', sku: 'NOV-3' });
    dados = await gravado();
    assert.equal(dados.products.at(-1).id, 11);
    assert.equal(dados.proximoIdProduto, 12);
  }));

test('EH5 (T5.4): V14_CASOS é importado pela tela sem perda; a chave v14 vira .importado', async () => {
  const v14 = JSON.stringify(V14_CASOS);
  const { context, page, erros } = await abrirSemeado([[KEY_V14, v14]]);
  try {
    // A faixa oferece migrar; o servidor ainda tem os dados de exemplo.
    assert.deepStrictEqual(await aviso(page), {
      visivel: true,
      texto:
        'Há dados salvos só neste navegador (versão 1.4): 5 produtos e 5 movimentações. Eles não estão no servidor.',
    });
    assert.equal(await metricaProdutos(page), '8');
    assert.deepStrictEqual(h.estado(), h.exemplo());
    // A confirmação diz, com todas as letras, que substitui os dados do servidor.
    await page.click('#migracao-importar-btn');
    await page.waitForSelector('#importar-dialog[open]');
    assert.match(
      await h.texto(page, '#importar-warning'),
      /^Isto substitui os dados do servidor \(8 produtos e 3 movimentações agora\)\./,
    );
    assert.equal(
      await h.texto(page, '#importar-confirm-btn'),
      'Substituir dados do servidor',
    );
    // Cancelar não muda nada.
    await page.click('#importar-cancel-btn');
    assert.deepStrictEqual(h.estado(), h.exemplo());
    assert.equal(await bruto(page, KEY_V14), v14);
    await importarPelaTela(page);

    assert.deepStrictEqual(h.estado(), V15_CASOS_ESPERADO);
    assert.equal(await h.toast(page), AVISO_MIGRADO_2);
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await bruto(page, KEY_V14), null);
    assert.equal(await bruto(page, `${KEY_V14}.importado`), v14);
    assert.deepStrictEqual(await linhasProduto(page), LINHAS_CASOS);
    assert.equal(await metricaProdutos(page), '5');
    // O servidor guardou backup dos dados que foram substituídos.
    assert.equal(
      (await h.api('GET', '/api/produtos')).corpo.length,
      5,
      'produtos importados vêm do servidor',
    );

    // Importa uma vez: depois de recarregar a faixa não volta.
    await h.recarregar(page);
    assert.equal((await aviso(page)).visivel, false);
    assert.deepStrictEqual(h.estado(), V15_CASOS_ESPERADO);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH6 (T5.4): dados de exemplo da v1.4 são importados e viram o V15_EXEMPLO', async () => {
  const v14 = JSON.stringify(V14_EXEMPLO);
  await comApp(async ({ page }) => {
    // O servidor começa vazio para provar que a importação substitui tudo.
    await h.semear({ products: [], movements: [] });
    await semear(page, KEY_V14, v14);
    await h.recarregar(page);
    assert.equal(await metricaProdutos(page), '0');
    await importarPelaTela(page);
    assert.deepStrictEqual(h.estado(), V15_EXEMPLO);
    assert.equal(await metricaProdutos(page), '8');
    assert.deepStrictEqual(
      (await celulasProduto(page)).map((c) => c.trim()),
      ['Monitor LED 24', 'Caneta gel azul', 'Mouse sem fio Pro'],
    );
    assert.equal(await bruto(page, `${KEY_V14}.importado`), v14);
  });
});

test('EH6b: dados da v1.5 do navegador são importados; a chave vira .importado e o servidor é substituído', async () => {
  const v15 = JSON.stringify({
    ...V15_EXEMPLO,
    products: PRODUTOS_EXEMPLO.map((p) =>
      p.id === 2 ? { ...p, name: 'Mouse do navegador' } : p,
    ),
    proximoIdProduto: 30,
  });
  const { context, page, erros } = await abrirSemeado([[KEY, v15]]);
  try {
    assert.match((await aviso(page)).texto, /\(versão 1\.5\): 8 produtos e 3 /);
    await importarPelaTela(page);
    const estado = h.estado();
    assert.equal(
      estado.products.find((p) => p.id === 2).name,
      'Mouse do navegador',
    );
    assert.equal(estado.proximoIdProduto, 30);
    assert.equal(await bruto(page, KEY), null);
    assert.equal(await bruto(page, `${KEY}.importado`), v15);
    assert.ok(
      (await celulasProduto(page)).some(
        (c) => c.trim() === 'Mouse do navegador',
      ),
    );
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH7 (T5.5): dados ilegíveis no navegador não afetam o servidor, não são apagados e só podem ser descartados', async () => {
  for (const [i, caso] of CORROMPIDOS.entries()) {
    const { context, page, erros } = await abrirSemeado([[KEY, caso]]);
    try {
      const rotulo = `caso ${i}: ${caso}`;
      assert.equal(erros.length, 0, `${rotulo} pageerror: ${erros.join('; ')}`);
      // O servidor segue com os dados de exemplo e a tela funciona.
      assert.equal(await metricaProdutos(page), '8', rotulo);
      assert.equal(await qtdLinhas(page), 3, rotulo);
      assert.deepStrictEqual(
        await aviso(page),
        { visivel: true, texto: AVISO_ILEGIVEL('1.5') },
        rotulo,
      );
      assert.equal(
        await page.locator('#migracao-importar-btn').isVisible(),
        false,
        rotulo,
      );
      assert.equal(await bruto(page, KEY), caso, rotulo);
      if (i === 0) {
        await h.registrarMovimentacao(page, {
          produtoId: 6,
          tipo: 'entrada',
          quantidade: 1,
        });
        const dados = await gravado();
        assert.equal(dados.movements.length, 4);
        assert.equal(dados.proximoIdMovimentacao, 5);
        assert.equal(dados.movements.at(-1).produtoId, 6);
        assert.equal(await bruto(page, KEY), caso);
      }
      assert.equal(erros.length, 0, `${rotulo} pageerror: ${erros.join('; ')}`);
    } finally {
      await context.close();
    }
  }
});

test('EH8: v1.4 ilegível tem aviso próprio e a chave v14 fica como estava', async () => {
  for (const caso of ['xx', '{"products":[null],"movements":[]}']) {
    const { context, page, erros } = await abrirSemeado([[KEY_V14, caso]]);
    try {
      assert.equal(await metricaProdutos(page), '8', caso);
      assert.equal(await qtdLinhas(page), 3, caso);
      assert.deepStrictEqual(
        await aviso(page),
        { visivel: true, texto: AVISO_ILEGIVEL('1.4') },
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

test('EH8b: descartar renomeia a chave (nunca apaga) e a faixa não volta', async () => {
  const { context, page, erros } = await abrirSemeado([[KEY_V14, 'xx']]);
  try {
    await page.click('#migracao-descartar-btn');
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await bruto(page, KEY_V14), null);
    assert.equal(await bruto(page, `${KEY_V14}.descartado`), 'xx');
    assert.match(await h.toast(page), /^Dados do navegador descartados\./);
    await h.recarregar(page);
    assert.equal((await aviso(page)).visivel, false);
    assert.deepStrictEqual(h.estado(), h.exemplo());
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH9: com a v15 no navegador a v14 é ignorada; depois de importar a v15, a v14 antiga não reaparece', async () => {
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
    assert.match((await aviso(page)).texto, /\(versão 1\.5\): 8 produtos/);
    await importarPelaTela(page);
    assert.ok(
      (await celulasProduto(page)).some((c) => c.trim() === 'Mouse V15'),
    );
    assert.equal(await metricaProdutos(page), '8');
    await h.recarregar(page);
    assert.equal((await aviso(page)).visivel, false);
    // A v14 nunca é tocada.
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.equal(await bruto(page, `${KEY}.importado`), texto15);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH10 dois navegadores: movimentação aparece no outro ao voltar a aba; importação concorrente não repete', async () => {
  // (a) movimentação em A aparece em B ao voltar o foco (sem evento storage)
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
      assert.equal(await qtdLinhas(abaB), 3, 'sem sincronização ao vivo');
      await abaB.evaluate(() =>
        document.dispatchEvent(new Event('visibilitychange')),
      );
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
  // (b) as duas abas mostram a faixa; A importa; B tenta importar o mesmo e é avisada
  {
    const { context, page: abaA, erros } = await h.abrirApp(browser);
    try {
      await semearJson(abaA, KEY_V14, V14_CASOS);
      const abaB = await context.newPage();
      const errosB = [];
      abaB.on('pageerror', (e) => errosB.push(e));
      await abaB.goto(h.URL_APP);
      await h.entrar(abaB);
      await h.recarregar(abaA);
      assert.equal((await aviso(abaA)).visivel, true);
      await h.recarregar(abaB);
      assert.equal((await aviso(abaB)).visivel, true);

      await importarPelaTela(abaA);
      assert.deepStrictEqual(h.estado(), V15_CASOS_ESPERADO);
      // Outro movimento no servidor, que uma segunda importação apagaria.
      await h.api('POST', '/api/movimentacoes', {
        produtoId: 1,
        tipo: 'entrada',
        quantidade: 2,
      });
      const depois = JSON.stringify(h.estado());

      await abaB.click('#migracao-importar-btn');
      await h.esperarToast(
        abaB,
        'Os dados salvos neste navegador já foram importados ou descartados em outra aba.',
      );
      assert.equal(
        await abaB.locator('#importar-dialog').evaluate((d) => d.open),
        false,
      );
      assert.equal((await aviso(abaB)).visivel, false);
      assert.equal(JSON.stringify(h.estado()), depois);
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

test('EH11: a API falha ao importar (500): mostra o erro, o diálogo continua e nada é alterado nem marcado', async () => {
  const v14 = JSON.stringify(V14_CASOS);
  const { context, page, erros } = await abrirSemeado([[KEY_V14, v14]]);
  try {
    await page.route('**/api/dados/importar', (rota) =>
      rota.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ erro: { mensagem: ERRO_500, campo: null } }),
      }),
    );
    await page.click('#migracao-importar-btn');
    await page.waitForSelector('#importar-dialog[open]');
    await page.click('#importar-confirm-btn');
    await h.esperarEnvio(page);
    await h.esperarToast(page, ERRO_500);
    assert.equal(
      await page.locator('#importar-dialog').evaluate((d) => d.open),
      true,
    );
    assert.equal(await page.locator('#importar-confirm-btn').isEnabled(), true);
    assert.equal(
      await page.locator('#toast .notificacao__item--sucesso').count(),
      0,
    );
    assert.deepStrictEqual(h.estado(), h.exemplo());
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.equal(await bruto(page, `${KEY_V14}.importado`), null);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH11b: a API recusa a importação (400): o erro aparece e a chave não é marcada', async () => {
  // Dado que a tela aceita (v1.5 sem campos exigidos só pelo servidor não existe),
  // simula a recusa 400 da API com a mensagem dela.
  const v14 = JSON.stringify(V14_CASOS);
  const { context, page, erros } = await abrirSemeado([[KEY_V14, v14]]);
  try {
    const msg =
      'Dados para importar inválidos: Lista de produtos inválida. Nada foi alterado.';
    await page.route('**/api/dados/importar', (rota) =>
      rota.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ erro: { mensagem: msg, campo: null } }),
      }),
    );
    await page.click('#migracao-importar-btn');
    await page.click('#importar-confirm-btn');
    await h.esperarToast(page, msg);
    assert.equal(await bruto(page, KEY_V14), v14);
    assert.equal((await aviso(page)).visivel, true);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH12: o nome registrado na v1.4 é exibido como texto, nunca como HTML', () =>
  comApp(async ({ page }) => {
    const xss = '<img src=x onerror="window.__xss=1">';
    const v14 = {
      products: [prod(1, 'A')],
      movements: [
        MOV_V14(1, xss, 'entrada', 1, '', '2026-11-20T09:00:00.000Z'),
      ],
    };
    // Pela tela, com o nome malicioso também aparecendo na faixa e na confirmação.
    await semearJson(page, KEY_V14, v14);
    await h.recarregar(page);
    await page.click('#migracao-importar-btn');
    await page.click('#importar-confirm-btn');
    await h.esperarEnvio(page);
    await irParaHistorico(page);
    assert.equal(
      await h.texto(page, '#movement-table .item-lista__detalhe-removido'),
      `nome registrado: ${xss}`,
    );
    assert.equal(await page.locator('#movement-table img').count(), 0);
    await irPara(page, 'inicio');
    assert.equal(await page.locator('#recent-movements img').count(), 0);
    assert.equal(
      await h.texto(page, '#recent-movements .item-lista__detalhe-removido'),
      `nome registrado: ${xss}`,
    );
    assert.equal(await page.evaluate(() => window.__xss), undefined);
  }));

test('EH13: em 390 px a faixa de migração, a confirmação e o chip cabem na tela', async () => {
  const { context, page, erros } = await h.abrirApp(browser, {
    viewport: { width: 390, height: 844 },
  });
  try {
    await semearJson(page, KEY_V14, V14_CASOS);
    await h.recarregar(page);
    const caixa = await page.locator('#migracao-alert').boundingBox();
    assert.ok(caixa, 'aviso sem caixa');
    assert.ok(
      caixa.x >= 0 && caixa.x + caixa.width <= 390,
      `aviso fora da tela: ${JSON.stringify(caixa)}`,
    );
    for (const sel of ['#migracao-importar-btn', '#migracao-descartar-btn']) {
      const b = await page.locator(sel).boundingBox();
      assert.ok(
        b.x >= 0 && b.x + b.width <= 390,
        `${sel}: ${JSON.stringify(b)}`,
      );
    }
    await page.click('#migracao-importar-btn');
    await page.waitForSelector('#importar-dialog[open]');
    const cx = await page.locator('#importar-dialog').boundingBox();
    assert.ok(cx.x >= 0 && cx.x + cx.width <= 390, JSON.stringify(cx));
    await page.click('#importar-confirm-btn');
    await h.esperarEnvio(page);
    await irParaHistorico(page);
    assert.equal(
      await page
        .locator('#movement-table .selo.selo--neutro')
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

test('EH14: "Restaurar dados" volta o servidor ao exemplo e não mexe nos dados antigos do navegador', async () => {
  const caso = CORROMPIDOS[0];
  const { context, page, erros } = await abrirSemeado([[KEY, caso]]);
  try {
    assert.equal((await aviso(page)).visivel, true);
    await h.registrarMovimentacao(page, {
      produtoId: 6,
      tipo: 'entrada',
      quantidade: 1,
    });
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Dados da demonstração restaurados.');
    assert.deepStrictEqual(await gravado(), V15_EXEMPLO);
    // A faixa e a chave continuam: restaurar o exemplo não decide sobre os dados antigos.
    assert.equal((await aviso(page)).visivel, true);
    assert.equal(await bruto(page, KEY), caso);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('EH15: abertura sem dados antigos não mostra faixa nem escreve nada no navegador', () =>
  comApp(async ({ page }) => {
    for (const k of [KEY, KEY_V14, `${KEY}.importado`, `${KEY}.descartado`])
      assert.equal(await bruto(page, k), null, k);
    assert.equal((await aviso(page)).visivel, false);
    assert.equal(await metricaProdutos(page), '8');
    // Depois de usar o app (cadastrar, movimentar), nenhuma chave de dados aparece.
    await cadastrar(page, { nome: 'Novo', sku: 'NOV-9' });
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'entrada',
      quantidade: 1,
    });
    const chaves = await page.evaluate(() => Object.keys(localStorage));
    assert.deepStrictEqual(
      chaves.filter((c) => c.startsWith('stocklab.demo')),
      [],
    );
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
    await h.servidorDeTeste();
    await page.goto(h.URL_APP);
    const alerta = page.locator('.erro-carregamento[role="alert"]');
    await alerta.waitFor({ state: 'visible' });
    assert.match(await alerta.textContent(), /regras\.js/);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});
