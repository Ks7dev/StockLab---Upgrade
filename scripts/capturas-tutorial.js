'use strict';
/**
 * Gera as capturas de tela de docs/tutorial-de-uso.md em docs/img/tutorial/.
 *
 * Uso (na raiz do projeto, com `npm install` feito e o Chromium do Playwright
 * disponível, como nos testes de navegador):
 *
 *   node scripts/capturas-tutorial.js
 *
 * O script sobe um servidor próprio numa porta livre, com os dados de exemplo
 * numa pasta temporária (nada em server/data é tocado), cria usuários de
 * demonstração (admin, gestor e operador, todos fictícios) e fotografa cada
 * tela. Os dados vêm só do exemplo do projeto. As imagens versionadas foram
 * reduzidas depois (paleta de 128 cores, p.ex. com pngquant ou ImageMagick)
 * para ficar abaixo de ~110 KB; é opcional. Rode de novo sempre que a tela
 * mudar e confira as imagens antes de commitar.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criarApp } = require('../server/app.js');
const {
  criarRepositorio,
} = require('../server/src/repositories/dados.repository.js');
const { dadosExemplo } = require('../server/src/dados-exemplo.js');

const SAIDA = path.join(__dirname, '..', 'docs', 'img', 'tutorial');
// Dia fixo: o estoque mínimo e as datas da tela dependem de "hoje".
const DIA = '2026-11-20T12:00:00';
// Senha só das capturas (o app não tem senha padrão).
const SENHA = 'Senha-de-exemplo-1';
const SENHA_INICIAL = 'Senha-inicial-1';

function carregarPlaywright() {
  try {
    return require('playwright');
  } catch {
    throw new Error(
      'Playwright não encontrado. Rode `npm install` e `npm run setup:navegador`.',
    );
  }
}

async function subirServidor() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-capturas-'));
  const repositorio = criarRepositorio({ dir });
  repositorio.carregar();
  repositorio.restaurar(dadosExemplo());
  const http = await new Promise((resolve) => {
    const s = criarApp({
      repositorio,
      agora: () => new Date(DIA),
      demo: () => true,
    }).listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    url: `http://127.0.0.1:${http.address().port}/`,
    async fechar() {
      await new Promise((r) => {
        http.closeAllConnections();
        http.close(r);
      });
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function main() {
  fs.mkdirSync(SAIDA, { recursive: true });
  const { chromium } = carregarPlaywright();
  const servidor = await subirServidor();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: 'light',
    acceptDownloads: true,
  });
  await context.clock.install({ time: new Date(DIA) });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('Erro na página:', e));

  const esperarDados = async () => {
    await page.locator('#layout').waitFor();
    await page.locator('#carregando').waitFor({ state: 'hidden' });
  };
  const foto = async (nome, alvo) => {
    const arquivo = path.join(SAIDA, `${nome}.png`);
    await (typeof alvo === 'string' ? page.locator(alvo) : alvo).screenshot({
      path: arquivo,
      animations: 'disabled',
      caret: 'hide',
    });
    const kb = Math.round(fs.statSync(arquivo).size / 1024);
    console.log(`${nome}.png  ${kb} KB`);
  };
  const entrar = async (usuario, senha) => {
    await page.fill('#login-usuario', usuario);
    await page.fill('#login-senha', senha);
    await page.click('#login-enviar');
    await esperarDados();
  };
  const sair = async () => {
    await page.click('#logout-btn');
    await page.locator('#login-screen').waitFor();
  };
  const aba = (nome) => page.click(`.navegacao__link[data-tab="${nome}"]`);
  const config = (nome) => page.click(`#cfg-aba-${nome}`);
  // Fecha o aviso (toast) para não aparecer na foto.
  const limparAvisos = () =>
    page.evaluate(() => {
      document.getElementById('toast').replaceChildren();
      document.getElementById('toast').classList.remove('notificacao--visivel');
    });

  await page.goto(servidor.url);

  // 1. Primeiro acesso (formulário preenchido, antes de enviar).
  await page.locator('#primeiro-acesso').waitFor();
  await page.fill('#pa-senha', SENHA);
  await page.fill('#pa-confirmacao', SENHA);
  await foto('01-primeiro-acesso', '.login__cartao');
  await page.click('#pa-enviar');
  await esperarDados();

  // Usuários de demonstração, criados pelo administrador.
  await aba('perfil');
  await config('usuarios');
  for (const [usuario, nome, perfil] of [
    ['gestor', 'Gestor de Exemplo', 'gestor'],
    ['operador', 'Operador de Exemplo', 'operador'],
  ]) {
    await page.fill('#novo-usuario', usuario);
    await page.fill('#novo-nome', nome);
    await page.selectOption('#novo-perfil', perfil);
    await page.fill('#novo-senha', SENHA);
    await page.fill('#novo-confirmacao', SENHA);
    await page.click('#novo-usuario-criar');
    await page.waitForFunction(
      (u) => document.body.textContent.includes(`Usuário ${u} criado.`),
      usuario,
    );
  }
  await sair();

  // 2. Tela de entrada, com "Esqueci a senha" aberto.
  await page.fill('#login-usuario', 'operador');
  await page.fill('#login-senha', SENHA);
  await page.click('#login-esqueci');
  await foto('02-entrar', '.login__cartao');

  // ---- Operador ----
  await entrar('operador', SENHA);
  await limparAvisos();
  await foto('03-visao-geral', page); // janela inteira: menu, nome e Sair
  await aba('produtos');
  await foto('04-produtos-operador', '.principal');
  await aba('movimentacoes');
  await page.click('#move-btn');
  await page.selectOption('#move-product', '2');
  await page.selectOption('#move-type', 'saida');
  await page.fill('#move-quantity', '1');
  await page.fill('#move-note', 'Venda balcão');
  await foto('05-nova-movimentacao', '#movement-dialog');
  await page.click('#movement-dialog [data-close="movement-dialog"]');
  await aba('perfil');
  await foto('06-meu-perfil', '.principal');
  await sair();

  // ---- Gestor ----
  await entrar('gestor', SENHA);
  await aba('produtos');
  await foto('07-produtos-gestor', '.principal');
  await page.click('#add-btn');
  await page.fill('#input-name', 'Fone de ouvido');
  await page.fill('#input-sku', 'ACE-300');
  await page.fill('#input-price', '99.9');
  await page.fill('#input-stock', '10');
  await page.fill('#input-lead-time', '10');
  await page.fill('#input-safety', '4');
  await foto('08-novo-produto', '#product-dialog');
  await page.click('#product-dialog [data-close="product-dialog"]');
  await page.click('#product-table [data-ajustar="2"]');
  await page.fill('#ajuste-saldo', '5');
  await page.fill('#ajuste-motivo', 'Contagem mensal');
  await foto('09-ajuste-de-inventario', '#ajuste-dialog');
  await page.click('#ajuste-dialog [data-close="ajuste-dialog"]');
  await aba('perfil');
  await config('solicitar');
  await page.fill('#sol-nome', 'Pessoa da Equipe');
  await page.fill('#sol-usuario', 'pessoa.equipe');
  await page.fill(
    '#sol-motivo',
    'Vai ajudar a cadastrar os produtos novos da loja.',
  );
  await page.check('#sol-nivel-gestor_personalizado');
  await page.check('#sol-perm-movimentar');
  await page.check('#sol-perm-produto_editar');
  await foto('10-solicitar-acesso', '.principal');
  await page.click('#sol-enviar');
  await page.waitForFunction(() =>
    document.body.textContent.includes('Pedido enviado ao administrador.'),
  );
  await config('minhas');
  await limparAvisos();
  await foto('11-minhas-solicitacoes', '.principal');
  await sair();

  // ---- Administrador ----
  await entrar('admin', SENHA);
  await aba('perfil');
  await config('usuarios');
  await page.click('#int-lista [data-integrante-usuario="operador"]');
  await page.waitForSelector(
    '#int-lista [data-integrante-usuario="operador"][aria-pressed="true"]',
  );
  await page.check('#int-perm-exportar');
  await foto('12-usuarios-e-permissoes', '#painel-usuarios');
  await foto('13-padroes-por-perfil', '#painel-permissoes');
  await config('liberacao');
  await foto('14-liberacao-de-acesso', '.principal');

  // ---- Celular (390 px) ----
  // Mesmo navegador de antes (usuários salvos no localStorage): só a tela muda.
  const celular = await browser.newContext({
    storageState: await context.storageState(),
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'pt-BR',
    colorScheme: 'light',
  });
  await celular.clock.install({ time: new Date(DIA) });
  const m = await celular.newPage();
  await m.goto(servidor.url);
  await m.fill('#login-usuario', 'operador');
  await m.fill('#login-senha', SENHA);
  await m.click('#login-enviar');
  await m.locator('#carregando').waitFor({ state: 'hidden' });
  await m.click('.navegacao__link[data-tab="produtos"]');
  await m.screenshot({
    path: path.join(SAIDA, '15-celular-produtos.png'),
    animations: 'disabled',
  });
  console.log('15-celular-produtos.png');
  await celular.close();

  // 16. Servidor indisponível: as chamadas à API passam a falhar e a página é
  // recarregada (a sessão da aba continua; a leitura dos dados falha).
  await page.route('**/api/**', (rota) => rota.abort());
  await page.reload();
  await page.locator('#server-alert').waitFor({ state: 'visible' });
  await foto('16-servidor-indisponivel', '#server-alert');

  await browser.close();
  await servidor.fechar();
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
