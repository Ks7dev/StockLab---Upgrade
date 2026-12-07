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

// Dados que sobraram só no navegador (versões antigas): a tela oferece migrá-los.
const semearNoNavegador = (page, k, texto) =>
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

// Semeia o servidor depois do login e recarrega: a sessão (sessionStorage) volta ao painel.
async function comSemente(fn) {
  return comApp(async (app) => {
    await h.semear(SEMENTE);
    await h.recarregar(app.page);
    await fn(app);
  });
}

test('RF1 situação, fronteira 4/5 e alertas', () =>
  comSemente(async ({ page }) => {
    await page.click('.navegacao__link[data-tab="produtos"]');
    assert.equal(await h.situacaoDe(page, 'Quatro'), 'Estoque baixo');
    assert.equal(await h.situacaoDe(page, 'Cinco'), 'Disponível');
    assert.equal(await h.situacaoDe(page, 'Zerado'), 'Sem estoque');
    await page.click('.navegacao__link[data-tab="inicio"]');
    assert.equal(await h.texto(page, '#metric-alerts'), '2');
    assert.equal(await h.texto(page, '#metric-units'), '16');
    assert.equal(await h.texto(page, '#metric-products'), '4');
    const nomes = await page
      .locator('#low-stock-list .item-lista__nome')
      .allTextContents();
    assert.deepEqual(nomes, ['Zerado', 'Quatro']);
  }));

test('RF2 só as 4 últimas no painel, da mais nova para a mais antiga', () =>
  comSemente(async ({ page }) => {
    assert.equal(
      await page.locator('#recent-movements .item-lista').count(),
      4,
    );
    const qtds = await page
      .locator('#recent-movements .item-lista strong')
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
    await page.click('.navegacao__link[data-tab="produtos"]');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#export-btn'),
    ]);
    const conteudo = fs.readFileSync(await download.path(), 'utf8');
    assert.equal(conteudo.startsWith('﻿'), true, 'BOM no início');
    const linhas = conteudo.replace('﻿', '').split('\r\n');
    assert.equal(linhas.length, 5);
    assert.equal(
      linhas[0],
      '"SKU";"Nome";"Categoria";"Preço unitário (R$)";"Estoque";"Valor total (R$)";"Situação"',
    );
    assert.ok(
      linhas.includes(
        '"ACE;9";"Cabo ""HDMI""; 2 m";"Acessórios";"99,90";"7";"699,30";"Disponível"',
      ),
    );
  }));

const AVISO_FALHA =
  'Não foi possível exibir todos os dados na tela. Recarregue a página.';

test('RF4 menu forjado com nome de aba inexistente não quebra a navegação', () =>
  comApp(async ({ page }) => {
    await page.click('.navegacao__link[data-tab="produtos"]');
    for (const nome of [
      'inexistente',
      'constructor',
      'toString',
      '__proto__',
      '',
    ]) {
      await page.evaluate((n) => {
        document.querySelectorAll('.navegacao__link')[3].dataset.tab = n;
      }, nome);
      await page.locator('.navegacao__link').nth(3).click();
      assert.equal(
        await h.texto(page, '#page-title'),
        'Catálogo de produtos',
        nome,
      );
      assert.equal(await h.texto(page, '#crumb'), 'Produtos', nome);
      assert.equal(
        await page
          .locator('#tab-produtos')
          .evaluate((e) => e.classList.contains('oculto')),
        false,
        nome,
      );
      assert.equal(
        await page.locator('.navegacao__link.navegacao__link--ativo').count(),
        1,
        nome,
      );
      assert.equal(
        await page
          .locator('.navegacao__link.navegacao__link--ativo')
          .getAttribute('data-tab'),
        'produtos',
        nome,
      );
    }
    await page.evaluate(() => {
      document.querySelectorAll('.navegacao__link')[3].dataset.tab = 'sobre';
    });
    await page.locator('.navegacao__link').nth(3).click();
    assert.equal(await h.texto(page, '#page-title'), 'Conheça o StockLab');
    await page.click('.navegacao__link[data-tab="inicio"]');
    assert.equal(await h.texto(page, '#page-title'), 'Visão geral do estoque');
  }));

