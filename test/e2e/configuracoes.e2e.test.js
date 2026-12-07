'use strict';
// Cartão 30 (issue #63), parte 1: dados de acesso v2, Configurações, Meu perfil e login.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY_ACESSO = 'stocklab.acesso.v15';
const KEY_ACESSO_V1 = 'stocklab.acesso.v15.v1';
const KEY_CORROMPIDO = 'stocklab.acesso.v15.corrompido';
const AVISO_ACESSO_CORROMPIDO =
  'Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador.';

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

const local = (page, chave) =>
  page.evaluate((k) => localStorage.getItem(k), chave);
const acesso = async (page) => JSON.parse(await local(page, KEY_ACESSO));
const visivel = (page, seletor) => page.locator(seletor).isVisible();

// Grava no navegador os dados de acesso da versão 1 (como a v1.5 anterior gravava):
// o admin criado pelo app, mais uma gestora e uma operadora, e uma matriz própria.
// Devolve o texto exato gravado.
async function gravarAcessoV1(page) {
  return page.evaluate((chave) => {
    const atual = JSON.parse(localStorage.getItem(chave));
    const cred = (c) => ({
      salt: '0123456789abcdef0123456789abcdef',
      hash: c.repeat(64),
      iteracoes: 650000,
    });
    const v1 = {
      versao: 1,
      usuarios: [
        atual.usuarios[0],
        {
          id: 2,
          usuario: 'gabriela',
          nome: 'Gabriela Lima',
          perfil: 'gestor',
          ativo: true,
          geracao: 4,
          ...cred('b'),
        },
        {
          id: 7,
          usuario: 'ana',
          nome: 'Ana Souza',
          perfil: 'operador',
          ativo: false,
          geracao: 0,
          ...cred('c'),
        },
      ],
      permissoes: {
        gestor: ['movimentar', 'exportar'],
        operador: ['movimentar', 'produto_editar'],
      },
      proximoIdUsuario: 8,
    };
    const texto = JSON.stringify(v1);
    localStorage.setItem(chave, texto);
    return texto;
  }, KEY_ACESSO);
}

test('CF1: dados de acesso da versão 1 são migrados para a 2 sem perda, com cópia', () =>
  comApp(async ({ page }) => {
    const bruto = await gravarAcessoV1(page);
    const v1 = JSON.parse(bruto);
    await h.recarregar(page);
    // A sessão da aba continua valendo: o painel abre direto.
    assert.equal(await visivel(page, '#layout'), true);
    const v2 = await acesso(page);
    assert.equal(v2.versao, 2);
    assert.deepEqual(v2.usuarios, v1.usuarios);
    assert.deepEqual(v2.permissoes, v1.permissoes);
    assert.deepEqual(v2.solicitacoes, []);
    assert.equal(v2.proximoIdUsuario, 8);
    assert.equal(v2.proximoIdSolicitacao, 1);
    assert.equal(await local(page, KEY_ACESSO_V1), bruto);
    // As senhas continuam valendo: sai e entra de novo com a mesma senha.
    await h.sair(page);
    await h.entrar(page);
    assert.equal(await h.texto(page, '#user-name'), 'Administrador');
    assert.equal((await acesso(page)).versao, 2);
  }));

test('CF2: sem conseguir guardar a cópia, a versão 1 fica como estava e o app funciona', () =>
  comApp(async ({ page }) => {
    const bruto = await gravarAcessoV1(page);
    await page.addInitScript((chave) => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === chave) throw new Error('cota');
        return original.call(this, k, v);
      };
    }, KEY_ACESSO_V1);
    await h.recarregar(page);
    assert.equal(await visivel(page, '#layout'), true);
    assert.equal(await local(page, KEY_ACESSO), bruto);
    assert.equal(await local(page, KEY_ACESSO_V1), null);
    await h.sair(page);
    await h.entrar(page);
    assert.equal(await h.texto(page, '#user-role'), 'Administrador');
    assert.equal(await local(page, KEY_ACESSO), bruto);
  }));

