'use strict';
// Issue #30: login, primeiro acesso do administrador e senha com PBKDF2.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const h = require('./helpers');
const regras = require('../../regras.js');

const KEY_ACESSO = 'stocklab.acesso.v15';
const KEY_CORROMPIDO = 'stocklab.acesso.v15.corrompido';
const KEY_SESSAO = 'stocklab.sessao.v15';
const KEY_TENTATIVAS = 'stocklab.tentativas.v15';
const KEY = 'stocklab.demo.v15';
const LOGIN_INVALIDO = 'Usuário ou senha inválidos.';
const AVISO_SAIU = 'Você saiu do StockLab.';
const AVISO_SESSAO_ENCERRADA =
  'Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.';
const AVISO_ACESSO_CORROMPIDO =
  'Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador.';
const ADMIN_JA_CRIADO =
  'O administrador já foi criado em outra aba. Entre com usuário e senha.';
const ERRO_SEM_CRIPTO =
  'Este navegador não oferece a criptografia necessária para o login. Abra o index.html no Google Chrome ou no Microsoft Edge, direto do arquivo ou por http://localhost.';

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

// Nova aba no mesmo contexto, com a captura de pageerror somada à da aba principal.
async function novaAba(app) {
  const aba = await app.context.newPage();
  aba.on('pageerror', (e) => app.erros.push(e));
  await aba.goto(h.URL_APP);
  return aba;
}

const visivel = (page, seletor) => page.locator(seletor).isVisible();
const local = (page, chave) =>
  page.evaluate((k) => localStorage.getItem(k), chave);
const sessao = (page, chave) =>
  page.evaluate((k) => sessionStorage.getItem(k), chave);
const idFocado = (page) => page.evaluate(() => document.activeElement.id);
const largura = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

// Uma tentativa de login com falha (ou bloqueada): devolve o texto de #login-erro.
async function tentar(page, usuario, senha) {
  await page.fill('#login-usuario', usuario);
  await page.fill('#login-senha', senha);
  await page.click('#login-enviar');
  await page.locator('#login-erro').waitFor({ state: 'visible' });
  return h.texto(page, '#login-erro');
}

test('AC1: sem sessão, nenhum dado do estoque é lido nem mostrado', () =>
  comApp(
    async (app) => {
      const { page } = app;
      assert.equal(await visivel(page, '#login-screen'), true);
      assert.equal(await visivel(page, '#layout'), false);
      assert.equal(await h.texto(page, '#metric-products'), '-');
      assert.equal(await page.locator('#product-table tr').count(), 0);
      assert.equal(await page.locator('#movement-table tr').count(), 0);
      assert.equal(await local(page, KEY), null);
      assert.equal(await visivel(page, '#primeiro-acesso'), true);
      assert.equal(await visivel(page, '#login-painel'), false);

      await h.primeiroAcesso(page);
      const outra = await novaAba(app);
      await outra.locator('#login-painel').waitFor({ state: 'visible' });
      assert.equal(await visivel(outra, '#login-screen'), true);
      assert.equal(await visivel(outra, '#layout'), false);
      assert.equal(await h.texto(outra, '#metric-products'), '-');
      assert.equal(await visivel(outra, '#login-painel'), true);
    },
    { semLogin: true },
  ));