test('RF5 "Ver todas" forjado com nome de aba inexistente é ignorado', () =>
  comApp(async ({ page }) => {
    await page.evaluate(() => {
      document.querySelector('[data-open-tab]').dataset.openTab = 'x';
    });
    await page.locator('[data-open-tab]').first().click();
    assert.equal(await h.texto(page, '#page-title'), 'Visão geral do estoque');
    assert.equal(
      await page
        .locator('#tab-inicio')
        .evaluate((e) => e.classList.contains('oculto')),
      false,
    );
    await page.evaluate(() => {
      document.querySelector('[data-open-tab]').dataset.openTab =
        'movimentacoes';
    });
    await page.locator('[data-open-tab]').first().click();
    assert.equal(await h.texto(page, '#page-title'), 'Entradas e saídas');
  }));

test('RF6 falha no desenho mostra aviso, registra no console e não derruba a navegação', () =>
  comApp(async ({ page }) => {
    const consoleErros = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErros.push(m.text());
    });
    await page.evaluate(() =>
      document.getElementById('metric-products').remove(),
    );
    await page.click('.navegacao__link[data-tab="produtos"]');
    assert.equal(await h.texto(page, '#page-title'), 'Catálogo de produtos');
    assert.equal(await page.locator('#storage-alert').isVisible(), true);
    assert.equal(await h.texto(page, '#storage-alert'), AVISO_FALHA);
    assert.ok(
      consoleErros.some((t) =>
        t.includes('StockLab: falha ao desenhar a tela.'),
      ),
      consoleErros.join('|'),
    );
    await page.click('.navegacao__link[data-tab="sobre"]');
    assert.equal(await h.texto(page, '#page-title'), 'Conheça o StockLab');
  }));

test('RF7 falha ao redesenhar pela busca também é tratada', () =>
  comApp(async ({ page }) => {
    await page.click('.navegacao__link[data-tab="produtos"]');
    await page.evaluate(() =>
      document.getElementById('table-summary').remove(),
    );
    await page.fill('#search-input', 'ACE');
    assert.equal(await page.locator('#storage-alert').isVisible(), true);
    assert.equal(await h.texto(page, '#storage-alert'), AVISO_FALHA);
  }));

const AVISO_ILEGIVEL = (versao) =>
  `Há dados salvos só neste navegador (versão ${versao}), mas não puderam ser lidos e não podem ser importados.`;
const PRODUTO_A = {
  id: 1,
  name: 'A',
  sku: 'A-1',
  category: 'Informática',
  price: 10,
  stock: 1,
};
const ler = (page, k) => page.evaluate((c) => localStorage.getItem(c), k);

// Antes (cartão 29) dados ilegíveis no navegador abriam a demonstração; agora os dados
// moram no servidor e o navegador só oferece migrar o que sobrou nele.
test('RF9 v1.5 com movimentação de tipo inválido: não pode ser importada, só descartada; o servidor não muda', () =>
  comApp(async ({ page }) => {
    const BRUTO = JSON.stringify({
      products: [PRODUTO_A],
      movements: [
        {
          id: 1,
          produtoId: 1,
          type: 'x',
          quantity: 1,
          note: '',
          date: '2026-11-20T10:00:00',
        },
      ],
    });
    await semearNoNavegador(page, KEY, BRUTO);
    await h.recarregar(page);
    assert.equal(await page.locator('#migracao-alert').isVisible(), true);
    assert.match(
      await h.texto(page, '#migracao-texto'),
      new RegExp(`^${AVISO_ILEGIVEL('1.5').replace(/[()]/g, '\\$&')}$`),
    );
    assert.equal(
      await page.locator('#migracao-importar-btn').isVisible(),
      false,
    );
    assert.equal(await h.texto(page, '#metric-products'), '8');
    assert.deepStrictEqual(h.estado(), h.exemplo());
    // Descartar renomeia a chave e guarda a cópia (nunca apaga).
    await page.click('#migracao-descartar-btn');
    assert.equal(await page.locator('#migracao-alert').isVisible(), false);
    assert.equal(await ler(page, KEY), null);
    assert.equal(await ler(page, `${KEY}.descartado`), BRUTO);
    await h.recarregar(page);
    assert.equal(await page.locator('#migracao-alert').isVisible(), false);
  }));

