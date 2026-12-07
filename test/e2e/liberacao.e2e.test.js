'use strict';
// Cartão 30 (issue #63), parte 3: Liberação de acesso (administrador).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const KEY_ACESSO = 'stocklab.acesso.v15';
const SENHA_GESTOR = 'Gestor-teste-1';
const SENHA_INICIAL = 'Inicial-teste-1';
const SENHA_NOVA = 'Nova-senha-teste-9';
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const AVISO_TROCAR =
  'Troque a senha inicial em Configurações, Meu perfil, antes de continuar.';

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

// Administrador e a gestora Gabriela Lima (com a aba dela); o administrador fica na Liberação de acesso.
async function comGestora(app) {
  await criarUsuario(app.page, {
    usuario: 'gabriela',
    nome: 'Gabriela Lima',
    perfil: 'gestor',
    senha: SENHA_GESTOR,
  });
  const g = await abaComo(app, 'gabriela', SENHA_GESTOR);
  await h.abrirConfiguracoes(app.page, 'liberacao');
  return g;
}

const acesso = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY_ACESSO);
const idFocado = (page) => page.evaluate(() => document.activeElement.id);
const erroDe = (page, id) =>
  page.locator(`#${id}`).evaluate((e) => (e.hidden ? '' : e.textContent));
const dialogoAberto = (page) =>
  page.$eval('#decisao-dialog', (el) => el.hasAttribute('open'));
const esperarFechado = (page) =>
  page.waitForSelector('#decisao-dialog:not([open])', { state: 'attached' });

// Mexe no armazenamento a partir de uma aba auxiliar: assim o evento storage chega
// às outras abas, como se outra pessoa tivesse mudado os dados.
async function noArmazenamento(app, fn, arg) {
  const aux = await app.context.newPage();
  aux.on('pageerror', (e) => app.erros.push(e));
  await aux.goto(h.URL_APP);
  await aux.evaluate(fn, [KEY_ACESSO, arg]);
  await aux.close();
}
// Acrescenta pedidos (padrão: pendente, da gestora gabriela, Gestor personalizado).
function semearPedidos(app, pedidos) {
  return noArmazenamento(
    app,
    ([k, lista]) => {
      const a = JSON.parse(localStorage.getItem(k));
      for (const p of lista) {
        const { gestor = 'gabriela', ...resto } = p;
        const id = a.proximoIdSolicitacao;
        a.proximoIdSolicitacao += 1;
        a.solicitacoes.push({
          id,
          gestorId: a.usuarios.find((u) => u.usuario === gestor).id,
          motivo: 'Vai cobrir o turno da tarde.',
          nivel: 'gestor_personalizado',
          perfil: 'gestor',
          permissoes: ['movimentar', 'produto_editar'],
          situacao: 'pendente',
          criadaEm: `2026-11-19T10:${String(id).padStart(2, '0')}:00.000Z`,
          ...resto,
        });
      }
      localStorage.setItem(k, JSON.stringify(a));
    },
    pedidos,
  );
}
// Muda campos de um usuário gravado (ativo, permissoesIndividuais...).
function mudarUsuario(app, usuario, campos) {
  return noArmazenamento(
    app,
    ([k, [nome, mudanca]]) => {
      const a = JSON.parse(localStorage.getItem(k));
      Object.assign(
        a.usuarios.find((u) => u.usuario === nome),
        mudanca,
      );
      localStorage.setItem(k, JSON.stringify(a));
    },
    [usuario, campos],
  );
}
const ana = { nome: 'Ana Souza', usuario: 'ana' };

const cartao = (page, nome) =>
  page.locator('#lib-fila > li', { hasText: nome });
const botao = (page, nome, acao) =>
  cartao(page, nome).locator(`[data-liberacao-acao="${acao}"]`);
async function abrirDecisao(page, nome, acao) {
  await botao(page, nome, acao).click();
  await page.waitForSelector('#decisao-dialog[open]');
}
async function confirmarSenha(page, senha = SENHA_INICIAL, confirmacao) {
  await page.fill('#decisao-senha', senha);
  await page.fill('#decisao-confirmacao', confirmacao ?? senha);
  await page.click('#decisao-confirmar');
}
// Aprova pelo diálogo e espera o aviso de sucesso.
async function aprovar(page, nome, usuario, senha = SENHA_INICIAL) {
  await abrirDecisao(page, nome, 'aprovar');
  await confirmarSenha(page, senha);
  await h.esperarToast(page, `Pedido aprovado: usuário ${usuario} criado.`);
  await esperarFechado(page);
}
const nomesNaFila = (page) =>
  page.$$eval('#lib-fila > li .sol-topo strong', (els) =>
    els.map((e) => e.textContent),
  );
const marcadas = (page) =>
  page.$$eval('input[name="decisao-permissao"]:checked', (els) =>
    els.map((e) => e.value),
  );
const notaDe = (page, p) => h.texto(page, `#decisao-perm-${p}-nota`);
// Mapa rótulo -> valor das linhas de um cartão.
const detalhes = (page, seletor) =>
  page.$$eval(`${seletor} dl > div`, (els) =>
    Object.fromEntries(
      els.map((e) => [
        e.querySelector('dt').textContent,
        e.querySelector('dd').textContent,
      ]),
    ),
  );