test('CF3: dados da versão 1 inválidos voltam ao primeiro acesso e ficam guardados à parte', () =>
  comApp(async ({ page }) => {
    const bruto = await page.evaluate((chave) => {
      const v = JSON.parse(localStorage.getItem(chave));
      const v1 = {
        versao: 1,
        usuarios: v.usuarios.map((u) => ({ ...u, hash: 'curto' })),
        permissoes: v.permissoes,
        proximoIdUsuario: 2,
      };
      const texto = JSON.stringify(v1);
      localStorage.setItem(chave, texto);
      sessionStorage.clear();
      return texto;
    }, KEY_ACESSO);
    await page.reload();
    assert.equal(await visivel(page, '#primeiro-acesso'), true);
    assert.equal(await h.texto(page, '#login-aviso'), AVISO_ACESSO_CORROMPIDO);
    assert.equal(await local(page, KEY_CORROMPIDO), bruto);
  }));

// ---- Configurações: abas por perfil (CF4-CF9) ----
const SENHA_GESTOR = 'Gestor-teste-1';
const SENHA_OPERADOR = 'Operador-teste-1';

async function criarUsuario(
  page,
  { usuario, nome = usuario, perfil = 'operador', senha },
) {
  await h.abrirConfiguracoes(page, 'usuarios');
  await page.fill('#novo-usuario', usuario);
  await page.fill('#novo-nome', nome);
  await page.selectOption('#novo-perfil', perfil);
  await page.fill('#novo-senha', senha);
  await page.fill('#novo-confirmacao', senha);
  await page.click('#novo-usuario-criar');
  await h.esperarToast(page, `Usuário ${usuario} criado.`);
}

// Nova aba (sessão própria) já logada.
async function abaComo(app, usuario, senha) {
  const aba = await app.context.newPage();
  aba.on('pageerror', (e) => app.erros.push(e));
  await aba.goto(h.URL_APP);
  await h.entrar(aba, usuario, senha);
  return aba;
}

// Nomes das abas visíveis de Configurações, na ordem da tela.
const nomesDasAbas = (page) =>
  page.$$eval('#config-abas [role="tab"]:not([hidden])', (els) =>
    els.map((e) => e.firstChild.textContent.trim()),
  );
const abaSelecionada = (page) =>
  page.$eval('#config-abas [role="tab"][aria-selected="true"]', (e) => e.id);
const idFocado = (page) => page.evaluate(() => document.activeElement.id);

test('CF4: o menu é Configurações e as abas mudam por perfil', () =>
  comApp(async (app) => {
    const { page } = app;
    const menu = page.locator('.nav-link[data-tab="perfil"]');
    assert.equal(
      (await menu.textContent()).trim().replace(/^\S+\s/, ''),
      'Configurações',
    );
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });

    // Administrador
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.equal(await h.texto(page, '#crumb'), 'Configurações');
    assert.equal(await h.texto(page, '#page-title'), 'Configurações');
    assert.deepEqual(await nomesDasAbas(page), [
      'Meu perfil',
      'Usuários e permissões',
      'Liberação de acesso',
    ]);
    assert.equal(await page.getAttribute('#config-abas', 'role'), 'tablist');
    assert.equal(await abaSelecionada(page), 'cfg-aba-meu-perfil');
    assert.equal(await visivel(page, '#cfg-painel-meu-perfil'), true);
    assert.equal(await visivel(page, '#cfg-painel-usuarios'), false);
    await page.click('#cfg-aba-usuarios');
    assert.equal(await abaSelecionada(page), 'cfg-aba-usuarios');
    assert.equal(await visivel(page, '#cfg-painel-meu-perfil'), false);
    assert.equal(await visivel(page, '#painel-usuarios'), true);
    assert.equal(await visivel(page, '#painel-permissoes'), true);
    await page.click('#cfg-aba-liberacao');
    assert.equal(await visivel(page, '#cfg-painel-liberacao'), true);
    assert.equal(await visivel(page, '#painel-usuarios'), false);

    // Gestor
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await h.abrirConfiguracoes(g);
    assert.deepEqual(await nomesDasAbas(g), [
      'Meu perfil',
      'Solicitar acesso',
      'Minhas solicitações',
    ]);
    assert.equal(await visivel(g, '#cfg-painel-meu-perfil'), true);
    await g.click('#cfg-aba-solicitar');
    assert.equal(await visivel(g, '#cfg-painel-solicitar'), true);
    await g.click('#cfg-aba-minhas');
    assert.equal(await visivel(g, '#cfg-painel-minhas'), true);
    assert.equal(await visivel(g, '#cfg-aba-usuarios'), false);
    assert.equal(await visivel(g, '#cfg-aba-liberacao'), false);

    // Operador
    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await h.abrirConfiguracoes(o);
    assert.deepEqual(await nomesDasAbas(o), ['Meu perfil']);
    assert.equal(await visivel(o, '#cfg-painel-meu-perfil'), true);
  }));

