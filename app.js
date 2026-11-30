/* StockLab v1.4 - cenário fictício para continuidade de projeto. */
(() => {
  'use strict';
  const NECESSARIAS = [
    'aplicarMovimentacao',
    'calcularValorEmEstoque',
    'validarPreco',
    'contarMovimentacoes',
    'migrarV14paraV15',
    'validarDadosV15',
    'produtoDaMovimentacao',
  ];
  const regras = window.StockLabRegras;
  if (!regras || NECESSARIAS.some((n) => typeof regras[n] !== 'function')) {
    const aviso = document.createElement('div');
    aviso.className = 'load-error';
    aviso.setAttribute('role', 'alert');
    aviso.textContent =
      'Não foi possível carregar o arquivo regras.js. Confirme que ele está na mesma pasta do index.html e recarregue a página.';
    document.body.prepend(aviso);
    return;
  }
  const {
    aplicarMovimentacao,
    calcularValorEmEstoque,
    validarPreco,
    contarMovimentacoes,
    migrarV14paraV15,
    validarDadosV15,
    produtoDaMovimentacao,
  } = regras;
  const KEY = 'stocklab.demo.v15';
  // Chave da v1.4: só lida, uma vez, para migrar; nunca gravada nem apagada (cópia de segurança).
  const KEY_V14 = 'stocklab.demo.v14';
  // Cópia literal do conteúdo da v15 que não pôde ser lido (antes de qualquer gravação).
  const KEY_CORROMPIDO = 'stocklab.demo.v15.corrompido';
  const AVISO_CORROMPIDO =
    'Os dados salvos neste navegador não puderam ser lidos e foram guardados à parte. O StockLab abriu com os dados de exemplo.';
  const AVISO_CORROMPIDO_SEM_COPIA =
    'Os dados salvos neste navegador não puderam ser lidos. O StockLab abriu com os dados de exemplo.';
  const AVISO_V14_ILEGIVEL =
    'Os dados da versão 1.4 salvos neste navegador não puderam ser lidos e foram mantidos como estavam. O StockLab abriu com os dados de exemplo.';
  const AVISO_MIGRADO =
    'Os dados da versão 1.4 foram atualizados para a versão 1.5.';
  const PRODUTO_NAO_ENCONTRADO =
    'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.';
  const initialData = () => ({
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
  });
  const $ = (id) => document.getElementById(id);
  const money = (n) =>
    Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const number = (n) => Number(n).toLocaleString('pt-BR');
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (ch) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[ch],
    );
  // Texto gravado na chave v15 → dados válidos (contadores normalizados) ou null (issue #5).
  const interpretar = (bruto) => {
    try {
      const r = validarDadosV15(JSON.parse(bruto));
      return r.ok ? r.dados : null;
    } catch {
      return null;
    }
  };
  // Lê a chave v15; devolve null se não houver ou se estiver ilegível/fora do formato.
  const readStorage = () => {
    try {
      return interpretar(localStorage.getItem(KEY));
    } catch {
      return null;
    }
  };
  // Carga (issue #5): v15 válida; v15 ilegível → cópia e dados de exemplo (não grava a v15);
  // sem v15 → migra a v1.4 uma vez (a chave v14 fica intacta); sem nada → exemplo (não grava).
  function carregar() {
    let bruto;
    try {
      bruto = localStorage.getItem(KEY);
    } catch {
      return { dados: initialData(), aviso: '' };
    }
    if (bruto !== null) {
      const salvo = interpretar(bruto);
      if (salvo) return { dados: salvo, aviso: '' };
      try {
        localStorage.setItem(KEY_CORROMPIDO, bruto);
        return { dados: initialData(), aviso: AVISO_CORROMPIDO };
      } catch {
        return { dados: initialData(), aviso: AVISO_CORROMPIDO_SEM_COPIA };
      }
    }
    let antigo = null;
    let migracao = { ok: false };
    try {
      antigo = localStorage.getItem(KEY_V14);
      if (antigo !== null) migracao = migrarV14paraV15(JSON.parse(antigo));
    } catch {
      migracao = { ok: false };
    }
    if (antigo === null) return { dados: initialData(), aviso: '' };
    if (!migracao.ok)
      return { dados: initialData(), aviso: AVISO_V14_ILEGIVEL };
    return { dados: migracao.dados, aviso: '', migracao: migracao.relatorio };
  }
  const carga = carregar();
  let data = carga.dados;
  // Outra aba pode ter gravado depois da última leitura: sincroniza antes de
  // decidir qualquer movimentação (evita saída acima do saldo real).
  const syncFromStorage = () => {
    const saved = readStorage();
    if (saved) data = saved;
  };
  const persist = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      notify('O navegador não conseguiu salvar os dados localmente.');
      return false;
    }
  };
  let currentTab = 'inicio';
  let removeTarget = null; // { id, index } do produto no diálogo de exclusão
  let notificationTimer;
  function notify(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => el.classList.remove('visible'), 3500);
  }
  function tab(name) {
    currentTab = name;
    for (const b of document.querySelectorAll('.nav-link'))
      b.classList.toggle('active', b.dataset.tab === name);
    for (const s of document.querySelectorAll('.tab-content'))
      s.classList.toggle('hidden', s.id !== `tab-${name}`);
    const titles = {
      inicio: [
        'Visão geral',
        'Visão geral do estoque',
        'Acompanhe os produtos, o saldo disponível e as últimas movimentações.',
      ],
      produtos: [
        'Produtos',
        'Catálogo de produtos',
        'Cadastre e mantenha as informações dos itens comercializados.',
      ],
      movimentacoes: [
        'Movimentações',
        'Entradas e saídas',
        'Consulte o histórico de movimentações e registre novas operações.',
      ],
      sobre: [
        'Sobre o sistema',
        'Conheça o StockLab',
        'Informações para a equipe responsável pela evolução desta solução.',
      ],
    };
    const [crumb, title, desc] = titles[name];
    $('crumb').textContent = crumb;
    $('page-title').textContent = title;
    $('page-description').textContent = desc;
    render();
  }
  const status = (p) =>
    p.stock === 0
      ? ['Sem estoque', 'zero']
      : p.stock < 5
        ? ['Estoque baixo', 'low']
        : ['Disponível', 'good'];
  function render() {
    $('metric-products').textContent = number(data.products.length);
    $('metric-units').textContent = number(
      data.products.reduce((sum, p) => sum + p.stock, 0),
    );
    $('metric-value').textContent = money(
      calcularValorEmEstoque(data.products),
    );
    $('metric-alerts').textContent = number(
      data.products.filter((p) => p.stock < 5).length,
    );
    const low = data.products
      .filter((p) => p.stock < 5)
      .sort((a, b) => a.stock - b.stock);
    $('low-stock-list').innerHTML = low.length
      ? low
          .map(
            (p) =>
              `<div class="item-row"><div><div class="item-name">${escape(p.name)}</div><div class="item-sub">${escape(p.sku)} · ${escape(p.category)}</div></div><span class="qty-tag">${number(p.stock)} unidade(s)</span></div>`,
          )
          .join('')
      : '<div class="empty">Nenhum produto em atenção neste momento.</div>';
    const movimentoPainel = (m) => {
      const prod = produtoDaMovimentacao(m, data.products);
      const tipo = m.type === 'saida' ? 'Saída' : 'Entrada';
      const dia = new Date(m.date).toLocaleDateString('pt-BR');
      const textos = prod.vinculado
        ? `<div class="item-name">${escape(prod.nome)}</div><div class="item-sub">${tipo} · ${dia}</div>`
        : `<div class="item-name"><span class="state-badge neutral">${escape(prod.rotulo)}</span></div><div class="item-sub"><span class="removed-detail">${escape(prod.detalhe)}</span> · ${tipo} · ${dia}</div>`;
      return `<div class="item-row"><div class="movement-meta"><span class="movement-type ${m.type === 'saida' ? 'saida' : ''}">${m.type === 'saida' ? '↗' : '↙'}</span><div>${textos}</div></div><strong>${m.type === 'saida' ? '-' : '+'}${number(m.quantity)}</strong></div>`;
    };
    const latest = [...data.movements].reverse().slice(0, 4);
    $('recent-movements').innerHTML = latest.length
      ? latest.map((m) => movimentoPainel(m)).join('')
      : '<div class="empty">Ainda não há movimentações registradas.</div>';
    renderProducts();
    renderMovements();
  }
  function filtered() {
    const query = $('search-input').value.trim();
    const cat = $('category-filter').value;
    return data.products.filter(
      (p) =>
        (!cat || p.category === cat) &&
        (!query || p.name.includes(query) || p.sku.includes(query)),
    );
  }
  function renderProducts() {
    let products = filtered();
    $('table-summary').textContent =
      `Exibindo ${products.length} de ${data.products.length} produto(s)`;
    $('product-table').innerHTML = products.length
      ? products
          .map((p) => {
            const [s, c] = status(p);
            return `<tr><td><strong>${escape(p.name)}</strong><small>${escape(p.sku)}</small></td><td>${escape(p.category)}</td><td>${money(p.price)}</td><td>${number(p.stock)}</td><td><span class="state-badge ${c}">${s}</span></td><td><div class="table-actions"><button type="button" data-edit="${p.id}">Editar</button><button type="button" class="danger" data-remove="${p.id}">Excluir</button></div></td></tr>`;
          })
          .join('')
      : '<tr><td colspan="6" style="text-align:center;padding:35px">Nenhum produto encontrado.</td></tr>';
  }
  function renderMovements() {
    $('movement-table').innerHTML = data.movements.length
      ? [...data.movements]
          .reverse()
          .map((m) => {
            const prod = produtoDaMovimentacao(m, data.products);
            const celula = prod.vinculado
              ? `<strong>${escape(prod.nome)}</strong>`
              : `<span class="state-badge neutral">${escape(prod.rotulo)}</span><small class="removed-detail">${escape(prod.detalhe)}</small>`;
            return `<tr><td>${new Date(m.date).toLocaleString('pt-BR')}</td><td>${celula}</td><td><span class="state-badge ${m.type === 'entrada' ? 'good' : 'low'}">${m.type === 'entrada' ? 'Entrada' : 'Saída'}</span></td><td>${number(m.quantity)}</td><td>${escape(m.note || '—')}</td></tr>`;
          })
          .join('')
      : '<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>';
  }
  function clearPriceError() {
    $('input-price-error').textContent = '';
    $('input-price-error').hidden = true;
    $('input-price').removeAttribute('aria-invalid');
    $('product-save-btn').disabled = false;
  }
  function showPriceError(message) {
    $('input-price-error').textContent = message;
    $('input-price-error').hidden = false;
    $('input-price').setAttribute('aria-invalid', 'true');
    $('product-save-btn').disabled = true;
    $('input-price').focus();
  }
  // Produto sumiu (excluído em outra aba): só o aviso e o botão Fechar.
  function showProductNotFound() {
    $('product-form-alert').textContent = PRODUTO_NAO_ENCONTRADO;
    $('product-form-alert').hidden = false;
    for (const el of [
      'product-fields',
      'product-cancel-btn',
      'product-save-btn',
    ])
      $(el).classList.add('hidden');
    $('product-close-btn').classList.remove('hidden');
    $('product-close-btn').focus();
  }
  function resetProductDialog() {
    $('product-form-alert').textContent = '';
    $('product-form-alert').hidden = true;
    for (const el of [
      'product-fields',
      'product-cancel-btn',
      'product-save-btn',
    ])
      $(el).classList.remove('hidden');
    $('product-close-btn').classList.add('hidden');
    clearPriceError();
  }
  function openProduct(id) {
    $('product-form').reset();
    resetProductDialog();
    const p = data.products.find((x) => x.id === id);
    $('product-dialog-title').textContent = p
      ? 'Editar produto'
      : 'Novo produto';
    $('product-id').value = p?.id ?? '';
    $('input-name').value = p?.name ?? '';
    $('input-sku').value = p?.sku ?? '';
    $('input-category').value = p?.category ?? 'Informática';
    $('input-price').value = p?.price ?? '';
    $('input-stock').value = p?.stock ?? '';
    $('product-dialog').showModal();
  }
  function saveProduct(event) {
    event.preventDefault();
    const id = Number($('product-id').value);
    const name = $('input-name').value.trim(),
      sku = $('input-sku').value.trim(),
      category = $('input-category').value,
      precoBruto = $('input-price').value,
      estoqueBruto = $('input-stock').value;
    // Com novalidate, campo vazio chega como '': não pode virar 0.
    const stock = estoqueBruto === '' ? NaN : Number(estoqueBruto);
    const preco = validarPreco(precoBruto === '' ? NaN : Number(precoBruto));
    const demaisValidos =
      Boolean(name) && Boolean(sku) && Number.isInteger(stock) && stock >= 0;
    if (!preco.ok) showPriceError(preco.erro);
    if (!demaisValidos) notify('Revise os campos do produto.');
    if (!preco.ok || !demaisValidos) return;
    // Outra aba pode ter excluído ou criado produtos: decide sobre o que está gravado.
    syncFromStorage();
    if (id) {
      const p = data.products.find((x) => x.id === id);
      if (!p) {
        render();
        showProductNotFound();
        return;
      }
      p.name = name;
      p.sku = sku;
      p.category = category;
      p.price = preco.preco;
      p.stock = stock;
    } else {
      const novoId = data.proximoIdProduto;
      data.products.push({
        id: novoId,
        name,
        sku,
        category,
        price: preco.preco,
        stock,
      });
      data.proximoIdProduto = novoId + 1;
    }
    const gravado = persist();
    render();
    $('product-dialog').close();
    if (gravado) notify(id ? 'Produto atualizado.' : 'Produto cadastrado.');
  }
  const movementWarning = (n) =>
    n === 1
      ? 'Este produto tem 1 movimentação registrada. Depois de excluído, o histórico passará a mostrar "Produto removido".'
      : `Este produto tem ${number(n)} movimentações registradas. Depois de excluído, o histórico passará a mostrar "Produto removido".`;
  function resetRemoveDialog() {
    $('remove-dialog-desc').textContent = '';
    $('remove-dialog-desc').hidden = false;
    $('remove-warning').textContent = '';
    $('remove-warning').hidden = true;
    $('remove-alert').textContent = '';
    $('remove-alert').hidden = true;
    $('remove-confirm-btn').textContent = 'Excluir produto';
    for (const el of ['remove-cancel-btn', 'remove-confirm-btn'])
      $(el).classList.remove('hidden');
    $('remove-close-btn').classList.add('hidden');
  }
  // Produto sumiu (excluído em outra aba): só o aviso e o botão Fechar.
  function showRemoveNotFound() {
    $('remove-dialog-desc').textContent = '';
    $('remove-dialog-desc').hidden = true;
    $('remove-warning').textContent = '';
    $('remove-warning').hidden = true;
    $('remove-alert').textContent = PRODUTO_NAO_ENCONTRADO;
    $('remove-alert').hidden = false;
    for (const el of ['remove-cancel-btn', 'remove-confirm-btn'])
      $(el).classList.add('hidden');
    $('remove-close-btn').classList.remove('hidden');
    $('remove-close-btn').focus();
  }
  // "Excluir" só abre a confirmação; nada é apagado aqui.
  function removeProduct(id) {
    // Outra aba pode ter excluído o produto ou registrado movimentações.
    syncFromStorage();
    const botoes = [...$('product-table').querySelectorAll('[data-remove]')];
    removeTarget = {
      id,
      index: botoes.findIndex((b) => Number(b.dataset.remove) === id),
    };
    resetRemoveDialog();
    const p = data.products.find((x) => x.id === id);
    if (!p) {
      render();
      $('remove-dialog').showModal();
      showRemoveNotFound();
      return;
    }
    const n = contarMovimentacoes(data.movements, p);
    $('remove-dialog-desc').textContent =
      `Excluir ${p.name} (${p.sku})? Esta ação não pode ser desfeita.`;
    if (n > 0) {
      $('remove-warning').textContent = movementWarning(n);
      $('remove-warning').hidden = false;
      $('remove-confirm-btn').textContent = 'Excluir mesmo assim';
    }
    $('remove-dialog').showModal();
    $('remove-cancel-btn').focus();
  }
  function confirmRemoveProduct() {
    if (!removeTarget) return;
    const { id } = removeTarget;
    // Decide sobre o que está gravado: não sobrescreve o que outra aba gravou.
    syncFromStorage();
    if (!data.products.some((p) => p.id === id)) {
      render();
      showRemoveNotFound();
      return;
    }
    const antes = data.products;
    data.products = data.products.filter((p) => p.id !== id);
    const gravado = persist();
    // Nada foi gravado: a tela continua mostrando o produto, como o armazenamento.
    if (!gravado) data.products = antes;
    render();
    $('remove-dialog').close();
    if (gravado) notify('Produto excluído.');
  }
  // Ao fechar (Cancelar, ✕, Esc, Fechar ou depois de excluir): o foco volta à
  // linha; se ela sumiu, à linha que ocupou o lugar; sem linhas, à busca.
  function restoreRemoveFocus() {
    if (!removeTarget) return;
    const botoes = [...$('product-table').querySelectorAll('[data-remove]')];
    const alvo =
      botoes.find((b) => Number(b.dataset.remove) === removeTarget.id) ??
      botoes[Math.min(Math.max(removeTarget.index, 0), botoes.length - 1)] ??
      $('search-input');
    removeTarget = null;
    alvo.focus();
  }
  function openMovement() {
    if (!data.products.length) {
      notify('Cadastre um produto antes de movimentar.');
      return;
    }
    $('movement-form').reset();
    $('move-product').innerHTML = data.products
      .map(
        (p) =>
          `<option value="${p.id}">${escape(p.name)} · ${escape(p.sku)}</option>`,
      )
      .join('');
    clearMovementError();
    updateMovementBalance();
    $('movement-dialog').showModal();
  }
  function selectedMovementProduct() {
    return data.products.find((x) => x.id === Number($('move-product').value));
  }
  function clearMovementError() {
    $('move-quantity-error').textContent = '';
    $('move-quantity-error').hidden = true;
    $('move-quantity').removeAttribute('aria-invalid');
  }
  function showMovementError(message) {
    $('move-quantity-error').textContent = message;
    $('move-quantity-error').hidden = false;
    $('move-quantity').setAttribute('aria-invalid', 'true');
    $('move-quantity').focus();
  }
  function updateMovementBalance() {
    const p = selectedMovementProduct();
    if (!p) {
      $('move-balance').textContent = '';
      return;
    }
    const type = $('move-type').value;
    const r = aplicarMovimentacao(p, type, Number($('move-quantity').value));
    let text = `Saldo atual: ${number(p.stock)} un.`;
    if (r.ok)
      text += ` · Após a ${type === 'saida' ? 'saída' : 'entrada'}: ${number(r.estoque)} un.`;
    $('move-balance').textContent = text;
  }
  function onMovementFieldChange() {
    clearMovementError();
    updateMovementBalance();
  }
  function saveMovement(event) {
    event.preventDefault();
    syncFromStorage();
    const type = $('move-type').value,
      quantity = Number($('move-quantity').value),
      note = $('move-note').value.trim(),
      p = selectedMovementProduct();
    const result = aplicarMovimentacao(p, type, quantity);
    if (!result.ok) {
      if (result.campo === 'quantidade') showMovementError(result.erro);
      else notify(result.erro);
      return;
    }
    p.stock = result.estoque;
    data.movements.push({
      id: data.proximoIdMovimentacao,
      produtoId: p.id,
      type,
      quantity,
      note,
      date: new Date().toISOString(),
    });
    data.proximoIdMovimentacao += 1;
    persist();
    render();
    $('movement-dialog').close();
    notify('Movimentação registrada com sucesso.');
  }
  function exportCsv() {
    const header = ['Código', 'Nome', 'Categoria', 'Preço', 'Estoque'];
    const lines = filtered().map((p) => [
      p.sku,
      p.name,
      p.category,
      p.price,
      p.stock,
    ]);
    const csv = [header, ...lines]
      .map((a) =>
        a
          .map((value) => '"' + String(value).replace(/"/g, '""') + '"')
          .join(';'),
      )
      .join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stocklab-produtos.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    notify('Exportação concluída.');
  }
  document
    .querySelectorAll('.nav-link')
    .forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
  document
    .querySelectorAll('[data-open-tab]')
    .forEach((b) => b.addEventListener('click', () => tab(b.dataset.openTab)));
  document
    .querySelectorAll('[data-close]')
    .forEach((b) =>
      b.addEventListener('click', () => $(b.dataset.close).close()),
    );
  $('add-btn').addEventListener('click', () => openProduct());
  $('product-form').addEventListener('submit', saveProduct);
  $('input-price').addEventListener('input', clearPriceError);
  $('product-table').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit]'),
      remove = e.target.closest('[data-remove]');
    if (edit) openProduct(Number(edit.dataset.edit));
    if (remove) removeProduct(Number(remove.dataset.remove));
  });
  $('remove-confirm-btn').addEventListener('click', confirmRemoveProduct);
  $('remove-dialog').addEventListener('close', restoreRemoveFocus);
  $('search-input').addEventListener('input', renderProducts);
  $('category-filter').addEventListener('change', renderProducts);
  $('move-btn').addEventListener('click', openMovement);
  $('movement-form').addEventListener('submit', saveMovement);
  $('move-product').addEventListener('change', onMovementFieldChange);
  $('move-type').addEventListener('change', onMovementFieldChange);
  $('move-quantity').addEventListener('input', onMovementFieldChange);
  $('export-btn').addEventListener('click', exportCsv);
  // Mudança feita em outra aba: atualiza a tela e a prévia de saldo.
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== KEY) return;
    syncFromStorage();
    render();
    if ($('movement-dialog').open) updateMovementBalance();
  });
  $('reset-btn').addEventListener('click', () => {
    if (
      confirm(
        'Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.',
      )
    ) {
      data = initialData();
      persist();
      $('search-input').value = '';
      $('category-filter').value = '';
      render();
      $('storage-alert').textContent = '';
      $('storage-alert').hidden = true;
      notify('Dados da demonstração restaurados.');
    }
  });
  // Fim da carga (issue #5): grava a migração uma única vez e mostra o aviso da carga.
  let avisoCarga = carga.aviso;
  if (carga.migracao && persist()) {
    const sem = carga.migracao.nomeInexistente + carga.migracao.nomeRepetido;
    avisoCarga = sem
      ? `${AVISO_MIGRADO} Movimentações sem produto correspondente: ${number(sem)}. Elas aparecem no histórico como "Produto removido" ou "Produto não identificado".`
      : AVISO_MIGRADO;
  }
  if (avisoCarga) {
    $('storage-alert').textContent = avisoCarga;
    $('storage-alert').hidden = false;
  }
  render();
})();
