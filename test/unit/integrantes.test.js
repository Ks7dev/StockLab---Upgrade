// Aula 5, tela 3: regras puras de Permissões por integrante (cartão 30, parte 4).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  PERMISSOES_PADRAO,
  aplicarPermissoesIndividuais,
  filtrarUsuarios,
  permissoesDoUsuario,
} = require('../../regras.js');

const config = {
  gestor: [...PERMISSOES_PADRAO.gestor],
  operador: [...PERMISSOES_PADRAO.operador],
};
const admin = {
  id: 1,
  usuario: 'admin',
  nome: 'Admin',
  perfil: 'administrador',
  ativo: true,
};
const gestor = {
  id: 2,
  usuario: 'gabriela',
  nome: 'Gabriela Ávila',
  perfil: 'gestor',
  ativo: true,
};
const operador = {
  id: 3,
  usuario: 'joao.silva',
  nome: 'João da Silva',
  perfil: 'operador',
  ativo: false,
};

test('IN1: aplicarPermissoesIndividuais grava só o que difere do padrão', () => {
  const r = aplicarPermissoesIndividuais(
    gestor,
    ['exportar', 'movimentar'],
    config,
  );
  assert.equal(r.ok, true);
  assert.equal(r.personalizado, true);
  assert.deepStrictEqual(r.usuario.permissoesIndividuais, [
    'movimentar',
    'exportar',
  ]);
  assert.deepStrictEqual(permissoesDoUsuario(r.usuario, config), [
    'movimentar',
    'exportar',
  ]);
  // a entrada não é alterada
  assert.equal('permissoesIndividuais' in gestor, false);
  // lista vazia também é uma personalização (a pessoa não pode nada)
  const vazia = aplicarPermissoesIndividuais(gestor, [], config);
  assert.equal(vazia.personalizado, true);
  assert.deepStrictEqual(vazia.usuario.permissoesIndividuais, []);
});

test('IN2: igual ao padrão do perfil apaga o campo, em qualquer ordem', () => {
  const personalizado = { ...gestor, permissoesIndividuais: ['movimentar'] };
  const r = aplicarPermissoesIndividuais(
    personalizado,
    [...PERMISSOES_PADRAO.gestor].reverse(),
    config,
  );
  assert.equal(r.ok, true);
  assert.equal(r.personalizado, false);
  assert.equal('permissoesIndividuais' in r.usuario, false);
  assert.deepStrictEqual(personalizado.permissoesIndividuais, ['movimentar']);
  // o padrão vem da configuração gravada, não de PERMISSOES_PADRAO
  const outra = { gestor: ['movimentar'], operador: [] };
  assert.equal(
    aplicarPermissoesIndividuais(gestor, ['movimentar'], outra).personalizado,
    false,
  );
  assert.equal(
    aplicarPermissoesIndividuais(gestor, ['movimentar'], config).personalizado,
    true,
  );
});

test('IN3: administrador fixo, permissão não configurável e entrada inválida', () => {
  const fixa = aplicarPermissoesIndividuais(admin, ['movimentar'], config);
  assert.deepStrictEqual(fixa, {
    ok: false,
    campo: 'permissoes',
    erro: 'As permissões do administrador são fixas.',
  });
  for (const lista of [
    ['gerenciar_usuarios'],
    ['voar'],
    'movimentar',
    null,
    undefined,
  ])
    assert.deepStrictEqual(
      aplicarPermissoesIndividuais(gestor, lista, config),
      {
        ok: false,
        campo: 'permissoes',
        erro: 'Permissões inválidas.',
      },
    );
  assert.equal(aplicarPermissoesIndividuais(null, [], config).ok, false);
});

test('IN4: filtrarUsuarios busca por nome ou usuário, sem acento nem maiúsculas', () => {
  const todos = [admin, gestor, operador];
  const ids = (f) => filtrarUsuarios(todos, f).map((u) => u.id);
  assert.deepStrictEqual(ids({}), [1, 2, 3]);
  assert.deepStrictEqual(ids({ busca: 'joao' }), [3]);
  assert.deepStrictEqual(ids({ busca: 'JOÃO' }), [3]);
  assert.deepStrictEqual(ids({ busca: 'avila' }), [2]);
  assert.deepStrictEqual(ids({ busca: '  ÁVILA ' }), [2]);
  assert.deepStrictEqual(ids({ busca: 'silva' }), [3]);
  assert.deepStrictEqual(ids({ busca: 'gabriela' }), [2]);
  assert.deepStrictEqual(ids({ busca: 'zzz' }), []);
  assert.deepStrictEqual(ids({ perfil: 'gestor' }), [2]);
  assert.deepStrictEqual(ids({ perfil: 'operador', busca: 'a' }), [3]);
  assert.deepStrictEqual(ids({ perfil: 'gestor', busca: 'joao' }), []);
  // perfil desconhecido não casa com ninguém; entradas inválidas não quebram
  assert.deepStrictEqual(ids({ perfil: 'dono' }), []);
  assert.deepStrictEqual(filtrarUsuarios(null, {}), []);
  assert.deepStrictEqual(filtrarUsuarios([null, gestor, 3], undefined), [
    gestor,
  ]);
  const copia = [...todos];
  filtrarUsuarios(todos, { busca: 'a' });
  assert.deepStrictEqual(todos, copia);
});
