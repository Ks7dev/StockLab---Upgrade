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

const irParaProdutos = (page) =>
  page.click('.navegacao__link[data-tab="produtos"]');
// Dados que o servidor guarda agora. "Grava" = outro navegador alterou o servidor
// (a tela desta aba continua com a leitura anterior, até recarregar).
const gravado = async () => h.estado();
const grava = (_page, d) => h.semear(d);
const nadaGravado = async () =>
  assert.deepStrictEqual(
    h.estado(),
    h.exemplo(),
    'nada deve ter sido gravado no servidor',
  );
// Espera o aviso de "produto não encontrado" (a resposta 404 chega depois do clique).
const esperarNaoEncontrado = (page) =>
  page.locator('#remove-alert').waitFor({ state: 'visible' });
const toast = (page) => h.toast(page);
const aberto = (page) =>
  page.$eval('#remove-dialog', (el) => el.hasAttribute('open'));
const visivel = (page, sel) => page.locator(sel).isVisible();
// O evento "close" do <dialog> é assíncrono: espera o foco chegar.
const focoEm = (page, sel) =>
  page.waitForFunction(
    (s) => document.activeElement === document.querySelector(s),
    sel,
    { timeout: 2000 },
  );
const vazio = async (page, sel) =>
  assert.equal(await page.locator(sel).evaluate((el) => el.textContent), '');

// Contraste WCAG entre duas cores computadas "rgb(r, g, b)".
function luminancia(cor) {
  const [r, g, b] = cor
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map(Number)
    .map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
const cores = (page, sel) =>
  page.locator(sel).evaluate((el) => {
    const s = getComputedStyle(el);
    return { cor: s.color, fundo: s.backgroundColor };
  });
async function exigeContraste(page, sel, fundoFixo) {
  const { cor, fundo } = await cores(page, sel);
  const c = contraste(cor, fundoFixo ?? fundo);
  assert.ok(
    c >= 4.5,
    `${sel}: ${c.toFixed(2)}:1 (${cor} sobre ${fundoFixo ?? fundo})`,
  );
}

const DESC_WEBCAM =
  'Excluir Webcam Full HD (INF-108)? Esta ação não pode ser desfeita.';
const DESC_MOUSE =
  'Excluir Mouse sem fio Pro (ACE-202)? Esta ação não pode ser desfeita.';
const AVISO_1 =
  'Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".';
const AVISO_2 =
  'Este produto tem 2 movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido".';
const NAO_ENCONTRADO =
  'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.';
const ERRO_500 = 'Erro interno do servidor.';

const NOTEBOOK = {
  id: 1,
  name: 'Notebook Slim 14',
  sku: 'INF-101',
  category: 'Informática',
  price: 2899.9,
  stock: 7,
};
const WEBCAM = {
  id: 8,
  name: 'Webcam Full HD',
  sku: 'INF-108',
  category: 'Informática',
  price: 249.0,
  stock: 0,
};
const MOVS_INICIAIS = [
  {
    id: 1,
    produtoId: 2,
    type: 'saida',
    quantity: 2,
    note: 'Venda balcão',
    date: '2026-11-18T10:05:00',
  },
  {
    id: 2,
    produtoId: 6,
    type: 'entrada',
    quantity: 12,
    note: 'Reposição',
    date: '2026-11-18T11:20:00',
  },
  {
    id: 3,
    produtoId: 5,
    type: 'saida',
    quantity: 1,
    note: 'Pedido 387',
    date: '2026-11-19T14:40:00',
  },
];
const soNotebook = { products: [NOTEBOOK], movements: [] };

test('EX1 Excluir abre o diálogo sem apagar (T4.1)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 8);
    assert.equal(await aberto(page), true);
    assert.equal(
      await page
        .getByRole('alertdialog', { name: 'Excluir produto?' })
        .isVisible(),
      true,
    );
    assert.equal(await h.texto(page, '#remove-dialog-desc'), DESC_WEBCAM);
    assert.equal(await visivel(page, '#remove-warning'), false);
    await vazio(page, '#remove-warning');
    assert.equal(await visivel(page, '#remove-confirm-btn'), true);
    assert.equal(await h.texto(page, '#remove-confirm-btn'), 'Excluir produto');
    assert.equal(await visivel(page, '#remove-cancel-btn'), true);
    assert.equal(await visivel(page, '#remove-close-btn'), false);
    assert.equal(await visivel(page, '#remove-alert'), false);
    await focoEm(page, '#remove-cancel-btn');
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    assert.equal(await h.texto(page, '#metric-products'), '8');
    await nadaGravado(page);
    assert.notEqual(await toast(page), 'Produto excluído.');
  }));

