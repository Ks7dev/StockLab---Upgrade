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
  'Este navegador não oferece a criptografia necessária para o login. Abra o StockLab (http://127.0.0.1:3000) no Google Chrome ou no Microsoft Edge.';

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
    // O botão fica desabilitado, com a contagem, durante a espera.
    assert.equal(await page.isDisabled('#login-enviar'), true);
    assert.equal(await h.texto(page, '#login-enviar'), 'Aguarde 1 s…');
    // Forçar o envio durante a espera também é recusado, sem calcular a senha.
    await page.fill('#login-senha', h.SENHA_ADMIN);
    await page.evaluate(() =>
      document.getElementById('login-form').requestSubmit(),
    );
    await page.waitForFunction(
      () =>
        document.getElementById('login-erro').textContent ===
        'Muitas tentativas seguidas. Aguarde 1 s e tente de novo.',
    );
    assert.equal(await visivel(page, '#layout'), false);
    await page.waitForFunction(
      () => !document.getElementById('login-enviar').disabled,
    );
    assert.equal(await h.texto(page, '#login-enviar'), 'Entrar');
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
  await comApp(async ({ page, servidor }) => {
    await h.registrarMovimentacao(page, {
      produtoId: 2,
      tipo: 'entrada',
      quantidade: 1,
    });
    // O estoque mora no servidor: a chave de acesso corrompida não o toca.
    const estoqueNoServidor = () =>
      JSON.stringify(servidor.repositorio.obterEstado());
    const estoque = estoqueNoServidor();
    assert.equal(servidor.repositorio.obterEstado().movements.length, 4);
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
    assert.equal(estoqueNoServidor(), estoque);
  });
  // JSON válido, mas sem administrador ativo.
  await comApp(async ({ page, servidor }) => {
    const estoque = JSON.stringify(servidor.repositorio.obterEstado());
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
    assert.equal(JSON.stringify(servidor.repositorio.obterEstado()), estoque);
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
    await h.esperarToast(page, 'Dados da demonstração restaurados.');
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
    await h.servidorDeTeste();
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

// ---- Aba Configurações (antes "Perfil e acesso") e permissões entre abas (AC13-AC24) ----

const SENHA_GESTOR = 'Gestor-teste-1';
const SENHA_OPERADOR = 'Operador-teste-1';
const ERRO_USUARIO =
  'O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.';
const ULTIMO_ADMIN = 'É preciso manter pelo menos um administrador ativo.';
const SEM_GERENCIAR =
  'Seu perfil não tem permissão para gerenciar usuários e permissões.';

const irPara = (page, aba) => page.click(`.nav-link[data-tab="${aba}"]`);
const acesso = async (page) => JSON.parse(await local(page, KEY_ACESSO));
const limparToast = (page) => h.limparToasts(page);
const esperarTexto = (page, id, texto) =>
  page.waitForFunction(
    ([i, t]) => document.getElementById(i).textContent === t,
    [id, texto],
  );
const esperarToast = (page, texto) => h.esperarToast(page, texto);
// Seleciona o usuário na lista e devolve o detalhe (perfil, situação e ações).
const linhaUsuario = (page, usuario) => h.abrirIntegrante(page, usuario);

async function preencherNovoUsuario(
  page,
  { usuario, nome, perfil = 'operador', senha, confirmacao = senha },
) {
  await page.fill('#novo-usuario', usuario);
  await page.fill('#novo-nome', nome);
  await page.selectOption('#novo-perfil', perfil);
  await page.fill('#novo-senha', senha);
  await page.fill('#novo-confirmacao', confirmacao);
}

async function criarUsuario(
  page,
  { usuario, nome = usuario, perfil = 'operador', senha },
) {
  await h.abrirConfiguracoes(page, 'usuarios');
  await preencherNovoUsuario(page, { usuario, nome, perfil, senha });
  await page.click('#novo-usuario-criar');
  await esperarToast(page, `Usuário ${usuario} criado.`);
}

// Nova aba (sessão própria) já logada.
async function abaComo(app, usuario, senha) {
  const aba = await novaAba(app);
  await h.entrar(aba, usuario, senha);
  return aba;
}

async function esperarEntrada(page, aviso) {
  await page.locator('#login-screen').waitFor();
  assert.equal(await h.texto(page, '#login-aviso'), aviso);
}

test('AC13: o administrador cria gestor e operador e valida os campos', () =>
  comApp(async (app) => {
    const { page } = app;
    await h.abrirConfiguracoes(page, 'usuarios');
    const base = {
      usuario: 'novo1',
      nome: 'Novo Um',
      senha: 'Senha-boa-123',
    };
    const casos = [
      [{ usuario: 'a' }, ERRO_USUARIO],
      [{ usuario: 'ADMIN' }, 'Este usuário já existe.'],
      [{ nome: '' }, 'Informe o nome de exibição.'],
      [
        { senha: 'curta', confirmacao: 'curta' },
        'A senha precisa ter pelo menos 8 caracteres.',
      ],
      [
        { confirmacao: 'Outra-senha-123' },
        'A confirmação não confere com a senha.',
      ],
    ];
    for (const [mudanca, erro] of casos) {
      await preencherNovoUsuario(page, { ...base, ...mudanca });
      await page.click('#novo-usuario-criar');
      await esperarTexto(page, 'novo-usuario-erro', erro);
      assert.equal(await visivel(page, '#novo-usuario-erro'), true);
      assert.equal((await acesso(page)).usuarios.length, 1, erro);
    }
    await criarUsuario(page, {
      usuario: 'gestor1',
      nome: 'Gestora Um',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await criarUsuario(page, {
      usuario: 'oper1',
      nome: 'Operador Um',
      perfil: 'operador',
      senha: SENHA_OPERADOR,
    });
    assert.equal(await page.locator('#int-lista li').count(), 3);
    assert.equal(
      await (await linhaUsuario(page, 'oper1')).locator('select').inputValue(),
      'operador',
    );
    assert.equal(
      await (
        await linhaUsuario(page, 'gestor1')
      )
        .locator('select')
        .inputValue(),
      'gestor',
    );
    const b = await abaComo(app, 'oper1', SENHA_OPERADOR);
    assert.equal(await h.texto(b, '#user-role'), 'Operador');
    const c = await abaComo(app, 'gestor1', SENHA_GESTOR);
    assert.equal(await h.texto(c, '#user-role'), 'Gestor');
  }));

test('AC14: o gestor tem os padrões e não vê usuários nem permissões', () =>
  comApp(async (app) => {
    await criarUsuario(app.page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    assert.equal(await visivel(g, '#add-btn'), true);
    assert.equal(await visivel(g, '#reset-btn'), false);
    await irPara(g, 'produtos');
    assert.equal(await visivel(g, '#export-btn'), true);
    assert.ok((await g.locator('[data-edit]').count()) > 0);
    assert.ok((await g.locator('[data-remove]').count()) > 0);
    await irPara(g, 'perfil');
    assert.equal(await visivel(g, '#painel-meu-perfil'), true);
    assert.equal(await visivel(g, '#painel-usuarios'), false);
    assert.equal(await visivel(g, '#painel-permissoes'), false);
    await g.click('#add-btn');
    await g.fill('#input-name', 'Produto do gestor');
    await g.fill('#input-sku', 'GES-001');
    await g.fill('#input-price', '10');
    await g.fill('#input-stock', '3');
    await g.click('#product-save-btn');
    await esperarToast(g, 'Produto cadastrado.');
  }));

test('AC15: o operador não tem botões e as ações são recusadas mesmo forçando o DOM', () =>
  comApp(async (app) => {
    await criarUsuario(app.page, {
      usuario: 'oper1',
      senha: SENHA_OPERADOR,
    });
    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    let dialogos = 0;
    let downloads = 0;
    o.on('dialog', (d) => {
      dialogos += 1;
      d.dismiss();
    });
    o.on('download', () => {
      downloads += 1;
    });
    for (const id of ['add-btn', 'reset-btn']) {
      assert.equal(await visivel(o, `#${id}`), false, id);
      assert.equal(await o.$eval(`#${id}`, (el) => el.hidden), true, id);
    }
    await irPara(o, 'produtos');
    assert.equal(await visivel(o, '#export-btn'), false);
    assert.equal(await o.$eval('#export-btn', (el) => el.hidden), true);
    assert.equal(await o.locator('[data-edit]').count(), 0);
    assert.equal(await o.locator('[data-remove]').count(), 0);
    assert.equal(
      await o
        .locator('#product-table tr')
        .first()
        .locator('td')
        .last()
        .innerText(),
      '—',
    );
    await irPara(o, 'movimentacoes');
    assert.equal(await visivel(o, '#move-btn'), true);
    await h.registrarMovimentacao(o, {
      produtoId: 3,
      tipo: 'entrada',
      quantidade: 1,
    });
    await esperarToast(o, 'Movimentação registrada com sucesso.');
    const produtos = async () =>
      (await app.servidor.api('GET', '/api/produtos')).corpo.length;
    assert.equal(await produtos(), 8);

    // (a) exportar
    await irPara(o, 'produtos');
    await limparToast(o);
    await o.evaluate(() => {
      document.getElementById('export-btn').hidden = false;
    });
    await o.click('#export-btn');
    await esperarToast(o, 'Seu perfil não tem permissão para exportar CSV.');
    // (b) excluir
    await limparToast(o);
    await o.evaluate(() => {
      document
        .querySelector('#product-table tr td:last-child')
        .insertAdjacentHTML('beforeend', '<button data-remove="2">x</button>');
    });
    await o.click('#product-table [data-remove="2"]');
    await esperarToast(
      o,
      'Seu perfil não tem permissão para excluir produtos.',
    );
    assert.equal(await o.$eval('#remove-dialog', (el) => el.open), false);
    // (c) cadastrar produto
    await limparToast(o);
    await o.evaluate(() =>
      document.getElementById('product-dialog').showModal(),
    );
    await o.fill('#input-name', 'Produto forçado');
    await o.fill('#input-sku', 'FOR-001');
    await o.fill('#input-price', '10');
    await o.fill('#input-stock', '1');
    await o.click('#product-save-btn');
    await esperarToast(
      o,
      'Seu perfil não tem permissão para cadastrar ou editar produtos.',
    );
    assert.equal(await o.$eval('#product-dialog', (el) => el.open), false);
    assert.equal(await produtos(), 8);
    // (d) restaurar
    await limparToast(o);
    await o.evaluate(() => {
      document.getElementById('reset-btn').hidden = false;
    });
    await o.click('#reset-btn');
    await esperarToast(
      o,
      'Seu perfil não tem permissão para restaurar os dados.',
    );
    assert.equal(dialogos, 0);
    // (e) criar usuário
    await irPara(o, 'perfil');
    const antes = await local(o, KEY_ACESSO);
    await limparToast(o);
    await o.evaluate(() => {
      document.getElementById('cfg-painel-usuarios').hidden = false;
      document.getElementById('painel-usuarios').hidden = false;
    });
    await preencherNovoUsuario(o, {
      usuario: 'forcado',
      nome: 'Forçado',
      perfil: 'administrador',
      senha: 'Forcado-123',
    });
    await o.click('#novo-usuario-criar');
    await esperarToast(o, SEM_GERENCIAR);
    assert.equal(await local(o, KEY_ACESSO), antes);
    // (f) salvar permissões
    await limparToast(o);
    await o.evaluate(() => {
      document.getElementById('cfg-painel-usuarios').hidden = false;
      document.getElementById('painel-permissoes').hidden = false;
    });
    await o.click('#permissoes-salvar');
    await esperarToast(o, SEM_GERENCIAR);
    assert.equal(await local(o, KEY_ACESSO), antes);
    assert.equal(downloads, 0);
    assert.equal(dialogos, 0);
  }));

test('AC16: a matriz de permissões muda a interface das outras abas', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    assert.equal(await page.locator('[data-perfil="gestor"]').count(), 5);
    assert.equal(await page.locator('[data-perfil="operador"]').count(), 5);
    assert.equal(
      await page.locator('[data-permissao="gerenciar_usuarios"]').count(),
      0,
    );
    const colunaAdmin = page.locator(
      '#permissoes-tabela td:nth-child(2) input',
    );
    assert.equal(await colunaAdmin.count(), 6);
    for (let i = 0; i < 6; i += 1) {
      assert.equal(await colunaAdmin.nth(i).isDisabled(), true);
      assert.equal(await colunaAdmin.nth(i).isChecked(), true);
    }
    const b = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await irPara(b, 'produtos');
    assert.equal(await visivel(b, '#export-btn'), true);
    await page.uncheck('#perm-gestor-exportar');
    await page.check('#perm-operador-produto_excluir');
    await page.click('#permissoes-salvar');
    await esperarToast(page, 'Permissões salvas.');
    await b.waitForFunction(() => document.getElementById('export-btn').hidden);
    assert.equal(await visivel(b, '#export-btn'), false);
    assert.deepEqual((await acesso(page)).permissoes, {
      gestor: ['movimentar', 'produto_editar', 'produto_excluir'],
      operador: ['movimentar', 'produto_excluir'],
    });
    const c = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await irPara(c, 'produtos');
    assert.ok((await c.locator('[data-remove]').count()) > 0);
    assert.equal(await c.locator('[data-edit]').count(), 0);
  }));

test('AC17: usuário desativado perde a sessão e volta ao ser reativado', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    const b = await abaComo(app, 'oper1', SENHA_OPERADOR);
    const linha = await linhaUsuario(page, 'oper1');
    await linha.locator('[data-alternar-ativo]').click();
    await esperarToast(page, 'Usuário oper1 desativado.');
    assert.equal(await linha.locator('.state-badge').innerText(), 'Inativo');
    await esperarEntrada(b, AVISO_SESSAO_ENCERRADA);
    assert.equal(await tentar(b, 'oper1', SENHA_OPERADOR), LOGIN_INVALIDO);
    await linha.locator('[data-alternar-ativo]').click();
    await esperarToast(page, 'Usuário oper1 ativado.');
    await h.entrar(b, 'oper1', SENHA_OPERADOR);
    assert.equal(await h.texto(b, '#user-name'), 'oper1');
  }));

test('AC18: perfil e permissões alterados em outra aba reaplicam a tela', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    const b = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await h.abrirDialogoMovimentacao(b);
    assert.equal(await h.dialogoAberto(b), true);
    const select = (await linhaUsuario(page, 'oper1')).locator('select');
    await select.selectOption('gestor');
    await esperarToast(page, 'Perfil de oper1 alterado para Gestor.');
    await b.waitForFunction(
      () => document.getElementById('user-role').textContent === 'Gestor',
    );
    assert.equal(await visivel(b, '#add-btn'), true);
    await select.selectOption('operador');
    await esperarToast(page, 'Perfil de oper1 alterado para Operador.');
    await page.uncheck('#perm-operador-movimentar');
    await page.click('#permissoes-salvar');
    await esperarToast(page, 'Permissões salvas.');
    await b.waitForFunction(
      () => !document.getElementById('movement-dialog').open,
    );
    assert.equal(await h.dialogoAberto(b), false);
    await b.waitForFunction(() => document.getElementById('move-btn').hidden);
    assert.equal(await visivel(b, '#move-btn'), false);
    await limparToast(b);
    await b.evaluate(() =>
      document.getElementById('movement-dialog').showModal(),
    );
    await b.click('#movement-form button[type="submit"]');
    await esperarToast(
      b,
      'Seu perfil não tem permissão para registrar movimentações.',
    );
  }));

