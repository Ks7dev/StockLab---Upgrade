const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { iniciarServidor } = require('./ajuda.js');

// fetch não deixa escolher o Host; http.request deixa.
function pedir(s, host, caminho = '/api/categorias') {
  const { port } = new URL(s.url);
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: caminho, headers: { Host: host } },
      (res) => {
        let texto = '';
        res.on('data', (d) => (texto += d));
        res.on('end', () => resolve({ status: res.statusCode, texto }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

async function comServidor(t) {
  const s = await iniciarServidor();
  t.after(() => s.fechar());
  return s;
}

test('Host com nome que não é IP nem localhost é 403 (DNS rebinding), em qualquer rota', async (t) => {
  const s = await comServidor(t);
  for (const caminho of [
    '/api/categorias',
    '/',
    '/app.js',
    '/rota-que-nao-existe',
  ]) {
    const r = await pedir(s, 'evil.example:3000', caminho);
    assert.equal(r.status, 403, caminho);
    assert.match(
      JSON.parse(r.texto).erro.mensagem,
      /STOCKLAB_HOSTS_PERMITIDOS/,
    );
  }
  assert.equal((await pedir(s, 'evil.example')).status, 403);
  assert.equal((await pedir(s, 'localhost.evil.example:3000')).status, 403);
});

test('Host 127.0.0.1, localhost, IPv6 e IP de rede são aceitos', async (t) => {
  const s = await comServidor(t);
  const { port } = new URL(s.url);
  for (const host of [
    `127.0.0.1:${port}`,
    `localhost:${port}`,
    `LOCALHOST:${port}`,
    `[::1]:${port}`,
    '127.0.0.1',
    `192.168.0.10:${port}`,
  ]) {
    assert.equal((await pedir(s, host)).status, 200, host);
  }
});

test('nome em STOCKLAB_HOSTS_PERMITIDOS é aceito; os outros continuam recusados', async (t) => {
  const s = await comServidor(t);
  const anterior = process.env.STOCKLAB_HOSTS_PERMITIDOS;
  t.after(() => {
    if (anterior === undefined) delete process.env.STOCKLAB_HOSTS_PERMITIDOS;
    else process.env.STOCKLAB_HOSTS_PERMITIDOS = anterior;
  });
  process.env.STOCKLAB_HOSTS_PERMITIDOS = 'estoque.local, Loja.Casa';
  assert.equal((await pedir(s, 'estoque.local:3000')).status, 200);
  assert.equal((await pedir(s, 'loja.casa')).status, 200);
  assert.equal((await pedir(s, 'evil.example:3000')).status, 403);
  delete process.env.STOCKLAB_HOSTS_PERMITIDOS;
  assert.equal((await pedir(s, 'estoque.local:3000')).status, 403);
});
