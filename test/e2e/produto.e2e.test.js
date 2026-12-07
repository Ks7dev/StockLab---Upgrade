'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const h = require('./helpers');

let browser;

before(async () => {
  browser = await h.iniciarNavegador();
});
after(async () => {
  await browser?.close();
});

async function comApp(fn, opts) {
  const app = await h.abrirApp(browser, opts);
  try {
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}

const irParaProdutos = (page) =>
  page.click('.navegacao__link[data-tab="produtos"]');
async function abrirEdicao(page, id) {
  await irParaProdutos(page);
  await page.click(`#product-table [data-edit="${id}"]`);
}
// Coluna 2 = "Valor unitário"; toLocaleString usa NBSP: normaliza.
const precoDe = async (page, nome) =>
  (
    await page
      .locator('#product-table tr', { hasText: nome })
      .first()
      .locator('td')
      .nth(2)
      .textContent()
  )
    .replace(/\s/g, ' ')
    .trim();
const valor = async (page) =>
  (await h.texto(page, '#metric-value')).replace(/\s/g, ' ');
// O estoque mora no servidor: os testes conferem o que ele guardou.
const gravado = async () => h.estado();
const nadaGravado = async () =>
  assert.deepStrictEqual(
    h.estado(),
    h.exemplo(),
    'nada deve ter sido gravado no servidor',
  );
// Clica em salvar e espera a resposta da API (ou a recusa local, que não envia nada).
const salvar = async (page) => {
  await page.click('#product-save-btn');
  await h.esperarEnvio(page);
};
const toast = (page) => h.toast(page);
const aberto = (page) =>
  page.$eval('#product-dialog', (el) => el.hasAttribute('open'));

const E1 = 'Informe um preço maior que zero.';
const E2 = 'Informe um preço de até R$ 1.000.000,00.';
const E3 = 'Informe o preço com no máximo 2 casas decimais.';
const NAO_ENCONTRADO =
  'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.';

const NOTEBOOK = {
  id: 1,
  name: 'Notebook Slim 14',
  sku: 'INF-101',
  category: 'Informática',
  price: 2899.9,
  stock: 7,
};

async function esperaErroPreco(
  page,
  msg,
  { checaToast = true, foco = 'input-price' } = {},
) {
  assert.equal(await page.locator('#input-price-error').isVisible(), true);
  assert.equal(await page.locator('#input-price-error').textContent(), msg);
  assert.equal(await page.getAttribute('#input-price', 'aria-invalid'), 'true');
  assert.equal(await page.locator('#product-save-btn').isDisabled(), true);
  assert.equal(await aberto(page), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), foco);
  if (checaToast) {
    const t = await toast(page);
    assert.notEqual(t, 'Produto atualizado.');
    assert.notEqual(t, 'Produto cadastrado.');
  }
}

async function editarMouse(page, preco) {
  await abrirEdicao(page, 2);
  await page.fill('#input-price', preco);
  await salvar(page);
}

const ERRO_NOME = 'Informe o nome do produto.';
const ERRO_SKU = 'Informe o SKU.';
const ERRO_CATEGORIA = 'Escolha uma categoria da lista.';
const ERRO_ESTOQUE = 'Informe uma quantidade inteira maior ou igual a zero.';
const skuRepetido = () => 'SKU já cadastrado.';
const REVISE = 'Revise os campos do produto.';
const CAMPOS = [
  'input-name',
  'input-sku',
  'input-category',
  'input-price',
  'input-stock',
];
// Estado do erro de um campo: mensagem visível, texto e aria-invalid.
async function erroDe(page, id) {
  return {
    visivel: await page.locator(`#${id}-error`).isVisible(),
    texto: await page.locator(`#${id}-error`).textContent(),
    invalido: await page.getAttribute(`#${id}`, 'aria-invalid'),
  };
}
const semErro = { visivel: false, texto: '', invalido: null };
const comErro = (texto) => ({ visivel: true, texto, invalido: 'true' });
const foco = (page) => page.evaluate(() => document.activeElement.id);
async function preencher(page, { nome, sku, preco, qtd }) {
  if (nome !== undefined) await page.fill('#input-name', nome);
  if (sku !== undefined) await page.fill('#input-sku', sku);
  if (preco !== undefined) await page.fill('#input-price', preco);
  if (qtd !== undefined) await page.fill('#input-stock', qtd);
}
// Outro navegador alterou o servidor (esta aba só vê depois de recarregar).
const semear = (_page, dados) => h.semear(dados);