test('AC19: o último administrador ativo não pode ser rebaixado nem desativado', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'usuarios');
    const antes = await local(page, KEY_ACESSO);
    const linhaAdmin = await linhaUsuario(page, 'admin');
    await linhaAdmin.locator('select').selectOption('gestor');
    await esperarToast(page, ULTIMO_ADMIN);
    await page.waitForFunction(
      () =>
        document.querySelector('[data-perfil-de="1"]').value ===
        'administrador',
    );
    assert.equal(await local(page, KEY_ACESSO), antes);
    await limparToast(page);
    await linhaAdmin.locator('[data-alternar-ativo]').click();
    await esperarToast(page, ULTIMO_ADMIN);
    assert.equal(await local(page, KEY_ACESSO), antes);
    assert.equal(await visivel(page, '#layout'), true);
    await criarUsuario(page, {
      usuario: 'admin2',
      perfil: 'administrador',
      senha: SENHA_GESTOR,
    });
    const linha2 = await linhaUsuario(page, 'admin2');
    await linha2.locator('[data-alternar-ativo]').click();
    await esperarToast(page, 'Usuário admin2 desativado.');
    await linha2.locator('[data-alternar-ativo]').click();
    await esperarToast(page, 'Usuário admin2 ativado.');
    // admin2 está selecionado: tem Redefinir senha; o próprio administrador não tem.
    assert.equal(
      await linha2.locator('[data-redefinir-senha]').isVisible(),
      true,
    );
    await linhaUsuario(page, 'admin');
    assert.equal(
      await linhaAdmin.locator('[data-redefinir-senha]').isVisible(),
      false,
    );
  }));

