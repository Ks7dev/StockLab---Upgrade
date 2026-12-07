const { test } = require('node:test');
const assert = require('node:assert/strict');
const regras = require('../../regras.js');

const {
  aplicarMovimentacao,
  calcularValorEmEstoque,
  validarPreco,
  contarMovimentacoes,
  migrarV14paraV15,
  validarDadosV15,
  produtoDaMovimentacao,
  aplicarAjuste,
  PERFIS,
  ROTULOS_PERFIL,
  PERMISSOES,
  PERMISSOES_CONFIGURAVEIS,
  ROTULOS_PERMISSAO,
  PERMISSOES_PADRAO,
  normalizarUsuario,
  validarNomeExibicao,
  validarNovoUsuario,
  validarSenha,
  permissoesDoPerfil,
  temPermissao,
  validarAlteracaoUsuario,
  validarPermissoes,
  validarDadosAcesso,
  atrasoLogin,
  totaisDoPainel,
  ultimasMovimentacoes,
  normalizarTexto,
  filtrarProdutos,
  montarCsvProdutos,
  gerarCsv,
  formatarDecimalBR,
  nomeArquivoCsv,
  montarCsvMovimentacoes,
  validarCamposProduto,
  CATEGORIAS,
  validarProduto,
  skusDuplicados,
  obterSituacao,
  produtosEmAlertaComMinimo,
  ESTOQUE_MINIMO_PADRAO,
} = regras;

const mouse = (stock) => ({
  id: 2,
  name: 'Mouse sem fio Pro',
  sku: 'ACE-202',
  category: 'Acessórios',
  price: 89.9,
  stock,
});
const webcam = () => ({
  id: 8,
  name: 'Webcam Full HD',
  sku: 'INF-108',
  category: 'Informática',
  price: 249,
  stock: 0,
});

const erroQuantidade = (estoque) => ({
  ok: false,
  estoque,
  campo: 'quantidade',
  erro: 'Informe uma quantidade inteira maior que zero.',
});

test('U1 (T1.1): saída de 2 com saldo 3 resulta em saldo 1', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(3), 'saida', 2), {
    ok: true,
    estoque: 1,
  });
});

test('U2 (T1.2): entrada de 5 com saldo 1 resulta em saldo 6', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(1), 'entrada', 5), {
    ok: true,
    estoque: 6,
  });
});

test('U3 (T1.3): saída de 7 com saldo 6 é recusada com mensagem específica', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(6), 'saida', 7), {
    ok: false,
    estoque: 6,
    campo: 'quantidade',
    erro: 'Saída de 7 un. maior que o saldo atual (6 un.) de Mouse sem fio Pro.',
  });
});

test('U4 (T1.4): saída de 6 com saldo 6 é aceita e zera o saldo (limite)', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(6), 'saida', 6), {
    ok: true,
    estoque: 0,
  });
});

for (const [id, quantidade] of [
  ['U5', 0],
  ['U6', -1],
  ['U7', 1.5],
]) {
  for (const tipo of ['saida', 'entrada']) {
    test(`${id} (T1.5): ${tipo} com quantidade ${quantidade} é recusada`, () => {
      assert.deepStrictEqual(
        aplicarMovimentacao(mouse(3), tipo, quantidade),
        erroQuantidade(3),
      );
    });
  }
}

for (const quantidade of [NaN, Infinity, -Infinity]) {
  test(`U8: quantidade ${quantidade} é recusada`, () => {
    assert.deepStrictEqual(
      aplicarMovimentacao(mouse(3), 'entrada', quantidade),
      erroQuantidade(3),
    );
  });
}

for (const quantidade of ['2', '', null, undefined]) {
  test(`U9: quantidade não numérica (${JSON.stringify(quantidade)}) é recusada`, () => {
    assert.deepStrictEqual(
      aplicarMovimentacao(mouse(3), 'entrada', quantidade),
      erroQuantidade(3),
    );
  });
}

test('U10: quantidade inteira não segura (2 ** 53) é recusada', () => {
  assert.deepStrictEqual(
    aplicarMovimentacao(mouse(3), 'entrada', 2 ** 53),
    erroQuantidade(3),
  );
});

test('U11 (T1.6): entrada de 3 em produto sem estoque resulta em saldo 3', () => {
  assert.deepStrictEqual(aplicarMovimentacao(webcam(), 'entrada', 3), {
    ok: true,
    estoque: 3,
  });
});

test('U12: saída de 1 em produto sem estoque é recusada', () => {
  assert.deepStrictEqual(aplicarMovimentacao(webcam(), 'saida', 1), {
    ok: false,
    estoque: 0,
    campo: 'quantidade',
    erro: 'Saída de 1 un. maior que o saldo atual (0 un.) de Webcam Full HD.',
  });
});

for (const tipo of ['transferencia', '', 'Saida', 'SAIDA', undefined]) {
  test(`U13: tipo inválido (${JSON.stringify(tipo)}) é recusado`, () => {
    assert.deepStrictEqual(aplicarMovimentacao(mouse(3), tipo, 1), {
      ok: false,
      estoque: 3,
      campo: 'tipo',
      erro: 'Escolha o tipo de operação: entrada ou saída.',
    });
  });
}

const produtosInvalidos = [
  ['null', null],
  ['undefined', undefined],
  ['{}', {}],
  ['stock negativo', { name: 'X', stock: -1 }],
  ['stock decimal', { name: 'X', stock: 1.5 }],
  ['stock string', { name: 'X', stock: '3' }],
  ['sem name', { stock: 3 }],
];
for (const [rotulo, produto] of produtosInvalidos) {
  test(`U14: produto inválido (${rotulo}) é recusado`, () => {
    assert.deepStrictEqual(aplicarMovimentacao(produto, 'saida', 1), {
      ok: false,
      estoque: null,
      campo: 'produto',
      erro: 'Selecione um produto válido.',
    });
  });
}

test('U15: produto inválido tem precedência sobre tipo e quantidade', () => {
  assert.deepStrictEqual(aplicarMovimentacao(null, 'x', 0), {
    ok: false,
    estoque: null,
    campo: 'produto',
    erro: 'Selecione um produto válido.',
  });
});

test('U16: tipo inválido tem precedência sobre quantidade', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(3), 'x', 0), {
    ok: false,
    estoque: 3,
    campo: 'tipo',
    erro: 'Escolha o tipo de operação: entrada ou saída.',
  });
});

test('U17: não muta o produto (congelado) em nenhuma chamada', () => {
  const produto = Object.freeze(mouse(3));
  for (const [tipo, quantidade] of [
    ['saida', 2],
    ['entrada', 2],
    ['saida', 9],
  ]) {
    assert.doesNotThrow(() => aplicarMovimentacao(produto, tipo, quantidade));
    assert.deepStrictEqual(produto, mouse(3));
  }
});

test('U18: retorno de sucesso tem somente as chaves ok e estoque', () => {
  const r = aplicarMovimentacao(mouse(3), 'saida', 1);
  assert.deepStrictEqual(Object.keys(r), ['ok', 'estoque']);
});

test('U19: nome do produto entra cru na mensagem (sem escape)', () => {
  const r = aplicarMovimentacao({ name: '<b>X</b>', stock: 0 }, 'saida', 1);
  assert.equal(
    r.erro,
    'Saída de 1 un. maior que o saldo atual (0 un.) de <b>X</b>.',
  );
});

test('U20: API exporta as funções e constantes (nesta ordem) e o objeto é congelado', () => {
  const antigas = [
    'aplicarMovimentacao',
    'calcularValorEmEstoque',
    'validarPreco',
    'contarMovimentacoes',
    'migrarV14paraV15',
    'validarDadosV15',
    'produtoDaMovimentacao',
  ];
  const funcoesNovas = [
    'normalizarUsuario',
    'validarNomeExibicao',
    'validarNovoUsuario',
    'validarSenha',
    'permissoesDoPerfil',
    'temPermissao',
    'validarAlteracaoUsuario',
    'validarPermissoes',
    'validarDadosAcesso',
    'migrarDadosAcesso',
    'atrasoLogin',
  ];
  const painel = [
    'totaisDoPainel',
    'ultimasMovimentacoes',
    'normalizarTexto',
    'filtrarProdutos',
    'montarCsvProdutos',
    'validarCamposProduto',
  ];
  const produto = ['validarProduto', 'skusDuplicados'];
  const csv = [
    'gerarCsv',
    'formatarDecimalBR',
    'nomeArquivoCsv',
    'montarCsvMovimentacoes',
  ];
  const ajuste = [
    'MOTIVO_AJUSTE_MINIMO',
    'MOTIVO_AJUSTE_MAXIMO',
    'aplicarAjuste',
    'previaAjuste',
    'rotuloTipoMovimentacao',
  ];
  const estoqueMinimo = [
    'calcularConsumoMedioDiario',
    'calcularEstoqueMinimo',
    'obterSituacao',
    'produtosEmAlertaComMinimo',
  ];
  const constantesEstoqueMinimo = [
    'ESTOQUE_MINIMO_PADRAO',
    'JANELA_CONSUMO_DIAS',
    'PRAZO_REPOSICAO_PADRAO',
    'PRAZO_REPOSICAO_MAXIMO',
    'DIAS_SEGURANCA_PADRAO',
    'HISTORICO_MINIMO_DIAS',
  ];
  const constantesSolicitacao = [
    'NIVEIS_SOLICITACAO',
    'ROTULOS_NIVEL',
    'SITUACOES_SOLICITACAO',
    'MOTIVO_SOLICITACAO_MAXIMO',
  ];
  const solicitacoes = [
    'permissoesDoUsuario',
    'permissoesPersonalizadas',
    'validarPermissoesIndividuais',
    'aplicarPermissoesIndividuais',
    'filtrarUsuarios',
    'permissoesDoNivel',
    'validarSolicitacao',
    'resumoSolicitacao',
    'decidirSolicitacao',
    'usuarioDaSolicitacao',
    'solicitacaoDecidida',
  ];
  const nomes = [
    ...antigas,
    'PERFIS',
    'ROTULOS_PERFIL',
    'PERMISSOES',
    'PERMISSOES_CONFIGURAVEIS',
    'ROTULOS_PERMISSAO',
    'PERMISSOES_PADRAO',
    ...funcoesNovas,
    ...painel,
    'CATEGORIAS',
    ...produto,
    ...csv,
    ...ajuste,
    ...constantesEstoqueMinimo,
    ...estoqueMinimo,
    ...constantesSolicitacao,
    ...solicitacoes,
  ];
  for (const nome of [
    ...antigas,
    ...funcoesNovas,
    ...painel,
    ...produto,
    ...csv,
    'aplicarAjuste',
    'previaAjuste',
    'rotuloTipoMovimentacao',
    ...estoqueMinimo,
    ...solicitacoes,
  ]) {
    assert.equal(typeof regras[nome], 'function', nome);
  }
  for (const nome of [
    'PERFIS',
    'PERMISSOES',
    'PERMISSOES_CONFIGURAVEIS',
    'CATEGORIAS',
  ]) {
    assert.ok(Array.isArray(regras[nome]), nome);
  }
  assert.equal(nomes.length, 67);
  assert.deepStrictEqual(Object.keys(regras), nomes);
  assert.equal(regras.ESTOQUE_MINIMO_PADRAO, 5);
  assert.equal(regras.LIMITE_ESTOQUE_BAIXO, undefined);
  assert.ok(Object.isFrozen(regras));
});

test('U21 (revisão de segurança): entrada que ultrapassa o maior inteiro seguro é recusada', () => {
  const produto = mouse(Number.MAX_SAFE_INTEGER);
  const r = aplicarMovimentacao(produto, 'entrada', 1);
  assert.equal(r.ok, false);
  assert.equal(r.campo, 'quantidade');
  assert.equal(r.estoque, Number.MAX_SAFE_INTEGER);
  assert.equal(
    r.erro,
    `Entrada de 1 un. ultrapassa o saldo máximo permitido (${Number.MAX_SAFE_INTEGER} un.) de Mouse sem fio Pro.`,
  );
  assert.equal(produto.stock, Number.MAX_SAFE_INTEGER);
});

test('U22 (revisão de segurança): entrada que chega exatamente ao limite é aceita', () => {
  assert.deepStrictEqual(
    aplicarMovimentacao(mouse(Number.MAX_SAFE_INTEGER - 5), 'entrada', 5),
    { ok: true, estoque: Number.MAX_SAFE_INTEGER },
  );
});

test('U23 (revisão de segurança): duas entradas gigantes não corrompem o saldo', () => {
  const primeira = aplicarMovimentacao(
    mouse(0),
    'entrada',
    Number.MAX_SAFE_INTEGER,
  );
  assert.equal(primeira.ok, true);
  const segunda = aplicarMovimentacao(
    mouse(primeira.estoque),
    'entrada',
    Number.MAX_SAFE_INTEGER,
  );
  assert.equal(segunda.ok, false);
  assert.equal(segunda.estoque, Number.MAX_SAFE_INTEGER);
});

test('U24 (revisão de segurança): saldo acima do inteiro seguro (dado adulterado) é produto inválido', () => {
  assert.deepStrictEqual(aplicarMovimentacao(mouse(2 ** 60), 'saida', 1), {
    ok: false,
    estoque: null,
    campo: 'produto',
    erro: 'Selecione um produto válido.',
  });
});

// ---- calcularValorEmEstoque (issue #2) ----

const assertMonetario = (r) => {
  assert.equal(typeof r, 'number');
  assert.ok(Number.isFinite(r), `não finito: ${r}`);
  assert.ok(r >= 0 && !Object.is(r, -0), `negativo/-0: ${r}`);
  assert.equal(Number(r.toFixed(2)), r, `mais de 2 casas: ${r}`);
};

const exemplo = () => [
  { id: 1, name: 'Notebook Slim 14', price: 2899.9, stock: 7 },
  { id: 2, name: 'Mouse sem fio Pro', price: 89.9, stock: 3 },
  { id: 3, name: 'Teclado compacto', price: 159.9, stock: 12 },
  { id: 4, name: 'Caderno executivo A5', price: 27.5, stock: 4 },
  { id: 5, name: 'Monitor LED 24', price: 829, stock: 2 },
  { id: 6, name: 'Caneta gel azul', price: 7.9, stock: 28 },
  { id: 7, name: 'Hub USB-C', price: 119, stock: 5 },
  { id: 8, name: 'Webcam Full HD', price: 249, stock: 0 },
];
const valido = () => ({ price: 10, stock: 3 });

test('V1 (T2.1): dados de exemplo valem R$ 25.072,00 (preço × quantidade)', () => {
  const r = calcularValorEmEstoque(exemplo());
  assertMonetario(r);
  assert.equal(r, 25072);
});

test('V2 (T2.4): lista vazia vale 0 (e não -0)', () => {
  const r = calcularValorEmEstoque([]);
  assertMonetario(r);
  assert.equal(r, 0);
  assert.ok(Object.is(r, 0));
});

test('V3: entrada que não é array vale 0 e não lança', () => {
  const entradas = [
    undefined,
    null,
    {},
    'abc',
    42,
    { length: 1, 0: { price: 1, stock: 1 } },
  ];
  for (const e of entradas) {
    const r = calcularValorEmEstoque(e);
    assertMonetario(r);
    assert.equal(r, 0, `entrada: ${String(e)}`);
  }
});

test('V4: 0.1 + 0.2 vale 0.3 (sem erro de ponto flutuante)', () => {
  const r = calcularValorEmEstoque([
    { price: 0.1, stock: 1 },
    { price: 0.2, stock: 1 },
  ]);
  assertMonetario(r);
  assert.equal(r, 0.3);
});

test('V5: produtos que dariam erro em float valem o valor exato', () => {
  const casos = [
    [{ price: 89.9, stock: 3 }, 269.7],
    [{ price: 159.9, stock: 12 }, 1918.8],
    [{ price: 7.9, stock: 28 }, 221.2],
    [{ price: 7.9, stock: 12 }, 94.8],
  ];
  for (const [produto, esperado] of casos) {
    const r = calcularValorEmEstoque([produto]);
    assertMonetario(r);
    assert.equal(r, esperado, JSON.stringify(produto));
  }
});

