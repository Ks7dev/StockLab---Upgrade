'use strict';
// Cartão 22: o histórico e o painel mostram movimentações de ajuste e o diálogo
// "Ajuste de inventário" as registra pela API (POST /api/produtos/:id/ajustes).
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
  // Aqui os ajustes são semeados no servidor; o diálogo que os registra é testado abaixo.
  const { context, page, erros, servidor } = await h.abrirApp(browser, {
    dados: dados(),
  });
  try {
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

    // os dados com ajuste foram aceitos (não caíram nos dados de exemplo)
    const { corpo } = await servidor.api('GET', '/api/movimentacoes');
    assert.equal(corpo.length, 3);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

// ---- Diálogo "Ajuste de inventário" (EA2 em diante) ----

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
const MOUSE = 2; // Mouse sem fio Pro, saldo 3 nos dados de exemplo
const botaoAjustar = (page, id = MOUSE) =>
  page.locator(`#product-table [data-ajustar="${id}"]`);
const aberto = (page) =>
  page.$eval('#ajuste-dialog', (el) => el.hasAttribute('open'));
const focoEm = (page, sel) =>
  page.waitForFunction(
    (s) => document.activeElement === document.querySelector(s),
    sel,
    { timeout: 2000 },
  );
const erroDe = (page, id) => page.locator(`#${id}`).textContent();
async function abrirAjuste(page, id = MOUSE) {
  await irParaProdutos(page);
  await botaoAjustar(page, id).click();
  await page.waitForSelector('#ajuste-dialog[open]');
}
async function enviarAjuste(page, saldo, motivo) {
  await page.fill('#ajuste-saldo', saldo);
  await page.fill('#ajuste-motivo', motivo);
  await page.click('#ajuste-save-btn');
}
const nadaGravado = () =>
  assert.deepStrictEqual(
    h.estado(),
    h.exemplo(),
    'nada deve ter sido gravado no servidor',
  );

test('EA2: o botão da linha abre o diálogo com produto, saldo atual, foco na contagem e prévia ao vivo', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    assert.equal(
      await page.inputValue('#ajuste-produto'),
      'Mouse sem fio Pro · ACE-202',
    );
    assert.equal(await page.inputValue('#ajuste-atual'), '3');
    assert.equal(
      await page.locator('#ajuste-produto').getAttribute('readonly'),
      '',
    );
    assert.equal(
      await page.locator('#ajuste-atual').getAttribute('readonly'),
      '',
    );
    await focoEm(page, '#ajuste-saldo');
    assert.equal(await page.inputValue('#ajuste-saldo'), '');
    assert.equal(await erroDe(page, 'ajuste-previa'), '');
    await page.fill('#ajuste-saldo', '10');
    assert.equal(await erroDe(page, 'ajuste-previa'), '3 → 10 (+7)');
    await page.fill('#ajuste-saldo', '1');
    assert.equal(await erroDe(page, 'ajuste-previa'), '3 → 1 (−2)');
    await page.fill('#ajuste-saldo', '2.5');
    assert.equal(await erroDe(page, 'ajuste-previa'), '');
    // a nota sobre o estoque mínimo está no diálogo
    assert.match(
      await page.locator('#ajuste-dialog').innerText(),
      /não entra no consumo médio usado no estoque mínimo/,
    );
    nadaGravado();
  }));