test('AC20: trocar a senha exige a atual; nome de exibição', () =>
  comApp(async (app) => {
    const { page } = app;
    const NOVA = 'Nova-senha-123';
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await irPara(page, 'perfil');
    const hashAntes = (await acesso(page)).usuarios[0].hash;
    const trocar = async (atualSenha, nova) => {
      await page.fill('#senha-atual', atualSenha);
      await page.fill('#senha-nova', nova);
      await page.fill('#senha-confirmacao', nova);
      await page.click('#perfil-senha-salvar');
    };
    await trocar('errada-123', NOVA);
    await esperarTexto(page, 'perfil-senha-erro', 'A senha atual não confere.');
    assert.equal((await acesso(page)).usuarios[0].hash, hashAntes);
    await trocar(h.SENHA_ADMIN, 'curta');
    await esperarTexto(
      page,
      'perfil-senha-erro',
      'A senha precisa ter pelo menos 8 caracteres.',
    );
    assert.equal((await acesso(page)).usuarios[0].hash, hashAntes);
    await trocar(h.SENHA_ADMIN, NOVA);
    await esperarToast(page, 'Senha alterada.');
    const depois = (await acesso(page)).usuarios[0];
    assert.equal(depois.geracao, 1);
    assert.notEqual(depois.hash, hashAntes);
    assert.equal(await visivel(page, '#layout'), true);
    await esperarEntrada(b, AVISO_SESSAO_ENCERRADA);
    await h.sair(page);
    assert.equal(await tentar(page, 'admin', h.SENHA_ADMIN), LOGIN_INVALIDO);
    await h.entrar(page, 'admin', NOVA);
    await irPara(page, 'perfil');
    await page.fill('#perfil-nome', 'Admin Geral');
    await page.click('#perfil-nome-salvar');
    await esperarToast(page, 'Perfil atualizado.');
    assert.equal(await h.texto(page, '#user-name'), 'Admin Geral');
    assert.equal(await h.texto(page, '#user-avatar'), 'AG');
    await page.fill('#perfil-nome', '');
    await page.click('#perfil-nome-salvar');
    await esperarTexto(page, 'perfil-nome-erro', 'Informe o nome de exibição.');
  }));

