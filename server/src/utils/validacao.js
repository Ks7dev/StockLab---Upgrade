'use strict';

const { ErroDeNegocio } = require('./erros.js');

/**
 * Converte um id vindo da URL ou da query em número. Aceita só inteiros
 * positivos escritos em dígitos (sem sinal, zeros à esquerda, decimais ou
 * notação científica) e dentro do limite seguro do JavaScript.
 * @param {*} valor
 * @param {string} [campo]
 * @returns {number}
 */
function lerId(valor, campo = 'id') {
  const texto = typeof valor === 'string' ? valor : '';
  const numero = /^[1-9]\d{0,15}$/.test(texto) ? Number(texto) : NaN;
  if (!Number.isSafeInteger(numero)) {
    throw new ErroDeNegocio(
      400,
      'Id inválido: informe um número inteiro maior que zero.',
      campo,
    );
  }
  return numero;
}

/** Só aceita o texto exato "true" (ex.: ?confirmar=true). */
function lerBooleano(valor) {
  return valor === 'true';
}

/** O corpo da requisição precisa ser um objeto JSON (nem lista, nem null). */
function exigirObjeto(corpo) {
  if (corpo === null || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new ErroDeNegocio(
      400,
      'Corpo da requisição inválido: envie um objeto JSON (Content-Type: application/json).',
    );
  }
  return corpo;
}

module.exports = { lerId, lerBooleano, exigirObjeto };
