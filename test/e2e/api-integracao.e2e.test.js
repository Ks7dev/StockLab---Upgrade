'use strict';
// Issue #17: a tela guarda e lê tudo na API (nada de produto ou movimentação no localStorage).
// Cada teste corresponde a um critério de aceite do card 15; o servidor é o real, com
// repositório temporário (ver helpers.js).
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

const irParaProdutos = (page) => page.click('.nav-link[data-tab="produtos"]');
async function cadastrar(page, { nome, sku, preco = '10', qtd = '5', obs }) {
  await irParaProdutos(page);
  await page.click('#add-btn');
  await page.fill('#input-name', nome);
  await page.fill('#input-sku', sku);
  await page.fill('#input-price', preco);
  await page.fill('#input-stock', qtd);
  await page.click('#product-save-btn');
}
const nomesNaTabela = (page) =>
  page.$$eval('#product-table tr td:first-child', (tds) =>
    tds.map((td) => td.textContent.trim()),
  );

test('API1 cadastrar no navegador A aparece no navegador B depois de recarregar', async () => {
  const a = await h.abrirApp(browser);
  const b = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  try {
    await cadastrar(a.page, { nome: 'Teclado Gamer', sku: 'TEC-900' });
    await h.esperarEnvio(a.page);
    await h.esperarToast(a.page, 'Produto cadastrado.');

    // Contexto novo = outro navegador: sem nenhum dado local.
    const pb = await b.newPage();
    await pb.goto(h.URL_APP);
    await h.primeiroAcesso(pb);
    await h.aguardarDados(pb);
    await irParaProdutos(pb);
    assert.ok(
      (await nomesNaTabela(pb)).some((n) => n.startsWith('Teclado Gamer')),
    );
    assert.equal(
      await pb.evaluate(() => localStorage.getItem('stocklab.demo.v15')),
      null,
    );
    assert.equal(a.erros.length, 0);
  } finally {
    await a.context.close();
    await b.close();
  }
});

test('API2 SKU duplicado (cadastrado por outro navegador) mostra a mensagem da API sob o campo e o diálogo continua aberto', () =>
  comApp(async ({ page }) => {
    // Outro navegador cadastra o SKU depois de esta aba carregar: a conferência local
    // não o conhece e quem recusa é a API (409, campo "sku").
    const r = await h.api('POST', '/api/produtos', {
      nome: 'Já existe',
      sku: 'DUP-1',
      categoria: 'Acessórios',
      preco: 10,
      estoque: 1,
    });
    assert.equal(r.status, 201);
    await cadastrar(page, { nome: 'Outro produto', sku: 'DUP-1' });
    await page.locator('#input-sku-error').waitFor({ state: 'visible' });
    const mensagem = (
      await h.api('POST', '/api/produtos', {
        nome: 'Outro produto',
        sku: 'DUP-1',
        categoria: 'Acessórios',
        preco: 10,
        estoque: 1,
      })
    ).corpo.erro.mensagem;
    assert.equal(await h.texto(page, '#input-sku-error'), mensagem);
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
    assert.equal(
      h.estado().products.length,
      9,
      'só o produto do outro navegador',
    );
    assert.equal(await page.locator('#toast .toast-sucesso').count(), 0);
  }));

test('API3 "Carregando..." aparece durante o envio, o botão fica desabilitado e não há envio duplo', () =>
  comApp(async ({ page }) => {
    let pedidos = 0;
    let liberar;
    const segurado = new Promise((r) => (liberar = r));
    await page.route('**/api/produtos', async (rota) => {
      if (rota.request().method() === 'POST') {
        pedidos += 1;
        await segurado;
      }
      await rota.continue();
    });
    await cadastrar(page, { nome: 'Lento', sku: 'LEN-1' });
    await page.waitForSelector('#product-carregando', { state: 'visible' });
    assert.equal(await h.texto(page, '#product-carregando'), 'Carregando...');
    assert.equal(await page.locator('#product-save-btn').isDisabled(), true);
    // Tentar salvar de novo (clique forçado e Enter) não envia outro pedido.
    await page
      .locator('#product-save-btn')
      .click({ force: true, timeout: 1000 })
      .catch(() => {});
    await page.locator('#input-name').press('Enter');
    liberar();
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Produto cadastrado.');
    assert.equal(pedidos, 1);
    assert.equal(
      h.estado().products.filter((p) => p.sku === 'LEN-1').length,
      1,
    );
    assert.equal(await page.locator('#product-save-btn').isEnabled(), true);
  }));