test('LB1: o gestor pede, o administrador aprova e o gestor vê o resultado', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    assert.equal(
      await app.page.locator('#lib-vazio').isVisible(),
      true,
      'fila vazia no início',
    );
    assert.equal(
      await app.page.locator('#cfg-contador-liberacao').isHidden(),
      true,
    );
    // A gestora envia o pedido pela tela dela; a fila do administrador acompanha pelo evento storage.
    await h.abrirConfiguracoes(g, 'solicitar');
    await g.fill('#sol-nome', ana.nome);
    await g.fill('#sol-usuario', ana.usuario);
    await g.fill('#sol-motivo', 'Vai cobrir o turno da tarde.');
    await g.check('#sol-nivel-gestor_personalizado');
    await g.check('#sol-perm-movimentar');
    await g.check('#sol-perm-produto_editar');
    await g.click('#sol-enviar');
    await h.esperarToast(g, 'Pedido enviado ao administrador.');
    await h.abrirConfiguracoes(g, 'minhas');
    await cartao(app.page, ana.nome).waitFor();
    assert.equal(await h.texto(app.page, '#cfg-contador-liberacao'), '1');
    assert.equal(
      await app.page.getAttribute('#cfg-aba-liberacao', 'aria-label'),
      'Liberação de acesso, 1 pedido pendente',
    );
    assert.equal(await app.page.locator('#lib-vazio').isHidden(), true);
    const d = await detalhes(app.page, '#lib-fila > li');
    assert.equal(d['Usuário'], 'ana');
    assert.equal(d['Pedido por'], 'Gabriela Lima');
    assert.equal(d['Nível'], 'Gestor personalizado');
    assert.equal(
      d['Permissões pedidas'],
      'registrar movimentação, cadastrar e editar produtos',
    );
    assert.equal(d['Motivo'], 'Vai cobrir o turno da tarde.');
    assert.match(d['Enviado em'], /\d{2}\/\d{2}\/\d{4}/);
    assert.deepEqual(
      await cartao(app.page, ana.nome)
        .locator('[data-liberacao-acao]')
        .allTextContents(),
      ['Aprovar', 'Ajustar e aprovar', 'Recusar'],
    );
    // O gestor vê o pedido pendente.
    assert.equal(
      await h.texto(g, '#minhas-solicitacoes .state-badge'),
      'Pendente',
    );

    // Diálogo de aprovação: foco na senha, resumo, lista só para conferir.
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    assert.equal(await idFocado(app.page), 'decisao-senha');
    assert.equal(await h.texto(app.page, '#decisao-titulo'), 'Aprovar pedido');
    assert.equal(
      await app.page.getAttribute('#decisao-dialog', 'aria-labelledby'),
      'decisao-titulo',
    );
    assert.equal(
      await h.texto(app.page, '#decisao-resumo'),
      'Gabriela Lima pede acesso de Gestor personalizado para Ana Souza: registrar movimentação, cadastrar e editar produtos.',
    );
    assert.deepEqual(await marcadas(app.page), [
      'movimentar',
      'produto_editar',
    ]);
    assert.equal(
      await app.page
        .locator('input[name="decisao-permissao"]:not(:disabled)')
        .count(),
      0,
      'em Aprovar a lista é só para conferir',
    );
    assert.equal(
      await app.page.locator('#decisao-bloco-motivo').isHidden(),
      true,
    );
    assert.equal(
      await app.page.getAttribute('#decisao-senha', 'type'),
      'password',
    );
    // Senha inicial: mesmas regras da criação de usuário.
    await app.page.click('#decisao-confirmar');
    assert.equal(
      await erroDe(app.page, 'decisao-senha-erro'),
      'A senha precisa ter pelo menos 8 caracteres.',
    );
    assert.equal(await idFocado(app.page), 'decisao-senha');
    assert.equal(
      await app.page.getAttribute('#decisao-senha', 'aria-invalid'),
      'true',
    );
    await confirmarSenha(app.page, SENHA_INICIAL, 'outra-coisa-123');
    assert.equal(
      await erroDe(app.page, 'decisao-senha-erro'),
      'A confirmação não confere com a senha.',
    );
    assert.equal(await idFocado(app.page), 'decisao-confirmacao');
    let a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'pendente');
    assert.equal(a.usuarios.length, 2);
    // Aprovar.
    await confirmarSenha(app.page);
    await h.esperarToast(app.page, 'Pedido aprovado: usuário ana criado.');
    await esperarFechado(app.page);
    a = await acesso(app.page);
    const nova = a.usuarios.find((u) => u.usuario === 'ana');
    assert.equal(nova.nome, 'Ana Souza');
    assert.equal(nova.perfil, 'gestor');
    assert.equal(nova.ativo, true);
    assert.equal(nova.geracao, 0);
    assert.equal(nova.trocarSenha, true);
    assert.deepEqual(nova.permissoesIndividuais, [
      'movimentar',
      'produto_editar',
    ]);
    assert.match(nova.salt, /^[0-9a-f]{32}$/);
    assert.match(nova.hash, /^[0-9a-f]{64}$/);
    assert.equal(
      JSON.stringify(a).includes(SENHA_INICIAL),
      false,
      'a senha nunca fica em texto puro no armazenamento',
    );
    assert.equal(a.proximoIdUsuario, 4);
    const dec = a.solicitacoes[0];
    assert.equal(dec.situacao, 'aprovado');
    assert.equal(dec.decididaPor, 1);
    assert.match(dec.decididaEm, ISO);
    assert.deepEqual(dec.concedidas, ['movimentar', 'produto_editar']);
    assert.equal(
      dec.gestorId,
      a.usuarios.find((u) => u.usuario === 'gabriela').id,
    );
    // Tela do administrador: fila vazia, últimas decisões e foco.
    assert.equal(
      await h.texto(app.page, '#lib-vazio'),
      'Nenhum pedido pendente.',
    );
    assert.equal(
      await app.page.locator('#cfg-contador-liberacao').isHidden(),
      true,
    );
    assert.equal(
      await h.texto(app.page, '#lib-ultimas-titulo'),
      'Últimas decisões',
    );
    const linha = app.page.locator('#lib-ultimas > li');
    assert.equal(await linha.count(), 1);
    assert.match(await linha.textContent(), /Ana Souza/);
    assert.equal(
      await h.texto(app.page, '#lib-ultimas .state-badge'),
      'Aprovado',
    );
    assert.match(
      await linha.textContent(),
      /Por Administrador em \d{2}\/\d{2}\/\d{4}/,
    );
    assert.equal(await idFocado(app.page), 'lib-titulo');
    // O gestor vê "Aprovado" com as permissões concedidas, sem recarregar.
    await g.waitForFunction(
      () =>
        document.querySelector('#minhas-solicitacoes .state-badge')
          ?.textContent === 'Aprovado',
    );
    const m = await detalhes(g, '#minhas-solicitacoes > li');
    assert.equal(
      m['Permissões concedidas'],
      'registrar movimentação, cadastrar e editar produtos',
    );
  }));