test('EP1 editar o preço grava no servidor e persiste (T3.1)', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '99.9');
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal(await aberto(page), false);
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 99,90');
    const mouse = (await gravado(page)).products.find((p) => p.id === 2);
    assert.equal(mouse.price, 99.9);
    assert.equal(mouse.stock, 3);
    assert.equal(mouse.sku, 'ACE-202');
    assert.equal(mouse.category, 'Acessórios');
    await h.recarregar(page);
    await irParaProdutos(page);
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 99,90');
    await abrirEdicao(page, 2);
    assert.equal(await page.inputValue('#input-price'), '99.9');
  }));

test('EP2 valor em estoque reflete o novo preço (T3.2)', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '99.9');
    await page.click('.navegacao__link[data-tab="inicio"]');
    assert.equal(await valor(page), 'R$ 25.102,00');
    await h.recarregar(page);
    assert.equal(await valor(page), 'R$ 25.102,00');
  }));

test('EP3 CSV exporta o novo preço (T3.3)', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '99.9');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#export-btn'),
    ]);
    const conteudo = fs.readFileSync(await download.path(), 'utf8');
    const linhas = conteudo.replace('﻿', '').split('\r\n');
    assert.ok(
      linhas.includes(
        '"ACE-202";"Mouse sem fio Pro";"Acessórios";"99,90";"3";"299,70";"Estoque baixo"',
      ),
      linhas.join('\n'),
    );
    assert.equal(
      linhas.some((l) => l.includes('"89,90"')),
      false,
    );
  }));

for (const bruto of ['0', '-5']) {
  test(`EP4 preço ${bruto} é recusado no campo (T3.4)`, () =>
    comApp(async ({ page }) => {
      await editarMouse(page, bruto);
      await esperaErroPreco(page, E1);
      assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 89,90');
      await nadaGravado(page);
    }));
}

const INVALIDOS = [
  ['vazio', '', E1],
  ['89.955', '89.955', E3],
  ['1000000.01', '1000000.01', E2],
  ['1e20', '1e20', E2],
];
for (const [rotulo, bruto, msg] of INVALIDOS) {
  test(`EP5 preço ${rotulo} é recusado`, () =>
    comApp(async ({ page }) => {
      await editarMouse(page, bruto);
      await esperaErroPreco(page, msg);
      await nadaGravado(page);
    }));
}

test('EP5 texto no preço é recusado', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.$eval('#input-price', (el) => {
      el.value = 'abc';
    });
    await salvar(page);
    await esperaErroPreco(page, E1);
    await nadaGravado(page);
  }));

test('EP6 digitar no preço limpa o erro e permite salvar', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '0');
    await esperaErroPreco(page, E1);
    await page.fill('#input-price', '99.9');
    assert.equal(await page.locator('#input-price-error').isVisible(), false);
    assert.equal(await page.locator('#input-price-error').textContent(), '');
    assert.equal(await page.getAttribute('#input-price', 'aria-invalid'), null);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 99,90');
  }));

test('EP7 limites aceitos: 0.01', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '0.01');
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 0,01');
  }));

test('EP7 limites aceitos: 1000000', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '1000000');
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 1.000.000,00');
  }));

