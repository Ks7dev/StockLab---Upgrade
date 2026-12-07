// Aula 5: permissões por integrante e solicitações de acesso (regras puras).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  PERMISSOES,
  PERMISSOES_PADRAO,
  NIVEIS_SOLICITACAO,
  SITUACOES_SOLICITACAO,
  permissoesDoUsuario,
  permissoesPersonalizadas,
  validarPermissoesIndividuais,
  permissoesDoNivel,
  validarSolicitacao,
  resumoSolicitacao,
  decidirSolicitacao,
  usuarioDaSolicitacao,
  solicitacaoDecidida,
  validarDadosAcesso,
} = require('../../regras.js');

const config = {
  gestor: [...PERMISSOES_PADRAO.gestor],
  operador: [...PERMISSOES_PADRAO.operador],
};
const admin = { id: 1, usuario: 'admin', perfil: 'administrador', ativo: true };
const gestora = {
  id: 2,
  usuario: 'gabriela',
  nome: 'Gabriela',
  perfil: 'gestor',
  ativo: true,
};
const gestoraLimitada = {
  ...gestora,
  permissoesIndividuais: ['produto_editar', 'exportar'],
};
const usuarios = [admin, gestora];

const pedidoBase = {
  nome: 'Ana Souza',
  usuario: ' Ana.Souza ',
  motivo: 'Vai cuidar do recebimento.',
  nivel: 'gestor_personalizado',
  permissoes: ['produto_editar', 'movimentar'],
};
const ctx = { gestor: gestora, usuarios, solicitacoes: [], permissoes: config };

function pedidoPendente(extra = {}) {
  const r = validarSolicitacao(pedidoBase, ctx);
  assert.equal(r.ok, true);
  return { ...r.solicitacao, ...extra };
}

test('SO1: constantes dos níveis e situações', () => {
  assert.deepStrictEqual(NIVEIS_SOLICITACAO, [
    'igual_ao_meu',
    'gestor_personalizado',
    'funcionario',
  ]);
  assert.deepStrictEqual(SITUACOES_SOLICITACAO, [
    'pendente',
    'aprovado',
    'ajustado',
    'recusado',
  ]);
  assert.ok(Object.isFrozen(NIVEIS_SOLICITACAO));
});

test('SO2: permissoesDoUsuario usa as individuais e falha fechada', () => {
  assert.deepStrictEqual(permissoesDoUsuario(admin, config), [...PERMISSOES]);
  assert.deepStrictEqual(
    permissoesDoUsuario(gestora, config),
    PERMISSOES_PADRAO.gestor,
  );
  // ordem de PERMISSOES, ids desconhecidos e gerenciar_usuarios descartados
  assert.deepStrictEqual(
    permissoesDoUsuario(
      {
        ...gestora,
        permissoesIndividuais: [
          'exportar',
          'xyz',
          'gerenciar_usuarios',
          'movimentar',
        ],
      },
      config,
    ),
    ['movimentar', 'exportar'],
  );
  assert.deepStrictEqual(
    permissoesDoUsuario({ ...gestora, ativo: false }, config),
    [],
  );
  assert.deepStrictEqual(
    permissoesDoUsuario({ ...gestora, perfil: 'chefe' }, config),
    [],
  );
  assert.deepStrictEqual(permissoesDoUsuario(null, config), []);
});

test('SO3: permissoesPersonalizadas aponta o que difere do perfil', () => {
  assert.deepStrictEqual(permissoesPersonalizadas(gestora, config), {
    personalizado: false,
    adicionadas: [],
    removidas: [],
  });
  assert.deepStrictEqual(
    permissoesPersonalizadas(
      {
        id: 3,
        perfil: 'operador',
        ativo: true,
        permissoesIndividuais: ['movimentar', 'exportar'],
      },
      config,
    ),
    { personalizado: true, adicionadas: ['exportar'], removidas: [] },
  );
  assert.deepStrictEqual(permissoesPersonalizadas(gestoraLimitada, config), {
    personalizado: true,
    adicionadas: [],
    removidas: ['movimentar', 'produto_excluir'],
  });
  // lista individual igual ao padrão não é "personalizada"
  assert.equal(
    permissoesPersonalizadas(
      { ...gestora, permissoesIndividuais: [...PERMISSOES_PADRAO.gestor] },
      config,
    ).personalizado,
    false,
  );
  assert.equal(
    permissoesPersonalizadas({ ...admin, permissoesIndividuais: [] }, config)
      .personalizado,
    false,
  );
});

