'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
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

const celular = { viewport: { width: 390, height: 844 } };
const irParaProdutos = (page) =>
  page.click('.navegacao__link[data-tab="produtos"]');
const linhaDe = (page, texto) =>
  page.locator('#product-table tr', { hasText: texto }).first();
const salvar = async (page) => {
  await page.click('#product-save-btn');
  await h.esperarEnvio(page);
};
const minimoDe = async (page, nome) =>
  (await linhaDe(page, nome).locator('.estoque-minimo').textContent())
    .replace(/\s+/g, ' ')
    .trim();
const gravadoPorSku = (sku) => h.estado().products.find((p) => p.sku === sku);

const ERRO_PRAZO =
  'Informe o prazo de reposição em dias, um inteiro de 1 a 365.';
const ERRO_SEGURANCA =
  'Informe o estoque de segurança como um inteiro maior ou igual a zero.';
const ERRO_MANUAL =
  'Informe o estoque mínimo manual como um inteiro maior ou igual a zero.';

async function cadastrar(page, sku, extras = {}) {
  await irParaProdutos(page);
  await page.click('#add-btn');
  await page.fill('#input-name', `Produto ${sku}`);
  await page.fill('#input-sku', sku);
  await page.fill('#input-price', '10');
  await page.fill('#input-stock', '20');
  if (extras.prazo !== undefined)
    await page.fill('#input-lead-time', extras.prazo);
  if (extras.seguranca !== undefined)
    await page.fill('#input-safety', extras.seguranca);
  if (extras.manual !== undefined)
    await page.fill('#input-min-manual', extras.manual);
}
const abrirEdicaoPorSku = async (page, sku) => {
  await irParaProdutos(page);
  await linhaDe(page, sku).locator('[data-edit]').click();
};

test('EMN1 o grupo mostra rótulos e dicas com as constantes das regras', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.click('#add-btn');
    const d = page.locator('#product-dialog');
    assert.equal(
      await d.locator('#min-group-titulo').textContent(),
      'Estoque mínimo (opcional)',
    );
    assert.equal(
      await d.locator('#min-group-dica').textContent(),
      'Deixe em branco para usar os padrões. O mínimo é calculado pelo consumo dos últimos 30 dias; sem histórico de saídas, vale 5 un.',
    );
    for (const [rotulo, id] of [
      ['Prazo de reposição (dias)', 'input-lead-time'],
      ['Estoque de segurança (un.)', 'input-safety'],
      ['Estoque mínimo manual (un.)', 'input-min-manual'],
    ]) {
      assert.equal(await d.getByLabel(rotulo).getAttribute('id'), id);
      assert.ok(
        (await page.getAttribute(`#${id}`, 'aria-describedby')).includes(
          `${id}-hint`,
        ),
      );
      assert.notEqual(await page.textContent(`#${id}-hint`), '');
      assert.equal(await page.inputValue(`#${id}`), '');
    }
  }));

test('EMN2 cadastrar com mínimo manual 12 mostra "mín. 12 (manual)"', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-001', { manual: '12' });
    await salvar(page);
    assert.equal(await h.toast(page), 'Produto cadastrado.');
    assert.equal(await minimoDe(page, 'EMN-001'), 'mín. 12 (manual)');
    const p = gravadoPorSku('EMN-001');
    assert.equal(p.estoqueMinimoManual, 12);
    assert.equal('prazoReposicaoDias' in p, false);
    assert.equal('estoqueSeguranca' in p, false);
  }));

test('EMN3 cadastro com campos vazios não grava zero e usa o padrão', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-002');
    await salvar(page);
    assert.equal(await minimoDe(page, 'EMN-002'), 'mín. 5 (padrão)');
    const p = gravadoPorSku('EMN-002');
    for (const c of [
      'prazoReposicaoDias',
      'estoqueSeguranca',
      'estoqueMinimoManual',
    ])
      assert.equal(c in p, false, c);
  }));

test('EMN4 editar prazo e segurança grava e a edição reabre com os valores', () =>
  comApp(async ({ page }) => {
    await abrirEdicaoPorSku(page, 'ACE-202');
    await page.fill('#input-lead-time', '14');
    await page.fill('#input-safety', '4');
    await salvar(page);
    assert.equal(await h.toast(page), 'Produto atualizado.');
    const p = gravadoPorSku('ACE-202');
    assert.equal(p.prazoReposicaoDias, 14);
    assert.equal(p.estoqueSeguranca, 4);
    await abrirEdicaoPorSku(page, 'ACE-202');
    assert.equal(await page.inputValue('#input-lead-time'), '14');
    assert.equal(await page.inputValue('#input-safety'), '4');
    assert.equal(await page.inputValue('#input-min-manual'), '');
    assert.equal(await page.getAttribute('#input-stock', 'readonly'), '');
  }));

