'use strict';
// Cartão 22: o histórico e o painel mostram movimentações de ajuste (gravadas
// pelo servidor ou importadas) sem quebrar. O diálogo de ajuste fica para o cartão 30.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';

let browser;
before(async () => {
  browser = await h.iniciarNavegador();
});
after(async () => {
  await browser?.close();
});

const dados = () => ({
  products: [
    {
      id: 1,
      name: 'Mouse sem fio',
      sku: 'ACE-1',
      category: 'Acessórios',
      price: 50,
      stock: 5,
    },
    {
      id: 2,
      name: 'Teclado',
      sku: 'ACE-2',
      category: 'Acessórios',
      price: 80,
      stock: 1,
    },
  ],
  movements: [
    {
      id: 1,
      produtoId: 1,
      type: 'entrada',
      quantity: 4,
      note: 'Compra',
      date: '2026-12-01T09:00:00',
    },
    {
      id: 2,
      produtoId: 1,
      type: 'ajuste',
      quantity: 5,
      saldoAnterior: 2,
      diferenca: 3,
      note: 'Contagem do inventário',
      date: '2026-12-01T10:00:00',
    },
    {
      id: 3,
      produtoId: 2,
      type: 'ajuste',
      quantity: 1,
      saldoAnterior: 3,
      diferenca: -2,
      note: 'Itens danificados',
      date: '2026-12-01T11:00:00',
    },
  ],
  proximoIdProduto: 3,
  proximoIdMovimentacao: 4,
});

test('EA1: histórico e painel mostram o ajuste com rótulo, diferença com sinal e motivo', async () => {
  const { context, page, erros } = await h.abrirApp(browser);
  try {
    await page.evaluate(
      ([k, v]) => localStorage.setItem(k, v),
      [KEY, JSON.stringify(dados())],
    );
    await page.reload();

    const painel = page.locator('#recent-movements');
    await painel.waitFor();
    const textoPainel = await painel.textContent();
    assert.match(textoPainel, /Ajuste/);
    assert.match(textoPainel, /Contagem do inventário/);
    assert.match(textoPainel, /\+3/);
    assert.match(textoPainel, /−2/);

    await page.click('.nav-link[data-tab="movimentacoes"]');
    const linhas = page.locator('#movement-table tr');
    assert.equal(await linhas.count(), 3);
    const positivo = page
      .locator('#movement-table tr', { hasText: 'Contagem do inventário' })
      .first();
    assert.equal(
      await positivo.locator('.state-badge').textContent(),
      'Ajuste',
    );
    const celulas = await positivo.locator('td').allTextContents();
    assert.match(celulas[3], /\+3/);
    assert.match(celulas[3], /Saldo: 2 → 5/);
    assert.equal(celulas[4], 'Contagem do inventário');
    const negativo = page
      .locator('#movement-table tr', { hasText: 'Itens danificados' })
      .first();
    assert.match(await negativo.locator('td').nth(3).textContent(), /−2/);
    // entrada continua com o rótulo de sempre
    const entrada = page.locator('#movement-table tr', { hasText: 'Compra' });
    assert.equal(
      await entrada.locator('.state-badge').textContent(),
      'Entrada',
    );

    // os dados com ajuste foram aceitos na carga (não caíram nos dados de exemplo)
    const gravado = JSON.parse(
      await page.evaluate((k) => localStorage.getItem(k), KEY),
    );
    assert.equal(gravado.movements.length, 3);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});