test('SO4: validarPermissoesIndividuais', () => {
  assert.deepStrictEqual(
    validarPermissoesIndividuais(gestora, ['exportar', 'movimentar']),
    { ok: true, permissoes: ['movimentar', 'exportar'] },
  );
  assert.deepStrictEqual(validarPermissoesIndividuais(gestora, []), {
    ok: true,
    permissoes: [],
  });
  assert.equal(
    validarPermissoesIndividuais(admin, []).erro,
    'As permissões do administrador são fixas.',
  );
  assert.equal(
    validarPermissoesIndividuais(gestora, ['gerenciar_usuarios']).erro,
    'Permissões inválidas.',
  );
  assert.equal(
    validarPermissoesIndividuais(gestora, 'movimentar').erro,
    'Permissões inválidas.',
  );
  assert.equal(
    validarPermissoesIndividuais({ perfil: 'x' }, []).erro,
    'Usuário inválido.',
  );
});

test('SO5: permissoesDoNivel nunca passa do que o gestor tem', () => {
  assert.deepStrictEqual(
    permissoesDoNivel('igual_ao_meu', gestora, { permissoes: config }),
    {
      ok: true,
      perfil: 'gestor',
      permissoes: PERMISSOES_PADRAO.gestor,
    },
  );
  assert.deepStrictEqual(
    permissoesDoNivel('funcionario', gestora, { permissoes: config }),
    {
      ok: true,
      perfil: 'operador',
      permissoes: ['movimentar'],
    },
  );
  // gestor sem "movimentar": o nível Funcionário também fica sem
  assert.deepStrictEqual(
    permissoesDoNivel('funcionario', gestoraLimitada, { permissoes: config })
      .permissoes,
    [],
  );
  assert.deepStrictEqual(
    permissoesDoNivel('igual_ao_meu', gestoraLimitada, { permissoes: config })
      .permissoes,
    ['produto_editar', 'exportar'],
  );
  assert.equal(
    permissoesDoNivel('gestor_personalizado', gestoraLimitada, {
      permissoes: config,
      escolhidas: ['movimentar'],
    }).erro,
    'Você não tem esta permissão.',
  );
  assert.equal(
    permissoesDoNivel('gestor_personalizado', gestora, {
      permissoes: config,
      escolhidas: ['gerenciar_usuarios'],
    }).erro,
    'Gerenciar usuários e permissões não pode ser pedida.',
  );
  assert.equal(
    permissoesDoNivel('gestor_personalizado', gestora, {
      permissoes: config,
      escolhidas: [],
    }).erro,
    'Marque pelo menos uma permissão.',
  );
  assert.equal(
    permissoesDoNivel('dono', gestora, { permissoes: config }).campo,
    'nivel',
  );
  // mesmo um administrador não repassa gerenciar_usuarios pelo nível "igual ao meu"
  assert.ok(
    !permissoesDoNivel('igual_ao_meu', admin, {
      permissoes: config,
    }).permissoes.includes('gerenciar_usuarios'),
  );
});

test('SO6: validarSolicitacao monta o pedido pendente', () => {
  assert.deepStrictEqual(validarSolicitacao(pedidoBase, ctx), {
    ok: true,
    solicitacao: {
      gestorId: 2,
      nome: 'Ana Souza',
      usuario: 'ana.souza',
      motivo: 'Vai cuidar do recebimento.',
      nivel: 'gestor_personalizado',
      perfil: 'gestor',
      permissoes: ['movimentar', 'produto_editar'],
      situacao: 'pendente',
    },
  });
});