test('EA3: ajuste de 3 para 10 com motivo "Contagem mensal" grava +7, saldo 10 e aparece no histórico', () =>
  comApp(async ({ page, servidor }) => {
    await abrirAjuste(page);
    await enviarAjuste(page, '10', 'Contagem mensal');
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Ajuste registrado.');
    assert.equal(await aberto(page), false);
    assert.equal(await h.saldoDe(page, 'Mouse sem fio Pro'), '10');

    const { corpo } = await servidor.api(
      'GET',
      '/api/movimentacoes?tipo=ajuste',
    );
    assert.equal(corpo.length, 1);
    assert.equal(corpo[0].produtoId, MOUSE);
    assert.equal(corpo[0].quantity, 10);
    assert.equal(corpo[0].saldoAnterior, 3);
    assert.equal(corpo[0].diferenca, 7);
    assert.equal(corpo[0].note, 'Contagem mensal');

    await page.click('.nav-link[data-tab="movimentacoes"]');
    const linha = page
      .locator('#movement-table tr', { hasText: 'Contagem mensal' })
      .first();
    assert.equal(await linha.locator('.state-badge').textContent(), 'Ajuste');
    const celulas = await linha.locator('td').allTextContents();
    assert.match(celulas[3], /\+7/);
    assert.match(celulas[3], /Saldo: 3 → 10/);
    // painel: mesmo rótulo e sinal
    await page.click('.nav-link[data-tab="inicio"]');
    const painel = await page.locator('#recent-movements').textContent();
    assert.match(painel, /Ajuste/);
    assert.match(painel, /Contagem mensal/);
    assert.match(painel, /\+7/);
  }));

test('EA4: ajuste para menos mostra o sinal negativo e ajuste para 0 é aceito', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    await enviarAjuste(page, '0', 'Perda total');
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Ajuste registrado.');
    assert.equal(await h.saldoDe(page, 'Mouse sem fio Pro'), '0');
    await page.click('.nav-link[data-tab="movimentacoes"]');
    const linha = page
      .locator('#movement-table tr', { hasText: 'Perda total' })
      .first();
    assert.match(await linha.locator('td').nth(3).textContent(), /−3/);
  }));

test('EA5: erros no próprio campo (sem motivo, decimal, negativo, igual ao saldo, motivo curto)', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    // sem motivo
    await page.fill('#ajuste-saldo', '10');
    await page.click('#ajuste-save-btn');
    assert.equal(
      await erroDe(page, 'ajuste-motivo-error'),
      'Informe o motivo do ajuste.',
    );
    assert.equal(
      await page.getAttribute('#ajuste-motivo', 'aria-invalid'),
      'true',
    );
    assert.match(
      await page.getAttribute('#ajuste-motivo', 'aria-describedby'),
      /ajuste-motivo-error/,
    );
    await focoEm(page, '#ajuste-motivo');
    // digitar limpa o erro
    await page.fill('#ajuste-motivo', 'ab');
    assert.equal(await erroDe(page, 'ajuste-motivo-error'), '');
    assert.equal(
      await page.getAttribute('#ajuste-motivo', 'aria-invalid'),
      null,
    );
    await page.click('#ajuste-save-btn');
    assert.equal(
      await erroDe(page, 'ajuste-motivo-error'),
      'O motivo deve ter pelo menos 3 caracteres.',
    );
    // decimal, negativo, vazio
    const MSG_SALDO =
      'Informe o saldo contado como um número inteiro maior ou igual a zero.';
    for (const valor of ['2.5', '-1', '']) {
      await enviarAjuste(page, valor, 'Contagem mensal');
      assert.equal(await erroDe(page, 'ajuste-saldo-error'), MSG_SALDO, valor);
      assert.equal(
        await page.getAttribute('#ajuste-saldo', 'aria-invalid'),
        'true',
      );
      assert.match(
        await page.getAttribute('#ajuste-saldo', 'aria-describedby'),
        /ajuste-saldo-error/,
      );
      await focoEm(page, '#ajuste-saldo');
    }
    // igual ao saldo atual
    await enviarAjuste(page, '3', 'Contagem mensal');
    assert.equal(
      await erroDe(page, 'ajuste-saldo-error'),
      'O saldo informado é igual ao atual; nada a ajustar.',
    );
    // o diálogo continua aberto e nada foi gravado
    assert.equal(await aberto(page), true);
    nadaGravado();
  }));

