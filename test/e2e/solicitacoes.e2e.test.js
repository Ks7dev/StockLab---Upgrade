'use strict';
// Cartão 30 (issue #63), parte 2: Solicitar acesso e Minhas solicitações (gestor).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY_ACESSO = 'stocklab.acesso.v15';
const SENHA_GESTOR = 'Gestor-teste-1';
const SENHA_OPERADOR = 'Operador-teste-1';
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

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

// Contexto com o administrador e a gestora Gabriela Lima; devolve a aba dela na aba Solicitar acesso.
async function comGestora(app) {
  await criarUsuario(app.page, {
    usuario: 'gabriela',
    nome: 'Gabriela Lima',
    perfil: 'gestor',
    senha: SENHA_GESTOR,
  });
  const g = await abaComo(app, 'gabriela', SENHA_GESTOR);
  await h.abrirConfiguracoes(g, 'solicitar');
  return g;
}

const acesso = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY_ACESSO);
const visivel = (page, seletor) => page.locator(seletor).isVisible();
const idFocado = (page) => page.evaluate(() => document.activeElement.id);

async function preencher(page, { nome, usuario, motivo, nivel, marcar = [] }) {
  if (nome !== undefined) await page.fill('#sol-nome', nome);
  if (usuario !== undefined) await page.fill('#sol-usuario', usuario);
  if (motivo !== undefined) await page.fill('#sol-motivo', motivo);
  if (nivel) await page.check(`#sol-nivel-${nivel}`);
  for (const p of marcar) await page.check(`#sol-perm-${p}`);
}
async function enviar(page) {
  await page.click('#sol-enviar');
}
const pedido = {
  nome: 'Ana Souza',
  usuario: 'ana',
  motivo: 'Vai cobrir o turno da tarde.',
};
const marcadas = (page) =>
  page.$$eval('input[name="sol-permissao"]:checked', (els) =>
    els.map((e) => e.value),
  );
const erroDe = (page, id) =>
  page.locator(`#${id}`).evaluate((e) => (e.hidden ? '' : e.textContent));

test('SL1: o gestor envia o pedido "Igual ao meu" e o formulário é limpo', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    assert.equal(
      await h.texto(g, '#sol-resumo'),
      'Escolha o nível de acesso para ver o resumo do pedido.',
    );
    await preencher(g, { ...pedido, nivel: 'igual_ao_meu' });
    // Lista só para conferir: as permissões do gestor marcadas e bloqueadas.
    assert.deepEqual(await marcadas(g), [
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'exportar',
    ]);
    assert.equal(await g.locator('#sol-perm-movimentar').isDisabled(), true);
    assert.equal(
      await h.texto(g, '#sol-resumo'),
      'Gabriela Lima pede acesso de Igual ao meu para Ana Souza: registrar movimentação, cadastrar e editar produtos, excluir produtos, exportar CSV.',
    );
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    const a = await acesso(g);
    assert.equal(a.proximoIdSolicitacao, 2);
    assert.equal(a.solicitacoes.length, 1);
    const { criadaEm, ...resto } = a.solicitacoes[0];
    assert.match(criadaEm, ISO);
    assert.deepEqual(resto, {
      id: 1,
      gestorId: a.usuarios.find((u) => u.usuario === 'gabriela').id,
      nome: 'Ana Souza',
      usuario: 'ana',
      motivo: 'Vai cobrir o turno da tarde.',
      nivel: 'igual_ao_meu',
      perfil: 'gestor',
      permissoes: [
        'movimentar',
        'produto_editar',
        'produto_excluir',
        'exportar',
      ],
      situacao: 'pendente',
    });
    // Formulário limpo e sem erro.
    assert.equal(await g.inputValue('#sol-nome'), '');
    assert.equal(await g.inputValue('#sol-usuario'), '');
    assert.equal(await g.inputValue('#sol-motivo'), '');
    assert.equal(await g.locator('input[name="sol-nivel"]:checked').count(), 0);
    assert.deepEqual(await marcadas(g), []);
  }));

