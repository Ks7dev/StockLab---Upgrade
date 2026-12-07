'use strict';
// Acessibilidade do CSS (cartão 19, issue #21): contraste, foco visível,
// fonte mínima, alvos de toque, avisos anunciados e fluxos só por teclado.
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

const ABAS = ['inicio', 'produtos', 'movimentacoes', 'sobre', 'perfil'];
const aba = (page, nome) => page.click(`.navegacao__link[data-tab="${nome}"]`);

async function usarTema(page, tema) {
  await h.abrirConfiguracoes(page, 'meu-perfil');
  await page.check(`#tema-${tema}`);
}

// Pressiona Tab até o foco chegar no elemento (só teclado, como o usuário).
async function tabAte(page, seletor, limite = 80) {
  for (let i = 0; i < limite; i++) {
    if (await page.evaluate((s) => document.activeElement?.matches(s), seletor))
      return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab não chegou em ${seletor}`);
}

// Textos visíveis abaixo de 14 px.
const fontesPequenas = (page) =>
  page.evaluate(() => {
    const raiz = document.querySelector('dialog[open]') || document.body;
    const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    const falhas = [];
    while (andador.nextNode()) {
      const el = andador.currentNode.parentElement;
      const texto = andador.currentNode.textContent.trim();
      if (!texto || !el || !el.getClientRects().length) continue;
      if (el.closest('[hidden], .oculto, dialog:not([open])')) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 14) falhas.push(`${px}px ${el.tagName} "${texto.slice(0, 30)}"`);
    }
    return falhas;
  });

// Botões e controles de ação visíveis menores que 44 x 44 px.
const alvosPequenos = (page) =>
  page.evaluate(() => {
    const raiz = document.querySelector('dialog[open]') || document.body;
    return [...raiz.querySelectorAll('button, select, [role="tab"]')]
      .filter(
        (el) =>
          el.getClientRects().length &&
          !el.disabled &&
          !el.closest('[hidden], .oculto, dialog:not([open])'),
      )
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el, w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter(({ w, h }) => w < 44 || h < 44)
      .map(({ el, w, h }) => `${w}x${h} ${el.id || el.className}`);
  });

// Contorno (ou sombra) do elemento focado agora.
const indicadorDoFoco = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return {
      id: el.id || el.className || el.tagName,
      visivel:
        (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) ||
        cs.boxShadow !== 'none',
    };
  });

for (const tema of ['claro', 'escuro']) {
  test(`A11Y1 (${tema}): contraste AA em todas as abas e nos diálogos`, () =>
    comApp(async ({ page }) => {
      await usarTema(page, tema);
      for (const nome of ABAS) {
        await aba(page, nome);
        assert.deepEqual(await h.falhasDeContraste(page), [], nome);
      }
      await aba(page, 'produtos');
      await page.click('#add-btn');
      assert.deepEqual(await h.falhasDeContraste(page), [], 'novo produto');
      await page.keyboard.press('Escape');
      await h.abrirExclusao(page, 2);
      assert.deepEqual(await h.falhasDeContraste(page), [], 'exclusão');
    }));

  test(`A11Y2 (${tema}): foco visível ao navegar com Tab`, () =>
    comApp(async ({ page }) => {
      await usarTema(page, tema);
      await aba(page, 'produtos');
      await page.locator('#page-title').focus();
      const vistos = new Set();
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        const { id, visivel } = await indicadorDoFoco(page);
        assert.ok(visivel, `sem indicador de foco: ${id}`);
        vistos.add(id);
      }
      // Passa pelo campo de busca, que antes tinha outline: none (D14).
      assert.ok(vistos.has('search-input'), [...vistos].join(', '));
    }));
}

test('A11Y3: nenhum texto abaixo de 14 px nas abas, na entrada e nos diálogos', () =>
  comApp(async ({ page }) => {
    for (const nome of ABAS) {
      await aba(page, nome);
      assert.deepEqual(await fontesPequenas(page), [], nome);
    }
    await aba(page, 'produtos');
    await page.click('#add-btn');
    assert.deepEqual(await fontesPequenas(page), [], 'novo produto');
    await page.keyboard.press('Escape');
    await h.sair(page);
    assert.deepEqual(await fontesPequenas(page), [], 'login');
  }));

test('A11Y4: botões e seletores com pelo menos 44 x 44 px', () =>
  comApp(async ({ page }) => {
    for (const nome of ABAS) {
      await aba(page, nome);
      assert.deepEqual(await alvosPequenos(page), [], nome);
    }
    await h.abrirConfiguracoes(page, 'usuarios');
    assert.deepEqual(await alvosPequenos(page), [], 'usuários');
    const caixa = await page.locator('#perm-gestor-exportar').evaluate((el) => {
      const r = el.closest('label').getBoundingClientRect();
      return [Math.round(r.width), Math.round(r.height)];
    });
    assert.ok(caixa[0] >= 44 && caixa[1] >= 44, `matriz: ${caixa}`);
    await aba(page, 'produtos');
    await page.click('#add-btn');
    assert.deepEqual(await alvosPequenos(page), [], 'novo produto');
  }));

test('A11Y5: cadastrar produto só com o teclado', () =>
  comApp(async ({ page }) => {
    await aba(page, 'produtos');
    await page.locator('#page-title').focus();
    await tabAte(page, '#add-btn');
    await page.keyboard.press('Enter');
    await tabAte(page, '#input-name');
    await page.keyboard.type('Grampeador de mesa');
    await tabAte(page, '#input-sku');
    await page.keyboard.type('ESC-300');
    await tabAte(page, '#input-price');
    await page.keyboard.type('35.5');
    await tabAte(page, '#input-stock');
    await page.keyboard.type('6');
    await page.keyboard.press('Enter');
    await page.locator('#product-dialog').waitFor({ state: 'hidden' });
    await h.esperarToast(page, 'Produto cadastrado.');
    assert.equal(await h.saldoDe(page, 'Grampeador de mesa'), '6');
  }));

test('A11Y6: registrar movimentação só com o teclado', () =>
  comApp(async ({ page }) => {
    await aba(page, 'movimentacoes');
    await page.locator('#page-title').focus();
    await tabAte(page, '#move-btn');
    await page.keyboard.press('Enter');
    await page.locator('#movement-dialog[open]').waitFor();
    await tabAte(page, '#move-type');
    await page.keyboard.press('ArrowDown'); // Entrada -> Saída
    assert.equal(await page.inputValue('#move-type'), 'saida');
    await tabAte(page, '#move-quantity');
    await page.keyboard.press('Control+A');
    await page.keyboard.type('1');
    await tabAte(page, '#movement-save-btn');
    await page.keyboard.press('Enter');
    await page.locator('#movement-dialog').waitFor({ state: 'hidden' });
    assert.equal(await h.linhasHistorico(page), 4);
  }));

test('A11Y7: Esc fecha o diálogo e excluir funciona só com o teclado', () =>
  comApp(async ({ page }) => {
    await aba(page, 'produtos');
    const antes = await page.locator('#product-table tr').count();
    await page.locator('#page-title').focus();
    await tabAte(page, '#product-table [data-remove="2"]');
    await page.keyboard.press('Enter');
    await page.locator('#remove-dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#remove-dialog').waitFor({ state: 'hidden' });
    // O foco volta para o botão que abriu o diálogo.
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.remove),
      '2',
    );
    await page.keyboard.press('Enter');
    await page.locator('#remove-dialog[open]').waitFor();
    await page.waitForFunction(
      () => document.activeElement?.id === 'remove-cancel-btn',
    );
    await tabAte(page, '#remove-confirm-btn');
    await page.keyboard.press('Enter');
    await page.locator('#remove-dialog').waitFor({ state: 'hidden' });
    await page.waitForFunction(
      (n) => document.querySelectorAll('#product-table tr').length === n,
      antes - 1,
    );
  }));

test('A11Y8: avisos anunciados por leitor de tela', () =>
  comApp(async ({ page }) => {
    assert.equal(await page.getAttribute('#toast', 'aria-live'), 'polite');
    for (const id of ['login-erro', 'input-name-error', 'move-quantity-error'])
      assert.equal(await page.getAttribute(`#${id}`, 'role'), 'alert', id);
    // Aviso de erro entra como alert; os demais, como status.
    await aba(page, 'movimentacoes');
    await h.abrirDialogoMovimentacao(page);
    await page.selectOption('#move-type', 'saida');
    await page.fill('#move-quantity', '9999');
    await page.click('#movement-save-btn');
    await page.locator('#move-quantity-error').waitFor({ state: 'visible' });
    assert.notEqual(await h.texto(page, '#move-quantity-error'), '');
  }));

test('A11Y9: Esc e Enter rápidos reabrem a exclusão sem perder o produto', () =>
  comApp(async ({ page }) => {
    await aba(page, 'produtos');
    await h.abrirExclusao(page, 2);
    // Fechar e reabrir na mesma tarefa: o evento close chega depois da
    // reabertura e não pode apagar o produto do diálogo novo.
    await page.evaluate(() => {
      document.getElementById('remove-dialog').close();
      document.querySelector('#product-table [data-remove="2"]').click();
    });
    await page.click('#remove-confirm-btn');
    await page.locator('#remove-dialog').waitFor({ state: 'hidden' });
    await h.esperarToast(page, 'Produto excluído.');
  }));
