'use strict';
// Roteiro de regressão da v1.5 (docs/testes-v1.5.md) executável, em dois perfis.
// Cada RTn corresponde a um bloco do roteiro; os testes detalhados ficam nos outros arquivos.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const h = require('./helpers');

const KEY = 'stocklab.demo.v15';
const KEY_V14 = 'stocklab.demo.v14';
const MOUSE = 'Mouse sem fio Pro';

const PERFIS = [
  ['desktop', { viewport: { width: 1280, height: 800 } }],
  [
    'celular',
    {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    },
  ],
];

let browser;
before(async () => {
  browser = await h.iniciarNavegador();
});
after(async () => {
  await browser?.close();
});

// Abre o app (contexto novo = dados restaurados) e falha se houver pageerror.
async function comApp(fn, opts) {
  const app = await h.abrirApp(browser, opts);
  try {
    await fn(app);
    assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
  } finally {
    await app.context.close();
  }
}

// ---------- auxiliares ----------
const irPara = (page, aba) => page.click(`.navegacao__link[data-tab="${aba}"]`);
const bruto = (page, k) =>
  page.evaluate((chave) => localStorage.getItem(chave), k);
const gravado = async () => h.estado();
const semear = (page, k, texto) =>
  page.evaluate(([chave, v]) => localStorage.setItem(chave, v), [k, texto]);
// toLocaleString usa NBSP entre "R$" e o número: normaliza para espaço comum.
const normaliza = (s) => s.replace(/\s/g, ' ').trim();
const valor = async (page) => normaliza(await h.texto(page, '#metric-value'));
const esperaToast = (page, esperado) => h.esperarToast(page, esperado);
const esperaToastSumir = (page) =>
  page.waitForSelector('#toast:not(.notificacao--visivel)', {
    state: 'attached',
  });
const dialogoFechado = (page, id) =>
  page.waitForSelector(`#${id}:not([open])`, { state: 'attached' });
const focoEm = (page, sel) =>
  page.waitForFunction(
    (s) => document.activeElement === document.querySelector(s),
    sel,
    { timeout: 2000 },
  );

// Registra uma movimentação válida e espera o diálogo fechar.
async function mover(page, produtoId, tipo, quantidade) {
  await h.registrarMovimentacao(page, { produtoId, tipo, quantidade });
  await dialogoFechado(page, 'movement-dialog');
}
// Tenta registrar uma movimentação inválida e espera o erro aparecer.
async function moverInvalida(page, produtoId, tipo, quantidade, esperado) {
  await h.registrarMovimentacao(page, { produtoId, tipo, quantidade });
  await page.waitForSelector('#move-quantity-error:not([hidden])');
  assert.equal(await h.texto(page, '#move-quantity-error'), esperado);
  assert.equal(await h.dialogoAberto(page), true, 'diálogo continua aberto');
}
async function fecharMovimentacao(page) {
  await page.click('#movement-dialog .botao.botao--fantasma[data-close]');
  await dialogoFechado(page, 'movement-dialog');
}
async function abrirEdicao(page, id) {
  await irPara(page, 'produtos');
  await page.click(`#product-table [data-edit="${id}"]`);
  await page.waitForSelector('#product-dialog[open]');
}
async function salvarProduto(page) {
  await page.click('#product-save-btn');
}
async function editarPreco(page, id, preco) {
  await abrirEdicao(page, id);
  await page.fill('#input-price', preco);
  await salvarProduto(page);
}
async function precoNaTabela(page, nome) {
  await irPara(page, 'produtos');
  return normaliza(
    await linhaDoProduto(page, nome).locator('td').nth(2).textContent(),
  );
}
async function exportarCsv(page) {
  await irPara(page, 'produtos');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#export-btn'),
  ]);
  assert.match(
    download.suggestedFilename(),
    /^stocklab-produtos-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const conteudo = fs.readFileSync(await download.path(), 'utf8');
  assert.equal(conteudo.startsWith('﻿'), true, 'BOM no início');
  return conteudo.replace('﻿', '');
}
// Coluna "Produto" do histórico, da linha mais nova para a mais antiga.
async function celulasHistorico(page) {
  await irPara(page, 'movimentacoes');
  return page
    .locator('#movement-table tr')
    .evaluateAll((trs) =>
      trs.map((tr) => tr.querySelectorAll('td')[1]?.textContent ?? ''),
    );
}
async function cadastrar(page, { nome, sku, preco = '10', qtd = '5' }) {
  await irPara(page, 'produtos');
  await page.click('#add-btn');
  await page.fill('#input-name', nome);
  await page.fill('#input-sku', sku);
  await page.fill('#input-price', preco);
  await page.fill('#input-stock', qtd);
  await page.click('#product-save-btn');
  await dialogoFechado(page, 'product-dialog');
}
const linhaDoProduto = (page, nome) =>
  page.locator('#product-table tr', { hasText: nome }).first();