test('SL2: o gestor envia o pedido "Gestor personalizado" com algumas permissões', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await preencher(g, { ...pedido, nivel: 'gestor_personalizado' });
    assert.equal(await g.locator('#sol-perm-movimentar').isDisabled(), false);
    assert.equal(
      await h.texto(g, '#sol-resumo'),
      'Marque pelo menos uma permissão para ver o resumo do pedido.',
    );
    await g.check('#sol-perm-movimentar');
    await g.check('#sol-perm-produto_editar');
    assert.equal(
      await h.texto(g, '#sol-resumo'),
      'Gabriela Lima pede acesso de Gestor personalizado para Ana Souza: registrar movimentação, cadastrar e editar produtos.',
    );
    // Trocar de nível e voltar mantém as marcas.
    await g.check('#sol-nivel-funcionario');
    await g.check('#sol-nivel-gestor_personalizado');
    assert.deepEqual(await marcadas(g), ['movimentar', 'produto_editar']);
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    const s = (await acesso(g)).solicitacoes[0];
    assert.equal(s.nivel, 'gestor_personalizado');
    assert.equal(s.perfil, 'gestor');
    assert.deepEqual(s.permissoes, ['movimentar', 'produto_editar']);
  }));

test('SL3: o gestor envia o pedido "Funcionário" (padrão do Operador, limitado ao gestor)', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await preencher(g, { ...pedido, nivel: 'funcionario' });
    assert.deepEqual(await marcadas(g), ['movimentar']);
    assert.equal(await g.locator('#sol-perm-movimentar').isDisabled(), true);
    assert.equal(
      await h.texto(g, '#sol-resumo'),
      'Gabriela Lima pede acesso de Funcionário para Ana Souza: registrar movimentação.',
    );
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    const s = (await acesso(g)).solicitacoes[0];
    assert.equal(s.nivel, 'funcionario');
    assert.equal(s.perfil, 'operador');
    assert.deepEqual(s.permissoes, ['movimentar']);
  }));

test('SL4: permissões que o gestor não tem não podem ser marcadas, nem forçando o DOM', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await preencher(g, { ...pedido, nivel: 'gestor_personalizado' });
    const nota = (p) => h.texto(g, `#sol-perm-${p}-nota`);
    assert.equal(
      await nota('restaurar'),
      'Indisponível — você não tem esta permissão',
    );
    assert.equal(
      await nota('gerenciar_usuarios'),
      'Indisponível — nunca pode ser pedida',
    );
    assert.equal(await nota('movimentar'), '');
    for (const p of ['restaurar', 'gerenciar_usuarios'])
      assert.equal(await g.locator(`#sol-perm-${p}`).isDisabled(), true, p);
    // Forçando o DOM: a regra recusa e nada é gravado.
    await g.check('#sol-perm-movimentar');
    await g.evaluate(() => {
      const c = document.getElementById('sol-perm-restaurar');
      c.disabled = false;
      c.checked = true;
    });
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-permissoes-erro'),
      'Você não tem esta permissão.',
    );
    assert.equal((await acesso(g)).solicitacoes.length, 0);
    await g.evaluate(() => {
      document.getElementById('sol-perm-restaurar').checked = false;
      const c = document.getElementById('sol-perm-gerenciar_usuarios');
      c.disabled = false;
      c.checked = true;
    });
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-permissoes-erro'),
      'Gerenciar usuários e permissões não pode ser pedida.',
    );
    assert.equal((await acesso(g)).solicitacoes.length, 0);
  }));