test('EP8 dois navegadores: produto excluído pelo outro (T3.5)', async () => {
  const { context, page: abaA, erros } = await h.abrirApp(browser);
  try {
    const abaB = await context.newPage();
    const errosB = [];
    abaB.on('pageerror', (e) => errosB.push(e));
    await abaB.goto(h.URL_APP);
    await h.entrar(abaB);
    await abrirEdicao(abaB, 2);
    await abaB.fill('#input-price', '99.9');

    await irParaProdutos(abaA);
    await h.excluirProduto(abaA, 2);
    assert.equal(await h.toast(abaA), 'Produto excluído.');

    // Sem sincronização ao vivo: B ainda mostra o produto; a API responde 404 ao salvar.
    await salvar(abaB);

    assert.equal(await abaB.locator('#product-form-alert').isVisible(), true);
    assert.equal(
      await abaB.locator('#product-form-alert').textContent(),
      NAO_ENCONTRADO,
    );
    for (const sel of [
      '#product-fields',
      '#product-save-btn',
      '#product-cancel-btn',
    ])
      assert.equal(await abaB.locator(sel).isVisible(), false, sel);
    assert.equal(await abaB.locator('#product-close-btn').isVisible(), true);
    assert.equal(
      await abaB.evaluate(() => document.activeElement.id),
      'product-close-btn',
    );
    assert.equal(await aberto(abaB), true);
    assert.notEqual(await toast(abaB), 'Produto atualizado.');
    const dados = await gravado(abaB);
    assert.equal(dados.products.length, 7);
    assert.equal(
      dados.products.some((p) => p.id === 2),
      false,
    );
    await abaB.click('#product-close-btn');
    assert.equal(await aberto(abaB), false);
    assert.equal(erros.length + errosB.length, 0);
  } finally {
    await context.close();
  }
});

// Lista defasada: o servidor mudou e esta aba ainda não releu.
const soNotebook = { products: [NOTEBOOK], movements: [] };
// Como o servidor guarda soNotebook (contadores de id normalizados).
const soNotebookNoServidor = {
  ...soNotebook,
  proximoIdProduto: 2,
  proximoIdMovimentacao: 1,
};
const gravaSoNotebook = (page) => semear(page, soNotebook);

test('EP9 lista defasada: o servidor já não tem o produto', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-price', '99.9');
    await gravaSoNotebook(page);
    await salvar(page);
    assert.equal(
      await page.locator('#product-form-alert').textContent(),
      NAO_ENCONTRADO,
    );
    assert.equal(await page.locator('#product-form-alert').isVisible(), true);
    assert.deepStrictEqual(await gravado(page), soNotebookNoServidor);
    assert.equal(
      await page.locator('#product-table [data-edit="2"]').count(),
      0,
    );
    assert.notEqual(await toast(page), 'Produto atualizado.');
  }));

test('EP10 reabrir a edição depois de "não encontrado"', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-price', '99.9');
    await gravaSoNotebook(page);
    await salvar(page);
    await page.click('#product-close-btn');
    await page.click('#product-table [data-edit="1"]');
    assert.equal(
      await h.texto(page, '#product-dialog-title'),
      'Editar produto',
    );
    assert.equal(await page.locator('#product-form-alert').isVisible(), false);
    assert.equal(await page.locator('#product-fields').isVisible(), true);
    assert.equal(await page.locator('#product-save-btn').isVisible(), true);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    assert.equal(await page.locator('#product-close-btn').isVisible(), false);
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
  }));

async function preencherCadastro(page, preco) {
  await page.click('#add-btn');
  await page.fill('#input-name', 'Produto Teste');
  await page.fill('#input-sku', 'TST-001');
  await page.fill('#input-price', preco);
  await page.fill('#input-stock', '10');
  await salvar(page);
}

test('EP11a cadastro com preço zero é recusado', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await preencherCadastro(page, '0');
    await esperaErroPreco(page, E1);
    await nadaGravado(page);
  }));

test('EP11b o cadastro usa o contador de ids do servidor, mesmo com a lista defasada', () =>
  comApp(async ({ page }) => {
    await semear(page, {
      products: [
        NOTEBOOK,
        {
          id: 9,
          name: 'Da outra aba',
          sku: 'OUT-009',
          category: 'Escritório',
          price: 5,
          stock: 1,
        },
      ],
      movements: [],
    });
    await irParaProdutos(page);
    await preencherCadastro(page, '10');
    assert.equal(await toast(page), 'Produto cadastrado.');
    const { products } = await gravado(page);
    assert.deepStrictEqual(
      products.map((p) => p.id),
      [1, 9, 10],
    );
    assert.equal(products.find((p) => p.id === 10).price, 10);
  }));

test('EP12 nome inválido e preço inválido juntos', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-name', '   ');
    await page.fill('#input-price', '0');
    await salvar(page);
    await esperaErroPreco(page, E1, { checaToast: false, foco: 'input-name' });
    assert.equal(await page.locator('#input-name-error').isVisible(), true);
    assert.equal(
      await page.locator('#input-name-error').textContent(),
      'Informe o nome do produto.',
    );
    assert.equal(
      await page.getAttribute('#input-name', 'aria-invalid'),
      'true',
    );
    assert.equal(await toast(page), 'Revise os campos do produto.');
    await nadaGravado(page);
  }));

