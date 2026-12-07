// Dados de acesso na versão 2 (permissões individuais e solicitações) e migração da versão 1.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  PERMISSOES_PADRAO,
  validarDadosAcesso,
  migrarDadosAcesso,
  validarAlteracaoUsuario,
  permissoesDoUsuario,
  temPermissao,
} = require('../../regras.js');

const cred = {
  salt: '0123456789abcdef0123456789abcdef',
  hash: 'a'.repeat(64),
  iteracoes: 600000,
};
const usr = (over = {}) => ({
  id: 1,
  usuario: 'admin',
  nome: 'Administrador',
  perfil: 'administrador',
  ativo: true,
  geracao: 0,
  ...cred,
  ...over,
});
const matriz = () => ({
  gestor: [...PERMISSOES_PADRAO.gestor],
  operador: [...PERMISSOES_PADRAO.operador],
});
const v1 = () => ({
  versao: 1,
  usuarios: [
    usr(),
    usr({ id: 2, usuario: 'gabriela', nome: 'Gabriela', perfil: 'gestor' }),
    usr({
      id: 5,
      usuario: 'ana',
      nome: 'Ana Souza',
      perfil: 'operador',
      geracao: 3,
      hash: 'b'.repeat(64),
      iteracoes: 650000,
    }),
  ],
  permissoes: { gestor: ['movimentar', 'exportar'], operador: ['movimentar'] },
  proximoIdUsuario: 6,
});
const pedido = (over = {}) => ({
  id: 1,
  gestorId: 2,
  nome: 'Bruno Lima',
  usuario: 'bruno',
  motivo: 'Vai cuidar do recebimento.',
  nivel: 'gestor_personalizado',
  perfil: 'gestor',
  permissoes: ['movimentar', 'produto_editar'],
  situacao: 'pendente',
  criadaEm: '2026-12-05T10:00:00.000Z',
  ...over,
});
const v2 = () => ({
  versao: 2,
  usuarios: v1().usuarios,
  permissoes: matriz(),
  solicitacoes: [],
  proximoIdUsuario: 6,
  proximoIdSolicitacao: 1,
});

test('DA1: migrarDadosAcesso converte a versão 1 para a 2 sem perder nada', () => {
  const antigo = v1();
  const r = migrarDadosAcesso(antigo);
  assert.equal(r.ok, true);
  assert.equal(r.migrado, true);
  assert.equal(r.dados.versao, 2);
  assert.deepStrictEqual(r.dados.usuarios, antigo.usuarios);
  assert.deepStrictEqual(r.dados.permissoes, antigo.permissoes);
  assert.deepStrictEqual(r.dados.solicitacoes, []);
  assert.equal(r.dados.proximoIdUsuario, 6);
  assert.equal(r.dados.proximoIdSolicitacao, 1);
  for (const u of r.dados.usuarios)
    assert.equal('permissoesIndividuais' in u, false);
  // O resultado é uma versão 2 válida.
  assert.deepStrictEqual(validarDadosAcesso(r.dados).dados, r.dados);
});

test('DA2: a migração não altera a entrada e mantém o contador mínimo', () => {
  const antigo = v1();
  delete antigo.proximoIdUsuario;
  const copia = structuredClone(antigo);
  const r = migrarDadosAcesso(antigo);
  assert.deepStrictEqual(antigo, copia);
  assert.equal(r.dados.proximoIdUsuario, 6);
  assert.notEqual(r.dados.usuarios, antigo.usuarios);
});

test('DA3: versão 1 inválida continua inválida', () => {
  const casos = [
    (d) => ((d.usuarios = []), d),
    (d) => ((d.usuarios[1].hash = 'zz'), d),
    (d) => ((d.permissoes = { gestor: ['voar'], operador: [] }), d),
    (d) => ((d.usuarios[0].ativo = false), d),
  ];
  for (const montar of casos) {
    const r = migrarDadosAcesso(montar(v1()));
    assert.equal(r.ok, false);
    assert.equal(typeof r.erro, 'string');
  }
});

test('DA4: migrarDadosAcesso aceita a versão 2 sem marcar migração e recusa o resto', () => {
  const r = migrarDadosAcesso(v2());
  assert.equal(r.ok, true);
  assert.equal(r.migrado, false);
  for (const x of [null, 'x', [], {}, { versao: 3 }, { versao: 0 }]) {
    assert.equal(migrarDadosAcesso(x).ok, false);
  }
});

