'use strict';

const path = require('node:path');
const { criarApp } = require('./app.js');
const { criarRepositorio } = require('./src/repositories/dados.repository.js');

// Modo demonstração (habilita "restaurar dados"): `--demo` equivale a STOCKLAB_DEMO=1.
// Um argumento funciona igual no Windows e no Linux, sem cross-env.
if (process.argv.includes('--demo')) process.env.STOCKLAB_DEMO = '1';

const HOST = process.env.HOST || '127.0.0.1';
const PORT = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const DIR_DADOS =
  process.env.STOCKLAB_DADOS_DIR || path.join(__dirname, 'data');

if (!Number.isInteger(PORT) || PORT < 0 || PORT > 65535) {
  console.error(`PORT inválida: ${process.env.PORT}`);
  process.exit(1);
}

const repositorio = criarRepositorio({ dir: DIR_DADOS });
try {
  repositorio.carregar();
} catch (erro) {
  console.error(`\nERRO: ${erro.message}\n`);
  process.exit(1);
}

const servidor = criarApp({ repositorio }).listen(PORT, HOST, () => {
  const { port } = servidor.address();
  console.log(`StockLab no ar: http://${HOST}:${port}`);
  console.log(`Dados: ${repositorio.arquivo}`);
  if (process.env.STOCKLAB_DEMO === '1') {
    console.warn(
      'Modo demonstração LIGADO: "Restaurar dados" apaga os dados do servidor.',
    );
  }
  if (HOST !== '127.0.0.1' && HOST !== 'localhost') {
    console.warn(
      'ATENÇÃO: a API ainda não tem login. Não exponha este servidor na rede.',
    );
  }
});

servidor.on('error', (erro) => {
  console.error(`Não foi possível iniciar o servidor: ${erro.message}`);
  process.exit(1);
});

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => servidor.close(() => process.exit(0)));
}
