'use strict';
// Issue #29: refatoração do app.js. O comportamento visível não pode mudar.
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

const semear = (page, k, texto) =>
  page.evaluate(([chave, v]) => localStorage.setItem(chave, v), [k, texto]);

const SEMENTE = {
  products: [
    {
      id: 1,
      name: 'Quatro',
      sku: 'Q-4',
      category: 'Informática',
      price: 10,
      stock: 4,
    },
    {
      id: 2,
      name: 'Cinco',
      sku: 'C-5',
      category: 'Informática',
      price: 10,
      stock: 5,
    },
    {
      id: 3,
      name: 'Zerado',
      sku: 'Z-0',
      category: 'Escritório',
      price: 10,
      stock: 0,
    },
    {
      id: 4,
      name: 'Cabo "HDMI"; 2 m',
      sku: 'ACE;9',
      category: 'Acessórios',
      price: 99.9,
      stock: 7,
    },
  ],
  // ids 1..6, alternando entrada (ímpar) e saída (par), quantity = id
  movements: [1, 2, 3, 4, 5, 6].map((i) => ({
    id: i,
    produtoId: 1,
    type: i % 2 ? 'entrada' : 'saida',
    quantity: i,
    note: `n${i}`,
    date: `2026-11-2${i}T10:00:00`,
  })),
  proximoIdProduto: 5,
  proximoIdMovimentacao: 7,
};

// Semeia depois do login e recarrega: a sessão (sessionStorage) volta ao painel.
async function comSemente(fn) {
  return comApp(async (app) => {
    await semear(app.page, KEY, JSON.stringify(SEMENTE));
    await app.page.reload();
    await app.page.locator('#layout').waitFor();
    await fn(app);
  });
}

test('RF1 situação, fronteira 4/5 e alertas', () =>
  comSemente(async ({ page }) => {
    await page.click('.nav-link[data-tab="produtos"]');
    assert.equal(await h.situacaoDe(page, 'Quatro'), 'Estoque baixo');
    assert.equal(await h.situacaoDe(page, 'Cinco'), 'Disponível');
    assert.equal(await h.situacaoDe(page, 'Zerado'), 'Sem estoque');
    await page.click('.nav-link[data-tab="inicio"]');
    assert.equal(await h.texto(page, '#metric-alerts'), '2');
    assert.equal(await h.texto(page, '#metric-units'), '16');
    assert.equal(await h.texto(page, '#metric-products'), '4');
    const nomes = await page
      .locator('#low-stock-list .item-name')
      .allTextContents();
    assert.deepEqual(nomes, ['Zerado', 'Quatro']);
  }));

test('RF2 só as 4 últimas no painel, da mais nova para a mais antiga', () =>
  comSemente(async ({ page }) => {
    assert.equal(await page.locator('#recent-movements .item-row').count(), 4);
    const qtds = await page
      .locator('#recent-movements .item-row strong')
      .allTextContents();
    assert.deepEqual(qtds, ['-6', '+5', '-4', '+3']);
    assert.equal(await h.linhasHistorico(page), 6);
    const celula = await page
      .locator('#movement-table tr')
      .first()
      .locator('td')
      .nth(3)
      .textContent();
    assert.equal(celula.trim(), '6');
  }));

test('RF3 CSV com aspas e ponto e vírgula dentro do campo', () =>
  comSemente(async ({ page }) => {
    await page.click('.nav-link[data-tab="produtos"]');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#export-btn'),
    ]);
    const conteudo = fs.readFileSync(await download.path(), 'utf8');
    assert.equal(conteudo.startsWith('﻿'), true, 'BOM no início');
    const linhas = conteudo.replace('﻿', '').split('\r\n');
    assert.equal(linhas.length, 5);
    assert.equal(linhas[0], '"Código";"Nome";"Categoria";"Preço";"Estoque"');
    assert.ok(
      linhas.includes('"ACE;9";"Cabo ""HDMI""; 2 m";"Acessórios";"99.9";"7"'),
    );
  }));