test('DA5: validarDadosAcesso exige a versão 2 e a lista de solicitações', () => {
  assert.equal(validarDadosAcesso(v1()).ok, false);
  const semLista = v2();
  delete semLista.solicitacoes;
  assert.deepStrictEqual(validarDadosAcesso(semLista), {
    ok: false,
    erro: 'Lista de solicitações inválida.',
  });
  const texto = v2();
  texto.solicitacoes = 'x';
  assert.equal(validarDadosAcesso(texto).ok, false);
});

test('DA6: permissoesIndividuais só para Gestor e Operador, só ids configuráveis, sem repetição', () => {
  const com = (indice, valor) => {
    const d = v2();
    d.usuarios[indice].permissoesIndividuais = valor;
    return d;
  };
  const ok = validarDadosAcesso(com(1, ['exportar', 'movimentar']));
  assert.equal(ok.ok, true);
  // Ordem canônica de PERMISSOES.
  assert.deepStrictEqual(ok.dados.usuarios[1].permissoesIndividuais, [
    'movimentar',
    'exportar',
  ]);
  assert.deepStrictEqual(
    validarDadosAcesso(com(2, [])).dados.usuarios[2].permissoesIndividuais,
    [],
  );
  for (const [i, v] of [
    [0, ['movimentar']],
    [1, ['gerenciar_usuarios']],
    [1, ['voar']],
    [1, 'movimentar'],
    [1, ['movimentar', 'movimentar']],
    [1, null],
  ]) {
    assert.equal(validarDadosAcesso(com(i, v)).ok, false, JSON.stringify(v));
  }
});

test('DA7: solicitações válidas ficam normalizadas e os contadores sobem', () => {
  const d = v2();
  d.solicitacoes = [
    pedido({ id: 3 }),
    pedido({
      id: 4,
      usuario: 'carla',
      nome: 'Carla',
      situacao: 'aprovado',
      decididaPor: 1,
      decididaEm: '2026-12-06T09:00:00.000Z',
      concedidas: ['movimentar', 'produto_editar'],
      extra: 'cai fora',
    }),
    pedido({
      id: 5,
      usuario: 'dario',
      nome: 'Dario',
      situacao: 'recusado',
      decididaPor: 1,
      decididaEm: '2026-12-06T09:00:00.000Z',
      motivoRecusa: 'Não há vaga.',
    }),
  ];
  d.proximoIdSolicitacao = 2;
  const r = validarDadosAcesso(d);
  assert.equal(r.ok, true);
  assert.equal(r.dados.proximoIdSolicitacao, 6);
  assert.equal('extra' in r.dados.solicitacoes[1], false);
  assert.notEqual(r.dados.solicitacoes[0], d.solicitacoes[0]);
  assert.notEqual(
    r.dados.solicitacoes[0].permissoes,
    d.solicitacoes[0].permissoes,
  );
  assert.deepStrictEqual(r.dados.solicitacoes[2].motivoRecusa, 'Não há vaga.');
});

test('DA8: solicitações inválidas fazem o acesso ser recusado', () => {
  const decidido = {
    situacao: 'aprovado',
    decididaPor: 1,
    decididaEm: '2026-12-06T09:00:00.000Z',
    concedidas: ['movimentar'],
  };
  const casos = [
    ['id repetido', [pedido(), pedido({ usuario: 'outro' })]],
    ['id 0', [pedido({ id: 0 })]],
    ['gestorId texto', [pedido({ gestorId: '2' })]],
    ['usuario maiúsculo', [pedido({ usuario: 'Bruno' })]],
    ['nome vazio', [pedido({ nome: '' })]],
    ['motivo vazio', [pedido({ motivo: '' })]],
    ['motivo com espaço nas pontas', [pedido({ motivo: ' x ' })]],
    ['motivo longo', [pedido({ motivo: 'a'.repeat(201) })]],
    ['nivel inválido', [pedido({ nivel: 'tudo' })]],
    ['perfil administrador', [pedido({ perfil: 'administrador' })]],
    ['permissão gerenciar', [pedido({ permissoes: ['gerenciar_usuarios'] })]],
    ['situação inválida', [pedido({ situacao: 'x' })]],
    ['data inválida', [pedido({ criadaEm: 'ontem' })]],
    ['data ausente', [pedido({ criadaEm: undefined })]],
    ['decidido sem decisor', [pedido({ ...decidido, decididaPor: undefined })]],
    ['decidido sem data', [pedido({ ...decidido, decididaEm: 'x' })]],
    ['aprovado sem concedidas', [pedido({ ...decidido, concedidas: 'x' })]],
    [
      'recusado sem motivo',
      [
        pedido({
          situacao: 'recusado',
          decididaPor: 1,
          decididaEm: '2026-12-06T09:00:00.000Z',
        }),
      ],
    ],
    ['dois pendentes do mesmo usuário', [pedido({ id: 1 }), pedido({ id: 2 })]],
    ['pedido não é objeto', ['x']],
  ];
  for (const [nome, lista] of casos) {
    const d = v2();
    d.solicitacoes = lista;
    const r = validarDadosAcesso(d);
    assert.equal(r.ok, false, nome);
    assert.equal(r.erro, 'Lista de solicitações inválida.', nome);
  }
  // Pedido recusado antigo não impede um novo pendente do mesmo usuário.
  const d = v2();
  d.solicitacoes = [
    pedido({
      id: 1,
      situacao: 'recusado',
      decididaPor: 1,
      decididaEm: '2026-12-06T09:00:00.000Z',
      motivoRecusa: 'Agora não.',
    }),
    pedido({ id: 2 }),
  ];
  assert.equal(validarDadosAcesso(d).ok, true);
});