test('V6 (T2.2/T2.3): o valor acompanha o saldo (saída e entrada)', () => {
  const comMouse1 = exemplo();
  comMouse1[1].stock = 1;
  const saida = calcularValorEmEstoque(comMouse1);
  assertMonetario(saida);
  assert.equal(saida, 24892.2);
  const comCaneta40 = exemplo();
  comCaneta40[5].stock = 40;
  const entrada = calcularValorEmEstoque(comCaneta40);
  assertMonetario(entrada);
  assert.equal(entrada, 25166.8);
});

test('V7: saldo zero ou preço zero contribuem 0 (nunca -0)', () => {
  const listas = [
    [{ price: 249, stock: 0 }],
    [{ price: 0, stock: 5 }],
    [{ price: -0, stock: 5 }],
  ];
  for (const lista of listas) {
    const r = calcularValorEmEstoque(lista);
    assertMonetario(r);
    assert.equal(r, 0);
    assert.ok(Object.is(r, 0));
  }
});

test('V8: preço inválido é ignorado e não afeta os demais itens', () => {
  const invalidos = [
    NaN,
    Infinity,
    -Infinity,
    -0.01,
    -10,
    '89.9',
    '',
    null,
    undefined,
    true,
    {},
    [],
  ];
  for (const p of invalidos) {
    const r = calcularValorEmEstoque([{ price: p, stock: 2 }, valido()]);
    assertMonetario(r);
    assert.equal(r, 30, `price: ${String(p)}`);
  }
});

test('V9: saldo inválido é ignorado e não afeta os demais itens', () => {
  const invalidos = [-1, 1.5, NaN, Infinity, '3', null, undefined, 2 ** 53];
  for (const s of invalidos) {
    const r = calcularValorEmEstoque([{ price: 10, stock: s }, valido()]);
    assertMonetario(r);
    assert.equal(r, 30, `stock: ${String(s)}`);
  }
});

test('V10: itens que não são objeto e posições vazias são ignorados', () => {
  const r = calcularValorEmEstoque([null, undefined, 42, 'x', [], valido()]);
  assertMonetario(r);
  assert.equal(r, 30);
  const esparso = [];
  esparso[1] = valido();
  const r2 = calcularValorEmEstoque(esparso);
  assertMonetario(r2);
  assert.equal(r2, 30);
});

test('V11: preço absurdo (centavos fora do inteiro seguro) é ignorado', () => {
  const r = calcularValorEmEstoque([{ price: 1e300, stock: 1 }, valido()]);
  assertMonetario(r);
  assert.equal(r, 30);
});

test('V12: exato no limite de Number.MAX_SAFE_INTEGER centavos', () => {
  const r = calcularValorEmEstoque([
    { price: 0.01, stock: Number.MAX_SAFE_INTEGER },
  ]);
  assertMonetario(r);
  assert.equal(r, 90071992547409.91);
});

test('V13: acima do limite seguro o resultado é finito e positivo (aproximado)', () => {
  const r = calcularValorEmEstoque([
    { price: 2899.9, stock: Number.MAX_SAFE_INTEGER },
    { price: 2899.9, stock: Number.MAX_SAFE_INTEGER },
  ]);
  assert.ok(Number.isFinite(r) && r > 0);
});

test('V14: listas grandes não acumulam erro de ponto flutuante', () => {
  const a = calcularValorEmEstoque(
    Array.from({ length: 10000 }, () => ({ price: 0.1, stock: 3 })),
  );
  assertMonetario(a);
  assert.equal(a, 3000);
  const b = calcularValorEmEstoque(
    Array.from({ length: 100000 }, () => ({ price: 89.9, stock: 3 })),
  );
  assertMonetario(b);
  assert.equal(b, 26970000);
});

test('V15: preço com 3 casas (fora do domínio) é arredondado em centavos', () => {
  const r = calcularValorEmEstoque([{ price: 0.125, stock: 4 }]);
  assertMonetario(r);
  assert.equal(r, 0.52);
});

test('V16: não muta a entrada (congelada) e é determinística', () => {
  const entrada = exemplo();
  entrada.forEach((p) => Object.freeze(p));
  Object.freeze(entrada);
  const copia = structuredClone(entrada);
  let r1;
  let r2;
  assert.doesNotThrow(() => {
    r1 = calcularValorEmEstoque(entrada);
    r2 = calcularValorEmEstoque(entrada);
  });
  assertMonetario(r1);
  assert.equal(r1, 25072);
  assert.equal(r2, r1);
  assert.deepStrictEqual(entrada, copia);
});

const E1 = 'Informe um preço maior que zero.';
const E2 = 'Informe um preço de até R$ 1.000.000,00.';
const E3 = 'Informe o preço com no máximo 2 casas decimais.';
const erroPreco = (erro) => ({ ok: false, campo: 'preco', erro });
const rotulo = (x) =>
  Object.is(x, -0) ? 'number -0' : `${typeof x} ${String(x)}`;

const PRECOS_VALIDOS = [
  0.01, 0.1, 1, 7.9, 27.5, 89.9, 99.9, 2899.9, 123456.78, 999999.99, 1000000,
];
const PRECOS_ZERO_NEGATIVO = [0, -0, -0.01, -5, -0.001, -Infinity];
const PRECOS_NAO_NUMERO = [
  NaN,
  Infinity,
  undefined,
  null,
  '',
  '89.9',
  '0',
  true,
  {},
  [],
];
const PRECOS_ACIMA_DO_TETO = [
  1000000.01,
  1000000.001,
  1e7,
  1e20,
  Number.MAX_SAFE_INTEGER,
  Number.MAX_VALUE,
];
const PRECOS_MAIS_DE_2_CASAS = [89.955, 1.005, 0.001, 0.125, 99.999, 0.1 + 0.2];

test('P1: preços válidos (entre R$ 0,01 e R$ 1.000.000,00, até 2 casas) são aceitos sem alteração', () => {
  for (const x of PRECOS_VALIDOS) {
    const r = validarPreco(x);
    assert.deepStrictEqual(r, { ok: true, preco: x }, rotulo(x));
    assert.ok(Object.is(r.preco, x), rotulo(x));
  }
});

test('P2 (T3.4): preço zero ou negativo é recusado com "Informe um preço maior que zero."', () => {
  for (const x of PRECOS_ZERO_NEGATIVO) {
    assert.deepStrictEqual(validarPreco(x), erroPreco(E1), rotulo(x));
  }
});

test('P3: valor que não é número finito (sem coerção de tipo) é recusado com "Informe um preço maior que zero."', () => {
  for (const x of PRECOS_NAO_NUMERO) {
    assert.deepStrictEqual(validarPreco(x), erroPreco(E1), rotulo(x));
  }
});

test('P4: preço acima de R$ 1.000.000,00 é recusado com "Informe um preço de até R$ 1.000.000,00."', () => {
  for (const x of PRECOS_ACIMA_DO_TETO) {
    assert.deepStrictEqual(validarPreco(x), erroPreco(E2), rotulo(x));
  }
});

test('P5: mais de 2 casas decimais é recusado (não arredondado) com "Informe o preço com no máximo 2 casas decimais."', () => {
  for (const x of PRECOS_MAIS_DE_2_CASAS) {
    assert.deepStrictEqual(validarPreco(x), erroPreco(E3), rotulo(x));
  }
});

test('P6: ordem das validações (zero/negativo, depois teto, depois casas)', () => {
  assert.deepStrictEqual(validarPreco(-0.001), erroPreco(E1));
  assert.deepStrictEqual(validarPreco(1000000.001), erroPreco(E2));
  assert.deepStrictEqual(validarPreco(1e20), erroPreco(E2));
});

test('P7: todo valor em centavos de R$ 0,01 a R$ 1.000,00 (e os extremos do teto) é aceito', () => {
  const falhas = [];
  for (let i = 1; i <= 100000; i++) {
    const r = validarPreco(i / 100);
    if (r.ok !== true || r.preco !== i / 100) falhas.push(i / 100);
  }
  assert.deepStrictEqual(falhas, []);
  assert.deepStrictEqual(validarPreco(99999999 / 100), {
    ok: true,
    preco: 999999.99,
  });
  assert.deepStrictEqual(validarPreco(100000000 / 100), {
    ok: true,
    preco: 1000000,
  });
});

test('P8: preço aceito é exato em centavos e coerente com calcularValorEmEstoque', () => {
  const precos = [...PRECOS_VALIDOS];
  for (let i = 1; i <= 100000; i += 37) precos.push(i / 100);
  for (const p of precos) {
    assert.equal(
      calcularValorEmEstoque([{ price: p, stock: 1 }]),
      p,
      rotulo(p),
    );
    assert.equal(Math.round(p * 100) / 100, p, rotulo(p));
  }
});

test('P9: validarPreco é pura (resultados iguais, objetos distintos) e nunca lança', () => {
  const a = validarPreco(89.9);
  const b = validarPreco(89.9);
  assert.deepStrictEqual(a, b);
  assert.notStrictEqual(a, b);
  const todos = [
    ...PRECOS_VALIDOS,
    ...PRECOS_ZERO_NEGATIVO,
    ...PRECOS_NAO_NUMERO,
    ...PRECOS_ACIMA_DO_TETO,
    ...PRECOS_MAIS_DE_2_CASAS,
  ];
  for (const x of todos) {
    assert.doesNotThrow(() => validarPreco(x), rotulo(x));
  }
});

const MOVS = [
  {
    id: 1,
    produtoId: 2,
    type: 'saida',
    quantity: 2,
    note: 'Venda balcão',
    date: '2026-11-18T10:05:00',
  },
  {
    id: 2,
    produtoId: 6,
    type: 'entrada',
    quantity: 12,
    note: 'Reposição',
    date: '2026-11-18T11:20:00',
  },
  {
    id: 3,
    produtoId: 5,
    type: 'saida',
    quantity: 1,
    note: 'Pedido 387',
    date: '2026-11-19T14:40:00',
  },
];
const caneta = { id: 6, name: 'Caneta gel azul' };
const monitor = { id: 5, name: 'Monitor LED 24' };
const notebook = { id: 1, name: 'Notebook Slim 14' };

test('C1 (T4.4): dados de exemplo: Mouse, Caneta e Monitor têm 1 movimentação; Notebook e Webcam, 0 (por id)', () => {
  assert.equal(contarMovimentacoes(MOVS, mouse(3)), 1);
  assert.equal(contarMovimentacoes(MOVS, caneta), 1);
  assert.equal(contarMovimentacoes(MOVS, monitor), 1);
  assert.equal(contarMovimentacoes(MOVS, notebook), 0);
  assert.equal(contarMovimentacoes(MOVS, webcam()), 0);
});

test('C2: várias movimentações do mesmo produto são somadas', () => {
  const movs = [
    ...MOVS,
    { id: 4, produtoId: 2, type: 'entrada', quantity: 5 },
    { id: 5, produtoId: 2, type: 'saida', quantity: 1 },
  ];
  assert.equal(contarMovimentacoes(movs, mouse(3)), 3);
  assert.equal(contarMovimentacoes(movs, caneta), 1);
});

test('C3: igualdade estrita do id: texto, array, booleano, null e o formato antigo (nome) não contam', () => {
  const variantes = ['2', ' 2', '2 ', [2], true, null, 2.5, 3];
  for (const v of variantes) {
    assert.equal(
      contarMovimentacoes([{ produtoId: v }], mouse(3)),
      0,
      JSON.stringify(v),
    );
  }
  assert.equal(
    contarMovimentacoes(
      variantes.map((produtoId) => ({ produtoId })),
      mouse(3),
    ),
    0,
  );
  // formato da v1.4: o nome não vale mais como vínculo
  assert.equal(
    contarMovimentacoes([{ product: 'Mouse sem fio Pro' }], mouse(3)),
    0,
  );
});

test('C4 (T5.3): produtos de mesmo nome não se confundem (vínculo por id)', () => {
  assert.equal(
    contarMovimentacoes(MOVS, { id: 2, name: 'Mouse sem fio Pro' }),
    1,
  );
  assert.equal(
    contarMovimentacoes(MOVS, { id: 99, name: 'Mouse sem fio Pro' }),
    0,
  );
});

test('C5 (T5.1): produto renomeado continua contando suas movimentações', () => {
  assert.equal(contarMovimentacoes(MOVS, { id: 2, name: 'Mouse Gamer' }), 1);
});

test('C5b (D10): produto novo com o nome de um excluído não herda o histórico', () => {
  assert.equal(
    contarMovimentacoes(MOVS, { id: 9, name: 'Mouse sem fio Pro' }),
    0,
  );
});

test('C6: entradas inválidas valem 0 e não lançam', () => {
  const listas = [null, undefined, {}, 'Mouse sem fio Pro', 5, new Set(MOVS)];
  for (const l of listas) {
    assert.doesNotThrow(() => contarMovimentacoes(l, mouse(3)), String(l));
    assert.equal(contarMovimentacoes(l, mouse(3)), 0, String(l));
  }
  const produtos = [
    null,
    undefined,
    'Mouse sem fio Pro',
    5,
    [],
    {},
    { name: 5 },
    { name: null },
    { id: '2' },
    { id: 0 },
    { id: -2 },
    { id: 2.5 },
    { id: NaN },
    { id: null },
  ];
  for (const p of produtos) {
    assert.doesNotThrow(() => contarMovimentacoes(MOVS, p), JSON.stringify(p));
    assert.equal(contarMovimentacoes(MOVS, p), 0, JSON.stringify(p));
  }
  assert.doesNotThrow(() =>
    contarMovimentacoes([{ produtoId: null }], { id: null }),
  );
  assert.equal(contarMovimentacoes([{ produtoId: null }], { id: null }), 0);
});

test('C7: itens inválidos da lista são ignorados', () => {
  // eslint-disable-next-line no-sparse-arrays
  const itens = [
    null,
    undefined,
    5,
    'x',
    {},
    { produtoId: '2' },
    { produtoId: null },
    ,
    { produtoId: 2 },
  ];
  assert.doesNotThrow(() => contarMovimentacoes(itens, mouse(3)));
  assert.equal(contarMovimentacoes(itens, mouse(3)), 1);
  assert.equal(contarMovimentacoes(itens, { id: 5 }), 0);
});

test('C8: pureza: não altera movimentações, lista nem produto congelados', () => {
  const movs = MOVS.map((m) => Object.freeze({ ...m }));
  Object.freeze(movs);
  const produto = Object.freeze(mouse(3));
  const copia = structuredClone({ movs, produto });
  let r1;
  let r2;
  assert.doesNotThrow(() => {
    r1 = contarMovimentacoes(movs, produto);
    r2 = contarMovimentacoes(movs, produto);
  });
  assert.equal(r1, r2);
  assert.equal(r1, 1);
  assert.deepStrictEqual({ movs, produto }, copia);
});

test('C9: volume (10 000 movimentações) e retorno sempre inteiro seguro >= 0', () => {
  const muitas = Array.from({ length: 10000 }, () => ({
    produtoId: 2,
  }));
  assert.equal(contarMovimentacoes(muitas, mouse(3)), 10000);
  const amostra = [
    contarMovimentacoes(MOVS, mouse(3)),
    contarMovimentacoes(MOVS, notebook),
    contarMovimentacoes(MOVS, { id: 2, name: 'Mouse Gamer' }),
    contarMovimentacoes(null, mouse(3)),
    contarMovimentacoes(MOVS, null),
    contarMovimentacoes(new Set(MOVS), mouse(3)),
    contarMovimentacoes(muitas, mouse(3)),
  ];
  for (const r of amostra) {
    assert.ok(Number.isSafeInteger(r) && r >= 0, String(r));
  }
});

// ---------------------------------------------------------------------------
// Issue #5: vínculo da movimentação pelo id do produto e migração v14 -> v15
// ---------------------------------------------------------------------------