test('LB2: a pessoa criada entra com a senha inicial, é obrigada a trocá-la e fica com as permissões concedidas', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    await aprovar(app.page, ana.nome, 'ana');
    const a = await abaComo(app, 'ana', SENHA_INICIAL);
    // Primeiro login: Configurações > Meu perfil, com o aviso e o foco na senha atual.
    assert.equal(await a.locator('#tab-perfil').isVisible(), true);
    assert.equal(await a.locator('#perfil-troca-aviso').isVisible(), true);
    assert.match(
      await h.texto(a, '#perfil-troca-aviso'),
      /^Defina uma nova senha para continuar/,
    );
    assert.equal(await idFocado(a), 'senha-atual');
    // Nada além de Meu perfil enquanto a senha inicial não for trocada.
    await a.click('.nav-link[data-tab="produtos"]');
    await h.esperarToast(a, AVISO_TROCAR);
    assert.equal(await a.locator('#tab-produtos').isHidden(), true);
    await h.limparToasts(a);
    await a.click('.nav-link[data-tab="movimentacoes"]');
    await h.esperarToast(a, AVISO_TROCAR);
    // Continua obrigatório depois de recarregar a página.
    await h.recarregar(a);
    assert.equal(await a.locator('#perfil-troca-aviso').isVisible(), true);
    assert.equal(await a.locator('#tab-perfil').isVisible(), true);
    // A nova senha não pode ser a inicial; a senha atual tem de conferir.
    await a.fill('#senha-atual', SENHA_INICIAL);
    await a.fill('#senha-nova', SENHA_INICIAL);
    await a.fill('#senha-confirmacao', SENHA_INICIAL);
    await a.click('#perfil-senha-salvar');
    await a.waitForFunction(
      () =>
        document.getElementById('perfil-senha-erro').textContent ===
        'A nova senha precisa ser diferente da senha inicial.',
    );
    await a.fill('#senha-atual', 'errada-123456');
    await a.fill('#senha-nova', SENHA_NOVA);
    await a.fill('#senha-confirmacao', SENHA_NOVA);
    await a.click('#perfil-senha-salvar');
    await a.waitForFunction(
      () =>
        document.getElementById('perfil-senha-erro').textContent ===
        'A senha atual não confere.',
    );
    await a.fill('#senha-atual', SENHA_INICIAL);
    await a.click('#perfil-senha-salvar');
    await h.esperarToast(a, 'Senha alterada.');
    assert.equal(await a.locator('#perfil-troca-aviso').isHidden(), true);
    const dados = await acesso(a);
    const u = dados.usuarios.find((x) => x.usuario === 'ana');
    assert.equal('trocarSenha' in u, false);
    assert.equal(u.geracao, 1);
    assert.equal(JSON.stringify(dados).includes(SENHA_NOVA), false);
    // Liberada: navega e tem exatamente as permissões concedidas.
    await a.click('.nav-link[data-tab="produtos"]');
    assert.equal(await a.locator('#tab-produtos').isVisible(), true);
    assert.equal(await a.locator('#add-btn').isVisible(), true);
    assert.equal(await a.locator('#export-btn').isHidden(), true);
    await h.abrirConfiguracoes(a);
    const permissoes = await a.$$eval('#minhas-permissoes li', (els) =>
      Object.fromEntries(
        els.map((e) => [e.dataset.minhaPermissao, e.lastChild.textContent]),
      ),
    );
    assert.deepEqual(permissoes, {
      movimentar: 'Permitido',
      produto_editar: 'Permitido',
      produto_excluir: 'Não permitido',
      exportar: 'Não permitido',
      restaurar: 'Não permitido',
      gerenciar_usuarios: 'Não permitido',
    });
    // Sai e entra com a senha nova, sem o aviso.
    await h.sair(a);
    await h.entrar(a, 'ana', SENHA_NOVA);
    assert.equal(await a.locator('#perfil-troca-aviso').isHidden(), true);
    assert.equal(await a.locator('#tab-perfil').isHidden(), true);
  }));

test('LB3: sem diferença do padrão do perfil não grava permissões individuais', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [
      {
        ...ana,
        nivel: 'igual_ao_meu',
        permissoes: [
          'movimentar',
          'produto_editar',
          'produto_excluir',
          'exportar',
        ],
      },
      {
        nome: 'Bia Costa',
        usuario: 'bia',
        nivel: 'funcionario',
        perfil: 'operador',
        permissoes: ['movimentar'],
      },
    ]);
    await cartao(app.page, 'Bia Costa').waitFor();
    await aprovar(app.page, ana.nome, 'ana');
    await aprovar(app.page, 'Bia Costa', 'bia');
    const a = await acesso(app.page);
    const u = (n) => a.usuarios.find((x) => x.usuario === n);
    assert.equal(u('ana').perfil, 'gestor');
    assert.equal('permissoesIndividuais' in u('ana'), false);
    assert.equal(u('bia').perfil, 'operador');
    assert.equal('permissoesIndividuais' in u('bia'), false);
    assert.deepEqual(
      a.solicitacoes.map((s) => [s.situacao, s.concedidas]),
      [
        [
          'aprovado',
          ['movimentar', 'produto_editar', 'produto_excluir', 'exportar'],
        ],
        ['aprovado', ['movimentar']],
      ],
    );
  }));

