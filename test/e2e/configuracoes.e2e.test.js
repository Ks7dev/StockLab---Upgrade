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
