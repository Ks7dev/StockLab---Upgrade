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

test('app.js: fora do bloco, o localStorage só toca nas chaves de acesso (login e perfis)', () => {
  const { fora } = separaBloco(ler('app.js'));
  const chamadas = [
    ...semComentarios(fora).matchAll(
      /localStorage\s*\.\s*(getItem|setItem|removeItem|clear|key)\s*\(\s*([^),]*)/g,
    ),
  ];
  assert.ok(chamadas.length > 0, 'esperava ao menos o acesso local');
  for (const [, metodo, arg] of chamadas) {
    assert.match(
      arg.trim(),
      /^KEY_ACESSO(_CORROMPIDO)?$/,
      `localStorage.${metodo}(${arg}) fora do bloco de migração`,
    );
  }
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