const aviso = (page) =>
  page.locator('#migracao-alert').evaluate((el) => ({
    visivel: !el.hidden && el.getClientRects().length > 0,
    texto: el.querySelector('#migracao-texto').textContent,
  }));

for (const [perfil, opts] of PERFIS) {
  // RT1: Demanda 1, a saída reduz o saldo (T1.1 a T1.6).
  test(`RT1 [${perfil}] Demanda 1: saída reduz o saldo (T1.1–T1.6)`, () =>
    comApp(async ({ page }) => {
      // T1.1 saída de 2
      await mover(page, 2, 'saida', 2);
      assert.equal(await h.saldoDe(page, MOUSE), '1');
      assert.equal(await h.texto(page, '#metric-units'), '59');
      assert.equal(await h.linhasHistorico(page), 4);

      // T1.2 entrada de 5
      await mover(page, 2, 'entrada', 5);
      assert.equal(await h.saldoDe(page, MOUSE), '6');
      assert.equal(await h.linhasHistorico(page), 5);

      // T1.3 saída acima do saldo é bloqueada
      await esperaToastSumir(page);
      await moverInvalida(
        page,
        2,
        'saida',
        7,
        'Saída de 7 un. maior que o saldo atual (6 un.) de Mouse sem fio Pro.',
      );
      assert.equal(await h.saldoDe(page, MOUSE), '6');
      assert.equal(await h.linhasHistorico(page), 5);
      await fecharMovimentacao(page);

      // T1.4 saída de 6 zera o saldo
      await mover(page, 2, 'saida', 6);
      assert.equal(await h.saldoDe(page, MOUSE), '0');
      assert.equal(await h.situacaoDe(page, MOUSE), 'Sem estoque');
      assert.equal(await h.linhasHistorico(page), 6);
      await irPara(page, 'inicio');
      const atencao = page.locator('#low-stock-list .item-lista', {
        hasText: MOUSE,
      });
      assert.equal(await atencao.count(), 1, 'Mouse em "Estoque em atenção"');
      assert.equal(await atencao.isVisible(), true);

      // T1.5 quantidades 0, -1 e 1.5 são recusadas e nada muda
      for (const q of ['0', '-1', '1.5']) {
        await moverInvalida(
          page,
          1,
          'saida',
          q,
          'Informe uma quantidade inteira maior que zero.',
        );
        assert.equal(await h.linhasHistorico(page), 6, `histórico com ${q}`);
        assert.equal(
          await h.saldoDe(page, 'Notebook Slim 14'),
          '7',
          `saldo ${q}`,
        );
        await fecharMovimentacao(page);
      }

      // T1.6 entrada de 3 na Webcam (saldo 0)
      await mover(page, 8, 'entrada', 3);
      assert.equal(await h.saldoDe(page, 'Webcam Full HD'), '3');
      assert.equal(await h.situacaoDe(page, 'Webcam Full HD'), 'Estoque baixo');
    }, opts));

  // RT2: Demanda 2, valor em estoque (T2.1 a T2.4).
  test(`RT2 [${perfil}] Demanda 2: valor em estoque (T2.1–T2.4)`, () =>
    comApp(async ({ page }) => {
      assert.equal(await valor(page), 'R$ 25.072,00'); // T2.1
      const legenda = page
        .locator('.cartao-resumo', { has: page.locator('#metric-value') })
        .locator('.cartao-resumo__legenda');
      assert.equal(
        (await legenda.textContent()).trim(),
        'Soma de preço × quantidade em estoque.',
      );

      await mover(page, 2, 'saida', 2); // T2.2
      await irPara(page, 'inicio');
      assert.equal(await valor(page), 'R$ 24.892,20');

      await mover(page, 6, 'entrada', 12); // T2.3: + 12 × 7,90 = 94,80
      await irPara(page, 'inicio');
      assert.equal(await valor(page), 'R$ 24.987,00');

      // T2.4 excluir os 8 produtos pelo diálogo
      await irPara(page, 'produtos');
      const botoes = page.locator('#product-table [data-remove]');
      let restantes = await botoes.count();
      assert.equal(restantes, 8);
      while (restantes > 0) {
        await botoes.first().click();
        await page.waitForSelector('#remove-dialog[open]');
        await page.click('#remove-confirm-btn'); // mesmo id em "Excluir mesmo assim"
        await dialogoFechado(page, 'remove-dialog');
        restantes -= 1;
        assert.equal(await botoes.count(), restantes);
      }
      await irPara(page, 'inicio');
      assert.equal(await valor(page), 'R$ 0,00');
    }, opts));

  // RT3: Demanda 3, edição salva o preço (T3.1 a T3.7).
  test(`RT3 [${perfil}] Demanda 3: edição salva o preço (T3.1–T3.7)`, async () => {
    await comApp(async ({ page }) => {
      // T3.1 editar para 99.9, com persistência após recarregar
      await editarPreco(page, 2, '99.9');
      await esperaToast(page, 'Produto atualizado.');
      await dialogoFechado(page, 'product-dialog');
      assert.equal(await precoNaTabela(page, MOUSE), 'R$ 99,90');
      await h.recarregar(page);
      assert.equal(await precoNaTabela(page, MOUSE), 'R$ 99,90');

      // T3.2 card de valor: 25.072,00 + 3 × 10,00
      await irPara(page, 'inicio');
      assert.equal(await valor(page), 'R$ 25.102,00');

      // T3.3 CSV sem filtro com o preço novo
      const csv = await exportarCsv(page);
      assert.ok(
        csv.includes(
          '"ACE-202";"Mouse sem fio Pro";"Acessórios";"99,90";"3";"299,70";"Estoque baixo"',
        ),
        'linha do Mouse com 99.9',
      );
      assert.equal(csv.includes('"89,90"'), false, 'preço antigo some do CSV');

      // T3.4, T3.6, T3.7 preços inválidos não gravam nada
      const invalidos = [
        ['0', 'Informe um preço maior que zero.'],
        ['-5', 'Informe um preço maior que zero.'],
        ['1000000.01', 'Informe um preço de até R$ 1.000.000,00.'],
        ['89.955', 'Informe o preço com no máximo 2 casas decimais.'],
      ];
      for (const [preco, msg] of invalidos) {
        await editarPreco(page, 2, preco);
        await page.waitForSelector('#input-price-error:not([hidden])');
        assert.equal(
          await page.locator('#input-price-error').textContent(),
          msg,
          `preço ${preco}`,
        );
        assert.equal(
          await page.$eval('#product-dialog', (el) => el.hasAttribute('open')),
          true,
          `diálogo aberto com ${preco}`,
        );
        const mouse = (await gravado()).products.find((p) => p.id === 2);
        assert.equal(mouse.price, 99.9, `gravado com ${preco}`);
        await page.click('#product-cancel-btn');
        await dialogoFechado(page, 'product-dialog');
      }
    }, opts);

    // T3.5 duas páginas no mesmo contexto: A edita, B exclui, A salva
    const app = await h.abrirApp(browser, opts);
    try {
      const abaA = app.page;
      const abaB = await app.context.newPage();
      const errosB = [];
      abaB.on('pageerror', (e) => errosB.push(e));
      await abaB.goto(h.URL_APP);
      await h.entrar(abaB);

      await abrirEdicao(abaA, 2);
      await abaA.fill('#input-price', '99.9');

      await irPara(abaB, 'produtos');
      await h.excluirProduto(abaB, 2);
      await esperaToast(abaB, 'Produto excluído.');

      // Sem sincronização ao vivo: A relê o servidor quando a aba volta a ficar visível.
      await abaA.evaluate(() =>
        document.dispatchEvent(new Event('visibilitychange')),
      );
      await abaA.waitForFunction(
        () => !document.querySelector('#product-table [data-edit="2"]'),
      );
      await salvarProduto(abaA);
      await abaA.waitForSelector('#product-form-alert:not([hidden])');
      assert.equal(
        await abaA.locator('#product-form-alert').textContent(),
        'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.',
      );
      const toastA = await h.toast(abaA);
      assert.notEqual(toastA, 'Produto atualizado.');
      const dados = await gravado();
      assert.equal(
        dados.products.some((p) => p.id === 2 || p.name === MOUSE),
        false,
        'nenhum Mouse volta a existir',
      );
      assert.equal(dados.products.length, 7);
      assert.equal(app.erros.length + errosB.length, 0);
    } finally {
      await app.context.close();
    }
  });

  // RT4: T3.8, o CSV e o card refletem saída, entrada, edição de preço e exclusão.
  test(`RT4 [${perfil}] T3.8 CSV após alterações`, () =>
    comApp(async ({ page }) => {
      await mover(page, 2, 'saida', 2);
      await mover(page, 6, 'entrada', 12);
      await editarPreco(page, 2, '99.9');
      await dialogoFechado(page, 'product-dialog');
      await h.excluirProduto(page, 8);

      // 25.072,00 - 179,80 + 94,80 + 1 × 10,00 (a Webcam tinha 0 un.)
      await irPara(page, 'inicio');
      assert.equal(await valor(page), 'R$ 24.997,00');

      const csv = await exportarCsv(page);
      const linhas = csv.split('\r\n');
      assert.equal(linhas.length, 8, 'cabeçalho + 7 produtos');
      assert.ok(
        linhas.includes(
          '"ACE-202";"Mouse sem fio Pro";"Acessórios";"99,90";"1";"99,90";"Estoque baixo"',
        ),
        'Mouse: preço 99.9, saldo 1',
      );
      assert.ok(
        linhas.includes(
          '"ESC-106";"Caneta gel azul";"Escritório";"7,90";"40";"316,00";"Disponível"',
        ),
        'Caneta: saldo 40',
      );
      assert.equal(
        linhas.some((l) => l.includes('INF-108')),
        false,
        'Webcam excluída',
      );

      await h.recarregar(page);
      assert.equal(await exportarCsv(page), csv, 'CSV igual após recarregar');
    }, opts));

  // RT5: Demanda 4, exclusão com confirmação (T4.1 a T4.5).
  test(`RT5 [${perfil}] Demanda 4: exclusão com confirmação (T4.1–T4.5)`, () =>
    comApp(async ({ page }) => {
      await irPara(page, 'produtos');

      // T4.1 abrir o diálogo na Webcam: nada é apagado ainda
      await h.abrirExclusao(page, 8);
      assert.equal(
        await h.texto(page, '#remove-dialog-title'),
        'Excluir produto?',
      );
      assert.equal(
        await h.texto(page, '#remove-dialog-desc'),
        'Excluir Webcam Full HD (INF-108)? Esta ação não pode ser desfeita.',
      );
      assert.equal(await h.texto(page, '#remove-cancel-btn'), 'Cancelar');
      assert.equal(
        await h.texto(page, '#remove-confirm-btn'),
        'Excluir produto',
      );
      assert.equal((await gravado())?.products.length ?? 8, 8);

      // T4.2 cancelar
      await page.click('#remove-cancel-btn');
      await dialogoFechado(page, 'remove-dialog');
      assert.equal(await linhaDoProduto(page, 'Webcam Full HD').count(), 1);

      // T4.3 reabrir e confirmar
      await h.excluirProduto(page, 8);
      await esperaToast(page, 'Produto excluído.');
      assert.equal(await linhaDoProduto(page, 'Webcam Full HD').count(), 0);
      const dados = await gravado();
      assert.equal(
        dados.products.some((p) => p.id === 8),
        false,
      );
      await irPara(page, 'inicio');
      assert.equal(await h.texto(page, '#metric-products'), '7');

      // T4.4 produto com movimentação: aviso e botão "Excluir mesmo assim"
      await irPara(page, 'produtos');
      await h.abrirExclusao(page, 2);
      assert.equal(await page.locator('#remove-warning').isVisible(), true);
      assert.equal(
        await h.texto(page, '#remove-warning'),
        'Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".',
      );
      assert.equal(
        await h.texto(page, '#remove-confirm-btn'),
        'Excluir mesmo assim',
      );

      // T4.5 teclado: Tab chega a um botão com foco visível; Esc cancela
      await page.keyboard.press('Tab');
      const foco = await page.evaluate(() => ({
        id: document.activeElement.id,
        tag: document.activeElement.tagName,
        visivel: document.activeElement.matches(':focus-visible'),
        dentro: !!document.activeElement.closest('#remove-dialog'),
      }));
      assert.equal(foco.tag, 'BUTTON', `foco em ${foco.id}`);
      assert.equal(foco.dentro, true, `foco em ${foco.id} dentro do diálogo`);
      assert.equal(foco.visivel, true, `${foco.id} com :focus-visible`);
      await page.keyboard.press('Escape');
      await dialogoFechado(page, 'remove-dialog');
      assert.equal(await linhaDoProduto(page, MOUSE).count(), 1);
      assert.equal(
        (await gravado()).products.some((p) => p.id === 2),
        true,
        'Mouse continua gravado',
      );
    }, opts));

  // RT6: Demanda 5, movimentação ligada ao produto pelo id (T5.1 a T5.5).
  test(`RT6 [${perfil}] Demanda 5: histórico por id e migração (T5.1–T5.5)`, async () => {
    // T5.1 renomear o Mouse: o histórico acompanha
    await comApp(async ({ page }) => {
      await abrirEdicao(page, 2);
      await page.fill('#input-name', 'Mouse Gamer');
      await salvarProduto(page);
      await dialogoFechado(page, 'product-dialog');
      const celulas = (await celulasHistorico(page)).map((c) => c.trim());
      assert.ok(
        celulas.some((c) => c.includes('Mouse Gamer')),
        `Mouse Gamer no histórico: ${celulas.join(' | ')}`,
      );
      assert.equal(
        celulas.some((c) => c.includes(MOUSE)),
        false,
        'nome antigo sumiu do histórico',
      );
    }, opts);

    // T5.2 excluir o Mouse: chip "Produto removido" e o id
    await comApp(async ({ page }) => {
      await irPara(page, 'produtos');
      await h.excluirProduto(page, 2);
      const celulas = await celulasHistorico(page);
      const removida = celulas.filter((c) => c.includes('Produto removido'));
      assert.equal(removida.length, 1, celulas.join(' | '));
      assert.match(removida[0], /id 2/);
    }, opts);

    // T5.3 dois produtos com o mesmo nome: só o segundo é movimentado
    await comApp(async ({ page }) => {
      await cadastrar(page, { nome: 'Cabo Igual', sku: 'CAB-001' });
      await cadastrar(page, { nome: 'Cabo Igual', sku: 'CAB-002' });
      const antes = await gravado();
      const [primeiro, segundo] = antes.products.filter(
        (p) => p.name === 'Cabo Igual',
      );
      assert.notEqual(primeiro.id, segundo.id);
      await mover(page, segundo.id, 'entrada', 4);
      const depois = await gravado();
      assert.equal(depois.movements.at(-1).produtoId, segundo.id);
      const p1 = depois.products.find((p) => p.id === primeiro.id);
      const p2 = depois.products.find((p) => p.id === segundo.id);
      assert.equal(p1.stock, 5, 'o primeiro não muda');
      assert.equal(p2.stock, 9, 'o segundo recebe a entrada');
      await irPara(page, 'produtos');
      const saldo = (sku) =>
        page
          .locator('#product-table tr', { hasText: sku })
          .locator('td')
          .nth(3)
          .textContent();
      assert.equal((await saldo('CAB-001')).trim(), '5');
      assert.equal((await saldo('CAB-002')).trim(), '9');
    }, opts);

    // T5.4 migração da v1.4 para a v1.5, com a chave v14 intacta
    const v14 = JSON.stringify({
      products: [
        {
          id: 1,
          name: 'Notebook Slim 14',
          sku: 'INF-101',
          category: 'Informática',
          price: 2899.9,
          stock: 7,
        },
        {
          id: 2,
          name: 'Mouse sem fio Pro',
          sku: 'ACE-202',
          category: 'Acessórios',
          price: 89.9,
          stock: 3,
        },
      ],
      movements: [
        {
          id: 1,
          product: 'Mouse sem fio Pro',
          type: 'saida',
          quantity: 2,
          note: 'Venda balcão',
          date: '2026-11-18T10:05:00',
        },
      ],
    });
    {
      const app = await h.abrirApp(browser, opts);
      try {
        await semear(app.page, KEY_V14, v14);
        await h.recarregar(app.page);
        const a = await aviso(app.page);
        assert.equal(a.visivel, true);
        assert.ok(
          a.texto.startsWith(
            'Há dados salvos só neste navegador (versão 1.4): 2 produtos e 1 movimentação.',
          ),
          a.texto,
        );
        await app.page.click('#migracao-importar-btn');
        await app.page.click('#importar-confirm-btn');
        await h.esperarEnvio(app.page);
        const dados = await gravado();
        assert.equal(dados.movements.length, 1);
        assert.equal(dados.movements[0].produtoId, 2);
        assert.equal(dados.products.length, 2);
        assert.equal(await bruto(app.page, KEY_V14), null);
        assert.equal(await bruto(app.page, `${KEY_V14}.importado`), v14);
        assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
      } finally {
        await app.context.close();
      }
    }

    // T5.5 dados corrompidos na chave nova
    {
      const app = await h.abrirApp(browser, opts);
      try {
        await semear(app.page, KEY, '{x');
        await h.recarregar(app.page);
        const a = await aviso(app.page);
        assert.deepStrictEqual(a, {
          visivel: true,
          texto:
            'Há dados salvos só neste navegador (versão 1.5), mas não puderam ser lidos e não podem ser importados.',
        });
        assert.equal(await bruto(app.page, KEY), '{x');
        assert.equal(await h.texto(app.page, '#metric-products'), '8');
        assert.equal(app.erros.length, 0, `pageerror: ${app.erros.join('; ')}`);
      } finally {
        await app.context.close();
      }
    }
  });

  // RT7: regressão R1 a R5 (navegação, cadastro, busca, CSV com filtro, restaurar).
  test(`RT7 [${perfil}] Regressão R1–R5`, () =>
    comApp(async ({ page }) => {
      // R1 título e só a seção da aba visível
      const titulos = {
        inicio: 'Visão geral do estoque',
        produtos: 'Catálogo de produtos',
        movimentacoes: 'Entradas e saídas',
        sobre: 'Conheça o StockLab',
      };
      for (const [aba, titulo] of Object.entries(titulos)) {
        await irPara(page, aba);
        assert.equal(await h.texto(page, '#page-title'), titulo);
        for (const outra of Object.keys(titulos)) {
          assert.equal(
            await page.locator(`#tab-${outra}`).isVisible(),
            outra === aba,
            `aba ${aba}: #tab-${outra}`,
          );
        }
      }

      // R2 cadastro
      await irPara(page, 'produtos');
      await page.click('#add-btn');
      await page.fill('#input-name', 'Produto Teste');
      await page.fill('#input-sku', 'TST-001');
      await page.fill('#input-price', '10');
      await page.fill('#input-stock', '10');
      await page.click('#product-save-btn');
      await esperaToast(page, 'Produto cadastrado.');
      assert.equal(await linhaDoProduto(page, 'Produto Teste').count(), 1);
      await irPara(page, 'inicio');
      assert.equal(await h.texto(page, '#metric-products'), '9');
      assert.equal(await h.texto(page, '#metric-units'), '71');

      // R3 busca e filtro de categoria
      await irPara(page, 'produtos');
      await page.fill('#search-input', 'ACE');
      const linhas = page.locator('#product-table tr');
      assert.equal(await linhas.count(), 3);
      for (const t of await linhas.allTextContents()) assert.match(t, /ACE-/);

      // R4 CSV com o filtro ativo: cabeçalho + 3 linhas ACE-
      const csv = await exportarCsv(page);
      const linhasCsv = csv.split('\r\n');
      assert.equal(linhasCsv.length, 4);
      for (const l of linhasCsv.slice(1)) assert.match(l, /ACE-/);

      await page.fill('#search-input', '');
      await page.selectOption('#category-filter', 'Escritório');
      assert.equal(await linhas.count(), 2);
      for (const t of await linhas.allTextContents()) assert.match(t, /ESC-/);

      // R5 restaurar dados da demonstração
      await page.selectOption('#category-filter', '');
      await mover(page, 2, 'saida', 2);
      assert.equal(await h.saldoDe(page, MOUSE), '1');
      page.once('dialog', (d) => d.accept());
      await page.click('#reset-btn');
      await esperaToast(page, 'Dados da demonstração restaurados.');
      assert.equal(await h.texto(page, '#metric-products'), '8');
      assert.equal(await h.texto(page, '#metric-units'), '61');
      assert.equal(await h.linhasHistorico(page), 3);
      assert.equal(await h.saldoDe(page, MOUSE), '3');
    }, opts));

  // RT8: R6, layout em celular (menu em linha, tabelas roláveis, página sem
  // rolagem horizontal, diálogos cabem) e o contraponto no desktop.
  test(`RT8 [${perfil}] R6 layout (menu, tabelas, rolagem, diálogos)`, () =>
    comApp(async ({ page }) => {
      const celular = perfil === 'celular';
      const abas = ['inicio', 'produtos', 'movimentacoes', 'sobre'];

      // Menu
      const menu = await page.evaluate(() => {
        const nav = document.querySelector('.navegacao');
        const cs = getComputedStyle(nav);
        return {
          direcao: cs.flexDirection,
          flexWrap: cs.flexWrap,
          links: [...nav.querySelectorAll('.navegacao__link')].map((a) => {
            const r = a.getBoundingClientRect();
            return { top: r.top, left: r.left, right: r.right };
          }),
        };
      });
      assert.equal(menu.links.length, 5); // cartão 28: + "Configurações" (antes "Perfil e acesso")
      if (celular) {
        // Cartão 20: o menu quebra em linhas e todas as abas ficam à vista,
        // sem rolar o menu.
        assert.equal(menu.direcao, 'row', `direção=${menu.direcao}`);
        assert.equal(menu.flexWrap, 'wrap', `flex-wrap=${menu.flexWrap}`);
        for (const l of menu.links)
          assert.ok(
            l.left >= 0 && l.right <= 390,
            `links=${JSON.stringify(menu.links)}`,
          );
        assert.ok(
          menu.links[1].left > menu.links[0].left,
          `lefts=${menu.links.map((x) => x.left)}`,
        );
      } else {
        assert.equal(menu.direcao, 'column', `direção=${menu.direcao}`);
        for (const l of menu.links)
          assert.ok(
            Math.abs(l.left - menu.links[0].left) <= 1,
            `lefts=${menu.links.map((x) => x.left)}`,
          );
        for (let i = 1; i < menu.links.length; i += 1)
          assert.ok(
            menu.links[i].top > menu.links[i - 1].top,
            `tops=${menu.links.map((x) => x.top)}`,
          );
      }

      // Página sem rolagem horizontal e tabelas, em cada aba
      for (const aba of abas) {
        await irPara(page, aba);
        const medida = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        assert.ok(
          medida.sw <= medida.iw,
          `aba ${aba}: scrollWidth=${medida.sw} innerWidth=${medida.iw}`,
        );
        if (aba !== 'produtos' && aba !== 'movimentacoes') continue;
        const wrap = page.locator(`#tab-${aba} .tabela-rolavel`);
        assert.equal(await wrap.isVisible(), true, `${aba}: .tabela-rolavel`);
        const t = await wrap.evaluate((el) => ({
          sw: el.scrollWidth,
          cw: el.clientWidth,
        }));
        // Cartão 20: no celular a tabela vira cartões e não rola mais; no
        // desktop cabe inteira. Nos dois casos nada passa da largura.
        assert.ok(
          t.sw <= t.cw,
          `${aba}: scrollWidth=${t.sw} clientWidth=${t.cw}`,
        );
        const cartoes = await page.evaluate((id) => {
          const tabela = document.querySelector(`#tab-${id} table`);
          const td = tabela.querySelector('tbody td[data-label]');
          return {
            cabecalho: getComputedStyle(tabela.querySelector('thead')).display,
            alturaCabecalho: tabela
              .querySelector('thead')
              .getBoundingClientRect().height,
            rotulo: getComputedStyle(td, '::before').content,
            dataLabel: td.dataset.label,
          };
        }, aba);
        if (celular) {
          assert.ok(
            cartoes.alturaCabecalho <= 1,
            `${aba}: thead fora da vista`,
          );
          assert.equal(
            cartoes.rotulo,
            `"${cartoes.dataLabel}"`,
            `${aba}: rótulo do campo`,
          );
        } else {
          assert.equal(
            cartoes.cabecalho,
            'table-header-group',
            `${aba}: thead`,
          );
          assert.equal(cartoes.rotulo, 'none', `${aba}: sem rótulo`);
        }
      }

      // Diálogos cabem na tela (só no celular)
      if (celular) {
        const cabe = async (sel, rotulo) => {
          const c = await page.locator(sel).boundingBox();
          assert.ok(c.x >= 0, `${rotulo}: x=${c.x}`);
          assert.ok(
            c.x + c.width <= 390,
            `${rotulo}: direita=${c.x + c.width}`,
          );
        };
        await h.abrirDialogoMovimentacao(page);
        await cabe('#movement-dialog', 'movimentação');
        await fecharMovimentacao(page);

        await abrirEdicao(page, 2);
        await cabe('#product-dialog', 'produto');
        await page.click('#product-cancel-btn');
        await dialogoFechado(page, 'product-dialog');

        await h.abrirExclusao(page, 8);
        await cabe('#remove-dialog', 'exclusão');
        await page.click('#remove-cancel-btn');
        await dialogoFechado(page, 'remove-dialog');
      }
    }, opts));
}
