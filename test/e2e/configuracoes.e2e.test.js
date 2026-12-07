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

// ---- Meu perfil: dados, senha, preferências e permissões (CF10-CF17) ----
const KEY_TEMA = 'stocklab.tema.v15';
const temaAtivo = (page) =>
  page.evaluate(() => document.documentElement.dataset.temaAtivo);
const esperarTema = (page, tema) =>
  page.waitForFunction(
    (t) => document.documentElement.dataset.temaAtivo === t,
    tema,
  );
const fundoDoCorpo = (page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('CF10: Meu perfil tem dados pessoais, senha, preferências e permissões', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'meu-perfil');
    const titulos = await page.$$eval(
      '#painel-meu-perfil h3, #painel-meu-perfil legend',
      (els) => els.map((e) => e.textContent.trim()),
    );
    assert.deepEqual(titulos, [
      'Dados pessoais',
      'Trocar senha',
      'Preferências',
      'Tema',
      'Minhas permissões',
    ]);
    // Só o nome é editável; usuário e perfil são somente leitura.
    assert.equal(await page.inputValue('#perfil-usuario'), 'admin');
    assert.equal(await page.inputValue('#perfil-perfil'), 'Administrador');
    for (const id of ['perfil-usuario', 'perfil-perfil'])
      assert.equal(await page.$eval(`#${id}`, (e) => e.readOnly), true, id);
    assert.equal(await page.$eval('#perfil-nome', (e) => e.readOnly), false);
    // Os campos têm rótulo.
    for (const [rotulo, id] of [
      ['Usuário', 'perfil-usuario'],
      ['Perfil', 'perfil-perfil'],
      ['Nome de exibição', 'perfil-nome'],
      ['Senha atual', 'senha-atual'],
      ['Confirmar nova senha', 'senha-confirmacao'],
    ])
      assert.equal(
        await page
          .locator('#painel-meu-perfil')
          .getByLabel(rotulo, { exact: true })
          .evaluate((e) => e.id),
        id,
        rotulo,
      );
  }));

test('CF11: salvar o nome confirma com "Perfil atualizado." e valida no campo', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.fill('#perfil-nome', '');
    await page.click('#perfil-nome-salvar');
    await page.waitForFunction(
      () => !document.getElementById('perfil-nome-erro').hidden,
    );
    assert.equal(
      await h.texto(page, '#perfil-nome-erro'),
      'Informe o nome de exibição.',
    );
    assert.equal(
      await page.getAttribute('#perfil-nome', 'aria-invalid'),
      'true',
    );
    assert.equal(await idFocado(page), 'perfil-nome');
    assert.equal((await acesso(page)).usuarios[0].nome, 'Administrador');
    await page.fill('#perfil-nome', 'Marina Alves');
    await page.click('#perfil-nome-salvar');
    await h.esperarToast(page, 'Perfil atualizado.');
    assert.equal(await h.texto(page, '#user-name'), 'Marina Alves');
    assert.equal((await acesso(page)).usuarios[0].nome, 'Marina Alves');
    assert.equal(await visivel(page, '#perfil-nome-erro'), false);
    assert.equal(await page.getAttribute('#perfil-nome', 'aria-invalid'), null);
    // Usuário e perfil continuam os mesmos.
    assert.equal((await acesso(page)).usuarios[0].usuario, 'admin');
    assert.equal((await acesso(page)).usuarios[0].perfil, 'administrador');
  }));

test('CF12: trocar a senha mostra o erro no campo e confirma ao trocar', () =>
  comApp(async ({ page }) => {
    const NOVA = 'Outra-senha-77';
    await h.abrirConfiguracoes(page, 'meu-perfil');
    const trocar = async (atual, nova, confirmacao = nova) => {
      await page.fill('#senha-atual', atual);
      await page.fill('#senha-nova', nova);
      await page.fill('#senha-confirmacao', confirmacao);
      await page.click('#perfil-senha-salvar');
    };
    const erro = async (texto, campo) => {
      await page.waitForFunction(
        (t) => document.getElementById('perfil-senha-erro').textContent === t,
        texto,
      );
      assert.equal(
        await page.getAttribute(`#${campo}`, 'aria-invalid'),
        'true',
      );
      assert.equal(await idFocado(page), campo);
    };
    await trocar('errada-123', NOVA);
    await erro('A senha atual não confere.', 'senha-atual');
    await trocar(h.SENHA_ADMIN, 'curta');
    await erro('A senha precisa ter pelo menos 8 caracteres.', 'senha-nova');
    await trocar(h.SENHA_ADMIN, NOVA, 'diferente-123');
    await erro('A confirmação não confere com a senha.', 'senha-confirmacao');
    const hashAntes = (await acesso(page)).usuarios[0].hash;
    await trocar(h.SENHA_ADMIN, NOVA);
    await h.esperarToast(page, 'Senha alterada.');
    assert.notEqual((await acesso(page)).usuarios[0].hash, hashAntes);
    assert.equal(await page.inputValue('#senha-atual'), '');
    assert.equal(await visivel(page, '#perfil-senha-erro'), false);
  }));

