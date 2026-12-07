'use strict';
// Cartão 30 (issue #63), parte 4: Permissões por integrante (administrador).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY_ACESSO = 'stocklab.acesso.v15';
const SENHA_GESTOR = 'Gestor-teste-1';
const SENHA_OPERADOR = 'Operador-teste-1';
const SEM_GERENCIAR =
  'Seu perfil não tem permissão para gerenciar usuários e permissões.';
const FIXAS = 'As permissões do administrador são fixas.';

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
const usuarioGravado = async (page, usuario) =>
  (await acesso(page)).usuarios.find((u) => u.usuario === usuario);
const visivel = (page, seletor) => page.locator(seletor).isVisible();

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

const marcadas = (page) =>
  page.$$eval('#int-permissoes input[name="int-permissao"]', (els) =>
    els.filter((e) => e.checked).map((e) => e.value),
  );
const etiquetas = (page) =>
  page.$$eval('#int-permissoes .integrantes__tag', (els) =>
    els.filter((e) => !e.hidden).map((e) => e.id),
  );
const itensDaLista = (page) =>
  page.$$eval('#int-lista [data-integrante-usuario]', (els) =>
    els.map((e) => e.dataset.integranteUsuario),
  );
const largura = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

// Administrador (aba principal) com gestor1 e oper1 criados.
async function comEquipe(app) {
  await criarUsuario(app.page, {
    usuario: 'gestor1',
    nome: 'Gestor Um',
    perfil: 'gestor',
    senha: SENHA_GESTOR,
  });
  await criarUsuario(app.page, {
    usuario: 'oper1',
    nome: 'Operador Um',
    senha: SENHA_OPERADOR,
  });
}

test('PI1: marcar e desmarcar uma permissão do gestor mostra "personalizada" e vale ao entrar', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    assert.deepEqual(await marcadas(page), [
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'exportar',
    ]);
    assert.deepEqual(await etiquetas(page), []);
    assert.equal(await visivel(page, '#int-voltar'), false);
    // Desmarcar Excluir produtos e marcar Restaurar dados: duas etiquetas (ainda sem salvar).
    await page.uncheck('#int-perm-produto_excluir');
    await page.check('#int-perm-restaurar');
    assert.deepEqual(await etiquetas(page), [
      'int-perm-produto_excluir-tag',
      'int-perm-restaurar-tag',
    ]);
    assert.equal(
      await page.locator('#int-perm-restaurar-tag').textContent(),
      'personalizada',
    );
    assert.equal(
      await page.getAttribute('#int-perm-restaurar', 'aria-describedby'),
      'int-perm-restaurar-tag',
    );
    assert.equal(
      (await usuarioGravado(page, 'gestor1')).permissoesIndividuais,
      undefined,
    );
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.deepEqual(
      (await usuarioGravado(page, 'gestor1')).permissoesIndividuais,
      ['movimentar', 'produto_editar', 'exportar', 'restaurar'],
    );
    assert.equal(await visivel(page, '#int-voltar'), true);
    assert.deepEqual(await etiquetas(page), [
      'int-perm-produto_excluir-tag',
      'int-perm-restaurar-tag',
    ]);
    // Efeito real: ao entrar, o gestor perdeu Excluir e ganhou Restaurar.
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    assert.equal(await visivel(g, '#reset-btn'), true);
    await g.click('.navegacao__link[data-tab="produtos"]');
    assert.ok((await g.locator('[data-edit]').count()) > 0);
    assert.equal(await g.locator('[data-remove]').count(), 0);
    await h.abrirConfiguracoes(g, 'meu-perfil');
    assert.equal(
      await g.locator('[data-minha-permissao="restaurar"]').textContent(),
      'Restaurar dadosPermitido',
    );
    // O padrão do perfil (matriz) não mudou.
    assert.deepEqual((await acesso(page)).permissoes.gestor, [
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'exportar',
    ]);
  }));

test('PI2: "Voltar ao padrão do perfil" apaga as permissões individuais', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'oper1');
    await page.check('#int-perm-exportar');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.deepEqual(
      (await usuarioGravado(page, 'oper1')).permissoesIndividuais,
      ['movimentar', 'exportar'],
    );
    await h.limparToasts(page);
    await page.click('#int-voltar');
    await h.esperarToast(
      page,
      'Permissões do integrante voltaram ao padrão do perfil.',
    );
    assert.equal(
      'permissoesIndividuais' in (await usuarioGravado(page, 'oper1')),
      false,
    );
    assert.deepEqual(await marcadas(page), ['movimentar']);
    assert.deepEqual(await etiquetas(page), []);
    assert.equal(await visivel(page, '#int-voltar'), false);
    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    assert.equal(await visivel(o, '#export-btn'), false);
  }));