test('EX2 Cancelar e ✕ fecham sem apagar (T4.2)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 8);
    await page.click('#remove-cancel-btn');
    assert.equal(await aberto(page), false);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    await nadaGravado(page);
    await focoEm(page, '#product-table [data-remove="8"]');

    await h.abrirExclusao(page, 8);
    await page.click('#remove-dialog .dialogo__fechar');
    assert.equal(await aberto(page), false);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    await nadaGravado(page);
    await focoEm(page, '#product-table [data-remove="8"]');
  }));

test('EX3 confirmar exclui no servidor e persiste ao recarregar (T4.3)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.excluirProduto(page, 8);
    assert.equal(await toast(page), 'Produto excluído.');
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      0,
    );
    assert.equal(await h.texto(page, '#metric-products'), '7');
    const dados = await gravado(page);
    assert.equal(dados.products.length, 7);
    assert.equal(
      dados.products.some((p) => p.id === 8),
      false,
    );
    assert.deepStrictEqual(dados.movements, MOVS_INICIAIS);
    assert.equal(dados.proximoIdProduto, 9);
    await focoEm(page, '#product-table [data-remove="7"]');
    await h.recarregar(page);
    await irParaProdutos(page);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      0,
    );
    assert.equal(
      await page.locator('#product-table [data-remove="7"]').count(),
      1,
    );
  }));

test('EX3b sem linhas restantes o foco vai para a busca', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.fill('#search-input', 'Webcam');
    await h.excluirProduto(page, 8);
    assert.match(
      await h.texto(page, '#product-table'),
      /Nenhum produto encontrado para 'Webcam'\./,
    );
    await focoEm(page, '#search-input');
  }));

test('EX4 produto com movimentação: aviso, "Excluir mesmo assim" (T4.4)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    assert.equal(await h.texto(page, '#remove-dialog-desc'), DESC_MOUSE);
    assert.equal(await visivel(page, '#remove-warning'), true);
    assert.equal(await h.texto(page, '#remove-warning'), AVISO_1);
    assert.equal(
      await h.texto(page, '#remove-confirm-btn'),
      'Excluir mesmo assim',
    );
    assert.equal(
      await page.getAttribute('#remove-dialog', 'aria-describedby'),
      'remove-dialog-desc remove-warning',
    );
    await page.click('#remove-confirm-btn');
    await page.waitForSelector('#remove-dialog:not([open])', {
      state: 'attached',
    });
    assert.equal(
      await page.locator('#product-table [data-remove="2"]').count(),
      0,
    );
    // Com movimentações, a tela envia confirmar=true e o histórico fica no servidor.
    const dados = await gravado(page);
    assert.equal(
      dados.movements.some((m) => m.produtoId === 2),
      true,
    );
    assert.equal(
      dados.movements.some((m) => 'product' in m),
      false,
    );
    await focoEm(page, '#product-table [data-remove="3"]');
    await page.click('.navegacao__link[data-tab="movimentacoes"]');
    const linha = page.locator('#movement-table tr', {
      has: page.locator('.selo.selo--neutro'),
    });
    assert.equal(await linha.count(), 1);
    assert.equal(
      await linha.locator('.selo.selo--neutro').innerText(),
      'Produto removido',
    );
    assert.equal(
      await linha.locator('.item-lista__detalhe-removido').innerText(),
      'id 2',
    );
    assert.doesNotMatch(
      await h.texto(page, '#movement-table'),
      /Mouse sem fio Pro/,
    );
  }));

