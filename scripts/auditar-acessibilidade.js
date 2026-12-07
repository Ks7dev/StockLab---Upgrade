'use strict';
/**
 * Auditoria de acessibilidade do StockLab (cartão 19, issue #21).
 *
 * Percorre os mesmos estados de scripts/comparar-telas.js (login, abas,
 * Configurações, diálogos, avisos), nos temas claro e escuro, a 1280 px e a
 * 390 px, e lista:
 *   - contraste: texto abaixo de 4,5:1 (3:1 para texto grande, >= 24 px ou
 *     >= 18,66 px em negrito), contra o fundo efetivo (ancestrais, com alfa);
 *   - fonte: texto visível abaixo de 14 px;
 *   - foco: elemento focável sem indicador visível com :focus-visible
 *     (contorno, sombra, borda ou fundo diferentes do estado sem foco);
 *   - alvo: botão, link, seletor, aba ou caixa de marcação com área menor que
 *     44 x 44 px (links dentro de frase ficam de fora, WCAG 2.5.8);
 *   - rótulo: campo sem rótulo acessível (label, aria-label ou
 *     aria-labelledby);
 *   - rolagem: a página rola na horizontal, ou um diálogo aberto passa da
 *     largura da janela (cartão 20); aponta o elemento que mais passa.
 * Com um diálogo aberto, só o conteúdo dele é auditado (o resto fica inerte).
 *
 * Uso: node scripts/auditar-acessibilidade.js [relatorio.md]
 * Larguras: as de comparar-telas.js (1280 e 390 px por padrão;
 * STOCKLAB_LARGURAS=1280,768,390,360 escolhe outras).
 * Sai com código 1 se houver qualquer falha.
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  carregarPlaywright,
  subirServidor,
  capturarCombinacao,
  TEMAS,
  LARGURAS,
  ARGS_NAVEGADOR,
} = require('./comparar-telas.js');

const MINIMO_ALVO = 44;
const MINIMO_FONTE = 14;
// Foco programático (depois do login e ao trocar de aba): não é controle de
// teclado e não leva contorno de propósito.
const SEM_INDICADOR_INTENCIONAL = ['page-title'];

// Roda na página: devolve as falhas de contraste, fonte, alvo e rótulo e marca
// os focáveis com data-a11y para a conferência de foco (feita via CDP).
function auditarPagina([minimoAlvo, minimoFonte]) {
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
  const hex = ({ r, g, b }) =>
    '#' +
    [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const nome = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls =
      typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).join('.')
        : '';
    return `${el.tagName.toLowerCase()}${id}${cls}`;
  };
  const dialogo = document.querySelector('dialog[open]');
  const raiz = dialogo || document.body;
  const visivel = (el) => {
    if (!el.getClientRects().length) return false;
    if (el.closest('[hidden], dialog:not([open])')) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };

  const falhas = { contraste: [], fonte: [], alvo: [], rotulo: [] };

  const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (andador.nextNode()) {
    const texto = andador.currentNode.textContent.trim();
    const el = andador.currentNode.parentElement;
    if (!texto || !el || !visivel(el)) continue;
    if (el.closest('script, style, noscript')) continue;
    // Logotipo ("StockLab."): texto de marca, isento de contraste (WCAG 1.4.3).
    const logotipo = el.closest('.marca');
    const cs = getComputedStyle(el);
    const px = parseFloat(cs.fontSize);
    const trecho = texto.slice(0, 40);
    if (px < minimoFonte)
      falhas.fonte.push({ el: nome(el), valor: `${px}px`, texto: trecho });
    // Texto de controle desabilitado não tem exigência de contraste (WCAG 1.4.3).
    if (logotipo || el.closest('button:disabled, :disabled')) continue;
    const b = fundo(el);
    const f = sobre(cor(cs.color), b);
    const [l1, l2] = [lum(f), lum(b)];
    const razao = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const grande = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
    if (razao < (grande ? 3 : 4.5))
      falhas.contraste.push({
        el: nome(el),
        valor: `${razao.toFixed(2)} (${hex(cor(cs.color))} sobre ${hex(b)})`,
        texto: trecho,
      });
  }

  const alvos = raiz.querySelectorAll(
    'button, a[href], select, summary, [role="tab"], input[type="checkbox"], input[type="radio"]',
  );
  for (const el of alvos) {
    if (!visivel(el) || el.disabled) continue;
    // Link dentro de frase: a altura é a da linha de texto (exceção 2.5.8).
    if (
      el.tagName === 'A' &&
      [...el.parentElement.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      )
    )
      continue;
    // Caixa de marcação: o alvo é o rótulo inteiro quando ela está dentro dele.
    const medido =
      el.type === 'checkbox' || el.type === 'radio'
        ? el.closest('label') || el
        : el;
    const r = medido.getBoundingClientRect();
    if (Math.round(r.width) < minimoAlvo || Math.round(r.height) < minimoAlvo)
      falhas.alvo.push({
        el: nome(el),
        valor: `${Math.round(r.width)}x${Math.round(r.height)}`,
        texto: (el.textContent || el.getAttribute('aria-label') || '')
          .trim()
          .slice(0, 40),
      });
  }

  const campos = raiz.querySelectorAll(
    'input:not([type="hidden"]), select, textarea',
  );
  for (const el of campos) {
    if (!visivel(el)) continue;
    const temRotulo =
      el.labels?.length ||
      el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby');
    if (!temRotulo) falhas.rotulo.push({ el: nome(el), valor: '', texto: '' });
  }

  const focaveis = raiz.querySelectorAll(
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])',
  );
  let i = 0;
  for (const el of focaveis) {
    if (!visivel(el) || el.disabled) continue;
    el.setAttribute('data-a11y', String(i++));
  }
  return falhas;
}

const PROPS_FOCO = [
  'outline-style',
  'outline-width',
  'outline-color',
  'box-shadow',
  'border-top-color',
  'border-bottom-color',
  'background-color',
];

// Compara cada focável com e sem :focus + :focus-visible forçados.
async function focaveisSemIndicador(page) {
  const cdp = await page.context().newCDPSession(page);
  const faltando = [];
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: '[data-a11y]',
    });
    const ler = async (nodeId) => {
      const { computedStyle } = await cdp.send('CSS.getComputedStyleForNode', {
        nodeId,
      });
      const v = {};
      for (const p of computedStyle)
        if (PROPS_FOCO.includes(p.name)) v[p.name] = p.value;
      return v;
    };
    for (const nodeId of nodeIds) {
      const { attributes } = await cdp.send('DOM.getAttributes', { nodeId });
      const attr = (n) => {
        const k = attributes.indexOf(n);
        return k >= 0 ? attributes[k + 1] : '';
      };
      if (SEM_INDICADOR_INTENCIONAL.includes(attr('id'))) continue;
      // Se o elemento já está focado no estado capturado, o "sem foco" lido
      // já tem o indicador; aí basta conferir que ele existe.
      const { object } = await cdp.send('DOM.resolveNode', { nodeId });
      const { result: focado } = await cdp.send('Runtime.callFunctionOn', {
        objectId: object.objectId,
        functionDeclaration:
          'function () { return this === document.activeElement; }',
        returnByValue: true,
      });
      const sem = await ler(nodeId);
      await cdp.send('CSS.forcePseudoState', {
        nodeId,
        forcedPseudoClasses: ['focus', 'focus-visible'],
      });
      const com = await ler(nodeId);
      await cdp.send('CSS.forcePseudoState', {
        nodeId,
        forcedPseudoClasses: [],
      });
      // Conta só o que muda com o foco: um contorno que já existe sem foco
      // não indica nada.
      const temContorno = (e) =>
        e['outline-style'] !== 'none' && parseFloat(e['outline-width']) > 0;
      const contorno =
        temContorno(com) &&
        (focado.value ||
          !temContorno(sem) ||
          ['outline-color', 'outline-width', 'outline-style'].some(
            (p) => com[p] !== sem[p],
          ));
      const mudou = ['box-shadow', 'border-top-color', 'background-color'].some(
        (p) => com[p] !== sem[p],
      );
      if (!contorno && !mudou) {
        const id = attr('id');
        const cls = attr('class');
        const { node } = await cdp.send('DOM.describeNode', { nodeId });
        faltando.push({
          el: `${node.localName}${id ? '#' + id : ''}${cls ? '.' + cls.trim().split(/\s+/).join('.') : ''}`,
          valor: '',
          texto: '',
        });
      }
    }
  } finally {
    await cdp.detach().catch(() => {});
    await page.evaluate(() =>
      document
        .querySelectorAll('[data-a11y]')
        .forEach((el) => el.removeAttribute('data-a11y')),
    );
  }
  return faltando;
}

const TITULOS = {
  contraste: 'Contraste abaixo do mínimo',
  fonte: `Texto abaixo de ${MINIMO_FONTE} px`,
  foco: 'Focável sem indicador de foco visível',
  alvo: `Alvo menor que ${MINIMO_ALVO} x ${MINIMO_ALVO} px`,
  rotulo: 'Campo sem rótulo acessível',
  rolagem: 'Rolagem horizontal ou diálogo mais largo que a janela',
};

// Executada na página: a página não pode rolar na horizontal e o diálogo
// aberto tem de caber na largura da janela.
function rolagemHorizontal() {
  const largura = document.documentElement.clientWidth;
  const dialogo = document.querySelector('dialog[open]');
  const caixa = dialogo?.getBoundingClientRect();
  const dialogoPassa = caixa && (caixa.left < 0 || caixa.right > largura + 0.5);
  if (document.documentElement.scrollWidth <= largura && !dialogoPassa)
    return [];
  let pior = null;
  for (const el of (dialogo || document.body).querySelectorAll('*')) {
    if (!el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    if (r.right > largura + 0.5 && (!pior || r.right > pior.right))
      pior = { el, right: r.right };
  }
  const el = pior?.el || dialogo || document.body;
  const id = el.id ? '#' + el.id : '';
  const cls = typeof el.className === 'string' && el.className.trim();
  return [
    {
      el: `${el.localName}${id}${cls ? '.' + cls.split(/\s+/).join('.') : ''}`,
      valor: `${Math.round(pior?.right ?? document.documentElement.scrollWidth)} px > ${largura} px`,
      texto: (el.textContent || '').trim().slice(0, 40),
    },
  ];
}

async function main() {
  const saida = path.resolve(process.argv[2] || 'auditoria-acessibilidade.md');
  // falhas[tipo] = Map(chave -> { el, valor, texto, estados:Set })
  const falhas = Object.fromEntries(
    Object.keys(TITULOS).map((t) => [t, new Map()]),
  );
  const anotar = (tipo, itens, onde) => {
    for (const f of itens) {
      const chave = `${f.el}|${f.valor}|${f.texto}`;
      if (!falhas[tipo].has(chave))
        falhas[tipo].set(chave, { ...f, estados: new Set() });
      falhas[tipo].get(chave).estados.add(onde);
    }
  };
  let estados = 0;
  const aoEstado = async (page, { estado, prefixo }) => {
    estados++;
    const onde = `${prefixo} ${estado}`;
    const r = await page.evaluate(auditarPagina, [MINIMO_ALVO, MINIMO_FONTE]);
    for (const tipo of ['contraste', 'fonte', 'alvo', 'rotulo'])
      anotar(tipo, r[tipo], onde);
    anotar('foco', await focaveisSemIndicador(page), onde);
    anotar('rolagem', await page.evaluate(rolagemHorizontal), onde);
  };

  const { chromium } = carregarPlaywright();
  const browser = await chromium.launch({ args: ARGS_NAVEGADOR });
  const servidor = await subirServidor();
  try {
    for (const tema of TEMAS)
      for (const larg of LARGURAS)
        await capturarCombinacao(browser, servidor, null, tema, larg, aoEstado);
  } finally {
    await browser.close();
    await servidor.fechar();
  }

  const linhas = [
    '# Auditoria de acessibilidade',
    '',
    `${estados} estados (claro e escuro; ${LARGURAS.map((l) => l.nome + ' px').join(', ')}). Gerado por \`scripts/auditar-acessibilidade.js\`.`,
    '',
    '| Tipo | Falhas distintas |',
    '|---|---|',
    ...Object.keys(TITULOS).map((t) => `| ${TITULOS[t]} | ${falhas[t].size} |`),
    '',
  ];
  let total = 0;
  for (const [tipo, mapa] of Object.entries(falhas)) {
    total += mapa.size;
    if (!mapa.size) continue;
    linhas.push(
      `## ${TITULOS[tipo]}`,
      '',
      '| Elemento | Valor | Texto | Estados |',
      '|---|---|---|---|',
    );
    for (const f of mapa.values()) {
      const est = [...f.estados];
      linhas.push(
        `| \`${f.el}\` | ${f.valor} | ${f.texto.replace(/\|/g, '/')} | ${est.length}: ${est.slice(0, 3).join('; ')}${est.length > 3 ? '…' : ''} |`,
      );
    }
    linhas.push('');
  }
  fs.writeFileSync(saida, linhas.join('\n'));
  console.log(
    Object.keys(TITULOS)
      .map((t) => `${t}: ${falhas[t].size}`)
      .join(' · '),
  );
  console.log(`Relatório: ${saida}`);
  process.exitCode = total ? 1 : 0;
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