test('PI3: marcar exatamente o padrão do perfil não grava permissões individuais', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    await page.uncheck('#int-perm-exportar');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.ok((await usuarioGravado(page, 'gestor1')).permissoesIndividuais);
    await h.limparToasts(page);
    await page.check('#int-perm-exportar');
    assert.deepEqual(await etiquetas(page), []);
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.equal(
      'permissoesIndividuais' in (await usuarioGravado(page, 'gestor1')),
      false,
    );
    assert.equal(await visivel(page, '#int-voltar'), false);
    // Sem nenhuma permissão também é uma personalização válida.
    await h.limparToasts(page);
    for (const p of [
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'exportar',
    ])
      await page.uncheck(`#int-perm-${p}`);
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.deepEqual(
      (await usuarioGravado(page, 'gestor1')).permissoesIndividuais,
      [],
    );
  }));

test('PI4: o administrador aparece bloqueado, mesmo forçando o DOM', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'usuarios');
    await h.abrirIntegrante(page, 'admin');
    assert.equal(await h.texto(page, '#int-nome'), 'Administrador');
    assert.equal(await page.inputValue('#int-perfil'), 'administrador');
    const estados = await page.$$eval(
      '#int-permissoes input[name="int-permissao"]',
      (els) => els.map((e) => [e.checked, e.disabled]),
    );
    assert.deepEqual(estados, Array(6).fill([true, true]));
    assert.equal(
      await h.texto(page, '#int-nota-fixa'),
      'Fixa — o administrador tem todas as permissões',
    );
    assert.equal(await visivel(page, '#int-nota-fixa'), true);
    assert.equal(await visivel(page, '#int-salvar'), false);
    assert.equal(await visivel(page, '#int-voltar'), false);
    assert.deepEqual(await etiquetas(page), []);
    // Forçando o DOM: a regra recusa e nada é gravado.
    const antes = await local(page, KEY_ACESSO);
    await page.evaluate(() => {
      document.getElementById('int-perm-movimentar').disabled = false;
      document.getElementById('int-perm-movimentar').checked = false;
      for (const id of ['int-salvar', 'int-voltar'])
        document.getElementById(id).hidden = false;
    });
    await page.click('#int-salvar');
    await h.esperarToast(page, FIXAS);
    await h.limparToasts(page);
    await page.click('#int-voltar');
    await h.esperarToast(page, FIXAS);
    assert.equal(await local(page, KEY_ACESSO), antes);
  }));

test('PI5: Gerenciar usuários e permissões só é do administrador e não se configura', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    for (const usuario of ['gestor1', 'oper1']) {
      await h.abrirIntegrante(page, usuario);
      assert.equal(await page.isChecked('#int-perm-gerenciar_usuarios'), false);
      assert.equal(await page.isDisabled('#int-perm-gerenciar_usuarios'), true);
      assert.equal(
        await h.texto(page, '#int-perm-gerenciar_usuarios-nota'),
        'Só o administrador tem',
      );
      assert.equal(await page.isDisabled('#int-perm-movimentar'), false);
    }
    // Forçando o DOM, a regra recusa e nada é gravado.
    const antes = await local(page, KEY_ACESSO);
    await page.evaluate(() => {
      const c = document.getElementById('int-perm-gerenciar_usuarios');
      c.disabled = false;
      c.checked = true;
    });
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões inválidas.');
    assert.equal(await local(page, KEY_ACESSO), antes);
  }));