test('LB4: ajustar e aprovar só retira permissões; as indisponíveis não são marcáveis', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await h.abrirConfiguracoes(g, 'minhas');
    await semearPedidos(app, [
      {
        ...ana,
        permissoes: ['movimentar', 'produto_editar', 'produto_excluir'],
      },
    ]);
    await cartao(app.page, ana.nome).waitFor();
    await abrirDecisao(app.page, ana.nome, 'ajustar');
    assert.equal(
      await h.texto(app.page, '#decisao-titulo'),
      'Ajustar e aprovar',
    );
    assert.equal(
      await h.texto(app.page, '#decisao-confirmar'),
      'Ajustar e aprovar',
    );
    assert.equal(await idFocado(app.page), 'decisao-perm-movimentar');
    assert.deepEqual(await marcadas(app.page), [
      'movimentar',
      'produto_editar',
      'produto_excluir',
    ]);
    for (const p of ['movimentar', 'produto_editar', 'produto_excluir'])
      assert.equal(
        await app.page.locator(`#decisao-perm-${p}`).isDisabled(),
        false,
        p,
      );
    for (const p of ['exportar', 'restaurar'])
      assert.equal(await notaDe(app.page, p), 'Indisponível — não foi pedida');
    assert.equal(
      await notaDe(app.page, 'gerenciar_usuarios'),
      'Indisponível — nunca pode ser concedida por pedido',
    );
    for (const p of ['exportar', 'restaurar', 'gerenciar_usuarios'])
      assert.equal(
        await app.page.locator(`#decisao-perm-${p}`).isDisabled(),
        true,
        p,
      );
    assert.equal(await notaDe(app.page, 'movimentar'), '');
    // Nenhuma retirada: usar Aprovar.
    await confirmarSenha(app.page);
    await app.page.waitForFunction(
      () =>
        document.getElementById('decisao-permissoes-erro').textContent ===
        'Nenhuma permissão foi retirada; use Aprovar.',
    );
    assert.equal(await idFocado(app.page), 'decisao-perm-movimentar');
    // Lista vazia é recusada.
    for (const p of ['movimentar', 'produto_editar', 'produto_excluir'])
      await app.page.uncheck(`#decisao-perm-${p}`);
    await app.page.click('#decisao-confirmar');
    await app.page.waitForFunction(
      () =>
        document.getElementById('decisao-permissoes-erro').textContent ===
        'Marque pelo menos uma permissão.',
    );
    assert.equal(
      await app.page.getAttribute('#decisao-perm-movimentar', 'aria-invalid'),
      'true',
    );
    // Forçando o DOM para conceder o que não foi pedido: a regra recusa.
    await app.page.evaluate(() => {
      const c = document.getElementById('decisao-perm-exportar');
      c.disabled = false;
      c.checked = true;
      document.getElementById('decisao-perm-movimentar').checked = true;
    });
    await app.page.click('#decisao-confirmar');
    await app.page.waitForFunction(
      () =>
        document.getElementById('decisao-permissoes-erro').textContent ===
        'No ajuste só é possível retirar permissões do pedido.',
    );
    let a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'pendente');
    assert.equal(a.usuarios.length, 2);
    // A lista foi refeita: o que não foi pedido voltou a ficar indisponível.
    assert.equal(
      await app.page.locator('#decisao-perm-exportar').isDisabled(),
      true,
    );
    assert.equal(
      await app.page.locator('#decisao-perm-exportar').isChecked(),
      false,
    );
    // Retira "Excluir produtos" e aprova.
    await app.page.check('#decisao-perm-produto_editar');
    await app.page.uncheck('#decisao-perm-produto_excluir');
    await confirmarSenha(app.page);
    await h.esperarToast(
      app.page,
      'Pedido ajustado e aprovado: usuário ana criado.',
    );
    await esperarFechado(app.page);
    a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'ajustado');
    assert.deepEqual(a.solicitacoes[0].concedidas, [
      'movimentar',
      'produto_editar',
    ]);
    assert.deepEqual(a.solicitacoes[0].permissoes, [
      'movimentar',
      'produto_editar',
      'produto_excluir',
    ]);
    assert.deepEqual(
      a.usuarios.find((u) => u.usuario === 'ana').permissoesIndividuais,
      ['movimentar', 'produto_editar'],
    );
    assert.equal(
      await h.texto(app.page, '#lib-ultimas .state-badge'),
      'Ajustado',
    );
    await g.waitForFunction(
      () =>
        document.querySelector('#minhas-solicitacoes .state-badge')
          ?.textContent === 'Ajustado',
    );
    const m = await detalhes(g, '#minhas-solicitacoes > li');
    assert.equal(m['Permissões pedidas'].includes('excluir produtos'), true);
    assert.equal(
      m['Permissões concedidas'],
      'registrar movimentação, cadastrar e editar produtos',
    );
  }));

test('LB5: gestor que perdeu permissões depois do pedido', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    // A gestora perde "Cadastrar e editar produtos" depois do pedido.
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['movimentar', 'exportar'],
    });
    // Aprovar mostra o aviso e concede só o que ela ainda tem: situação Ajustado.
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    assert.match(
      await h.texto(app.page, '#decisao-aviso'),
      /^O gestor perdeu permissões desde o pedido \(cadastrar e editar produtos\)\. O pedido ficará como Ajustado, sem elas\.$/,
    );
    assert.deepEqual(await marcadas(app.page), ['movimentar']);
    assert.equal(
      await notaDe(app.page, 'produto_editar'),
      'Indisponível — o gestor não tem esta permissão',
    );
    assert.equal(
      await app.page.locator('#decisao-perm-produto_editar').isDisabled(),
      true,
    );
    // Enquanto o diálogo está aberto o gestor perde a última permissão pedida:
    // nada é gravado e o diálogo fecha com o aviso.
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['exportar'],
    });
    await confirmarSenha(app.page);
    await h.esperarToast(
      app.page,
      'O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido.',
    );
    await esperarFechado(app.page);
    assert.equal((await acesso(app.page)).solicitacoes[0].situacao, 'pendente');
    // Com o diálogo fechado a aprovação nem abre.
    await h.limparToasts(app.page);
    await botao(app.page, ana.nome, 'aprovar').click();
    await h.esperarToast(
      app.page,
      'O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido.',
    );
    assert.equal(await dialogoAberto(app.page), false);
    // Volta uma das permissões pedidas e abre a aprovação; a permissão muda de novo
    // enquanto o diálogo está aberto: o administrador precisa confirmar de novo.
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['movimentar', 'produto_editar'],
    });
    await h.limparToasts(app.page);
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    assert.equal(await app.page.locator('#decisao-aviso').isHidden(), true);
    assert.deepEqual(await marcadas(app.page), [
      'movimentar',
      'produto_editar',
    ]);
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['movimentar'],
    });
    await confirmarSenha(app.page);
    await app.page.waitForFunction(
      () =>
        document.getElementById('decisao-permissoes-erro').textContent ===
        'As permissões do gestor mudaram. Confira o que será concedido e confirme de novo.',
    );
    assert.equal(await dialogoAberto(app.page), true);
    assert.deepEqual(await marcadas(app.page), ['movimentar']);
    assert.equal((await acesso(app.page)).solicitacoes[0].situacao, 'pendente');
    await app.page.click('#decisao-confirmar');
    await h.esperarToast(
      app.page,
      'Pedido ajustado e aprovado: usuário ana criado.',
    );
    const a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'ajustado');
    assert.deepEqual(a.solicitacoes[0].concedidas, ['movimentar']);
    assert.deepEqual(
      a.usuarios.find((u) => u.usuario === 'ana').permissoesIndividuais,
      ['movimentar'],
    );
  }));

