'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';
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

const irParaProdutos = (page) => page.click('.nav-link[data-tab="produtos"]');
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
const gravado = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const nadaGravado = async (page) =>
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), KEY),
    null,
    'nada deve ter sido gravado',
  );
const salvar = (page) => page.click('#product-save-btn');
const toast = (page) => h.texto(page, '#toast');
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

async function esperaErroPreco(page, msg, { checaToast = true } = {}) {
  assert.equal(await page.locator('#input-price-error').isVisible(), true);
  assert.equal(await page.locator('#input-price-error').textContent(), msg);
  assert.equal(await page.getAttribute('#input-price', 'aria-invalid'), 'true');
  assert.equal(await page.locator('#product-save-btn').isDisabled(), true);
  assert.equal(await aberto(page), true);
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    'input-price',
  );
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

test('EP1 editar o preço grava e persiste (T3.1)', () =>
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
    await page.reload();
    await irParaProdutos(page);
    assert.equal(await precoDe(page, 'Mouse sem fio Pro'), 'R$ 99,90');
    await abrirEdicao(page, 2);
    assert.equal(await page.inputValue('#input-price'), '99.9');
  }));

test('EP2 valor em estoque reflete o novo preço (T3.2)', () =>
  comApp(async ({ page }) => {
    await editarMouse(page, '99.9');
    await page.click('.nav-link[data-tab="inicio"]');
    assert.equal(await valor(page), 'R$ 25.102,00');
    await page.reload();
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
      linhas.includes('"ACE-202";"Mouse sem fio Pro";"Acessórios";"99.9";"3"'),
      linhas.join('\n'),
    );
    assert.equal(
      linhas.some((l) => l.includes('"89.9"')),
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

test('EP8 duas abas: produto excluído em outra aba (T3.5)', async () => {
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
    assert.equal(await h.texto(abaA, '#toast'), 'Produto excluído.');

    await abaB.waitForFunction(
      () => !document.querySelector('#product-table [data-edit="2"]'),
    );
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

// Estado defasado: grava no storage sem disparar o evento "storage" na própria aba.
const soNotebook = { products: [NOTEBOOK], movements: [] };
async function gravaSoNotebook(page) {
  await page.evaluate(
    ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
    [KEY, soNotebook],
  );
}

test('EP9 estado defasado sem evento storage', () =>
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
    assert.deepStrictEqual(await gravado(page), soNotebook);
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

test('EP11b cadastro sincroniza com o que está gravado', () =>
  comApp(async ({ page }) => {
    await page.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
      [
        KEY,
        {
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
        },
      ],
    );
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
    await esperaErroPreco(page, E1, { checaToast: false });
    assert.equal(await toast(page), 'Revise os campos do produto.');
    await nadaGravado(page);
  }));

test('EP13 quantidade vazia não vira 0', () =>
  comApp(async ({ page }) => {
    await abrirEdicao(page, 2);
    await page.fill('#input-stock', '');
    await page.fill('#input-price', '99.9');
    await salvar(page);
    assert.equal(await toast(page), 'Revise os campos do produto.');
    assert.equal(await aberto(page), true);
    await nadaGravado(page);
  }));

test('EP14 falha ao gravar não mostra sucesso', () =>
  comApp(async ({ page }) => {
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('cheio', 'QuotaExceededError');
      };
    });
    await editarMouse(page, '99.9');
    assert.equal(
      await toast(page),
      'O navegador não conseguiu salvar os dados localmente.',
    );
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