test('PI6: busca sem acento nem maiúsculas e filtro por perfil', () =>
  comApp(async (app) => {
    const { page } = app;
    await criarUsuario(page, {
      usuario: 'gabriela',
      nome: 'Gabriela Ávila',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await criarUsuario(page, {
      usuario: 'joao.silva',
      nome: 'João da Silva',
      senha: SENHA_OPERADOR,
    });
    assert.deepEqual(await itensDaLista(page), [
      'admin',
      'gabriela',
      'joao.silva',
    ]);
    assert.equal(await h.texto(page, '#int-status'), '3 usuários na lista.');
    await page.fill('#int-busca', 'JOAO');
    assert.deepEqual(await itensDaLista(page), ['joao.silva']);
    assert.equal(await h.texto(page, '#int-status'), '1 usuário na lista.');
    await page.fill('#int-busca', 'João');
    assert.deepEqual(await itensDaLista(page), ['joao.silva']);
    await page.fill('#int-busca', 'avila');
    assert.deepEqual(await itensDaLista(page), ['gabriela']);
    await page.fill('#int-busca', 'silva');
    assert.deepEqual(await itensDaLista(page), ['joao.silva']);
    await page.fill('#int-busca', '');
    await page.selectOption('#int-filtro', 'gestor');
    assert.deepEqual(await itensDaLista(page), ['gabriela']);
    await page.selectOption('#int-filtro', 'administrador');
    assert.deepEqual(await itensDaLista(page), ['admin']);
    await page.selectOption('#int-filtro', 'operador');
    await page.fill('#int-busca', 'a');
    assert.deepEqual(await itensDaLista(page), ['joao.silva']);
    await page.selectOption('#int-filtro', 'gestor');
    await page.fill('#int-busca', 'joao');
    assert.deepEqual(await itensDaLista(page), []);
    // A região de resultado é "polite" e a busca a descreve.
    assert.equal(await page.getAttribute('#int-status', 'role'), 'status');
    assert.equal(await page.getAttribute('#int-status', 'aria-live'), 'polite');
    assert.equal(
      await page.getAttribute('#int-busca', 'aria-describedby'),
      'int-status',
    );
  }));

test('PI7: busca sem resultado mostra a mensagem e "Limpar busca" devolve a lista', () =>
  comApp(async ({ page }) => {
    await h.abrirConfiguracoes(page, 'usuarios');
    assert.equal(await visivel(page, '#int-vazio'), false);
    await page.fill('#int-busca', 'zzz');
    assert.deepEqual(await itensDaLista(page), []);
    assert.equal(
      await h.texto(page, '#int-status'),
      "Nenhum usuário encontrado para 'zzz'.",
    );
    assert.equal(await visivel(page, '#int-limpar'), true);
    await page.click('#int-limpar');
    assert.equal(await page.inputValue('#int-busca'), '');
    assert.deepEqual(await itensDaLista(page), ['admin']);
    assert.equal(await visivel(page, '#int-vazio'), false);
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'int-busca',
    );
    // Nome com aspas e marcas HTML aparece como texto.
    await page.fill('#int-busca', '<b>x');
    assert.equal(
      await h.texto(page, '#int-status'),
      "Nenhum usuário encontrado para '<b>x'.",
    );
    assert.equal(await page.locator('#int-status b').count(), 0);
  }));

test('PI8: mudar o perfil de quem tem permissões personalizadas pede confirmação', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    // Sem personalização: muda direto, sem diálogo.
    await h.abrirIntegrante(page, 'oper1');
    await page.selectOption('#int-perfil', 'gestor');
    await h.esperarToast(page, 'Perfil de oper1 alterado para Gestor.');
    assert.equal(await h.dialogoAberto(page), false);
    assert.equal(await page.locator('#perfil-dialog[open]').count(), 0);
    await h.limparToasts(page);

    await h.abrirIntegrante(page, 'gestor1');
    await page.uncheck('#int-perm-produto_excluir');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    await h.limparToasts(page);
    const antes = await local(page, KEY_ACESSO);
    // Cancelar: nada muda e o seletor volta ao perfil gravado.
    await page.selectOption('#int-perfil', 'operador');
    await page.waitForSelector('#perfil-dialog[open]');
    assert.match(
      await h.texto(page, '#perfil-dialog-desc'),
      /As permissões personalizadas de gestor1 serão descartadas\. Ele passará a ter os padrões do perfil Operador\./,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'perfil-dialog-cancelar',
    );
    await page.click('#perfil-dialog-cancelar');
    await page.waitForFunction(
      () => !document.getElementById('perfil-dialog').open,
    );
    await page.waitForFunction(
      () => document.getElementById('int-perfil').value === 'gestor',
    );
    assert.equal(await local(page, KEY_ACESSO), antes);
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'int-perfil',
    );
    // Esc também cancela.
    await page.selectOption('#int-perfil', 'operador');
    await page.waitForSelector('#perfil-dialog[open]');
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () => !document.getElementById('perfil-dialog').open,
    );
    await page.waitForFunction(
      () => document.getElementById('int-perfil').value === 'gestor',
    );
    assert.equal(await local(page, KEY_ACESSO), antes);
    // Confirmar: o perfil muda e as permissões personalizadas são descartadas.
    await page.selectOption('#int-perfil', 'operador');
    await page.waitForSelector('#perfil-dialog[open]');
    await page.click('#perfil-dialog-confirmar');
    await h.esperarToast(page, 'Perfil de gestor1 alterado para Operador.');
    await page.waitForFunction(
      () => !document.getElementById('perfil-dialog').open,
    );
    const u = await usuarioGravado(page, 'gestor1');
    assert.equal(u.perfil, 'operador');
    assert.equal('permissoesIndividuais' in u, false);
    assert.deepEqual(await marcadas(page), ['movimentar']);
    assert.deepEqual(await etiquetas(page), []);
    assert.equal(await visivel(page, '#int-voltar'), false);
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'int-perfil',
    );
  }));

