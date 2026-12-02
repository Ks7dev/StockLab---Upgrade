'use strict';

/**
 * Dados de exemplo ("Restaurar dados") e dados iniciais de um servidor novo.
 * Cópia de `initialData` em app.js (raiz do projeto): o navegador mantém a
 * própria cópia até o cartão 15, que vai unificar as duas.
 * Devolve sempre um objeto novo, para ninguém alterar o exemplo sem querer.
 */
function dadosExemplo() {
  return {
    products: [
      {
        id: 1,
        name: 'Notebook Slim 14',
        sku: 'INF-101',
        category: 'Informática',
        price: 2899.9,
        stock: 7,
      },
      {
        id: 2,
        name: 'Mouse sem fio Pro',
        sku: 'ACE-202',
        category: 'Acessórios',
        price: 89.9,
        stock: 3,
      },
      {
        id: 3,
        name: 'Teclado compacto',
        sku: 'ACE-203',
        category: 'Acessórios',
        price: 159.9,
        stock: 12,
      },
      {
        id: 4,
        name: 'Caderno executivo A5',
        sku: 'ESC-104',
        category: 'Escritório',
        price: 27.5,
        stock: 4,
      },
      {
        id: 5,
        name: 'Monitor LED 24',
        sku: 'INF-105',
        category: 'Informática',
        price: 829.0,
        stock: 2,
      },
      {
        id: 6,
        name: 'Caneta gel azul',
        sku: 'ESC-106',
        category: 'Escritório',
        price: 7.9,
        stock: 28,
      },
      {
        id: 7,
        name: 'Hub USB-C',
        sku: 'ACE-207',
        category: 'Acessórios',
        price: 119.0,
        stock: 5,
      },
      {
        id: 8,
        name: 'Webcam Full HD',
        sku: 'INF-108',
        category: 'Informática',
        price: 249.0,
        stock: 0,
      },
    ],
    movements: [
      {
        id: 1,
        produtoId: 2,
        type: 'saida',
        quantity: 2,
        note: 'Venda balcão',
        date: '2026-11-18T10:05:00',
      },
      {
        id: 2,
        produtoId: 6,
        type: 'entrada',
        quantity: 12,
        note: 'Reposição',
        date: '2026-11-18T11:20:00',
      },
      {
        id: 3,
        produtoId: 5,
        type: 'saida',
        quantity: 1,
        note: 'Pedido 387',
        date: '2026-11-19T14:40:00',
      },
    ],
    proximoIdProduto: 9,
    proximoIdMovimentacao: 4,
  };
}

module.exports = { dadosExemplo };
