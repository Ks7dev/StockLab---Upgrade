/* StockLab v1.5 - regras de negócio puras (sem DOM), usadas pelo navegador e pelo Node. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    raiz.StockLabRegras = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * Aplica uma movimentação de estoque sem alterar o produto recebido.
   * Ordem de validação: produto, tipo, quantidade, saldo.
   * @param {{name: string, stock: number}} produto Produto com saldo inteiro seguro >= 0.
   * @param {'entrada'|'saida'} tipo Tipo da operação (exato, sem trim).
   * @param {number} quantidade Número inteiro seguro maior que zero (string não é aceita).
   * @returns {{ok: true, estoque: number} | {ok: false, estoque: number|null, campo: string, erro: string}}
   *   Novo saldo em caso de sucesso; em caso de erro, o saldo atual (null se o produto for inválido).
   */
  function aplicarMovimentacao(produto, tipo, quantidade) {
    const produtoValido =
      produto !== null &&
      typeof produto === 'object' &&
      typeof produto.name === 'string' &&
      Number.isSafeInteger(produto.stock) &&
      produto.stock >= 0;
    if (!produtoValido) {
      return {
        ok: false,
        estoque: null,
        campo: 'produto',
        erro: 'Selecione um produto válido.',
      };
    }
    if (tipo !== 'entrada' && tipo !== 'saida') {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'tipo',
        erro: 'Escolha o tipo de operação: entrada ou saída.',
      };
    }
    if (
      typeof quantidade !== 'number' ||
      !Number.isSafeInteger(quantidade) ||
      quantidade <= 0
    ) {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'quantidade',
        erro: 'Informe uma quantidade inteira maior que zero.',
      };
    }
    if (tipo === 'entrada') {
      const novoSaldo = produto.stock + quantidade;
      if (!Number.isSafeInteger(novoSaldo)) {
        return {
          ok: false,
          estoque: produto.stock,
          campo: 'quantidade',
          erro: `Entrada de ${quantidade} un. ultrapassa o saldo máximo permitido (${Number.MAX_SAFE_INTEGER} un.) de ${produto.name}.`,
        };
      }
      return { ok: true, estoque: novoSaldo };
    }
    if (quantidade > produto.stock) {
      return {
        ok: false,
        estoque: produto.stock,
        campo: 'quantidade',
        erro: `Saída de ${quantidade} un. maior que o saldo atual (${produto.stock} un.) de ${produto.name}.`,
      };
    }
    return { ok: true, estoque: produto.stock - quantidade };
  }

  /**
   * Valor do estoque: soma de preço × quantidade, calculada em centavos inteiros.
   * Itens inválidos (preço não finito/negativo, saldo não inteiro seguro/negativo,
   * tipos errados) são ignorados. Exato até Number.MAX_SAFE_INTEGER centavos.
   * Reutilizável no back-end Node (ex.: GET /api/resumo).
   * @param {Array<{price: number, stock: number}>} produtos
   * @returns {number} Valor em reais (>= 0, finito, no máximo 2 casas decimais).
   */
  function calcularValorEmEstoque(produtos) {
    if (!Array.isArray(produtos)) return 0;
    let centavos = 0;
    for (const produto of produtos) {
      if (produto === null || typeof produto !== 'object') continue;
      const { price, stock } = produto;
      if (!Number.isFinite(price) || price < 0) continue;
      if (!Number.isSafeInteger(stock) || stock < 0) continue;
      const precoEmCentavos = Math.round(price * 100);
      if (!Number.isSafeInteger(precoEmCentavos)) continue;
      centavos += precoEmCentavos * stock;
    }
    return centavos / 100;
  }

  // Teto do preço unitário: R$ 1.000.000,00 (1e8 centavos, inteiro seguro com folga).
  const PRECO_MAXIMO = 1000000;

  /**
   * Valida o preço unitário de um produto (em reais), sem coerção de tipo.
   * Ordem: número finito maior que zero; até R$ 1.000.000,00; no máximo 2 casas decimais.
   * Não arredonda: preço aceito já é um valor exato em centavos, o que mantém
   * Math.round(price * 100) de calcularValorEmEstoque sem perda.
   * @param {number} preco
   * @returns {{ok: true, preco: number} | {ok: false, campo: 'preco', erro: string}}
   */
  function validarPreco(preco) {
    if (typeof preco !== 'number' || !Number.isFinite(preco) || preco <= 0) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe um preço maior que zero.',
      };
    }
    if (preco > PRECO_MAXIMO) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe um preço de até R$ 1.000.000,00.',
      };
    }
    if (Number(preco.toFixed(2)) !== preco) {
      return {
        ok: false,
        campo: 'preco',
        erro: 'Informe o preço com no máximo 2 casas decimais.',
      };
    }
    return { ok: true, preco };
  }

  /**
   * Conta as movimentações de um produto pelo vínculo de id (issue #5):
   * m.produtoId === produto.id (igualdade estrita; id inteiro seguro > 0).
   * Renomear o produto não muda a contagem; produtos de mesmo nome não se
   * confundem; movimentações migradas sem vínculo (produtoId null) não contam.
   * Entradas inválidas valem 0, itens inválidos são ignorados e nunca lança.
   * @param {Array<{produtoId: number|null}>} movimentos
   * @param {{id: number}} produto
   * @returns {number} Inteiro >= 0.
   */
  function contarMovimentacoes(movimentos, produto) {
    if (!Array.isArray(movimentos)) return 0;
    if (produto === null || typeof produto !== 'object') return 0;
    const id = produto.id;
    if (!Number.isSafeInteger(id) || id <= 0) return 0;
    let total = 0;
    for (const m of movimentos) {
      if (m !== null && typeof m === 'object' && m.produtoId === id) total += 1;
    }
    return total;
  }

  // ---- Issue #5: vínculo da movimentação pelo id do produto e migração v14 -> v15 ----

  const ehObjeto = (x) =>
    x !== null && typeof x === 'object' && !Array.isArray(x);
  const ehId = (x) => Number.isSafeInteger(x) && x > 0;
  const temProp = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const SEM_VINCULO = ['nome-inexistente', 'nome-repetido'];
  // Cartão 22: motivo do ajuste de inventário (tamanho em caracteres, sem as pontas).
  const MOTIVO_AJUSTE_MINIMO = 3;
  const MOTIVO_AJUSTE_MAXIMO = 200;
  const saldoValido = (x) => Number.isSafeInteger(x) && x >= 0;
  const motivoValido = (t) =>
    typeof t === 'string' &&
    t === t.trim() &&
    Array.from(t).length >= MOTIVO_AJUSTE_MINIMO &&
    Array.from(t).length <= MOTIVO_AJUSTE_MAXIMO;
  function ajusteGravadoValido(m) {
    return (
      saldoValido(m.quantity) &&
      saldoValido(m.saldoAnterior) &&
      Number.isSafeInteger(m.diferenca) &&
      m.diferenca === m.quantity - m.saldoAnterior &&
      motivoValido(m.note) &&
      typeof m.date === 'string'
    );
  }
  // Issue #29: tipo, quantidade e data da movimentação, quando presentes, no
  // formato que o app sempre gravou (v1.4 e v1.5). Ausentes continuam aceitos
  // (M5). Quantidade com Number.isInteger: a v1.4 aceitava inteiros acima do
  // seguro. Observação não é validada (o histórico já mostra qualquer valor).
  function camposDaMovimentacaoValidos(m) {
    // Cartão 22: o ajuste de inventário tem formato próprio e todos os campos
    // são obrigatórios (quantity = saldo contado, quantity >= 0).
    if (m.type === 'ajuste') return ajusteGravadoValido(m);
    if (temProp(m, 'type') && m.type !== 'entrada' && m.type !== 'saida')
      return false;
    if (
      temProp(m, 'quantity') &&
      !(Number.isInteger(m.quantity) && m.quantity > 0)
    )
      return false;
    if (temProp(m, 'date') && typeof m.date !== 'string') return false;
    return true;
  }

  // Produtos com id inteiro > 0 único, nome e SKU em texto. Preço, estoque e
  // categoria não são exigidos aqui (calcularValorEmEstoque já ignora os inválidos).
  function produtosValidos(produtos) {
    if (!Array.isArray(produtos)) return false;
    const ids = new Set();
    for (let i = 0; i < produtos.length; i += 1) {
      const p = produtos[i];
      if (!ehObjeto(p) || !ehId(p.id) || ids.has(p.id)) return false;
      if (typeof p.name !== 'string' || typeof p.sku !== 'string') return false;
      if (validarCamposEstoqueMinimo(p).erros.length) return false;
      ids.add(p.id);
    }
    return true;
  }

  // Maior valor inteiro > 0 do campo na lista (0 se não houver); sem spread.
  function maiorId(lista, campo) {
    let maior = 0;
    for (const item of lista) {
      if (ehObjeto(item) && ehId(item[campo]) && item[campo] > maior) {
        maior = item[campo];
      }
    }
    return maior;
  }

  /**
   * Converte os dados da v1.4 ({products, movements} com movement.product = nome)
   * para o formato da v1.5 (movement.produtoId). Pura: não altera a entrada e a
   * saída não compartilha objetos com ela. Regras, por movimentação, com igualdade
   * exata do nome (sem trim, sensível a maiúsculas):
   * - 1 produto com o nome: produtoId = id desse produto;
   * - nenhum produto: produtoId null, produtoNome = nome, semVinculo 'nome-inexistente';
   * - 2 ou mais produtos: produtoId null, produtoNome = nome, semVinculo 'nome-repetido'
   *   (não escolhe um deles).
   * Produtos são copiados como estão; id, type, quantity, note e date das
   * movimentações também (só os campos presentes). Contadores: maior id + 1.
   * Forma inválida (raiz, listas, produto sem id/nome/SKU, id repetido,
   * movimentação sem id ou sem nome, ou com tipo, quantidade ou data presentes
   * e fora do formato) recusa tudo: nada é migrado.
   * @param {*} v14 Objeto lido da chave stocklab.demo.v14 (já com JSON.parse).
   * @returns {{ok: true, dados: object, relatorio: {produtos: number, movimentacoes: number, vinculadas: number, nomeInexistente: number, nomeRepetido: number}} | {ok: false, erro: string}}
   */
  function migrarV14paraV15(v14) {
    if (!ehObjeto(v14))
      return { ok: false, erro: 'Dados da v1.4 ausentes ou fora do formato.' };
    if (!produtosValidos(v14.products))
      return { ok: false, erro: 'Lista de produtos da v1.4 inválida.' };
    if (!Array.isArray(v14.movements))
      return { ok: false, erro: 'Lista de movimentações da v1.4 inválida.' };
    const idsMov = new Set();
    for (let i = 0; i < v14.movements.length; i += 1) {
      const m = v14.movements[i];
      if (
        !ehObjeto(m) ||
        !ehId(m.id) ||
        idsMov.has(m.id) ||
        typeof m.product !== 'string' ||
        !camposDaMovimentacaoValidos(m)
      ) {
        return { ok: false, erro: 'Lista de movimentações da v1.4 inválida.' };
      }
      idsMov.add(m.id);
    }
    const porNome = new Map();
    for (const p of v14.products) {
      porNome.set(p.name, [...(porNome.get(p.name) ?? []), p.id]);
    }
    const relatorio = {
      produtos: v14.products.length,
      movimentacoes: v14.movements.length,
      vinculadas: 0,
      nomeInexistente: 0,
      nomeRepetido: 0,
    };
    const movements = v14.movements.map((m) => {
      const ids = porNome.get(m.product) ?? [];
      const nova = { id: m.id };
      if (ids.length === 1) {
        nova.produtoId = ids[0];
        relatorio.vinculadas += 1;
      } else {
        nova.produtoId = null;
        nova.produtoNome = m.product;
        nova.semVinculo =
          ids.length === 0 ? 'nome-inexistente' : 'nome-repetido';
        if (ids.length === 0) relatorio.nomeInexistente += 1;
        else relatorio.nomeRepetido += 1;
      }
      for (const campo of ['type', 'quantity', 'note', 'date']) {
        if (Object.prototype.hasOwnProperty.call(m, campo))
          nova[campo] = m[campo];
      }
      return nova;
    });
    const products = v14.products.map((p) => ({ ...p }));
    return {
      ok: true,
      dados: {
        products,
        movements,
        proximoIdProduto: maiorId(products, 'id') + 1,
        proximoIdMovimentacao: maiorId(movements, 'id') + 1,
      },
      relatorio,
    };
  }

  /**
   * Valida a forma mínima dos dados da v1.5 (chave stocklab.demo.v15) para que a
   * tela não quebre, e normaliza os contadores de id (D10: ids nunca reaproveitados).
   * Exige: raiz objeto; products e movements listas; produto com id inteiro > 0
   * único, name e sku em texto; movimentação com id inteiro > 0 único e
   * produtoId inteiro > 0 ou null (com null: produtoNome em texto e semVinculo
   * 'nome-inexistente' ou 'nome-repetido'). Tipo ('entrada'/'saida'; 'ajuste' exige
   * quantity >= 0, saldoAnterior, diferenca, motivo em note e data),
   * quantidade (inteiro > 0) e data (texto) só são exigidos quando presentes;
   * preço, estoque, categoria e observação não são validados (EV11).
   * Contadores: proximoIdProduto = maior entre o gravado (se inteiro >= 1), o maior
   * id de produto + 1 e o maior produtoId das movimentações + 1; proximoIdMovimentacao
   * = maior entre o gravado e o maior id de movimentação + 1.
   * Pura: não altera a entrada; devolve uma raiz nova com as mesmas listas.
   * @param {*} dados
   * @returns {{ok: true, dados: {products: Array, movements: Array, proximoIdProduto: number, proximoIdMovimentacao: number}} | {ok: false, erro: string}}
   */
  function validarDadosV15(dados) {
    if (!ehObjeto(dados))
      return { ok: false, erro: 'Dados ausentes ou fora do formato.' };
    if (!produtosValidos(dados.products))
      return { ok: false, erro: 'Lista de produtos inválida.' };
    if (!Array.isArray(dados.movements))
      return { ok: false, erro: 'Lista de movimentações inválida.' };
    const ids = new Set();
    for (let i = 0; i < dados.movements.length; i += 1) {
      const m = dados.movements[i];
      const vinculoOk =
        ehObjeto(m) &&
        (ehId(m.produtoId) ||
          (m.produtoId === null &&
            typeof m.produtoNome === 'string' &&
            SEM_VINCULO.includes(m.semVinculo)));
      if (
        !vinculoOk ||
        !ehId(m.id) ||
        ids.has(m.id) ||
        !camposDaMovimentacaoValidos(m)
      ) {
        return { ok: false, erro: 'Lista de movimentações inválida.' };
      }
      ids.add(m.id);
    }
    const contador = (x) => (Number.isSafeInteger(x) && x >= 1 ? x : 1);
    return {
      ok: true,
      dados: {
        products: dados.products,
        movements: dados.movements,
        proximoIdProduto: Math.max(
          contador(dados.proximoIdProduto),
          maiorId(dados.products, 'id') + 1,
          maiorId(dados.movements, 'produtoId') + 1,
        ),
        proximoIdMovimentacao: Math.max(
          contador(dados.proximoIdMovimentacao),
          maiorId(dados.movements, 'id') + 1,
        ),
      },
    };
  }

  /**
   * Como exibir o produto de uma movimentação (issue #5): o nome vem sempre do
   * produto atual, achado pelo id (igualdade estrita). Sem produto com esse id:
   * "Produto removido" e o id. Movimentação migrada sem vínculo: "Produto removido"
   * (nome inexistente) ou "Produto não identificado" (nome repetido) e o nome registrado.
   * Nunca lança; textos sem escape (quem monta HTML escapa).
   * @param {*} movimento
   * @param {Array<{id: number, name: string}>} produtos
   * @returns {{vinculado: true, nome: string} | {vinculado: false, rotulo: string, detalhe: string}}
   */
  function produtoDaMovimentacao(movimento, produtos) {
    const m = ehObjeto(movimento) ? movimento : {};
    if (ehId(m.produtoId)) {
      if (Array.isArray(produtos)) {
        for (const p of produtos) {
          if (ehObjeto(p) && p.id === m.produtoId) {
            return { vinculado: true, nome: String(p.name) };
          }
        }
      }
      return {
        vinculado: false,
        rotulo: 'Produto removido',
        detalhe: `id ${m.produtoId}`,
      };
    }
    return {
      vinculado: false,
      rotulo:
        m.semVinculo === 'nome-repetido'
          ? 'Produto não identificado'
          : 'Produto removido',
      detalhe: `nome registrado: ${typeof m.produtoNome === 'string' ? m.produtoNome : ''}`,
    };
  }

  // ---- Issue #29: regras do painel (movidas do app.js, comportamento idêntico) ----

  // ---- Cartão 11: estoque mínimo por consumo médio e prazo de reposição ----

  /** Mínimo usado quando o produto não tem histórico suficiente nem mínimo manual. */
  const ESTOQUE_MINIMO_PADRAO = 5;
  /** Janela, em dias, das saídas somadas para o consumo médio. */
  const JANELA_CONSUMO_DIAS = 30;
  /** Prazo de reposição, em dias, quando o produto não define o seu. */
  const PRAZO_REPOSICAO_PADRAO = 7;
  /** Dias de consumo cobertos pela segurança quando o produto não define a sua. */
  const DIAS_SEGURANCA_PADRAO = 3;
  /** Histórico mínimo (dias desde a 1ª movimentação do produto) para confiar no cálculo. */
  const HISTORICO_MINIMO_DIAS = 7;
  const MS_POR_DIA = 24 * 60 * 60 * 1000;
  const PRAZO_REPOSICAO_MAXIMO = 365;
  // Tolerância contra erro de ponto flutuante antes do ceil (ex.: 0.1 * 3).
  const EPSILON_CEIL = 1e-9;

  const CAMPOS_ESTOQUE_MINIMO = [
    {
      campo: 'prazoReposicaoDias',
      minimo: 1,
      maximo: PRAZO_REPOSICAO_MAXIMO,
      mensagem: `Informe o prazo de reposição em dias, um inteiro de 1 a ${PRAZO_REPOSICAO_MAXIMO}.`,
    },
    {
      campo: 'estoqueSeguranca',
      minimo: 0,
      maximo: Number.MAX_SAFE_INTEGER,
      mensagem:
        'Informe o estoque de segurança como um inteiro maior ou igual a zero.',
    },
    {
      campo: 'estoqueMinimoManual',
      minimo: 0,
      maximo: Number.MAX_SAFE_INTEGER,
      mensagem:
        'Informe o estoque mínimo manual como um inteiro maior ou igual a zero.',
    },
  ];

  // Ausente = undefined, null ou texto vazio (campo em branco no formulário).
  const campoAusente = (v) =>
    v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

  // Inteiro dentro da faixa (aceita texto numérico, como o campo "estoque"); senão null.
  function inteiroNaFaixa(v, minimo, maximo) {
    const n = typeof v === 'string' ? Number(v) : v;
    if (typeof n !== 'number' || !Number.isSafeInteger(n)) return null;
    return n >= minimo && n <= maximo ? (n === 0 ? 0 : n) : null;
  }

  /**
   * Valida os campos opcionais do estoque mínimo de um produto (prazoReposicaoDias
   * 1..365, estoqueSeguranca >= 0, estoqueMinimoManual >= 0). Ausente (undefined,
   * null ou texto vazio) = usa o padrão e o campo não aparece em `valores`.
   * @returns {{valores: object, erros: Array<{campo: string, mensagem: string}>}}
   */
  function validarCamposEstoqueMinimo(dados) {
    const d = ehObjeto(dados) ? dados : {};
    const valores = {};
    const erros = [];
    for (const { campo, minimo, maximo, mensagem } of CAMPOS_ESTOQUE_MINIMO) {
      if (campoAusente(d[campo])) continue;
      const n = inteiroNaFaixa(d[campo], minimo, maximo);
      if (n === null) erros.push({ campo, mensagem });
      else valores[campo] = n;
    }
    return { valores, erros };
  }

  // Instante em ms de uma data (Date, número ou texto ISO); NaN se inválida.
  function emMilissegundos(data) {
    if (data instanceof Date) return data.getTime();
    if (typeof data === 'number') return data;
    if (typeof data === 'string') return Date.parse(data);
    return NaN;
  }

  // Soma das saídas na janela e instante da 1ª movimentação (qualquer tipo) do produto.
  function resumoDoHistorico(produtoId, movimentacoes, dias, agora) {
    let saidas = 0;
    let primeira = null;
    if (!Array.isArray(movimentacoes) || !Number.isFinite(agora))
      return { saidas, primeira };
    for (const m of movimentacoes) {
      if (!ehObjeto(m) || m.produtoId !== produtoId) continue;
      const t = emMilissegundos(m.date);
      if (!Number.isFinite(t)) continue;
      if (primeira === null || t < primeira) primeira = t;
      const idade = agora - t;
      if (
        m.type === 'saida' &&
        Number.isFinite(m.quantity) &&
        m.quantity > 0 &&
        idade >= 0 &&
        idade <= dias * MS_POR_DIA
      ) {
        saidas += m.quantity;
      }
    }
    return { saidas, primeira };
  }

  const diasValidos = (dias) => (ehId(dias) ? dias : JANELA_CONSUMO_DIAS);

  /**
   * Consumo médio diário: soma das saídas do produto nos últimos `dias` dias
   * (de hoje - dias até hoje, inclusive) dividida por `dias`. Só 'saida' conta
   * (entradas e outros tipos são ignorados). `dias` inválido usa 30. Sem lista,
   * sem `hoje` válido ou sem saídas: 0. `hoje` é sempre injetado (Date, número ou ISO).
   * @returns {number}
   */
  function calcularConsumoMedioDiario(produtoId, movimentacoes, dias, hoje) {
    const d = diasValidos(dias);
    const { saidas } = resumoDoHistorico(
      produtoId,
      movimentacoes,
      d,
      emMilissegundos(hoje),
    );
    return saidas / d;
  }

  /**
   * Estoque mínimo do produto: ceil(consumoMedioDiario × prazoReposicaoDias +
   * estoqueSeguranca). prazoReposicaoDias (padrão 7) e estoqueSeguranca (padrão
   * ceil(consumo × 3)) vêm do produto quando válidos. Usa o cálculo (origem
   * 'calculado') só se há saídas na janela E a 1ª movimentação do produto tem 7
   * dias ou mais; senão usa estoqueMinimoManual ('manual') e, sem ele,
   * ESTOQUE_MINIMO_PADRAO ('padrao'). Pura: `hoje` é injetado.
   * @param {object} produto {id, prazoReposicaoDias?, estoqueSeguranca?, estoqueMinimoManual?}
   * @param {Array<object>} movimentacoes
   * @param {{hoje: Date|number|string, dias?: number}} [opcoes]
   * @returns {{estoqueMinimo: number, origem: 'calculado'|'manual'|'padrao', consumoMedioDiario: number, dias: number, prazoReposicaoDias: number, estoqueSeguranca: number}}
   */
  function calcularEstoqueMinimo(produto, movimentacoes, opcoes = {}) {
    const p = ehObjeto(produto) ? produto : {};
    const o = ehObjeto(opcoes) ? opcoes : {};
    const dias = diasValidos(o.dias);
    const agora = emMilissegundos(o.hoje);
    const { saidas, primeira } = resumoDoHistorico(
      p.id,
      movimentacoes,
      dias,
      agora,
    );
    const consumoMedioDiario = saidas / dias;
    const prazo = inteiroNaFaixa(
      p.prazoReposicaoDias,
      1,
      PRAZO_REPOSICAO_MAXIMO,
    );
    const prazoReposicaoDias = prazo === null ? PRAZO_REPOSICAO_PADRAO : prazo;
    const seg = inteiroNaFaixa(p.estoqueSeguranca, 0, Number.MAX_SAFE_INTEGER);
    const estoqueSeguranca =
      seg === null
        ? Math.ceil(consumoMedioDiario * DIAS_SEGURANCA_PADRAO - EPSILON_CEIL)
        : seg;
    const base = {
      consumoMedioDiario,
      dias,
      prazoReposicaoDias,
      estoqueSeguranca,
    };
    const historicoOk =
      primeira !== null &&
      agora - primeira >= HISTORICO_MINIMO_DIAS * MS_POR_DIA;
    if (saidas > 0 && historicoOk) {
      return {
        estoqueMinimo: Math.ceil(
          consumoMedioDiario * prazoReposicaoDias +
            estoqueSeguranca -
            EPSILON_CEIL,
        ),
        origem: 'calculado',
        ...base,
      };
    }
    const manual = inteiroNaFaixa(
      p.estoqueMinimoManual,
      0,
      Number.MAX_SAFE_INTEGER,
    );
    if (manual !== null) {
      return { estoqueMinimo: manual, origem: 'manual', ...base };
    }
    return { estoqueMinimo: ESTOQUE_MINIMO_PADRAO, origem: 'padrao', ...base };
  }

  /**
   * Situação do produto frente ao estoque mínimo. stock === 0: 'Sem estoque'
   * (zero); com mínimo calculado ou manual, stock <= mínimo: 'Estoque baixo'
   * (low); com o mínimo padrão (sem histórico nem mínimo manual) vale a regra
   * da v1.5, stock < 5, para não mudar a situação dos dados existentes; senão
   * 'Disponível' (good) - o cartão chama de "Normal", o rótulo foi mantido.
   * Sem `resultadoMinimo` válido, usa o mínimo padrão (ESTOQUE_MINIMO_PADRAO).
   * @param {{stock: number}} produto
   * @param {{estoqueMinimo: number, origem: string}} [resultadoMinimo] De calcularEstoqueMinimo.
   * @returns {{rotulo: string, classe: 'zero'|'low'|'good'}} Objeto novo.
   */
  function obterSituacao(produto, resultadoMinimo) {
    const estoque = ehObjeto(produto) ? produto.stock : undefined;
    const valido =
      ehObjeto(resultadoMinimo) &&
      typeof resultadoMinimo.estoqueMinimo === 'number';
    if (estoque === 0) return { rotulo: 'Sem estoque', classe: 'zero' };
    const { estoqueMinimo, origem } = valido
      ? resultadoMinimo
      : { estoqueMinimo: ESTOQUE_MINIMO_PADRAO, origem: 'padrao' };
    const baixo =
      origem === 'padrao' ? estoque < estoqueMinimo : estoque <= estoqueMinimo;
    if (baixo) return { rotulo: 'Estoque baixo', classe: 'low' };
    return { rotulo: 'Disponível', classe: 'good' };
  }

  /**
   * Produtos em alerta pelo estoque mínimo de cada produto (obterSituacao):
   * inclui os sem estoque, do menor para o maior saldo (sort estável). Array novo.
   */
  function produtosEmAlertaComMinimo(produtos, movimentacoes, hoje) {
    if (!Array.isArray(produtos)) return [];
    return produtos
      .filter(
        (p) =>
          ehObjeto(p) &&
          obterSituacao(p, calcularEstoqueMinimo(p, movimentacoes, { hoje }))
            .classe !== 'good',
      )
      .sort((a, b) => a.stock - b.stock);
  }

  /** Quantidade de produtos e soma dos saldos (como o painel sempre somou). */
  function totaisDoPainel(produtos) {
    if (!Array.isArray(produtos)) return { produtos: 0, unidades: 0 };
    return {
      produtos: produtos.length,
      unidades: produtos.reduce((soma, p) => soma + p.stock, 0),
    };
  }

  /**
   * Movimentações da mais recente para a mais antiga, pela ordem de registro
   * (a do array, não a data). n ausente: todas. Não altera a entrada.
   */
  function ultimasMovimentacoes(movimentos, n) {
    if (!Array.isArray(movimentos)) return [];
    const todas = [...movimentos].reverse();
    return n === undefined ? todas : todas.slice(0, n);
  }

  /**
   * Texto comparável para a busca (cartão 23): sem acentos (NFD e remoção das
   * marcas combinantes), em minúsculas e sem espaços nas pontas. Quem não é
   * texto vira ''. Usada por filtrarProdutos, logo na tela e na API.
   */
  function normalizarTexto(s) {
    if (typeof s !== 'string') return '';
    return s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  /**
   * Filtro da aba Produtos: categoria exata (select) e busca textual contida no
   * nome, no SKU ou na categoria, ignorando maiúsculas, acentos e espaços nas
   * pontas (normalizarTexto, cartão 23).
   * @param {{busca?: string, categoria?: string}} filtro
   */
  function filtrarProdutos(produtos, filtro) {
    if (!Array.isArray(produtos)) return [];
    const f = ehObjeto(filtro) ? filtro : {};
    const busca = normalizarTexto(f.busca);
    const categoria = typeof f.categoria === 'string' ? f.categoria : '';
    return produtos.filter(
      (p) =>
        (!categoria || p.category === categoria) &&
        (!busca ||
          normalizarTexto(p.name).includes(busca) ||
          normalizarTexto(p.sku).includes(busca) ||
          normalizarTexto(p.category).includes(busca)),
    );
  }

  /**
   * Monta um CSV pt-BR a partir de linhas (a primeira é o cabeçalho): todo campo
   * entre aspas (aspas internas dobradas), separador ";" e linhas com \r\n.
   * Não inclui BOM: quem entrega o arquivo (Blob no navegador, resposta no
   * servidor) acrescenta o BOM UTF-8 para o Excel acertar os acentos.
   * Proteção contra injeção de fórmula (OWASP): célula de texto que começa com
   * = + - @ tabulação ou CR ganha um apóstrofo na frente. Efeito colateral
   * aceito: um número negativo já formatado como texto ("-2") também ganha o
   * apóstrofo e deixa de ser lido como número. null e undefined viram "".
   * @param {Array<Array<*>>} linhas
   * @returns {string}
   */
  function gerarCsv(linhas) {
    const celula = (valor) => {
      let t = valor === null || valor === undefined ? '' : String(valor);
      if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
      return '"' + t.replace(/"/g, '""') + '"';
    };
    return (Array.isArray(linhas) ? linhas : [])
      .map((l) => (Array.isArray(l) ? l : []).map(celula).join(';'))
      .join('\r\n');
  }

  /**
   * Número em formato pt-BR para planilha: vírgula decimal, casas fixas e sem
   * separador de milhar (o Excel pt-BR lê "1234,50" com mais segurança).
   * Valor não finito vira "".
   * @param {number} n
   * @param {number} [casas=2]
   * @returns {string}
   */
  function formatarDecimalBR(n, casas = 2) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return '';
    return n.toFixed(casas).replace('.', ',');
  }

  /**
   * Nome do arquivo CSV com a data local: `<prefixo>-AAAA-MM-DD.csv`.
   * @param {string} prefixo Ex.: 'stocklab-produtos'.
   * @param {Date} data
   * @returns {string}
   */
  function nomeArquivoCsv(prefixo, data) {
    const d =
      data instanceof Date && !Number.isNaN(data.getTime()) ? data : new Date();
    const dois = (n) => String(n).padStart(2, '0');
    return `${prefixo}-${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}.csv`;
  }

  /**
   * CSV dos produtos (sem BOM): SKU, Nome, Categoria, Preço unitário (R$),
   * Estoque, Valor total (R$) (preço × estoque em centavos) e Situação.
   * @param {Array<{sku: string, name: string, category: string, price: number, stock: number}>} produtos
   * @param {{movimentacoes?: Array<object>, hoje?: Date}} [opcoes] Com as
   *   movimentações e a data de hoje, a coluna Situação usa o estoque mínimo do
   *   cartão 11 (a mesma regra da tela e da API); sem elas, usa o mínimo padrão.
   */
  function montarCsvProdutos(produtos, opcoes = {}) {
    const { movimentacoes, hoje } = opcoes || {};
    const comMinimo =
      Array.isArray(movimentacoes) &&
      hoje instanceof Date &&
      !Number.isNaN(hoje.getTime());
    const situacao = (p) =>
      comMinimo
        ? obterSituacao(p, calcularEstoqueMinimo(p, movimentacoes, { hoje }))
        : obterSituacao(p);
    const cabecalho = [
      'SKU',
      'Nome',
      'Categoria',
      'Preço unitário (R$)',
      'Estoque',
      'Valor total (R$)',
      'Situação',
    ];
    const linhas = (Array.isArray(produtos) ? produtos : []).map((p) => [
      p.sku,
      p.name,
      p.category,
      formatarDecimalBR(p.price),
      p.stock,
      formatarDecimalBR(calcularValorEmEstoque([p])),
      situacao(p).rotulo,
    ]);
    return gerarCsv([cabecalho, ...linhas]);
  }

  /**
   * CSV das movimentações (sem BOM), na ordem recebida: Data (dd/mm/aaaa hh:mm,
   * hora local), Produto (nome ou rótulo), SKU (se o produto ainda existe),
   * Tipo, Quantidade e Observação. Tipo desconhecido sai com o valor cru.
   */
  function montarCsvMovimentacoes(movimentos, produtos) {
    const cabecalho = [
      'Data',
      'Produto',
      'SKU',
      'Tipo',
      'Quantidade',
      'Observação',
    ];
    const tipos = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste' };
    const dois = (n) => String(n).padStart(2, '0');
    const linhas = (Array.isArray(movimentos) ? movimentos : []).map((m) => {
      const prod = produtoDaMovimentacao(m, produtos);
      const d = new Date(m && m.date);
      const data = Number.isNaN(d.getTime())
        ? ''
        : `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
      let sku = '';
      if (prod.vinculado && Array.isArray(produtos)) {
        const p = produtos.find((x) => x && x.id === m.produtoId);
        sku = p ? p.sku : '';
      }
      return [
        data,
        prod.vinculado ? prod.nome : prod.rotulo,
        sku,
        Object.hasOwn(tipos, m && m.type) ? tipos[m.type] : m && m.type,
        m && m.quantity,
        m && m.note,
      ];
    });
    return gerarCsv([cabecalho, ...linhas]);
  }

  /**
   * Nome, SKU e estoque do formulário de produto (o preço é validarPreco).
   * Obsoleta desde a issue #23: o formulário usa validarProduto. Mantida na API
   * (U20, RP9) sem mudança de comportamento.
   * Nome e SKU com trim e obrigatórios; estoque inteiro >= 0. Com novalidate,
   * campo vazio chega como '': não pode virar 0.
   * @param {{nome: string, sku: string, estoque: string}} campos Valores crus.
   * @returns {{ok: true, nome: string, sku: string, estoque: number} | {ok: false}}
   */
  function validarCamposProduto(campos) {
    const c = ehObjeto(campos) ? campos : {};
    const nome = typeof c.nome === 'string' ? c.nome.trim() : '';
    const sku = typeof c.sku === 'string' ? c.sku.trim() : '';
    const estoque =
      c.estoque === '' || c.estoque === undefined ? NaN : Number(c.estoque);
    if (!nome || !sku || !Number.isInteger(estoque) || estoque < 0)
      return { ok: false };
    return { ok: true, nome, sku, estoque };
  }

  // ---- Issue #30: usuários, perfis e permissões (login local, sem servidor) ----

  const PERFIS = Object.freeze(['administrador', 'gestor', 'operador']);
  const ROTULOS_PERFIL = Object.freeze({
    administrador: 'Administrador',
    gestor: 'Gestor',
    operador: 'Operador',
  });
  const PERMISSOES = Object.freeze([
    'movimentar',
    'produto_editar',
    'produto_excluir',
    'exportar',
    'restaurar',
    'gerenciar_usuarios',
  ]);
  // gerenciar_usuarios é exclusiva e fixa do Administrador: não entra na matriz
  // (um Gestor que gerenciasse usuários poderia se promover a admin).
  const PERMISSOES_CONFIGURAVEIS = Object.freeze(
    PERMISSOES.filter((p) => p !== 'gerenciar_usuarios'),
  );
  const ROTULOS_PERMISSAO = Object.freeze({
    movimentar: 'Registrar movimentação',
    produto_editar: 'Cadastrar e editar produtos',
    produto_excluir: 'Excluir produtos',
    exportar: 'Exportar CSV',
    restaurar: 'Restaurar dados',
    gerenciar_usuarios: 'Gerenciar usuários e permissões',
  });
  const PERMISSOES_PADRAO = Object.freeze({
    gestor: Object.freeze([
      'movimentar',
      'produto_editar',
      'produto_excluir',
      'exportar',
    ]),
    operador: Object.freeze(['movimentar']),
  });
  const USUARIO_FORMATO = /^[a-z0-9._-]{3,32}$/;
  const ERRO_USUARIO =
    'O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.';
  const NOME_MAXIMO = 60;
  const SENHA_MINIMO = 8;
  const SENHA_MAXIMO = 128;
  const ITERACOES_MINIMO = 100000;
  const ITERACOES_MAXIMO = 5000000;
  const HEX_32 = /^[0-9a-f]{32}$/;
  const HEX_64 = /^[0-9a-f]{64}$/;
  const ehTexto = (x) => typeof x === 'string';
  const tamanho = (s) => [...s].length; // pontos de código (emoji conta 1)
  // eslint-disable-next-line no-control-regex
  const CONTROLE = /[\u0000-\u001f\u007f]/;

  /** Usuário como é gravado e comparado: sem espaços nas pontas e em minúsculas. */
  function normalizarUsuario(usuario) {
    return ehTexto(usuario) ? usuario.trim().toLowerCase() : '';
  }

  /**
   * Nome de exibição: 1 a 60 caracteres depois do trim, sem caracteres de controle.
   * @returns {{ok: true, nome: string} | {ok: false, campo: 'nome', erro: string}}
   */
  function validarNomeExibicao(nome) {
    const n = ehTexto(nome) ? nome.trim() : '';
    if (!n)
      return { ok: false, campo: 'nome', erro: 'Informe o nome de exibição.' };
    if (tamanho(n) > NOME_MAXIMO)
      return {
        ok: false,
        campo: 'nome',
        erro: 'O nome pode ter no máximo 60 caracteres.',
      };
    if (CONTROLE.test(n))
      return {
        ok: false,
        campo: 'nome',
        erro: 'O nome não pode ter caracteres de controle.',
      };
    return { ok: true, nome: n };
  }

  /**
   * Novo usuário. Ordem: usuario (formato, depois unicidade sem diferenciar
   * maiúsculas), nome, perfil.
   * @param {{usuario: *, nome: *, perfil: *}} dados
   * @param {Array<{usuario: string}>} usuarios Usuários já cadastrados.
   * @returns {{ok: true, usuario: string, nome: string, perfil: string} | {ok: false, campo: string, erro: string}}
   */
  function validarNovoUsuario(dados, usuarios) {
    const d = ehObjeto(dados) ? dados : {};
    const usuario = normalizarUsuario(d.usuario);
    if (!USUARIO_FORMATO.test(usuario))
      return { ok: false, campo: 'usuario', erro: ERRO_USUARIO };
    const lista = Array.isArray(usuarios) ? usuarios : [];
    if (
      lista.some((u) => ehObjeto(u) && normalizarUsuario(u.usuario) === usuario)
    )
      return { ok: false, campo: 'usuario', erro: 'Este usuário já existe.' };
    const nome = validarNomeExibicao(d.nome);
    if (!nome.ok) return nome;
    if (!PERFIS.includes(d.perfil))
      return {
        ok: false,
        campo: 'perfil',
        erro: 'Selecione um perfil válido.',
      };
    return { ok: true, usuario, nome: nome.nome, perfil: d.perfil };
  }

  /**
   * Senha nova: 8 a 128 caracteres (pontos de código), não só espaços, e
   * confirmação idêntica. A senha não sofre trim.
   * @returns {{ok: true} | {ok: false, campo: 'senha'|'confirmacao', erro: string}}
   */
  function validarSenha(senha, confirmacao) {
    if (!ehTexto(senha) || tamanho(senha) < SENHA_MINIMO)
      return {
        ok: false,
        campo: 'senha',
        erro: 'A senha precisa ter pelo menos 8 caracteres.',
      };
    if (tamanho(senha) > SENHA_MAXIMO)
      return {
        ok: false,
        campo: 'senha',
        erro: 'A senha pode ter no máximo 128 caracteres.',
      };
    if (!senha.trim())
      return {
        ok: false,
        campo: 'senha',
        erro: 'A senha não pode ter só espaços.',
      };
    if (confirmacao !== senha)
      return {
        ok: false,
        campo: 'confirmacao',
        erro: 'A confirmação não confere com a senha.',
      };
    return { ok: true };
  }

  /**
   * Permissões efetivas de um perfil, na ordem de PERMISSOES. Administrador:
   * todas (fixas). Gestor/Operador: as da configuração que forem configuráveis.
   * Configuração ausente ou inválida, ou perfil desconhecido: [] (falha fechada).
   * @returns {string[]} Array novo.
   */
  function permissoesDoPerfil(perfil, permissoes) {
    if (perfil === 'administrador') return [...PERMISSOES];
    if (perfil !== 'gestor' && perfil !== 'operador') return [];
    const lista =
      ehObjeto(permissoes) && Array.isArray(permissoes[perfil])
        ? permissoes[perfil]
        : [];
    return PERMISSOES_CONFIGURAVEIS.filter((p) => lista.includes(p));
  }

  /**
   * true só para usuário ativo (ativo === true) que tem a permissão. Vale a
   * mesma regra de permissoesDoUsuario: individuais, se existirem; senão, as do perfil.
   */
  function temPermissao(usuario, permissao, permissoes) {
    return permissoesDoUsuario(usuario, permissoes).includes(permissao);
  }

  /**
   * Mudança de perfil e/ou situação de um usuário, simulada sobre a lista
   * recebida (que o app relê do armazenamento). Nunca deixa a lista sem
   * administrador ativo. Não altera a entrada.
   * @param {Array} usuarios
   * @param {number} id
   * @param {{perfil?: string, ativo?: boolean}} mudanca
   * @returns {{ok: true, usuario: object} | {ok: false, campo: string, erro: string}}
   */
  function validarAlteracaoUsuario(usuarios, id, mudanca) {
    const lista = Array.isArray(usuarios) ? usuarios.filter(ehObjeto) : [];
    const alvo = lista.find((u) => u.id === id);
    if (!alvo)
      return {
        ok: false,
        campo: 'usuario',
        erro: 'Usuário não encontrado; ele pode ter sido alterado em outra aba. Nenhuma alteração foi salva.',
      };
    const m = ehObjeto(mudanca) ? mudanca : {};
    const mudaPerfil = temProp(m, 'perfil');
    const mudaAtivo = temProp(m, 'ativo');
    if (mudaPerfil && !PERFIS.includes(m.perfil))
      return {
        ok: false,
        campo: 'perfil',
        erro: 'Selecione um perfil válido.',
      };
    if (mudaAtivo && typeof m.ativo !== 'boolean')
      return { ok: false, campo: 'ativo', erro: 'Situação inválida.' };
    const novo = { ...alvo };
    if (mudaPerfil) {
      // As permissões individuais foram marcadas para o perfil antigo: voltam ao padrão do novo.
      if (m.perfil !== alvo.perfil) delete novo.permissoesIndividuais;
      novo.perfil = m.perfil;
    }
    if (mudaAtivo) novo.ativo = m.ativo;
    const adminsAtivos = lista
      .map((u) => (u === alvo ? novo : u))
      .filter((u) => u.perfil === 'administrador' && u.ativo === true).length;
    if (adminsAtivos === 0)
      return {
        ok: false,
        campo: mudaAtivo && m.ativo === false ? 'ativo' : 'perfil',
        erro: 'É preciso manter pelo menos um administrador ativo.',
      };
    return { ok: true, usuario: novo };
  }

  /**
   * Configuração de permissões {gestor: [], operador: []}: só ids configuráveis.
   * Devolve listas novas em ordem canônica e sem repetição; chaves extras são ignoradas.
   * @returns {{ok: true, permissoes: {gestor: string[], operador: string[]}} | {ok: false, erro: string}}
   */
  function validarPermissoes(permissoes) {
    const erro = { ok: false, erro: 'Permissões inválidas.' };
    if (!ehObjeto(permissoes)) return erro;
    const saida = {};
    for (const perfil of ['gestor', 'operador']) {
      const lista = permissoes[perfil];
      if (
        !Array.isArray(lista) ||
        lista.some((p) => !PERMISSOES_CONFIGURAVEIS.includes(p))
      )
        return erro;
      saida[perfil] = PERMISSOES_CONFIGURAVEIS.filter((p) => lista.includes(p));
    }
    return { ok: true, permissoes: saida };
  }

  function usuarioGravadoValido(u) {
    return (
      ehObjeto(u) &&
      ehId(u.id) &&
      ehTexto(u.usuario) &&
      USUARIO_FORMATO.test(u.usuario) &&
      validarNomeExibicao(u.nome).nome === u.nome &&
      PERFIS.includes(u.perfil) &&
      typeof u.ativo === 'boolean' &&
      Number.isSafeInteger(u.geracao) &&
      u.geracao >= 0 &&
      ehTexto(u.salt) &&
      HEX_32.test(u.salt) &&
      ehTexto(u.hash) &&
      HEX_64.test(u.hash) &&
      Number.isSafeInteger(u.iteracoes) &&
      u.iteracoes >= ITERACOES_MINIMO &&
      u.iteracoes <= ITERACOES_MAXIMO &&
      trocarSenhaValido(u) &&
      permissoesIndividuaisValidas(u)
    );
  }

  /** Lista só de ids configuráveis, sem repetição (formato gravado). */
  const listaConfiguravel = (lista) =>
    Array.isArray(lista) &&
    lista.every((p) => PERMISSOES_CONFIGURAVEIS.includes(p)) &&
    new Set(lista).size === lista.length;

  /** trocarSenha é opcional: true marca a senha inicial que a pessoa deve trocar no primeiro login. */
  const trocarSenhaValido = (u) =>
    !temProp(u, 'trocarSenha') || typeof u.trocarSenha === 'boolean';

  /** permissoesIndividuais é opcional e só existe para Gestor e Operador. */
  function permissoesIndividuaisValidas(u) {
    if (!temProp(u, 'permissoesIndividuais')) return true;
    return (
      u.perfil !== 'administrador' && listaConfiguravel(u.permissoesIndividuais)
    );
  }

  const dataIsoValida = (x) =>
    ehTexto(x) && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));

  // Texto de motivo já aparado e dentro do limite (formato gravado).
  const motivoGravadoValido = (x) => {
    const r = validarMotivo(x, 'motivo', 'x');
    return r.ok && r.motivo === x;
  };

  /** Pedido de acesso como é gravado (ver modelo-de-dados.md, 9.1). */
  function solicitacaoGravadaValida(sol) {
    if (
      !ehObjeto(sol) ||
      !ehId(sol.id) ||
      !ehId(sol.gestorId) ||
      !ehTexto(sol.nome) ||
      validarNomeExibicao(sol.nome).nome !== sol.nome ||
      !ehTexto(sol.usuario) ||
      !USUARIO_FORMATO.test(sol.usuario) ||
      !motivoGravadoValido(sol.motivo) ||
      !NIVEIS_SOLICITACAO.includes(sol.nivel) ||
      (sol.perfil !== 'gestor' && sol.perfil !== 'operador') ||
      !listaConfiguravel(sol.permissoes) ||
      !SITUACOES_SOLICITACAO.includes(sol.situacao) ||
      !dataIsoValida(sol.criadaEm)
    )
      return false;
    if (sol.situacao === 'pendente') return true;
    if (!ehId(sol.decididaPor) || !dataIsoValida(sol.decididaEm)) return false;
    if (sol.situacao === 'recusado')
      return motivoGravadoValido(sol.motivoRecusa);
    return listaConfiguravel(sol.concedidas);
  }

  function copiarSolicitacao(sol) {
    const c = {
      id: sol.id,
      gestorId: sol.gestorId,
      nome: sol.nome,
      usuario: sol.usuario,
      motivo: sol.motivo,
      nivel: sol.nivel,
      perfil: sol.perfil,
      permissoes: [...sol.permissoes],
      situacao: sol.situacao,
      criadaEm: sol.criadaEm,
    };
    if (sol.situacao === 'pendente') return c;
    c.decididaPor = sol.decididaPor;
    c.decididaEm = sol.decididaEm;
    if (sol.situacao === 'recusado') c.motivoRecusa = sol.motivoRecusa;
    else c.concedidas = [...sol.concedidas];
    return c;
  }

  /**
   * Valida o conteúdo da chave stocklab.acesso.v15 na versão atual (2), já com
   * JSON.parse. Exige pelo menos 1 usuário, ids e usuários únicos, campos no
   * formato, pelo menos 1 administrador ativo, permissoesIndividuais só de
   * Gestor e Operador e a lista de solicitações (ids únicos, no máximo um
   * pedido pendente por usuário). Devolve cópia só com os campos conhecidos e
   * os contadores proximoIdUsuario e proximoIdSolicitacao = max(gravado válido
   * ou 1, maior id + 1). A versão 1 não é aceita aqui: use migrarDadosAcesso.
   * @returns {{ok: true, dados: object} | {ok: false, erro: string}}
   */
  function validarDadosAcesso(dados) {
    if (!ehObjeto(dados) || dados.versao !== 2)
      return {
        ok: false,
        erro: 'Dados de acesso ausentes ou fora do formato.',
      };
    const lista = dados.usuarios;
    const erroLista = { ok: false, erro: 'Lista de usuários inválida.' };
    if (!Array.isArray(lista) || lista.length === 0) return erroLista;
    const ids = new Set();
    const nomes = new Set();
    for (const u of lista) {
      if (!usuarioGravadoValido(u) || ids.has(u.id) || nomes.has(u.usuario))
        return erroLista;
      ids.add(u.id);
      nomes.add(u.usuario);
    }
    if (!lista.some((u) => u.perfil === 'administrador' && u.ativo === true))
      return { ok: false, erro: 'Nenhum administrador ativo.' };
    const p = validarPermissoes(dados.permissoes);
    if (!p.ok) return p;
    const pedidos = dados.solicitacoes;
    const erroPedidos = { ok: false, erro: 'Lista de solicitações inválida.' };
    if (!Array.isArray(pedidos)) return erroPedidos;
    const idsPedidos = new Set();
    const pendentes = new Set();
    for (const sol of pedidos) {
      if (!solicitacaoGravadaValida(sol) || idsPedidos.has(sol.id))
        return erroPedidos;
      idsPedidos.add(sol.id);
      if (sol.situacao === 'pendente') {
        if (pendentes.has(sol.usuario)) return erroPedidos;
        pendentes.add(sol.usuario);
      }
    }
    const usuarios = lista.map((u) => {
      const c = {
        id: u.id,
        usuario: u.usuario,
        nome: u.nome,
        perfil: u.perfil,
        ativo: u.ativo,
        geracao: u.geracao,
        salt: u.salt,
        hash: u.hash,
        iteracoes: u.iteracoes,
      };
      if (temProp(u, 'permissoesIndividuais'))
        c.permissoesIndividuais = somenteConfiguraveis(u.permissoesIndividuais);
      if (u.trocarSenha === true) c.trocarSenha = true;
      return c;
    });
    const solicitacoes = pedidos.map(copiarSolicitacao);
    const contador = (valor, itens) =>
      Math.max(
        Number.isSafeInteger(valor) && valor >= 1 ? valor : 1,
        maiorId(itens, 'id') + 1,
      );
    return {
      ok: true,
      dados: {
        versao: 2,
        usuarios,
        permissoes: p.permissoes,
        solicitacoes,
        proximoIdUsuario: contador(dados.proximoIdUsuario, usuarios),
        proximoIdSolicitacao: contador(
          dados.proximoIdSolicitacao,
          solicitacoes,
        ),
      },
    };
  }

  /**
   * Lê os dados de acesso gravados em qualquer versão. A versão 2 passa por
   * validarDadosAcesso. A versão 1 (usuários, matriz de permissões e contador,
   * sem permissões individuais nem solicitações) é convertida sem perda para a
   * 2: mesmos usuários, senhas (salt, hash, iteracoes), geração, perfis e
   * matriz; solicitacoes = [] e proximoIdSolicitacao = 1. Dados da versão 1
   * inválidos continuam inválidos.
   * @returns {{ok: true, dados: object, migrado: boolean} | {ok: false, erro: string}}
   */
  function migrarDadosAcesso(dados) {
    if (!ehObjeto(dados) || dados.versao !== 1) {
      const r = validarDadosAcesso(dados);
      return r.ok ? { ok: true, dados: r.dados, migrado: false } : r;
    }
    const usuarios = Array.isArray(dados.usuarios)
      ? dados.usuarios.map((u) => {
          if (!ehObjeto(u)) return u;
          const { permissoesIndividuais, ...resto } = u;
          return resto;
        })
      : dados.usuarios;
    const r = validarDadosAcesso({
      versao: 2,
      usuarios,
      permissoes: dados.permissoes,
      solicitacoes: [],
      proximoIdUsuario: dados.proximoIdUsuario,
      proximoIdSolicitacao: 1,
    });
    return r.ok ? { ok: true, dados: r.dados, migrado: true } : r;
  }

  /**
   * Espera, em ms, antes da próxima tentativa de login, dado o número de falhas
   * seguidas na aba: 0 até 4 falhas; da 5ª em diante 1 s, 2 s, 4 s, 8 s, 16 s e 30 s (teto).
   */
  function atrasoLogin(falhas) {
    if (!Number.isSafeInteger(falhas) || falhas < 5) return 0;
    return Math.min(1000 * 2 ** Math.min(falhas - 5, 5), 30000);
  }

  // ---- Issue #23: cadastro de produto (SKU único, categorias fixas) ----

  /** Categorias do cadastro e do filtro, nesta ordem (premissa da pergunta 10 da #10). */
  const CATEGORIAS = Object.freeze(['Informática', 'Escritório', 'Acessórios']);
  const PRODUTO_NOME_MAXIMO = 70;
  const SKU_MAXIMO = 20;

  /** SKU como é gravado e comparado: sem espaços nas pontas e em maiúsculas. */
  const normalizarSku = (sku) =>
    typeof sku === 'string' ? sku.trim().toUpperCase() : '';

  /**
   * Valida e normaliza o produto do formulário (cadastro ou edição). Agrega todos
   * os erros, no máximo um por campo, na ordem do formulário: nome, sku,
   * categoria, preco, estoque.
   * - nome: trim, obrigatório, até 70 caracteres (pode repetir: vínculo por id);
   * - sku: trim + maiúsculas, obrigatório, até 20 (depois de normalizar) e único
   *   entre os produtos, comparando os dois lados normalizados e ignorando o
   *   produto idAtual (igualdade estrita);
   * - categoria: exatamente um item de CATEGORIAS;
   * - preco: número, pelas regras de validarPreco (não arredonda: D2/R06);
   * - estoque: inteiro seguro >= 0; texto vazio não vira 0; -0 vira 0.
   * - prazoReposicaoDias (1..365), estoqueSeguranca e estoqueMinimoManual (>= 0):
   *   opcionais (cartão 11); ausentes não entram no produto; inválidos geram erro com o campo.
   * A unicidade não é exigida na carga dos dados (ver skusDuplicados).
   * @param {{nome: string, sku: string, categoria: string, preco: number, estoque: number|string}} dados
   * @param {Array<object>} produtos Produtos gravados (itens que não são objeto são ignorados).
   * @param {number|null} [idAtual] Id do produto em edição; null ou ausente no cadastro.
   * @returns {{ok: true, produto: {name: string, sku: string, category: string, price: number, stock: number}}
   *   | {ok: false, erros: Array<{campo: 'nome'|'sku'|'categoria'|'preco'|'estoque', mensagem: string}>}}
   */
  function validarProduto(dados, produtos, idAtual) {
    const d = ehObjeto(dados) ? dados : {};
    const lista = Array.isArray(produtos) ? produtos : [];
    const erros = [];
    const erro = (campo, mensagem) => erros.push({ campo, mensagem });

    const nome = typeof d.nome === 'string' ? d.nome.trim() : '';
    if (!nome) erro('nome', 'Informe o nome do produto.');
    else if (tamanho(nome) > PRODUTO_NOME_MAXIMO)
      erro('nome', 'O nome do produto pode ter no máximo 70 caracteres.');

    const sku = normalizarSku(d.sku);
    if (!sku) erro('sku', 'Informe o SKU.');
    else if (tamanho(sku) > SKU_MAXIMO)
      erro('sku', 'O SKU pode ter no máximo 20 caracteres.');
    else if (
      lista.some(
        (p) => ehObjeto(p) && p.id !== idAtual && normalizarSku(p.sku) === sku,
      )
    )
      erro('sku', 'SKU já cadastrado.');

    const categoria = CATEGORIAS.includes(d.categoria) ? d.categoria : '';
    if (!categoria) erro('categoria', 'Escolha uma categoria da lista.');

    const preco = validarPreco(d.preco);
    if (!preco.ok) erro('preco', preco.erro);

    const estoque =
      typeof d.estoque === 'number'
        ? d.estoque
        : typeof d.estoque === 'string' && d.estoque.trim() !== ''
          ? Number(d.estoque)
          : NaN;
    if (!Number.isSafeInteger(estoque) || estoque < 0)
      erro('estoque', 'Informe uma quantidade inteira maior ou igual a zero.');

    const minimo = validarCamposEstoqueMinimo(d);
    for (const e of minimo.erros) erro(e.campo, e.mensagem);

    if (erros.length) return { ok: false, erros };
    return {
      ok: true,
      produto: {
        name: nome,
        sku,
        category: categoria,
        price: preco.preco,
        stock: estoque === 0 ? 0 : estoque, // "-0" vira 0
        ...minimo.valores,
      },
    };
  }

  /**
   * SKUs repetidos entre os produtos (comparação normalizada), na ordem da 1ª
   * ocorrência, com quantos produtos usam cada um. SKU vazio, ausente ou que não
   * é texto é ignorado. Só informa: não altera nem recusa os dados (issue #23).
   * @returns {Array<{sku: string, quantidade: number}>} Array novo.
   */
  function skusDuplicados(produtos) {
    const contagem = new Map();
    for (const p of Array.isArray(produtos) ? produtos : []) {
      if (!ehObjeto(p)) continue;
      const sku = normalizarSku(p.sku);
      if (sku) contagem.set(sku, (contagem.get(sku) || 0) + 1);
    }
    return [...contagem]
      .filter(([, quantidade]) => quantidade > 1)
      .map(([sku, quantidade]) => ({ sku, quantidade }));
  }

  /**
   * Ajuste de inventário (cartão 22): o saldo contado substitui o saldo atual.
   * Não altera o produto. `quantity` da movimentação guarda o NOVO saldo; a
   * diferença (novo - anterior, pode ser negativa) e o saldo anterior também
   * são gravados.
   * Ordem de validação: produto, novo saldo, motivo, igualdade com o atual.
   * @param {{name: string, stock: number}} produto
   * @param {number} novoSaldo Inteiro seguro >= 0 (string não é aceita).
   * @param {string} motivo Obrigatório, de 3 a 200 caracteres (sem espaços nas pontas).
   * @returns {{ok: true, estoque: number, saldoAnterior: number, diferenca: number, motivo: string} | {ok: false, campo: string, erro: string}}
   */
  function aplicarAjuste(produto, novoSaldo, motivo) {
    const produtoValido =
      produto !== null &&
      typeof produto === 'object' &&
      typeof produto.name === 'string' &&
      Number.isSafeInteger(produto.stock) &&
      produto.stock >= 0;
    if (!produtoValido) {
      return {
        ok: false,
        campo: 'produto',
        erro: 'Selecione um produto válido.',
      };
    }
    if (!saldoValido(novoSaldo)) {
      return {
        ok: false,
        campo: 'quantidade',
        erro: 'Informe o saldo contado como um número inteiro maior ou igual a zero.',
      };
    }
    if (typeof motivo !== 'string' || motivo.trim() === '') {
      return {
        ok: false,
        campo: 'motivo',
        erro: 'Informe o motivo do ajuste.',
      };
    }
    const texto = motivo.trim();
    const tamanho = Array.from(texto).length;
    if (tamanho < MOTIVO_AJUSTE_MINIMO) {
      return {
        ok: false,
        campo: 'motivo',
        erro: `O motivo deve ter pelo menos ${MOTIVO_AJUSTE_MINIMO} caracteres.`,
      };
    }
    if (tamanho > MOTIVO_AJUSTE_MAXIMO) {
      return {
        ok: false,
        campo: 'motivo',
        erro: `O motivo pode ter no máximo ${MOTIVO_AJUSTE_MAXIMO} caracteres.`,
      };
    }
    if (novoSaldo === produto.stock) {
      return {
        ok: false,
        campo: 'quantidade',
        erro: 'O saldo informado é igual ao atual; nada a ajustar.',
      };
    }
    return {
      ok: true,
      estoque: novoSaldo,
      saldoAnterior: produto.stock,
      diferenca: novoSaldo - produto.stock,
      motivo: texto,
    };
  }

  /**
   * Prévia do ajuste de inventário para a tela: "3 → 10 (+7)" ou "10 → 8 (−2)".
   * Só calcula (não valida o motivo nem recusa saldo igual: quem recusa é aplicarAjuste).
   * @param {number} saldoAtual Saldo gravado do produto.
   * @param {number} novoSaldo Contagem digitada.
   * @returns {string} '' quando o saldo atual ou a contagem não são inteiros seguros >= 0.
   */
  function previaAjuste(saldoAtual, novoSaldo) {
    if (!saldoValido(saldoAtual) || !saldoValido(novoSaldo)) return '';
    const n = (x) => x.toLocaleString('pt-BR');
    const d = novoSaldo - saldoAtual;
    const sinal = d > 0 ? `+${n(d)}` : d < 0 ? `−${n(-d)}` : '0';
    return `${n(saldoAtual)} → ${n(novoSaldo)} (${sinal})`;
  }

  /**
   * Rótulo do tipo de movimentação para as telas.
   * @param {string} tipo 'entrada' | 'saida' | 'ajuste'
   * @returns {'Entrada'|'Saída'|'Ajuste'} 'Entrada' para qualquer outro valor (como o histórico sempre fez).
   */
  function rotuloTipoMovimentacao(tipo) {
    if (tipo === 'saida') return 'Saída';
    if (tipo === 'ajuste') return 'Ajuste';
    return 'Entrada';
  }

  // ---- Aula 5: permissões por integrante e solicitações de acesso ----
  // Só regras puras: as telas 3, 4 e 5 dependem do protótipo no Figma.

  const NIVEIS_SOLICITACAO = Object.freeze([
    'igual_ao_meu',
    'gestor_personalizado',
    'funcionario',
  ]);
  const ROTULOS_NIVEL = Object.freeze({
    igual_ao_meu: 'Igual ao meu',
    gestor_personalizado: 'Gestor personalizado',
    funcionario: 'Funcionário',
  });
  const SITUACOES_SOLICITACAO = Object.freeze([
    'pendente',
    'aprovado',
    'ajustado',
    'recusado',
  ]);
  const MOTIVO_SOLICITACAO_MAXIMO = 200;

  const somenteConfiguraveis = (lista) =>
    PERMISSOES_CONFIGURAVEIS.filter(
      (p) => Array.isArray(lista) && lista.includes(p),
    );
  const ehGestorAtivo = (u) =>
    ehObjeto(u) && u.ativo === true && u.perfil === 'gestor';

  /**
   * Permissões efetivas de um usuário. Administrador: todas (fixas).
   * Gestor/Operador: as individuais (permissoesIndividuais), se existirem;
   * senão, as do perfil. Usuário inativo ou inválido: [] (falha fechada).
   * @returns {string[]} Array novo, na ordem de PERMISSOES.
   */
  function permissoesDoUsuario(usuario, permissoes) {
    if (!ehObjeto(usuario) || usuario.ativo !== true) return [];
    if (usuario.perfil === 'administrador') return [...PERMISSOES];
    if (usuario.perfil !== 'gestor' && usuario.perfil !== 'operador') return [];
    if (Array.isArray(usuario.permissoesIndividuais))
      return somenteConfiguraveis(usuario.permissoesIndividuais);
    return permissoesDoPerfil(usuario.perfil, permissoes);
  }

  /**
   * Compara as permissões do usuário com o padrão do perfil, para marcar
   * "personalizada" na tela de permissões por integrante.
   * @returns {{personalizado: boolean, adicionadas: string[], removidas: string[]}}
   */
  function permissoesPersonalizadas(usuario, permissoes) {
    const vazio = { personalizado: false, adicionadas: [], removidas: [] };
    if (
      !ehObjeto(usuario) ||
      usuario.perfil === 'administrador' ||
      !Array.isArray(usuario.permissoesIndividuais)
    )
      return vazio;
    const atuais = somenteConfiguraveis(usuario.permissoesIndividuais);
    const padrao = permissoesDoPerfil(usuario.perfil, permissoes);
    const adicionadas = atuais.filter((p) => !padrao.includes(p));
    const removidas = padrao.filter((p) => !atuais.includes(p));
    return {
      personalizado: adicionadas.length > 0 || removidas.length > 0,
      adicionadas,
      removidas,
    };
  }

  /**
   * Permissões individuais que o administrador quer gravar para um integrante.
   * @returns {{ok: true, permissoes: string[]} | {ok: false, campo: 'permissoes', erro: string}}
   */
  function validarPermissoesIndividuais(usuario, lista) {
    if (!ehObjeto(usuario) || !PERFIS.includes(usuario.perfil))
      return { ok: false, campo: 'permissoes', erro: 'Usuário inválido.' };
    if (usuario.perfil === 'administrador')
      return {
        ok: false,
        campo: 'permissoes',
        erro: 'As permissões do administrador são fixas.',
      };
    if (
      !Array.isArray(lista) ||
      lista.some((p) => !PERMISSOES_CONFIGURAVEIS.includes(p))
    )
      return { ok: false, campo: 'permissoes', erro: 'Permissões inválidas.' };
    return { ok: true, permissoes: somenteConfiguraveis(lista) };
  }

  /**
   * Aplica as permissões escolhidas a um integrante (tela Permissões por
   * integrante). Valida com validarPermissoesIndividuais e só grava
   * `permissoesIndividuais` quando a lista difere do padrão do perfil; igual ao
   * padrão, o campo é apagado (o usuário volta a acompanhar o perfil). Não altera a entrada.
   * @param {object} usuario Integrante gravado.
   * @param {string[]} lista Permissões marcadas.
   * @param {{gestor?: string[], operador?: string[]}} permissoes Padrões por perfil.
   * @returns {{ok: true, usuario: object, personalizado: boolean} | {ok: false, campo: 'permissoes', erro: string}}
   */
  function aplicarPermissoesIndividuais(usuario, lista, permissoes) {
    const v = validarPermissoesIndividuais(usuario, lista);
    if (!v.ok) return v;
    const padrao = permissoesDoPerfil(usuario.perfil, permissoes);
    const igual =
      v.permissoes.length === padrao.length &&
      v.permissoes.every((p) => padrao.includes(p));
    const novo = { ...usuario };
    if (igual) delete novo.permissoesIndividuais;
    else novo.permissoesIndividuais = v.permissoes;
    return { ok: true, usuario: novo, personalizado: !igual };
  }

  /**
   * Lista de usuários da tela Permissões por integrante: a busca compara nome
   * e usuário sem acento nem maiúsculas (normalizarTexto) e o filtro é o perfil
   * exato ('' = todos). Mantém a ordem recebida; não altera a entrada.
   * @param {Array} usuarios
   * @param {{busca?: string, perfil?: string}} [filtro]
   * @returns {object[]}
   */
  function filtrarUsuarios(usuarios, filtro) {
    const f = ehObjeto(filtro) ? filtro : {};
    const termo = normalizarTexto(f.busca);
    const perfil = ehTexto(f.perfil) ? f.perfil : '';
    return (Array.isArray(usuarios) ? usuarios : []).filter(
      (u) =>
        ehObjeto(u) &&
        (perfil === '' || u.perfil === perfil) &&
        (termo === '' ||
          normalizarTexto(u.nome).includes(termo) ||
          normalizarTexto(u.usuario).includes(termo)),
    );
  }

  /**
   * Permissões de um nível de pedido, sempre limitadas às do gestor e sem
   * gerenciar_usuarios.
   * @param {string} nivel Um de NIVEIS_SOLICITACAO.
   * @param {object} gestor Usuário que faz o pedido.
   * @param {{permissoes?: object, escolhidas?: string[]}} [opcoes]
   * @returns {{ok: true, perfil: 'gestor'|'operador', permissoes: string[]} | {ok: false, campo: string, erro: string}}
   */
  function permissoesDoNivel(nivel, gestor, opcoes = {}) {
    const o = ehObjeto(opcoes) ? opcoes : {};
    if (!NIVEIS_SOLICITACAO.includes(nivel))
      return {
        ok: false,
        campo: 'nivel',
        erro: 'Escolha o nível de acesso.',
      };
    const doGestor = permissoesDoUsuario(gestor, o.permissoes).filter(
      (p) => p !== 'gerenciar_usuarios',
    );
    if (nivel === 'igual_ao_meu')
      return { ok: true, perfil: 'gestor', permissoes: doGestor };
    if (nivel === 'funcionario')
      return {
        ok: true,
        perfil: 'operador',
        permissoes: permissoesDoPerfil('operador', o.permissoes).filter((p) =>
          doGestor.includes(p),
        ),
      };
    const escolhidas = o.escolhidas;
    if (!Array.isArray(escolhidas) || escolhidas.length === 0)
      return {
        ok: false,
        campo: 'permissoes',
        erro: 'Marque pelo menos uma permissão.',
      };
    const fora = escolhidas.find((p) => !doGestor.includes(p));
    if (fora !== undefined)
      return {
        ok: false,
        campo: 'permissoes',
        erro:
          fora === 'gerenciar_usuarios'
            ? 'Gerenciar usuários e permissões não pode ser pedida.'
            : 'Você não tem esta permissão.',
      };
    return {
      ok: true,
      perfil: 'gestor',
      permissoes: somenteConfiguraveis(escolhidas),
    };
  }

  function validarMotivo(motivo, campo, vazio) {
    const m = ehTexto(motivo) ? motivo.trim() : '';
    if (!m) return { ok: false, campo, erro: vazio };
    if (tamanho(m) > MOTIVO_SOLICITACAO_MAXIMO)
      return {
        ok: false,
        campo,
        erro: `O motivo pode ter no máximo ${MOTIVO_SOLICITACAO_MAXIMO} caracteres.`,
      };
    if (CONTROLE.test(m))
      return {
        ok: false,
        campo,
        erro: 'O motivo não pode ter caracteres de controle.',
      };
    return { ok: true, motivo: m };
  }

  /**
   * Pedido de acesso feito por um gestor. Ordem: gestor, nome, usuário
   * (formato, usuário existente, pedido pendente), motivo, nível, permissões.
   * @param {{nome: *, usuario: *, motivo: *, nivel: *, permissoes?: string[]}} dados
   * @param {{gestor: object, usuarios?: object[], solicitacoes?: object[], permissoes?: object}} contexto
   * @returns {{ok: true, solicitacao: object} | {ok: false, campo: string, erro: string}}
   */
  function validarSolicitacao(dados, contexto) {
    const d = ehObjeto(dados) ? dados : {};
    const c = ehObjeto(contexto) ? contexto : {};
    if (!ehGestorAtivo(c.gestor))
      return {
        ok: false,
        campo: 'gestor',
        erro: 'Só um gestor ativo pode solicitar acesso.',
      };
    const nome = validarNomeExibicao(d.nome);
    if (!nome.ok) return nome;
    const usuario = normalizarUsuario(d.usuario);
    if (!USUARIO_FORMATO.test(usuario))
      return { ok: false, campo: 'usuario', erro: ERRO_USUARIO };
    const usuarios = Array.isArray(c.usuarios) ? c.usuarios : [];
    if (
      usuarios.some(
        (u) => ehObjeto(u) && normalizarUsuario(u.usuario) === usuario,
      )
    )
      return { ok: false, campo: 'usuario', erro: 'Este usuário já existe.' };
    const pedidos = Array.isArray(c.solicitacoes) ? c.solicitacoes : [];
    if (
      pedidos.some(
        (s) =>
          ehObjeto(s) &&
          s.situacao === 'pendente' &&
          normalizarUsuario(s.usuario) === usuario,
      )
    )
      return {
        ok: false,
        campo: 'usuario',
        erro: 'Já existe um pedido pendente para este usuário.',
      };
    const motivo = validarMotivo(d.motivo, 'motivo', 'Informe o motivo.');
    if (!motivo.ok) return motivo;
    const nivel = permissoesDoNivel(d.nivel, c.gestor, {
      permissoes: c.permissoes,
      escolhidas: d.permissoes,
    });
    if (!nivel.ok) return nivel;
    return {
      ok: true,
      solicitacao: {
        gestorId: c.gestor.id,
        nome: nome.nome,
        usuario,
        motivo: motivo.motivo,
        nivel: d.nivel,
        perfil: nivel.perfil,
        permissoes: nivel.permissoes,
        situacao: 'pendente',
      },
    };
  }

  /**
   * Frase de resumo do pedido, mostrada antes de enviar e na fila do admin.
   * Ex.: "Gabriela pede acesso de Gestor personalizado para Ana Souza:
   * registrar movimentação, cadastrar e editar produtos."
   */
  function resumoSolicitacao(nomeGestor, solicitacao) {
    const s = ehObjeto(solicitacao) ? solicitacao : {};
    const lista = somenteConfiguraveis(s.permissoes).map((p) => {
      const r = ROTULOS_PERMISSAO[p];
      return r.charAt(0).toLowerCase() + r.slice(1);
    });
    const nivel = ROTULOS_NIVEL[s.nivel] || 'nível desconhecido';
    const detalhe = lista.length ? lista.join(', ') : 'só consulta';
    return `${nomeGestor} pede acesso de ${nivel} para ${s.nome}: ${detalhe}.`;
  }

  /**
   * Decisão do administrador sobre um pedido pendente.
   * - aprovar: concede o pedido, limitado ao que o gestor tem hoje (se o
   *   gestor perdeu permissões desde o pedido, a situação vira 'ajustado');
   * - ajustar: o admin só pode retirar permissões do pedido;
   * - recusar: exige motivo.
   * @param {object} solicitacao Pedido gravado.
   * @param {{acao: 'aprovar'|'ajustar'|'recusar', permissoes?: string[], motivo?: string}} decisao
   * @param {{admin: object, gestor: object, usuarios?: object[], permissoes?: object}} contexto
   * @returns {{ok: true, situacao: string, perfil: string, permissoes: string[], motivoRecusa?: string} | {ok: false, campo: string, erro: string}}
   */
  function decidirSolicitacao(solicitacao, decisao, contexto) {
    const s = ehObjeto(solicitacao) ? solicitacao : {};
    const d = ehObjeto(decisao) ? decisao : {};
    const c = ehObjeto(contexto) ? contexto : {};
    if (!temPermissao(c.admin, 'gerenciar_usuarios', c.permissoes))
      return {
        ok: false,
        campo: 'admin',
        erro: 'Só o administrador pode decidir pedidos.',
      };
    if (s.situacao !== 'pendente')
      return {
        ok: false,
        campo: 'situacao',
        erro: 'Este pedido já foi decidido.',
      };
    if (!['aprovar', 'ajustar', 'recusar'].includes(d.acao))
      return { ok: false, campo: 'acao', erro: 'Decisão inválida.' };
    if (d.acao === 'recusar') {
      const motivo = validarMotivo(
        d.motivo,
        'motivo',
        'Informe o motivo da recusa.',
      );
      if (!motivo.ok) return motivo;
      return {
        ok: true,
        situacao: 'recusado',
        perfil: s.perfil,
        permissoes: [],
        motivoRecusa: motivo.motivo,
      };
    }
    if (!ehGestorAtivo(c.gestor) || c.gestor.id !== s.gestorId)
      return {
        ok: false,
        campo: 'gestor',
        erro: 'O gestor que fez o pedido não está mais ativo; recuse o pedido.',
      };
    const usuarios = Array.isArray(c.usuarios) ? c.usuarios : [];
    if (
      usuarios.some(
        (u) =>
          ehObjeto(u) &&
          normalizarUsuario(u.usuario) === normalizarUsuario(s.usuario),
      )
    )
      return {
        ok: false,
        campo: 'usuario',
        erro: 'Este usuário já existe; recuse o pedido.',
      };
    const doGestor = permissoesDoUsuario(c.gestor, c.permissoes);
    const teto = somenteConfiguraveis(s.permissoes).filter((p) =>
      doGestor.includes(p),
    );
    if (teto.length === 0 && somenteConfiguraveis(s.permissoes).length > 0)
      return {
        ok: false,
        campo: 'gestor',
        erro: 'O gestor não tem mais nenhuma das permissões pedidas; recuse o pedido.',
      };
    if (d.acao === 'aprovar')
      return {
        ok: true,
        situacao:
          teto.length === somenteConfiguraveis(s.permissoes).length
            ? 'aprovado'
            : 'ajustado',
        perfil: s.perfil,
        permissoes: teto,
      };
    if (
      !Array.isArray(d.permissoes) ||
      d.permissoes.some((p) => !teto.includes(p))
    )
      return {
        ok: false,
        campo: 'permissoes',
        erro: 'No ajuste só é possível retirar permissões do pedido.',
      };
    const ajustadas = somenteConfiguraveis(d.permissoes);
    if (ajustadas.length === 0)
      return {
        ok: false,
        campo: 'permissoes',
        erro: 'Marque pelo menos uma permissão.',
      };
    if (ajustadas.length === teto.length)
      return {
        ok: false,
        campo: 'permissoes',
        erro: 'Nenhuma permissão foi retirada; use Aprovar.',
      };
    return {
      ok: true,
      situacao: 'ajustado',
      perfil: s.perfil,
      permissoes: ajustadas,
    };
  }

  /**
   * Usuário que nasce de um pedido decidido (sem a credencial nem o id, que o
   * app acrescenta). Perfil do pedido, ativo, geração 0 e `trocarSenha: true`
   * (a senha inicial é do administrador: a pessoa a troca no primeiro login).
   * `permissoesIndividuais` só é gravada quando as concedidas diferem do padrão
   * do perfil; assim a pessoa fica com exatamente as permissões concedidas e,
   * sem diferença, continua acompanhando a configuração do perfil.
   * @param {object} solicitacao Pedido gravado.
   * @param {{situacao: string, perfil: string, permissoes: string[]}} decisao Resultado ok de decidirSolicitacao (aprovado ou ajustado).
   * @param {{gestor: object, operador: object}} [permissoes] Configuração por perfil.
   * @returns {{usuario: string, nome: string, perfil: string, ativo: true, geracao: 0, trocarSenha: true, permissoesIndividuais?: string[]}}
   */
  function usuarioDaSolicitacao(solicitacao, decisao, permissoes) {
    const s = ehObjeto(solicitacao) ? solicitacao : {};
    const d = ehObjeto(decisao) ? decisao : {};
    const concedidas = somenteConfiguraveis(d.permissoes);
    const padrao = permissoesDoPerfil(d.perfil, permissoes);
    const igual =
      concedidas.length === padrao.length &&
      concedidas.every((p) => padrao.includes(p));
    const u = {
      usuario: normalizarUsuario(s.usuario),
      nome: s.nome,
      perfil: d.perfil,
      ativo: true,
      geracao: 0,
      trocarSenha: true,
    };
    if (!igual) u.permissoesIndividuais = concedidas;
    return u;
  }

  /**
   * Pedido já decidido, para o histórico: situação, quem decidiu (id do
   * administrador), quando (ISO) e o que foi concedido (aprovado e ajustado)
   * ou o motivo da recusa. Não altera a entrada.
   * @param {object} solicitacao Pedido pendente gravado.
   * @param {{situacao: string, permissoes: string[], motivoRecusa?: string}} decisao Resultado ok de decidirSolicitacao.
   * @param {number} adminId
   * @param {string} quando Data e hora ISO da decisão.
   */
  function solicitacaoDecidida(solicitacao, decisao, adminId, quando) {
    const c = copiarSolicitacao({ ...solicitacao, situacao: 'pendente' });
    c.situacao = decisao.situacao;
    c.decididaPor = adminId;
    c.decididaEm = quando;
    if (decisao.situacao === 'recusado') c.motivoRecusa = decisao.motivoRecusa;
    else c.concedidas = somenteConfiguraveis(decisao.permissoes);
    return c;
  }

  return Object.freeze({
    aplicarMovimentacao,
    calcularValorEmEstoque,
    validarPreco,
    contarMovimentacoes,
    migrarV14paraV15,
    validarDadosV15,
    produtoDaMovimentacao,
    PERFIS,
    ROTULOS_PERFIL,
    PERMISSOES,
    PERMISSOES_CONFIGURAVEIS,
    ROTULOS_PERMISSAO,
    PERMISSOES_PADRAO,
    normalizarUsuario,
    validarNomeExibicao,
    validarNovoUsuario,
    validarSenha,
    permissoesDoPerfil,
    temPermissao,
    validarAlteracaoUsuario,
    validarPermissoes,
    validarDadosAcesso,
    migrarDadosAcesso,
    atrasoLogin,
    totaisDoPainel,
    ultimasMovimentacoes,
    normalizarTexto,
    filtrarProdutos,
    montarCsvProdutos,
    validarCamposProduto,
    CATEGORIAS,
    validarProduto,
    skusDuplicados,
    gerarCsv,
    formatarDecimalBR,
    nomeArquivoCsv,
    montarCsvMovimentacoes,
    MOTIVO_AJUSTE_MINIMO,
    MOTIVO_AJUSTE_MAXIMO,
    aplicarAjuste,
    previaAjuste,
    rotuloTipoMovimentacao,
    ESTOQUE_MINIMO_PADRAO,
    JANELA_CONSUMO_DIAS,
    PRAZO_REPOSICAO_PADRAO,
    PRAZO_REPOSICAO_MAXIMO,
    DIAS_SEGURANCA_PADRAO,
    HISTORICO_MINIMO_DIAS,
    calcularConsumoMedioDiario,
    calcularEstoqueMinimo,
    obterSituacao,
    produtosEmAlertaComMinimo,
    NIVEIS_SOLICITACAO,
    ROTULOS_NIVEL,
    SITUACOES_SOLICITACAO,
    MOTIVO_SOLICITACAO_MAXIMO,
    permissoesDoUsuario,
    permissoesPersonalizadas,
    validarPermissoesIndividuais,
    aplicarPermissoesIndividuais,
    filtrarUsuarios,
    permissoesDoNivel,
    validarSolicitacao,
    resumoSolicitacao,
    decidirSolicitacao,
    usuarioDaSolicitacao,
    solicitacaoDecidida,
  });
});