test('AC2: primeiro acesso valida os campos e grava só o hash PBKDF2', () =>
  comApp(
    async (app) => {
      const { page } = app;
      await page.fill('#pa-senha', 'curta1');
      await page.fill('#pa-confirmacao', 'curta1');
      await page.click('#pa-enviar');
      assert.equal(
        await h.texto(page, '#pa-erro'),
        'A senha precisa ter pelo menos 8 caracteres.',
      );
      assert.equal(
        await page.getAttribute('#pa-senha', 'aria-invalid'),
        'true',
      );
      assert.equal(await idFocado(page), 'pa-senha');

      await page.fill('#pa-senha', h.SENHA_ADMIN);
      await page.fill('#pa-confirmacao', `${h.SENHA_ADMIN}-x`);
      await page.click('#pa-enviar');
      assert.equal(
        await h.texto(page, '#pa-erro'),
        'A confirmação não confere com a senha.',
      );
      assert.equal(await idFocado(page), 'pa-confirmacao');

      await page.fill('#pa-nome', '');
      await page.click('#pa-enviar');
      assert.equal(
        await h.texto(page, '#pa-erro'),
        'Informe o nome de exibição.',
      );
      assert.equal(await idFocado(page), 'pa-nome');
      assert.equal(await visivel(page, '#layout'), false);

      await page.fill('#pa-nome', 'Administrador');
      await h.primeiroAcesso(page);
      assert.equal(await visivel(page, '#layout'), true);
      assert.equal(await h.texto(page, '#user-name'), 'Administrador');
      assert.equal(await h.texto(page, '#user-role'), 'Administrador');
      assert.equal(await h.texto(page, '#user-avatar'), 'AD');
      assert.equal(await idFocado(page), 'page-title');

      const acesso = JSON.parse(await local(page, KEY_ACESSO));
      assert.equal(acesso.usuarios.length, 1);
      const u = acesso.usuarios[0];
      assert.deepEqual(
        {
          id: u.id,
          usuario: u.usuario,
          perfil: u.perfil,
          ativo: u.ativo,
          geracao: u.geracao,
          iteracoes: u.iteracoes,
        },
        {
          id: 1,
          usuario: 'admin',
          perfil: 'administrador',
          ativo: true,
          geracao: 0,
          iteracoes: 600000,
        },
      );
      assert.match(u.salt, /^[0-9a-f]{32}$/);
      assert.match(u.hash, /^[0-9a-f]{64}$/);
      assert.deepEqual(acesso.permissoes, {
        gestor: [...regras.PERMISSOES_PADRAO.gestor],
        operador: [...regras.PERMISSOES_PADRAO.operador],
      });
      const tudo = await page.evaluate(() =>
        JSON.stringify([
          JSON.stringify(localStorage),
          JSON.stringify(sessionStorage),
        ]),
      );
      assert.equal(tudo.includes(h.SENHA_ADMIN), false);
      const fonte = fs.readFileSync(
        path.resolve(__dirname, '../../app.js'),
        'utf8',
      );
      assert.equal(fonte.includes(h.SENHA_ADMIN), false);
    },
    { semLogin: true },
  ));

test('AC3: login errado mostra sempre a mesma mensagem genérica', () =>
  comApp(async ({ page }) => {
    await h.sair(page);
    for (const [usuario, senha] of [
      ['admin', 'senha-errada-1'],
      ['ninguem', h.SENHA_ADMIN],
      ['', h.SENHA_ADMIN],
    ]) {
      assert.equal(await tentar(page, usuario, senha), LOGIN_INVALIDO);
      assert.equal(await page.inputValue('#login-senha'), '');
      assert.equal(await visivel(page, '#layout'), false);
    }
    await h.entrar(page, '  ADMIN ', h.SENHA_ADMIN);
    assert.equal(await h.texto(page, '#user-name'), 'Administrador');
  }));

test('AC4: Sair encerra a sessão e esconde os dados', () =>
  comApp(async ({ page }) => {
    const antes = await local(page, KEY_ACESSO);
    await page.click('#logout-btn');
    await page.locator('#login-screen').waitFor({ state: 'visible' });
    assert.equal(await h.texto(page, '#login-aviso'), AVISO_SAIU);
    assert.equal(await sessao(page, KEY_SESSAO), null);
    assert.equal(await visivel(page, '#layout'), false);
    assert.equal(await h.texto(page, '#metric-products'), '-');
    await page.reload();
    assert.equal(await visivel(page, '#login-screen'), true);
    assert.equal(await visivel(page, '#layout'), false);
    assert.equal(await visivel(page, '#login-aviso'), false);
    assert.equal(await local(page, KEY_ACESSO), antes);
  }));

test('AC5: uma aba nova exige login e não derruba a aba logada', () =>
  comApp(async (app) => {
    const { page: abaA } = app;
    const abaB = await novaAba(app);
    assert.equal(await visivel(abaB, '#login-screen'), true);
    assert.equal(await visivel(abaB, '#layout'), false);
    await h.entrar(abaB);
    assert.equal(await h.texto(abaB, '#user-name'), 'Administrador');
    assert.equal(await visivel(abaA, '#layout'), true);
    assert.equal(await h.texto(abaA, '#user-name'), 'Administrador');
  }));

