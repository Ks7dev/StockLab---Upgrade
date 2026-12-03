const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  criarRepositorio,
  interpretar,
} = require('../../server/src/repositories/dados.repository.js');
const { dadosExemplo } = require('../../server/src/dados-exemplo.js');
const { ErroDadosCorrompidos } = require('../../server/src/utils/erros.js');

function pastaTemporaria(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-repo-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const lerArquivo = (dir) =>
  interpretar(fs.readFileSync(path.join(dir, 'dados.js'), 'utf8'));

test('R1: sem dados.js, cria o arquivo a partir dos dados de exemplo', (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  assert.deepEqual(repo.obterEstado(), dadosExemplo());
  assert.deepEqual(lerArquivo(dir), dadosExemplo());
  const texto = fs.readFileSync(path.join(dir, 'dados.js'), 'utf8');
  assert.ok(texto.startsWith('module.exports = {'));
  assert.ok(texto.endsWith('};\n'));
});

test('R2: grava e recarrega os mesmos dados (inclusive em um repositório novo)', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  await repo.atualizar((e) => {
    e.products[0].stock = 99;
    e.products.push({
      id: e.proximoIdProduto,
      name: 'Água "gelada" ; \\ ç',
      sku: 'X-1',
      category: 'Escritório',
      price: 1.5,
      stock: 1,
    });
    e.proximoIdProduto += 1;
  });
  const esperado = repo.obterEstado();
  assert.equal(esperado.products[0].stock, 99);
  assert.deepEqual(lerArquivo(dir), esperado);
  const outro = criarRepositorio({ dir });
  outro.carregar();
  assert.deepEqual(outro.obterEstado(), esperado);
});

test('R3: a gravação é atômica e não deixa dados.js.tmp', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  await repo.atualizar((e) => {
    e.products[0].stock += 1;
  });
  assert.equal(fs.existsSync(path.join(dir, 'dados.js.tmp')), false);
  assert.ok(fs.existsSync(path.join(dir, 'dados.js')));
});

test('R4: mantém no máximo 10 backups, os mais recentes', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  for (let i = 1; i <= 15; i += 1) {
    await repo.atualizar((e) => {
      e.products[0].stock = 1000 + i;
    });
  }
  const pasta = path.join(dir, 'backup');
  const nomes = fs.readdirSync(pasta);
  assert.equal(nomes.length, 10);
  for (const nome of nomes)
    assert.match(nome, /^dados-\d{8}-\d{6}(-\d{3})?\.js$/);
  // O backup mais recente guarda o estado anterior à última gravação (stock 1014).
  const maisNovo = nomes
    .map((n) => n.slice(0, -3))
    .sort()
    .at(-1);
  const copia = interpretar(
    fs.readFileSync(path.join(pasta, `${maisNovo}.js`), 'utf8'),
  );
  assert.equal(copia.products[0].stock, 1014);
});

test('R5: 20 atualizações simultâneas somam exatamente +20 (fila)', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  const antes = repo.obterEstado().products[0].stock;
  await Promise.all(
    Array.from({ length: 20 }, () =>
      repo.atualizar(async (e) => {
        const atual = e.products[0].stock;
        await new Promise((r) => setTimeout(r, 2)); // abre espaço para intercalar
        e.products[0].stock = atual + 1;
      }),
    ),
  );
  assert.equal(repo.obterEstado().products[0].stock, antes + 20);
  assert.equal(lerArquivo(dir).products[0].stock, antes + 20);
});

test('R6: erro dentro da mutação não grava nem altera a memória', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  const antes = fs.readFileSync(path.join(dir, 'dados.js'), 'utf8');
  await assert.rejects(
    repo.atualizar((e) => {
      e.products[0].stock = 5000;
      throw new Error('falhou');
    }),
    /falhou/,
  );
  assert.equal(repo.obterEstado().products[0].stock, 7);
  assert.equal(fs.readFileSync(path.join(dir, 'dados.js'), 'utf8'), antes);
  // A fila continua funcionando depois do erro.
  await repo.atualizar((e) => {
    e.products[0].stock = 8;
  });
  assert.equal(repo.obterEstado().products[0].stock, 8);
});

test('R7: obterEstado devolve cópia (mexer nela não altera a memória)', (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  repo.obterEstado().products.length = 0;
  assert.equal(repo.obterEstado().products.length, 8);
});

test('R8: restaurar troca os dados e grava', async (t) => {
  const dir = pastaTemporaria(t);
  const repo = criarRepositorio({ dir });
  repo.carregar();
  await repo.atualizar((e) => {
    e.products.length = 1;
  });
  await repo.restaurar(dadosExemplo());
  assert.deepEqual(repo.obterEstado(), dadosExemplo());
  assert.deepEqual(lerArquivo(dir), dadosExemplo());
});

test('R9: arquivo corrompido: lança erro, preserva o original e guarda uma cópia', (t) => {
  const dir = pastaTemporaria(t);
  const conteudo = 'module.exports = { "products": [ ';
  fs.writeFileSync(path.join(dir, 'dados.js'), conteudo);
  const repo = criarRepositorio({ dir });
  assert.throws(
    () => repo.carregar(),
    (erro) =>
      erro instanceof ErroDadosCorrompidos && /dados\.js/.test(erro.message),
  );
  assert.equal(fs.readFileSync(path.join(dir, 'dados.js'), 'utf8'), conteudo);
  const copias = fs
    .readdirSync(dir)
    .filter((n) => n.startsWith('dados.js.corrompido-'));
  assert.equal(copias.length, 1);
  assert.equal(fs.readFileSync(path.join(dir, copias[0]), 'utf8'), conteudo);
  assert.throws(() => repo.obterEstado(), /não carregado/);
});

test('R10: arquivo com formato inválido ou código executável é recusado sem executar', (t) => {
  const dir = pastaTemporaria(t);
  const marca = path.join(dir, 'executou.txt');
  const malicioso = `module.exports = require('fs').writeFileSync(${JSON.stringify(marca)}, 'x');`;
  fs.writeFileSync(path.join(dir, 'dados.js'), malicioso);
  assert.throws(
    () => criarRepositorio({ dir }).carregar(),
    ErroDadosCorrompidos,
  );
  assert.equal(fs.existsSync(marca), false);
  assert.equal(fs.readFileSync(path.join(dir, 'dados.js'), 'utf8'), malicioso);

  fs.rmSync(path.join(dir, 'dados.js'));
  fs.writeFileSync(
    path.join(dir, 'dados.js'),
    'module.exports = {"products":"x"};',
  );
  assert.throws(
    () => criarRepositorio({ dir }).carregar(),
    ErroDadosCorrompidos,
  );
});

test('R11: aceita o arquivo escrito à mão sem ponto e vírgula final e com BOM', (t) => {
  const dir = pastaTemporaria(t);
  fs.writeFileSync(
    path.join(dir, 'dados.js'),
    '﻿module.exports = ' + JSON.stringify(dadosExemplo()) + '\n',
  );
  const repo = criarRepositorio({ dir });
  repo.carregar();
  assert.deepEqual(repo.obterEstado(), dadosExemplo());
});