test('EX5 aviso no plural com 2 movimentações', () =>
  comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'entrada',
      quantidade: 1,
    });
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    assert.equal(await h.texto(page, '#remove-warning'), AVISO_2);
  }));

test('EX6 reabrir o diálogo limpa o estado anterior', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    assert.equal(await visivel(page, '#remove-warning'), true);
    await page.click('#remove-cancel-btn');
    await h.abrirExclusao(page, 8);
    assert.equal(await visivel(page, '#remove-warning'), false);
    await vazio(page, '#remove-warning');
    assert.equal(await h.texto(page, '#remove-confirm-btn'), 'Excluir produto');
    assert.equal(await h.texto(page, '#remove-dialog-desc'), DESC_WEBCAM);
  }));

test('EX7 teclado e foco visível (T4.5)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.focus('#product-table [data-remove="8"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#remove-dialog[open]');
    await focoEm(page, '#remove-cancel-btn');
    const anel = () =>
      page.evaluate(() => {
        const s = getComputedStyle(document.activeElement);
        return {
          visivel: document.activeElement.matches(':focus-visible'),
          estilo: s.outlineStyle,
          largura: parseFloat(s.outlineWidth),
        };
      });
    let a = await anel();
    assert.equal(a.visivel, true, 'Cancelar com :focus-visible');
    assert.notEqual(a.estilo, 'none');
    assert.ok(a.largura >= 2, `largura do anel: ${a.largura}`);

    await page.keyboard.press('Tab');
    await focoEm(page, '#remove-confirm-btn');
    a = await anel();
    assert.equal(a.visivel, true, 'Excluir com :focus-visible');
    assert.notEqual(a.estilo, 'none');
    assert.ok(a.largura >= 2, `largura do anel: ${a.largura}`);

    await page.keyboard.press('Shift+Tab');
    await focoEm(page, '#remove-cancel-btn');

    await page.keyboard.press('Escape');
    assert.equal(await aberto(page), false);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    await nadaGravado(page);
    await focoEm(page, '#product-table [data-remove="8"]');

    await page.keyboard.press('Enter');
    await page.waitForSelector('#remove-dialog[open]');
    await focoEm(page, '#remove-cancel-btn');
    await page.keyboard.press('Enter');
    assert.equal(await aberto(page), false);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    await nadaGravado(page);
  }));

test('EX8 dois navegadores: movimentação do outro não é sobrescrita', async () => {
  const { context, page: abaA, erros } = await h.abrirApp(browser);
  try {
    const abaB = await context.newPage();
    const errosB = [];
    abaB.on('pageerror', (e) => errosB.push(e));
    await abaB.goto(h.URL_APP);
    await h.entrar(abaB);
    await irParaProdutos(abaA);
    await h.abrirExclusao(abaA, 8);
    await h.registrarMovimentacao(abaB, {
      produtoId: 6,
      tipo: 'entrada',
      quantidade: 5,
    });
    await h.confirmarExclusao(abaA);
    assert.equal(await toast(abaA), 'Produto excluído.');
    const dados = await gravado(abaA);
    assert.equal(dados.products.length, 7);
    assert.equal(
      dados.products.some((p) => p.id === 8),
      false,
    );
    assert.equal(dados.products.find((p) => p.id === 6).stock, 33);
    assert.equal(dados.movements.length, 4);
    assert.equal(erros.length + errosB.length, 0);
  } finally {
    await context.close();
  }
});

test('EX9 lista defasada: confirmar decide sobre o que o servidor tem', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 8);
    await grava(page, { products: [NOTEBOOK, WEBCAM], movements: [] });
    await h.confirmarExclusao(page);
    await h.esperarEnvio(page);
    assert.deepStrictEqual(await gravado(page), {
      ...soNotebook,
      proximoIdProduto: 9,
      proximoIdMovimentacao: 1,
    });
    assert.equal(await toast(page), 'Produto excluído.');
    assert.equal(await page.locator('#product-table [data-remove]').count(), 1);
  }));