test('AC6: sessão inválida ou apagada leva à tela de entrada', () =>
  comApp(async (app) => {
    const { page: abaA } = app;
    for (const valor of [
      '{"usuarioId":99,"geracao":0}',
      '{"usuarioId":1,"geracao":5}',
      '{',
      '"x"',
    ]) {
      await abaA.evaluate(
        ([k, v]) => sessionStorage.setItem(k, v),
        [KEY_SESSAO, valor],
      );
      await abaA.reload();
      assert.equal(await visivel(abaA, '#login-screen'), true, valor);
      assert.equal(await visivel(abaA, '#layout'), false, valor);
      assert.equal(await visivel(abaA, '#login-painel'), true, valor);
    }
    await h.entrar(abaA);

    const abaB = await novaAba(app);
    await h.entrar(abaB);
    await abaB.evaluate((k) => localStorage.removeItem(k), KEY_ACESSO);
    await abaA.waitForSelector('#login-screen', { state: 'visible' });
    assert.equal(await h.texto(abaA, '#login-aviso'), AVISO_SESSAO_ENCERRADA);
    assert.equal(await visivel(abaA, '#primeiro-acesso'), true);
    assert.equal(await visivel(abaA, '#layout'), false);
  }));

test('AC7: da 5ª falha seguida em diante há espera antes de tentar de novo', () =>
  comApp(async ({ page }) => {
    await h.sair(page);
    for (let i = 0; i < 5; i += 1)
      assert.equal(
        await tentar(page, 'admin', 'senha-errada-1'),
        LOGIN_INVALIDO,
      );
    assert.equal(
      await tentar(page, 'admin', h.SENHA_ADMIN),
      'Muitas tentativas seguidas. Aguarde 1 s e tente de novo.',
    );
    assert.equal(await visivel(page, '#layout'), false);
    await page.waitForTimeout(1100);
    await page.click('#login-enviar');
    await page.locator('#layout').waitFor();
    assert.equal(await h.texto(page, '#user-name'), 'Administrador');
    assert.equal(await sessao(page, KEY_TENTATIVAS), null);
  }));

test('AC8: primeiro acesso concorrente não sobrescreve o administrador', async () => {
  const a = await h.abrirApp(browser, { semLogin: true });
  const c = await h.abrirApp(browser, { semLogin: true });
  try {
    // (a) A cria o administrador; B, sem recarregar, passa para o login.
    const abaB = await novaAba(a);
    assert.equal(await visivel(abaB, '#primeiro-acesso'), true);
    await h.primeiroAcesso(a.page);
    await abaB.locator('#login-painel').waitFor({ state: 'visible' });
    assert.equal(await visivel(abaB, '#primeiro-acesso'), false);
    assert.equal(await visivel(abaB, '#layout'), false);

    // (b) Corrida dentro do envio: o texto já existe quando o submit confere.
    const copia = await local(a.page, KEY_ACESSO);
    assert.ok(copia);
    await c.page.fill('#pa-senha', 'outra-senha-9');
    await c.page.fill('#pa-confirmacao', 'outra-senha-9');
    await c.page.evaluate(
      ([k, v]) => localStorage.setItem(k, v),
      [KEY_ACESSO, copia],
    );
    await c.page.click('#pa-enviar');
    await c.page.locator('#login-painel').waitFor({ state: 'visible' });
    assert.equal(await h.texto(c.page, '#login-aviso'), ADMIN_JA_CRIADO);
    assert.equal(await visivel(c.page, '#layout'), false);
    assert.equal(await local(c.page, KEY_ACESSO), copia);
    assert.equal(a.erros.length + c.erros.length, 0);
  } finally {
    await a.context.close();
    await c.context.close();
  }
});