const PRODUTOS_EXEMPLO = [
  {
    id: 1,
    name: 'Notebook Slim 14',
    sku: 'INF-101',
    category: 'Informática',
    price: 2899.9,
    stock: 7,
  },
  {
    id: 2,
    name: 'Mouse sem fio Pro',
    sku: 'ACE-202',
    category: 'Acessórios',
    price: 89.9,
    stock: 3,
  },
  {
    id: 3,
    name: 'Teclado compacto',
    sku: 'ACE-203',
    category: 'Acessórios',
    price: 159.9,
    stock: 12,
  },
  {
    id: 4,
    name: 'Caderno executivo A5',
    sku: 'ESC-104',
    category: 'Escritório',
    price: 27.5,
    stock: 4,
  },
  {
    id: 5,
    name: 'Monitor LED 24',
    sku: 'INF-105',
    category: 'Informática',
    price: 829.0,
    stock: 2,
  },
  {
    id: 6,
    name: 'Caneta gel azul',
    sku: 'ESC-106',
    category: 'Escritório',
    price: 7.9,
    stock: 28,
  },
  {
    id: 7,
    name: 'Hub USB-C',
    sku: 'ACE-207',
    category: 'Acessórios',
    price: 119.0,
    stock: 5,
  },
  {
    id: 8,
    name: 'Webcam Full HD',
    sku: 'INF-108',
    category: 'Informática',
    price: 249.0,
    stock: 0,
  },
];
const MOV_V14 = (id, product, type, quantity, note, date) => ({
  id,
  product,
  type,
  quantity,
  note,
  date,
});
const V14_EXEMPLO = {
  products: PRODUTOS_EXEMPLO,
  movements: [
    MOV_V14(
      1,
      'Mouse sem fio Pro',
      'saida',
      2,
      'Venda balcão',
      '2026-11-18T10:05:00',
    ),
    MOV_V14(
      2,
      'Caneta gel azul',
      'entrada',
      12,
      'Reposição',
      '2026-11-18T11:20:00',
    ),
    MOV_V14(
      3,
      'Monitor LED 24',
      'saida',
      1,
      'Pedido 387',
      '2026-11-19T14:40:00',
    ),
  ],
};
const V15_EXEMPLO = {
  products: PRODUTOS_EXEMPLO,
  movements: [
    {
      id: 1,
      produtoId: 2,
      type: 'saida',
      quantity: 2,
      note: 'Venda balcão',
      date: '2026-11-18T10:05:00',
    },
    {
      id: 2,
      produtoId: 6,
      type: 'entrada',
      quantity: 12,
      note: 'Reposição',
      date: '2026-11-18T11:20:00',
    },
    {
      id: 3,
      produtoId: 5,
      type: 'saida',
      quantity: 1,
      note: 'Pedido 387',
      date: '2026-11-19T14:40:00',
    },
  ],
  proximoIdProduto: 9,
  proximoIdMovimentacao: 4,
};
const prod = (id, name) => ({
  id,
  name,
  sku: `SKU-${id}`,
  category: 'Informática',
  price: 10,
  stock: 1,
});
const V14_CASOS = {
  products: [
    prod(1, 'Notebook Slim 14'),
    prod(2, 'Mouse sem fio Pro'),
    prod(5, 'Monitor LED 24'),
    prod(9, 'Cabo HDMI'),
    prod(10, 'Cabo HDMI'),
  ],
  movements: [
    MOV_V14(
      1,
      'Mouse sem fio Pro',
      'saida',
      2,
      'Venda balcão',
      '2026-11-18T10:05:00',
    ),
    MOV_V14(
      2,
      'Caneta gel azul',
      'entrada',
      12,
      'Reposição',
      '2026-11-18T11:20:00',
    ),
    MOV_V14(
      3,
      'Monitor LED 24',
      'saida',
      1,
      'Pedido 387',
      '2026-11-19T14:40:00',
    ),
    MOV_V14(4, 'Cabo HDMI', 'entrada', 3, '', '2026-11-20T09:00:00.000Z'),
    MOV_V14(
      7,
      'Notebook Slim 14',
      'entrada',
      1,
      '',
      '2026-11-21T09:00:00.000Z',
    ),
  ],
};

function congelarFundo(x) {
  if (x !== null && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const k of Object.keys(x)) congelarFundo(x[k]);
  }
  return x;
}

test('M1 (T5.4): dados de exemplo da v1.4 migram para o V15_EXEMPLO sem perda', () => {
  const r = migrarV14paraV15(V14_EXEMPLO);
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.dados, V15_EXEMPLO);
  assert.deepStrictEqual(r.relatorio, {
    produtos: 8,
    movimentacoes: 3,
    vinculadas: 3,
    nomeInexistente: 0,
    nomeRepetido: 0,
  });
});

test('M2 (T5.4): tabela de casos: nome único liga ao id, inexistente e repetido ficam sem vínculo', () => {
  const esperado = {
    ok: true,
    dados: {
      products: [
        prod(1, 'Notebook Slim 14'),
        prod(2, 'Mouse sem fio Pro'),
        prod(5, 'Monitor LED 24'),
        prod(9, 'Cabo HDMI'),
        prod(10, 'Cabo HDMI'),
      ],
      movements: [
        {
          id: 1,
          produtoId: 2,
          type: 'saida',
          quantity: 2,
          note: 'Venda balcão',
          date: '2026-11-18T10:05:00',
        },
        {
          id: 2,
          produtoId: null,
          produtoNome: 'Caneta gel azul',
          semVinculo: 'nome-inexistente',
          type: 'entrada',
          quantity: 12,
          note: 'Reposição',
          date: '2026-11-18T11:20:00',
        },
        {
          id: 3,
          produtoId: 5,
          type: 'saida',
          quantity: 1,
          note: 'Pedido 387',
          date: '2026-11-19T14:40:00',
        },
        {
          id: 4,
          produtoId: null,
          produtoNome: 'Cabo HDMI',
          semVinculo: 'nome-repetido',
          type: 'entrada',
          quantity: 3,
          note: '',
          date: '2026-11-20T09:00:00.000Z',
        },
        {
          id: 7,
          produtoId: 1,
          type: 'entrada',
          quantity: 1,
          note: '',
          date: '2026-11-21T09:00:00.000Z',
        },
      ],
      proximoIdProduto: 11,
      proximoIdMovimentacao: 8,
    },
    relatorio: {
      produtos: 5,
      movimentacoes: 5,
      vinculadas: 3,
      nomeInexistente: 1,
      nomeRepetido: 1,
    },
  };
  assert.deepStrictEqual(migrarV14paraV15(V14_CASOS), esperado);
});

test('M3: igualdade exata do nome (sem trim, sensível a maiúsculas)', () => {
  const variantes = [
    'mouse sem fio pro',
    ' Mouse sem fio Pro',
    'Mouse sem fio Pro ',
    'MOUSE SEM FIO PRO',
  ];
  const r = migrarV14paraV15({
    products: [prod(2, 'Mouse sem fio Pro')],
    movements: variantes.map((v, i) => MOV_V14(i + 1, v, 'saida', 1, '', 'x')),
  });
  assert.equal(r.ok, true);
  assert.equal(r.dados.movements.length, variantes.length);
  r.dados.movements.forEach((m, i) => {
    assert.equal(m.produtoId, null, variantes[i]);
    assert.equal(m.semVinculo, 'nome-inexistente', variantes[i]);
    assert.equal(m.produtoNome, variantes[i]);
  });
  assert.equal(r.relatorio.nomeInexistente, 4);
  assert.equal(r.relatorio.vinculadas, 0);
});

test('M4 (T5.3): nome repetido não é ligado a nenhum dos produtos', () => {
  const r = migrarV14paraV15({
    products: [
      prod(3, 'Cabo HDMI'),
      prod(4, 'Cabo HDMI'),
      prod(6, 'Cabo HDMI'),
    ],
    movements: [MOV_V14(1, 'Cabo HDMI', 'entrada', 1, '', 'x')],
  });
  assert.equal(r.ok, true);
  assert.equal(r.dados.movements[0].produtoId, null);
  assert.equal(r.dados.movements[0].semVinculo, 'nome-repetido');
  assert.equal(r.dados.movements[0].produtoNome, 'Cabo HDMI');
  assert.equal(r.relatorio.nomeRepetido, 1);
  assert.equal(r.relatorio.vinculadas, 0);
});

test('M5: copia só os campos conhecidos presentes da movimentação e todos os campos do produto', () => {
  const r = migrarV14paraV15({
    products: [{ ...prod(2, 'Mouse sem fio Pro'), ativo: true }],
    movements: [
      {
        id: 1,
        product: 'Mouse sem fio Pro',
        type: 'saida',
        quantity: 1,
        foo: 'x',
      },
    ],
  });
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.dados.movements[0], {
    id: 1,
    produtoId: 2,
    type: 'saida',
    quantity: 1,
  });
  assert.equal(r.dados.products[0].ativo, true);
});

test('M6: listas vazias migram com contadores 1 e 1 e relatório zerado', () => {
  const r = migrarV14paraV15({ products: [], movements: [] });
  assert.equal(r.ok, true);
  assert.equal(r.dados.proximoIdProduto, 1);
  assert.equal(r.dados.proximoIdMovimentacao, 1);
  assert.deepStrictEqual(r.relatorio, {
    produtos: 0,
    movimentacoes: 0,
    vinculadas: 0,
    nomeInexistente: 0,
    nomeRepetido: 0,
  });
});

test('M7: formas inválidas da v1.4 recusam tudo, sem lançar', () => {
  const b = () => ({
    products: [prod(1, 'A')],
    movements: [MOV_V14(1, 'A', 'saida', 1, '', 'x')],
  });
  const casos = {
    'raiz null': null,
    'raiz undefined': undefined,
    'raiz 5': 5,
    "raiz 'x'": 'x',
    'raiz []': [],
    'raiz {}': {},
    'products string': { products: 'x', movements: [] },
    'movements string': { products: [], movements: 'x' },
    'produto null': { products: [null], movements: [] },
    "produto id '1'": {
      products: [{ ...prod(1, 'A'), id: '1' }],
      movements: [],
    },
    'produto id 0': { products: [{ ...prod(1, 'A'), id: 0 }], movements: [] },
    'produto id -1': { products: [{ ...prod(1, 'A'), id: -1 }], movements: [] },
    'produto id 1.5': {
      products: [{ ...prod(1, 'A'), id: 1.5 }],
      movements: [],
    },
    'produto sem id': {
      products: [(({ id, ...resto }) => resto)(prod(1, 'A'))],
      movements: [],
    },
    'produtos com id repetido': {
      products: [prod(1, 'A'), prod(1, 'B')],
      movements: [],
    },
    'produto name 5': {
      products: [{ ...prod(1, 'A'), name: 5 }],
      movements: [],
    },
    'produto sem sku': {
      products: [(({ sku, ...resto }) => resto)(prod(1, 'A'))],
      movements: [],
    },
    'movimentação null': { ...b(), movements: [null] },
    'movimentação sem id': { ...b(), movements: [{ product: 'A' }] },
    'movimentações com id repetido': {
      ...b(),
      movements: [
        MOV_V14(1, 'A', 'saida', 1, '', 'x'),
        MOV_V14(1, 'A', 'saida', 1, '', 'x'),
      ],
    },
    'movimentação product 5': { ...b(), movements: [{ id: 1, product: 5 }] },
    'movimentação sem product': { ...b(), movements: [{ id: 1 }] },
    // eslint-disable-next-line no-sparse-arrays
    'produtos esparso': { products: [, ,], movements: [] },
  };
  for (const [nome, entrada] of Object.entries(casos)) {
    let r;
    assert.doesNotThrow(() => {
      r = migrarV14paraV15(entrada);
    }, nome);
    assert.equal(r.ok, false, nome);
    assert.ok(typeof r.erro === 'string' && r.erro.length > 0, nome);
  }
});

test('M8: pureza: não altera a entrada congelada e a saída não compartilha objetos', () => {
  const entrada = congelarFundo(structuredClone(V14_CASOS));
  const antes = structuredClone(entrada);
  let r;
  assert.doesNotThrow(() => {
    r = migrarV14paraV15(entrada);
  });
  assert.deepStrictEqual(entrada, antes);
  assert.notStrictEqual(r.dados.products[0], entrada.products[0]);
  r.dados.products[0].name = 'Mudou';
  assert.equal(entrada.products[0].name, 'Notebook Slim 14');
  assert.deepStrictEqual(migrarV14paraV15(entrada), migrarV14paraV15(entrada));
});

test('M9: invariante: a saída da migração passa em validarDadosV15 sem mudar', () => {
  for (const v14 of [V14_EXEMPLO, V14_CASOS, { products: [], movements: [] }]) {
    const r = migrarV14paraV15(v14);
    assert.equal(r.ok, true);
    const v = validarDadosV15(r.dados);
    assert.equal(v.ok, true);
    assert.deepStrictEqual(v.dados, r.dados);
  }
});

test('M10: volume: 5 000 produtos e 20 000 movimentações sem estourar a pilha', () => {
  const products = [];
  for (let i = 1; i <= 5000; i += 1) products.push(prod(i, `P${i}`));
  const movements = [];
  for (let i = 1; i <= 20000; i += 1) {
    movements.push(MOV_V14(i, `P${(i % 5000) + 1}`, 'entrada', 1, '', 'x'));
  }
  let r;
  assert.doesNotThrow(() => {
    r = migrarV14paraV15({ products, movements });
  });
  assert.equal(r.ok, true);
  assert.equal(r.relatorio.vinculadas, 20000);
  assert.equal(r.dados.proximoIdProduto, 5001);
  assert.equal(r.dados.proximoIdMovimentacao, 20001);
});

test('M11: a saída sobrevive a JSON.stringify/parse sem mudar', () => {
  const r = migrarV14paraV15(V14_CASOS);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.dados)), r.dados);
});

test('VD1: dados v15 válidos voltam iguais', () => {
  const r = validarDadosV15(V15_EXEMPLO);
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.dados, V15_EXEMPLO);
});

test('VD2: contador ausente ou inválido é recalculado pelo maior id usado', () => {
  for (const valor of [undefined, '20', 0, -1, 1.5, null]) {
    const entrada = { products: [prod(1, 'A'), prod(9, 'B')], movements: [] };
    if (valor !== undefined) {
      entrada.proximoIdProduto = valor;
      entrada.proximoIdMovimentacao = valor;
    }
    const r = validarDadosV15(entrada);
    assert.equal(r.ok, true, String(valor));
    assert.equal(r.dados.proximoIdProduto, 10, String(valor));
    assert.equal(r.dados.proximoIdMovimentacao, 1, String(valor));
  }
});

test('VD3 (D10): o piso do contador de produto considera o produtoId das movimentações', () => {
  const r = validarDadosV15({
    products: [prod(1, 'A')],
    movements: [
      { id: 3, produtoId: 8, type: 'saida', quantity: 1, note: '', date: 'x' },
    ],
    proximoIdProduto: 2,
    proximoIdMovimentacao: 2,
  });
  assert.equal(r.ok, true);
  assert.equal(r.dados.proximoIdProduto, 9);
  assert.equal(r.dados.proximoIdMovimentacao, 4);
});

test('VD4: contadores gravados maiores que o usado são respeitados', () => {
  const r = validarDadosV15({
    ...V15_EXEMPLO,
    proximoIdProduto: 20,
    proximoIdMovimentacao: 30,
  });
  assert.equal(r.ok, true);
  assert.equal(r.dados.proximoIdProduto, 20);
  assert.equal(r.dados.proximoIdMovimentacao, 30);
});

