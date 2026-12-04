const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criarApp } = require('../../server/app.js');
const {
  criarRepositorio,
  interpretar,
} = require('../../server/src/repositories/dados.repository.js');

/**
 * Sobe o app em uma porta livre, com uma pasta de dados temporária nova.
 * Use `await servidor.fechar()` no fim (ou t.after).
 * `agora` fixa o "hoje" do estoque mínimo (cartão 11); o padrão é 2026-11-20,
 * dois dias depois das movimentações de exemplo (histórico < 7 dias: mínimo padrão),
 * para o resultado não depender do dia em que o teste roda.
 */
async function iniciarServidor({
  agora = () => new Date('2026-11-20T12:00:00'),
  demo = true,
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-api-'));
  const repositorio = criarRepositorio({ dir });
  repositorio.carregar();
  const servidor = await new Promise((resolve) => {
    const s = criarApp({
      repositorio,
      agora,
      demo: demo === null ? undefined : demo,
    }).listen(0, '127.0.0.1', () => resolve(s));
  });
  const url = `http://127.0.0.1:${servidor.address().port}`;

  /** fetch + corpo JSON (ou null). Devolve { status, corpo, resposta }. */
  async function chamar(metodo, caminho, corpo, opcoes = {}) {
    const init = { method: metodo, headers: { ...opcoes.headers } };
    if (corpo !== undefined) {
      init.body = opcoes.bruto ? corpo : JSON.stringify(corpo);
      init.headers['Content-Type'] = 'application/json';
    }
    const resposta = await fetch(url + caminho, init);
    const texto = await resposta.text();
    let json = null;
    try {
      json = texto ? JSON.parse(texto) : null;
    } catch {
      json = null;
    }
    return { status: resposta.status, corpo: json, texto, resposta };
  }

  return {
    url,
    dir,
    repositorio,
    chamar,
    get: (caminho) => chamar('GET', caminho),
    post: (caminho, corpo) => chamar('POST', caminho, corpo),
    put: (caminho, corpo) => chamar('PUT', caminho, corpo),
    delete: (caminho) => chamar('DELETE', caminho),
    /** Texto bruto de dados.js, para provar que o arquivo não mudou. */
    textoDoArquivo: () => fs.readFileSync(path.join(dir, 'dados.js'), 'utf8'),
    /** Conteúdo de dados.js já interpretado. */
    dadosDoArquivo: () =>
      interpretar(fs.readFileSync(path.join(dir, 'dados.js'), 'utf8')),
    async fechar() {
      await new Promise((resolve) => {
        servidor.closeAllConnections();
        servidor.close(resolve);
      });
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

const produtoValido = (extra = {}) => ({
  nome: 'Cabo HDMI 2m',
  sku: 'ACE-300',
  categoria: 'Acessórios',
  preco: 39.9,
  estoque: 10,
  ...extra,
});

module.exports = { iniciarServidor, produtoValido };