test('CF5: as abas têm papéis, setas, Home e End e foco visível', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page);
    const abas = await page.$$eval('#config-abas [role="tab"]', (els) =>
      els.map((e) => ({
        id: e.id,
        controla: e.getAttribute('aria-controls'),
        tabindex: e.getAttribute('tabindex'),
      })),
    );
    for (const a of abas) {
      assert.equal(
        await page.getAttribute(`#${a.controla}`, 'role'),
        'tabpanel',
        a.id,
      );
      assert.equal(
        await page.getAttribute(`#${a.controla}`, 'aria-labelledby'),
        a.id,
      );
    }
    // Só a aba ativa entra na ordem do Tab (roving tabindex).
    assert.equal(
      await page.getAttribute('#cfg-aba-meu-perfil', 'tabindex'),
      '0',
    );
    assert.equal(
      await page.getAttribute('#cfg-aba-usuarios', 'tabindex'),
      '-1',
    );
    await page.focus('#cfg-aba-meu-perfil');
    await page.keyboard.press('ArrowRight');
    assert.equal(await idFocado(page), 'cfg-aba-usuarios');
    assert.equal(await abaSelecionada(page), 'cfg-aba-usuarios');
    assert.equal(await visivel(page, '#painel-usuarios'), true);
    assert.equal(await page.getAttribute('#cfg-aba-usuarios', 'tabindex'), '0');
    assert.equal(
      await page.getAttribute('#cfg-aba-meu-perfil', 'tabindex'),
      '-1',
    );
    await page.keyboard.press('ArrowRight');
    assert.equal(await idFocado(page), 'cfg-aba-liberacao');
    // Volta ao início depois da última, e ao fim antes da primeira.
    await page.keyboard.press('ArrowRight');
    assert.equal(await idFocado(page), 'cfg-aba-meu-perfil');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await idFocado(page), 'cfg-aba-liberacao');
    await page.keyboard.press('Home');
    assert.equal(await idFocado(page), 'cfg-aba-meu-perfil');
    await page.keyboard.press('End');
    assert.equal(await idFocado(page), 'cfg-aba-liberacao');
    assert.equal(await abaSelecionada(page), 'cfg-aba-liberacao');
    // Tab leva o foco da aba ao painel dela.
    await page.keyboard.press('Tab');
    assert.equal(await idFocado(page), 'cfg-painel-liberacao');
    // O foco é visível nas abas.
    await page.focus('#cfg-aba-liberacao');
    await page.keyboard.press('ArrowLeft');
    const contorno = await page.$eval(
      '#cfg-aba-usuarios',
      (e) => getComputedStyle(e).outlineStyle,
    );
    assert.notEqual(contorno, 'none');
  }));

