'use strict';
// Cartão 25 (issue #27): avisos em fila (sucesso, aviso e erro) e sucesso só
// depois da gravação confirmada.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';
const FALHA_GRAVAR = 'O navegador não conseguiu salvar os dados localmente.';
const SUCESSO = 'Movimentação registrada com sucesso.';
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
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}

// Gravação simulada: o localStorage recusa gravar até o teste desfazer.
const falharGravacao = (page) =>
  page.evaluate(() => {
    window.__setItemOriginal = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException('cheio', 'QuotaExceededError');
    };
  });
const voltarGravacao = (page) =>
  page.evaluate(() => {
    Storage.prototype.setItem = window.__setItemOriginal;
  });
const gravadoBruto = (page) =>
  page.evaluate((k) => localStorage.getItem(k), KEY);
const entrada = (page, quantidade = 1) =>
  h.registrarMovimentacao(page, { produtoId: 2, tipo: 'entrada', quantidade });
// O relógio dos testes é falso: avança o tempo para os avisos que somem sozinhos.
const passar = (page, ms) => page.clock.fastForward(ms);
const MOUSE = 'Mouse sem fio Pro';

test('MS1 movimentação com gravação falhando: só o erro, que fica até fechar', () =>
  comApp(async ({ page }) => {
    await falharGravacao(page);
    await entrada(page, 5);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await page.locator('#toast .toast-erro').count(), 1);
    assert.equal(await page.locator('#toast .toast-sucesso').count(), 0);
    // A tela volta ao que está gravado: saldo e histórico não mudam.
    assert.equal(await h.saldoDe(page, MOUSE), '3');
    assert.equal(await h.linhasHistorico(page), 3);
    assert.equal(await h.dialogoAberto(page), false);
    assert.equal(await gravadoBruto(page), null);
    // Muito tempo depois, o erro continua.
    await passar(page, 60000);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await page.locator('#toast.visible').count(), 1);
    // Só some quando o usuário fecha.
    await page.click('#toast .toast-fechar');
    assert.deepEqual(await h.avisos(page), []);
    assert.equal(await page.locator('#toast.visible').count(), 0);
  }));

test('MS2 cadastro e restauração com gravação falhando não dizem sucesso', () =>
  comApp(async ({ page }) => {
    await falharGravacao(page);
    await page.click('#add-btn');
    await page.fill('#input-name', 'Teclado novo');
    await page.fill('#input-sku', 'TEC-900');
    await page.fill('#input-price', '99.9');
    await page.fill('#input-stock', '4');
    await page.click('#product-save-btn');
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await h.texto(page, '#metric-products'), '8');
    await page.click('#toast .toast-fechar');

    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await page.locator('#toast .toast-sucesso').count(), 0);
    assert.equal(await gravadoBruto(page), null);
  }));

test('MS3 erro seguido de sucesso: os dois ficam em fila e o erro não é substituído', () =>
  comApp(async ({ page }) => {
    await falharGravacao(page);
    await entrada(page, 5);
    await voltarGravacao(page);
    await entrada(page, 5);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR, SUCESSO]);
    assert.equal(await h.saldoDe(page, MOUSE), '8');
    // O sucesso some sozinho; o erro continua.
    await passar(page, 4000);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    await page.click('#toast .toast-fechar');
    assert.deepEqual(await h.avisos(page), []);
  }));

test('MS4 o mesmo erro repetido aparece uma só vez', () =>
  comApp(async ({ page }) => {
    await falharGravacao(page);
    await entrada(page);
    await entrada(page);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
  }));

test('MS5 acessibilidade: erro é role="alert" com botão Fechar; os demais, aria-live="polite"', () =>
  comApp(async ({ page }) => {
    await entrada(page);
    const sucesso = page.locator('#toast .toast-sucesso');
    assert.equal(await sucesso.getAttribute('aria-live'), 'polite');
    assert.equal(await sucesso.getAttribute('role'), 'status');
    assert.equal(await sucesso.locator('button').count(), 0);

    await page.click('#add-btn');
    await page.fill('#input-name', 'Teclado novo');
    await page.fill('#input-sku', 'TEC-900');
    await page.fill('#input-price', '0');
    await page.fill('#input-stock', '4');
    await page.click('#product-save-btn');
    const aviso = page.locator('#toast .toast-aviso');
    assert.equal(await aviso.count(), 0, 'erro só no preço: sem aviso resumo');
    await page.fill('#input-price', '10');
    await page.fill('#input-sku', '');
    await page.click('#product-save-btn');
    assert.equal(await aviso.getAttribute('aria-live'), 'polite');

    await page.keyboard.press('Escape');
    await falharGravacao(page);
    await entrada(page);
    const erro = page.locator('#toast .toast-erro');
    assert.equal(await erro.getAttribute('role'), 'alert');
    assert.equal(await erro.getAttribute('aria-live'), null);
    const fechar = erro.locator('button.toast-fechar');
    assert.equal(await fechar.textContent(), 'Fechar');
    assert.equal(
      await fechar.getAttribute('aria-label'),
      'Fechar aviso de erro',
    );
    await fechar.focus();
    await page.keyboard.press('Enter');
    assert.equal(await erro.count(), 0);
  }));

test('MS6 erro de movimentação aparece sob o campo, com foco, e sem aviso de sucesso', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 99,
    });
    assert.equal(await h.dialogoAberto(page), true);
    assert.match(
      await h.texto(page, '#move-quantity-error'),
      /Saída de 99 un\. maior que o saldo atual/,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'move-quantity',
    );
    assert.deepEqual(await h.avisos(page), []);
    // Tipo adulterado: o erro é do campo tipo, sob ele e com foco.
    await page.evaluate(() => {
      const o = document.createElement('option');
      o.value = 'transferencia';
      document.getElementById('move-type').append(o);
      document.getElementById('move-type').value = 'transferencia';
    });
    await page.click('#movement-form button[type="submit"]');
    assert.equal(
      await h.texto(page, '#move-type-error'),
      'Escolha o tipo de operação: entrada ou saída.',
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'move-type',
    );
    assert.equal(await page.locator('#move-quantity-error').isHidden(), true);
    assert.deepEqual(await h.avisos(page), []);
  }));
