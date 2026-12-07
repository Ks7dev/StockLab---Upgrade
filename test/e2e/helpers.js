'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { after } = require('node:test');
const { criarApp } = require('../../server/app.js');
const {
  criarRepositorio,
} = require('../../server/src/repositories/dados.repository.js');
const { dadosExemplo } = require('../../server/src/dados-exemplo.js');

// Playwright é devDependency do projeto (`npm install`); se não houver cópia
// local, tenta uma instalação global como alternativa.
function carregarPlaywright() {
  try {
    return require('playwright');
  } catch {}
  try {
    const raizGlobal = execSync('npm root -g').toString().trim();
    return require(path.join(raizGlobal, 'playwright'));
  } catch {}
  throw new Error(
    'Playwright não encontrado. Rode `npm install` e depois `npm run setup:navegador` (baixa o Chromium usado pelos testes de navegador).',
  );
}

// Tenta o Chromium padrão do Playwright; só se falhar usa o Chromium do
// ambiente (/opt/pw-browsers/chromium, sem sandbox).
async function iniciarNavegador() {
  const { chromium } = carregarPlaywright();
  try {
    return await chromium.launch();
  } catch {
    return await chromium.launch({
      executablePath: '/opt/pw-browsers/chromium',
      args: ['--no-sandbox'],
    });
  }
}

const DIA_DOS_TESTES = '2026-11-20T12:00:00';

// ---- Servidor real por arquivo de teste (issue #17) ----
// O front só funciona com a API: cada arquivo de teste sobe o servidor de verdade
// (criarApp) numa porta livre, com os dados num diretório temporário. O servidor é
// criado no primeiro abrirApp e fechado quando o arquivo termina. Cada abrirApp volta
// os dados ao exemplo (ou semeia os do teste), então os testes não vazam estado.
// Semear = escrever pelo repositório (nunca pelo localStorage).
let servidor = null;
// Modo demonstração do servidor de teste: ligado, salvo { demo: false } no abrirApp.
let demoLigado = true;

async function subirServidor() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-e2e-'));
  const repositorio = criarRepositorio({ dir });
  repositorio.carregar();
  const http = await new Promise((resolve) => {
    const s = criarApp({
      repositorio,
      agora: () => new Date(DIA_DOS_TESTES),
      demo: () => demoLigado, // os testes restauram os dados de exemplo
    }).listen(0, '127.0.0.1', () => resolve(s));
  });
  const url = `http://127.0.0.1:${http.address().port}`;
  // fetch direto na API (fora do navegador): { status, corpo }.
  async function api(metodo, caminho, corpo) {
    const init = { method: metodo, headers: {} };
    if (corpo !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(corpo);
    }
    const r = await fetch(url + caminho, init);
    const texto = await r.text();
    return { status: r.status, corpo: texto ? JSON.parse(texto) : null };
  }
  return {
    url,
    dir,
    repositorio,
    api,
    // Substitui TODOS os dados do servidor pelos informados (passam pela validação do repositório).
    semear: (estado) => repositorio.restaurar(estado),
    restaurarExemplo: () => repositorio.restaurar(dadosExemplo()),
    // Para o servidor (os testes de "servidor indisponível") mantendo a porta reservada.
    async parar() {
      await new Promise((resolve) => {
        http.closeAllConnections();
        http.close(resolve);
      });
    },
    async fechar() {
      await this.parar().catch(() => {});
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function servidorDeTeste() {
  servidor ??= await subirServidor();
  return servidor;
}

// Atalhos para os testes lerem e semearem os dados DO SERVIDOR (nunca o localStorage).
// Estado atual guardado pelo servidor (cópia).
function estado() {
  return servidor.repositorio.obterEstado();
}
// Dados de exemplo (o que o servidor tem logo depois de abrirApp sem `dados`).
function exemplo() {
  return dadosExemplo();
}
// Substitui os dados do servidor no meio do teste (ex.: "outro navegador" alterou algo).
function semear(dados) {
  return servidor.semear(dados);
}
// Chamada direta à API (fora do navegador): { status, corpo }.
function api(metodo, caminho, corpo) {
  return servidor.api(metodo, caminho, corpo);
}

after(async () => {
  if (servidor) await servidor.fechar();
  servidor = null;
});

// Senha usada só pelos testes (o app não tem senha padrão).
const SENHA_ADMIN = 'Senha-de-teste-1';

// Contexto novo = localStorage e sessionStorage limpos = primeiro acesso.
// Por padrão cria a senha do admin e entra; { semLogin: true } para na tela de entrada.
// Opções: { semLogin, dados (estado a semear no servidor), mantemDados (não mexe nos dados),
// demo (padrão true; false desliga "restaurar dados" no servidor, como sem STOCKLAB_DEMO=1) }.
async function abrirApp(browser, opts = {}) {
  const {
    semLogin = false,
    dados,
    mantemDados = false,
    demo = true,
    ...contexto
  } = opts;
  demoLigado = demo;
  const srv = await servidorDeTeste();
  if (dados) await srv.semear(dados);
  else if (!mantemDados) await srv.restaurarExemplo();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
    ...contexto,
  });
  // Dia fixo (2 dias depois das movimentações de exemplo): o estoque mínimo
  // depende da data de hoje e o resultado do teste não pode mudar com o calendário.
  // O relógio segue andando a partir daí.
  await context.clock.install({ time: new Date(DIA_DOS_TESTES) });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e));
  await page.goto(srv.url + '/');
  if (!semLogin) await primeiroAcesso(page);
  return { context, page, erros, servidor: srv };
}

