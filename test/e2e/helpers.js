'use strict';
const path = require('node:path');
const { execSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const URL_APP = pathToFileURL(path.resolve(__dirname, '../../index.html')).href;

// Playwright não é dependência do projeto: usa o local, se houver, ou o global.
function carregarPlaywright() {
  try {
    return require('playwright');
  } catch {}
  try {
    const raizGlobal = execSync('npm root -g').toString().trim();
    return require(path.join(raizGlobal, 'playwright'));
  } catch {}
  throw new Error(
    'Playwright não encontrado. Instale com: npm i -g playwright && npx playwright install chromium',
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

// Senha usada só pelos testes (o app não tem senha padrão).
const SENHA_ADMIN = 'Senha-de-teste-1';

// Contexto novo = localStorage e sessionStorage limpos = primeiro acesso.
// Por padrão cria a senha do admin e entra; { semLogin: true } para na tela de entrada.
async function abrirApp(browser, opts = {}) {
  const { semLogin = false, ...contexto } = opts;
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
  await page.goto(URL_APP);
  if (!semLogin) await primeiroAcesso(page);
  return { context, page, erros };
}

async function primeiroAcesso(page, senha = SENHA_ADMIN) {
  await page.fill('#pa-senha', senha);
  await page.fill('#pa-confirmacao', senha);
  await page.click('#pa-enviar');
  await page.locator('#layout').waitFor();
}

// Entra numa aba que já está na tela de login (ex.: segunda aba após goto).
async function entrar(page, usuario = 'admin', senha = SENHA_ADMIN) {
  await page.fill('#login-usuario', usuario);
  await page.fill('#login-senha', senha);
  await page.click('#login-enviar');
  await page.locator('#layout').waitFor();
}

async function sair(page) {
  await page.click('#logout-btn');
  await page.locator('#login-screen').waitFor();
}

async function abrirDialogoMovimentacao(page) {
  await page.click('.nav-link[data-tab="movimentacoes"]');
  await page.click('#move-btn');
}

async function registrarMovimentacao(page, { produtoId, tipo, quantidade }) {
  await abrirDialogoMovimentacao(page);
  await page.selectOption('#move-product', String(produtoId));
  await page.selectOption('#move-type', tipo);
  await page.fill('#move-quantity', String(quantidade));
  await page.click('#movement-form button[type="submit"]');
}

async function texto(page, seletor) {
  return (await page.locator(seletor).first().textContent()).trim();
}

// Fila de avisos (issue #27): textos dos itens de #toast, do mais antigo ao mais novo.
function avisos(page) {
  return page.$$eval('#toast .toast-texto', (els) =>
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
    const itens = document.querySelectorAll('#toast .toast-texto');
    return itens.length > 0 && itens[itens.length - 1].textContent.trim() === t;
  }, esperado);
}
// Esvazia a fila (só nos testes: o app não tem estado fora do DOM).
function limparToasts(page) {
  return page.evaluate(() => {
    document.getElementById('toast').replaceChildren();
    document.getElementById('toast').classList.remove('visible');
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
  const selo = linhaDoProduto(page, nome).locator('.state-badge');
  return (await selo.textContent()).trim();
}

function linhasHistorico(page) {
  return page.locator('#movement-table tr').count();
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
  await page.waitForSelector('#remove-dialog:not([open])', {
    state: 'attached',
  });
}
async function excluirProduto(page, id) {
  await abrirExclusao(page, id);
  await confirmarExclusao(page);
}

module.exports = {
  URL_APP,
  carregarPlaywright,
  iniciarNavegador,
  SENHA_ADMIN,
  abrirApp,
  primeiroAcesso,
  entrar,
  sair,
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
  abrirExclusao,
  confirmarExclusao,
  excluirProduto,
};