test('AC21: o administrador redefine a senha de outro usuário', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    const b = await abaComo(app, 'oper1', SENHA_OPERADOR);
    const NOVA = 'Redefinida-123';
    await (
      await linhaUsuario(page, 'oper1')
    )
      .locator('[data-redefinir-senha]')
      .click();
    await page.waitForSelector('#senha-usuario-dialog[open]');
    assert.equal(
      await h.texto(page, '#senha-usuario-desc'),
      'Nova senha para oper1.',
    );
    await page.fill('#redef-senha', 'curta');
    await page.fill('#redef-confirmacao', 'curta');
    await page.click('#redef-salvar');
    await esperarTexto(
      page,
      'redef-erro',
      'A senha precisa ter pelo menos 8 caracteres.',
    );
    await page.fill('#redef-senha', NOVA);
    await page.fill('#redef-confirmacao', NOVA);
    await page.click('#redef-salvar');
    await esperarToast(page, 'Senha de oper1 redefinida.');
    assert.equal(
      await page.$eval('#senha-usuario-dialog', (el) => el.open),
      false,
    );
    await esperarEntrada(b, AVISO_SESSAO_ENCERRADA);
    assert.equal(await tentar(b, 'oper1', SENHA_OPERADOR), LOGIN_INVALIDO);
    await h.entrar(b, 'oper1', NOVA);
    assert.equal(await h.texto(b, '#user-role'), 'Operador');
  }));