test('SL5: erros de validação no próprio campo, com foco e ARIA', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    // Nível vazio.
    await preencher(g, pedido);
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-nivel-erro'),
      'Escolha o nível de acesso.',
    );
    assert.equal(await g.getAttribute('#sol-niveis', 'aria-invalid'), 'true');
    assert.equal(await idFocado(g), 'sol-nivel-igual_ao_meu');
    // Motivo vazio.
    await preencher(g, { motivo: '   ', nivel: 'igual_ao_meu' });
    await enviar(g);
    assert.equal(await erroDe(g, 'sol-motivo-erro'), 'Informe o motivo.');
    assert.equal(await g.getAttribute('#sol-motivo', 'aria-invalid'), 'true');
    assert.match(
      await g.getAttribute('#sol-motivo', 'aria-describedby'),
      /sol-motivo-erro/,
    );
    assert.equal(await idFocado(g), 'sol-motivo');
    // Digitar limpa o erro.
    await g.fill('#sol-motivo', 'Motivo');
    assert.equal(await erroDe(g, 'sol-motivo-erro'), '');
    assert.equal(await g.getAttribute('#sol-motivo', 'aria-invalid'), null);
    // Usuário que já existe.
    await g.fill('#sol-usuario', 'ADMIN');
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-usuario-erro'),
      'Este usuário já existe.',
    );
    assert.equal(await idFocado(g), 'sol-usuario');
    // Nenhuma permissão no nível personalizado.
    await g.fill('#sol-usuario', 'ana');
    await g.check('#sol-nivel-gestor_personalizado');
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-permissoes-erro'),
      'Marque pelo menos uma permissão.',
    );
    assert.equal(await idFocado(g), 'sol-perm-movimentar');
    assert.equal(
      await g.getAttribute('#sol-perm-movimentar', 'aria-invalid'),
      'true',
    );
    // Nome vazio.
    await g.fill('#sol-nome', '');
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-nome-erro'),
      'Informe o nome de exibição.',
    );
    assert.equal(await idFocado(g), 'sol-nome');
    // Enviado com sucesso; o mesmo usuário já tem pedido pendente.
    await g.fill('#sol-nome', 'Ana Souza');
    await g.check('#sol-perm-exportar');
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    await preencher(g, { ...pedido, usuario: ' Ana ', nivel: 'funcionario' });
    await enviar(g);
    assert.equal(
      await erroDe(g, 'sol-usuario-erro'),
      'Já existe um pedido pendente para este usuário.',
    );
    assert.equal((await acesso(g)).solicitacoes.length, 1);
    assert.equal((await acesso(g)).proximoIdSolicitacao, 2);
  }));