test('EP13 quantidade vazia não vira 0 (cadastro; na edição o saldo é só leitura)', () =>
  comApp(async ({ page }) => {
    await abrirCadastro(page);
    await preencher(page, {
      nome: 'Teste',
      sku: 'TST-013',
      preco: '99.9',
      qtd: '',
    });
    await salvar(page);
    assert.equal(await toast(page), 'Revise os campos do produto.');
    assert.deepEqual(await erroDe(page, 'input-stock'), comErro(ERRO_ESTOQUE));
    assert.equal(await aberto(page), true);
    await nadaGravado(page);
  }));

test('EP14 a API falha (500): não mostra sucesso e o diálogo continua aberto', () =>
  comApp(async ({ page }) => {
    await page.route('**/api/produtos/2', (rota) =>
      rota.request().method() === 'PUT'
        ? rota.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({
              erro: { mensagem: 'Erro interno do servidor.', campo: null },
            }),
          })
        : rota.continue(),
    );
    await editarMouse(page, '99.9');
    await h.esperarToast(page, 'Erro interno do servidor.');
    assert.deepEqual(await h.avisos(page), ['Erro interno do servidor.']);
    assert.equal(await aberto(page), true);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 89,90');
    await nadaGravado(page);
  }));

test('EP15 Cancelar não grava', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-price', '99.9');
    await page.click('#product-cancel-btn');
    assert.equal(await aberto(page), false);
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 89,90');
    await nadaGravado(page);
  }));

test('EP16 acessibilidade do diálogo de produto', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    assert.equal(await page.locator('#product-form[novalidate]').count(), 1);
    assert.equal(
      await page.getByLabel('Preço unitário (R$)').getAttribute('id'),
      'input-price',
    );
    assert.match(
      await page.getAttribute('#input-price', 'aria-describedby'),
      /input-price-error/,
    );
    assert.equal(
      await page.getAttribute('#input-price-error', 'role'),
      'alert',
    );
    assert.equal(
      await page.getAttribute('#product-form-alert', 'role'),
      'alert',
    );
  }));

const celular = { viewport: { width: 390, height: 844 } };
const dentro = (box) => box.x >= 0 && box.x + box.width <= 390;
const semRolagem = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

test('EP17a celular: erro de preço cabe na tela', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '0');
    await esperaErroPreco(page, E1);
    const dialogo = await page.locator('#product-dialog').boundingBox();
    assert.ok(dentro(dialogo), JSON.stringify(dialogo));
    const erro = await page.locator('#input-price-error').boundingBox();
    assert.ok(
      erro.x >= dialogo.x && erro.x + erro.width <= dialogo.x + dialogo.width,
      JSON.stringify({ erro, dialogo }),
    );
    assert.ok((await semRolagem(page)) <= 390);
  }, celular));

test('EP17b celular: "não encontrado" cabe na tela', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-price', '99.9');
    await gravaSoNotebook(page);
    await salvar(page);
    for (const sel of ['#product-form-alert', '#product-close-btn']) {
      assert.equal(await page.locator(sel).isVisible(), true, sel);
      const box = await page.locator(sel).boundingBox();
      assert.ok(dentro(box), `${sel} ${JSON.stringify(box)}`);
    }
    assert.ok((await semRolagem(page)) <= 390);
  }, celular));

// ---- Issue #23: SKU único, categoria da lista, erro em cada campo ----

const linhaDe = (page, nome) =>
  page.locator('#product-table tr', { hasText: nome }).first();
const abrirCadastro = async (page) => {
  await irParaProdutos(page);
  await page.click('#add-btn');
};
const produtoGravado = async (page, id) =>
  (await gravado(page)).products.find((p) => p.id === id);
async function todosOsErros(page) {
  await abrirCadastro(page);
  await page.$eval('#input-category', (s) => {
    s.value = '';
  });
  await salvar(page);
}