test('RF10 v1.4 com movimentação adulterada: não pode ser importada, só descartada', () =>
  comApp(async ({ page }) => {
    const V14 = JSON.stringify({
      products: [PRODUTO_A],
      movements: [
        {
          id: 1,
          product: 'A',
          type: 'saida',
          quantity: 0,
          note: '',
          date: 'x',
        },
      ],
    });
    await semearNoNavegador(page, 'stocklab.demo.v14', V14);
    await h.recarregar(page);
    assert.equal(await page.locator('#migracao-alert').isVisible(), true);
    assert.equal(await h.texto(page, '#migracao-texto'), AVISO_ILEGIVEL('1.4'));
    assert.equal(
      await page.locator('#migracao-importar-btn').isVisible(),
      false,
    );
    assert.equal(await ler(page, 'stocklab.demo.v14'), V14);
    assert.equal(await ler(page, KEY), null);
    assert.equal(await h.texto(page, '#metric-products'), '8');
    assert.deepStrictEqual(h.estado(), h.exemplo());
    await page.click('#migracao-descartar-btn');
    assert.equal(await ler(page, 'stocklab.demo.v14'), null);
    assert.equal(await ler(page, 'stocklab.demo.v14.descartado'), V14);
  }));

// Ação recusada por falta de permissão fecha o diálogo forçado (exigirOuFechar).
test('RF8 diálogo aberto à força é fechado quando o perfil não tem permissão', () =>
  comApp(async ({ page, context, erros }) => {
    const toast = (p) => h.toast(p);
    const esperarToast = (p, t) => h.esperarToast(p, t);
    await h.abrirConfiguracoes(page, 'usuarios');
    await page.fill('#novo-usuario', 'oper1');
    await page.fill('#novo-nome', 'oper1');
    await page.selectOption('#novo-perfil', 'operador');
    await page.fill('#novo-senha', 'Operador-teste-1');
    await page.fill('#novo-confirmacao', 'Operador-teste-1');
    await page.click('#novo-usuario-criar');
    await esperarToast(page, 'Usuário oper1 criado.');

    const o = await context.newPage();
    o.on('pageerror', (e) => erros.push(e));
    await o.goto(h.URL_APP);
    await h.entrar(o, 'oper1', 'Operador-teste-1');
    // O estoque está no servidor: nada pode ter mudado lá.
    const gravado = async () => JSON.stringify(h.estado());
    const antes = await gravado();
    const aberto = (id) => o.$eval(`#${id}`, (el) => el.hasAttribute('open'));

    // Produto: cadastro forçado.
    await o.evaluate(() =>
      document.getElementById('product-dialog').showModal(),
    );
    assert.equal(await aberto('product-dialog'), true);
    await o.fill('#input-name', 'Produto forçado');
    await o.fill('#input-sku', 'FOR-001');
    await o.fill('#input-price', '10');
    await o.fill('#input-stock', '1');
    await o.evaluate(() =>
      document.getElementById('product-form').requestSubmit(),
    );
    await esperarToast(
      o,
      'Seu perfil não tem permissão para cadastrar ou editar produtos.',
    );
    assert.equal(await aberto('product-dialog'), false);
    assert.equal(await gravado(), antes);

    // Movimentação: o admin desliga a permissão do operador.
    await page.uncheck('#perm-operador-movimentar');
    await page.click('#permissoes-salvar');
    await esperarToast(page, 'Permissões salvas.');
    await o.waitForFunction(() => document.getElementById('move-btn').hidden);
    await o.evaluate(() => {
      document.getElementById('toast').replaceChildren();
      document.getElementById('movement-dialog').showModal();
    });
    assert.equal(await aberto('movement-dialog'), true);
    await o.evaluate(() =>
      document.getElementById('movement-form').requestSubmit(),
    );
    await esperarToast(
      o,
      'Seu perfil não tem permissão para registrar movimentações.',
    );
    assert.equal(await aberto('movement-dialog'), false);
    assert.equal(await gravado(), antes);
    assert.equal(
      await toast(o),
      'Seu perfil não tem permissão para registrar movimentações.',
    );
  }));