test('VD5: formas inválidas da v15 são recusadas, sem lançar', () => {
  const mov = (extra) => ({
    type: 'saida',
    quantity: 1,
    note: '',
    date: 'x',
    ...extra,
  });
  const base = (movements) => ({ products: [prod(1, 'A')], movements });
  const casos = {
    'raiz null': null,
    'raiz []': [],
    "raiz 'x'": 'x',
    'products não array': { products: 'x', movements: [] },
    'produto null': { products: [null], movements: [] },
    "produto id '1'": {
      products: [{ ...prod(1, 'A'), id: '1' }],
      movements: [],
    },
    'produto id repetido': {
      products: [prod(1, 'A'), prod(1, 'B')],
      movements: [],
    },
    'produto name 5': {
      products: [{ ...prod(1, 'A'), name: 5 }],
      movements: [],
    },
    'produto sem sku': {
      products: [(({ sku, ...resto }) => resto)(prod(1, 'A'))],
      movements: [],
    },
    'movements não array': { products: [], movements: 'x' },
    'movimentação null': base([null]),
    "movimentação id '1'": base([mov({ id: '1', produtoId: 1 })]),
    'movimentação id repetido': base([
      mov({ id: 1, produtoId: 1 }),
      mov({ id: 1, produtoId: 1 }),
    ]),
    'movimentação sem id': base([mov({ produtoId: 1 })]),
    "produtoId '2'": base([mov({ id: 1, produtoId: '2' })]),
    'produtoId 0': base([mov({ id: 1, produtoId: 0 })]),
    'produtoId -1': base([mov({ id: 1, produtoId: -1 })]),
    'produtoId 2.5': base([mov({ id: 1, produtoId: 2.5 })]),
    'produtoId ausente': base([mov({ id: 1 })]),
    'null sem produtoNome': base([{ id: 1, produtoId: null }]),
    "semVinculo 'x'": base([
      { id: 1, produtoId: null, produtoNome: 'A', semVinculo: 'x' },
    ]),
    'null sem semVinculo': base([{ id: 1, produtoId: null, produtoNome: 'A' }]),
    'formato v14': base([
      { id: 1, product: 'Mouse sem fio Pro', type: 'saida', quantity: 1 },
    ]),
  };
  for (const [nome, entrada] of Object.entries(casos)) {
    let r;
    assert.doesNotThrow(() => {
      r = validarDadosV15(entrada);
    }, nome);
    assert.equal(r.ok, false, nome);
    assert.ok(typeof r.erro === 'string' && r.erro.length > 0, nome);
  }
});

test('VD6 (EV11): preço, estoque e categoria fora do domínio não são exigidos', () => {
  const r = validarDadosV15({
    products: [
      { ...prod(1, 'A'), price: 'abc' },
      { ...prod(2, 'B'), price: null },
      { ...prod(3, 'C'), stock: '3' },
      (({ category, ...resto }) => resto)(prod(4, 'D')),
    ],
    movements: [],
  });
  assert.equal(r.ok, true);
});

test('VD7: pureza: entrada congelada intacta, raiz nova, mesmas listas e chave extra descartada', () => {
  const entrada = congelarFundo({ ...structuredClone(V15_EXEMPLO), foo: 1 });
  const antes = structuredClone(entrada);
  let r;
  assert.doesNotThrow(() => {
    r = validarDadosV15(entrada);
  });
  assert.equal(r.ok, true);
  assert.deepStrictEqual(entrada, antes);
  assert.notStrictEqual(r.dados, entrada);
  assert.strictEqual(r.dados.products, entrada.products);
  assert.equal('foo' in r.dados, false);
});

test('VD8: movimentação com produtoId sem produto correspondente é aceita', () => {
  const r = validarDadosV15({
    products: [prod(1, 'A')],
    movements: [
      { id: 1, produtoId: 8, type: 'saida', quantity: 1, note: '', date: 'x' },
    ],
  });
  assert.equal(r.ok, true);
});

test('PM1 (T5.1): o nome exibido é o atual do produto, achado pelo id', () => {
  assert.deepStrictEqual(
    produtoDaMovimentacao({ produtoId: 2 }, [{ id: 2, name: 'Mouse Gamer' }]),
    {
      vinculado: true,
      nome: 'Mouse Gamer',
    },
  );
});

test('PM2 (T5.2): produto excluído aparece como "Produto removido" com o id', () => {
  assert.deepStrictEqual(
    produtoDaMovimentacao({ produtoId: 8 }, PRODUTOS_EXEMPLO.slice(0, 7)),
    {
      vinculado: false,
      rotulo: 'Produto removido',
      detalhe: 'id 8',
    },
  );
});

test('PM3: o id é comparado com igualdade estrita e tipo inteiro', () => {
  for (const produtoId of ['2', [2], true, 2.5]) {
    const r = produtoDaMovimentacao({ produtoId }, PRODUTOS_EXEMPLO);
    assert.equal(r.vinculado, false, String(produtoId));
  }
});

test('PM4: movimentação migrada sem vínculo mostra o rótulo e o nome registrado', () => {
  assert.deepStrictEqual(
    produtoDaMovimentacao(
      {
        produtoId: null,
        produtoNome: 'Caneta gel azul',
        semVinculo: 'nome-inexistente',
      },
      PRODUTOS_EXEMPLO,
    ),
    {
      vinculado: false,
      rotulo: 'Produto removido',
      detalhe: 'nome registrado: Caneta gel azul',
    },
  );
  assert.deepStrictEqual(
    produtoDaMovimentacao(
      {
        produtoId: null,
        produtoNome: 'Cabo HDMI',
        semVinculo: 'nome-repetido',
      },
      PRODUTOS_EXEMPLO,
    ),
    {
      vinculado: false,
      rotulo: 'Produto não identificado',
      detalhe: 'nome registrado: Cabo HDMI',
    },
  );
});

test('PM5: entradas inválidas nunca lançam e não vinculam', () => {
  for (const movimento of [null, undefined, 5, 'x']) {
    let r;
    assert.doesNotThrow(() => {
      r = produtoDaMovimentacao(movimento, PRODUTOS_EXEMPLO);
    }, String(movimento));
    assert.equal(r.vinculado, false, String(movimento));
  }
  for (const produtos of [null, 'x', [null, 5]]) {
    let r;
    assert.doesNotThrow(() => {
      r = produtoDaMovimentacao({ produtoId: 2 }, produtos);
    }, String(produtos));
    assert.equal(r.vinculado, false, String(produtos));
  }
});

test('PM6: o nome é devolvido cru, sem escape de HTML', () => {
  const r = produtoDaMovimentacao({ produtoId: 2 }, [
    { id: 2, name: '<b>X</b>' },
  ]);
  assert.equal(r.nome, '<b>X</b>');
});

test('PM7: pureza: entradas congeladas não lançam e ficam intactas', () => {
  const movimento = congelarFundo({ produtoId: 2 });
  const produtos = congelarFundo(structuredClone(PRODUTOS_EXEMPLO));
  const antes = structuredClone(produtos);
  assert.doesNotThrow(() => produtoDaMovimentacao(movimento, produtos));
  assert.deepStrictEqual(movimento, { produtoId: 2 });
  assert.deepStrictEqual(produtos, antes);
});

// ---- Issue #30: usuários, perfis e permissões ----

const usr = (over = {}) => ({
  id: 1,
  usuario: 'admin',
  nome: 'Administrador',
  perfil: 'administrador',
  ativo: true,
  geracao: 0,
  salt: '0123456789abcdef0123456789abcdef',
  hash: 'a'.repeat(64),
  iteracoes: 600000,
  ...over,
});
const acessoValido = () => ({
  versao: 2,
  usuarios: [
    usr(),
    usr({ id: 2, usuario: 'ana', nome: 'Ana', perfil: 'operador' }),
  ],
  permissoes: {
    gestor: ['movimentar', 'produto_editar', 'produto_excluir', 'exportar'],
    operador: ['movimentar'],
  },
  solicitacoes: [],
  proximoIdUsuario: 3,
  proximoIdSolicitacao: 1,
});
const ERRO_USUARIO_TEXTO =
  'O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.';
const ERRO_ULTIMO_ADMIN = 'É preciso manter pelo menos um administrador ativo.';
const ERRO_MIN_SENHA = 'A senha precisa ter pelo menos 8 caracteres.';
const operadorAna = () =>
  usr({ id: 2, usuario: 'ana', nome: 'Ana', perfil: 'operador' });

test('AU1: constantes de perfis e permissões, rótulos e padrões (todas congeladas)', () => {
  assert.deepStrictEqual(PERFIS, ['administrador', 'gestor', 'operador']);
  assert.deepStrictEqual(PERMISSOES, [
    'movimentar',
    'produto_editar',
    'produto_excluir',
    'exportar',
    'restaurar',
    'gerenciar_usuarios',
  ]);
  assert.deepStrictEqual(
    PERMISSOES_CONFIGURAVEIS,
    PERMISSOES.filter((p) => p !== 'gerenciar_usuarios'),
  );
  assert.deepStrictEqual(PERMISSOES_PADRAO.gestor, [
    'movimentar',
    'produto_editar',
    'produto_excluir',
    'exportar',
  ]);
  assert.deepStrictEqual(PERMISSOES_PADRAO.operador, ['movimentar']);
  assert.deepStrictEqual(ROTULOS_PERFIL, {
    administrador: 'Administrador',
    gestor: 'Gestor',
    operador: 'Operador',
  });
  assert.deepStrictEqual(ROTULOS_PERMISSAO, {
    movimentar: 'Registrar movimentação',
    produto_editar: 'Cadastrar e editar produtos',
    produto_excluir: 'Excluir produtos',
    exportar: 'Exportar CSV',
    restaurar: 'Restaurar dados',
    gerenciar_usuarios: 'Gerenciar usuários e permissões',
  });
  for (const c of [
    PERFIS,
    ROTULOS_PERFIL,
    PERMISSOES,
    PERMISSOES_CONFIGURAVEIS,
    ROTULOS_PERMISSAO,
    PERMISSOES_PADRAO,
    PERMISSOES_PADRAO.gestor,
    PERMISSOES_PADRAO.operador,
  ]) {
    assert.ok(Object.isFrozen(c));
  }
});

test('AU2: normalizarUsuario apara e põe em minúsculas; não texto vira vazio', () => {
  assert.equal(normalizarUsuario('  Admin '), 'admin');
  assert.equal(normalizarUsuario('JOAO.silva'), 'joao.silva');
  for (const x of [null, undefined, 5, {}])
    assert.equal(normalizarUsuario(x), '');
});

test('AU3: validarNovoUsuario normaliza usuário e nome', () => {
  assert.deepStrictEqual(
    validarNovoUsuario(
      { usuario: '  Maria.Silva ', nome: '  Maria  ', perfil: 'gestor' },
      [usr()],
    ),
    { ok: true, usuario: 'maria.silva', nome: 'Maria', perfil: 'gestor' },
  );
});

test('AU4: formato de usuário inválido é recusado com a mensagem exata', () => {
  const casos = [
    '',
    'ab',
    'a'.repeat(33),
    'joão',
    'ana silva',
    '<b>x</b>',
    'a/b',
    null,
    42,
  ];
  for (const usuario of casos) {
    assert.deepStrictEqual(
      validarNovoUsuario({ usuario, nome: 'Ana', perfil: 'operador' }, []),
      {
        ok: false,
        campo: 'usuario',
        erro: ERRO_USUARIO_TEXTO,
      },
    );
  }
});

test('AU5: limites de formato aceitos', () => {
  for (const usuario of ['abc', 'z'.repeat(32), 'a.b_c-d', '123']) {
    const r = validarNovoUsuario(
      { usuario, nome: 'Ana', perfil: 'operador' },
      [],
    );
    assert.equal(r.ok, true, usuario);
    assert.equal(r.usuario, usuario);
  }
});

test('AU6: usuário duplicado sem diferenciar maiúsculas; lista com null não lança', () => {
  assert.deepStrictEqual(
    validarNovoUsuario({ usuario: 'ADMIN', nome: 'X', perfil: 'operador' }, [
      usr(),
    ]),
    { ok: false, campo: 'usuario', erro: 'Este usuário já existe.' },
  );
  assert.doesNotThrow(() =>
    validarNovoUsuario({ usuario: 'novo', nome: 'X', perfil: 'operador' }, [
      null,
      usr(),
    ]),
  );
  assert.equal(
    validarNovoUsuario({ usuario: 'novo', nome: 'X', perfil: 'operador' }, [
      null,
      usr(),
    ]).ok,
    true,
  );
});

test('AU7: validarNomeExibicao', () => {
  for (const x of ['', '   ', null]) {
    assert.deepStrictEqual(validarNomeExibicao(x), {
      ok: false,
      campo: 'nome',
      erro: 'Informe o nome de exibição.',
    });
  }
  assert.deepStrictEqual(validarNomeExibicao('a'.repeat(61)), {
    ok: false,
    campo: 'nome',
    erro: 'O nome pode ter no máximo 60 caracteres.',
  });
  assert.deepStrictEqual(validarNomeExibicao('a'.repeat(60)), {
    ok: true,
    nome: 'a'.repeat(60),
  });
  assert.equal(validarNomeExibicao('😀'.repeat(60)).ok, true);
  assert.equal(validarNomeExibicao('😀'.repeat(61)).ok, false);
  for (const x of ['Ana\u0007', 'A\nB']) {
    assert.deepStrictEqual(validarNomeExibicao(x), {
      ok: false,
      campo: 'nome',
      erro: 'O nome não pode ter caracteres de controle.',
    });
  }
  assert.deepStrictEqual(validarNomeExibicao('  Ana '), {
    ok: true,
    nome: 'Ana',
  });
  assert.deepStrictEqual(
    validarNovoUsuario({ usuario: 'ana', nome: '  ', perfil: 'operador' }, []),
    {
      ok: false,
      campo: 'nome',
      erro: 'Informe o nome de exibição.',
    },
  );
});

test('AU8: perfil inválido', () => {
  for (const perfil of ['root', '', undefined, 'Administrador']) {
    assert.deepStrictEqual(
      validarNovoUsuario({ usuario: 'ana', nome: 'Ana', perfil }, []),
      {
        ok: false,
        campo: 'perfil',
        erro: 'Selecione um perfil válido.',
      },
    );
  }
});

test('AU9: ordem de validação usuario, nome, perfil', () => {
  assert.equal(
    validarNovoUsuario({ usuario: 'a', nome: '', perfil: 'operador' }, [])
      .campo,
    'usuario',
  );
  assert.equal(
    validarNovoUsuario({ usuario: 'ana', nome: '', perfil: 'root' }, []).campo,
    'nome',
  );
  assert.equal(validarNovoUsuario(null, []).campo, 'usuario');
});

test('AU10: validarSenha, limites', () => {
  const erro = (campo, texto) => ({ ok: false, campo, erro: texto });
  assert.deepStrictEqual(
    validarSenha('1234567', '1234567'),
    erro('senha', ERRO_MIN_SENHA),
  );
  assert.deepStrictEqual(validarSenha('12345678', '12345678'), { ok: true });
  const s128 = 'a'.repeat(128);
  assert.deepStrictEqual(validarSenha(s128, s128), { ok: true });
  const s129 = 'a'.repeat(129);
  assert.deepStrictEqual(
    validarSenha(s129, s129),
    erro('senha', 'A senha pode ter no máximo 128 caracteres.'),
  );
  assert.deepStrictEqual(
    validarSenha(' '.repeat(8), ' '.repeat(8)),
    erro('senha', 'A senha não pode ter só espaços.'),
  );
  assert.deepStrictEqual(
    validarSenha(null, null),
    erro('senha', ERRO_MIN_SENHA),
  );
  assert.deepStrictEqual(
    validarSenha(12345678, 12345678),
    erro('senha', ERRO_MIN_SENHA),
  );
  assert.deepStrictEqual(
    validarSenha('🔒'.repeat(7), '🔒'.repeat(7)),
    erro('senha', ERRO_MIN_SENHA),
  );
  assert.deepStrictEqual(validarSenha('🔒'.repeat(8), '🔒'.repeat(8)), {
    ok: true,
  });
  assert.deepStrictEqual(validarSenha('  abcdefgh  ', '  abcdefgh  '), {
    ok: true,
  });
});

test('AU11: confirmação da senha', () => {
  assert.deepStrictEqual(validarSenha('abcdefgh', 'abcdefgH'), {
    ok: false,
    campo: 'confirmacao',
    erro: 'A confirmação não confere com a senha.',
  });
  assert.equal(validarSenha('abc', 'xyz').campo, 'senha');
  assert.equal(validarSenha('abcdefgh', undefined).campo, 'confirmacao');
});

test('AU12: administrador tem todas as permissões, fixas, em array novo', () => {
  for (const x of [undefined, {}, { gestor: [] }]) {
    assert.deepStrictEqual(permissoesDoPerfil('administrador', x), PERMISSOES);
  }
  const r = permissoesDoPerfil('administrador', {});
  assert.equal(r.length, 6);
  assert.notEqual(r, PERMISSOES);
  r.push('x');
  assert.equal(PERMISSOES.length, 6);
});