// Espera a leitura dos dados no servidor terminar (com sucesso ou não): "Carregando..." some.
async function aguardarDados(page) {
  await page.locator('#layout').waitFor();
  await page.locator('#carregando').waitFor({ state: 'hidden' });
}

// Recarrega a página (navegador novo na prática: os dados vêm do servidor) e espera os dados.
async function recarregar(page) {
  await page.reload();
  await aguardarDados(page);
}

async function primeiroAcesso(page, senha = SENHA_ADMIN) {
  await page.fill('#pa-senha', senha);
  await page.fill('#pa-confirmacao', senha);
  await page.click('#pa-enviar');
  await aguardarDados(page);
}

// Entra numa aba que já está na tela de login (ex.: segunda aba após goto).
async function entrar(page, usuario = 'admin', senha = SENHA_ADMIN) {
  await page.fill('#login-usuario', usuario);
  await page.fill('#login-senha', senha);
  await page.click('#login-enviar');
  await aguardarDados(page);
}

async function sair(page) {
  await page.click('#logout-btn');
  await page.locator('#login-screen').waitFor();
}

// Abre Configurações (menu) e, se informada, uma das abas: meu-perfil, usuarios,
// liberacao, solicitar ou minhas.
async function abrirConfiguracoes(page, aba) {
  await page.click('.navegacao__link[data-tab="perfil"]');
  if (aba) await page.click(`#cfg-aba-${aba}`);
}

// Aba Usuários e permissões: seleciona o usuário na lista (limpa busca e filtro)
// e devolve o detalhe, onde ficam perfil, situação, permissões e ações.
async function abrirIntegrante(page, usuario) {
  if (await page.locator('#int-busca').inputValue())
    await page.fill('#int-busca', '');
  await page.selectOption('#int-filtro', '');
  await page.click(`#int-lista [data-integrante-usuario="${usuario}"]`);
  await page.waitForSelector(
    `#int-lista [data-integrante-usuario="${usuario}"][aria-pressed="true"]`,
  );
  return page.locator('#int-detalhe');
}

// Contraste AA (4,5:1; 3:1 para texto grande) de todo texto visível, calculado na página.
function falhasDeContraste(page) {
  return page.evaluate(() => {
    const cor = (c) => {
      const p = c.match(/[\d.]+/g).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
    };
    const sobre = (f, b) => ({
      r: f.r * f.a + b.r * (1 - f.a),
      g: f.g * f.a + b.g * (1 - f.a),
      b: f.b * f.a + b.b * (1 - f.a),
    });
    const lum = ({ r, g, b }) => {
      const k = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b);
    };
    const fundo = (el) => {
      let base = { r: 255, g: 255, b: 255 };
      const cadeia = [];
      for (let e = el; e; e = e.parentElement) cadeia.unshift(e);
      for (const e of cadeia) {
        const c = cor(getComputedStyle(e).backgroundColor);
        if (c.a > 0) base = sobre(c, base);
      }
      return base;
    };
    const falhas = [];
    const andador = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (andador.nextNode()) {
      const texto = andador.currentNode.textContent.trim();
      const el = andador.currentNode.parentElement;
      if (!texto || !el || el.closest('[hidden], .oculto, .marca__icone'))
        continue;
      if (!el.getClientRects().length || el.closest('dialog:not([open])'))
        continue;
      if (el.closest('button:disabled') || el.disabled) continue;
      const cs = getComputedStyle(el);
      const b = fundo(el);
      const f = sobre(cor(cs.color), b);
      const [a, c] = [lum(f), lum(b)];
      const razao = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
      const px = parseFloat(cs.fontSize);
      const grande = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      if (razao < (grande ? 3 : 4.5))
        falhas.push(
          `${razao.toFixed(2)} ${el.tagName}.${el.className} "${texto.slice(0, 30)}"`,
        );
    }
    return falhas;
  });
}