test('CF6: o contador de pedidos pendentes aparece na aba Liberação de acesso', () =>
  comApp(async ({ page }) => {
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await h.abrirConfiguracoes(page);
    assert.equal(await visivel(page, '#cfg-contador-liberacao'), false);
    assert.equal(
      await page.getAttribute('#cfg-aba-liberacao', 'aria-label'),
      null,
    );
    await page.evaluate((chave) => {
      const a = JSON.parse(localStorage.getItem(chave));
      const base = {
        gestorId: 2,
        nome: 'Bruno Lima',
        motivo: 'Vai cuidar do recebimento.',
        nivel: 'funcionario',
        perfil: 'operador',
        permissoes: ['movimentar'],
        situacao: 'pendente',
        criadaEm: '2026-11-20T10:00:00.000Z',
      };
      a.solicitacoes = [
        { id: 1, usuario: 'bruno', ...base },
        { id: 2, usuario: 'carla', ...base, nome: 'Carla' },
        {
          id: 3,
          usuario: 'dario',
          ...base,
          situacao: 'recusado',
          decididaPor: 1,
          decididaEm: '2026-11-20T11:00:00.000Z',
          motivoRecusa: 'Agora não.',
        },
      ];
      a.proximoIdSolicitacao = 4;
      localStorage.setItem(chave, JSON.stringify(a));
    }, KEY_ACESSO);
    // O evento storage só chega às outras abas: relê ao recarregar.
    await h.recarregar(page);
    await h.abrirConfiguracoes(page);
    assert.equal(await h.texto(page, '#cfg-contador-liberacao'), '2');
    assert.equal(
      await page.getAttribute('#cfg-aba-liberacao', 'aria-label'),
      'Liberação de acesso, 2 pedidos pendentes',
    );
  }));

test('CF7: mudar o perfil em outra aba refaz as abas de Configurações', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await h.abrirConfiguracoes(g, 'minhas');
    assert.equal(await abaSelecionada(g), 'cfg-aba-minhas');
    await h.abrirConfiguracoes(page, 'usuarios');
    await page
      .locator('#usuarios-tabela tr', { hasText: 'gestor1' })
      .locator('select')
      .selectOption('operador');
    await h.esperarToast(page, 'Perfil de gestor1 alterado para Operador.');
    // A aba do gestor volta ao Meu perfil, a única que o Operador tem.
    await g.waitForFunction(
      () => document.getElementById('cfg-aba-minhas').hidden,
    );
    assert.deepEqual(await nomesDasAbas(g), ['Meu perfil']);
    assert.equal(await abaSelecionada(g), 'cfg-aba-meu-perfil');
    assert.equal(await visivel(g, '#cfg-painel-meu-perfil'), true);
  }));

test('CF8: as permissões individuais valem nos botões e nas ações', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    await page.evaluate((chave) => {
      const a = JSON.parse(localStorage.getItem(chave));
      // O gestor perde quase tudo; o operador ganha Exportar CSV.
      a.usuarios.find((u) => u.usuario === 'gestor1').permissoesIndividuais = [
        'movimentar',
      ];
      a.usuarios.find((u) => u.usuario === 'oper1').permissoesIndividuais = [
        'movimentar',
        'exportar',
      ];
      localStorage.setItem(chave, JSON.stringify(a));
    }, KEY_ACESSO);

    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    assert.equal(await visivel(g, '#add-btn'), false);
    await g.click('.nav-link[data-tab="movimentacoes"]');
    assert.equal(await visivel(g, '#move-btn'), true);
    await g.click('.nav-link[data-tab="produtos"]');
    assert.equal(await visivel(g, '#export-btn'), false);
    assert.equal(await g.locator('[data-edit]').count(), 0);
    assert.equal(await g.locator('[data-remove]').count(), 0);
    // Forçar o botão não adianta: a ação confere de novo.
    await g.evaluate(() => {
      document.getElementById('export-btn').hidden = false;
    });
    await g.click('#export-btn');
    await h.esperarToast(g, 'Seu perfil não tem permissão para exportar CSV.');

    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await o.click('.nav-link[data-tab="produtos"]');
    assert.equal(await visivel(o, '#export-btn'), true);
    assert.equal(await visivel(o, '#add-btn'), false);
    const [download] = await Promise.all([
      o.waitForEvent('download'),
      o.click('#export-btn'),
    ]);
    assert.match(download.suggestedFilename(), /\.csv$/);
    await h.esperarToast(o, 'Exportação concluída.');
  }));

test('CF9: as abas de Configurações cabem em 390 px', () =>
  comApp(
    async ({ page }) => {
      await h.abrirConfiguracoes(page);
      for (const aba of ['meu-perfil', 'usuarios', 'liberacao']) {
        await page.click(`#cfg-aba-${aba}`);
        assert.ok(
          (await page.evaluate(() => document.documentElement.scrollWidth)) <=
            390,
          aba,
        );
      }
      const caixa = await page.locator('#config-abas').boundingBox();
      assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390);
    },
    { viewport: { width: 390, height: 844 } },
  ));