for (const [rotulo, valor] of [
  ['0', '0'],
  ['366', '366'],
  ['decimal', '1.5'],
]) {
  test(`EMN5 prazo ${rotulo} é recusado no próprio campo`, () =>
    comApp(async ({ page }) => {
      await cadastrar(page, 'EMN-003', { prazo: valor });
      await salvar(page);
      assert.equal(
        await page.textContent('#input-lead-time-error'),
        ERRO_PRAZO,
      );
      assert.equal(
        await page.getAttribute('#input-lead-time', 'aria-invalid'),
        'true',
      );
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        'input-lead-time',
      );
      assert.equal(await h.toast(page), 'Revise os campos do produto.');
      assert.equal(gravadoPorSku('EMN-003'), undefined);
      await page.fill('#input-lead-time', '30');
      assert.equal(
        await page.locator('#input-lead-time-error').isVisible(),
        false,
      );
      await salvar(page);
      assert.equal(gravadoPorSku('EMN-003').prazoReposicaoDias, 30);
    }));
}

test('EMN6 segurança e mínimo manual negativos ou decimais são recusados', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-004', { seguranca: '-1', manual: '2.5' });
    await salvar(page);
    assert.equal(await page.textContent('#input-safety-error'), ERRO_SEGURANCA);
    assert.equal(
      await page.textContent('#input-min-manual-error'),
      ERRO_MANUAL,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'input-safety',
    );
    assert.equal(gravadoPorSku('EMN-004'), undefined);
  }));

test('EMN7 limpar o mínimo manual na edição volta ao padrão', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-005', { manual: '12' });
    await salvar(page);
    assert.equal(await minimoDe(page, 'EMN-005'), 'mín. 12 (manual)');
    await abrirEdicaoPorSku(page, 'EMN-005');
    assert.equal(await page.inputValue('#input-min-manual'), '12');
    await page.fill('#input-min-manual', '');
    await salvar(page);
    assert.equal(await h.toast(page), 'Produto atualizado.');
    assert.equal(await minimoDe(page, 'EMN-005'), 'mín. 5 (padrão)');
    assert.equal('estoqueMinimoManual' in gravadoPorSku('EMN-005'), false);
  }));

test('EMN8 limpar prazo e segurança volta ao calculado pelo consumo', () => {
  const dados = h.exemplo();
  // 30 saídas há 19 dias: histórico suficiente para o cálculo (origem "calculado").
  dados.movements.push({
    id: 900,
    produtoId: 2,
    type: 'saida',
    quantity: 30,
    note: 'Venda em lote',
    date: '2026-11-01T10:00:00',
  });
  return comApp(
    async ({ page }) => {
      await abrirEdicaoPorSku(page, 'ACE-202');
      await page.fill('#input-lead-time', '30');
      await page.fill('#input-safety', '50');
      await salvar(page);
      assert.match(
        await minimoDe(page, 'ACE-202'),
        /^mín\. 8\d \(calculado\)$/,
      );
      await abrirEdicaoPorSku(page, 'ACE-202');
      await page.fill('#input-lead-time', '');
      await page.fill('#input-safety', '');
      await salvar(page);
      const p = gravadoPorSku('ACE-202');
      assert.equal('prazoReposicaoDias' in p, false);
      assert.equal('estoqueSeguranca' in p, false);
      assert.equal(await minimoDe(page, 'ACE-202'), 'mín. 12 (calculado)');
    },
    { dados },
  );
});

test('EMN9 o aviso de descartar considera os campos do mínimo', () =>
  comApp(async ({ page }) => {
    await abrirEdicaoPorSku(page, 'ACE-202');
    await page.fill('#input-safety', '9');
    // O clique só termina depois que a pergunta é respondida: espera a pergunta e clica juntos.
    const pergunta = page.waitForEvent('dialog');
    const clique = page.click('#product-ajustar-btn');
    const d = await pergunta;
    assert.equal(d.type(), 'confirm');
    await d.dismiss();
    await clique;
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
  }));

test('EMN11 produto com mínimo preenchido, reaberto sem mudança, não pergunta ao ajustar', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-007', {
      prazo: '10',
      seguranca: '2',
      manual: '12',
    });
    await salvar(page);
    await abrirEdicaoPorSku(page, 'EMN-007');
    let perguntas = 0;
    page.on('dialog', (d) => {
      perguntas += 1;
      d.dismiss();
    });
    await page.click('#product-ajustar-btn');
    await page.locator('#ajuste-dialog[open]').waitFor();
    assert.equal(perguntas, 0);
  }));

test('EMN10 celular (390 px): grupo e erros cabem sem rolagem horizontal', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, 'EMN-006', {
      prazo: '0',
      seguranca: '-1',
      manual: '1.5',
    });
    await salvar(page);
    const d = await page.locator('#product-dialog').boundingBox();
    assert.ok(d.x >= 0 && d.x + d.width <= 390);
    for (const id of ['input-lead-time', 'input-safety', 'input-min-manual']) {
      for (const el of [id, `${id}-error`, `${id}-hint`]) {
        const b = await page.locator(`#${el}`).boundingBox();
        assert.ok(
          b.x >= d.x && b.x + b.width <= d.x + d.width,
          `${el} ${JSON.stringify(b)}`,
        );
      }
    }
    assert.ok(
      (await page.evaluate(() => document.documentElement.scrollWidth)) <= 390,
    );
  }, celular));