test('API4 "Carregando..." também aparece na leitura inicial dos dados', async () => {
  const { context, page, erros } = await h.abrirApp(browser);
  try {
    let liberar;
    const segurado = new Promise((r) => (liberar = r));
    await page.route('**/api/dados', async (rota) => {
      await segurado;
      await rota.continue();
    });
    await page.route('**/api/produtos', async (rota) => {
      await segurado;
      await rota.continue();
    });
    await page.reload();
    await page.locator('#carregando').waitFor({ state: 'visible' });
    assert.equal(await h.texto(page, '#carregando'), 'Carregando...');
    liberar();
    await h.aguardarDados(page);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

test('API5 <script> no nome e na observação aparece como texto, nunca executa', () =>
  comApp(async ({ page }) => {
    const nome = '<script>window.__xss=1</script>';
    await cadastrar(page, { nome, sku: 'XSS-1' });
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Produto cadastrado.');
    const id = h.estado().products.find((p) => p.sku === 'XSS-1').id;
    await h.registrarMovimentacao(page, {
      produtoId: id,
      tipo: 'entrada',
      quantidade: 1,
    });
    // observação com HTML, enviada pela API (a tela só relê e exibe)
    await h.api('POST', '/api/movimentacoes', {
      produtoId: id,
      tipo: 'saida',
      quantidade: 1,
      observacao: '<img src=x onerror="window.__xss=2">',
    });
    await h.recarregar(page);
    await irParaProdutos(page);
    assert.ok((await nomesNaTabela(page)).some((n) => n.includes(nome)));
    await page.click('.nav-link[data-tab="movimentacoes"]');
    assert.match(
      await h.texto(page, '#movement-table'),
      /<img src=x onerror="window\.__xss=2">/,
    );
    assert.equal(await page.locator('#product-table script').count(), 0);
    assert.equal(await page.locator('#movement-table img').count(), 0);
    assert.equal(await page.evaluate(() => window.__xss), undefined);
  }));

test('API6 nenhum dado de produto ou movimentação é gravado no localStorage', () =>
  comApp(async ({ page }) => {
    await cadastrar(page, { nome: 'Local', sku: 'LOC-1' });
    await h.esperarEnvio(page);
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'saida',
      quantidade: 1,
    });
    const chaves = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ]);
    assert.deepStrictEqual(
      chaves.filter((c) => c.startsWith('stocklab.demo')),
      [],
      `chaves de dados: ${chaves}`,
    );
  }));

test('API7 a aba volta a ficar visível e relê o servidor', () =>
  comApp(async ({ page }) => {
    await h.api('POST', '/api/produtos', {
      nome: 'De fora',
      sku: 'FOR-1',
      categoria: 'Acessórios',
      preco: 5,
      estoque: 1,
    });
    await irParaProdutos(page);
    assert.equal(
      (await nomesNaTabela(page)).some((n) => n.startsWith('De fora')),
      false,
    );
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    );
    await page.waitForFunction(() =>
      [...document.querySelectorAll('#product-table tr td:first-child')].some(
        (td) => td.textContent.includes('De fora'),
      ),
    );
  }));

test('API8 falha de rede no envio: "Servidor indisponível", nada salvo e sem aviso de sucesso', () =>
  comApp(async ({ page }) => {
    await page.route('**/api/produtos', (rota) =>
      rota.request().method() === 'POST' ? rota.abort() : rota.continue(),
    );
    await cadastrar(page, { nome: 'Sem rede', sku: 'NET-1' });
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Servidor indisponível. Nada foi salvo.');
    assert.equal(await page.locator('#toast .toast-sucesso').count(), 0);
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
    assert.equal(h.estado().products.length, 8);
    assert.equal(await page.locator('#product-save-btn').isEnabled(), true);
  }));

test('API9 aberto por file://, sem servidor: mostra "Servidor indisponível" com a orientação', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  try {
    const page = await context.newPage();
    const erros = [];
    page.on('pageerror', (e) => erros.push(e));
    const index = require('node:path').resolve(__dirname, '../../index.html');
    await page.goto('file://' + index);
    await h.primeiroAcesso(page);
    const alerta = page.locator('#server-alert');
    await alerta.waitFor({ state: 'visible' });
    const texto = await alerta.textContent();
    assert.match(texto, /Servidor indisponível/);
    assert.match(texto, /npm start/);
    assert.match(texto, /http:\/\/127\.0\.0\.1:3000/);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});

// Por último: este teste PARA o servidor real do arquivo.
test('API10 servidor parado depois de aberto: ler e salvar mostram "Servidor indisponível", sem sucesso', async () => {
  const srv = await h.servidorDeTeste();
  const { context, page, erros } = await h.abrirApp(browser);
  try {
    await srv.parar();
    await cadastrar(page, { nome: 'Sem servidor', sku: 'OFF-1' });
    await h.esperarEnvio(page);
    await h.esperarToast(page, 'Servidor indisponível. Nada foi salvo.');
    assert.equal(await page.locator('#toast .toast-sucesso').count(), 0);
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
    await page.click('#product-cancel-btn');
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    );
    const alerta = page.locator('#server-alert');
    await alerta.waitFor({ state: 'visible' });
    assert.match(await alerta.textContent(), /Servidor indisponível/);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});