test('AU13: gestor e operador seguem a configuração', () => {
  assert.deepStrictEqual(
    permissoesDoPerfil('gestor', {
      gestor: ['exportar', 'movimentar', 'exportar'],
      operador: [],
    }),
    ['movimentar', 'exportar'],
  );
  assert.deepStrictEqual(
    permissoesDoPerfil('gestor', {
      gestor: ['voar', 'gerenciar_usuarios', 'restaurar'],
      operador: [],
    }),
    ['restaurar'],
  );
  assert.deepStrictEqual(
    permissoesDoPerfil('gestor', PERMISSOES_PADRAO),
    PERMISSOES_PADRAO.gestor,
  );
  assert.deepStrictEqual(
    permissoesDoPerfil('operador', PERMISSOES_PADRAO),
    PERMISSOES_PADRAO.operador,
  );
});

test('AU14: falha fechada', () => {
  for (const cfg of [null, 'x', { gestor: 'movimentar' }]) {
    assert.deepStrictEqual(permissoesDoPerfil('gestor', cfg), []);
  }
  for (const perfil of ['root', undefined, '__proto__']) {
    assert.deepStrictEqual(permissoesDoPerfil(perfil, PERMISSOES_PADRAO), []);
  }
});

test('AU15: temPermissao', () => {
  const operador = usr({ perfil: 'operador' });
  assert.equal(temPermissao(operador, 'movimentar', PERMISSOES_PADRAO), true);
  assert.equal(temPermissao(operador, 'exportar', PERMISSOES_PADRAO), false);
  assert.equal(
    temPermissao(usr(), 'gerenciar_usuarios', PERMISSOES_PADRAO),
    true,
  );
  for (const p of PERMISSOES) {
    assert.equal(
      temPermissao(usr({ ativo: false }), p, PERMISSOES_PADRAO),
      false,
      p,
    );
  }
  assert.equal(
    temPermissao(usr({ ativo: 'true' }), 'movimentar', PERMISSOES_PADRAO),
    false,
  );
  assert.equal(temPermissao(null, 'movimentar', PERMISSOES_PADRAO), false);
  assert.equal(temPermissao(usr(), 'voar', PERMISSOES_PADRAO), false);
});

test('AU16: não rebaixa nem desativa o último administrador ativo', () => {
  const lista = [usr(), operadorAna()];
  assert.deepStrictEqual(
    validarAlteracaoUsuario(lista, 1, { perfil: 'gestor' }),
    {
      ok: false,
      campo: 'perfil',
      erro: ERRO_ULTIMO_ADMIN,
    },
  );
  assert.deepStrictEqual(validarAlteracaoUsuario(lista, 1, { ativo: false }), {
    ok: false,
    campo: 'ativo',
    erro: ERRO_ULTIMO_ADMIN,
  });
});

test('AU17: com dois administradores ativos, rebaixar um é permitido; entrada intacta', () => {
  const lista = congelarFundo([
    usr(),
    usr({ id: 3, usuario: 'chefe', nome: 'Chefe' }),
    operadorAna(),
  ]);
  const antes = structuredClone(lista);
  let r;
  assert.doesNotThrow(() => {
    r = validarAlteracaoUsuario(lista, 1, { perfil: 'gestor' });
  });
  assert.equal(r.ok, true);
  assert.equal(r.usuario.perfil, 'gestor');
  assert.equal(r.usuario.id, 1);
  assert.notEqual(r.usuario, lista[0]);
  assert.deepStrictEqual(lista, antes);
  assert.equal(
    validarAlteracaoUsuario([usr(), operadorAna()], 2, { ativo: false }).ok,
    true,
  );
});

test('AU18: administrador inativo não conta como administrador', () => {
  const inativo = usr({ id: 2, usuario: 'outro', nome: 'Outro', ativo: false });
  assert.equal(
    validarAlteracaoUsuario([usr(), inativo], 1, { ativo: false }).ok,
    false,
  );
  assert.equal(
    validarAlteracaoUsuario([usr(), inativo], 2, { ativo: true }).ok,
    true,
  );
  const dois = [usr(), usr({ id: 2, usuario: 'outro', nome: 'Outro' })];
  assert.equal(validarAlteracaoUsuario(dois, 1, { ativo: false }).ok, true);
});

test('AU19: erros de entrada em validarAlteracaoUsuario', () => {
  const lista = [usr(), operadorAna()];
  const naoAchou = {
    ok: false,
    campo: 'usuario',
    erro: 'Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.',
  };
  assert.deepStrictEqual(
    validarAlteracaoUsuario(lista, 99, { ativo: false }),
    naoAchou,
  );
  assert.deepStrictEqual(
    validarAlteracaoUsuario(null, 1, { ativo: false }),
    naoAchou,
  );
  assert.deepStrictEqual(
    validarAlteracaoUsuario(lista, 2, { perfil: 'root' }),
    {
      ok: false,
      campo: 'perfil',
      erro: 'Selecione um perfil válido.',
    },
  );
  assert.deepStrictEqual(validarAlteracaoUsuario(lista, 2, { ativo: 'nao' }), {
    ok: false,
    campo: 'ativo',
    erro: 'Situação inválida.',
  });
  const r = validarAlteracaoUsuario([usr()], 1, {});
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.usuario, usr());
});

test('AU20: validarPermissoes', () => {
  assert.deepStrictEqual(
    validarPermissoes({
      gestor: ['exportar', 'movimentar'],
      operador: [],
      extra: 1,
    }),
    {
      ok: true,
      permissoes: { gestor: ['movimentar', 'exportar'], operador: [] },
    },
  );
  const invalidos = [
    null,
    [],
    { gestor: [] },
    { gestor: 'x', operador: [] },
    { gestor: ['voar'], operador: [] },
    { gestor: ['gerenciar_usuarios'], operador: [] },
  ];
  for (const x of invalidos) {
    assert.deepStrictEqual(validarPermissoes(x), {
      ok: false,
      erro: 'Permissões inválidas.',
    });
  }
});

test('AU21: validarDadosAcesso aceita dados válidos e devolve cópia normalizada', () => {
  const entrada = acessoValido();
  const r = validarDadosAcesso(entrada);
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.dados, acessoValido());
  assert.notEqual(r.dados, entrada);
  assert.notEqual(r.dados.usuarios, entrada.usuarios);
  assert.notEqual(r.dados.usuarios[0], entrada.usuarios[0]);
  assert.notEqual(r.dados.permissoes, entrada.permissoes);

  const comExtra = acessoValido();
  comExtra.usuarios[0].senha = 'x';
  assert.equal(
    'senha' in validarDadosAcesso(comExtra).dados.usuarios[0],
    false,
  );

  const contador = (v) => {
    const d = acessoValido();
    if (v === undefined) delete d.proximoIdUsuario;
    else d.proximoIdUsuario = v;
    return validarDadosAcesso(d).dados.proximoIdUsuario;
  };
  assert.equal(contador(1), 3);
  assert.equal(contador(10), 10);
  assert.equal(contador(undefined), 3);
});

test('AU22: estruturas inválidas são recusadas', () => {
  const casos = [
    ['null', () => null],
    ['texto', () => 'x'],
    ['versao ausente', (d) => (delete d.versao, d)],
    ['versao 1', (d) => ((d.versao = 1), d)],
    ['versao 3', (d) => ((d.versao = 3), d)],
    ['usuarios vazio', (d) => ((d.usuarios = []), d)],
    ['usuarios texto', (d) => ((d.usuarios = 'x'), d)],
    ['id repetido', (d) => ((d.usuarios[1].id = 1), d)],
    ['id 0', (d) => ((d.usuarios[1].id = 0), d)],
    ['usuario repetido', (d) => ((d.usuarios[1].usuario = 'admin'), d)],
    ['usuario maiúsculo', (d) => ((d.usuarios[0].usuario = 'Admin'), d)],
    ['usuario curto', (d) => ((d.usuarios[0].usuario = 'a'), d)],
    ['usuario html', (d) => ((d.usuarios[0].usuario = '<b>'), d)],
    ['nome vazio', (d) => ((d.usuarios[1].nome = ''), d)],
    ['nome com espaço', (d) => ((d.usuarios[1].nome = ' Ana'), d)],
    ['perfil root', (d) => ((d.usuarios[1].perfil = 'root'), d)],
    ['ativo 1', (d) => ((d.usuarios[1].ativo = 1), d)],
    ['geracao -1', (d) => ((d.usuarios[1].geracao = -1), d)],
    ['geracao 1.5', (d) => ((d.usuarios[1].geracao = 1.5), d)],
    ['geracao ausente', (d) => (delete d.usuarios[1].geracao, d)],
    ['salt 31', (d) => ((d.usuarios[1].salt = 'a'.repeat(31)), d)],
    ['salt maiúsculo', (d) => ((d.usuarios[1].salt = 'A'.repeat(32)), d)],
    ['salt ausente', (d) => (delete d.usuarios[1].salt, d)],
    ['hash 63', (d) => ((d.usuarios[1].hash = 'a'.repeat(63)), d)],
    ['hash não hex', (d) => ((d.usuarios[1].hash = 'z'.repeat(64)), d)],
    ['iteracoes 99999', (d) => ((d.usuarios[1].iteracoes = 99999), d)],
    ['iteracoes 5000001', (d) => ((d.usuarios[1].iteracoes = 5000001), d)],
    ['iteracoes texto', (d) => ((d.usuarios[1].iteracoes = '600000'), d)],
  ];
  for (const [nome, montar] of casos) {
    const r = validarDadosAcesso(montar(acessoValido()));
    assert.equal(r.ok, false, nome);
    assert.equal(typeof r.erro, 'string', nome);
  }
});

test('AU23: sem administrador ativo é recusado', () => {
  const semAtivo = acessoValido();
  semAtivo.usuarios[0].ativo = false;
  assert.deepStrictEqual(validarDadosAcesso(semAtivo), {
    ok: false,
    erro: 'Nenhum administrador ativo.',
  });
  const soOperadores = acessoValido();
  soOperadores.usuarios[0].perfil = 'operador';
  assert.deepStrictEqual(validarDadosAcesso(soOperadores), {
    ok: false,
    erro: 'Nenhum administrador ativo.',
  });
});

test('AU24: permissões inválidas nos dados de acesso', () => {
  const ruim = acessoValido();
  ruim.permissoes = { gestor: ['gerenciar_usuarios'], operador: [] };
  assert.deepStrictEqual(validarDadosAcesso(ruim), {
    ok: false,
    erro: 'Permissões inválidas.',
  });
  const ausente = acessoValido();
  delete ausente.permissoes;
  assert.deepStrictEqual(validarDadosAcesso(ausente), {
    ok: false,
    erro: 'Permissões inválidas.',
  });
});

test('AU25: atrasoLogin', () => {
  for (const [falhas, ms] of [
    [0, 0],
    [1, 0],
    [4, 0],
    [5, 1000],
    [6, 2000],
    [7, 4000],
    [8, 8000],
    [9, 16000],
    [10, 30000],
    [11, 30000],
    [1000, 30000],
  ]) {
    assert.equal(atrasoLogin(falhas), ms, String(falhas));
  }
  for (const x of [-1, 1.5, '6', NaN, null]) assert.equal(atrasoLogin(x), 0);
});

test('AU26: as funções puras não alteram entradas congeladas', () => {
  const usuarios = congelarFundo([
    usr(),
    usr({ id: 3, usuario: 'chefe', nome: 'Chefe' }),
    operadorAna(),
  ]);
  const perms = congelarFundo(structuredClone(PERMISSOES_PADRAO));
  const dados = congelarFundo({
    usuario: ' Novo ',
    nome: ' Novo ',
    perfil: 'gestor',
  });
  const acesso = congelarFundo(acessoValido());
  const copias = [usuarios, perms, dados, acesso].map((x) =>
    structuredClone(x),
  );
  assert.doesNotThrow(() => {
    validarNovoUsuario(dados, usuarios);
    permissoesDoPerfil('gestor', perms);
    temPermissao(usuarios[2], 'movimentar', perms);
    validarAlteracaoUsuario(usuarios, 1, { perfil: 'gestor' });
    validarPermissoes(perms);
    validarDadosAcesso(acesso);
  });
  assert.deepStrictEqual([usuarios, perms, dados, acesso], copias);
});

// ---------- Issue #29: regras do painel (movidas do app.js) ----------

test('RP1: obterSituacao sem mínimo calculado usa o padrão, com a fronteira 4/5', () => {
  const casos = [
    [0, 'Sem estoque', 'zero'],
    [1, 'Estoque baixo', 'low'],
    [4, 'Estoque baixo', 'low'],
    [5, 'Disponível', 'good'],
    [6, 'Disponível', 'good'],
    [28, 'Disponível', 'good'],
  ];
  for (const [stock, rotulo, classe] of casos) {
    assert.deepStrictEqual(obterSituacao({ stock }), { rotulo, classe });
  }
  assert.deepStrictEqual(Object.keys(obterSituacao({ stock: 0 })), [
    'rotulo',
    'classe',
  ]);
  assert.notStrictEqual(
    obterSituacao({ stock: 0 }),
    obterSituacao({ stock: 0 }),
  );
});

test('RP2: obterSituacao sem mínimo mantém o comportamento herdado, sem coerção nova', () => {
  assert.equal(obterSituacao({ stock: -1 }).classe, 'low');
  assert.equal(obterSituacao({ stock: '0' }).classe, 'low'); // não é === 0
  assert.equal(obterSituacao({ stock: '3' }).classe, 'low');
  assert.equal(obterSituacao({ stock: NaN }).classe, 'good');
  assert.equal(obterSituacao({}).classe, 'good');
});

test('RP3: o padrão único é ESTOQUE_MINIMO_PADRAO', () => {
  assert.equal(ESTOQUE_MINIMO_PADRAO, 5);
});

test('RP4: produtosEmAlertaComMinimo sem histórico segue o padrão 5', () => {
  const r = produtosEmAlertaComMinimo(PRODUTOS_EXEMPLO, [], new Date());
  assert.deepStrictEqual(
    r.map((p) => p.id),
    [8, 5, 2, 4],
  );
  assert.equal(
    r.some((p) => p.id === 7),
    false,
    'Hub (saldo 5) fica fora',
  );
  const entrada = congelarFundo(structuredClone(PRODUTOS_EXEMPLO));
  const copia = structuredClone(PRODUTOS_EXEMPLO);
  const saida = produtosEmAlertaComMinimo(entrada, [], new Date());
  assert.deepStrictEqual(entrada, copia);
  assert.notStrictEqual(saida, entrada);
  for (const x of [null, 'x', {}]) {
    assert.deepStrictEqual(produtosEmAlertaComMinimo(x, [], new Date()), []);
  }
});

test('RP5: totaisDoPainel', () => {
  assert.deepStrictEqual(totaisDoPainel(PRODUTOS_EXEMPLO), {
    produtos: 8,
    unidades: 61,
  });
  assert.deepStrictEqual(totaisDoPainel([]), { produtos: 0, unidades: 0 });
  assert.deepStrictEqual(totaisDoPainel(null), { produtos: 0, unidades: 0 });
});

test('RP6: ultimasMovimentacoes', () => {
  const movs = [1, 2, 3, 4, 5].map((id) => ({ id }));
  const ids = (l) => l.map((m) => m.id);
  assert.deepStrictEqual(ids(ultimasMovimentacoes(movs, 4)), [5, 4, 3, 2]);
  assert.deepStrictEqual(ids(ultimasMovimentacoes(movs)), [5, 4, 3, 2, 1]);
  assert.equal(ultimasMovimentacoes(movs, 10).length, 5);
  const datas = [
    { id: 1, date: '2026-12-01T10:00:00' },
    { id: 2, date: '2026-11-01T10:00:00' },
    { id: 3, date: '2026-10-01T10:00:00' },
  ];
  assert.deepStrictEqual(ids(ultimasMovimentacoes(datas)), [3, 2, 1]);
  const entrada = congelarFundo(structuredClone(movs));
  const r = ultimasMovimentacoes(entrada);
  assert.deepStrictEqual(entrada, movs);
  assert.notStrictEqual(r, entrada);
  assert.deepStrictEqual(ultimasMovimentacoes(null), []);
});