test('SL6: Minhas solicitações: vazio, pendente e situações, sem innerHTML', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await h.abrirConfiguracoes(g, 'minhas');
    assert.equal(await visivel(g, '#minhas-solicitacoes-vazio'), true);
    assert.match(
      await h.texto(g, '#minhas-solicitacoes-vazio'),
      /ainda não enviou nenhum pedido/,
    );
    assert.equal(await visivel(g, '#minhas-solicitacoes'), false);

    await h.abrirConfiguracoes(g, 'solicitar');
    await preencher(g, {
      nome: '<img src=x onerror="window.xss=1">',
      usuario: 'ana',
      motivo: '<b>negrito</b> & mais',
      nivel: 'funcionario',
    });
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    await h.abrirConfiguracoes(g, 'minhas');
    assert.equal(await visivel(g, '#minhas-solicitacoes-vazio'), false);
    let itens = g.locator('#minhas-solicitacoes > li');
    assert.equal(await itens.count(), 1);
    assert.equal(
      await h.texto(g, '#minhas-solicitacoes .state-badge'),
      'Pendente',
    );
    const t = await itens.first().innerText();
    assert.match(t, /<img src=x onerror="window.xss=1">/);
    assert.match(t, /<b>negrito<\/b> & mais/);
    assert.match(t, /Funcionário/);
    assert.match(t, /registrar movimentação/);
    assert.equal(
      await g
        .locator('#minhas-solicitacoes img, #minhas-solicitacoes b')
        .count(),
      0,
    );
    assert.equal(await g.evaluate(() => window.xss), undefined);

    // Pedidos já decididos (gravados como a parte 3 vai gravar), mais um de outro gestor.
    await g.evaluate((k) => {
      const a = JSON.parse(localStorage.getItem(k));
      const meu = a.usuarios.find((u) => u.usuario === 'gabriela').id;
      const base = {
        gestorId: meu,
        motivo: 'Motivo do pedido',
        nivel: 'gestor_personalizado',
        perfil: 'gestor',
        permissoes: ['movimentar', 'exportar'],
        criadaEm: '2026-11-19T10:00:00.000Z',
        decididaPor: 1,
        decididaEm: '2026-11-19T11:00:00.000Z',
      };
      a.solicitacoes.push(
        {
          ...base,
          id: 2,
          nome: 'Bia Aprovada',
          usuario: 'bia',
          situacao: 'aprovado',
          concedidas: ['movimentar', 'exportar'],
        },
        {
          ...base,
          id: 3,
          nome: 'Caio Ajustado',
          usuario: 'caio',
          situacao: 'ajustado',
          concedidas: ['movimentar'],
        },
        {
          ...base,
          id: 4,
          nome: 'Duda Recusada',
          usuario: 'duda',
          situacao: 'recusado',
          motivoRecusa: 'Sem vaga na equipe.',
        },
        {
          ...base,
          id: 5,
          gestorId: 1,
          nome: 'Alheio',
          usuario: 'alheio',
          situacao: 'pendente',
        },
      );
      a.proximoIdSolicitacao = 6;
      localStorage.setItem(k, JSON.stringify(a));
    }, KEY_ACESSO);
    await h.recarregar(g);
    await h.abrirConfiguracoes(g, 'minhas');
    itens = g.locator('#minhas-solicitacoes > li');
    assert.equal(await itens.count(), 4);
    // Mais recentes primeiro (maior id).
    assert.deepEqual(
      await g.$$eval('#minhas-solicitacoes > li', (els) =>
        els.map((e) => e.dataset.solicitacaoId),
      ),
      ['4', '3', '2', '1'],
    );
    const selos = await g.$$eval('#minhas-solicitacoes .state-badge', (els) =>
      els.map((e) => e.textContent),
    );
    assert.deepEqual(selos, ['Recusado', 'Ajustado', 'Aprovado', 'Pendente']);
    const recusado = await itens.nth(0).innerText();
    assert.match(recusado, /Motivo da recusa\s*Sem vaga na equipe\./);
    assert.doesNotMatch(recusado, /Permissões concedidas/);
    const ajustado = await itens.nth(1).innerText();
    assert.match(
      ajustado,
      /Permissões pedidas\s*registrar movimentação, exportar CSV/,
    );
    assert.match(ajustado, /Permissões concedidas\s*registrar movimentação$/);
    assert.match(
      await itens.nth(2).innerText(),
      /Permissões concedidas\s*registrar movimentação, exportar CSV/,
    );
    assert.doesNotMatch(
      await g.locator('#minhas-solicitacoes').innerText(),
      /Alheio/,
    );
  }));