test('DA9: as permissões efetivas vêm de permissoesDoUsuario (individuais ou do perfil)', () => {
  const config = matriz();
  const gestor = { id: 2, perfil: 'gestor', ativo: true };
  assert.deepStrictEqual(
    permissoesDoUsuario(gestor, config),
    PERMISSOES_PADRAO.gestor,
  );
  const limitado = { ...gestor, permissoesIndividuais: ['exportar'] };
  assert.deepStrictEqual(permissoesDoUsuario(limitado, config), ['exportar']);
  // temPermissao segue a mesma regra, inclusive para as individuais.
  assert.equal(temPermissao(limitado, 'exportar', config), true);
  assert.equal(temPermissao(limitado, 'movimentar', config), false);
  assert.equal(
    temPermissao({ ...limitado, ativo: false }, 'exportar', config),
    false,
  );
  const maisQueOPerfil = {
    id: 3,
    perfil: 'operador',
    ativo: true,
    permissoesIndividuais: ['movimentar', 'exportar'],
  };
  assert.equal(temPermissao(maisQueOPerfil, 'exportar', config), true);
  // Mudar a matriz do perfil não muda quem tem permissões individuais.
  assert.deepStrictEqual(
    permissoesDoUsuario(limitado, { gestor: [], operador: [] }),
    ['exportar'],
  );
});

test('DA10: mudar o perfil apaga as permissões individuais; mudar só a situação mantém', () => {
  const usuarios = [
    usr(),
    usr({
      id: 2,
      usuario: 'gabriela',
      nome: 'Gabriela',
      perfil: 'gestor',
      permissoesIndividuais: ['exportar'],
    }),
  ];
  const trocou = validarAlteracaoUsuario(usuarios, 2, { perfil: 'operador' });
  assert.equal(trocou.ok, true);
  assert.equal('permissoesIndividuais' in trocou.usuario, false);
  const mesmo = validarAlteracaoUsuario(usuarios, 2, { perfil: 'gestor' });
  assert.deepStrictEqual(mesmo.usuario.permissoesIndividuais, ['exportar']);
  const inativo = validarAlteracaoUsuario(usuarios, 2, { ativo: false });
  assert.deepStrictEqual(inativo.usuario.permissoesIndividuais, ['exportar']);
  // A entrada não muda.
  assert.deepStrictEqual(usuarios[1].permissoesIndividuais, ['exportar']);
  // O resultado continua gravável.
  const lista = usuarios.map((u) => (u.id === 2 ? trocou.usuario : u));
  assert.equal(validarDadosAcesso({ ...v2(), usuarios: lista }).ok, true);
});

test('DA11: trocarSenha é opcional, booleana e só true é guardada', () => {
  const com = (valor) => {
    const d = v2();
    d.usuarios[1].trocarSenha = valor;
    return d;
  };
  assert.equal(
    validarDadosAcesso(com(true)).dados.usuarios[1].trocarSenha,
    true,
  );
  assert.equal(
    'trocarSenha' in validarDadosAcesso(com(false)).dados.usuarios[1],
    false,
  );
  assert.equal(
    'trocarSenha' in validarDadosAcesso(v2()).dados.usuarios[1],
    false,
  );
  for (const v of ['sim', 1, null])
    assert.equal(validarDadosAcesso(com(v)).ok, false, String(v));
  // sobrevive a uma segunda validação
  const d = validarDadosAcesso(com(true)).dados;
  assert.deepStrictEqual(validarDadosAcesso(d).dados, d);
});
