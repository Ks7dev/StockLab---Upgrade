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

async function comApp(fn) {
  const app = await h.abrirApp(browser);
  try {
    await app.page.click('.navegacao__link[data-tab="produtos"]');
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}

const buscar = (page, termo) => page.fill('#search-input', termo);
const nomes = (page) =>
  page
    .locator('#product-table tr td:first-child strong')
    .evaluateAll((els) => els.map((e) => e.textContent));
const resumo = (page) => h.texto(page, '#table-summary');

async function skusDoCsv(page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#export-btn'),
  ]);
  const conteudo = fs
    .readFileSync(await download.path(), 'utf8')
    .replace('﻿', '');
  return conteudo
    .split('\r\n')
    .slice(1)
    .filter(Boolean)
    .map((l) => l.split(';')[0].replaceAll('"', ''));
}
const skusDaTabela = (page) =>
  page
    .locator('#product-table tr td:first-child small')
    .evaluateAll((els) => els.map((e) => e.textContent));

test('EB1 maiúsculas, minúsculas e espaços encontram o mesmo produto', () =>
  comApp(async ({ page }) => {
    for (const termo of ['mouse', 'MOUSE', ' Mouse ', 'mOuSe']) {
      await buscar(page, termo);
      assert.deepEqual(await nomes(page), ['Mouse sem fio Pro'], termo);
    }
  }));

test('EB2 acentos: escritorio acha a categoria, compácto acha Teclado compacto', () =>
  comApp(async ({ page }) => {
    await buscar(page, 'escritorio');
    assert.deepEqual(await nomes(page), [
      'Caderno executivo A5',
      'Caneta gel azul',
    ]);
    await buscar(page, 'ESCRITÓRIO');
    assert.equal((await nomes(page)).length, 2);
    await buscar(page, 'compácto');
    assert.deepEqual(await nomes(page), ['Teclado compacto']);
  }));

test('EB3 SKU em minúsculas: ace-202 acha ACE-202', () =>
  comApp(async ({ page }) => {
    await buscar(page, 'ace-202');
    assert.deepEqual(await nomes(page), ['Mouse sem fio Pro']);
    assert.deepEqual(await skusDaTabela(page), ['ACE-202']);
    assert.equal(await resumo(page), 'Exibindo 1 de 8 produto(s)');
  }));

test('EB4 sem resultado mostra a mensagem com o termo; sem busca, a mensagem simples', () =>
  comApp(async ({ page }) => {
    await buscar(page, '  caneca ');
    assert.equal(
      await h.texto(page, '#product-table'),
      "Nenhum produto encontrado para 'caneca'.",
    );
    await buscar(page, '');
    assert.equal((await nomes(page)).length, 8);
  }));

test('EB5 XSS: o termo aparece como texto na mensagem vazia', () =>
  comApp(async ({ page }) => {
    const termo = '<img src=x onerror=alert(1)>';
    let alertou = false;
    page.on('dialog', async (d) => {
      alertou = true;
      await d.dismiss();
    });
    await buscar(page, termo);
    assert.equal(
      await h.texto(page, '#product-table'),
      `Nenhum produto encontrado para '${termo}'.`,
    );
    assert.equal(await page.locator('#product-table img').count(), 0);
    await page.waitForTimeout(150);
    assert.equal(alertou, false);
  }));

test('EB6 CSV com busca ativa traz os mesmos itens da tabela (R25)', () =>
  comApp(async ({ page }) => {
    for (const termo of ['MOUSE', 'escritorio', ' compácto ', 'ace-20']) {
      await buscar(page, termo);
      const tabela = await skusDaTabela(page);
      assert.ok(tabela.length > 0, termo);
      assert.deepEqual(await skusDoCsv(page), tabela, termo);
    }
    await buscar(page, 'nada-assim');
    assert.deepEqual(await skusDoCsv(page), []);
  }));

test('EB7 a busca combina com o filtro de categoria do select', () =>
  comApp(async ({ page }) => {
    await page.selectOption('#category-filter', 'Acessórios');
    await buscar(page, 'escritorio');
    assert.equal(
      await h.texto(page, '#product-table'),
      "Nenhum produto encontrado para 'escritorio'.",
    );
    await buscar(page, 'HUB');
    assert.deepEqual(await nomes(page), ['Hub USB-C']);
  }));

test('EB8 termo só com marcas combinantes vale como sem busca', () =>
  comApp(async ({ page }) => {
    await buscar(page, '\u0301');
    assert.equal((await nomes(page)).length, 8);
    await page.selectOption('#category-filter', 'Escritório');
    await buscar(page, '\u0301');
    assert.equal((await nomes(page)).length, 2);
    // Lista vazia com esse termo: mensagem simples, sem o termo.
    await h.excluirProduto(page, 4);
    await h.excluirProduto(page, 6);
    assert.equal(
      await h.texto(page, '#product-table'),
      'Nenhum produto encontrado.',
    );
  }));