test('EX10 produto excluído por outro navegador com o diálogo aberto', async () => {
  const { context, page: abaA, erros } = await h.abrirApp(browser);
  try {
    const abaB = await context.newPage();
    const errosB = [];
    abaB.on('pageerror', (e) => errosB.push(e));
    await abaB.goto(h.URL_APP);
    await h.entrar(abaB);
    await irParaProdutos(abaA);
    await h.abrirExclusao(abaA, 2);
    await irParaProdutos(abaB);
    await h.excluirProduto(abaB, 2);
    await h.registrarMovimentacao(abaB, {
      produtoId: 6,
      tipo: 'entrada',
      quantidade: 1,
    });
    const emB = await gravado(abaB);
    // Sem sincronização ao vivo: A ainda mostra o produto até o servidor responder 404.
    assert.equal(
      await abaA.locator('#product-table [data-remove="2"]').count(),
      1,
    );
    await abaA.click('#remove-confirm-btn');
    await esperarNaoEncontrado(abaA);

    assert.equal(await visivel(abaA, '#remove-alert'), true);
    assert.equal(await h.texto(abaA, '#remove-alert'), NAO_ENCONTRADO);
    assert.equal(await visivel(abaA, '#remove-dialog-desc'), false);
    await vazio(abaA, '#remove-dialog-desc');
    assert.equal(await visivel(abaA, '#remove-warning'), false);
    await vazio(abaA, '#remove-warning');
    assert.equal(await visivel(abaA, '#remove-cancel-btn'), false);
    assert.equal(await visivel(abaA, '#remove-confirm-btn'), false);
    assert.equal(await visivel(abaA, '#remove-close-btn'), true);
    await focoEm(abaA, '#remove-close-btn');
    assert.equal(await aberto(abaA), true);
    assert.notEqual(await toast(abaA), 'Produto excluído.');
    assert.deepStrictEqual(await gravado(abaA), emB);

    // A tela releu o servidor: o produto sumiu da lista.
    assert.equal(
      await abaA.locator('#product-table [data-remove="2"]').count(),
      0,
    );
    await abaA.click('#remove-close-btn');
    assert.equal(await aberto(abaA), false);
    await focoEm(abaA, '#product-table [data-remove="3"]');
    assert.deepStrictEqual(await gravado(abaA), emB);
    assert.equal(erros.length + errosB.length, 0);
  } finally {
    await context.close();
  }
});

test('EX11 não encontrado ao confirmar (a API responde 404)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    await grava(page, soNotebook);
    await page.click('#remove-confirm-btn');
    await esperarNaoEncontrado(page);
    assert.equal(await visivel(page, '#remove-alert'), true);
    assert.equal(await h.texto(page, '#remove-alert'), NAO_ENCONTRADO);
    assert.deepStrictEqual(await gravado(page), {
      ...soNotebook,
      proximoIdProduto: 2,
      proximoIdMovimentacao: 1,
    });
    assert.notEqual(await toast(page), 'Produto excluído.');
    assert.equal(
      await page.locator('#product-table [data-remove="2"]').count(),
      0,
    );
  }));

test('EX12 não encontrado já ao abrir (linha defasada na tela)', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await grava(page, soNotebook);
    // Ao voltar para a janela a tela relê o servidor e o produto 8 some da lista.
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    );
    await page.waitForFunction(
      () => !document.querySelector('#product-table [data-remove="8"]'),
    );
    // Uma linha antiga que sobrou no DOM (forçada aqui) abre direto o aviso.
    await page.evaluate(() =>
      document
        .querySelector('#product-table tr td:last-child')
        .insertAdjacentHTML('beforeend', '<button data-remove="8">x</button>'),
    );
    await page.click('#product-table [data-remove="8"]');
    await page.waitForSelector('#remove-dialog[open]');
    assert.equal(await visivel(page, '#remove-alert'), true);
    assert.equal(await h.texto(page, '#remove-alert'), NAO_ENCONTRADO);
    assert.equal(await visivel(page, '#remove-confirm-btn'), false);
    assert.equal(await visivel(page, '#remove-close-btn'), true);
    await focoEm(page, '#remove-close-btn');
    assert.deepStrictEqual(await gravado(page), {
      ...soNotebook,
      proximoIdProduto: 2,
      proximoIdMovimentacao: 1,
    });
  }));

