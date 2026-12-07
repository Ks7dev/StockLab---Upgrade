'use strict';
// Issue #17 (critério de aceite): nenhum dado de produto ou movimentação é lido ou
// gravado no localStorage. Varredura estática de app.js e api.js sem os comentários.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..', '..');
const ler = (nome) => fs.readFileSync(path.join(raiz, nome), 'utf8');

// Remove comentários de linha e de bloco (sem mexer em "//" dentro de strings simples
// como URLs: só corta "//" precedido de espaço ou início de linha).
function semComentarios(codigo) {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[\s;{}])\/\/.*$/gm, '$1');
}

const INICIO = '// ---- Migração dos dados que ficaram só no navegador';
const FIM = '// ---- Fim da migração ----';

function separaBloco(codigo) {
  const a = codigo.indexOf(INICIO);
  const b = codigo.indexOf(FIM);
  assert.ok(a >= 0 && b > a, 'marcadores do bloco de migração não encontrados');
  return {
    fora: codigo.slice(0, a) + codigo.slice(b + FIM.length),
    dentro: codigo.slice(a, b),
  };
}

test('api.js não usa localStorage, sessionStorage nem IndexedDB', () => {
  const api = semComentarios(ler('api.js'));
  assert.doesNotMatch(api, /localStorage|sessionStorage|indexedDB/i);
});

test('app.js: a chave de dados "stocklab.demo" só aparece no bloco de migração', () => {
  const { fora, dentro } = separaBloco(ler('app.js'));
  assert.doesNotMatch(semComentarios(fora), /stocklab\.demo/);
  assert.match(semComentarios(dentro), /stocklab\.demo\.v15/);
});

// Toda menção a `localStorage` precisa ser uma chamada direta getItem/setItem/removeItem
// (com ou sem `window.`/`globalThis.`/`self.` na frente). Alias (`const s = localStorage`),
// colchetes (`localStorage[`), desestruturação, `clear`/`key` e passar o objeto adiante
// escapariam da vigilância e por isso também falham.
function mencoesDeLocalStorage(codigo) {
  const achadas = [];
  for (const m of codigo.matchAll(/\blocalStorage\b/g)) {
    const resto = codigo.slice(m.index + m[0].length, m.index + 200);
    const chamada =
      /^\s*\.\s*(getItem|setItem|removeItem)\s*\(\s*([^),]*)/.exec(resto);
    const antes = codigo.slice(Math.max(0, m.index - 20), m.index);
    // "window.localStorage" é a mesma coisa; qualquer outra coisa antes (ponto, colchete) não.
    const prefixoOk =
      !/[.\[\]'"]\s*$/.test(antes) ||
      /\b(window|globalThis|self)\s*\.\s*$/.test(antes);
    achadas.push(
      chamada && prefixoOk
        ? { ok: true, metodo: chamada[1], arg: chamada[2].trim() }
        : {
            ok: false,
            trecho: codigo
              .slice(Math.max(0, m.index - 15), m.index + 40)
              .replace(/\s+/g, ' '),
          },
    );
  }
  return achadas;
}

test('app.js: fora do bloco, o localStorage só toca nas chaves de acesso (login e perfis) e do tema', () => {
  const { fora } = separaBloco(ler('app.js'));
  const achadas = mencoesDeLocalStorage(semComentarios(fora));
  assert.ok(achadas.length > 0, 'esperava ao menos o acesso local');
  for (const a of achadas) {
    assert.ok(a.ok, `uso indireto de localStorage fora do bloco: ${a.trecho}`);
    assert.match(
      a.arg,
      /^(KEY_ACESSO(_CORROMPIDO|_V1)?|KEY_TEMA)$/,
      `localStorage.${a.metodo}(${a.arg}) fora do bloco de migração`,
    );
  }
});

test('app.js: dentro do bloco, o localStorage só é usado em chamadas diretas', () => {
  const { dentro } = separaBloco(ler('app.js'));
  for (const a of mencoesDeLocalStorage(semComentarios(dentro)))
    assert.ok(a.ok, `uso indireto de localStorage no bloco: ${a.trecho}`);
});

test('o detector pega alias, colchetes, desestruturação e passar o objeto adiante', () => {
  const ruins = [
    'const s = localStorage; s.setItem("x", 1);',
    'localStorage["stocklab.demo.v15"] = 1;',
    'window.localStorage.clear();',
    'const { setItem } = localStorage;',
    'guardar(localStorage);',
    'window["localStorage"].setItem("a", 1);',
  ];
  for (const c of ruins)
    assert.ok(
      mencoesDeLocalStorage(c).some((a) => !a.ok || !/^KEY_ACESSO/.test(a.arg)),
      c,
    );
  const bom = mencoesDeLocalStorage(
    'window.localStorage.getItem(KEY_ACESSO); localStorage.setItem(KEY_ACESSO, x);',
  );
  assert.ok(bom.every((a) => a.ok && a.arg === 'KEY_ACESSO'));
});

test('app.js: dentro do bloco, o que é gravado usa só as chaves com sufixo (.importado/.descartado)', () => {
  const { dentro } = separaBloco(ler('app.js'));
  const codigo = semComentarios(dentro);
  const escritas = [
    ...codigo.matchAll(/localStorage\s*\.\s*setItem\s*\(\s*([^,]*),/g),
  ];
  assert.ok(escritas.length >= 1);
  for (const [, chave] of escritas)
    assert.match(chave.trim(), /^`\$\{[\w.]+\}\.\$\{sufixo\}`$/, chave);
  // E nunca grava o estado em memória (data) no navegador.
  assert.doesNotMatch(codigo, /setItem\([^)]*JSON\.stringify\(\s*data/);
});

test('app.js: não há mais persist/readStorage/syncFromStorage nem listener de "storage" dos dados', () => {
  const codigo = semComentarios(ler('app.js'));
  assert.doesNotMatch(codigo, /\b(persist|readStorage|syncFromStorage)\s*\(/);
  for (const m of codigo.matchAll(
    /addEventListener\(\s*'storage'[\s\S]{0,400}/g,
  ))
    assert.doesNotMatch(m[0], /stocklab\.demo/);
});
