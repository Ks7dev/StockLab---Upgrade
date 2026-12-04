const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const SERVER = path.resolve(__dirname, '..', '..', 'server', 'server.js');

// Sobe o processo real (server/server.js) em porta livre (PORT=0) e pasta de dados
// temporária; devolve a URL lida do "StockLab no ar" e o stdout acumulado.
async function subir(t, { args = [], env = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-proc-'));
  const ambiente = {
    ...process.env,
    PORT: '0',
    STOCKLAB_DADOS_DIR: dir,
    ...env,
  };
  delete ambiente.STOCKLAB_DEMO;
  Object.assign(ambiente, env);
  const filho = spawn(process.execPath, [SERVER, ...args], {
    env: ambiente,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let saida = '';
  filho.stdout.on('data', (d) => (saida += d));
  filho.stderr.on('data', (d) => (saida += d));
  t.after(async () => {
    if (filho.exitCode === null) {
      const fim = new Promise((r) => filho.once('exit', r));
      filho.kill('SIGTERM');
      await fim;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const url = await new Promise((resolve, reject) => {
    const limite = setTimeout(
      () => reject(new Error(`servidor não subiu: ${saida}`)),
      15000,
    );
    const ver = () => {
      const m = saida.match(/StockLab no ar: (http:\/\/\S+)/);
      if (m) {
        clearTimeout(limite);
        resolve(m[1]);
      }
    };
    filho.stdout.on('data', ver);
    filho.once('exit', () => reject(new Error(`servidor saiu: ${saida}`)));
  });
  // A linha de aviso sai logo depois da URL: espera até 3 s por ela.
  async function esperar(regex) {
    for (let i = 0; i < 60 && !regex.test(saida); i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return regex.test(saida);
  }
  return { url, saida: () => saida, esperar };
}

const restaurar = (url) =>
  fetch(url + '/api/dados/restaurar', { method: 'POST' });

test('server.js sem --demo: aviso ausente e restaurar é 403', async (t) => {
  const s = await subir(t);
  await s.esperar(/Dados: /);
  assert.doesNotMatch(s.saida(), /Modo demonstração LIGADO/);
  const r = await restaurar(s.url);
  assert.equal(r.status, 403);
  assert.match((await r.json()).erro.mensagem, /STOCKLAB_DEMO=1/);
});

test('server.js com --demo: avisa "Modo demonstração LIGADO" e restaurar é 200', async (t) => {
  const s = await subir(t, { args: ['--demo'] });
  assert.ok(await s.esperar(/Modo demonstração LIGADO/), s.saida());
  assert.equal((await restaurar(s.url)).status, 200);
});

test('server.js com STOCKLAB_DEMO=1 equivale a --demo; com 0 continua desligado', async (t) => {
  const ligado = await subir(t, { env: { STOCKLAB_DEMO: '1' } });
  assert.ok(await ligado.esperar(/Modo demonstração LIGADO/), ligado.saida());
  assert.equal((await restaurar(ligado.url)).status, 200);
  const desligado = await subir(t, { env: { STOCKLAB_DEMO: '0' } });
  assert.equal((await restaurar(desligado.url)).status, 403);
});