test('PI9: quem não é administrador não vê a aba e a ação é recusada mesmo forçando o DOM', () =>
  comApp(async (app) => {
    await comEquipe(app);
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await h.abrirConfiguracoes(g);
    assert.equal(await visivel(g, '#cfg-aba-usuarios'), false);
    assert.equal(await visivel(g, '#int-lista'), false);
    assert.equal(await g.locator('#int-lista li').count(), 0);
    const antes = await local(g, KEY_ACESSO);
    await g.evaluate(() => {
      document.getElementById('cfg-painel-usuarios').hidden = false;
      document.getElementById('painel-usuarios').hidden = false;
      document.getElementById('int-conteudo').hidden = false;
      document.getElementById('int-placeholder').hidden = true;
      document.getElementById('int-voltar').hidden = false;
    });
    await g.click('#int-salvar');
    await h.esperarToast(g, SEM_GERENCIAR);
    await h.limparToasts(g);
    // A tela se refez ao recusar: força o DOM de novo.
    await g.evaluate(() => {
      document.getElementById('cfg-painel-usuarios').hidden = false;
      document.getElementById('painel-usuarios').hidden = false;
      document.getElementById('int-conteudo').hidden = false;
      document.getElementById('int-voltar').hidden = false;
    });
    await g.click('#int-voltar');
    await h.esperarToast(g, SEM_GERENCIAR);
    assert.equal(await local(g, KEY_ACESSO), antes);
  }));

test('PI10: a lista e o detalhe são acessíveis pelo teclado', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    const atributos = (usuario) =>
      page.$eval(`#int-lista [data-integrante-usuario="${usuario}"]`, (e) => [
        e.tagName,
        e.getAttribute('aria-pressed'),
        e.getAttribute('aria-current'),
      ]);
    assert.deepEqual(await atributos('oper1'), ['BUTTON', 'false', null]);
    // Sem usuário aberto, o detalhe pede para escolher.
    assert.equal(
      await h.texto(page, '#int-placeholder'),
      'Selecione um usuário na lista.',
    );
    assert.equal(await visivel(page, '#int-conteudo'), false);
    await page.focus('#int-lista [data-integrante-usuario="gestor1"]');
    await page.keyboard.press('Enter');
    assert.deepEqual(await atributos('gestor1'), ['BUTTON', 'true', 'true']);
    assert.deepEqual(await atributos('oper1'), ['BUTTON', 'false', null]);
    assert.equal(await h.texto(page, '#int-nome'), 'Gestor Um');
    assert.equal(await h.texto(page, '#int-usuario'), 'Usuário: gestor1');
    assert.equal(
      await page.evaluate(
        () => document.activeElement.dataset.integranteUsuario,
      ),
      'gestor1',
    );
    await page.keyboard.press('Tab');
    assert.equal(
      await page.evaluate(
        () => document.activeElement.dataset.integranteUsuario,
      ),
      'oper1',
    );
    await page.keyboard.press('Space');
    assert.deepEqual(await atributos('oper1'), ['BUTTON', 'true', 'true']);
    assert.deepEqual(await atributos('gestor1'), ['BUTTON', 'false', null]);
    // Permissões em fieldset com legend; caixas com nome acessível pelo rótulo.
    assert.deepEqual(
      await page.$eval('#int-permissoes', (e) => [
        e.tagName,
        e.querySelector('legend').textContent,
      ]),
      ['FIELDSET', 'Permissões'],
    );
    assert.equal(
      await page
        .locator('#int-permissoes')
        .getByRole('checkbox', { name: 'Excluir produtos', exact: true })
        .count(),
      1,
    );
  }));