test('SO7: validarSolicitacao recusa na ordem dos campos', () => {
  const erro = (dados, c = ctx) => {
    const r = validarSolicitacao(dados, c);
    assert.equal(r.ok, false);
    return `${r.campo}: ${r.erro}`;
  };
  assert.equal(
    erro(pedidoBase, { ...ctx, gestor: admin }),
    'gestor: Só um gestor ativo pode solicitar acesso.',
  );
  assert.equal(
    erro(pedidoBase, { ...ctx, gestor: { ...gestora, ativo: false } }),
    'gestor: Só um gestor ativo pode solicitar acesso.',
  );
  assert.equal(
    erro({ ...pedidoBase, nome: '  ' }),
    'nome: Informe o nome de exibição.',
  );
  assert.match(
    erro({ ...pedidoBase, usuario: 'a' }),
    /^usuario: O usuário deve ter/,
  );
  assert.equal(
    erro({ ...pedidoBase, usuario: 'GABRIELA' }),
    'usuario: Este usuário já existe.',
  );
  assert.equal(
    erro(pedidoBase, {
      ...ctx,
      solicitacoes: [{ usuario: 'ana.souza', situacao: 'pendente' }],
    }),
    'usuario: Já existe um pedido pendente para este usuário.',
  );
  // pedido recusado antes não bloqueia um novo
  assert.equal(
    validarSolicitacao(pedidoBase, {
      ...ctx,
      solicitacoes: [{ usuario: 'ana.souza', situacao: 'recusado' }],
    }).ok,
    true,
  );
  assert.equal(
    erro({ ...pedidoBase, motivo: '' }),
    'motivo: Informe o motivo.',
  );
  assert.equal(
    erro({ ...pedidoBase, motivo: 'x'.repeat(201) }),
    'motivo: O motivo pode ter no máximo 200 caracteres.',
  );
  assert.equal(
    erro({ ...pedidoBase, motivo: 'a\u0007b' }),
    'motivo: O motivo não pode ter caracteres de controle.',
  );
  assert.equal(
    erro({ ...pedidoBase, nivel: undefined }),
    'nivel: Escolha o nível de acesso.',
  );
  assert.equal(
    erro({ ...pedidoBase, permissoes: ['restaurar'] }),
    'permissoes: Você não tem esta permissão.',
  );
  assert.equal(validarSolicitacao(null, null).campo, 'gestor');
});

test('SO8: resumoSolicitacao', () => {
  assert.equal(
    resumoSolicitacao('Gabriela', pedidoPendente()),
    'Gabriela pede acesso de Gestor personalizado para Ana Souza: registrar movimentação, cadastrar e editar produtos.',
  );
  assert.equal(
    resumoSolicitacao('Gabriela', {
      nome: 'Bia',
      nivel: 'funcionario',
      permissoes: [],
    }),
    'Gabriela pede acesso de Funcionário para Bia: só consulta.',
  );
});

test('SO9: decidirSolicitacao aprova e limita ao que o gestor tem hoje', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  assert.deepStrictEqual(
    decidirSolicitacao(pedidoPendente(), { acao: 'aprovar' }, c),
    {
      ok: true,
      situacao: 'aprovado',
      perfil: 'gestor',
      permissoes: ['movimentar', 'produto_editar'],
    },
  );
  // a gestora perdeu "movimentar" depois do pedido: a aprovação vira ajuste
  assert.deepStrictEqual(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, gestor: gestoraLimitada },
    ),
    {
      ok: true,
      situacao: 'ajustado',
      perfil: 'gestor',
      permissoes: ['produto_editar'],
    },
  );
});

