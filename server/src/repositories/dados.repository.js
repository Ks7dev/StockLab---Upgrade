'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const regras = require('../../../regras.js');
const { dadosExemplo } = require('../dados-exemplo.js');
const { ErroDadosCorrompidos } = require('../utils/erros.js');

const PREFIXO = 'module.exports = ';
const MAXIMO_BACKUPS = 10;

const dois = (n) => String(n).padStart(2, '0');

/** AAAAMMDD-HHMMSS no horário local. */
function carimbo(data = new Date()) {
  return (
    `${data.getFullYear()}${dois(data.getMonth() + 1)}${dois(data.getDate())}` +
    `-${dois(data.getHours())}${dois(data.getMinutes())}${dois(data.getSeconds())}`
  );
}

/** Texto gravado em dados.js: só JSON serializado, nunca código montado à mão. */
function serializar(estado) {
  return `${PREFIXO}${JSON.stringify(estado, null, 2)};\n`;
}

/**
 * Lê o texto de dados.js SEM executá-lo (nada de require/eval): tira o
 * `module.exports =` do começo e o `;` do fim e faz JSON.parse do resto.
 * Lança Error se o formato não for esse.
 */
function interpretar(texto) {
  const corpo = String(texto).replace(/^﻿/, '').trim();
  const inicio = /^module\.exports\s*=\s*/.exec(corpo);
  if (!inicio) throw new Error('o arquivo não começa com "module.exports ="');
  const json = corpo.slice(inicio[0].length).replace(/;\s*$/, '');
  return JSON.parse(json);
}

/**
 * Repositório dos dados do StockLab: arquivo `dados.js` + memória.
 * A memória é a fonte da verdade; o arquivo é gravado a cada alteração.
 * Decisão registrada em docs/decisoes/001-dados-em-arquivo.md.
 *
 * @param {{dir: string, maximoBackups?: number}} opcoes `dir` é a pasta do dados.js.
 */
function criarRepositorio({ dir, maximoBackups = MAXIMO_BACKUPS }) {
  if (typeof dir !== 'string' || !dir) {
    throw new Error('criarRepositorio: informe a pasta dos dados (dir).');
  }
  const arquivo = path.join(dir, 'dados.js');
  const temporario = path.join(dir, 'dados.js.tmp');
  const pastaBackup = path.join(dir, 'backup');

  let estado = null;
  // Fila de gravação: cada alteração espera a anterior terminar.
  let fila = Promise.resolve();

  function exigirCarregado() {
    if (estado === null) {
      throw new Error('Repositório não carregado: chame carregar() antes.');
    }
  }

  function validar(dados) {
    const resultado = regras.validarDadosV15(dados);
    if (!resultado.ok) throw new Error(resultado.erro);
    return resultado.dados;
  }

  /** Carrega o arquivo (ou cria a partir do exemplo). Síncrono: roda na subida. */
  function carregar() {
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(arquivo)) {
      estado = validar(dadosExemplo());
      fs.writeFileSync(arquivo, serializar(estado));
      return estado;
    }
    try {
      estado = validar(interpretar(fs.readFileSync(arquivo, 'utf8')));
    } catch (erro) {
      estado = null;
      const copia = `${arquivo}.corrompido-${carimbo()}`;
      fs.copyFileSync(arquivo, copia);
      throw new ErroDadosCorrompidos(
        `Não foi possível ler ${arquivo}: ${erro.message}. ` +
          `O arquivo foi mantido como está e uma cópia foi guardada em ${copia}. ` +
          'Corrija o arquivo (ou use um backup de server/data/backup) e inicie de novo. ' +
          'O servidor não sobrescreve dados que não consegue ler.',
        copia,
      );
    }
    return estado;
  }

  /** Cópia do estado atual: quem chama pode mexer à vontade sem afetar a memória. */
  function obterEstado() {
    exigirCarregado();
    return structuredClone(estado);
  }

  async function guardarBackup() {
    await fsp.mkdir(pastaBackup, { recursive: true });
    const base = `dados-${carimbo()}`;
    // Duas gravações no mesmo segundo ganham um sufixo -002, -003... (o maior
    // sufixo existente + 1, para o nome novo nunca ficar "mais antigo").
    let maior = 0;
    for (const n of await fsp.readdir(pastaBackup)) {
      const m = new RegExp(`^${base}(?:-(\\d{3}))?\\.js$`).exec(n);
      if (m) maior = Math.max(maior, m[1] ? Number(m[1]) : 1);
    }
    const nome =
      maior === 0
        ? `${base}.js`
        : `${base}-${String(maior + 1).padStart(3, '0')}.js`;
    await fsp.copyFile(arquivo, path.join(pastaBackup, nome));
    const todos = (await fsp.readdir(pastaBackup))
      .filter((n) => /^dados-\d{8}-\d{6}(-\d{3})?\.js$/.test(n))
      .map((n) => n.slice(0, -3)) // sem ".js": "-002" fica depois do nome sem sufixo
      .sort()
      .map((n) => `${n}.js`);
    for (const antigo of todos.slice(
      0,
      Math.max(0, todos.length - maximoBackups),
    )) {
      await fsp.rm(path.join(pastaBackup, antigo), { force: true });
    }
  }

  /** Grava de forma atômica: escreve dados.js.tmp, força ao disco e renomeia. */
  async function gravar(novoEstado) {
    const texto = serializar(novoEstado);
    await guardarBackup();
    const f = await fsp.open(temporario, 'w');
    try {
      await f.writeFile(texto);
      await f.sync();
    } finally {
      await f.close();
    }
    try {
      await fsp.rename(temporario, arquivo);
    } catch (erro) {
      await fsp.rm(temporario, { force: true });
      throw erro;
    }
  }

  /** Coloca uma tarefa na fila; uma falha não trava as seguintes. */
  function enfileirar(tarefa) {
    const execucao = fila.then(tarefa);
    fila = execucao.then(
      () => undefined,
      () => undefined,
    );
    return execucao;
  }

  /**
   * Altera os dados: roda `fnMutacao(copia)` sobre uma cópia do estado, grava e,
   * só se a gravação der certo, troca a memória. Se a função lançar erro (regra
   * de negócio, por exemplo), nada é gravado nem alterado. Alterações em série:
   * nunca duas ao mesmo tempo. Devolve o que `fnMutacao` devolveu.
   * @param {(estado: object) => *} fnMutacao Pode ser assíncrona.
   */
  function atualizar(fnMutacao) {
    exigirCarregado();
    return enfileirar(async () => {
      const copia = structuredClone(estado);
      const resultado = await fnMutacao(copia);
      const validado = validar(copia);
      await gravar(validado);
      estado = validado;
      return resultado;
    });
  }

  /** Substitui todos os dados (ex.: restaurar o exemplo), na mesma fila. */
  function restaurar(novoEstado) {
    exigirCarregado();
    return enfileirar(async () => {
      const validado = validar(structuredClone(novoEstado));
      await gravar(validado);
      estado = validado;
    });
  }

  return { carregar, obterEstado, atualizar, restaurar, arquivo };
}

module.exports = { criarRepositorio, serializar, interpretar };