test('EP18 cadastro com SKU já existente (espaços e minúsculas) é recusado no campo SKU', () =>
  comApp(async ({ page }) => {
    await abrirCadastro(page);
    await preencher(page, {
      nome: 'Teste',
      sku: ' inf-101 ',
      preco: '10',
      qtd: '1',
    });
    await salvar(page);
    assert.deepEqual(await erroDe(page, 'input-sku'), comErro(skuRepetido()));
    for (const id of CAMPOS.filter((c) => c !== 'input-sku'))
      assert.deepEqual(await erroDe(page, id), semErro, id);
    assert.equal(await foco(page), 'input-sku');
    assert.equal(await toast(page), REVISE);
    assert.equal(await aberto(page), true);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    await nadaGravado(page);
    await page.fill('#input-sku', 'TST-001');
    assert.deepEqual(await erroDe(page, 'input-sku'), semErro);
  }));

test('EP19 SKU salvo em maiúsculas e sem espaços nas pontas', () =>
  comApp(async ({ page }) => {
    await abrirCadastro(page);
    await preencher(page, {
      nome: 'Produto Teste',
      sku: '  tst-001 ',
      preco: '10',
      qtd: '10',
    });
    await salvar(page);
    assert.equal(await toast(page), 'Produto cadastrado.');
    assert.deepEqual((await gravado(page)).products.at(-1), {
      id: 9,
      name: 'Produto Teste',
      sku: 'TST-001',
      category: 'Informática',
      price: 10,
      stock: 10,
    });
    assert.match(await linhaDe(page, 'Produto Teste').textContent(), /TST-001/);
  }));

test('EP20 edição mantendo o próprio SKU é aceita, inclusive em minúsculas', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 1);
    await page.fill('#input-name', 'Notebook Slim 14 (2026)');
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    let p = await produtoGravado(page, 1);
    assert.equal(p.sku, 'INF-101');
    assert.equal(p.name, 'Notebook Slim 14 (2026)');
    await abrirEdicao(page, 1);
    await page.fill('#input-sku', ' inf-101 ');
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    p = await produtoGravado(page, 1);
    assert.equal(p.sku, 'INF-101');
  }));

test('EP21 edição trocando para o SKU de outro produto é recusada', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-sku', 'inf-101');
    await salvar(page);
    assert.deepEqual(await erroDe(page, 'input-sku'), comErro(skuRepetido()));
    assert.equal(await foco(page), 'input-sku');
    await nadaGravado(page);
    assert.match(await linhaDe(page, 'Mouse').textContent(), /ACE-202/);
  }));

test('EP22 SKU cadastrado por outro navegador é recusado pela API, sob o campo SKU, e o diálogo continua aberto', () =>
  comApp(async ({ page }) => {
    await abrirCadastro(page);
    await preencher(page, {
      nome: 'Outro',
      sku: 'out-009',
      preco: '5',
      qtd: '1',
    });
    const outra = {
      products: [
        NOTEBOOK,
        {
          id: 9,
          name: 'Da outra aba',
          sku: 'OUT-009',
          category: 'Escritório',
          price: 5,
          stock: 1,
        },
      ],
      movements: [],
    };
    // A lista desta aba ainda não tem OUT-009: a validação local passa e a API recusa (409).
    await semear(page, outra);
    assert.equal(await linhaDe(page, 'Da outra aba').count(), 0);
    await salvar(page);
    assert.deepEqual(await erroDe(page, 'input-sku'), comErro(skuRepetido()));
    assert.equal(await foco(page), 'input-sku');
    assert.equal(await aberto(page), true);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    assert.deepEqual(
      (await gravado(page)).products.map((p) => p.id),
      [1, 9],
    );
    // A tela relê o servidor e passa a mostrar o produto que causou o conflito.
    assert.equal(await linhaDe(page, 'Da outra aba').count(), 1);
  }));