test('SO10: decidirSolicitacao ajusta só retirando permissões', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  assert.deepStrictEqual(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'ajustar', permissoes: ['produto_editar'] },
      c,
    ),
    {
      ok: true,
      situacao: 'ajustado',
      perfil: 'gestor',
      permissoes: ['produto_editar'],
    },
  );
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'ajustar', permissoes: ['exportar'] },
      c,
    ).erro,
    'No ajuste só é possível retirar permissões do pedido.',
  );
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'ajustar', permissoes: ['produto_editar', 'movimentar'] },
      c,
    ).erro,
    'Nenhuma permissão foi retirada; use Aprovar.',
  );
});

test('SO10b: decidirSolicitacao não ajusta para zero permissões', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  assert.deepStrictEqual(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'ajustar', permissoes: [] },
      c,
    ),
    {
      ok: false,
      campo: 'permissoes',
      erro: 'Marque pelo menos uma permissão.',
    },
  );
});

test('SO11: decidirSolicitacao recusa com motivo e protege os casos-limite', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  assert.deepStrictEqual(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'recusar', motivo: ' Sem vaga. ' },
      c,
    ),
    {
      ok: true,
      situacao: 'recusado',
      perfil: 'gestor',
      permissoes: [],
      motivoRecusa: 'Sem vaga.',
    },
  );
  assert.equal(
    decidirSolicitacao(pedidoPendente(), { acao: 'recusar' }, c).erro,
    'Informe o motivo da recusa.',
  );
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, admin: gestora },
    ).campo,
    'admin',
  );
  assert.equal(
    decidirSolicitacao(
      pedidoPendente({ situacao: 'aprovado' }),
      { acao: 'aprovar' },
      c,
    ).erro,
    'Este pedido já foi decidido.',
  );
  assert.equal(
    decidirSolicitacao(pedidoPendente(), { acao: 'apagar' }, c).campo,
    'acao',
  );
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, gestor: { ...gestora, ativo: false } },
    ).campo,
    'gestor',
  );
  // gestor de outro pedido não serve de teto
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, gestor: { ...gestora, id: 9 } },
    ).campo,
    'gestor',
  );
  // o usuário foi criado por outro caminho enquanto o pedido esperava
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, usuarios: [...usuarios, { usuario: 'ana.souza' }] },
    ).erro,
    'Este usuário já existe; recuse o pedido.',
  );
  // recusar continua possível mesmo com o gestor inativo
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'recusar', motivo: 'Gestor saiu.' },
      { ...c, gestor: null },
    ).situacao,
    'recusado',
  );
});

test('SO12: decidirSolicitacao não aprova quando o gestor perdeu tudo o que foi pedido', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  const semNada = { ...gestora, permissoesIndividuais: ['exportar'] };
  for (const acao of ['aprovar', 'ajustar']) {
    assert.deepStrictEqual(
      decidirSolicitacao(
        pedidoPendente(),
        { acao, permissoes: ['produto_editar'] },
        { ...c, gestor: semNada },
      ),
      {
        ok: false,
        campo: 'permissoes',
        erro: 'O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido.',
      },
      acao,
    );
  }
  // recusar continua possível
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'recusar', motivo: 'Mudou o plano.' },
      { ...c, gestor: semNada },
    ).situacao,
    'recusado',
  );
  // pedido que já nasceu sem permissões (só consulta) continua aprovável
  const soConsulta = pedidoPendente({ permissoes: [] });
  assert.deepStrictEqual(
    decidirSolicitacao(soConsulta, { acao: 'aprovar' }, c).permissoes,
    [],
  );
  // ajustar não pode incluir o que o gestor perdeu nem o que nunca foi pedido
  const perdeu = { ...gestora, permissoesIndividuais: ['produto_editar'] };
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'ajustar', permissoes: ['movimentar'] },
      { ...c, gestor: perdeu },
    ).erro,
    'No ajuste só é possível retirar permissões do pedido.',
  );
  // administrador inativo não decide
  assert.equal(
    decidirSolicitacao(
      pedidoPendente(),
      { acao: 'aprovar' },
      { ...c, admin: { ...admin, ativo: false } },
    ).campo,
    'admin',
  );
});

