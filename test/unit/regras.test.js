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
      erro: 'Tipo de operação inválido.',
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
    erro: 'Tipo de operação inválido.',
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

test('U20: API exporta aplicarMovimentacao, calcularValorEmEstoque, validarPreco, contarMovimentacoes, migrarV14paraV15, validarDadosV15 e produtoDaMovimentacao (nesta ordem) e o objeto é congelado', () => {
  const nomes = [
    'aplicarMovimentacao',
    'calcularValorEmEstoque',
    'validarPreco',
    'contarMovimentacoes',
    'migrarV14paraV15',
    'validarDadosV15',
    'produtoDaMovimentacao',
  ];
  for (const nome of nomes) {
    assert.equal(typeof regras[nome], 'function', nome);
  }
  assert.deepStrictEqual(Object.keys(regras), nomes);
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