test('LB6: recusar exige motivo e o gestor vê "Recusado" com o motivo', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await h.abrirConfiguracoes(g, 'minhas');
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    await abrirDecisao(app.page, ana.nome, 'recusar');
    assert.equal(await h.texto(app.page, '#decisao-titulo'), 'Recusar pedido');
    assert.equal(await idFocado(app.page), 'decisao-motivo');
    assert.equal(
      await app.page.locator('#decisao-bloco-senha').isHidden(),
      true,
    );
    assert.equal(
      await app.page.locator('#decisao-bloco-permissoes').isHidden(),
      true,
    );
    await app.page.click('#decisao-confirmar');
    assert.equal(
      await erroDe(app.page, 'decisao-motivo-erro'),
      'Informe o motivo da recusa.',
    );
    assert.equal(await idFocado(app.page), 'decisao-motivo');
    assert.equal(
      await app.page.getAttribute('#decisao-motivo', 'aria-invalid'),
      'true',
    );
    await app.page.fill('#decisao-motivo', '   ');
    await app.page.click('#decisao-confirmar');
    assert.equal(
      await erroDe(app.page, 'decisao-motivo-erro'),
      'Informe o motivo da recusa.',
    );
    assert.equal((await acesso(app.page)).solicitacoes[0].situacao, 'pendente');
    await app.page.fill('#decisao-motivo', ' Não há vaga neste turno. ');
    await app.page.click('#decisao-confirmar');
    await h.esperarToast(app.page, 'Pedido de Ana Souza recusado.');
    await esperarFechado(app.page);
    const a = await acesso(app.page);
    assert.equal(
      a.usuarios.some((u) => u.usuario === 'ana'),
      false,
    );
    const s = a.solicitacoes[0];
    assert.equal(s.situacao, 'recusado');
    assert.equal(s.motivoRecusa, 'Não há vaga neste turno.');
    assert.equal(s.decididaPor, 1);
    assert.match(s.decididaEm, ISO);
    assert.equal('concedidas' in s, false);
    assert.equal(
      await h.texto(app.page, '#lib-ultimas .state-badge'),
      'Recusado',
    );
    assert.match(
      await h.texto(app.page, '#lib-ultimas > li'),
      /Motivo: Não há vaga neste turno\./,
    );
    await g.waitForFunction(
      () =>
        document.querySelector('#minhas-solicitacoes .state-badge')
          ?.textContent === 'Recusado',
    );
    const m = await detalhes(g, '#minhas-solicitacoes > li');
    assert.equal(m['Motivo da recusa'], 'Não há vaga neste turno.');
    assert.equal('Permissões concedidas' in m, false);
  }));

test('LB7: pedido já decidido em outra aba não é decidido de novo', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await h.abrirConfiguracoes(b, 'liberacao');
    // A decide aprovar; enquanto o diálogo está aberto, B recusa.
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    await abrirDecisao(b, ana.nome, 'recusar');
    await b.fill('#decisao-motivo', 'Já resolvido por telefone.');
    await b.click('#decisao-confirmar');
    await h.esperarToast(b, 'Pedido de Ana Souza recusado.');
    await confirmarSenha(app.page);
    await h.esperarToast(app.page, 'Este pedido já foi decidido.');
    await esperarFechado(app.page);
    const a = await acesso(app.page);
    assert.equal(
      a.usuarios.some((u) => u.usuario === 'ana'),
      false,
    );
    assert.equal(a.solicitacoes.length, 1);
    assert.equal(a.solicitacoes[0].situacao, 'recusado');
    assert.equal(a.solicitacoes[0].motivoRecusa, 'Já resolvido por telefone.');
    // A fila da aba A já refletiu a decisão da aba B.
    assert.equal(await app.page.locator('#lib-fila > li').count(), 0);
    assert.equal(
      await h.texto(app.page, '#lib-ultimas .state-badge'),
      'Recusado',
    );
    // Foco devolvido a um lugar válido da aba.
    assert.equal(await idFocado(app.page), 'lib-titulo');
  }));

test('LB8: gestor desativado antes da decisão: só dá para recusar', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    await mudarUsuario(app, 'gabriela', { ativo: false });
    await confirmarSenha(app.page);
    await h.esperarToast(
      app.page,
      'O gestor que fez o pedido não está mais ativo; recuse o pedido.',
    );
    await esperarFechado(app.page);
    let a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'pendente');
    assert.equal(
      a.usuarios.some((u) => u.usuario === 'ana'),
      false,
    );
    // Aprovar e Ajustar e aprovar nem abrem; Recusar continua possível.
    for (const acao of ['aprovar', 'ajustar']) {
      await h.limparToasts(app.page);
      await botao(app.page, ana.nome, acao).click();
      await h.esperarToast(
        app.page,
        'O gestor que fez o pedido não está mais ativo; recuse o pedido.',
      );
      assert.equal(await dialogoAberto(app.page), false, acao);
    }
    await abrirDecisao(app.page, ana.nome, 'recusar');
    await app.page.fill('#decisao-motivo', 'O gestor foi desligado.');
    await app.page.click('#decisao-confirmar');
    await h.esperarToast(app.page, 'Pedido de Ana Souza recusado.');
    a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'recusado');
  }));

test('LB9: usuário criado por fora antes da decisão', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana]);
    await cartao(app.page, ana.nome).waitFor();
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    // Outra pessoa cria o usuário "ana" na aba Usuários e permissões.
    const b = await abaComo(app, 'admin', h.SENHA_ADMIN);
    await criarUsuario(b, { usuario: 'ana', senha: SENHA_INICIAL });
    await confirmarSenha(app.page);
    await h.esperarToast(app.page, 'Este usuário já existe; recuse o pedido.');
    await esperarFechado(app.page);
    const a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'pendente');
    assert.equal(a.usuarios.filter((u) => u.usuario === 'ana').length, 1);
    assert.equal(
      a.usuarios.find((u) => u.usuario === 'ana').perfil,
      'operador',
      'o usuário criado por fora não foi alterado',
    );
    await h.limparToasts(app.page);
    await botao(app.page, ana.nome, 'ajustar').click();
    await h.esperarToast(app.page, 'Este usuário já existe; recuse o pedido.');
    assert.equal(await dialogoAberto(app.page), false);
  }));

