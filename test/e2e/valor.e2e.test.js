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

// toLocaleString usa NBSP entre "R$" e o número: normaliza para espaço comum.
const valor = async (page) =>
  (await h.texto(page, '#metric-value')).replace(/\s/g, ' ');
const legenda = (page) =>
  page
    .locator('.cartao-resumo', { has: page.locator('#metric-value') })
    .locator('.cartao-resumo__legenda');
const irParaProdutos = (page) =>
  page.click('.navegacao__link[data-tab="produtos"]');

test('EV1 carga (T2.1): valor, legenda e demais cards', () =>
  comApp(async ({ page }) => {
    assert.equal(await valor(page), 'R$ 25.072,00');
    assert.equal(
      (await legenda(page).textContent()).trim(),
      'Soma de preço × quantidade em estoque.',
    );
    const titulo = await page
      .locator('.cartao-resumo', { has: page.locator('#metric-value') })
      .locator('.cartao-resumo__titulo')
      .textContent();
    assert.match(titulo, /Valor em estoque/);
    assert.equal(await h.texto(page, '#metric-products'), '8');
    assert.equal(await h.texto(page, '#metric-units'), '61');
    assert.equal(await h.texto(page, '#metric-alerts'), '4');
  }));

test('EV2 saída de 2 do Mouse (T2.2)', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 2,
    });
    assert.equal(await valor(page), 'R$ 24.892,20');
    assert.equal(await h.texto(page, '#metric-units'), '59');
  }));

test('EV3 entrada de 12 da Caneta (T2.3)', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 6,
      tipo: 'entrada',
      quantidade: 12,
    });
    assert.equal(await valor(page), 'R$ 25.166,80');
    assert.equal(await h.texto(page, '#metric-units'), '73');
  }));

test('EV4 excluir todos os produtos (T2.4): R$ 0,00 sem sinal', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    const botoes = page.locator('#product-table [data-remove]');
    let restantes = await botoes.count();
    assert.equal(restantes, 8);
    while (restantes > 0) {
      const id = await botoes.first().getAttribute('data-remove');
      await h.excluirProduto(page, id);
      restantes -= 1;
      await page.waitForFunction(
        (n) =>
          document.querySelectorAll('#product-table [data-remove]').length ===
          n,
        restantes,
      );
    }
    const v = await valor(page);
    assert.equal(v, 'R$ 0,00');
    assert.ok(!v.includes('-'), `sinal negativo: ${v}`);
    assert.equal(await h.texto(page, '#metric-products'), '0');
    assert.equal(await h.texto(page, '#metric-units'), '0');
  }));

test('EV5 persistência: valor se mantém após recarregar', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 2,
    });
    await h.recarregar(page);
    assert.equal(await valor(page), 'R$ 24.892,20');
  }));

test('EV6 edição do Mouse: o preço muda o valor; o estoque é só leitura', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.click('[data-edit="2"]');
    // O saldo só muda por movimentação (a API não aceita mudar o estoque na edição).
    assert.equal(
      await page.locator('#input-stock').getAttribute('readonly'),
      '',
    );
    assert.equal(await page.locator('#input-stock-hint').isVisible(), true);
    // Mesmo forçando um valor no campo, o estoque enviado é nenhum: o saldo continua 3.
    await page.evaluate(() => {
      document.getElementById('input-stock').value = '5';
    });
    await page.fill('#input-price', '100');
    await page.click('#product-form button[type="submit"]');
    await h.esperarEnvio(page);
    assert.equal(await valor(page), 'R$ 25.102,30');
    assert.equal(await h.texto(page, '#metric-units'), '61');
    const mouse = h.estado().products.find((p) => p.id === 2);
    assert.equal(mouse.stock, 3);
    assert.equal(mouse.price, 100);
  }));

test('EV7 exclusão do Notebook', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.excluirProduto(page, 1);
    assert.equal(await valor(page), 'R$ 4.772,70');
  }));

test('EV8 cadastro de produto de R$ 10 com 10 unidades', () =>
  comApp(async ({ page }) => {
    await page.click('#add-btn');
    await page.fill('#input-name', 'Produto Teste');
    await page.fill('#input-sku', 'TST-001');
    await page.fill('#input-price', '10');
    await page.fill('#input-stock', '10');
    await page.click('#product-form button[type="submit"]');
    await h.esperarEnvio(page);
    assert.equal(await valor(page), 'R$ 25.172,00');
  }));