test('AC22: nome com HTML é mostrado como texto', () =>
  comApp(async (app) => {
    const { page } = app;
    const NOME = '<img src=x onerror="window.__xss=1">';
    await criarUsuario(page, {
      usuario: 'xss1',
      nome: NOME,
      senha: SENHA_OPERADOR,
    });
    await linhaUsuario(page, 'xss1');
    assert.equal(await h.texto(page, '#int-nome'), NOME);
    assert.equal(
      await page
        .locator('#int-lista [data-integrante-usuario="xss1"] strong')
        .textContent(),
      NOME,
    );
    assert.equal(await page.locator('#painel-usuarios img').count(), 0);
    const b = await abaComo(app, 'xss1', SENHA_OPERADOR);
    assert.equal(await h.texto(b, '#user-name'), NOME);
    assert.equal(
      await b.evaluate(() => document.querySelectorAll('img').length),
      0,
    );
    assert.equal(await b.evaluate(() => window.__xss), undefined);
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    await preencherNovoUsuario(page, {
      usuario: '<b>x',
      nome: 'Teste',
      senha: 'Senha-boa-123',
    });
    await page.click('#novo-usuario-criar');
    await esperarTexto(page, 'novo-usuario-erro', ERRO_USUARIO);
  }));

test('AC23: cada usuário tem salt e hash próprios e nenhuma senha é guardada', () =>
  comApp(async (app) => {
    const { page } = app;
    const MESMA = 'Mesma-senha-12';
    await criarUsuario(page, { usuario: 'usr1', senha: MESMA });
    await criarUsuario(page, { usuario: 'usr2', senha: MESMA });
    const [, u1, u2] = (await acesso(page)).usuarios;
    assert.notEqual(u1.salt, u2.salt);
    assert.notEqual(u1.hash, u2.hash);
    assert.equal(u1.iteracoes, 600000);
    assert.equal(u2.iteracoes, 600000);
    const b = await abaComo(app, 'usr1', MESMA);
    for (const aba of [page, b]) {
      const tudo = await aba.evaluate(() =>
        JSON.stringify([
          Object.entries(localStorage),
          Object.entries(sessionStorage),
        ]),
      );
      assert.ok(!tudo.includes(MESMA));
      assert.ok(!tudo.includes(h.SENHA_ADMIN));
    }
  }));

test('AC24: a aba Configurações cabe em 390 px', () =>
  comApp(
    async ({ page }) => {
      await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
      assert.ok((await largura(page)) <= 390, 'largura');
      for (const id of ['painel-usuarios', 'painel-permissoes']) {
        assert.equal(await visivel(page, `#${id}`), true, id);
        const caixa = await page.locator(`#${id}`).boundingBox();
        assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390, id);
      }
      assert.equal(await visivel(page, '#novo-usuario-criar'), true);
      await (
        await linhaUsuario(page, 'oper1')
      )
        .locator('[data-redefinir-senha]')
        .click();
      await page.waitForSelector('#senha-usuario-dialog[open]');
      const caixa = await page.locator('#senha-usuario-dialog').boundingBox();
      assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390, 'diálogo');
      assert.ok((await largura(page)) <= 390, 'largura com diálogo');
    },
    { viewport: { width: 390, height: 844 } },
  ));