test('SL7: o contador do administrador sobe sozinho com os novos pedidos', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    const admin = app.page;
    await h.abrirConfiguracoes(admin, 'liberacao');
    assert.equal(await visivel(admin, '#cfg-contador-liberacao'), false);
    await preencher(g, { ...pedido, nivel: 'igual_ao_meu' });
    await enviar(g);
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    await admin.waitForFunction(
      () =>
        document.getElementById('cfg-contador-liberacao').textContent === '1',
    );
    assert.equal(
      await admin.getAttribute('#cfg-aba-liberacao', 'aria-label'),
      'Liberação de acesso, 1 pedido pendente',
    );
    await preencher(g, {
      ...pedido,
      nome: 'Bia',
      usuario: 'bia',
      nivel: 'funcionario',
    });
    await enviar(g);
    await admin.waitForFunction(
      () =>
        document.getElementById('cfg-contador-liberacao').textContent === '2',
    );
    // Outra aba da própria gestora também vê o pedido em Minhas solicitações.
    const g2 = await abaComo(app, 'gabriela', SENHA_GESTOR);
    await h.abrirConfiguracoes(g2, 'minhas');
    assert.equal(await g2.locator('#minhas-solicitacoes > li').count(), 2);
    await h.abrirConfiguracoes(g, 'solicitar');
    await preencher(g, {
      ...pedido,
      nome: 'Caio',
      usuario: 'caio',
      nivel: 'funcionario',
    });
    await enviar(g);
    await g2.waitForFunction(
      () => document.querySelectorAll('#minhas-solicitacoes > li').length === 3,
    );
  }));

test('SL8: Administrador e Operador não veem as abas do gestor', () =>
  comApp(async (app) => {
    await criarUsuario(app.page, { usuario: 'oper1', senha: SENHA_OPERADOR });
    await h.abrirConfiguracoes(app.page);
    for (const aba of ['solicitar', 'minhas'])
      assert.equal(
        await visivel(app.page, `#cfg-aba-${aba}`),
        false,
        `admin ${aba}`,
      );
    const o = await abaComo(app, 'oper1', SENHA_OPERADOR);
    await h.abrirConfiguracoes(o);
    for (const aba of ['solicitar', 'minhas'])
      assert.equal(
        await visivel(o, `#cfg-aba-${aba}`),
        false,
        `operador ${aba}`,
      );
    // Forçando o DOM, o envio continua recusado e nada é gravado.
    await o.evaluate(() => {
      document.getElementById('cfg-painel-solicitar').hidden = false;
    });
    await o.fill('#sol-nome', 'Ana Souza');
    await o.fill('#sol-usuario', 'ana');
    await o.fill('#sol-motivo', 'Teste');
    await o.evaluate(() => document.getElementById('sol-form').requestSubmit());
    await h.esperarToast(o, 'Só um gestor ativo pode solicitar acesso.');
    assert.equal((await acesso(o)).solicitacoes.length, 0);
  }));

test('SL9: a tela cabe em 390 px nas duas abas', () =>
  comApp(
    async (app) => {
      const g = await comGestora(app);
      await g.setViewportSize({ width: 390, height: 844 });
      await preencher(g, {
        ...pedido,
        nivel: 'gestor_personalizado',
        marcar: ['movimentar'],
      });
      const cabe = () =>
        g.evaluate(() => document.documentElement.scrollWidth <= 390);
      assert.equal(await cabe(), true, 'Solicitar acesso');
      await enviar(g);
      await h.esperarToast(g, 'Pedido enviado ao administrador.');
      await preencher(g, {
        nome: 'Nome Muito Comprido '.repeat(2).trim(),
        usuario: 'outra.pessoa.usuario.longo',
        motivo: 'x'.repeat(200),
        nivel: 'igual_ao_meu',
      });
      assert.equal(await cabe(), true, 'Solicitar acesso preenchido');
      await h.abrirConfiguracoes(g, 'minhas');
      assert.equal(await cabe(), true, 'Minhas solicitações');
    },
    { viewport: { width: 1280, height: 800 } },
  ));

