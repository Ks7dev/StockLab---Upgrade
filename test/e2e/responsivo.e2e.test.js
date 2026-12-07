'use strict';
// CSS responsivo mobile-first (cartão 20, issue #22): 360, 768 e 1280 px sem
// rolagem horizontal, tabelas em cartões no celular, navegação com todas as
// abas à vista e diálogos que cabem na tela.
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

const LARGURAS = [
  { largura: 360, altura: 740 },
  { largura: 768, altura: 1024 },
  { largura: 1280, altura: 800 },
];

async function comApp(viewport, fn) {
  const app = await h.abrirApp(browser, {
    viewport: { width: viewport.largura, height: viewport.altura },
  });
  try {
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}

const ABAS = ['inicio', 'produtos', 'movimentacoes', 'sobre', 'perfil'];
const SUBABAS = ['meu-perfil', 'usuarios', 'liberacao'];
const aba = (page, nome) => page.click(`.navegacao__link[data-tab="${nome}"]`);

// Quanto a página passa da largura da janela (0 = não rola na horizontal).
const sobra = (page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

for (const v of LARGURAS) {
  test(`RS1 (${v.largura} px): nenhuma aba rola na horizontal`, () =>
    comApp(v, async ({ page }) => {
      for (const nome of ABAS) {
        await aba(page, nome);
        assert.equal(await sobra(page), 0, `aba ${nome}`);
      }
      for (const sub of SUBABAS) {
        await page.click(`#cfg-aba-${sub}`);
        assert.equal(await sobra(page), 0, `Configurações › ${sub}`);
      }
    }));
}

test('RS2 (360 px): produtos e histórico viram cartões com o rótulo de cada campo', () =>
  comApp(LARGURAS[0], async ({ page }) => {
    for (const [nome, cabecalhos] of [
      [
        'produtos',
        [
          'Produto',
          'Categoria',
          'Valor unitário',
          'Em estoque',
          'Situação',
          'Ações',
        ],
      ],
      [
        'movimentacoes',
        ['Data', 'Produto', 'Operação', 'Quantidade', 'Observação'],
      ],
    ]) {
      await aba(page, nome);
      const r = await page.evaluate((id) => {
        const tabela = document.querySelector(`#tab-${id} table`);
        const linhas = [...tabela.querySelectorAll('tbody tr')];
        const largura = document.documentElement.clientWidth;
        return {
          thead: tabela.querySelector('thead').getBoundingClientRect().height,
          papeis: [
            tabela.getAttribute('role'),
            tabela.querySelector('tbody tr').getAttribute('role'),
            tabela.querySelector('tbody td').getAttribute('role'),
            tabela.querySelector('th').getAttribute('role'),
          ],
          linhas: linhas.map((tr) => {
            const caixa = tr.getBoundingClientRect();
            return {
              display: getComputedStyle(tr).display,
              cabe: caixa.left >= 0 && caixa.right <= largura,
              rotulos: [...tr.cells].map((td) =>
                getComputedStyle(td, '::before').content.replace(/"/g, ''),
              ),
            };
          }),
        };
      }, nome);
      // Cabeçalho fora da vista (1 px), mas ainda lido pelo leitor de tela,
      // com os papéis de tabela explícitos.
      assert.ok(r.thead <= 1, `${nome}: cabeçalho com ${r.thead} px`);
      assert.deepEqual(
        r.papeis,
        ['table', 'row', 'cell', 'columnheader'],
        `${nome}: papéis`,
      );
      assert.ok(r.linhas.length > 0, `${nome}: tem linhas`);
      for (const [i, l] of r.linhas.entries()) {
        assert.equal(l.display, 'block', `${nome} linha ${i}: cartão`);
        assert.ok(l.cabe, `${nome} linha ${i}: cabe na largura`);
        assert.deepEqual(l.rotulos, cabecalhos, `${nome} linha ${i}: rótulos`);
      }
    }
  }));

test('RS3 (360 px): todas as abas ficam à vista no menu e abrem com um toque', () =>
  comApp(LARGURAS[0], async ({ page }) => {
    const links = await page.evaluate(() =>
      [...document.querySelectorAll('.navegacao__link')].map((a) => {
        const r = a.getBoundingClientRect();
        return {
          aba: a.dataset.tab,
          dentro: r.left >= 0 && r.right <= window.innerWidth && r.top >= 0,
          altura: r.height,
        };
      }),
    );
    assert.deepEqual(
      links.map((l) => l.aba),
      ABAS,
    );
    for (const l of links) {
      assert.ok(l.dentro, `${l.aba}: dentro da tela sem rolar o menu`);
      assert.ok(l.altura >= 44, `${l.aba}: altura ${l.altura}`);
    }
    for (const nome of ABAS) {
      await aba(page, nome);
      assert.equal(
        await page.isVisible(`#tab-${nome}`),
        true,
        `aba ${nome} aberta`,
      );
    }
  }));

// Diálogo inteiro na largura da janela e cada botão de ação alcançável (dentro
// do diálogo e da tela depois de rolar até ele).
async function dialogoCabe(page, id, botoes) {
  const largura = await page.evaluate(
    () => document.documentElement.clientWidth,
  );
  const c = await page.locator(`#${id}`).boundingBox();
  assert.ok(
    c.x >= 0 && c.x + c.width <= largura,
    `${id}: x=${c.x} largura=${c.width}`,
  );
  assert.ok(
    c.y >= 0 && c.y + c.height <= 740,
    `${id}: y=${c.y} altura=${c.height}`,
  );
  for (const b of botoes) {
    await page.locator(`#${b}`).scrollIntoViewIfNeeded();
    const r = await page.locator(`#${b}`).boundingBox();
    assert.ok(
      r.x >= c.x && r.x + r.width <= c.x + c.width,
      `${b}: x=${r.x} largura=${r.width}`,
    );
    assert.ok(r.y >= 0 && r.y + r.height <= 740, `${b}: y=${r.y}`);
    // E dentro da caixa do diálogo (o diálogo rola por dentro, não corta).
    const d = await page.locator(`#${id}`).boundingBox();
    assert.ok(
      r.y >= d.y && r.y + r.height <= d.y + d.height,
      `${b}: y=${r.y} fora do diálogo (${d.y}–${d.y + d.height})`,
    );
  }
  assert.equal(await sobra(page), 0, `${id}: sem rolagem horizontal`);
}

test('RS4 (360 px): os diálogos cabem na tela sem cortar botões', () =>
  comApp(LARGURAS[0], async ({ page }) => {
    await aba(page, 'produtos');
    await page.click('#add-btn');
    await dialogoCabe(page, 'product-dialog', [
      'product-cancel-btn',
      'product-save-btn',
    ]);
    await page.click('#product-cancel-btn');

    const id = await page.getAttribute(
      '#product-table [data-ajustar]',
      'data-ajustar',
    );
    await page.click(`#product-table [data-ajustar="${id}"]`);
    await page.waitForSelector('#ajuste-dialog[open]');
    await dialogoCabe(page, 'ajuste-dialog', [
      'ajuste-cancel-btn',
      'ajuste-save-btn',
    ]);
    await page.click('#ajuste-cancel-btn');

    await h.abrirExclusao(page, id);
    await dialogoCabe(page, 'remove-dialog', [
      'remove-cancel-btn',
      'remove-confirm-btn',
    ]);
    await page.click('#remove-cancel-btn');

    await h.abrirDialogoMovimentacao(page);
    await dialogoCabe(page, 'movement-dialog', ['movement-save-btn']);
  }));