test('PI11: redesenho por outra aba preserva foco, busca e marcas não salvas', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    await page.fill('#int-busca', 'um');
    await page.uncheck('#int-perm-exportar');
    await page.focus('#int-lista [data-integrante-usuario="gestor1"]');
    // Outra aba do administrador cria um usuário: a lista é refeita aqui.
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await criarUsuario(b, {
      usuario: 'novo.um',
      nome: 'Novo Um',
      senha: SENHA_OPERADOR,
    });
    await page.waitForFunction(() =>
      document.querySelector('#int-lista [data-integrante-usuario="novo.um"]'),
    );
    assert.deepEqual(await itensDaLista(page), ['gestor1', 'oper1', 'novo.um']);
    assert.equal(
      await page.evaluate(
        () => document.activeElement.dataset.integranteUsuario,
      ),
      'gestor1',
    );
    assert.equal(await page.inputValue('#int-busca'), 'um');
    assert.equal(await page.isChecked('#int-perm-exportar'), false);
    assert.deepEqual(await etiquetas(page), ['int-perm-exportar-tag']);
  }));

test('PI12: o usuário editado, logado em outra aba, passa a ter as novas permissões', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    const g = await abaComo(app, 'gestor1', SENHA_GESTOR);
    await g.click('.navegacao__link[data-tab="produtos"]');
    assert.ok((await g.locator('[data-remove]').count()) > 0);
    assert.equal(await visivel(g, '#export-btn'), true);
    await h.abrirIntegrante(page, 'gestor1');
    await page.uncheck('#int-perm-produto_excluir');
    await page.uncheck('#int-perm-exportar');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    await g.waitForFunction(() => document.getElementById('export-btn').hidden);
    assert.equal(await g.locator('[data-remove]').count(), 0);
    assert.ok((await g.locator('[data-edit]').count()) > 0);
    // E volta ao padrão pelo botão.
    await page.click('#int-voltar');
    await h.esperarToast(
      page,
      'Permissões do integrante voltaram ao padrão do perfil.',
    );
    await g.waitForFunction(
      () => !document.getElementById('export-btn').hidden,
    );
    assert.ok((await g.locator('[data-remove]').count()) > 0);
  }));

test('PI13: ativar, desativar e redefinir senha continuam no detalhe do usuário', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    const detalhe = await h.abrirIntegrante(page, 'oper1');
    assert.equal(await detalhe.locator('.selo').innerText(), 'Ativo');
    assert.equal(
      await detalhe.locator('#int-alternar').innerText(),
      'Desativar',
    );
    await detalhe.locator('[data-alternar-ativo]').click();
    await h.esperarToast(page, 'Usuário oper1 desativado.');
    assert.equal(await detalhe.locator('.selo').innerText(), 'Inativo');
    assert.equal(await detalhe.locator('#int-alternar').innerText(), 'Ativar');
    assert.equal(
      await page
        .locator('#int-lista [data-integrante-usuario="oper1"] .selo')
        .innerText(),
      'Inativo',
    );
    // As permissões de quem está inativo continuam editáveis e visíveis.
    assert.deepEqual(await marcadas(page), ['movimentar']);
    await detalhe.locator('[data-redefinir-senha]').click();
    await page.waitForSelector('#senha-usuario-dialog[open]');
    assert.equal(
      await h.texto(page, '#senha-usuario-desc'),
      'Nova senha para oper1.',
    );
    await page.keyboard.press('Escape');
    // O administrador não redefine a própria senha por aqui.
    await h.abrirIntegrante(page, 'admin');
    assert.equal(await visivel(page, '#int-redefinir'), false);
    // A tabela de padrões por perfil segue na mesma aba.
    assert.equal(await visivel(page, '#painel-permissoes'), true);
    assert.equal(
      await page.locator('#painel-permissoes h2').textContent(),
      'Padrões por perfil',
    );
  }));

test('PI14: a aba cabe em 390 px nos dois temas e empilha lista e detalhe', () =>
  comApp(
    async (app) => {
      const { page } = app;
      await comEquipe(app);
      await h.abrirIntegrante(page, 'gestor1');
      await page.uncheck('#int-perm-exportar');
      for (const tema of ['claro', 'escuro']) {
        await h.abrirConfiguracoes(page, 'meu-perfil');
        await page.check(`#tema-${tema}`);
        await page.click('#cfg-aba-usuarios');
        assert.ok((await largura(page)) <= 390, `${tema} largura`);
        for (const id of [
          'int-lista',
          'int-detalhe',
          'int-busca',
          'int-salvar',
        ]) {
          const caixa = await page.locator(`#${id}`).boundingBox();
          assert.ok(
            caixa.x >= 0 && caixa.x + caixa.width <= 390,
            `${tema} ${id}`,
          );
        }
        const lista = await page.locator('#int-lista').boundingBox();
        const detalhe = await page.locator('#int-detalhe').boundingBox();
        assert.ok(detalhe.y > lista.y, `${tema}: detalhe abaixo da lista`);
      }
    },
    { viewport: { width: 390, height: 844 } },
  ));