test('CF13: o tema é aplicado na hora, salvo no navegador e mantido ao recarregar', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'meu-perfil');
    // Sem escolha salva, vale Sistema (aparelho em modo claro).
    assert.equal(await page.isChecked('#tema-sistema'), true);
    assert.equal(await temaAtivo(page), 'claro');
    const claro = await fundoDoCorpo(page);
    await page.check('#tema-escuro');
    assert.equal(await temaAtivo(page), 'escuro');
    assert.notEqual(await fundoDoCorpo(page), claro);
    assert.equal(await local(page, KEY_TEMA), 'escuro');
    // Depois de recarregar, o tema já vale (também na tela de entrada).
    await h.recarregar(page);
    assert.equal(await temaAtivo(page), 'escuro');
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.equal(await page.isChecked('#tema-escuro'), true);
    await h.sair(page);
    assert.equal(await temaAtivo(page), 'escuro');
    await h.entrar(page);
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.check('#tema-claro');
    assert.equal(await temaAtivo(page), 'claro');
    assert.equal(await fundoDoCorpo(page), claro);
    assert.equal(await local(page, KEY_TEMA), 'claro');
    // Valor desconhecido salvo é ignorado.
    await page.evaluate((k) => localStorage.setItem(k, 'roxo'), KEY_TEMA);
    await h.recarregar(page);
    assert.equal(await temaAtivo(page), 'claro');
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.equal(await page.isChecked('#tema-sistema'), true);
  }));

// Muda o esquema do aparelho e espera o evento change do matchMedia (o ouvinte do
// app.js, registrado antes, já rodou quando o nosso é chamado).
async function mudarAparelho(page, esquema) {
  await page.evaluate(() => {
    window.__mudouMedia = new Promise((resolve) =>
      matchMedia('(prefers-color-scheme: dark)').addEventListener(
        'change',
        resolve,
        { once: true },
      ),
    );
  });
  await page.emulateMedia({ colorScheme: esquema });
  await page.evaluate(() => window.__mudouMedia);
}

test('CF14: Sistema segue o aparelho e muda sem recarregar', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.equal(await temaAtivo(page), 'claro');
    await page.emulateMedia({ colorScheme: 'dark' });
    await esperarTema(page, 'escuro');
    await page.emulateMedia({ colorScheme: 'light' });
    await esperarTema(page, 'claro');
    // Escolha explícita não segue o aparelho.
    await page.check('#tema-claro');
    await mudarAparelho(page, 'dark');
    assert.equal(await temaAtivo(page), 'claro');
    await page.check('#tema-escuro');
    await mudarAparelho(page, 'light');
    assert.equal(await temaAtivo(page), 'escuro');
  }));

// Contraste AA (4,5:1; 3:1 para texto grande) de todo texto visível, calculado na página.
function falhasDeContraste(page) {
  return page.evaluate(() => {
    const cor = (c) => {
      const p = c.match(/[\d.]+/g).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
    };
    const sobre = (f, b) => ({
      r: f.r * f.a + b.r * (1 - f.a),
      g: f.g * f.a + b.g * (1 - f.a),
      b: f.b * f.a + b.b * (1 - f.a),
    });
    const lum = ({ r, g, b }) => {
      const k = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b);
    };
    const fundo = (el) => {
      let base = { r: 255, g: 255, b: 255 };
      const cadeia = [];
      for (let e = el; e; e = e.parentElement) cadeia.unshift(e);
      for (const e of cadeia) {
        const c = cor(getComputedStyle(e).backgroundColor);
        if (c.a > 0) base = sobre(c, base);
      }
      return base;
    };
    const falhas = [];
    const andador = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (andador.nextNode()) {
      const texto = andador.currentNode.textContent.trim();
      const el = andador.currentNode.parentElement;
      if (!texto || !el || el.closest('[hidden], .hidden, .brand-icon'))
        continue;
      if (!el.getClientRects().length || el.closest('dialog:not([open])'))
        continue;
      if (el.closest('button:disabled') || el.disabled) continue;
      const cs = getComputedStyle(el);
      const b = fundo(el);
      const f = sobre(cor(cs.color), b);
      const [a, c] = [lum(f), lum(b)];
      const razao = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
      const px = parseFloat(cs.fontSize);
      const grande = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      if (razao < (grande ? 3 : 4.5))
        falhas.push(
          `${razao.toFixed(2)} ${el.tagName}.${el.className} "${texto.slice(0, 30)}"`,
        );
    }
    return falhas;
  });
}