test('EX13 reabrir depois de "não encontrado" restaura o diálogo', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    await grava(page, soNotebook);
    await page.click('#remove-confirm-btn');
    await esperarNaoEncontrado(page);
    await page.click('#remove-close-btn');
    assert.equal(await aberto(page), false);
    await h.abrirExclusao(page, 1);
    assert.equal(await visivel(page, '#remove-alert'), false);
    await vazio(page, '#remove-alert');
    assert.equal(await visivel(page, '#remove-dialog-desc'), true);
    assert.equal(
      await h.texto(page, '#remove-dialog-desc'),
      'Excluir Notebook Slim 14 (INF-101)? Esta ação não pode ser desfeita.',
    );
    assert.equal(await visivel(page, '#remove-cancel-btn'), true);
    assert.equal(await visivel(page, '#remove-confirm-btn'), true);
    assert.equal(await h.texto(page, '#remove-confirm-btn'), 'Excluir produto');
    assert.equal(await visivel(page, '#remove-close-btn'), false);
    await focoEm(page, '#remove-cancel-btn');
  }));

test('EX14 a API falha (500): sem sucesso falso, o diálogo continua e o produto também', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.route('**/api/produtos/8*', (rota) =>
      rota.request().method() === 'DELETE'
        ? rota.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({
              erro: { mensagem: ERRO_500, campo: null },
            }),
          })
        : rota.continue(),
    );
    await h.abrirExclusao(page, 8);
    await page.click('#remove-confirm-btn');
    await h.esperarEnvio(page);
    await h.esperarToast(page, ERRO_500);
    assert.equal(await h.toast(page), ERRO_500);
    // Erro sem campo: aviso de erro e o diálogo continua aberto para tentar de novo.
    assert.equal(await aberto(page), true);
    assert.equal(await page.locator('#remove-confirm-btn').isEnabled(), true);
    assert.equal(
      await page.locator('#product-table [data-remove="8"]').count(),
      1,
    );
    assert.equal(await h.texto(page, '#metric-products'), '8');
    await nadaGravado(page);
    await page.click('#remove-cancel-btn');
    await focoEm(page, '#product-table [data-remove="8"]');
  }));

test('EX15 acessibilidade e contraste', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    assert.equal(
      await page.$eval('#remove-dialog', (el) => el.tagName),
      'DIALOG',
    );
    assert.equal(
      await page.getAttribute('#remove-dialog', 'role'),
      'alertdialog',
    );
    const rotulo = await page.getAttribute('#remove-dialog', 'aria-labelledby');
    const h2 = await page.$eval('#remove-dialog-title', (el) => ({
      tag: el.tagName,
      txt: el.textContent,
    }));
    assert.equal(rotulo, 'remove-dialog-title');
    assert.deepStrictEqual(h2, { tag: 'H2', txt: 'Excluir produto?' });
    assert.equal(await page.getAttribute('#remove-alert', 'role'), 'alert');
    assert.equal(
      await page.$eval('#remove-confirm-btn', (el) =>
        el.classList.contains('botao--perigo'),
      ),
      true,
    );
    assert.equal(
      (await cores(page, '#remove-confirm-btn')).fundo,
      'rgb(190, 74, 66)',
    );
    const branco = 'rgb(255, 255, 255)';
    assert.equal(
      await page.$eval(
        '#remove-dialog',
        (el) => getComputedStyle(el).backgroundColor,
      ),
      branco,
    );
    await exigeContraste(page, '#remove-confirm-btn');
    await exigeContraste(page, '#remove-warning');
    await exigeContraste(page, '#remove-dialog-desc', branco);

    await grava(page, soNotebook);
    await page.click('#remove-confirm-btn');
    await esperarNaoEncontrado(page);
    assert.equal(await visivel(page, '#remove-alert'), true);
    await exigeContraste(page, '#remove-alert');
  }));