// Contraste WCAG entre duas cores "rgb(r, g, b)".
const luz = (rgb) => {
  const [r, g, b] = rgb
    .match(/\d+/g)
    .slice(0, 3)
    .map((n) => {
      const v = Number(n) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('SL10: tema escuro e claro com contraste AA nas etiquetas e no resumo', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await g.evaluate((k) => {
      const a = JSON.parse(localStorage.getItem(k));
      const meu = a.usuarios.find((u) => u.usuario === 'gabriela').id;
      const base = {
        gestorId: meu,
        motivo: 'Motivo',
        nivel: 'funcionario',
        perfil: 'operador',
        permissoes: ['movimentar'],
        criadaEm: '2026-11-19T10:00:00.000Z',
      };
      const dec = { decididaPor: 1, decididaEm: '2026-11-19T11:00:00.000Z' };
      a.solicitacoes = [
        { ...base, id: 1, nome: 'A', usuario: 'aaa', situacao: 'pendente' },
        {
          ...base,
          ...dec,
          id: 2,
          nome: 'B',
          usuario: 'bbb',
          situacao: 'aprovado',
          concedidas: ['movimentar'],
        },
        {
          ...base,
          ...dec,
          id: 3,
          nome: 'C',
          usuario: 'ccc',
          situacao: 'ajustado',
          concedidas: [],
        },
        {
          ...base,
          ...dec,
          id: 4,
          nome: 'D',
          usuario: 'ddd',
          situacao: 'recusado',
          motivoRecusa: 'Não.',
        },
      ];
      a.proximoIdSolicitacao = 5;
      localStorage.setItem(k, JSON.stringify(a));
    }, KEY_ACESSO);
    await h.recarregar(g);
    for (const tema of ['claro', 'escuro']) {
      await h.abrirConfiguracoes(g, 'meu-perfil');
      await g.check(`#tema-${tema}`);
      assert.equal(
        await g.evaluate(() => document.documentElement.dataset.temaAtivo),
        tema,
      );
      await h.abrirConfiguracoes(g, 'minhas');
      const cores = await g.$$eval('#minhas-solicitacoes .state-badge', (els) =>
        els.map((e) => {
          const s = getComputedStyle(e);
          return [e.textContent, s.color, s.backgroundColor];
        }),
      );
      assert.equal(cores.length, 4);
      const ajustado = cores.find(([t]) => t === 'Ajustado');
      for (const [rotulo, fg, bg] of cores)
        assert.ok(
          contraste(fg, bg) >= 4.5,
          `${tema} ${rotulo}: ${fg} em ${bg}`,
        );
      // O violeta do Ajustado é diferente das demais etiquetas.
      for (const outra of cores.filter(([t]) => t !== 'Ajustado'))
        assert.notEqual(outra[2], ajustado[2]);
      await h.abrirConfiguracoes(g, 'solicitar');
      await g.check('#sol-nivel-igual_ao_meu');
      const [fg, bg] = await g.$eval('#sol-resumo', (e) => {
        const s = getComputedStyle(e);
        return [s.color, s.backgroundColor];
      });
      assert.ok(contraste(fg, bg) >= 4.5, `${tema} resumo`);
      const pagina = await g.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      const campo = await g.$eval(
        '#sol-motivo',
        (e) => getComputedStyle(e).backgroundColor,
      );
      if (tema === 'escuro')
        assert.notEqual(campo, 'rgb(255, 255, 255)', pagina);
      await g.uncheck('#sol-nivel-igual_ao_meu').catch(() => {});
    }
  }));

test('SL11: gestor desativado não consegue enviar o pedido', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await preencher(g, { ...pedido, nivel: 'igual_ao_meu' });
    // A aba da gestora ignora o evento storage: só a conferência na hora do envio a barra.
    await g.evaluate(() =>
      window.addEventListener(
        'storage',
        (e) => e.stopImmediatePropagation(),
        true,
      ),
    );
    // O administrador desativa a gestora; o envio relê o acesso e nada é gravado.
    await app.page.evaluate((k) => {
      const a = JSON.parse(localStorage.getItem(k));
      a.usuarios.find((u) => u.usuario === 'gabriela').ativo = false;
      localStorage.setItem(k, JSON.stringify(a));
    }, KEY_ACESSO);
    await g.evaluate(() => document.getElementById('sol-form').requestSubmit());
    await g.locator('#login-screen').waitFor();
    assert.equal((await acesso(g)).solicitacoes.length, 0);
  }));