test('EA6: Esc fecha e devolve o foco ao botão que abriu; Cancelar e ✕ também', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    await page.keyboard.press('Escape');
    assert.equal(await aberto(page), false);
    await focoEm(page, `[data-ajustar="${MOUSE}"]`);
    for (const alvo of ['#ajuste-cancel-btn', '#ajuste-dialog .close-btn']) {
      await botaoAjustar(page).click();
      await page.waitForSelector('#ajuste-dialog[open]');
      await page.click(alvo);
      assert.equal(await aberto(page), false, alvo);
      await focoEm(page, `[data-ajustar="${MOUSE}"]`);
    }
    // depois de registrar, o foco volta ao botão da linha (redesenhada)
    await botaoAjustar(page).click();
    await enviarAjuste(page, '4', 'Contagem mensal');
    await h.esperarEnvio(page);
    await focoEm(page, `[data-ajustar="${MOUSE}"]`);
  }));

test('EA7: o link "Ajustar estoque" do formulário de edição abre o diálogo e o foco volta ao Editar', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.click(`[data-edit="${MOUSE}"]`);
    assert.equal(
      await page.locator('#input-stock').getAttribute('readonly'),
      '',
    );
    assert.match(
      await page.locator('#input-stock-hint').textContent(),
      /Para corrigir o saldo, use Ajuste de inventário\./,
    );
    await page.click('#product-ajustar-btn');
    await page.waitForSelector('#ajuste-dialog[open]');
    assert.equal(
      await page.$eval('#product-dialog', (el) => el.hasAttribute('open')),
      false,
    );
    assert.equal(await page.inputValue('#ajuste-atual'), '3');
    await page.keyboard.press('Escape');
    await focoEm(page, `[data-edit="${MOUSE}"]`);
    // no cadastro (produto novo) o link não aparece
    await page.click('#add-btn');
    assert.equal(await page.locator('#product-ajustar-btn').isVisible(), false);
  }));

test('EA8: erro do servidor (saldo mudou em outro navegador) aparece no campo e atualiza o saldo', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    // outro navegador leva o saldo para 10 enquanto o diálogo está aberto
    await h.api('POST', '/api/movimentacoes', {
      produtoId: MOUSE,
      tipo: 'entrada',
      quantidade: 7,
    });
    await enviarAjuste(page, '10', 'Contagem mensal');
    await h.esperarEnvio(page);
    assert.equal(
      await erroDe(page, 'ajuste-saldo-error'),
      'O saldo informado é igual ao atual; nada a ajustar.',
    );
    assert.equal(await page.inputValue('#ajuste-atual'), '10');
    assert.equal(await aberto(page), true);
  }));

test('EA9: produto excluído em outra aba mostra o aviso e só o botão Fechar', () =>
  comApp(async ({ page }) => {
    await abrirAjuste(page);
    await h.api('DELETE', `/api/produtos/${MOUSE}?confirmar=true`);
    await enviarAjuste(page, '10', 'Contagem mensal');
    await page.locator('#ajuste-alert').waitFor({ state: 'visible' });
    assert.match(await erroDe(page, 'ajuste-alert'), /Produto não encontrado/);
    assert.equal(await page.locator('#ajuste-save-btn').isVisible(), false);
    await page.click('#ajuste-close-btn');
    assert.equal(await aberto(page), false);
  }));