test('RP7: filtrarProdutos', () => {
  const ids = (f) => filtrarProdutos(PRODUTOS_EXEMPLO, f).map((p) => p.id);
  const todos = filtrarProdutos(PRODUTOS_EXEMPLO, {});
  assert.equal(todos.length, 8);
  assert.notStrictEqual(todos, PRODUTOS_EXEMPLO);
  assert.deepStrictEqual(ids({ busca: 'ACE' }), [2, 3, 7]);
  assert.deepStrictEqual(ids({ busca: '  ACE ' }), [2, 3, 7]);
  assert.deepStrictEqual(ids({ busca: 'ace' }), [2, 3, 7]);
  assert.deepStrictEqual(ids({ busca: 'caneta' }), [6]);
  assert.deepStrictEqual(ids({ busca: 'Informatica' }), [1, 5, 8]);
  assert.deepStrictEqual(ids({ busca: 'Mouse', categoria: 'Acessórios' }), [2]);
  assert.deepStrictEqual(ids({ categoria: 'Escritório' }), [4, 6]);
  assert.deepStrictEqual(
    ids({ busca: 'INF-1', categoria: 'Informática' }),
    [1, 5, 8],
  );
  assert.equal(filtrarProdutos(PRODUTOS_EXEMPLO, undefined).length, 8);
  assert.deepStrictEqual(filtrarProdutos(null, {}), []);
});

test('RP7b: normalizarTexto (cartão 23)', () => {
  assert.equal(normalizarTexto('  MoUsE '), 'mouse');
  assert.equal(normalizarTexto('Compácto'), 'compacto');
  assert.equal(normalizarTexto('Escritório'), 'escritorio');
  assert.equal(normalizarTexto('ÇÃO'), 'cao');
  // Forma decomposta (e + acento combinante) também vira a letra simples.
  assert.equal(normalizarTexto('Escrito\u0301rio'), 'escritorio');
  assert.equal(normalizarTexto('ACE-202'), 'ace-202');
  assert.equal(normalizarTexto(''), '');
  assert.equal(normalizarTexto('   '), '');
  assert.equal(normalizarTexto(undefined), '');
  assert.equal(normalizarTexto(null), '');
  assert.equal(normalizarTexto(42), '');
});

test('RP7c: busca sem acentos, sem maiúsculas e por categoria (cartão 23)', () => {
  const ids = (f) => filtrarProdutos(PRODUTOS_EXEMPLO, f).map((p) => p.id);
  for (const b of ['mouse', 'MOUSE', ' Mouse ', 'MoUsE'])
    assert.deepStrictEqual(ids({ busca: b }), [2], b);
  assert.deepStrictEqual(ids({ busca: 'escritorio' }), [4, 6]);
  assert.deepStrictEqual(ids({ busca: 'ESCRITÓRIO' }), [4, 6]);
  assert.deepStrictEqual(ids({ busca: 'compácto' }), [3]);
  assert.deepStrictEqual(ids({ busca: 'ace-202' }), [2]);
  assert.deepStrictEqual(ids({ busca: 'informatica' }), [1, 5, 8]);
  assert.deepStrictEqual(ids({ busca: '   ' }).length, 8);
  // Só marcas combinantes: some na normalização e vale como sem busca.
  assert.equal(normalizarTexto('\u0301'), '');
  assert.equal(ids({ busca: '\u0301' }).length, 8);
  assert.deepStrictEqual(ids({ busca: 'nada-assim' }), []);
  // A busca combina (E) com o select de categoria, que continua exato.
  assert.deepStrictEqual(
    ids({ busca: 'escritorio', categoria: 'Acessórios' }),
    [],
  );
  assert.deepStrictEqual(ids({ busca: 'ca', categoria: 'Escritório' }), [4, 6]);
  assert.deepStrictEqual(ids({ categoria: 'escritorio' }), []);
});

test('RP8: montarCsvProdutos (cartão 24)', () => {
  const cab =
    '"SKU";"Nome";"Categoria";"Preço unitário (R$)";"Estoque";"Valor total (R$)";"Situação"';
  assert.equal(
    montarCsvProdutos([PRODUTOS_EXEMPLO[0]]),
    cab +
      '\r\n"INF-101";"Notebook Slim 14";"Informática";"2899,90";"7";"20299,30";"Disponível"',
  );
  assert.equal(montarCsvProdutos([]), cab);
  assert.equal(montarCsvProdutos(null), cab);
  const aspas = montarCsvProdutos([
    { sku: 'X;1', name: 'Cabo "HDMI"', category: 'A', price: 99.9, stock: 0 },
  ]);
  assert.equal(
    aspas.split('\r\n')[1],
    '"X;1";"Cabo ""HDMI""";"A";"99,90";"0";"0,00";"Sem estoque"',
  );
  // valor total em centavos (0,1 x 3 não vira 0,30000000000000004)
  const baixo = montarCsvProdutos([
    { sku: 'B', name: 'n', category: 'c', price: 0.1, stock: 3 },
  ]);
  assert.equal(
    baixo.split('\r\n')[1],
    '"B";"n";"c";"0,10";"3";"0,30";"Estoque baixo"',
  );
  // fórmula neutralizada
  const formula = montarCsvProdutos([
    { sku: '=1+1', name: '@n', category: 'c', price: 1, stock: 1 },
  ]);
  const cel = formula.split('\r\n')[1].split(';');
  assert.equal(cel[0], `"'=1+1"`);
  assert.equal(cel[1], `"'@n"`);
  assert.equal(montarCsvProdutos(PRODUTOS_EXEMPLO).startsWith('﻿'), false);
  assert.equal(montarCsvProdutos(PRODUTOS_EXEMPLO).split('\r\n').length, 9);
});

test('CSV1: gerarCsv aspas, separador, quebra de linha e células vazias', () => {
  assert.equal(
    gerarCsv([
      ['a', 'b"c', 'd;e'],
      [1, null, undefined],
    ]),
    '"a";"b""c";"d;e"\r\n"1";"";""',
  );
  assert.equal(gerarCsv([]), '');
  assert.equal(gerarCsv(null), '');
  assert.equal(gerarCsv([['x']]).startsWith('﻿'), false);
});

test('CSV2: gerarCsv neutraliza fórmulas (= + - @ tab CR)', () => {
  for (const ini of ['=', '+', '-', '@', '\t', '\r']) {
    assert.equal(gerarCsv([[ini + 'x']]), `"'${ini}x"`, JSON.stringify(ini));
  }
  // só o início conta; "-2" formatado como texto também (decisão documentada)
  assert.equal(gerarCsv([['a=1', ' =1', '-2', 5]]), `"a=1";" =1";"'-2";"5"`);
});

test('CSV3: formatarDecimalBR', () => {
  assert.equal(formatarDecimalBR(1234.5), '1234,50');
  assert.equal(formatarDecimalBR(0), '0,00');
  assert.equal(formatarDecimalBR(2899.9), '2899,90');
  assert.equal(formatarDecimalBR(7, 0), '7');
  assert.equal(formatarDecimalBR(-2), '-2,00');
  for (const x of [NaN, Infinity, '1', null, undefined]) {
    assert.equal(formatarDecimalBR(x), '');
  }
});

test('CSV4: nomeArquivoCsv usa a data local', () => {
  assert.equal(
    nomeArquivoCsv('stocklab-produtos', new Date(2026, 0, 5, 23, 59)),
    'stocklab-produtos-2026-01-05.csv',
  );
  assert.equal(nomeArquivoCsv('x', new Date(2026, 11, 31)), 'x-2026-12-31.csv');
  assert.match(nomeArquivoCsv('x', undefined), /^x-\d{4}-\d{2}-\d{2}\.csv$/);
});

test('CSV5: montarCsvMovimentacoes', () => {
  const cab = '"Data";"Produto";"SKU";"Tipo";"Quantidade";"Observação"';
  assert.equal(montarCsvMovimentacoes([], []), cab);
  assert.equal(montarCsvMovimentacoes(null, null), cab);
  const produtos = [{ id: 1, name: 'Mouse', sku: 'ACE-1' }];
  const base = { produtoId: 1, quantity: 1, note: 'n' };
  const movs = [
    {
      ...base,
      type: 'saida',
      quantity: 2,
      note: '=HYPERLINK("x")',
      date: '2026-11-19T14:05:00',
    },
    {
      ...base,
      produtoId: 9,
      type: 'entrada',
      quantity: 10,
      note: '',
      date: '2026-01-02T03:04:00',
    },
    { ...base, type: 'ajuste', date: 'lixo' },
    { ...base, type: 'outro', date: '2026-01-02T03:04:00' },
  ];
  const l = montarCsvMovimentacoes(movs, produtos).split('\r\n');
  assert.equal(
    l[1],
    `"19/11/2026 14:05";"Mouse";"ACE-1";"Saída";"2";"'=HYPERLINK(""x"")"`,
  );
  assert.equal(
    l[2],
    '"02/01/2026 03:04";"Produto removido";"";"Entrada";"10";""',
  );
  assert.equal(l[3], '"";"Mouse";"ACE-1";"Ajuste";"1";"n"');
  assert.equal(l[4].split(';')[3], '"outro"');
});

test('RP9: validarCamposProduto', () => {
  assert.deepStrictEqual(
    validarCamposProduto({ nome: ' A ', sku: ' B ', estoque: '0' }),
    { ok: true, nome: 'A', sku: 'B', estoque: 0 },
  );
  for (const estoque of ['', '-1', '2.5', 'abc']) {
    assert.deepStrictEqual(
      validarCamposProduto({ nome: 'A', sku: 'B', estoque }),
      { ok: false },
      `estoque ${JSON.stringify(estoque)}`,
    );
  }
  assert.deepStrictEqual(
    validarCamposProduto({ nome: '   ', sku: 'B', estoque: '1' }),
    { ok: false },
  );
  assert.deepStrictEqual(
    validarCamposProduto({ nome: 'A', sku: '', estoque: '1' }),
    { ok: false },
  );
  assert.deepStrictEqual(validarCamposProduto(null), { ok: false });
});

test('RP10: as funções do painel não alteram a entrada', () => {
  const produtos = congelarFundo(structuredClone(PRODUTOS_EXEMPLO));
  const movs = congelarFundo([{ id: 1 }, { id: 2 }, { id: 3 }]);
  const campos = congelarFundo({ nome: 'A', sku: 'B', estoque: '1' });
  const filtro = congelarFundo({ busca: 'ACE', categoria: 'Acessórios' });
  const copias = structuredClone([produtos, movs, campos, filtro]);
  assert.doesNotThrow(() => {
    obterSituacao({ stock: 3 });
    produtosEmAlertaComMinimo(produtos, [], new Date());
    totaisDoPainel(produtos);
    ultimasMovimentacoes(movs, 2);
    filtrarProdutos(produtos, filtro);
    montarCsvProdutos(produtos);
    validarCamposProduto(campos);
  });
  assert.deepStrictEqual([produtos, movs, campos, filtro], copias);
});

// ---- Issue #29: validação das movimentações ao carregar (VD9-VD11, M12, M13) ----

const { inspect } = require('node:util');
const baseMov = (m) => ({
  products: [prod(1, 'A')],
  movements: [{ id: 1, produtoId: 1, ...m }],
});
const ERRO_MOV_V15 = 'Lista de movimentações inválida.';

test('VD9: movimentação com campos válidos ou ausentes é aceita', () => {
  const aceitos = [
    { type: 'entrada', quantity: 1, note: '', date: 'x' },
    { type: 'saida', quantity: 12, date: '2026-11-18T10:05:00' },
    {},
    { note: 5 },
  ];
  for (const m of aceitos) {
    assert.equal(validarDadosV15(baseMov(m)).ok, true, JSON.stringify(m));
  }
});

test('VD10: movimentação com tipo, quantidade ou data presentes e inválidos é recusada', () => {
  const recusados = [
    { type: 'x' },
    { type: 'Entrada' },
    { type: '' },
    { type: null },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: 1.5 },
    { quantity: '2' },
    { quantity: null },
    { quantity: NaN },
    { quantity: Infinity },
    { date: 5 },
    { date: null },
    { date: {} },
  ];
  for (const m of recusados) {
    let r;
    assert.doesNotThrow(() => {
      r = validarDadosV15(baseMov(m));
    }, inspect(m));
    assert.deepStrictEqual(r, { ok: false, erro: ERRO_MOV_V15 }, inspect(m));
  }
});

test('VD11: quantidade inteira acima do seguro, aceita pela v1.4, continua válida', () => {
  for (const quantity of [1e16, 2 ** 53 + 2]) {
    assert.equal(
      validarDadosV15(baseMov({ quantity })).ok,
      true,
      `${quantity}`,
    );
  }
});

test('M12: v1.4 com tipo, quantidade ou data inválidos não migra (tudo ou nada)', () => {
  const casos = [
    ['x', 1, 'd'],
    ['saida', 0, 'd'],
    ['saida', 1, 5],
  ];
  for (const [t, q, d] of casos) {
    const r = migrarV14paraV15({
      products: [prod(1, 'A')],
      movements: [MOV_V14(1, 'A', t, q, '', d)],
    });
    assert.deepStrictEqual(r, {
      ok: false,
      erro: 'Lista de movimentações da v1.4 inválida.',
    });
  }
});

test('M13: todo dado migrado é válido na v1.5 (inclusive sem data e com valores extremos)', () => {
  const entradas = [
    V14_EXEMPLO,
    V14_CASOS,
    {
      products: [prod(2, 'M')],
      movements: [{ id: 1, product: 'M', type: 'saida', quantity: 1 }],
    },
    {
      products: [
        { ...prod(1, 'A'), price: 0 },
        { ...prod(2, 'B'), price: -5 },
      ],
      movements: [MOV_V14(1, 'A', 'entrada', 1e16, '', 'x')],
    },
  ];
  for (const v14 of entradas) {
    const r = migrarV14paraV15(structuredClone(v14));
    assert.equal(r.ok, true);
    const v = validarDadosV15(JSON.parse(JSON.stringify(r.dados)));
    assert.equal(v.ok, true);
    assert.deepStrictEqual(v.dados, r.dados);
  }
});

// ---- Issue #23: cadastro de produto (SKU único, categorias fixas) ----

const ERRO_NOME = 'Informe o nome do produto.';
const ERRO_NOME_LONGO = 'O nome do produto pode ter no máximo 70 caracteres.';
const ERRO_SKU = 'Informe o SKU.';
const ERRO_SKU_LONGO = 'O SKU pode ter no máximo 20 caracteres.';
const ERRO_CATEGORIA = 'Escolha uma categoria da lista.';
const ERRO_ESTOQUE = 'Informe uma quantidade inteira maior ou igual a zero.';
const skuRepetido = () => 'SKU já cadastrado.';
const DADOS_OK = {
  nome: 'Cabo HDMI',
  sku: 'CAB-001',
  categoria: 'Acessórios',
  preco: 39.9,
  estoque: '5',
};
const comDados = (mudanca, produtos = PRODUTOS_EXEMPLO, id = null) =>
  validarProduto({ ...DADOS_OK, ...mudanca }, produtos, id);
const errosDe = (r) => (r.ok ? [] : r.erros);
const soErro = (campo, mensagem) => ({
  ok: false,
  erros: [{ campo, mensagem }],
});

test('CT1: CATEGORIAS são as 3 fixas, na ordem, e congeladas', () => {
  assert.deepStrictEqual(CATEGORIAS, [
    'Informática',
    'Escritório',
    'Acessórios',
  ]);
  assert.ok(Array.isArray(CATEGORIAS));
  assert.ok(Object.isFrozen(CATEGORIAS));
  for (const p of PRODUTOS_EXEMPLO) {
    assert.ok(CATEGORIAS.includes(p.category), p.category);
  }
});

test('VP1: produto válido é normalizado', () => {
  const entrada = {
    nome: '  Cabo HDMI  ',
    sku: '  cab-001 ',
    categoria: 'Acessórios',
    preco: 39.9,
    estoque: '5',
  };
  assert.deepStrictEqual(validarProduto(entrada, PRODUTOS_EXEMPLO, null), {
    ok: true,
    produto: {
      name: 'Cabo HDMI',
      sku: 'CAB-001',
      category: 'Acessórios',
      price: 39.9,
      stock: 5,
    },
  });
  assert.equal(comDados({ estoque: 0 }).produto.stock, 0);
  assert.equal(comDados({ estoque: '0' }).produto.stock, 0);
  assert.equal(comDados({ estoque: 12 }).produto.stock, 12);
  assert.equal(validarProduto(DADOS_OK, PRODUTOS_EXEMPLO).ok, true);
});