test('EP23 erros por campo: todos juntos, aria, foco no primeiro e limpeza ao digitar', () =>
  comApp(async ({ page }) => {
    await todosOsErros(page);
    const esperado = [
      comErro(ERRO_NOME),
      comErro(ERRO_SKU),
      comErro(ERRO_CATEGORIA),
      comErro(E1),
      comErro(ERRO_ESTOQUE),
    ];
    for (const [i, id] of CAMPOS.entries())
      assert.deepEqual(await erroDe(page, id), esperado[i], id);
    assert.equal(await foco(page), 'input-name');
    assert.equal(await toast(page), REVISE);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), true);
    for (const id of CAMPOS) {
      assert.equal(await page.getAttribute(`#${id}-error`, 'role'), 'alert');
      assert.ok(
        (await page.getAttribute(`#${id}`, 'aria-describedby')).includes(
          `${id}-error`,
        ),
        id,
      );
    }
    const rotulos = [
      ['Nome do produto', 'input-name'],
      ['Código (SKU)', 'input-sku'],
      ['Categoria', 'input-category'],
      ['Quantidade', 'input-stock'],
    ];
    const dialogo = page.locator('#product-dialog');
    for (const [rotulo, id] of rotulos) {
      const alvo =
        rotulo === 'Categoria'
          ? dialogo.getByLabel(rotulo, { exact: true })
          : dialogo.getByLabel(rotulo);
      assert.equal(await alvo.getAttribute('id'), id, rotulo);
    }
    await page.fill('#input-name', 'X');
    assert.deepEqual(await erroDe(page, 'input-name'), semErro);
    assert.deepEqual(await erroDe(page, 'input-sku'), comErro(ERRO_SKU));
    await page.fill('#input-sku', 'X-1');
    assert.deepEqual(await erroDe(page, 'input-sku'), semErro);
    await page.selectOption('#input-category', 'Acessórios');
    assert.deepEqual(await erroDe(page, 'input-category'), semErro);
    await page.fill('#input-stock', '2');
    assert.deepEqual(await erroDe(page, 'input-stock'), semErro);
    await page.fill('#input-price', '3');
    assert.deepEqual(await erroDe(page, 'input-price'), semErro);
    assert.equal(await page.locator('#product-save-btn').isDisabled(), false);
    await salvar(page);
    assert.equal(await toast(page), 'Produto cadastrado.');
  }));

test('EP24 quantidade decimal ou negativa é recusada (cadastro)', () =>
  comApp(async ({ page }) => {
    for (const q of ['2.5', '-1']) {
      await abrirCadastro(page);
      await preencher(page, {
        nome: 'Teste',
        sku: 'TST-024',
        preco: '5',
        qtd: q,
      });
      await salvar(page);
      assert.deepEqual(
        await erroDe(page, 'input-stock'),
        comErro(ERRO_ESTOQUE),
        q,
      );
      assert.equal(await foco(page), 'input-stock', q);
      assert.equal(await toast(page), REVISE, q);
      await nadaGravado(page);
      await page.click('#product-cancel-btn');
    }
  }));

test('EP25 categoria fora da lista forçada pelo DOM é recusada', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.$eval('#input-category', (s) => {
      s.add(new Option('Papelaria', 'Papelaria'));
      s.value = 'Papelaria';
    });
    await salvar(page);
    assert.deepEqual(
      await erroDe(page, 'input-category'),
      comErro(ERRO_CATEGORIA),
    );
    assert.equal(await foco(page), 'input-category');
    await nadaGravado(page);
    await page.selectOption('#input-category', 'Escritório');
    assert.deepEqual(await erroDe(page, 'input-category'), semErro);
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal((await produtoGravado(page, 2)).category, 'Escritório');
  }));

test('EP26 produto antigo com categoria fora da lista abre sem categoria e exige uma', () =>
  comApp(async ({ page }) => {
    const antigo = {
      products: [
        NOTEBOOK,
        {
          id: 9,
          name: 'Antigo',
          sku: 'ANT-9',
          category: 'Papelaria',
          price: 5,
          stock: 1,
        },
      ],
      movements: [],
    };
    await semear(page, antigo);
    await h.recarregar(page);
    await abrirEdicao(page, 9);
    assert.deepEqual(
      await page.$eval('#input-category', (s) => [s.value, s.selectedIndex]),
      ['', -1],
    );
    await salvar(page);
    assert.deepEqual(
      await erroDe(page, 'input-category'),
      comErro(ERRO_CATEGORIA),
    );
    assert.deepEqual(await gravado(page), {
      ...antigo,
      proximoIdProduto: 10,
      proximoIdMovimentacao: 1,
    });
    await page.selectOption('#input-category', 'Escritório');
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal((await produtoGravado(page, 9)).category, 'Escritório');
    await page.click('#add-btn');
    assert.equal(await page.inputValue('#input-category'), 'Informática');
  }));

