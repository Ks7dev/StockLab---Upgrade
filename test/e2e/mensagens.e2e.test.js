'use strict';
// Cartão 25 (issue #27): avisos em fila (sucesso, aviso e erro) e sucesso só
// depois da gravação confirmada.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

// Falha da API (cartão 15): o servidor responde 500 com o formato de erro da API.
const FALHA_GRAVAR = 'Erro interno do servidor.';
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

// Falha de gravação simulada: toda escrita na API (POST/PUT/DELETE) responde 500
// até o teste desfazer; as leituras (GET) seguem normais.
const falharGravacao = (page) =>
  page.route('**/api/**', (rota) =>
    rota.request().method() === 'GET'
      ? rota.continue()
      : rota.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            erro: { mensagem: FALHA_GRAVAR, campo: null },
          }),
        }),
  );
const voltarGravacao = (page) => page.unroute('**/api/**');
// Falha do armazenamento local do navegador: só vale para os dados de acesso
// (login e perfis continuam no localStorage).
const falharArmazenamentoLocal = (page) =>
  page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('cheio', 'QuotaExceededError');
    };
  });
// Nada foi gravado no servidor: ainda são os dados de exemplo.
const nadaGravado = () => assert.deepStrictEqual(h.estado(), h.exemplo());
// Com falha, o diálogo de movimentação continua aberto: fecha antes de tentar de novo.
const entrada = async (page, quantidade = 1) => {
  if (await h.dialogoAberto(page))
    await page.click('[data-close="movement-dialog"].botao.botao--fantasma');
  await h.registrarMovimentacao(page, {
    produtoId: 2,
    tipo: 'entrada',
    quantidade,
  });
};
// O relógio dos testes é falso: avança o tempo para os avisos que somem sozinhos.
const passar = (page, ms) => page.clock.fastForward(ms);
const MOUSE = 'Mouse sem fio Pro';