test('VP2: nome obrigatório, até 70 pontos de código, repetição aceita', () => {
  for (const x of ['', '   ', null, undefined, 5]) {
    assert.deepStrictEqual(comDados({ nome: x }), soErro('nome', ERRO_NOME));
  }
  assert.equal(comDados({ nome: 'a'.repeat(70) }).ok, true);
  assert.deepStrictEqual(
    comDados({ nome: 'a'.repeat(71) }),
    soErro('nome', ERRO_NOME_LONGO),
  );
  assert.equal(comDados({ nome: ' ' + 'a'.repeat(70) + ' ' }).ok, true);
  assert.equal(comDados({ nome: '😀'.repeat(70) }).ok, true);
  assert.equal(comDados({ nome: '😀'.repeat(71) }).ok, false);
  assert.equal(comDados({ nome: 'Notebook Slim 14' }).ok, true);
});

test('VP3: SKU obrigatório e limite de 20 depois de normalizar', () => {
  for (const x of ['', '   ', null, undefined, 101]) {
    assert.deepStrictEqual(comDados({ sku: x }), soErro('sku', ERRO_SKU));
  }
  assert.equal(comDados({ sku: 'A'.repeat(20) }).ok, true);
  assert.deepStrictEqual(
    comDados({ sku: 'A'.repeat(21) }),
    soErro('sku', ERRO_SKU_LONGO),
  );
  const r = comDados({ sku: '  ' + 'a'.repeat(20) + '  ' });
  assert.equal(r.ok, true);
  assert.equal(r.produto.sku, 'A'.repeat(20));
  assert.deepStrictEqual(
    comDados({ sku: 'ß'.repeat(11) }),
    soErro('sku', ERRO_SKU_LONGO),
  );
});

test('VP4: SKU repetido compara os dois lados normalizados', () => {
  const rep = soErro('sku', skuRepetido());
  assert.deepStrictEqual(comDados({ sku: ' inf-101 ' }), rep);
  assert.deepStrictEqual(comDados({ sku: 'INF-101' }), rep);
  const lista = [{ id: 7, name: 'Antigo', sku: ' inf-101 ' }];
  assert.deepStrictEqual(comDados({ sku: 'INF-101' }, lista), rep);
  const dois = [
    { id: 7, name: 'A', sku: 'INF-101' },
    { id: 8, name: 'B', sku: 'inf-101' },
  ];
  assert.deepStrictEqual(comDados({ sku: 'INF-101' }, dois), rep);
});

test('VP5: edição ignora o próprio produto (id estrito)', () => {
  assert.equal(comDados({ sku: 'INF-101' }, PRODUTOS_EXEMPLO, 1).ok, true);
  assert.equal(
    comDados({ sku: ' inf-101 ' }, PRODUTOS_EXEMPLO, 1).produto.sku,
    'INF-101',
  );
  assert.deepStrictEqual(
    comDados({ sku: 'inf-101' }, PRODUTOS_EXEMPLO, 2),
    soErro('sku', skuRepetido()),
  );
  assert.equal(comDados({ sku: 'INF-101' }, PRODUTOS_EXEMPLO, '1').ok, false);
});

test('VP6: conflito antigo só é aceito depois de resolvido', () => {
  const legado = [
    { id: 1, name: 'A', sku: 'DUP-1' },
    { id: 2, name: 'B', sku: ' dup-1 ' },
  ];
  assert.deepStrictEqual(
    comDados({ sku: 'DUP-1' }, legado, 1),
    soErro('sku', skuRepetido()),
  );
  assert.equal(comDados({ sku: 'DUP-2' }, legado, 1).ok, true);
});

test('VP7: categoria é exatamente um item de CATEGORIAS', () => {
  for (const c of CATEGORIAS) {
    const r = comDados({ categoria: c });
    assert.equal(r.ok, true);
    assert.equal(r.produto.category, c);
  }
  for (const x of [
    'informática',
    ' Informática',
    'Informática ',
    'INFORMÁTICA',
    'Papelaria',
    '',
    null,
    undefined,
    0,
    ['Informática'],
  ]) {
    assert.deepStrictEqual(
      comDados({ categoria: x }),
      soErro('categoria', ERRO_CATEGORIA),
    );
  }
});

test('VP8: preço delega a validarPreco e não arredonda', () => {
  for (const [x, msg] of [
    [0, E1],
    [-5, E1],
    [NaN, E1],
    ['10', E1],
    [null, E1],
    [1000000.01, E2],
    [99.999, E3],
    [89.955, E3],
  ]) {
    assert.deepStrictEqual(comDados({ preco: x }), soErro('preco', msg));
    assert.equal(msg, validarPreco(x).erro);
  }
  assert.equal(comDados({ preco: 99.999 }).ok, false);
  assert.equal(comDados({ preco: 0.01 }).produto.price, 0.01);
  assert.equal(comDados({ preco: 1000000 }).produto.price, 1000000);
});

test('VP9: estoque é inteiro seguro >= 0', () => {
  for (const x of [
    '',
    '   ',
    undefined,
    null,
    true,
    '-1',
    -1,
    '2.5',
    2.5,
    'abc',
    NaN,
    Infinity,
    2 ** 53,
    '1e20',
  ]) {
    assert.deepStrictEqual(
      comDados({ estoque: x }),
      soErro('estoque', ERRO_ESTOQUE),
    );
  }
  assert.equal(comDados({ estoque: '0' }).produto.stock, 0);
  assert.equal(comDados({ estoque: '12' }).produto.stock, 12);
  assert.equal(
    comDados({ estoque: Number.MAX_SAFE_INTEGER }).produto.stock,
    Number.MAX_SAFE_INTEGER,
  );
  for (const x of ['-0', -0]) {
    assert.equal(Object.is(comDados({ estoque: x }).produto.stock, 0), true);
  }
});

test('VP10: agrega todos os erros, um por campo, na ordem do formulário', () => {
  const todos = {
    ok: false,
    erros: [
      { campo: 'nome', mensagem: ERRO_NOME },
      { campo: 'sku', mensagem: ERRO_SKU },
      { campo: 'categoria', mensagem: ERRO_CATEGORIA },
      { campo: 'preco', mensagem: E1 },
      { campo: 'estoque', mensagem: ERRO_ESTOQUE },
    ],
  };
  assert.deepStrictEqual(validarProduto({}, [], null), todos);
  assert.deepStrictEqual(validarProduto(null), todos);
  assert.deepStrictEqual(validarProduto(undefined, undefined), todos);
  const r = validarProduto(
    {
      nome: 'X',
      sku: 'inf-101',
      categoria: 'Outra',
      preco: 1.234,
      estoque: '-2',
    },
    PRODUTOS_EXEMPLO,
  );
  assert.deepStrictEqual(
    errosDe(r).map((e) => e.campo),
    ['sku', 'categoria', 'preco', 'estoque'],
  );
  assert.deepStrictEqual(
    errosDe(r).map((e) => e.mensagem),
    [skuRepetido(), ERRO_CATEGORIA, E3, ERRO_ESTOQUE],
  );
});

test('VP11: listas irregulares não lançam', () => {
  for (const produtos of [
    null,
    undefined,
    'x',
    {},
    [null, 5, 'a', [], { id: 3, sku: 7 }, { id: 4 }],
  ]) {
    assert.equal(comDados({}, produtos).ok, true);
  }
});

test('VP12: validarProduto é pura', () => {
  const d = congelarFundo({ ...DADOS_OK, sku: ' cab-001 ' });
  const lista = congelarFundo(structuredClone(PRODUTOS_EXEMPLO));
  const dCopia = structuredClone(d);
  const listaCopia = structuredClone(lista);
  const r1 = validarProduto(d, lista, null);
  const r2 = validarProduto(d, lista, null);
  assert.deepStrictEqual(d, dCopia);
  assert.deepStrictEqual(lista, listaCopia);
  assert.deepStrictEqual(r1, r2);
  assert.notStrictEqual(r1, r2);
  assert.notStrictEqual(r1.produto, r2.produto);
});

test('SD1: skusDuplicados lista os repetidos na ordem da 1ª ocorrência', () => {
  assert.deepStrictEqual(skusDuplicados(PRODUTOS_EXEMPLO), []);
  assert.deepStrictEqual(
    skusDuplicados([
      { sku: 'INF-101' },
      { sku: 'ace-1' },
      { sku: ' inf-101 ' },
      { sku: 'ACE-1' },
      { sku: 'ace-1 ' },
      { sku: 'X' },
    ]),
    [
      { sku: 'INF-101', quantidade: 2 },
      { sku: 'ACE-1', quantidade: 3 },
    ],
  );
});

test('SD2: skusDuplicados ignora entradas irregulares', () => {
  for (const x of [null, undefined, 'x', {}]) {
    assert.deepStrictEqual(skusDuplicados(x), []);
  }
  assert.deepStrictEqual(
    skusDuplicados([
      null,
      5,
      [],
      { sku: '' },
      { sku: '  ' },
      { sku: '' },
      { sku: 7 },
      { sku: 7 },
      {},
      {},
    ]),
    [],
  );
});

test('SD3: skusDuplicados é pura', () => {
  const lista = congelarFundo([{ sku: 'A' }, { sku: ' a ' }, { sku: 'B' }]);
  const copia = structuredClone(lista);
  const r1 = skusDuplicados(lista);
  const r2 = skusDuplicados(lista);
  assert.deepStrictEqual(lista, copia);
  assert.deepStrictEqual(r1, r2);
  assert.notStrictEqual(r1, r2);
});

test('VD12 (D3): SKU repetido não impede abrir os dados', () => {
  const dup = {
    products: [
      { ...prod(1, 'A'), sku: 'INF-101' },
      { ...prod(2, 'B'), sku: ' inf-101 ' },
    ],
    movements: [],
  };
  const r = validarDadosV15(dup);
  assert.equal(r.ok, true);
  assert.deepStrictEqual(r.dados.products, dup.products);
  const m = migrarV14paraV15({ products: dup.products, movements: [] });
  assert.equal(m.ok, true);
  assert.equal(m.dados.products.length, 2);
  assert.deepStrictEqual(skusDuplicados(r.dados.products), [
    { sku: 'INF-101', quantidade: 2 },
  ]);
});

// ---------- Cartão 22: ajuste de inventário ----------

const mouseAjuste = (stock = 3) => ({ id: 2, name: 'Mouse', stock });
const ajusteGravado = (extra = {}) => ({
  id: 9,
  produtoId: 2,
  type: 'ajuste',
  quantity: 5,
  saldoAnterior: 3,
  diferenca: 2,
  note: 'Contagem do inventário',
  date: '2026-12-01T10:00:00.000Z',
  ...extra,
});
const dadosComMov = (m) => ({
  products: [{ id: 2, name: 'Mouse', sku: 'ACE-1', stock: 5 }],
  movements: [m],
});

test('AJ1: aplicarAjuste calcula saldo, saldo anterior e diferença (positiva e negativa) sem alterar o produto', () => {
  const p = mouseAjuste(3);
  assert.deepStrictEqual(aplicarAjuste(p, 10, '  Contagem  '), {
    ok: true,
    estoque: 10,
    saldoAnterior: 3,
    diferenca: 7,
    motivo: 'Contagem',
  });
  assert.deepStrictEqual(aplicarAjuste(p, 0, 'Perda total'), {
    ok: true,
    estoque: 0,
    saldoAnterior: 3,
    diferenca: -3,
    motivo: 'Perda total',
  });
  assert.equal(p.stock, 3);
});

test('AJ2: aplicarAjuste recusa saldo inválido, igual ao atual e produto inválido', () => {
  for (const x of [-1, 1.5, '5', NaN, Infinity, null, undefined, 2 ** 53]) {
    const r = aplicarAjuste(mouseAjuste(), x, 'Motivo ok');
    assert.equal(r.ok, false, String(x));
    assert.equal(r.campo, 'quantidade', String(x));
  }
  assert.deepStrictEqual(aplicarAjuste(mouseAjuste(3), 3, 'Motivo ok'), {
    ok: false,
    campo: 'quantidade',
    erro: 'O saldo informado é igual ao atual; nada a ajustar.',
  });
  for (const p of [null, {}, { name: 'x', stock: -1 }, 'x']) {
    assert.equal(aplicarAjuste(p, 1, 'Motivo ok').campo, 'produto');
  }
});

test('AJ3: aplicarAjuste exige motivo de 3 a 200 caracteres (depois do trim)', () => {
  for (const m of [undefined, null, 5, '', '   ']) {
    assert.deepStrictEqual(aplicarAjuste(mouseAjuste(), 9, m), {
      ok: false,
      campo: 'motivo',
      erro: 'Informe o motivo do ajuste.',
    });
  }
  assert.equal(
    aplicarAjuste(mouseAjuste(), 9, ' ab ').erro,
    'O motivo deve ter pelo menos 3 caracteres.',
  );
  assert.equal(aplicarAjuste(mouseAjuste(), 9, 'abc').ok, true);
  assert.equal(aplicarAjuste(mouseAjuste(), 9, 'a'.repeat(200)).ok, true);
  const longo = aplicarAjuste(mouseAjuste(), 9, 'a'.repeat(201));
  assert.equal(longo.campo, 'motivo');
  assert.equal(longo.erro, 'O motivo pode ter no máximo 200 caracteres.');
  assert.equal(regras.MOTIVO_AJUSTE_MINIMO, 3);
  assert.equal(regras.MOTIVO_AJUSTE_MAXIMO, 200);
});

test('AJ8: previaAjuste mostra "antes → depois (diferença)" com sinal e devolve vazio para valor inválido', () => {
  assert.equal(regras.previaAjuste(3, 10), '3 → 10 (+7)');
  assert.equal(regras.previaAjuste(10, 8), '10 → 8 (−2)');
  assert.equal(regras.previaAjuste(4, 0), '4 → 0 (−4)');
  assert.equal(regras.previaAjuste(3, 3), '3 → 3 (0)');
  assert.equal(regras.previaAjuste(1000, 2500), '1.000 → 2.500 (+1.500)');
  for (const x of [-1, 2.5, NaN, Infinity, '7', null, undefined, 2 ** 53]) {
    assert.equal(regras.previaAjuste(3, x), '', String(x));
  }
  assert.equal(regras.previaAjuste(undefined, 5), '');
});

test('AJ4: rotuloTipoMovimentacao', () => {
  assert.equal(regras.rotuloTipoMovimentacao('entrada'), 'Entrada');
  assert.equal(regras.rotuloTipoMovimentacao('saida'), 'Saída');
  assert.equal(regras.rotuloTipoMovimentacao('ajuste'), 'Ajuste');
});

test('AJ5: validarDadosV15 aceita ajuste válido e dados antigos continuam válidos', () => {
  assert.equal(validarDadosV15(dadosComMov(ajusteGravado())).ok, true);
  const zerado = ajusteGravado({
    quantity: 0,
    saldoAnterior: 4,
    diferenca: -4,
  });
  assert.equal(validarDadosV15(dadosComMov(zerado)).ok, true);
  for (const type of ['entrada', 'saida']) {
    const antigo = {
      id: 1,
      produtoId: 2,
      type,
      quantity: 2,
      note: '',
      date: 'x',
    };
    assert.equal(validarDadosV15(dadosComMov(antigo)).ok, true);
  }
});

test('AJ6: validarDadosV15 recusa ajuste malformado', () => {
  const ruins = [
    { saldoAnterior: undefined },
    { diferenca: undefined },
    { diferenca: 3 },
    { quantity: -1, diferenca: -4 },
    { quantity: 1.5, diferenca: -1.5 },
    { saldoAnterior: -1, diferenca: 6 },
    { note: '' },
    { note: 'ab' },
    { note: 'a'.repeat(201) },
    { note: ' com espaços ' },
    { note: 5 },
    { date: 5 },
    { date: undefined },
    { quantity: undefined },
  ];
  for (const extra of ruins) {
    const m = { ...ajusteGravado(), ...extra };
    for (const k of Object.keys(m)) if (m[k] === undefined) delete m[k];
    assert.equal(
      validarDadosV15(dadosComMov(m)).ok,
      false,
      JSON.stringify(extra),
    );
  }
  const outro = { id: 1, produtoId: 2, type: 'troca', quantity: 1 };
  assert.equal(validarDadosV15(dadosComMov(outro)).ok, false);
});