test('LB10: fila ordenada, contador, últimas decisões e quem não vê a aba', () =>
  comApp(async (app) => {
    const g = await comGestora(app);
    await criarUsuario(app.page, { usuario: 'oper1', senha: SENHA_GESTOR });
    await h.abrirConfiguracoes(app.page, 'liberacao');
    assert.equal(
      await h.texto(app.page, '#lib-vazio'),
      'Nenhum pedido pendente.',
    );
    assert.equal(await app.page.locator('#lib-ultimas-bloco').isHidden(), true);
    const decidido = (n, situacao, minuto) => ({
      nome: `Pessoa ${n}`,
      usuario: `pessoa${n}`,
      situacao,
      decididaPor: 1,
      decididaEm: `2026-11-19T11:${minuto}:00.000Z`,
      ...(situacao === 'recusado'
        ? { motivoRecusa: `Motivo ${n}` }
        : { concedidas: ['movimentar'] }),
    });
    await semearPedidos(app, [
      { nome: 'Carla Dias', usuario: 'carla' },
      { nome: 'Bruno Lima', usuario: 'bruno' },
      { nome: 'Davi Reis', usuario: 'davi' },
      decidido(1, 'aprovado', '01'),
      decidido(2, 'ajustado', '02'),
      decidido(3, 'recusado', '03'),
      decidido(4, 'aprovado', '04'),
      decidido(5, 'recusado', '05'),
      decidido(6, 'aprovado', '06'),
    ]);
    await cartao(app.page, 'Carla Dias').waitFor();
    // Mais antigos primeiro (ordem em que foram enviados).
    assert.deepEqual(await nomesNaFila(app.page), [
      'Carla Dias',
      'Bruno Lima',
      'Davi Reis',
    ]);
    assert.equal(await h.texto(app.page, '#cfg-contador-liberacao'), '3');
    assert.equal(
      await app.page.getAttribute('#cfg-aba-liberacao', 'aria-label'),
      'Liberação de acesso, 3 pedidos pendentes',
    );
    // Só as 5 decisões mais recentes, da mais nova para a mais antiga.
    assert.deepEqual(
      await app.page.$$eval('#lib-ultimas > li strong', (els) =>
        els.map((e) => e.textContent),
      ),
      ['Pessoa 6', 'Pessoa 5', 'Pessoa 4', 'Pessoa 3', 'Pessoa 2'],
    );
    assert.deepEqual(
      await app.page.$$eval('#lib-ultimas .state-badge', (els) =>
        els.map((e) => e.textContent),
      ),
      ['Aprovado', 'Recusado', 'Aprovado', 'Recusado', 'Ajustado'],
    );
    // Decidir um pedido atualiza o contador e a lista.
    await abrirDecisao(app.page, 'Bruno Lima', 'recusar');
    await app.page.fill('#decisao-motivo', 'Sem vaga.');
    await app.page.click('#decisao-confirmar');
    await h.esperarToast(app.page, 'Pedido de Bruno Lima recusado.');
    assert.equal(await h.texto(app.page, '#cfg-contador-liberacao'), '2');
    assert.deepEqual(await nomesNaFila(app.page), ['Carla Dias', 'Davi Reis']);
    assert.equal(
      await h.texto(app.page, '#lib-ultimas > li strong'),
      'Bruno Lima',
    );
    // Foco volta ao primeiro botão da fila (pedido de Carla Dias).
    assert.equal(
      await app.page.evaluate(
        () =>
          `${document.activeElement.closest('li').querySelector('strong').textContent}/${document.activeElement.dataset.liberacaoAcao}`,
      ),
      'Carla Dias/aprovar',
    );
    // Gestor e Operador não têm a aba, nem forçando o DOM.
    await h.abrirConfiguracoes(g);
    assert.equal(await g.locator('#cfg-aba-liberacao').isHidden(), true);
    const o = await abaComo(app, 'oper1', SENHA_GESTOR);
    await h.abrirConfiguracoes(o);
    assert.equal(await o.locator('#cfg-aba-liberacao').isHidden(), true);
    for (const p of [g, o]) {
      await p.evaluate(() => {
        document.getElementById('cfg-painel-liberacao').hidden = false;
        const li = document.createElement('li');
        li.dataset.solicitacaoId = '1';
        const b = document.createElement('button');
        b.dataset.liberacaoAcao = 'aprovar';
        li.append(b);
        document.getElementById('lib-fila').append(li);
        b.click();
      });
      await h.esperarToast(
        p,
        'Seu perfil não tem permissão para gerenciar usuários e permissões.',
      );
      assert.equal(await dialogoAberto(p), false);
    }
    assert.equal(
      (await acesso(app.page)).solicitacoes.filter(
        (s) => s.situacao === 'pendente',
      ).length,
      2,
    );
  }));

test('LB11: diálogo acessível: foco, Esc, Cancelar e foco de volta', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana, { nome: 'Bia Costa', usuario: 'bia' }]);
    await cartao(app.page, 'Bia Costa').waitFor();
    // Esc fecha, devolve o foco ao botão do mesmo cartão e limpa os campos.
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    await app.page.fill('#decisao-senha', SENHA_INICIAL);
    await app.page.keyboard.press('Escape');
    await esperarFechado(app.page);
    assert.equal(
      await app.page.evaluate(() => {
        const e = document.activeElement;
        return `${e.closest('li').dataset.solicitacaoId}/${e.dataset.liberacaoAcao}`;
      }),
      '1/aprovar',
    );
    assert.equal(
      await app.page.getAttribute(
        '#lib-fila > li:first-child [data-liberacao-acao="aprovar"]',
        'aria-label',
      ),
      'Aprovar o pedido de Ana Souza',
    );
    await abrirDecisao(app.page, ana.nome, 'aprovar');
    assert.equal(await app.page.inputValue('#decisao-senha'), '');
    // Cancelar também.
    await app.page.click('#decisao-dialog .dialog-actions .button.ghost');
    await esperarFechado(app.page);
    assert.equal(
      await app.page.evaluate(
        () => document.activeElement.closest('li').dataset.solicitacaoId,
      ),
      '1',
    );
    // Recusar: o botão Fechar (X) também devolve o foco.
    await abrirDecisao(app.page, 'Bia Costa', 'recusar');
    await app.page.click('#decisao-dialog .close-btn');
    await esperarFechado(app.page);
    assert.equal(
      await app.page.evaluate(
        () => document.activeElement.closest('li').dataset.solicitacaoId,
      ),
      '2',
    );
    assert.equal(
      await app.page.evaluate(
        () => document.activeElement.dataset.liberacaoAcao,
      ),
      'recusar',
    );
    // Dentro do diálogo o foco fica preso: Tab dá a volta sem sair dele.
    await abrirDecisao(app.page, 'Bia Costa', 'recusar');
    for (let i = 0; i < 6; i += 1) await app.page.keyboard.press('Tab');
    assert.equal(
      await app.page.evaluate(
        () => document.activeElement.closest('dialog')?.id,
      ),
      'decisao-dialog',
    );
  }));