test('EV9 "Restaurar dados" volta ao valor inicial', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 2,
    });
    assert.equal(await valor(page), 'R$ 24.892,20');
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    await h.esperarEnvio(page);
    assert.equal(await valor(page), 'R$ 25.072,00');
  }));

test('EV10 dois navegadores: ao voltar para a aba, o valor é relido do servidor', async () => {
  const { context, page: abaA, erros } = await h.abrirApp(browser);
  try {
    const abaB = await context.newPage();
    const errosB = [];
    abaB.on('pageerror', (e) => errosB.push(e));
    await abaB.goto(h.URL_APP);
    await h.entrar(abaB);

    await h.registrarMovimentacao(abaB, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 2,
    });
    // Sem sincronização ao vivo: A só muda ao voltar o foco (visibilitychange).
    assert.equal(await valor(abaA), 'R$ 25.072,00');
    await abaA.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    );
    await abaA.waitForFunction(() =>
      document.getElementById('metric-value').textContent.includes('24.892,20'),
    );
    assert.equal(await valor(abaA), 'R$ 24.892,20');
    assert.equal(erros.length + errosB.length, 0);
  } finally {
    await context.close();
  }
});

test('EV11 dados adulterados no servidor não geram NaN nem negativo', () =>
  comApp(async ({ page }) => {
    const base = { category: 'Informática', stock: 3 };
    await h.semear({
      products: [
        { id: 101, name: 'A', sku: 'A-1', price: '89.9', ...base },
        { id: 102, name: 'B', sku: 'B-1', price: 'abc', ...base },
        { id: 103, name: 'C', sku: 'C-1', price: null, ...base },
        { id: 104, name: 'D', sku: 'D-1', price: -5, ...base },
        { id: 105, name: 'E', sku: 'E-1', ...base },
        { id: 106, name: 'F', sku: 'F-1', price: 10, ...base },
        { id: 107, name: 'G', sku: 'G-1', price: 0.1, ...base },
      ],
      movements: [],
    });
    await h.recarregar(page);
    const v = await valor(page);
    assert.equal(v, 'R$ 30,30');
    assert.doesNotMatch(v, /NaN/);
    assert.doesNotMatch(v, /-R\$/);
  }));

test('EV12 celular (390 px): card visível e sem rolagem horizontal', () =>
  comApp(
    async ({ page }) => {
      await page.locator('#metric-value').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#metric-value').isVisible(), true);
      const largura = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      assert.ok(largura <= 390, `scrollWidth ${largura} > 390`);
    },
    { viewport: { width: 390, height: 844 } },
  ));

// Achado da validação visual: "R$ 25.072,00" quebrava no meio do número
// ("R$ 25.072,0" / "0") em cards estreitos. O número precisa caber em 1 linha.
for (const largura of [1440, 1280, 1100, 800, 701, 390, 360]) {
  test(`EV13 valor em uma única linha e dentro do card (${largura} px)`, () =>
    comApp(
      async ({ page }) => {
        const m = await page.evaluate(() => {
          const num = document.getElementById('metric-value');
          const card = num.closest('.cartao-resumo').getBoundingClientRect();
          const fonte = parseFloat(getComputedStyle(num).fontSize);
          const caixa = num.getBoundingClientRect();
          return {
            fonte,
            altura: caixa.height,
            direita: caixa.right,
            cardDireita: card.right,
            larguraTexto: num.scrollWidth,
            larguraCaixa: num.clientWidth,
          };
        });
        assert.ok(
          m.altura <= m.fonte * 1.5,
          `valor quebrou em mais de uma linha (altura ${m.altura}px, fonte ${m.fonte}px)`,
        );
        assert.ok(
          m.larguraTexto <= m.larguraCaixa,
          `texto (${m.larguraTexto}px) maior que a caixa (${m.larguraCaixa}px)`,
        );
        assert.ok(m.direita <= m.cardDireita, 'valor ultrapassa o card');
        assert.ok(m.fonte >= 16, `fonte ${m.fonte}px abaixo do mínimo legível`);
      },
      { viewport: { width: largura, height: 800 } },
    ));
}