test('EP27 filtro e formulário usam a mesma lista (CATEGORIAS)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    const lista = await page.evaluate(() => [
      ...window.StockLabRegras.CATEGORIAS,
    ]);
    assert.deepEqual(lista, ['Informática', 'Escritório', 'Acessórios']);
    const opcoes = (sel) =>
      page.$$eval(`${sel} option`, (os) =>
        os.map((o) => [o.getAttribute('value'), o.textContent]),
      );
    assert.deepEqual(await opcoes('#category-filter'), [
      ['', 'Todas as categorias'],
      ...lista.map((c) => [c, c]),
    ]);
    assert.deepEqual(
      await opcoes('#input-category'),
      lista.map((c) => [c, c]),
    );
    await page.selectOption('#category-filter', 'Escritório');
    const skus = await page.$$eval('#product-table tr', (rs) =>
      rs.map((r) => r.textContent),
    );
    assert.equal(skus.length, 2);
    assert.ok(skus.every((t) => t.includes('ESC-')));
  }));

test('EP28 SKU repetido nos dados salvos: aviso sem perder dados, e some quando resolvido', () =>
  comApp(async ({ page }) => {
    const dup = {
      products: [
        NOTEBOOK,
        {
          id: 9,
          name: 'Teste',
          sku: ' inf-101 ',
          category: 'Informática',
          price: 10,
          stock: 1,
        },
        {
          id: 10,
          name: 'A',
          sku: 'ACE-202',
          category: 'Acessórios',
          price: 10,
          stock: 1,
        },
        {
          id: 11,
          name: 'B',
          sku: 'ace-202',
          category: 'Acessórios',
          price: 10,
          stock: 1,
        },
      ],
      movements: [],
    };
    await semear(page, dup);
    await h.recarregar(page);
    assert.equal(await page.locator('#sku-alert').isVisible(), true);
    assert.equal(await page.getAttribute('#sku-alert', 'role'), 'alert');
    assert.equal(
      await h.texto(page, '#sku-alert'),
      'Há produtos com o mesmo SKU: INF-101 (2), ACE-202 (2). Edite um deles para corrigir.',
    );
    assert.equal(await page.locator('#storage-alert').isVisible(), false);
    assert.deepEqual(await gravado(page), {
      ...dup,
      proximoIdProduto: 12,
      proximoIdMovimentacao: 1,
    });
    assert.equal(await h.texto(page, '#metric-products'), '4');
    await abrirEdicao(page, 9);
    await salvar(page);
    assert.deepEqual(await erroDe(page, 'input-sku'), comErro(skuRepetido()));
    await page.fill('#input-sku', 'inf-109');
    await salvar(page);
    assert.equal(await toast(page), 'Produto atualizado.');
    assert.equal((await produtoGravado(page, 9)).sku, 'INF-109');
    assert.equal(
      await h.texto(page, '#sku-alert'),
      'Há produtos com o mesmo SKU: ACE-202 (2). Edite um deles para corrigir.',
    );
    await h.excluirProduto(page, 11);
    assert.equal(await page.locator('#sku-alert').isVisible(), false);
    assert.equal(await h.texto(page, '#sku-alert'), '');
  }));

test('EP29 celular (390 px): os 5 erros cabem no diálogo, sem rolagem horizontal', () =>
  comApp(async ({ page }) => {
    await todosOsErros(page);
    const dialogo = await page.locator('#product-dialog').boundingBox();
    assert.ok(dentro(dialogo), JSON.stringify(dialogo));
    for (const id of CAMPOS) {
      assert.equal(await page.locator(`#${id}-error`).isVisible(), true, id);
      const erro = await page.locator(`#${id}-error`).boundingBox();
      assert.ok(
        erro.x >= dialogo.x && erro.x + erro.width <= dialogo.x + dialogo.width,
        JSON.stringify({ id, erro, dialogo }),
      );
    }
    assert.ok((await semRolagem(page)) <= 390);
  }, celular));

test('EP30 só erro de preço não mostra o resumo "Revise…" (regra de hoje preservada)', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '0');
    await esperaErroPreco(page, E1);
    assert.notEqual(await toast(page), REVISE);
    for (const id of CAMPOS.filter((c) => c !== 'input-price'))
      assert.deepEqual(await erroDe(page, id), semErro, id);
  }));