test('SO13: usuarioDaSolicitacao grava permissoesIndividuais só quando diferem do perfil', () => {
  const c = { admin, gestor: gestora, usuarios, permissoes: config };
  // 2 permissões concedidas, o padrão do gestor tem 3: personalizada
  const d = decidirSolicitacao(pedidoPendente(), { acao: 'aprovar' }, c);
  assert.deepStrictEqual(usuarioDaSolicitacao(pedidoPendente(), d, config), {
    usuario: 'ana.souza',
    nome: 'Ana Souza',
    perfil: 'gestor',
    ativo: true,
    geracao: 0,
    trocarSenha: true,
    permissoesIndividuais: ['movimentar', 'produto_editar'],
  });
  // igual ao padrão do perfil: sem permissoesIndividuais
  const padrao = {
    situacao: 'aprovado',
    perfil: 'gestor',
    permissoes: [...PERMISSOES_PADRAO.gestor].reverse(),
  };
  const u = usuarioDaSolicitacao(pedidoPendente(), padrao, config);
  assert.equal('permissoesIndividuais' in u, false);
  assert.deepStrictEqual(
    permissoesDoUsuario(u, config),
    PERMISSOES_PADRAO.gestor,
  );
  // só consulta: lista vazia gravada (diferente do padrão do operador)
  const vazio = { situacao: 'aprovado', perfil: 'operador', permissoes: [] };
  const o = usuarioDaSolicitacao(pedidoPendente(), vazio, config);
  assert.deepStrictEqual(o.permissoesIndividuais, []);
  assert.deepStrictEqual(permissoesDoUsuario(o, config), []);
  // não altera a entrada
  assert.equal(pedidoPendente().usuario, ' Ana.Souza '.trim().toLowerCase());
});

test('SO14: solicitacaoDecidida monta o histórico sem alterar o pedido', () => {
  const original = {
    ...pedidoPendente(),
    id: 7,
    criadaEm: '2026-12-05T10:00:00.000Z',
  };
  const copia = JSON.stringify(original);
  const quando = '2026-12-06T09:30:00.000Z';
  const aprovado = solicitacaoDecidida(
    original,
    { situacao: 'ajustado', perfil: 'gestor', permissoes: ['produto_editar'] },
    1,
    quando,
  );
  assert.equal(JSON.stringify(original), copia);
  assert.equal(aprovado.situacao, 'ajustado');
  assert.equal(aprovado.decididaPor, 1);
  assert.equal(aprovado.decididaEm, quando);
  assert.deepStrictEqual(aprovado.concedidas, ['produto_editar']);
  assert.equal('motivoRecusa' in aprovado, false);
  assert.deepStrictEqual(aprovado.permissoes, original.permissoes);
  const recusado = solicitacaoDecidida(
    original,
    {
      situacao: 'recusado',
      perfil: 'gestor',
      permissoes: [],
      motivoRecusa: 'Não.',
    },
    1,
    quando,
  );
  assert.equal(recusado.motivoRecusa, 'Não.');
  assert.equal('concedidas' in recusado, false);
  // o resultado é aceito pela validação dos dados gravados
  const dados = {
    versao: 2,
    usuarios: [
      {
        id: 1,
        usuario: 'admin',
        nome: 'Administrador',
        perfil: 'administrador',
        ativo: true,
        geracao: 0,
        salt: '0'.repeat(32),
        hash: 'a'.repeat(64),
        iteracoes: 600000,
      },
      {
        id: 2,
        usuario: 'gabriela',
        nome: 'Gabriela',
        perfil: 'gestor',
        ativo: true,
        geracao: 0,
        salt: '0'.repeat(32),
        hash: 'a'.repeat(64),
        iteracoes: 600000,
      },
    ],
    permissoes: config,
    solicitacoes: [aprovado],
    proximoIdUsuario: 3,
    proximoIdSolicitacao: 8,
  };
  assert.equal(validarDadosAcesso(dados).ok, true);
  dados.solicitacoes = [recusado];
  assert.equal(validarDadosAcesso(dados).ok, true);
});