test('AC9: chave de acesso corrompida volta ao primeiro acesso, sem tocar no estoque', async () => {
  // JSON ilegível.
  await comApp(async ({ page }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'entrada',
      quantidade: 1,
    });
    const estoque = await local(page, KEY);
    assert.ok(estoque);
    await page.evaluate(
      ([k, s]) => {
        localStorage.setItem(k, '{x');
        sessionStorage.removeItem(s);
      },
      [KEY_ACESSO, KEY_SESSAO],
    );
    await page.reload();
    assert.equal(await h.texto(page, '#login-aviso'), AVISO_ACESSO_CORROMPIDO);
    assert.equal(await visivel(page, '#primeiro-acesso'), true);
    assert.equal(await visivel(page, '#layout'), false);
    assert.equal(await local(page, KEY_CORROMPIDO), '{x');
    assert.equal(await local(page, KEY), estoque);
  });
  // JSON válido, mas sem administrador ativo.
  await comApp(async ({ page }) => {
    const estoque = await local(page, KEY);
    const acesso = JSON.parse(await local(page, KEY_ACESSO));
    acesso.usuarios[0].ativo = false;
    const texto = JSON.stringify(acesso);
    await page.evaluate(
      ([k, v, s]) => {
        localStorage.setItem(k, v);
        sessionStorage.removeItem(s);
      },
      [KEY_ACESSO, texto, KEY_SESSAO],
    );
    await page.reload();
    assert.equal(await h.texto(page, '#login-aviso'), AVISO_ACESSO_CORROMPIDO);
    assert.equal(await visivel(page, '#primeiro-acesso'), true);
    assert.equal(await local(page, KEY_CORROMPIDO), texto);
    assert.equal(await local(page, KEY), estoque);
  });
});

test('AC10: rótulos, foco, Enter e 390 px', async () => {
  await comApp(
    async ({ page }) => {
      const pa = page.locator('#primeiro-acesso');
      assert.equal(
        await pa.getByLabel('Senha', { exact: true }).evaluate((e) => e.id),
        'pa-senha',
      );
      assert.equal(
        await pa.getByLabel('Confirmar senha').evaluate((e) => e.id),
        'pa-confirmacao',
      );
      assert.equal(await idFocado(page), 'pa-senha');
      assert.equal(await page.getAttribute('#login-erro', 'role'), 'alert');
      await h.primeiroAcesso(page);
      await h.sair(page);
      assert.equal(
        await page
          .locator('#login-painel')
          .getByLabel('Usuário')
          .evaluate((e) => e.id),
        'login-usuario',
      );
      assert.equal(await idFocado(page), 'login-usuario');
      await page.fill('#login-usuario', 'admin');
      await page.fill('#login-senha', h.SENHA_ADMIN);
      await page.press('#login-senha', 'Enter');
      await page.locator('#layout').waitFor();
      assert.equal(await h.texto(page, '#user-name'), 'Administrador');
    },
    { semLogin: true },
  );

  await comApp(
    async ({ page }) => {
      assert.ok((await largura(page)) <= 390, 'primeiro acesso');
      const caixa = await page.locator('.login-card').boundingBox();
      assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390, 'cartão');
      await h.primeiroAcesso(page);
      assert.ok((await largura(page)) <= 390, 'visão geral');
      assert.equal(await visivel(page, '#logout-btn'), true);
      const sairCaixa = await page.locator('#logout-btn').boundingBox();
      assert.ok(sairCaixa.x >= 0 && sairCaixa.x + sairCaixa.width <= 390);
      await h.sair(page);
      assert.ok((await largura(page)) <= 390, 'tela de login');
    },
    { viewport: { width: 390, height: 844 }, semLogin: true },
  );
});

test('AC11: Restaurar dados não apaga o acesso', () =>
  comApp(async ({ page }) => {
    const antes = await local(page, KEY_ACESSO);
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'entrada',
      quantidade: 1,
    });
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    assert.equal(
      await h.texto(page, '#toast'),
      'Dados da demonstração restaurados.',
    );
    assert.equal(await local(page, KEY_ACESSO), antes);
    assert.equal(await visivel(page, '#layout'), true);
    assert.equal(await h.texto(page, '#user-name'), 'Administrador');
  }));

test('AC12: sem crypto.subtle o login avisa e não dá erro', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const erros = [];
  try {
    await context.addInitScript(() =>
      Object.defineProperty(Crypto.prototype, 'subtle', {
        get: () => undefined,
      }),
    );
    const page = await context.newPage();
    page.on('pageerror', (e) => erros.push(e));
    await page.goto(h.URL_APP);
    assert.equal(await h.texto(page, '#login-aviso'), ERRO_SEM_CRIPTO);
    const botao = (await visivel(page, '#pa-enviar'))
      ? '#pa-enviar'
      : '#login-enviar';
    assert.equal(await visivel(page, botao), true);
    assert.equal(await page.locator(botao).isDisabled(), true);
    assert.equal(await visivel(page, '#layout'), false);
    assert.equal(erros.length, 0, `pageerror: ${erros.join('; ')}`);
  } finally {
    await context.close();
  }
});