test('AJ7: contarMovimentacoes conta os ajustes do produto', () => {
  const movs = [
    ajusteGravado(),
    ajusteGravado({ id: 10 }),
    ajusteGravado({ id: 11, produtoId: 3 }),
  ];
  assert.equal(contarMovimentacoes(movs, { id: 2 }), 2);
});

// ---- Cartão 11: estoque mínimo por consumo médio e prazo de reposição ----

const HOJE = new Date('2026-12-01T12:00:00Z');
const diasAtras = (n) => new Date(HOJE.getTime() - n * 86400000).toISOString();
const mov = (produtoId, quantity, dias, type = 'saida') => ({
  id: 1,
  produtoId,
  type,
  quantity,
  note: '',
  date: diasAtras(dias),
});
const consumo = (id, movs, dias, hoje = HOJE) =>
  regras.calcularConsumoMedioDiario(id, movs, dias, hoje);

test('EM1: constantes do estoque mínimo', () => {
  assert.equal(regras.ESTOQUE_MINIMO_PADRAO, 5);
  assert.equal(regras.JANELA_CONSUMO_DIAS, 30);
  assert.equal(regras.PRAZO_REPOSICAO_MAXIMO, 365);
  assert.equal(regras.PRAZO_REPOSICAO_PADRAO, 7);
  assert.equal(regras.DIAS_SEGURANCA_PADRAO, 3);
  assert.equal(regras.HISTORICO_MINIMO_DIAS, 7);
});

test('EM2: exemplo do cartão (60 saídas em 30 dias, prazo 7, segurança 6 -> 20)', () => {
  const movs = [mov(1, 30, 20), mov(1, 30, 10)];
  assert.equal(consumo(1, movs), 2);
  const r = regras.calcularEstoqueMinimo(
    { id: 1, prazoReposicaoDias: 7, estoqueSeguranca: 6 },
    movs,
    { hoje: HOJE },
  );
  assert.deepStrictEqual(r, {
    estoqueMinimo: 20,
    origem: 'calculado',
    consumoMedioDiario: 2,
    dias: 30,
    prazoReposicaoDias: 7,
    estoqueSeguranca: 6,
  });
});

test('EM3: padrões de prazo (7) e segurança (ceil(consumo x 3)), sem erro de ponto flutuante', () => {
  // 10 saídas em 30 dias: 1/3 por dia -> segurança ceil(1) = 1; ceil(7/3 + 1) = 4
  const r = regras.calcularEstoqueMinimo({ id: 1 }, [mov(1, 10, 15)], {
    hoje: HOJE,
  });
  assert.equal(r.origem, 'calculado');
  assert.equal(r.prazoReposicaoDias, 7);
  assert.equal(r.estoqueSeguranca, 1);
  assert.equal(r.estoqueMinimo, 4);
  // 3/30 x 10 = 1,0000000000000002 em ponto flutuante: continua 1
  const r2 = regras.calcularEstoqueMinimo(
    { id: 1, prazoReposicaoDias: 10, estoqueSeguranca: 0 },
    [mov(1, 3, 15)],
    { hoje: HOJE },
  );
  assert.equal(r2.estoqueMinimo, 1);
});

test('EM4: janela de consumo, saída com exatamente 30 dias conta e com 31 não', () => {
  assert.equal(consumo(1, [mov(1, 30, 30)]), 1);
  assert.equal(consumo(1, [mov(1, 30, 31)]), 0);
  assert.equal(consumo(1, [mov(1, 30, 0)]), 1);
  assert.equal(consumo(1, [mov(1, 30, -1)]), 0); // no futuro não conta
  assert.equal(consumo(1, [mov(1, 10, 5)], 10), 1);
  assert.equal(consumo(1, [mov(1, 10, 11)], 10), 0);
  assert.equal(consumo(1, [mov(1, 30, 5)], 0), 1); // dias inválido usa 30
  assert.equal(consumo(1, [mov(1, 30, 5)], 'x'), 1);
});

test('EM5: só saídas do produto contam (entradas, outros tipos e outros produtos não)', () => {
  const movs = [
    mov(1, 30, 5),
    mov(1, 99, 5, 'entrada'),
    mov(1, 99, 5, 'ajuste'),
    mov(2, 99, 5),
  ];
  assert.equal(consumo(1, movs), 1);
  assert.equal(consumo(3, movs), 0);
});

test('EM6: histórico < 7 dias usa o mínimo manual ou o padrão', () => {
  const movs = [mov(1, 60, 6)];
  const sem = regras.calcularEstoqueMinimo({ id: 1 }, movs, { hoje: HOJE });
  assert.equal(sem.origem, 'padrao');
  assert.equal(sem.estoqueMinimo, 5);
  const manual = regras.calcularEstoqueMinimo(
    { id: 1, estoqueMinimoManual: 9 },
    movs,
    { hoje: HOJE },
  );
  assert.equal(manual.origem, 'manual');
  assert.equal(manual.estoqueMinimo, 9);
  // com 7 dias exatos já calcula
  const sete = regras.calcularEstoqueMinimo({ id: 1 }, [mov(1, 60, 7)], {
    hoje: HOJE,
  });
  assert.equal(sete.origem, 'calculado');
  // a 1ª movimentação pode ser uma entrada antiga
  const comEntrada = regras.calcularEstoqueMinimo(
    { id: 1 },
    [mov(1, 5, 20, 'entrada'), mov(1, 60, 3)],
    { hoje: HOJE },
  );
  assert.equal(comEntrada.origem, 'calculado');
});

test('EM7: sem saídas na janela usa manual ou padrão; manual 0 vale', () => {
  const antigas = [mov(1, 50, 40)];
  assert.equal(
    regras.calcularEstoqueMinimo({ id: 1 }, antigas, { hoje: HOJE }).origem,
    'padrao',
  );
  const zero = regras.calcularEstoqueMinimo(
    { id: 1, estoqueMinimoManual: 0 },
    [],
    { hoje: HOJE },
  );
  assert.equal(zero.origem, 'manual');
  assert.equal(zero.estoqueMinimo, 0);
});

test('EM8: entradas inválidas não lançam e caem no padrão', () => {
  const r = regras.calcularEstoqueMinimo(null, null, {});
  assert.equal(r.origem, 'padrao');
  assert.equal(r.estoqueMinimo, 5);
  const movs = [mov(1, 60, 20)];
  assert.equal(
    regras.calcularEstoqueMinimo({ id: 1 }, movs, {}).origem,
    'padrao',
  );
  assert.equal(
    regras.calcularEstoqueMinimo({ id: 1 }, movs, { hoje: 'ontem' }).origem,
    'padrao',
  );
  const sujas = [
    null,
    3,
    { produtoId: 1, type: 'saida', quantity: -5, date: diasAtras(9) },
    { produtoId: 1, type: 'saida', quantity: 5, date: 'x' },
  ];
  assert.equal(consumo(1, sujas), 0);
  assert.equal(consumo(1, 'x'), 0);
  // prazo e segurança inválidos no produto voltam ao padrão
  const inv = regras.calcularEstoqueMinimo(
    { id: 1, prazoReposicaoDias: 0, estoqueSeguranca: -1 },
    [mov(1, 30, 20)],
    { hoje: HOJE },
  );
  assert.equal(inv.prazoReposicaoDias, 7);
  assert.equal(inv.estoqueSeguranca, 3);
  // hoje aceita Date, número e ISO
  for (const h of [HOJE, HOJE.getTime(), HOJE.toISOString()]) {
    assert.equal(consumo(1, [mov(1, 30, 3)], 30, h), 1);
  }
});

test('EM9: obterSituacao, estoque 0 e a regra <= (calculado/manual) contra < (padrão)', () => {
  const calc = { estoqueMinimo: 20, origem: 'calculado' };
  const man = { estoqueMinimo: 8, origem: 'manual' };
  const pad = { estoqueMinimo: 5, origem: 'padrao' };
  const s = (stock, m) => regras.obterSituacao({ stock }, m);
  assert.deepStrictEqual(s(0, calc), { rotulo: 'Sem estoque', classe: 'zero' });
  assert.deepStrictEqual(s(0, pad), { rotulo: 'Sem estoque', classe: 'zero' });
  assert.equal(s(20, calc).classe, 'low');
  assert.equal(s(21, calc).classe, 'good');
  assert.equal(s(21, calc).rotulo, 'Disponível');
  assert.equal(s(8, man).classe, 'low');
  assert.equal(s(9, man).classe, 'good');
  assert.equal(s(4, pad).classe, 'low');
  assert.equal(s(5, pad).classe, 'good'); // v1.5: 5 continua Disponível
  assert.equal(s(0, { estoqueMinimo: 0, origem: 'manual' }).classe, 'zero');
  assert.equal(s(1, { estoqueMinimo: 0, origem: 'manual' }).classe, 'good');
  // sem resultado: usa o mínimo padrão (5)
  for (const stock of [0, 4, 5, 6]) {
    assert.equal(
      s(stock).classe,
      stock === 0 ? 'zero' : stock < 5 ? 'low' : 'good',
    );
  }
  assert.notStrictEqual(s(0, calc), s(0, calc));
});

test('EM10: produtosEmAlertaComMinimo ordena por saldo e respeita o mínimo calculado', () => {
  const produtos = [
    { id: 1, stock: 15 }, // mínimo calculado 20: alerta
    { id: 2, stock: 5 }, // mínimo padrão: 5 não é baixo
    { id: 3, stock: 0 },
    { id: 4, stock: 4 },
  ];
  const movs = [mov(1, 60, 10)];
  const r = regras.produtosEmAlertaComMinimo(produtos, movs, HOJE);
  assert.deepStrictEqual(
    r.map((p) => p.id),
    [3, 4, 1],
  );
  assert.deepStrictEqual(
    regras.produtosEmAlertaComMinimo(null, movs, HOJE),
    [],
  );
  assert.equal(produtos.length, 4);
});

test('EM11: validarProduto aceita e valida os campos opcionais do estoque mínimo', () => {
  const base = {
    nome: 'Mouse',
    sku: 'ACE-1',
    categoria: 'Acessórios',
    preco: 10,
    estoque: 3,
  };
  const sem = regras.validarProduto(base, [], null);
  assert.equal(sem.ok, true);
  assert.deepStrictEqual(Object.keys(sem.produto), [
    'name',
    'sku',
    'category',
    'price',
    'stock',
  ]);
  const com = regras.validarProduto(
    {
      ...base,
      prazoReposicaoDias: 14,
      estoqueSeguranca: '0',
      estoqueMinimoManual: 12,
    },
    [],
    null,
  );
  assert.equal(com.ok, true);
  assert.equal(com.produto.prazoReposicaoDias, 14);
  assert.equal(com.produto.estoqueSeguranca, 0);
  assert.equal(com.produto.estoqueMinimoManual, 12);
  const nulos = regras.validarProduto(
    { ...base, prazoReposicaoDias: null, estoqueSeguranca: '' },
    [],
    null,
  );
  assert.equal(nulos.ok, true);
  assert.equal('prazoReposicaoDias' in nulos.produto, false);
  const invalidos = [
    ['prazoReposicaoDias', 0],
    ['prazoReposicaoDias', 366],
    ['prazoReposicaoDias', 1.5],
    ['prazoReposicaoDias', 'abc'],
    ['estoqueSeguranca', -1],
    ['estoqueSeguranca', true],
    ['estoqueMinimoManual', -3],
    ['estoqueMinimoManual', NaN],
  ];
  for (const [campo, valor] of invalidos) {
    const r = regras.validarProduto({ ...base, [campo]: valor }, [], null);
    assert.equal(r.ok, false, `${campo}=${valor}`);
    assert.deepStrictEqual(
      r.erros.map((e) => e.campo),
      [campo],
    );
  }
});

test('EM12: validarDadosV15 aceita os campos opcionais e recusa valores inválidos', () => {
  const dados = (extra) => ({
    products: [{ id: 1, name: 'A', sku: 'A-1', stock: 1, ...extra }],
    movements: [],
  });
  assert.equal(validarDadosV15(dados({})).ok, true);
  const ok = validarDadosV15(
    dados({
      prazoReposicaoDias: 10,
      estoqueSeguranca: 2,
      estoqueMinimoManual: 0,
    }),
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.dados.products[0].prazoReposicaoDias, 10);
  for (const extra of [
    { prazoReposicaoDias: 0 },
    { estoqueSeguranca: -2 },
    { estoqueMinimoManual: 'muito' },
  ]) {
    assert.deepStrictEqual(validarDadosV15(dados(extra)), {
      ok: false,
      erro: 'Lista de produtos inválida.',
    });
  }
});

// ---- Integração dos cartões 11 e 24: a Situação do CSV usa o estoque mínimo ----

test('INT1: montarCsvProdutos com movimentações e data usa o estoque mínimo (cartão 11)', () => {
  const p = {
    id: 1,
    name: 'Cabo',
    sku: 'ACE-1',
    category: 'Acessórios',
    price: 10,
    stock: 6,
    estoqueMinimoManual: 10,
  };
  const situacao = (csv) => csv.split('\r\n')[1].split(';').at(-1);
  // Sem opções: regra antiga (6 não é menor que 5) -> Disponível.
  assert.equal(situacao(montarCsvProdutos([p])), '"Disponível"');
  // Com opções: mínimo manual 10, 6 <= 10 -> Estoque baixo, igual à tela.
  const hoje = new Date('2026-12-01T12:00:00Z');
  assert.equal(
    situacao(montarCsvProdutos([p], { movimentacoes: [], hoje })),
    '"Estoque baixo"',
  );
  // Data inválida cai na regra antiga, sem erro.
  assert.equal(
    situacao(
      montarCsvProdutos([p], { movimentacoes: [], hoje: new Date('x') }),
    ),
    '"Disponível"',
  );
});

// ---- Cartão 11 (#13): campos do estoque mínimo em validarProduto ----
const baseEmn = {
  nome: 'Cabo',
  sku: 'CAB-1',
  categoria: 'Acessórios',
  preco: 10,
  estoque: 1,
};
const validarEmn = (extra) =>
  regras.validarProduto({ ...baseEmn, ...extra }, []);

test('VEM1: prazo de reposição aceita 1 e 365 e recusa 0, 366 e 1.5', () => {
  for (const [v, esperado] of [
    [1, 1],
    [365, 365],
    ['30', 30],
  ]) {
    const r = validarEmn({ prazoReposicaoDias: v });
    assert.equal(r.ok, true, String(v));
    assert.equal(r.produto.prazoReposicaoDias, esperado);
  }
  for (const v of [0, 366, 1.5, 'abc', -1]) {
    const r = validarEmn({ prazoReposicaoDias: v });
    assert.equal(r.ok, false, String(v));
    assert.deepEqual(
      r.erros.map((e) => e.campo),
      ['prazoReposicaoDias'],
    );
    assert.equal(
      r.erros[0].mensagem,
      'Informe o prazo de reposição em dias, um inteiro de 1 a 365.',
    );
  }
});

test('VEM2: segurança e mínimo manual aceitam 0 e recusam -1 e 1.5', () => {
  for (const campo of ['estoqueSeguranca', 'estoqueMinimoManual']) {
    const ok = validarEmn({ [campo]: 0 });
    assert.equal(ok.ok, true, campo);
    assert.equal(ok.produto[campo], 0);
    for (const v of [-1, 1.5]) {
      const r = validarEmn({ [campo]: v });
      assert.equal(r.ok, false, `${campo} ${v}`);
      assert.deepEqual(
        r.erros.map((e) => e.campo),
        [campo],
      );
    }
  }
});

test('VEM3: vazio, null e espaços valem como ausente e não entram no produto', () => {
  for (const v of ['', null, '  ', undefined]) {
    const r = validarEmn({
      prazoReposicaoDias: v,
      estoqueSeguranca: v,
      estoqueMinimoManual: v,
    });
    assert.equal(r.ok, true, String(v));
    for (const c of [
      'prazoReposicaoDias',
      'estoqueSeguranca',
      'estoqueMinimoManual',
    ])
      assert.equal(c in r.produto, false, `${c} ${v}`);
  }
});