test('PI15: o tema escuro mantém contraste AA na aba, com a etiqueta "personalizada"', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    await page.uncheck('#int-perm-exportar');
    await page.check('#int-perm-restaurar');
    for (const tema of ['claro', 'escuro']) {
      await h.abrirConfiguracoes(page, 'meu-perfil');
      await page.check(`#tema-${tema}`);
      await page.click('#cfg-aba-usuarios');
      assert.equal(await visivel(page, '#int-perm-restaurar-tag'), true);
      assert.deepEqual(await h.falhasDeContraste(page), [], `${tema}: gestor`);
      await h.abrirIntegrante(page, 'admin');
      assert.deepEqual(await h.falhasDeContraste(page), [], `${tema}: admin`);
      await page.fill('#int-busca', 'zzz');
      assert.deepEqual(
        await h.falhasDeContraste(page),
        [],
        `${tema}: sem resultado`,
      );
      await page.fill('#int-busca', '');
      await page.click('#int-lista [data-integrante-usuario="gestor1"]');
      await page.uncheck('#int-perm-exportar');
      await page.check('#int-perm-restaurar');
    }
  }));

const AVISO_OUTRA_ABA =
  'Os dados de Gestor Um mudaram em outra aba; suas alterações não salvas foram descartadas.';

test('PI16: marcas não salvas somem com aviso quando o usuário muda em outra aba', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    // Salvar a própria alteração não gera o aviso.
    await page.uncheck('#int-perm-exportar');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    assert.equal(await h.texto(page, '#int-aviso'), '');
    assert.equal(await page.getAttribute('#int-aviso', 'role'), 'status');
    // Marca sem salvar; outra aba do administrador muda o mesmo usuário.
    await page.uncheck('#int-perm-produto_excluir');
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await h.abrirConfiguracoes(b, 'usuarios');
    await h.abrirIntegrante(b, 'gestor1');
    await b.check('#int-perm-restaurar');
    await b.click('#int-salvar');
    await h.esperarToast(b, 'Permissões atualizadas.');
    await page.waitForFunction(
      () => document.getElementById('int-aviso').textContent !== '',
    );
    assert.equal(await h.texto(page, '#int-aviso'), AVISO_OUTRA_ABA);
    assert.deepEqual(await marcadas(page), [
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'restaurar',
    ]);
    // O aviso some ao mexer de novo.
    await page.uncheck('#int-perm-restaurar');
    assert.equal(await h.texto(page, '#int-aviso'), '');
    // Sem marcas pendentes, mudança em outra aba só atualiza, sem aviso.
    await page.check('#int-perm-restaurar');
    await b.uncheck('#int-perm-restaurar');
    await b.click('#int-salvar');
    await page.waitForFunction(
      () => !document.getElementById('int-perm-restaurar').checked,
    );
    assert.equal(await h.texto(page, '#int-aviso'), '');
  }));

test('PI17: o diálogo de mudar o perfil fecha se o usuário muda em outra aba', () =>
  comApp(async (app) => {
    const { page } = app;
    await comEquipe(app);
    await h.abrirIntegrante(page, 'gestor1');
    await page.uncheck('#int-perm-exportar');
    await page.click('#int-salvar');
    await h.esperarToast(page, 'Permissões atualizadas.');
    await page.selectOption('#int-perfil', 'operador');
    await page.waitForSelector('#perfil-dialog[open]');
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await h.abrirConfiguracoes(b, 'usuarios');
    await h.abrirIntegrante(b, 'gestor1');
    await b.uncheck('#int-perm-produto_excluir');
    await b.click('#int-salvar');
    await h.esperarToast(b, 'Permissões atualizadas.');
    await page.waitForFunction(
      () => !document.getElementById('perfil-dialog').open,
    );
    await page.waitForFunction(
      () => document.getElementById('int-perfil').value === 'gestor',
    );
    assert.equal(await h.texto(page, '#int-aviso'), AVISO_OUTRA_ABA);
    const u = await usuarioGravado(page, 'gestor1');
    assert.equal(u.perfil, 'gestor');
    assert.deepEqual(u.permissoesIndividuais, ['movimentar', 'produto_editar']);
  }));
