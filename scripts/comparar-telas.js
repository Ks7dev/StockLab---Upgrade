'use strict';
/**
 * Captura as telas do StockLab em vários estados e compara duas capturas
 * (pixel a pixel e por estilo computado). Serve para provar que uma
 * refatoração do styles.css não mudou nada na tela (cartão 18, issue #20).
 *
 * Uso (na raiz do projeto, com `npm install` feito e o Chromium disponível,
 * como nos testes de navegador; sem dependências novas):
 *
 *   node scripts/comparar-telas.js capturar <pasta-de-saida>
 *   node scripts/comparar-telas.js comparar <pasta-antes> <pasta-depois>
 *
 * Fluxo típico: capturar com o CSS antigo (linha de base), editar o CSS,
 * capturar de novo em outra pasta e comparar. O comando `comparar` sai com
 * código 1 se houver qualquer pixel diferente, estilo computado diferente ou
 * arquivo faltando.
 *
 * Cada estado gera dois arquivos: `<tema>-<largura>-<n>-<estado>.png` (imagem) e
 * `.json` (estilo computado de todo elemento visível: cor, fundo, borda,
 * sombra, fonte, espaçamentos e tamanho). São 4 combinações (claro/escuro em
 * 1280 px e 390 px), cada uma com todos os estados abaixo.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criarApp } = require('../server/app.js');
const {
  criarRepositorio,
} = require('../server/src/repositories/dados.repository.js');
const { dadosExemplo } = require('../server/src/dados-exemplo.js');

// Dia fixo: o estoque mínimo e as datas da tela dependem de "hoje".
const DIA = '2026-11-20T12:00:00';
// Senhas só desta captura (o app não tem senha padrão).
const SENHA = 'Senha-de-captura-1';
const SENHA_INICIAL = 'Senha-inicial-1';
const KEY_TEMA = 'stocklab.tema.v15';

const TEMAS = ['claro', 'escuro'];
const TODAS_AS_LARGURAS = [
  { nome: '1280', largura: 1280, altura: 800, celular: false },
  { nome: '768', largura: 768, altura: 1024, celular: false },
  { nome: '390', largura: 390, altura: 844, celular: true },
  { nome: '360', largura: 360, altura: 740, celular: true },
];
// Padrão: 1280 e 390. STOCKLAB_LARGURAS=1280,768,360 escolhe outras.
const LARGURAS = (process.env.STOCKLAB_LARGURAS || '1280,390')
  .split(',')
  .map((n) => TODAS_AS_LARGURAS.find((l) => l.nome === n.trim()))
  .map((l) => {
    if (!l)
      throw new Error(
        `STOCKLAB_LARGURAS: use só ${TODAS_AS_LARGURAS.map((t) => t.nome).join(', ')} (recebido: ${process.env.STOCKLAB_LARGURAS})`,
      );
    return l;
  });

// Propriedades lidas com getComputedStyle em cada elemento visível.
const PROPRIEDADES = [
  'color',
  'background-color',
  'background-image',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-radius',
  'box-shadow',
  'outline-color',
  'outline-style',
  'outline-width',
  'outline-offset',
  'accent-color',
  'caret-color',
  'text-decoration-line',
  'text-decoration-color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-transform',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'width',
  'height',
  'display',
  'gap',
  'opacity',
  'cursor',
];

// Renderização estável: sem GPU, sem texto LCD e sem hinting, para a mesma tela
// sair com os mesmos pixels em execuções diferentes.
const ARGS_NAVEGADOR = [
  '--disable-gpu',
  '--disable-lcd-text',
  '--font-render-hinting=none',
  '--disable-skia-runtime-opts',
  '--force-color-profile=srgb',
];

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stocklab-telas-'));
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

// Estilo computado de todo elemento visível, indexado pelo caminho do elemento
// (etiqueta, id e posição entre irmãos de mesma etiqueta; nunca a classe). Assim
// renomear classes não gera falsa diferença: o mesmo elemento casa antes e depois.
function lerEstilos([props, marcar]) {
  const caminho = (el) => {
    const partes = [];
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const irmaos = [...e.parentElement.children].filter(
        (x) => x.tagName === e.tagName,
      );
      const pos = irmaos.indexOf(e) + 1;
      partes.unshift(
        `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}:${pos}`,
      );
    }
    return partes.join('>');
  };
  const saida = {};
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.getClientRects().length) continue;
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const valores = {};
    for (const p of props) valores[p] = cs.getPropertyValue(p);
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content === 'none' || ps.content === 'normal') continue;
      for (const p of ['content', 'color', 'background-color', 'width']) {
        valores[`${pseudo} ${p}`] = ps.getPropertyValue(p);
      }
    }
    if (el.matches('input[placeholder], textarea[placeholder]')) {
      valores['::placeholder color'] = getComputedStyle(
        el,
        '::placeholder',
      ).color;
    }
    saida[caminho(el)] = valores;
    if (marcar && el.matches(marcar)) el.setAttribute('data-cap', caminho(el));
  }
  // Fundo e cor da própria página.
  for (const el of [document.documentElement, document.body]) {
    const cs = getComputedStyle(el);
    const valores = {};
    for (const p of props) valores[p] = cs.getPropertyValue(p);
    saida[`<${el.tagName.toLowerCase()}>`] = valores;
  }
  return saida;
}

// Estados em que também se força :hover/:active e :focus/:focus-visible em cada
// elemento interativo visível (o navegador calcula o estilo como se o mouse ou o
// foco estivessem nele), para pegar regras que só aparecem nesses estados.
const ESTADOS_PSEUDO = [
  'login',
  'visao-geral',
  'produtos',
  'movimentacoes',
  'config-meu-perfil',
  'config-usuarios-permissoes',
  'config-liberacao',
  'solicitar-preenchida',
  'minhas-solicitacoes',
  'dialogo-produto',
  'dialogo-ajuste',
  'dialogo-exclusao',
  'dialogo-decisao-aprovar',
  'dialogo-mudar-perfil',
];
const INTERATIVOS =
  'button, a, input, select, textarea, label, li, tr, [tabindex], [role="tab"], [role="tabpanel"]';
const COMBINACOES_PSEUDO = [
  ['hover', 'active'],
  ['focus', 'focus-visible'],
];

async function lerEstilosForcados(page) {
  const cdp = await page.context().newCDPSession(page);
  const saida = {};
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: '[data-cap]',
    });
    for (const nodeId of nodeIds) {
      const { attributes } = await cdp.send('DOM.getAttributes', { nodeId });
      const chave = attributes[attributes.indexOf('data-cap') + 1];
      for (const combinacao of COMBINACOES_PSEUDO) {
        await cdp.send('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: combinacao,
        });
        const { computedStyle } = await cdp.send(
          'CSS.getComputedStyleForNode',
          {
            nodeId,
          },
        );
        const valores = {};
        for (const p of computedStyle)
          if (PROPRIEDADES.includes(p.name)) valores[p.name] = p.value;
        saida[`${chave} @${combinacao.join('+')}`] = valores;
        await cdp.send('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: [],
        });
      }
    }
  } finally {
    await cdp.detach().catch(() => {});
  }
  return saida;
}

async function capturar(pastaSaida) {
  fs.mkdirSync(pastaSaida, { recursive: true });
  for (const f of fs.readdirSync(pastaSaida)) {
    // Só apaga capturas anteriores deste script (nunca outras imagens da pasta).
    if (/^(claro|escuro)-\d+-\d+-.+\.(png|json)$/.test(f))
      fs.rmSync(path.join(pastaSaida, f));
  }
  const { chromium } = carregarPlaywright();
  const browser = await chromium.launch({ args: ARGS_NAVEGADOR });
  const servidor = await subirServidor();
  let total = 0;
  try {
    for (const tema of TEMAS) {
      for (const larg of LARGURAS) {
        total += await capturarCombinacao(
          browser,
          servidor,
          pastaSaida,
          tema,
          larg,
        );
      }
    }
  } finally {
    await browser.close();
    await servidor.fechar();
  }
  console.log(`${total} estados capturados em ${pastaSaida}`);
}

// `aoEstado(page, { estado, prefixo, n })`, quando passado, substitui a foto:
// o roteiro de estados é o mesmo, mas cada estado é entregue a quem chamou
// (usado por scripts/auditar-acessibilidade.js).
async function capturarCombinacao(
  browser,
  servidor,
  pasta,
  tema,
  larg,
  aoEstado,
) {
  const prefixo = `${tema}-${larg.nome}`;
  const context = await browser.newContext({
    viewport: { width: larg.largura, height: larg.altura },
    deviceScaleFactor: 1,
    isMobile: larg.celular,
    hasTouch: larg.celular,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: tema === 'escuro' ? 'dark' : 'light',
    acceptDownloads: true,
  });
  // Data fixa (os relógios da tela não andam), mas os temporizadores correm.
  await context.clock.setFixedTime(new Date(DIA));
  // Tema escolhido antes da primeira pintura (mesma chave que o app usa).
  await context.addInitScript(
    ([chave, valor]) => {
      try {
        if (!sessionStorage.getItem('captura-tema'))
          localStorage.setItem(chave, valor);
        sessionStorage.setItem('captura-tema', '1');
      } catch {}
    },
    [KEY_TEMA, tema],
  );
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('Erro na página:', e));
  let n = 0;

  const esperarDados = async () => {
    await page.locator('#layout').waitFor();
    await page.locator('#carregando').waitFor({ state: 'hidden' });
  };
  const foto = async (estado, { pagina = true } = {}) => {
    n++;
    if (aoEstado) return aoEstado(page, { estado, prefixo, n });
    const base = path.join(
      pasta,
      `${prefixo}-${String(n).padStart(2, '0')}-${estado}`,
    );
    // A rasterização do Chromium às vezes varia 1 ou 2 pixels de antialiasing
    // entre execuções: tira 5 fotos e fica com a mais frequente.
    await page.evaluate(() => window.scrollTo(0, 0));
    const fotos = [];
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(100);
      fotos.push(
        await page.screenshot({
          fullPage: pagina,
          animations: 'disabled',
          caret: 'hide',
        }),
      );
    }
    const contagem = fotos.map((f) => fotos.filter((g) => g.equals(f)).length);
    const imagem = fotos[contagem.indexOf(Math.max(...contagem))];
    fs.writeFileSync(`${base}.png`, imagem);
    const forcar = ESTADOS_PSEUDO.some((e) => estado.startsWith(e));
    const estilos = await page.evaluate(lerEstilos, [
      PROPRIEDADES,
      forcar ? INTERATIVOS : null,
    ]);
    if (forcar) {
      Object.assign(estilos, await lerEstilosForcados(page));
      await page.evaluate(() =>
        document
          .querySelectorAll('[data-cap]')
          .forEach((el) => el.removeAttribute('data-cap')),
      );
    }
    fs.writeFileSync(`${base}.json`, JSON.stringify(estilos, null, 1));
  };
  const aba = (nome) => page.click(`.navegacao__link[data-tab="${nome}"]`);
  const config = (nome) => page.click(`#cfg-aba-${nome}`);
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
  const limparAvisos = () =>
    page.evaluate(() => {
      document.getElementById('toast').replaceChildren();
      document.getElementById('toast').classList.remove('notificacao--visivel');
    });
  const fecharDialogo = async (id) => {
    await page.click(`#${id} [data-close="${id}"]`);
    await page.waitForSelector(`#${id}:not([open])`, { state: 'attached' });
  };

  await page.goto(servidor.url);

  // Primeiro acesso: vazio, com erro e preenchido.
  await page.locator('#primeiro-acesso').waitFor();
  await foto('primeiro-acesso');
  await page.fill('#pa-senha', '123');
  await page.fill('#pa-confirmacao', '456');
  await page.click('#pa-enviar');
  await foto('primeiro-acesso-erro');
  await page.fill('#pa-senha', SENHA);
  await page.fill('#pa-confirmacao', SENHA);
  await page.click('#pa-enviar');
  await esperarDados();
  await limparAvisos();

  // Administrador: cria o gestor e o operador.
  await aba('perfil');
  await config('usuarios');
  for (const [usuario, nome, perfil] of [
    ['gestor', 'Gestor de Exemplo', 'gestor'],
    ['operador', 'Operador de Exemplo', 'operador'],
  ]) {
    await page.fill('#novo-usuario', usuario);
    await page.fill('#novo-nome', nome);
    await page.selectOption('#novo-perfil', perfil);
    await page.fill('#novo-senha', SENHA_INICIAL);
    await page.fill('#novo-confirmacao', SENHA_INICIAL);
    await page.click('#novo-usuario-criar');
    await page.waitForFunction(
      (u) => document.body.textContent.includes(`Usuário ${u} criado.`),
      usuario,
    );
  }
  await foto('toast-usuario-criado');
  await limparAvisos();
  // Erro de formulário na criação de usuário.
  await page.fill('#novo-usuario', 'x');
  await page.click('#novo-usuario-criar');
  await foto('usuarios-erro-formulario');
  await page.fill('#novo-usuario', '');
  await sair();

  // Tela de entrada: normal, com "Esqueci a senha" e com erro.
  await foto('login');
  await page.click('#login-esqueci');
  await page.fill('#login-usuario', 'gestor');
  await page.fill('#login-senha', 'senha-errada');
  await page.click('#login-enviar');
  await foto('login-erro');
  // Zera a espera depois de uma senha errada (o relógio está parado).
  await page.evaluate(() =>
    sessionStorage.removeItem('stocklab.tentativas.v15'),
  );
  await page.waitForTimeout(1500);

  // Gestor: pede acesso (aba Solicitação) e vê "Minhas solicitações".
  await entrar('gestor', SENHA_INICIAL);
  // O gestor precisa trocar a senha inicial antes de continuar.
  await aba('perfil');
  await foto('perfil-troca-obrigatoria');
  await page.fill('#senha-atual', SENHA_INICIAL);
  await page.fill('#senha-nova', SENHA);
  await page.fill('#senha-confirmacao', SENHA);
  await page.click('#perfil-senha-salvar');
  await page.waitForFunction(() =>
    document.body.textContent.includes('Senha alterada'),
  );
  await limparAvisos();
  await config('solicitar');
  await page.click('#sol-enviar');
  await foto('solicitar-erro-formulario');
  await page.fill('#sol-nome', 'Pessoa da Equipe');
  await page.fill('#sol-usuario', 'pessoa.equipe');
  await page.fill('#sol-motivo', 'Vai ajudar a cadastrar os produtos novos.');
  await page.check('#sol-nivel-gestor_personalizado');
  await page.check('#sol-perm-movimentar');
  await page.check('#sol-perm-produto_editar');
  await foto('solicitar-preenchida');
  await page.click('#sol-enviar');
  await page.waitForFunction(() =>
    document.body.textContent.includes('Pedido enviado ao administrador.'),
  );
  await foto('toast-pedido-enviado');
  await config('minhas');
  await limparAvisos();
  await foto('minhas-solicitacoes');
  await sair();

  // Administrador: abas principais.
  await entrar('admin', SENHA);
  await limparAvisos();
  await aba('inicio');
  await foto('visao-geral');
  await aba('produtos');
  await foto('produtos');
  await page.fill('#search-input', 'zzzz-nada');
  await foto('produtos-sem-resultado');
  await page.fill('#search-input', '');
  await aba('movimentacoes');
  await foto('movimentacoes');
  await aba('sobre');
  await foto('sobre');
  await aba('perfil');
  await config('meu-perfil');
  await foto('config-meu-perfil');
  await page.fill('#senha-atual', 'x');
  await page.click('#perfil-senha-salvar');
  await foto('config-meu-perfil-erro');
  await config('usuarios');
  await page.click('#int-lista [data-integrante-usuario="operador"]');
  await page.waitForSelector(
    '#int-lista [data-integrante-usuario="operador"][aria-pressed="true"]',
  );
  await page.check('#int-perm-exportar');
  await foto('config-usuarios-permissoes');
  // Salva a permissão extra: só então mudar o perfil pede confirmação.
  await page.click('#int-salvar');
  await page.waitForFunction(() =>
    document.querySelector('#toast')?.textContent.includes('atualizadas'),
  );
  await limparAvisos();
  await page.selectOption('#int-perfil', 'gestor');
  await page.waitForSelector('#perfil-dialog[open]');
  await foto('dialogo-mudar-perfil', { pagina: false });
  await fecharDialogo('perfil-dialog');
  await page.click('#int-redefinir');
  await page.waitForSelector('#senha-usuario-dialog[open]');
  await page.click('#redef-salvar');
  await foto('dialogo-redefinir-senha', { pagina: false });
  await fecharDialogo('senha-usuario-dialog');
  await config('liberacao');
  await foto('config-liberacao');

  // Diálogo de decisão (aprovar, com erro de senha; e recusar).
  await page.click('#lib-fila [data-liberacao-acao="aprovar"]');
  await page.waitForSelector('#decisao-dialog[open]');
  await foto('dialogo-decisao-aprovar', { pagina: false });
  await page.click('#decisao-confirmar');
  await foto('dialogo-decisao-erro', { pagina: false });
  await fecharDialogo('decisao-dialog');
  await page.click('#lib-fila [data-liberacao-acao="recusar"]');
  await page.waitForSelector('#decisao-dialog[open]');
  await foto('dialogo-decisao-recusar', { pagina: false });
  await fecharDialogo('decisao-dialog');

  // Diálogos de produto, movimentação, ajuste e exclusão.
  await aba('produtos');
  await page.click('#add-btn');
  await page.waitForSelector('#product-dialog[open]');
  await foto('dialogo-produto', { pagina: false });
  await page.click('#product-form button[type="submit"]');
  await foto('dialogo-produto-erro', { pagina: false });
  await page.fill('#input-name', 'Fone de ouvido');
  await page.fill('#input-sku', 'ACE-300');
  await page.fill('#input-price', '99.9');
  await page.fill('#input-stock', '10');
  await foto('dialogo-produto-preenchido', { pagina: false });
  await fecharDialogo('product-dialog');
  await page.click('#product-table [data-ajustar="2"]');
  await page.waitForSelector('#ajuste-dialog[open]');
  await page.fill('#ajuste-saldo', '5');
  await page.fill('#ajuste-motivo', 'Contagem mensal');
  await foto('dialogo-ajuste', { pagina: false });
  await page.fill('#ajuste-motivo', '');
  await page.click('#ajuste-save-btn');
  await foto('dialogo-ajuste-erro', { pagina: false });
  await fecharDialogo('ajuste-dialog');
  await page.click('#product-table [data-remove="2"]');
  await page.waitForSelector('#remove-dialog[open]');
  await foto('dialogo-exclusao', { pagina: false });
  await fecharDialogo('remove-dialog');
  await aba('movimentacoes');
  await page.click('#move-btn');
  await page.waitForSelector('#movement-dialog[open]');
  await page.selectOption('#move-product', '2');
  await page.selectOption('#move-type', 'saida');
  await page.fill('#move-quantity', '999');
  await page.click('#movement-save-btn');
  await foto('dialogo-movimentacao-erro', { pagina: false });
  await page.selectOption('#move-type', 'entrada');
  await page.fill('#move-quantity', '1');
  await page.click('#movement-save-btn');
  await page.waitForSelector('#movement-dialog:not([open])', {
    state: 'attached',
  });
  await foto('toast-movimentacao');
  await limparAvisos();

  // Estados de hover e foco (as regras :hover e :focus-visible).
  await page.hover('.navegacao__link[data-tab="produtos"]');
  await foto('hover-menu');
  await aba('produtos');
  await page.hover('#add-btn');
  await foto('hover-botao-primario');
  await page.hover('#export-btn');
  await foto('hover-botao-secundario');
  await page.keyboard.press('Tab');
  await foto('foco-teclado');

  // Servidor indisponível: as chamadas à API falham e a página recarrega.
  await page.route('**/api/**', (rota) => rota.abort());
  await page.reload();
  await page.locator('#server-alert').waitFor({ state: 'visible' });
  await foto('servidor-indisponivel');

  await context.close();
  return n;
}

// ---- Comparação ----

// Compara duas imagens pixel a pixel num canvas dentro de uma página do
// Playwright (sem dependências). Devolve { largura, altura, diferentes, tamanho }.
async function compararImagens(page, a, b, tolerancia) {
  const dataUrl = (f) =>
    'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  return page.evaluate(
    async ([ua, ub, tol]) => {
      const carregar = (u) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('imagem inválida'));
          img.src = u;
        });
      const [ia, ib] = await Promise.all([carregar(ua), carregar(ub)]);
      if (ia.width !== ib.width || ia.height !== ib.height)
        return {
          tamanho: `${ia.width}x${ia.height} contra ${ib.width}x${ib.height}`,
          diferentes: -1,
          acima: -1,
        };
      const ler = (img) => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      };
      const [da, db] = [ler(ia), ler(ib)];
      let diferentes = 0;
      let acima = 0;
      for (let i = 0; i < da.length; i += 4) {
        const delta = Math.max(
          Math.abs(da[i] - db[i]),
          Math.abs(da[i + 1] - db[i + 1]),
          Math.abs(da[i + 2] - db[i + 2]),
          Math.abs(da[i + 3] - db[i + 3]),
        );
        if (delta > 0) diferentes++;
        if (delta > tol) acima++;
      }
      return { diferentes, acima, tamanho: `${ia.width}x${ia.height}` };
    },
    [dataUrl(a), dataUrl(b), tolerancia],
  );
}

function compararEstilos(a, b) {
  const jsonA = JSON.parse(fs.readFileSync(a, 'utf8'));
  const jsonB = JSON.parse(fs.readFileSync(b, 'utf8'));
  const diffs = [];
  for (const chave of new Set([...Object.keys(jsonA), ...Object.keys(jsonB)])) {
    const va = jsonA[chave];
    const vb = jsonB[chave];
    if (!va || !vb) {
      diffs.push(`${chave}: elemento só ${va ? 'antes' : 'depois'}`);
      continue;
    }
    for (const p of new Set([...Object.keys(va), ...Object.keys(vb)])) {
      if (va[p] !== vb[p])
        diffs.push(`${chave} ${p}: "${va[p]}" -> "${vb[p]}"`);
    }
  }
  return diffs;
}

async function comparar(antes, depois, tolerancia) {
  const lista = (d) =>
    fs.existsSync(d)
      ? fs
          .readdirSync(d)
          .filter((f) => f.endsWith('.png'))
          .sort()
      : [];
  const nomesAntes = lista(antes);
  const nomesDepois = lista(depois);
  const todos = [...new Set([...nomesAntes, ...nomesDepois])].sort();
  if (!todos.length) {
    console.error('Nenhuma captura encontrada para comparar.');
    process.exit(1);
  }
  const { chromium } = carregarPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let estadosComDiferenca = 0;
  let pixels = 0;
  let ruido = 0;
  let difEstilo = 0;
  try {
    for (const png of todos) {
      if (!nomesAntes.includes(png) || !nomesDepois.includes(png)) {
        console.log(
          `FALTA  ${png} (só ${nomesAntes.includes(png) ? 'antes' : 'depois'})`,
        );
        estadosComDiferenca++;
        continue;
      }
      const r = await compararImagens(
        page,
        path.join(antes, png),
        path.join(depois, png),
        tolerancia,
      );
      const json = png.replace(/\.png$/, '.json');
      const ed = compararEstilos(
        path.join(antes, json),
        path.join(depois, json),
      );
      const ok = r.acima === 0 && ed.length === 0;
      if (!ok) {
        estadosComDiferenca++;
        console.log(
          `DIFERE ${png}: ${r.acima < 0 ? 'tamanho ' + r.tamanho : r.acima + ' pixels'}, ${ed.length} estilos`,
        );
        for (const d of ed.slice(0, 10)) console.log(`         ${d}`);
      }
      if (r.acima > 0) pixels += r.acima;
      if (r.acima < 0) pixels += 1;
      if (r.diferentes > 0) ruido += r.diferentes - Math.max(r.acima, 0);
      difEstilo += ed.length;
    }
  } finally {
    await browser.close();
  }
  console.log(
    `${todos.length} estados comparados: ${estadosComDiferenca} com diferença, ${pixels} pixels diferentes (acima de ${tolerancia} níveis por canal), ${difEstilo} diferenças de estilo computado.`,
  );
  if (ruido)
    console.log(
      `(${ruido} pixels variaram até ${tolerancia} níveis: ruído de antialiasing do Chromium, abaixo da tolerância. Use --tolerancia 0 para exigir pixels idênticos.)`,
    );
  process.exit(estadosComDiferenca ? 1 : 0);
}

async function main() {
  const args = process.argv.slice(2);
  const t = args.findIndex((x) => x.startsWith('--tolerancia'));
  let tolerancia = 16;
  if (t >= 0) {
    const [, v] = args[t].split('=');
    tolerancia = Number(v ?? args[t + 1]);
    args.splice(t, v === undefined ? 2 : 1);
  }
  const [modo, a, b] = args;
  if (modo === 'capturar' && a) return capturar(path.resolve(a));
  if (modo === 'comparar' && a && b)
    return comparar(path.resolve(a), path.resolve(b), tolerancia);
  console.error(
    'Uso:\n  node scripts/comparar-telas.js capturar <pasta-de-saida>\n  node scripts/comparar-telas.js comparar <pasta-antes> <pasta-depois> [--tolerancia N]',
  );
  process.exit(2);
}

if (require.main === module) {
  main().catch((erro) => {
    console.error(erro);
    process.exit(1);
  });
}

module.exports = {
  carregarPlaywright,
  subirServidor,
  capturarCombinacao,
  TEMAS,
  LARGURAS,
  ARGS_NAVEGADOR,
};