test('LB12: a tela cabe em 390 px, com a fila e os três diálogos', () =>
  comApp(
    async (app) => {
      await comGestora(app);
      await semearPedidos(app, [
        {
          nome: 'Nome Muito Comprido Da Pessoa Nova',
          usuario: 'pessoa.com.usuario.longo',
          motivo: 'x'.repeat(200),
          permissoes: ['movimentar', 'produto_editar', 'produto_excluir'],
        },
      ]);
      await app.page.setViewportSize({ width: 390, height: 844 });
      await cartao(app.page, 'Nome Muito').waitFor();
      const cabe = () =>
        app.page.evaluate(() => document.documentElement.scrollWidth <= 390);
      assert.equal(await cabe(), true, 'fila');
      for (const acao of ['aprovar', 'ajustar', 'recusar']) {
        await abrirDecisao(app.page, 'Nome Muito', acao);
        assert.equal(await cabe(), true, `diálogo ${acao}`);
        const caixa = await app.page.$eval('#decisao-dialog', (e) => {
          const r = e.getBoundingClientRect();
          return [r.left, r.right, r.top, r.bottom];
        });
        assert.ok(caixa[0] >= 0 && caixa[1] <= 390, `${acao}: ${caixa}`);
        assert.ok(caixa[2] >= 0 && caixa[3] <= 844, `${acao}: ${caixa}`);
        await app.page.keyboard.press('Escape');
        await esperarFechado(app.page);
      }
      await h.abrirConfiguracoes(app.page, 'meu-perfil');
      await h.abrirConfiguracoes(app.page, 'liberacao');
      assert.equal(await cabe(), true, 'fila de novo');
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
const cores = (page, seletor) =>
  page.$$eval(seletor, (els) =>
    els.map((e) => {
      const s = getComputedStyle(e);
      return [e.textContent.trim().slice(0, 30), s.color, s.backgroundColor];
    }),
  );

test('LB13: temas claro e escuro com contraste AA na fila, no histórico e no diálogo', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [
      ana,
      {
        nome: 'Pessoa 1',
        usuario: 'pessoa1',
        situacao: 'aprovado',
        decididaPor: 1,
        decididaEm: '2026-11-19T11:01:00.000Z',
        concedidas: ['movimentar'],
      },
      {
        nome: 'Pessoa 2',
        usuario: 'pessoa2',
        situacao: 'ajustado',
        decididaPor: 1,
        decididaEm: '2026-11-19T11:02:00.000Z',
        concedidas: ['movimentar'],
      },
      {
        nome: 'Pessoa 3',
        usuario: 'pessoa3',
        situacao: 'recusado',
        decididaPor: 1,
        decididaEm: '2026-11-19T11:03:00.000Z',
        motivoRecusa: 'Não.',
      },
    ]);
    // A gestora perdeu uma permissão pedida: o aviso do diálogo aparece.
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['movimentar'],
    });
    for (const tema of ['claro', 'escuro']) {
      await h.abrirConfiguracoes(app.page, 'meu-perfil');
      await app.page.check(`#tema-${tema}`);
      await h.abrirConfiguracoes(app.page, 'liberacao');
      await cartao(app.page, ana.nome).waitFor();
      const selos = [
        ...(await cores(app.page, '#lib-fila .state-badge')),
        ...(await cores(app.page, '#lib-ultimas .state-badge')),
      ];
      assert.equal(selos.length, 4);
      for (const [rotulo, fg, bg] of selos)
        assert.ok(
          contraste(fg, bg) >= 4.5,
          `${tema} ${rotulo}: ${fg} em ${bg}`,
        );
      for (const botaoAcao of await cores(app.page, '#lib-fila .button'))
        assert.ok(
          contraste(botaoAcao[1], botaoAcao[2]) >= 4.5,
          `${tema} botão ${botaoAcao[0]}`,
        );
      await abrirDecisao(app.page, ana.nome, 'ajustar');
      for (const seletor of [
        '#decisao-aviso',
        '#decisao-resumo',
        '#decisao-titulo',
      ]) {
        const [[rotulo, fg, bg]] = await cores(app.page, seletor);
        const fundo =
          bg === 'rgba(0, 0, 0, 0)'
            ? await app.page.$eval(
                '#decisao-dialog',
                (e) => getComputedStyle(e).backgroundColor,
              )
            : bg;
        assert.ok(contraste(fg, fundo) >= 4.5, `${tema} ${seletor} ${rotulo}`);
      }
      const dialogo = await app.page.$eval(
        '#decisao-dialog',
        (e) => getComputedStyle(e).backgroundColor,
      );
      const campo = await app.page.$eval(
        '#decisao-senha',
        (e) => getComputedStyle(e).backgroundColor,
      );
      if (tema === 'escuro') {
        assert.notEqual(
          dialogo,
          'rgb(255, 255, 255)',
          'no tema escuro o diálogo não pode ter fundo branco',
        );
        assert.notEqual(
          campo,
          'rgb(255, 255, 255)',
          'no tema escuro o campo de senha não pode ter fundo branco',
        );
      }
      await app.page.keyboard.press('Escape');
      await esperarFechado(app.page);
      await abrirDecisao(app.page, ana.nome, 'recusar');
      const [[, fg, bg]] = await cores(app.page, '#decisao-motivo');
      assert.ok(contraste(fg, bg) >= 4.5, `${tema} campo Motivo da recusa`);
      if (tema === 'escuro')
        assert.notEqual(bg, 'rgb(255, 255, 255)', 'textarea no tema escuro');
      await app.page.keyboard.press('Escape');
      await esperarFechado(app.page);
    }
  }));