test('CF15: o tema escuro mantém contraste AA nas telas e diálogos', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.check('#tema-escuro');
    const conferir = async (nome) =>
      assert.deepEqual(await falhasDeContraste(page), [], nome);
    for (const aba of ['inicio', 'produtos', 'movimentacoes', 'sobre']) {
      await page.click(`.nav-link[data-tab="${aba}"]`);
      await conferir(aba);
    }
    await page.click('.nav-link[data-tab="produtos"]');
    await page.click('[data-edit]');
    await conferir('diálogo de produto');
    await page.keyboard.press('Escape');
    await page.click('[data-remove]');
    await conferir('diálogo de exclusão');
    await page.keyboard.press('Escape');
    for (const aba of ['meu-perfil', 'usuarios', 'liberacao']) {
      await h.abrirConfiguracoes(page, aba);
      await conferir(`configurações: ${aba}`);
    }
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.fill('#perfil-nome', '');
    await page.click('#perfil-nome-salvar');
    await conferir('erro no campo');
    await h.sair(page);
    await conferir('tela de entrada');
    await page.focus('#login-senha');
    await teclaNaSenha(page, 'keydown', true);
    await page.click('#login-esqueci');
    await conferir('tela de entrada com avisos');
  }));

test('CF16: Minhas permissões lista as permissões efetivas e acompanha mudanças', () =>
  comApp(async (app) => {
    const { page } = app;
    const lista = (p) =>
      p.$$eval('#minhas-permissoes li', (els) =>
        els.map((e) => e.textContent.trim()),
      );
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.deepEqual(await lista(page), [
      'Registrar movimentaçãoPermitido',
      'Cadastrar e editar produtosPermitido',
      'Excluir produtosPermitido',
      'Exportar CSVPermitido',
      'Restaurar dadosPermitido',
      'Gerenciar usuários e permissõesPermitido',
    ]);
    await criarUsuario(page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    await criarUsuario(page, {
      usuario: 'gestor1',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await h.abrirConfiguracoes(o, 'meu-perfil');
    assert.deepEqual(await lista(o), [
      'Registrar movimentaçãoPermitido',
      'Cadastrar e editar produtosNão permitido',
      'Excluir produtosNão permitido',
      'Exportar CSVNão permitido',
      'Restaurar dadosNão permitido',
      'Gerenciar usuários e permissõesNão permitido',
    ]);
    // A lista é só de leitura: não há campo nela.
    assert.equal(await o.locator('#minhas-permissoes input').count(), 0);
    // Permissões individuais valem no lugar das do perfil.
    await page.evaluate((chave) => {
      const a = JSON.parse(localStorage.getItem(chave));
      a.usuarios.find((u) => u.usuario === 'gestor1').permissoesIndividuais = [
        'exportar',
      ];
      localStorage.setItem(chave, JSON.stringify(a));
    }, KEY_ACESSO);
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await h.abrirConfiguracoes(g, 'meu-perfil');
    assert.deepEqual(await lista(g), [
      'Registrar movimentaçãoNão permitido',
      'Cadastrar e editar produtosNão permitido',
      'Excluir produtosNão permitido',
      'Exportar CSVPermitido',
      'Restaurar dadosNão permitido',
      'Gerenciar usuários e permissõesNão permitido',
    ]);
    // O administrador muda a matriz do operador: a lista do operador acompanha.
    await h.abrirConfiguracoes(page, 'usuarios');
    await page.check('#perm-operador-exportar');
    await page.click('#permissoes-salvar');
    await h.esperarToast(page, 'Permissões salvas.');
    await o.waitForFunction(
      () =>
        document
          .querySelector(
            '#minhas-permissoes li[data-minha-permissao="exportar"]',
          )
          .textContent.includes('Permitido') &&
        !document
          .querySelector(
            '#minhas-permissoes li[data-minha-permissao="exportar"]',
          )
          .textContent.includes('Não'),
    );
  }));

test('CF17: sem poder guardar o tema, ele vale até recarregar e o app avisa', () =>
  comApp(async ({ page }) => {
    await page.addInitScript((chave) => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === chave) throw new Error('cota');
        return original.call(this, k, v);
      };
    }, KEY_TEMA);
    await h.recarregar(page);
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.check('#tema-escuro');
    assert.equal(await temaAtivo(page), 'escuro');
    await h.esperarToast(
      page,
      'O navegador não conseguiu salvar o tema. Ele vale só até recarregar a página.',
    );
    assert.equal(await local(page, KEY_TEMA), null);
    // O rádio segue a escolha em memória, não o armazenamento (que falhou).
    await h.abrirConfiguracoes(page, 'meu-perfil');
    await page.click('[data-tab="produtos"]');
    await h.abrirConfiguracoes(page, 'meu-perfil');
    assert.equal(await page.isChecked('#tema-escuro'), true);
    assert.equal(await temaAtivo(page), 'escuro');
  }));