test('MS1 movimentação com gravação falhando: só o erro, que fica até fechar', () =>
  comApp(async ({ page }) => {
    await falharGravacao(page);
    await entrada(page, 5);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(
      await page.locator('#toast .notificacao__item--erro').count(),
      1,
    );
    assert.equal(
      await page.locator('#toast .notificacao__item--sucesso').count(),
      0,
    );
    // A tela volta ao que está gravado: saldo e histórico não mudam.
    assert.equal(await h.saldoDe(page, MOUSE), '3');
    assert.equal(await h.linhasHistorico(page), 3);
    // Erro sem campo: o diálogo continua aberto para tentar de novo.
    assert.equal(await h.dialogoAberto(page), true);
    nadaGravado();
    // Muito tempo depois, o erro continua.
    await passar(page, 60000);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await page.locator('#toast.notificacao--visivel').count(), 1);
    // Só some quando o usuário fecha.
    await page.click('#toast .notificacao__fechar');
    assert.deepEqual(await h.avisos(page), []);
    assert.equal(await page.locator('#toast.notificacao--visivel').count(), 0);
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
    await h.esperarEnvio(page);
    await h.esperarToast(page, FALHA_GRAVAR);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(await h.texto(page, '#metric-products'), '8');
    assert.equal(await h.dialogoDeProdutoAberto(page), true);
    await page.click('#toast .notificacao__fechar');
    await page.click('#product-cancel-btn');

    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    await h.esperarToast(page, FALHA_GRAVAR);
    assert.deepEqual(await h.avisos(page), [FALHA_GRAVAR]);
    assert.equal(
      await page.locator('#toast .notificacao__item--sucesso').count(),
      0,
    );
    nadaGravado();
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
    await page.click('#toast .notificacao__fechar');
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
    // O contêiner é aria-live="polite" desde o carregamento; os itens de
    // sucesso e aviso (role="status") ficam dentro dele.
    assert.equal(
      await page.locator('#toast').getAttribute('aria-live'),
      'polite',
    );
    const sucesso = page.locator(
      '#toast[aria-live="polite"] .notificacao__item--sucesso',
    );
    assert.equal(await sucesso.count(), 1);
    assert.equal(await sucesso.getAttribute('role'), 'status');
    assert.equal(await sucesso.locator('button').count(), 0);

    await page.click('#add-btn');
    await page.fill('#input-name', 'Teclado novo');
    await page.fill('#input-sku', 'TEC-900');
    await page.fill('#input-price', '0');
    await page.fill('#input-stock', '4');
    await page.click('#product-save-btn');
    const aviso = page.locator('#toast .notificacao__item--aviso');
    assert.equal(await aviso.count(), 0, 'erro só no preço: sem aviso resumo');
    await page.fill('#input-price', '10');
    await page.fill('#input-sku', '');
    await page.click('#product-save-btn');
    assert.equal(await aviso.getAttribute('role'), 'status');
    assert.equal(await aviso.count(), 1);
    assert.equal(
      await aviso.evaluate((el) => el.closest('[aria-live="polite"]')?.id),
      'toast',
    );

    await page.keyboard.press('Escape');
    await falharGravacao(page);
    await entrada(page);
    const erro = page.locator('#toast .notificacao__item--erro');
    assert.equal(await erro.getAttribute('role'), 'alert');
    assert.equal(await erro.getAttribute('aria-live'), null);
    const fechar = erro.locator('button.notificacao__fechar');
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

const idFocado = (page) => page.evaluate(() => document.activeElement.id);
const falharReset = async (page) => {
  await falharGravacao(page);
  page.once('dialog', (d) => d.accept());
  await page.click('#reset-btn');
  await page.waitForSelector('#toast .notificacao__item--erro');
  await h.esperarEnvio(page);
};

const fecharComEnter = async (page) => {
  await page.focus('#toast .notificacao__fechar');
  await page.keyboard.press('Enter');
};

test('MS7 fechar o erro devolve o foco ao elemento anterior ou ao título', () =>
  comApp(async ({ page }) => {
    await falharReset(page);
    await fecharComEnter(page);
    assert.equal(await idFocado(page), 'reset-btn');

    // O elemento anterior sumiu da tela: o foco vai para o título da página.
    await falharReset(page);
    await page.evaluate(() => {
      document.getElementById('reset-btn').hidden = true;
    });
    await fecharComEnter(page);
    assert.equal(await idFocado(page), 'page-title');
  }));

test('MS8 a fila nunca passa de 5 itens: com só erros, sai o mais antigo', () =>
  comApp(async ({ page }) => {
    // Cinco erros de textos diferentes já na fila (nenhum some sozinho).
    await page.evaluate(() => {
      const fila = document.getElementById('toast');
      for (let i = 1; i <= 5; i++) {
        const d = document.createElement('div');
        d.className = 'notificacao__item notificacao__item--erro';
        d.innerHTML = `<span class="notificacao__texto">Erro antigo ${i}</span>`;
        fila.appendChild(d);
      }
    });
    await falharReset(page);
    const lista = await h.avisos(page);
    assert.equal(lista.length, 5);
    assert.equal(lista.includes('Erro antigo 1'), false);
    assert.equal(lista[4], FALHA_GRAVAR);
  }));

test('MS9 erro com diálogo modal aberto fica visível dentro do diálogo', () =>
  comApp(async ({ page }) => {
    const SENHA = 'Operador-teste-1';
    await h.abrirConfiguracoes(page, 'usuarios');
    await page.fill('#novo-usuario', 'oper1');
    await page.fill('#novo-nome', 'oper1');
    await page.fill('#novo-senha', SENHA);
    await page.fill('#novo-confirmacao', SENHA);
    await page.click('#novo-usuario-criar');
    await h.esperarToast(page, 'Usuário oper1 criado.');
    await h.limparToasts(page);

    await (
      await h.abrirIntegrante(page, 'oper1')
    )
      .locator('[data-redefinir-senha]')
      .click();
    await page.waitForSelector('#senha-usuario-dialog[open]');
    await page.fill('#redef-senha', 'Redefinida-123');
    await page.fill('#redef-confirmacao', 'Redefinida-123');
    await falharArmazenamentoLocal(page);
    await page.click('#redef-salvar');
    await page.waitForSelector('#toast .notificacao__item--erro');

    const erro = page.locator('#toast .notificacao__item--erro');
    assert.equal(await erro.isVisible(), true);
    assert.equal(
      await page.evaluate(
        () => document.getElementById('toast').parentElement.id,
      ),
      'senha-usuario-dialog',
    );
    // O erro está acima do backdrop: o clique no centro dele chega nele.
    assert.equal(
      await erro.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const topo = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        return el.contains(topo);
      }),
      true,
    );
    assert.deepEqual(await h.avisos(page), [
      'O navegador não conseguiu salvar os dados de acesso.',
    ]);
    assert.equal(
      await page.locator('#toast .notificacao__item--sucesso').count(),
      0,
    );
    assert.equal(
      await page.locator('#senha-usuario-dialog').getAttribute('open'),
      '',
    );
    // Fechar o diálogo devolve a fila ao lugar de origem; o erro continua.
    await page.click(
      '#senha-usuario-dialog [data-close]:not(.dialogo__fechar)',
    );
    await page.waitForSelector('#senha-usuario-dialog:not([open])', {
      state: 'attached',
    });
    await page.waitForFunction(
      () => document.getElementById('toast').parentElement.tagName === 'MAIN',
    );
    assert.equal(await erro.isVisible(), true);
  }));

test('MS10 aviso do cadastro de produto aparece dentro do diálogo aberto', () =>
  comApp(async ({ page }) => {
    await page.click('#add-btn');
    await page.fill('#input-name', '');
    await page.fill('#input-sku', '');
    await page.fill('#input-price', '10');
    await page.fill('#input-stock', '1');
    await page.click('#product-save-btn');
    const aviso = page.locator('#toast .notificacao__item--aviso');
    await aviso.waitFor();
    assert.equal(await aviso.isVisible(), true);
    assert.equal(
      await aviso.evaluate((el) => el.closest('dialog')?.id),
      'product-dialog',
    );
  }));