test('EA10: servidor indisponível mostra "Nada foi salvo" e mantém o diálogo', async () => {
  const app = await h.abrirApp(browser);
  try {
    const { page } = app;
    await abrirAjuste(page);
    await page.route('**/api/produtos/*/ajustes', (r) => r.abort());
    await enviarAjuste(page, '10', 'Contagem mensal');
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Servidor indisponível. Nada foi salvo.');
    assert.equal(await aberto(page), true);
    assert.equal(await page.locator('#ajuste-save-btn').isDisabled(), false);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
});

test('EA11: o Operador não vê o botão nem o link, e o ajuste é recusado mesmo forçando o DOM', () =>
  comApp(async (app) => {
    const { page } = app;
    await page.click('.nav-link[data-tab="perfil"]');
    await page.fill('#novo-usuario', 'oper1');
    await page.fill('#novo-nome', 'Operador Um');
    await page.selectOption('#novo-perfil', 'operador');
    await page.fill('#novo-senha', 'Operador-teste-1');
    await page.fill('#novo-confirmacao', 'Operador-teste-1');
    await page.click('#novo-usuario-criar');
    await h.esperarToast(page, 'Usuário oper1 criado.');
    const o = await app.context.newPage();
    o.on('pageerror', (e) => app.erros.push(e));
    await o.goto(h.URL_APP);
    await h.entrar(o, 'oper1', 'Operador-teste-1');
    await irParaProdutos(o);
    assert.equal(await o.locator('[data-ajustar]').count(), 0);
    assert.equal(await o.locator('[data-edit]').count(), 0);
    // força o diálogo aberto: a ação confere a permissão e recusa
    await o.evaluate(() => {
      document.getElementById('ajuste-id').value = '2';
      document.getElementById('ajuste-dialog').showModal();
    });
    await o.fill('#ajuste-saldo', '10');
    await o.fill('#ajuste-motivo', 'Contagem mensal');
    await o.click('#ajuste-save-btn');
    await h.esperarToast(
      o,
      'Seu perfil não tem permissão para cadastrar ou editar produtos.',
    );
    assert.equal(
      await o.$eval('#ajuste-dialog', (el) => el.hasAttribute('open')),
      false,
    );
    assert.equal(
      (await app.servidor.api('GET', '/api/movimentacoes?tipo=ajuste')).corpo
        .length,
      0,
    );
  }));

test('EA12: em 390 px o diálogo cabe na tela, sem rolagem horizontal', () =>
  comApp(
    async ({ page }) => {
      const largura = () =>
        page.evaluate(() => document.documentElement.scrollWidth);
      await irParaProdutos(page);
      assert.ok((await largura()) <= 390, 'lista de produtos');
      await botaoAjustar(page).click();
      await page.waitForSelector('#ajuste-dialog[open]');
      await page.fill('#ajuste-saldo', '10');
      await page.click('#ajuste-save-btn'); // sem motivo: mostra erro
      for (const sel of [
        '#ajuste-dialog',
        '#ajuste-produto',
        '#ajuste-saldo',
        '#ajuste-motivo',
        '#ajuste-save-btn',
        '#ajuste-cancel-btn',
      ]) {
        const c = await page.locator(sel).boundingBox();
        assert.ok(c.x >= 0 && c.x + c.width <= 390, `${sel} cabe em 390 px`);
      }
      assert.ok((await largura()) <= 390, 'com o diálogo aberto');
    },
    { viewport: { width: 390, height: 844 } },
  ));

test('EA13: com alterações não salvas no produto, o link pergunta; Cancelar mantém o formulário', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    await page.click(`[data-edit="${MOUSE}"]`);
    await page.fill('#input-price', '99.9');
    const perguntas = [];
    page.on('dialog', (d) => {
      perguntas.push(d.message());
      d.dismiss();
    });
    await page.click('#product-ajustar-btn');
    assert.deepStrictEqual(perguntas, [
      'Descartar as alterações do produto e abrir o ajuste de estoque?',
    ]);
    assert.equal(await aberto(page), false);
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
    assert.equal(await page.inputValue('#input-price'), '99.9');
    nadaGravado();
  }));

test('EA14: confirmar descarta as alterações; sem alterações não pergunta', () =>
  comApp(async ({ page }) => {
    await irParaProdutos(page);
    let perguntas = 0;
    page.on('dialog', (d) => {
      perguntas += 1;
      d.accept();
    });
    // sem alterações: abre direto
    await page.click(`[data-edit="${MOUSE}"]`);
    await page.click('#product-ajustar-btn');
    await page.waitForSelector('#ajuste-dialog[open]');
    assert.equal(perguntas, 0);
    await page.keyboard.press('Escape');
    // com alterações: pergunta e, aceitando, descarta
    await page.click(`[data-edit="${MOUSE}"]`);
    await page.fill('#input-name', 'Outro nome');
    await page.click('#product-ajustar-btn');
    await page.waitForSelector('#ajuste-dialog[open]');
    assert.equal(perguntas, 1);
    assert.equal(await h.dialogoDeProdutoAberto(page), false);
    nadaGravado();
    await page.keyboard.press('Escape');
    await page.click(`[data-edit="${MOUSE}"]`);
    assert.equal(await page.inputValue('#input-name'), 'Mouse sem fio Pro');
  }));