test('CF19: o tema salvo já vale antes de o app.js rodar (sem flash claro)', () =>
  comApp(async ({ page }) => {
    await page.route('**/app.js', async (rota) => {
      const resposta = await rota.fetch();
      const corpo = await resposta.text();
      await rota.fulfill({
        response: resposta,
        body:
          'window.__temaNoApp = document.documentElement.dataset.temaAtivo;\n' +
          corpo,
      });
    });
    await page.evaluate((k) => localStorage.setItem(k, 'escuro'), KEY_TEMA);
    await h.recarregar(page);
    assert.equal(await page.evaluate(() => window.__temaNoApp), 'escuro');
    // Sistema com o aparelho em modo escuro também.
    await page.evaluate((k) => localStorage.setItem(k, 'sistema'), KEY_TEMA);
    await page.emulateMedia({ colorScheme: 'dark' });
    await h.recarregar(page);
    assert.equal(await page.evaluate(() => window.__temaNoApp), 'escuro');
  }));

test('CF18: Meu perfil cabe em 390 px nos dois temas', () =>
  comApp(
    async ({ page }) => {
      await h.abrirConfiguracoes(page, 'meu-perfil');
      for (const tema of ['claro', 'escuro']) {
        await page.check(`#tema-${tema}`);
        assert.ok(
          (await page.evaluate(() => document.documentElement.scrollWidth)) <=
            390,
          tema,
        );
        for (const id of ['painel-meu-perfil', 'tema-sistema']) {
          const caixa = await page.locator(`#${id}`).boundingBox();
          assert.ok(
            caixa.x >= 0 && caixa.x + caixa.width <= 390,
            `${tema} ${id}`,
          );
        }
      }
    },
    { viewport: { width: 390, height: 844 } },
  ));

// ---- Login: Caps Lock, mostrar senha, Esqueci a senha e espera (LG1-LG5) ----
const KEY_TENTATIVAS = 'stocklab.tentativas.v15';
const AVISO_CAPS = 'O Caps Lock está ativado. Confira as letras da senha.';

// Dispara uma tecla no campo com o estado do Caps Lock informado.
const teclaNaSenha = (page, tipo, capsLock) =>
  page.evaluate(
    ([t, c]) =>
      document.getElementById('login-senha').dispatchEvent(
        new KeyboardEvent(t, {
          key: 'a',
          modifierCapsLock: c,
          bubbles: true,
        }),
      ),
    [tipo, capsLock],
  );

test('LG1: o campo Senha avisa quando o Caps Lock está ativado', () =>
  comApp(
    async ({ page }) => {
      await h.primeiroAcesso(page);
      await h.sair(page);
      assert.equal(await visivel(page, '#login-caps'), false);
      await page.focus('#login-senha');
      await teclaNaSenha(page, 'keydown', true);
      assert.equal(await visivel(page, '#login-caps'), true);
      assert.equal(await h.texto(page, '#login-caps'), AVISO_CAPS);
      assert.equal(await page.getAttribute('#login-caps', 'role'), 'status');
      assert.match(
        await page.getAttribute('#login-senha', 'aria-describedby'),
        /login-caps/,
      );
      // Desligar o Caps Lock tira o aviso.
      await teclaNaSenha(page, 'keyup', false);
      assert.equal(await visivel(page, '#login-caps'), false);
      // Sair do campo com o aviso aceso também o tira.
      await teclaNaSenha(page, 'keydown', true);
      assert.equal(await visivel(page, '#login-caps'), true);
      await page.focus('#login-usuario');
      assert.equal(await visivel(page, '#login-caps'), false);
      // O aviso não impede o login nem fica no usuário.
      await teclaNaSenha(page, 'keydown', true);
      await page.fill('#login-usuario', 'admin');
      await page.fill('#login-senha', h.SENHA_ADMIN);
      await page.click('#login-enviar');
      await page.locator('#layout').waitFor();
    },
    { semLogin: true },
  ));