test('EX16 sem corte nem rolagem horizontal a 390 px', () =>
  comApp(
    async ({ page }) => {
      await irParaProdutos(page);
      const confere = async (sels) => {
        const cx = await page.locator('#remove-dialog').boundingBox();
        assert.ok(cx.x >= 0 && cx.x + cx.width <= 390, JSON.stringify(cx));
        for (const sel of sels) {
          assert.equal(await visivel(page, sel), true, sel);
          const b = await page.locator(sel).boundingBox();
          assert.ok(
            b.x >= cx.x && b.x + b.width <= cx.x + cx.width,
            `${sel} fora do diálogo: ${JSON.stringify({ b, cx })}`,
          );
        }
        assert.ok(
          (await page.evaluate(() => document.documentElement.scrollWidth)) <=
            390,
        );
      };
      await h.abrirExclusao(page, 8);
      await confere([
        '#remove-dialog-desc',
        '#remove-cancel-btn',
        '#remove-confirm-btn',
      ]);
      await page.click('#remove-cancel-btn');

      await h.abrirExclusao(page, 2);
      await confere([
        '#remove-dialog-desc',
        '#remove-warning',
        '#remove-cancel-btn',
        '#remove-confirm-btn',
      ]);
      for (const sel of ['#remove-cancel-btn', '#remove-confirm-btn'])
        assert.equal(
          await page.$eval(sel, (el) => el.scrollWidth <= el.clientWidth),
          true,
          `${sel} cortado`,
        );
      await grava(page, soNotebook);
      await page.click('#remove-confirm-btn');
      await esperarNaoEncontrado(page);
      await confere(['#remove-alert', '#remove-close-btn']);
    },
    { viewport: { width: 390, height: 844 } },
  ));

test('EX17 os outros diálogos e o reset continuam funcionando', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await h.abrirExclusao(page, 2);
    await page.click('#remove-cancel-btn');
    await page.click('#product-table [data-edit="2"]');
    await page.waitForSelector('#product-dialog[open]');
    assert.equal(
      await h.texto(page, '#product-dialog-title'),
      'Editar produto',
    );
    assert.equal(await aberto(page), false);
    await page.click('#product-cancel-btn');

    await h.abrirDialogoMovimentacao(page);
    assert.equal(await h.dialogoAberto(page), true);
    await page.click('#movement-dialog .botao.botao--fantasma');
    assert.equal(await h.dialogoAberto(page), false);

    await irParaProdutos(page);
    await h.excluirProduto(page, 8);
    assert.equal(await h.texto(page, '#metric-products'), '7');
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    await h.esperarEnvio(page);
    await page.waitForFunction(
      () =>
        document.querySelectorAll('#product-table [data-remove]').length === 8,
    );
    assert.equal(await h.texto(page, '#metric-products'), '8');
  }));

test('EX18 nome com HTML aparece como texto', () =>
  comApp(async ({ page }) => {
    const nome = '<img src=x onerror="window.__xss=1"><b>X</b>';
    await grava(page, {
      products: [
        NOTEBOOK,
        {
          id: 9,
          name: nome,
          sku: 'XSS-1',
          category: 'Escritório',
          price: 1,
          stock: 1,
        },
      ],
      movements: [],
    });
    await h.recarregar(page);
    await irParaProdutos(page);
    await h.abrirExclusao(page, 9);
    assert.equal(
      await h.texto(page, '#remove-dialog-desc'),
      `Excluir ${nome} (XSS-1)? Esta ação não pode ser desfeita.`,
    );
    assert.equal(
      await page
        .locator('#remove-dialog-desc img, #remove-dialog-desc b')
        .count(),
      0,
    );
    assert.equal(await page.evaluate(() => window.__xss), undefined);
  }));