test('LB14: com a senha inicial por trocar, nada além de Meu perfil, nem forçando o DOM', () =>
  comApp(async (app) => {
    await criarUsuario(app.page, {
      usuario: 'gabriela',
      nome: 'Gabriela Lima',
      perfil: 'gestor',
      senha: SENHA_GESTOR,
    });
    await mudarUsuario(app, 'gabriela', { trocarSenha: true });
    const g = await abaComo(app, 'gabriela', SENHA_GESTOR);
    assert.equal(await g.locator('#perfil-troca-aviso').isVisible(), true);
    await g.click('#cfg-aba-solicitar');
    await h.esperarToast(g, AVISO_TROCAR);
    assert.equal(await g.locator('#cfg-painel-solicitar').isHidden(), true);
    assert.equal(await g.locator('#cfg-painel-meu-perfil').isVisible(), true);
    // Forçando o DOM: o envio do pedido é recusado e nada é gravado.
    await h.limparToasts(g);
    await g.evaluate(() => {
      document.getElementById('cfg-painel-solicitar').hidden = false;
      document.getElementById('sol-nome').value = 'Ana Souza';
      document.getElementById('sol-usuario').value = 'ana';
      document.getElementById('sol-motivo').value = 'Teste';
      document.getElementById('sol-nivel-igual_ao_meu').checked = true;
      document.getElementById('sol-form').requestSubmit();
    });
    await h.esperarToast(g, AVISO_TROCAR);
    assert.equal((await acesso(g)).solicitacoes.length, 0);
    // Ações com permissão também são recusadas (produtos, movimentações).
    await h.limparToasts(g);
    await g.evaluate(() => document.getElementById('move-btn').click());
    await h.esperarToast(g, AVISO_TROCAR);
    assert.equal(await g.locator('#movement-dialog[open]').count(), 0);
  }));

// Deixa a derivação da senha esperando até window.__liberar() (determinístico).
function atrasarDerivacao(page) {
  return page.evaluate(() => {
    window.__deriveOriginal ??= crypto.subtle.deriveBits.bind(crypto.subtle);
    const original = window.__deriveOriginal;
    window.__liberar = null;
    crypto.subtle.deriveBits = (...args) =>
      new Promise((resolve, reject) => {
        window.__liberar = () => original(...args).then(resolve, reject);
      });
  });
}

test('LB15: Cancelar, Fechar e Esc não fecham o diálogo durante a derivação da senha, e nada é gravado se ele fechar', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [
      { ...ana, permissoes: ['movimentar', 'produto_editar'] },
      { nome: 'Bia Costa', usuario: 'bia' },
    ]);
    await cartao(app.page, 'Bia Costa').waitFor();
    await atrasarDerivacao(app.page);
    for (const [nome, acao, usuario] of [
      [ana.nome, 'ajustar', 'ana'],
      ['Bia Costa', 'aprovar', 'bia'],
    ]) {
      await abrirDecisao(app.page, nome, acao);
      if (acao === 'ajustar')
        await app.page.uncheck('#decisao-perm-movimentar');
      await confirmarSenha(app.page);
      await app.page.waitForFunction(() => window.__liberar !== null);
      // Fechar e Cancelar ficam desabilitados; mesmo forçando, o diálogo não fecha.
      for (const b of await app.page
        .locator('#decisao-dialog [data-close]')
        .all()) {
        assert.equal(await b.isDisabled(), true);
        await b.evaluate((e) => {
          e.disabled = false;
          e.click();
        });
      }
      await app.page.keyboard.press('Escape');
      assert.equal(await dialogoAberto(app.page), true, 'segue aberto');
      // Se o diálogo fechar mesmo assim, ao terminar a derivação nada é gravado.
      await app.page.evaluate(() => {
        document.getElementById('decisao-dialog').close();
        window.__liberar();
        window.__liberar = null;
      });
      await app.page.waitForFunction(
        () => !document.getElementById('decisao-confirmar').disabled,
      );
      const a = await acesso(app.page);
      assert.equal(
        a.usuarios.some((u) => u.usuario === usuario),
        false,
      );
      assert.equal(
        a.solicitacoes.every((s) => s.situacao === 'pendente'),
        true,
      );
      await atrasarDerivacao(app.page);
    }
  }));

test('LB16: o foco continua no mesmo botão quando a fila é redesenhada por outra aba', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [ana, { nome: 'Bia Costa', usuario: 'bia' }]);
    await cartao(app.page, 'Bia Costa').waitFor();
    await botao(app.page, 'Bia Costa', 'ajustar').focus();
    await semearPedidos(app, [{ nome: 'Carla Dias', usuario: 'carla' }]);
    await cartao(app.page, 'Carla Dias').waitFor();
    const focoEm = () =>
      app.page.evaluate(() => {
        const e = document.activeElement;
        return `${e.closest('li')?.querySelector('strong')?.textContent}/${e.dataset.liberacaoAcao}`;
      });
    assert.equal(await focoEm(), 'Bia Costa/ajustar');
    // O pedido com o foco some (decidido em outra aba): o foco vai ao primeiro botão da fila.
    await noArmazenamento(app, ([k]) => {
      const a = JSON.parse(localStorage.getItem(k));
      a.solicitacoes = a.solicitacoes.filter((s) => s.usuario !== 'bia');
      localStorage.setItem(k, JSON.stringify(a));
    });
    await app.page.waitForFunction(
      () => document.querySelectorAll('#lib-fila > li').length === 2,
    );
    assert.equal(await focoEm(), 'Ana Souza/aprovar');
  }));

test('LB17: ajustar com o gestor que perdeu permissões pede nova confirmação', () =>
  comApp(async (app) => {
    await comGestora(app);
    await semearPedidos(app, [
      {
        ...ana,
        permissoes: ['movimentar', 'produto_editar', 'produto_excluir'],
      },
    ]);
    await cartao(app.page, ana.nome).waitFor();
    await abrirDecisao(app.page, ana.nome, 'ajustar');
    await app.page.uncheck('#decisao-perm-movimentar');
    // O gestor perde "Excluir produtos" com o diálogo aberto.
    await mudarUsuario(app, 'gabriela', {
      permissoesIndividuais: ['movimentar', 'produto_editar', 'exportar'],
    });
    await confirmarSenha(app.page);
    await app.page.waitForFunction(
      () =>
        document.getElementById('decisao-permissoes-erro').textContent ===
        'As permissões do gestor mudaram. Confira o que será concedido e confirme de novo.',
    );
    assert.equal(await dialogoAberto(app.page), true);
    assert.deepEqual(await marcadas(app.page), ['produto_editar']);
    assert.equal(
      await notaDe(app.page, 'produto_excluir'),
      'Indisponível — o gestor não tem esta permissão',
    );
    assert.equal(await app.page.locator('#decisao-aviso').isVisible(), true);
    assert.equal((await acesso(app.page)).solicitacoes[0].situacao, 'pendente');
    await app.page.click('#decisao-confirmar');
    await h.esperarToast(
      app.page,
      'Pedido ajustado e aprovado: usuário ana criado.',
    );
    const a = await acesso(app.page);
    assert.equal(a.solicitacoes[0].situacao, 'ajustado');
    assert.deepEqual(a.solicitacoes[0].concedidas, ['produto_editar']);
  }));