test('LG2: "Esqueci a senha" só orienta e não muda nenhum dado', () =>
  comApp(async ({ page }) => {
    await h.sair(page);
    const antes = await local(page, KEY_ACESSO);
    assert.equal(await visivel(page, '#login-esqueci-texto'), false);
    assert.equal(
      await page.getAttribute('#login-esqueci', 'aria-expanded'),
      'false',
    );
    await page.click('#login-esqueci');
    assert.equal(await visivel(page, '#login-esqueci-texto'), true);
    assert.equal(
      await page.getAttribute('#login-esqueci', 'aria-expanded'),
      'true',
    );
    const texto = await h.texto(page, '#login-esqueci-texto');
    assert.match(texto, /administrador/);
    assert.match(texto, /Não há recuperação automática/);
    assert.equal(await local(page, KEY_ACESSO), antes);
    assert.equal(await visivel(page, '#login-painel'), true);
    // Pelo teclado: Enter no botão fecha de novo.
    await page.focus('#login-esqueci');
    await page.keyboard.press('Enter');
    assert.equal(await visivel(page, '#login-esqueci-texto'), false);
    assert.equal(
      await page.getAttribute('#login-esqueci', 'aria-expanded'),
      'false',
    );
  }));

test('LG3: Mostrar senha alterna o campo sem mudar o valor', () =>
  comApp(async ({ page }) => {
    await h.sair(page);
    await page.fill('#login-senha', 'abc12345');
    assert.equal(await page.getAttribute('#login-senha', 'type'), 'password');
    assert.equal(await h.texto(page, '#login-senha-ver'), 'Mostrar senha');
    await page.click('#login-senha-ver');
    assert.equal(await page.getAttribute('#login-senha', 'type'), 'text');
    assert.equal(
      await page.getAttribute('#login-senha-ver', 'aria-pressed'),
      'true',
    );
    assert.equal(await h.texto(page, '#login-senha-ver'), 'Ocultar senha');
    assert.equal(await page.inputValue('#login-senha'), 'abc12345');
    await page.click('#login-senha-ver');
    assert.equal(await page.getAttribute('#login-senha', 'type'), 'password');
  }));

test('LG4: depois da 5ª falha o botão fica desabilitado com "Aguarde N s…" e volta sozinho', () =>
  comApp(async ({ page }) => {
    await h.sair(page);
    // Estado da aba: 8 falhas, 8 s de espera (o relógio do teste é falso, igual ao da página).
    await page.evaluate((chave) => {
      sessionStorage.setItem(
        chave,
        JSON.stringify({ falhas: 8, liberarEm: Date.now() + 8000 }),
      );
    }, KEY_TENTATIVAS);
    await page.reload();
    await page.locator('#login-painel').waitFor();
    assert.equal(await page.isDisabled('#login-enviar'), true);
    assert.match(await h.texto(page, '#login-enviar'), /^Aguarde [78] s…$/);
    await page.clock.fastForward(5000);
    await page.waitForFunction(() =>
      /^Aguarde [23] s…$/.test(
        document.getElementById('login-enviar').textContent,
      ),
    );
    assert.equal(await page.isDisabled('#login-enviar'), true);
    await page.clock.fastForward(4000);
    await page.waitForFunction(
      () => !document.getElementById('login-enviar').disabled,
    );
    assert.equal(await h.texto(page, '#login-enviar'), 'Entrar');
    // A mensagem de erro continua sendo uma só.
    assert.equal(
      await (async () => {
        await page.fill('#login-usuario', 'ninguem');
        await page.fill('#login-senha', 'qualquer-coisa');
        await page.click('#login-enviar');
        await page.locator('#login-erro').waitFor({ state: 'visible' });
        return h.texto(page, '#login-erro');
      })(),
      'Usuário ou senha inválidos.',
    );
  }));

test('LG5: a tela de entrada cabe em 390 px com os novos itens', () =>
  comApp(
    async ({ page }) => {
      await h.primeiroAcesso(page);
      await h.sair(page);
      await teclaNaSenha(page, 'keydown', true);
      await page.click('#login-esqueci');
      assert.ok(
        (await page.evaluate(() => document.documentElement.scrollWidth)) <=
          390,
      );
      for (const id of [
        'login-caps',
        'login-esqueci-texto',
        'login-senha-ver',
      ]) {
        const caixa = await page.locator(`#${id}`).boundingBox();
        assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390, id);
      }
    },
    { viewport: { width: 390, height: 844 }, semLogin: true },
  ));