async function abrirDialogoMovimentacao(page) {
  await page.click('.navegacao__link[data-tab="movimentacoes"]');
  await page.click('#move-btn');
}

// Espera terminar o envio em andamento (nenhum "Carregando..." visível). Chamar logo
// depois de clicar em salvar/excluir/restaurar: o clique já disparou a requisição.
function esperarEnvio(page) {
  return page.waitForFunction(() =>
    [...document.querySelectorAll('.carregando')].every((el) => el.hidden),
  );
}

async function registrarMovimentacao(page, { produtoId, tipo, quantidade }) {
  await abrirDialogoMovimentacao(page);
  await page.selectOption('#move-product', String(produtoId));
  await page.selectOption('#move-type', tipo);
  await page.fill('#move-quantity', String(quantidade));
  await page.click('#movement-form button[type="submit"]');
  await esperarEnvio(page);
}

async function texto(page, seletor) {
  return (await page.locator(seletor).first().textContent()).trim();
}

// Fila de avisos (issue #27): textos dos itens de #toast, do mais antigo ao mais novo.
function avisos(page) {
  return page.$$eval('#toast .notificacao__texto', (els) =>
    els.map((e) => e.textContent.trim()),
  );
}
// Texto do aviso mais recente ('' se a fila está vazia).
async function toast(page) {
  const lista = await avisos(page);
  return lista.length ? lista[lista.length - 1] : '';
}
// Espera o aviso mais recente ter exatamente este texto.
function esperarToast(page, esperado) {
  return page.waitForFunction((t) => {
    const itens = document.querySelectorAll('#toast .notificacao__texto');
    return itens.length > 0 && itens[itens.length - 1].textContent.trim() === t;
  }, esperado);
}
// Esvazia a fila (só nos testes: o app não tem estado fora do DOM).
function limparToasts(page) {
  return page.evaluate(() => {
    document.getElementById('toast').replaceChildren();
    document.getElementById('toast').classList.remove('notificacao--visivel');
  });
}

function linhaDoProduto(page, nome) {
  return page.locator('#product-table tr', { hasText: nome }).first();
}

async function saldoDe(page, nome) {
  const celula = linhaDoProduto(page, nome).locator('td').nth(3);
  return (await celula.textContent()).trim();
}

async function situacaoDe(page, nome) {
  const selo = linhaDoProduto(page, nome).locator('.selo');
  return (await selo.textContent()).trim();
}

function linhasHistorico(page) {
  return page.locator('#movement-table tr').count();
}

function dialogoDeProdutoAberto(page) {
  return page.$eval('#product-dialog', (el) => el.hasAttribute('open'));
}

function dialogoAberto(page) {
  return page.$eval('#movement-dialog', (el) => el.hasAttribute('open'));
}

// Exclusão com confirmação (issue #4): abre o diálogo da linha e confirma.
// Pré-condição: aba Produtos aberta.
async function abrirExclusao(page, id) {
  await page.click(`#product-table [data-remove="${id}"]`);
  await page.waitForSelector('#remove-dialog[open]');
}
async function confirmarExclusao(page) {
  await page.click('#remove-confirm-btn');
  await esperarEnvio(page);
  await page.waitForSelector('#remove-dialog:not([open])', {
    state: 'attached',
  });
}
async function excluirProduto(page, id) {
  await abrirExclusao(page, id);
  await confirmarExclusao(page);
}

module.exports = {
  // Endereço do app no servidor de teste (existe depois do primeiro abrirApp/servidorDeTeste).
  get URL_APP() {
    return servidor.url + '/';
  },
  servidorDeTeste,
  // Servidor novo e à parte (para testes que o param ou o mudam).
  subirServidor,
  estado,
  exemplo,
  semear,
  api,
  DIA_DOS_TESTES,
  carregarPlaywright,
  iniciarNavegador,
  SENHA_ADMIN,
  abrirApp,
  primeiroAcesso,
  aguardarDados,
  recarregar,
  esperarEnvio,
  entrar,
  sair,
  abrirConfiguracoes,
  abrirIntegrante,
  falhasDeContraste,
  abrirDialogoMovimentacao,
  registrarMovimentacao,
  texto,
  avisos,
  toast,
  esperarToast,
  limparToasts,
  saldoDe,
  situacaoDe,
  linhasHistorico,
  dialogoAberto,
  dialogoDeProdutoAberto,
  abrirExclusao,
  confirmarExclusao,
  excluirProduto,
};
