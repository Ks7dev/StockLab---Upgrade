/* StockLab v1.5 - cenário fictício para continuidade de projeto. */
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
    'validarDadosAcesso',
    'validarSenha',
    'validarNomeExibicao',
    'normalizarUsuario',
    'temPermissao',
    'atrasoLogin',
    'validarNovoUsuario',
    'validarAlteracaoUsuario',
    'validarPermissoes',
    'situacaoDoEstoque',
    'produtosEmAlerta',
    'produtosEmAlertaComMinimo',
    'calcularEstoqueMinimo',
    'obterSituacao',
    'totaisDoPainel',
    'ultimasMovimentacoes',
    'normalizarTexto',
    'filtrarProdutos',
    'montarCsvProdutos',
    'nomeArquivoCsv',
    'validarProduto',
    'skusDuplicados',
    'rotuloTipoMovimentacao',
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
    contarMovimentacoes,
    migrarV14paraV15,
    validarDadosV15,
    produtoDaMovimentacao,
    validarDadosAcesso,
    validarSenha,
    validarNomeExibicao,
    normalizarUsuario,
    temPermissao,
    atrasoLogin,
    validarNovoUsuario,
    validarAlteracaoUsuario,
    validarPermissoes,
    produtosEmAlertaComMinimo,
    calcularEstoqueMinimo,
    obterSituacao,
    totaisDoPainel,
    ultimasMovimentacoes,
    normalizarTexto,
    filtrarProdutos,
    montarCsvProdutos,
    nomeArquivoCsv,
    validarProduto,
    skusDuplicados,
    rotuloTipoMovimentacao,
    LIMITE_ESTOQUE_BAIXO,
    PERMISSOES_PADRAO,
    PERMISSOES_CONFIGURAVEIS,
    ROTULOS_PERMISSAO,
    PERFIS,
    ROTULOS_PERFIL,
    CATEGORIAS,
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
  const AVISO_FALHA_TELA =
    'Não foi possível exibir todos os dados na tela. Recarregue a página.';
  // Campo do formulário de produto para cada erro de validarProduto (issue #23);
  // a mensagem fica em `${id}-error`.
  const CAMPOS_PRODUTO = {
    nome: 'input-name',
    sku: 'input-sku',
    categoria: 'input-category',
    preco: 'input-price',
    estoque: 'input-stock',
  };
  // Quantas movimentações a Visão geral mostra (apresentação; a ordem é regra).
  const RECENTES_NO_PAINEL = 4;
  const KEY_ACESSO = 'stocklab.acesso.v15';
  const KEY_ACESSO_CORROMPIDO = 'stocklab.acesso.v15.corrompido';
  const KEY_SESSAO = 'stocklab.sessao.v15'; // sessionStorage: {usuarioId, geracao}
  const KEY_TENTATIVAS = 'stocklab.tentativas.v15'; // sessionStorage: {falhas, liberarEm}
  const KEY_AVISO_LOGIN = 'stocklab.aviso-login.v15'; // sessionStorage: texto de uso único
  // OWASP (Password Storage Cheat Sheet) recomenda 600 000 para PBKDF2-HMAC-SHA256.
  const ITERACOES_PBKDF2 = 600000;
  const LOGIN_INVALIDO = 'Usuário ou senha inválidos.';
  const AVISO_SAIU = 'Você saiu do StockLab.';
  const AVISO_SESSAO_ENCERRADA =
    'Sua sessão foi encerrada porque o seu acesso foi alterado. Entre novamente.';
  const AVISO_ACESSO_CORROMPIDO =
    'Os dados de acesso salvos neste navegador não puderam ser lidos e foram guardados à parte. Crie de novo a senha do administrador.';
  const ADMIN_JA_CRIADO =
    'O administrador já foi criado em outra aba. Entre com usuário e senha.';
  const FALHA_GRAVAR_ACESSO =
    'O navegador não conseguiu salvar os dados de acesso.';
  const ERRO_SEM_CRIPTO =
    'Este navegador não oferece a criptografia necessária para o login. Abra o index.html no Google Chrome ou no Microsoft Edge, direto do arquivo ou por http://localhost.';
  const ERRO_ARMAZENAMENTO =
    'O navegador bloqueou o armazenamento local, e o StockLab não consegue guardar os usuários. Libere o armazenamento do site e recarregue a página.';
  const muitasTentativas = (s) =>
    `Muitas tentativas seguidas. Aguarde ${s} s e tente de novo.`;
  const ACOES = {
    movimentar: 'registrar movimentações',
    produto_editar: 'cadastrar ou editar produtos',
    produto_excluir: 'excluir produtos',
    exportar: 'exportar CSV',
    restaurar: 'restaurar os dados',
    gerenciar_usuarios: 'gerenciar usuários e permissões',
  };
  const USE_MEU_PERFIL = 'Para trocar a sua senha, use Meu perfil.';
  const semPermissao = (p) => `Seu perfil não tem permissão para ${ACOES[p]}.`;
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
  // Linhas de uma lista, ou a mensagem de lista vazia.
  const listaOuVazio = (itens, linha, vazio) =>
    itens.length ? itens.map(linha).join('') : vazio;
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
  let data = null; // só é carregado depois do login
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
      notify('O navegador não conseguiu salvar os dados localmente.', 'erro');
      return false;
    }
  };
  // ---- Issue #30: login, sessão e permissões ----
  // Crypto (só aqui é assíncrono): PBKDF2-HMAC-SHA-256 pela Web Crypto.
  const temCripto = Boolean(
    window.crypto && crypto.subtle && crypto.getRandomValues,
  );
  const paraHex = (bytes) =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const deHex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
  async function derivarHash(senha, saltHex, iteracoes) {
    const chave = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(senha),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: deHex(saltHex),
        iterations: iteracoes,
      },
      chave,
      256,
    );
    return paraHex(new Uint8Array(bits));
  }
  async function novaCredencial(senha) {
    const salt = paraHex(crypto.getRandomValues(new Uint8Array(16)));
    return {
      salt,
      hash: await derivarHash(senha, salt, ITERACOES_PBKDF2),
      iteracoes: ITERACOES_PBKDF2,
    };
  }
  // Comparação em tempo constante (mesmo tamanho: 64 hex).
  const hashesIguais = (a, b) => {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i += 1)
      d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  };
  // Usuário inexistente ou inativo também paga o PBKDF2 (sem enumeração pelo tempo).
  const CREDENCIAL_FICTICIA = {
    salt: '0'.repeat(32),
    hash: 'f'.repeat(64),
    iteracoes: ITERACOES_PBKDF2,
  };
  async function senhaConfere(cred, senha) {
    return hashesIguais(
      await derivarHash(senha, cred.salt, cred.iteracoes),
      cred.hash,
    );
  }
  // Acesso: 'vazio' | 'ok' (com acesso) | 'corrompido' (com bruto) | 'indisponivel'.
  function lerAcesso() {
    let bruto;
    try {
      bruto = localStorage.getItem(KEY_ACESSO);
    } catch {
      return { estado: 'indisponivel' };
    }
    if (bruto === null) return { estado: 'vazio' };
    try {
      const r = validarDadosAcesso(JSON.parse(bruto));
      if (r.ok) return { estado: 'ok', acesso: r.dados };
    } catch {}
    return { estado: 'corrompido', bruto };
  }
  // Nunca grava uma estrutura inválida.
  function gravarAcesso(acesso) {
    const r = validarDadosAcesso(acesso);
    if (!r.ok) return false;
    try {
      localStorage.setItem(KEY_ACESSO, JSON.stringify(r.dados));
      return true;
    } catch {
      return false;
    }
  }
  function lerSessao() {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY_SESSAO));
      return s !== null &&
        typeof s === 'object' &&
        Number.isSafeInteger(s.usuarioId) &&
        Number.isSafeInteger(s.geracao)
        ? s
        : null;
    } catch {
      return null;
    }
  }
  function gravarSessao(u) {
    try {
      sessionStorage.setItem(
        KEY_SESSAO,
        JSON.stringify({ usuarioId: u.id, geracao: u.geracao }),
      );
    } catch {}
  }
  // Relê sessão e acesso; não grava nada.
  function sessaoValida() {
    const sessao = lerSessao();
    if (!sessao) return null;
    const r = lerAcesso();
    if (r.estado !== 'ok') return null;
    const u = r.acesso.usuarios.find((x) => x.id === sessao.usuarioId);
    if (!u || u.ativo !== true || u.geracao !== sessao.geracao) return null;
    return { usuario: u, acesso: r.acesso };
  }
  // Sessão válida ou, se não houver, encerra (recarrega para o login).
  function sessaoOuEncerrar() {
    const s = sessaoValida();
    if (!s) encerrarSessao(AVISO_SESSAO_ENCERRADA);
    return s;
  }
  let atual = null; // {usuario, acesso} da última leitura: só para desenhar
  const pode = (p) =>
    Boolean(atual) && temPermissao(atual.usuario, p, atual.acesso.permissoes);
  // Entrada de toda ação: relê usuário e perfil do armazenamento.
  function exigir(p) {
    const s = sessaoOuEncerrar();
    if (!s) return false;
    atual = s;
    aplicarPermissoes();
    if (!temPermissao(s.usuario, p, s.acesso.permissoes)) {
      notify(semPermissao(p), 'erro');
      return false;
    }
    return true;
  }
  // Ação a partir de um diálogo: sem permissão (ou sem sessão), fecha o diálogo.
  function exigirOuFechar(permissao, dialogo) {
    if (exigir(permissao)) return true;
    $(dialogo).close();
    return false;
  }
  function encerrarSessao(aviso) {
    try {
      sessionStorage.removeItem(KEY_SESSAO);
      if (aviso) sessionStorage.setItem(KEY_AVISO_LOGIN, aviso);
    } catch {}
    location.reload();
  }
  const iniciais = (nome) => {
    const palavras = nome.split(/\s+/).filter(Boolean);
    const letras =
      palavras.length >= 2
        ? [[...palavras[0]][0], [...palavras[1]][0]]
        : [...palavras[0]].slice(0, 2);
    return letras.join('').toUpperCase();
  };
  function aplicarPermissoes() {
    const { usuario } = atual;
    const rotulo = ROTULOS_PERFIL[usuario.perfil] ?? usuario.perfil;
    $('user-name').textContent = usuario.nome;
    $('user-role').textContent = rotulo;
    $('user-avatar').textContent = iniciais(usuario.nome);
    $('user-avatar').setAttribute('aria-label', `${usuario.nome} (${rotulo})`);
    $('user-avatar').title = `${usuario.nome} (${rotulo})`;
    $('add-btn').hidden = !pode('produto_editar');
    $('reset-btn').hidden = !pode('restaurar');
    $('export-btn').hidden = !pode('exportar');
    $('move-btn').hidden = !pode('movimentar');
    for (const [dialogo, permissao] of [
      ['product-dialog', 'produto_editar'],
      ['movement-dialog', 'movimentar'],
      ['remove-dialog', 'produto_excluir'],
      ['senha-usuario-dialog', 'gerenciar_usuarios'],
    ])
      if (!pode(permissao) && $(dialogo).open) $(dialogo).close();
    // Aba Perfil visível (tab() alterna a classe hidden das seções).
    if (!$('tab-perfil').classList.contains('hidden')) renderPerfil();
  }
  let removeTarget = null; // { id, index } do produto no diálogo de exclusão
  // Issue #27: fila de avisos. Cada aviso é um item do contêiner #toast (o DOM
  // é o estado da fila). Erro não é sobrescrito nem some sozinho: fica até o
  // usuário fechar (role="alert"). Sucesso e aviso somem sozinhos e são lidos
  // com cortesia (o contêiner é aria-live="polite" desde o carregamento).
  // Sucesso só é emitido depois da gravação confirmada (persist()).
  const AVISOS = {
    sucesso: { ms: 3500 },
    aviso: { ms: 7000 },
    erro: { ms: 0 },
  };
  const MAX_AVISOS = 5;
  // Um <dialog> modal deixa o resto da página inerte e cobre o #toast com o
  // backdrop. Enquanto houver diálogo aberto, a fila mora dentro dele (o último
  // aberto) e volta para o lugar de origem quando ele fecha.
  let filaOrigem = null; // { pai, proximo } do #toast no HTML
  function posicionarFilaAvisos() {
    const fila = $('toast');
    if (!filaOrigem)
      filaOrigem = { pai: fila.parentElement, proximo: fila.nextSibling };
    const abertos = document.querySelectorAll('dialog[open]');
    const dialogo = abertos[abertos.length - 1];
    if (dialogo) {
      if (fila.parentElement !== dialogo) dialogo.appendChild(fila);
    } else if (fila.parentElement !== filaOrigem.pai) {
      filaOrigem.pai.insertBefore(fila, filaOrigem.proximo);
    }
  }
  new MutationObserver(posicionarFilaAvisos).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
  });
  function atualizarFilaAvisos() {
    const fila = $('toast');
    fila.classList.toggle('visible', fila.children.length > 0);
  }
  const focavel = (el) =>
    Boolean(el) &&
    el.isConnected &&
    el.getClientRects().length > 0 &&
    !el.closest('#toast');
  // Fechar um erro com o foco nele: o foco vai para o próximo "Fechar"; sem
  // outro erro, volta para o elemento que o tinha quando o erro apareceu (se
  // ainda estiver na tela) ou, senão, para o título da página.
  function fecharAviso(item) {
    const tinhaFoco = item.contains(document.activeElement);
    const anterior = item.focoAnterior;
    item.remove();
    atualizarFilaAvisos();
    if (!tinhaFoco) return;
    const proximo = $('toast').querySelector('.toast-fechar');
    if (proximo) proximo.focus();
    else if (focavel(anterior)) anterior.focus();
    else $('page-title').focus();
  }
  function notify(message, tipo = 'aviso') {
    if (!AVISOS[tipo]) tipo = 'aviso';
    posicionarFilaAvisos();
    const fila = $('toast');
    // O mesmo erro já na tela não se repete.
    if (
      tipo === 'erro' &&
      [...fila.querySelectorAll('.toast-erro .toast-texto')].some(
        (t) => t.textContent === message,
      )
    )
      return;
    // Fila cheia: sai o aviso mais antigo que some sozinho; se só há erros,
    // sai o erro mais antigo (a fila nunca passa de MAX_AVISOS).
    if (fila.children.length >= MAX_AVISOS) {
      const descartavel = [...fila.children].find(
        (i) => !i.classList.contains('toast-erro'),
      );
      (descartavel ?? fila.children[0]).remove();
    }
    const item = document.createElement('div');
    item.className = `toast-item toast-${tipo}`;
    item.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
    item.focoAnterior = document.activeElement;
    fila.appendChild(item);
    const texto = document.createElement('span');
    texto.className = 'toast-texto';
    texto.textContent = message;
    item.appendChild(texto);
    if (tipo === 'erro') {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'toast-fechar';
      botao.textContent = 'Fechar';
      botao.setAttribute('aria-label', 'Fechar aviso de erro');
      botao.addEventListener('click', () => fecharAviso(item));
      item.appendChild(botao);
    } else {
      setTimeout(() => {
        item.remove();
        atualizarFilaAvisos();
      }, AVISOS[tipo].ms);
    }
    atualizarFilaAvisos();
  }
  const TITULOS_ABAS = {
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
    perfil: [
      'Perfil e acesso',
      'Perfil e acesso',
      'Altere o seu nome e a sua senha. O administrador também gerencia usuários e permissões.',
    ],
  };
  function tab(name) {
    // D11: nome de aba desconhecido é ignorado, sem efeito colateral.
    if (!Object.prototype.hasOwnProperty.call(TITULOS_ABAS, name)) return;
    for (const b of document.querySelectorAll('.nav-link'))
      b.classList.toggle('active', b.dataset.tab === name);
    for (const s of document.querySelectorAll('.tab-content'))
      s.classList.toggle('hidden', s.id !== `tab-${name}`);
    const [crumb, title, desc] = TITULOS_ABAS[name];
    $('crumb').textContent = crumb;
    $('page-title').textContent = title;
    $('page-description').textContent = desc;
    if (name === 'perfil') renderPerfil();
    render();
  }
  // Painel e histórico desenham a mesma movimentação de formas diferentes de
  // propósito (lista × tabela, dia × dia e hora, rótulo de tipo); não unificar
  // sem decidir o novo HTML.
  // Cartão 22: o ajuste de inventário mostra a diferença com sinal (+3 / −2).
  // O app ainda não registra ajustes; eles chegam por dados do servidor ou importados.
  const diferencaComSinal = (d) =>
    d > 0 ? `+${number(d)}` : d < 0 ? `−${number(-d)}` : '0';
  function linhaMovimentoPainel(m) {
    const prod = produtoDaMovimentacao(m, data.products);
    const ajuste = m.type === 'ajuste';
    const tipo = rotuloTipoMovimentacao(m.type);
    const dia = new Date(m.date).toLocaleDateString('pt-BR');
    const complemento = ajuste ? ` · ${escape(m.note)}` : '';
    const textos = prod.vinculado
      ? `<div class="item-name">${escape(prod.nome)}</div><div class="item-sub">${tipo} · ${dia}${complemento}</div>`
      : `<div class="item-name"><span class="state-badge neutral">${escape(prod.rotulo)}</span></div><div class="item-sub"><span class="removed-detail">${escape(prod.detalhe)}</span> · ${tipo} · ${dia}${complemento}</div>`;
    const saida = ajuste ? m.diferenca < 0 : m.type === 'saida';
    const icone = ajuste ? '⇅' : saida ? '↗' : '↙';
    const valor = ajuste
      ? diferencaComSinal(m.diferenca)
      : `${saida ? '-' : '+'}${number(m.quantity)}`;
    return `<div class="item-row"><div class="movement-meta"><span class="movement-type ${saida ? 'saida' : ''}">${icone}</span><div>${textos}</div></div><strong>${valor}</strong></div>`;
  }
  function linhaMovimentoTabela(m) {
    const prod = produtoDaMovimentacao(m, data.products);
    const celula = prod.vinculado
      ? `<strong>${escape(prod.nome)}</strong>`
      : `<span class="state-badge neutral">${escape(prod.rotulo)}</span><small class="removed-detail">${escape(prod.detalhe)}</small>`;
    const classe =
      m.type === 'ajuste' ? 'neutral' : m.type === 'entrada' ? 'good' : 'low';
    const quantidade =
      m.type === 'ajuste'
        ? `${diferencaComSinal(m.diferenca)}<small>Saldo: ${number(m.saldoAnterior)} → ${number(m.quantity)}</small>`
        : number(m.quantity);
    return `<tr><td>${new Date(m.date).toLocaleString('pt-BR')}</td><td>${celula}</td><td><span class="state-badge ${classe}">${rotuloTipoMovimentacao(m.type)}</span></td><td>${quantidade}</td><td>${escape(m.note || '—')}</td></tr>`;
  }
  // Dados antigos podem ter SKU repetido: só avisa, sem apagar (issue #23).
  function atualizarAvisoSku() {
    const repetidos = skusDuplicados(data.products);
    const texto = repetidos.length
      ? `Há produtos com o mesmo SKU: ${repetidos.map((r) => `${r.sku} (${r.quantidade})`).join(', ')}. Edite um deles para corrigir.`
      : '';
    // Só reescreve quando muda, para o leitor de tela não repetir o aviso.
    if ($('sku-alert').textContent !== texto)
      $('sku-alert').textContent = texto;
    $('sku-alert').hidden = !texto;
  }
  function desenharPainel() {
    atualizarAvisoSku();
    const totais = totaisDoPainel(data.products);
    $('metric-products').textContent = number(totais.produtos);
    $('metric-units').textContent = number(totais.unidades);
    $('metric-value').textContent = money(
      calcularValorEmEstoque(data.products),
    );
    const low = produtosEmAlertaComMinimo(
      data.products,
      data.movements,
      new Date(),
    );
    $('metric-alerts').textContent = number(low.length);
    $('low-stock-list').innerHTML = listaOuVazio(
      low,
      (p) =>
        `<div class="item-row"><div><div class="item-name">${escape(p.name)}</div><div class="item-sub">${escape(p.sku)} · ${escape(p.category)}</div></div><span class="qty-tag">${number(p.stock)} unidade(s)</span></div>`,
      '<div class="empty">Nenhum produto em atenção neste momento.</div>',
    );
    $('recent-movements').innerHTML = listaOuVazio(
      ultimasMovimentacoes(data.movements, RECENTES_NO_PAINEL),
      linhaMovimentoPainel,
      '<div class="empty">Ainda não há movimentações registradas.</div>',
    );
    renderProducts();
    renderMovements();
  }
  // Erro ao desenhar (ex.: elemento ausente): avisa em vez de deixar a tela pela metade.
  function comProtecao(desenhar) {
    try {
      desenhar();
    } catch (erro) {
      console.error('StockLab: falha ao desenhar a tela.', erro);
      try {
        $('storage-alert').textContent = AVISO_FALHA_TELA;
        $('storage-alert').hidden = false;
      } catch {}
    }
  }
  function render() {
    comProtecao(desenharPainel);
  }
  // Texto digitado na busca, sem espaços nas pontas ('' se não há busca).
  const termoDeBusca = () => $('search-input').value.trim();
  // Só vale como busca se sobrar texto depois de normalizar (marcas combinantes soltas não valem).
  const buscaAtiva = () => normalizarTexto(termoDeBusca()) !== '';
  function filtered() {
    return filtrarProdutos(data.products, {
      busca: termoDeBusca(),
      categoria: $('category-filter').value,
    });
  }
  const ORIGEM_ESTOQUE_MINIMO = {
    calculado: 'calculado',
    manual: 'manual',
    padrao: 'padrão',
  };
  // Mínimo ao lado da situação, em texto secundário; o title explica a origem.
  function textoEstoqueMinimo(m) {
    const origem = ORIGEM_ESTOQUE_MINIMO[m.origem];
    const explicacao =
      m.origem === 'calculado'
        ? `Calculado pelo consumo médio de ${number(m.dias)} dias (${m.consumoMedioDiario.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} un./dia), prazo de reposição de ${number(m.prazoReposicaoDias)} dias e estoque de segurança de ${number(m.estoqueSeguranca)} un.`
        : m.origem === 'manual'
          ? 'Estoque mínimo informado manualmente para este produto.'
          : 'Estoque mínimo padrão: o produto ainda não tem saídas nem histórico suficientes para o cálculo.';
    return `<small class="min-stock" title="${escape(explicacao)}">mín. ${number(m.estoqueMinimo)} (${origem})</small>`;
  }
  function renderProducts() {
    const hoje = new Date();
    let products = filtered();
    $('table-summary').textContent =
      `Exibindo ${products.length} de ${data.products.length} produto(s)`;
    $('product-table').innerHTML = listaOuVazio(
      products,
      (p) => {
        const minimo = calcularEstoqueMinimo(p, data.movements, { hoje });
        const { rotulo: s, classe: c } = obterSituacao(p, minimo);
        const botoes =
          (pode('produto_editar')
            ? `<button type="button" data-edit="${p.id}">Editar</button>`
            : '') +
          (pode('produto_excluir')
            ? `<button type="button" class="danger" data-remove="${p.id}">Excluir</button>`
            : '');
        const acoes = botoes
          ? `<div class="table-actions">${botoes}</div>`
          : '<span class="muted-cell" aria-label="Sem ações disponíveis">—</span>';
        return `<tr><td><strong>${escape(p.name)}</strong><small>${escape(p.sku)}</small></td><td>${escape(p.category)}</td><td>${money(p.price)}</td><td>${number(p.stock)}</td><td><span class="state-badge ${c}">${s}</span>${textoEstoqueMinimo(minimo)}</td><td>${acoes}</td></tr>`;
      },
      `<tr><td colspan="6" style="text-align:center;padding:35px">${
        buscaAtiva()
          ? `Nenhum produto encontrado para '${escape(termoDeBusca())}'.`
          : 'Nenhum produto encontrado.'
      }</td></tr>`,
    );
  }
  function renderMovements() {
    $('movement-table').innerHTML = listaOuVazio(
      ultimasMovimentacoes(data.movements),
      linhaMovimentoTabela,
      '<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>',
    );
  }
  // Limpa o erro de um campo do produto; o do preço também reabilita "Salvar produto".
  function limparErroProduto(campoId) {
    limparErros([`${campoId}-error`], [campoId]);
    if (campoId === CAMPOS_PRODUTO.preco)
      $('product-save-btn').disabled = false;
  }
  function limparErrosProduto() {
    for (const campoId of Object.values(CAMPOS_PRODUTO))
      limparErroProduto(campoId);
  }
  // Mostra todos os erros e foca o primeiro campo com erro (ordem do formulário).
  // Erro no preço desabilita "Salvar produto" até digitar no preço (issue #3); o
  // toast resume os erros dos outros campos, como antes.
  function mostrarErrosProduto(erros) {
    limparErrosProduto();
    for (const { campo, mensagem } of erros) {
      mostrarErro(`${CAMPOS_PRODUTO[campo]}-error`, mensagem);
      $(CAMPOS_PRODUTO[campo]).setAttribute('aria-invalid', 'true');
    }
    if (erros.some((e) => e.campo === 'preco'))
      $('product-save-btn').disabled = true;
    if (erros.some((e) => e.campo !== 'preco'))
      notify('Revise os campos do produto.', 'aviso');
    $(CAMPOS_PRODUTO[erros[0].campo]).focus();
  }
  // Troca o conteúdo do diálogo pelo aviso de produto não encontrado e o botão Fechar.
  function mostrarProdutoNaoEncontrado(alertaId, ocultarIds, fecharId) {
    $(alertaId).textContent = PRODUTO_NAO_ENCONTRADO;
    $(alertaId).hidden = false;
    for (const el of ocultarIds) $(el).classList.add('hidden');
    $(fecharId).classList.remove('hidden');
    $(fecharId).focus();
  }
  // Produto sumiu (excluído em outra aba): só o aviso e o botão Fechar.
  function showProductNotFound() {
    mostrarProdutoNaoEncontrado(
      'product-form-alert',
      ['product-fields', 'product-cancel-btn', 'product-save-btn'],
      'product-close-btn',
    );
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
    limparErrosProduto();
  }
  function openProduct(id) {
    if (!exigir('produto_editar')) return;
    $('product-form').reset();
    resetProductDialog();
    const p = data.products.find((x) => x.id === id);
    $('product-dialog-title').textContent = p
      ? 'Editar produto'
      : 'Novo produto';
    $('product-id').value = p?.id ?? '';
    $('input-name').value = p?.name ?? '';
    $('input-sku').value = p?.sku ?? '';
    // Categoria fora da lista (dado antigo): fica sem seleção e salvar pede uma.
    $('input-category').value = !p
      ? CATEGORIAS[0]
      : CATEGORIAS.includes(p.category)
        ? p.category
        : '';
    $('input-price').value = p?.price ?? '';
    $('input-stock').value = p?.stock ?? '';
    $('product-dialog').showModal();
  }
  function saveProduct(event) {
    event.preventDefault();
    if (!exigirOuFechar('produto_editar', 'product-dialog')) return;
    const id = Number($('product-id').value);
    // Outra aba pode ter excluído ou criado produtos: decide sobre o que está
    // gravado, inclusive a unicidade do SKU (issue #23).
    syncFromStorage();
    const p = id ? data.products.find((x) => x.id === id) : null;
    if (id && !p) {
      render();
      showProductNotFound();
      return;
    }
    const precoBruto = $('input-price').value;
    const v = validarProduto(
      {
        nome: $('input-name').value,
        sku: $('input-sku').value,
        categoria: $('input-category').value,
        preco: precoBruto === '' ? NaN : Number(precoBruto),
        estoque: $('input-stock').value,
      },
      data.products,
      id || null,
    );
    if (!v.ok) {
      render();
      mostrarErrosProduto(v.erros);
      return;
    }
    const antes = structuredClone(data);
    if (p) {
      Object.assign(p, v.produto);
    } else {
      const novoId = data.proximoIdProduto;
      data.products.push({ id: novoId, ...v.produto });
      data.proximoIdProduto = novoId + 1;
    }
    const gravado = persist();
    // Nada foi gravado: a tela volta ao que está no armazenamento.
    if (!gravado) data = antes;
    render();
    $('product-dialog').close();
    if (gravado)
      notify(id ? 'Produto atualizado.' : 'Produto cadastrado.', 'sucesso');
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
    mostrarProdutoNaoEncontrado(
      'remove-alert',
      ['remove-cancel-btn', 'remove-confirm-btn'],
      'remove-close-btn',
    );
  }
  const botoesExcluir = () => [
    ...$('product-table').querySelectorAll('[data-remove]'),
  ];
  // "Excluir" só abre a confirmação; nada é apagado aqui.
  function removeProduct(id) {
    if (!exigir('produto_excluir')) return;
    // Outra aba pode ter excluído o produto ou registrado movimentações.
    syncFromStorage();
    const botoes = botoesExcluir();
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
    if (!exigirOuFechar('produto_excluir', 'remove-dialog')) return;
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
    if (gravado) notify('Produto excluído.', 'sucesso');
  }
  // Ao fechar (Cancelar, ✕, Esc, Fechar ou depois de excluir): o foco volta à
  // linha; se ela sumiu, à linha que ocupou o lugar; sem linhas, à busca.
  function restoreRemoveFocus() {
    if (!removeTarget) return;
    const botoes = botoesExcluir();
    const alvo =
      botoes.find((b) => Number(b.dataset.remove) === removeTarget.id) ??
      botoes[Math.min(Math.max(removeTarget.index, 0), botoes.length - 1)] ??
      $('search-input');
    removeTarget = null;
    alvo.focus();
  }
  function openMovement() {
    if (!exigir('movimentar')) return;
    if (!data.products.length) {
      notify('Cadastre um produto antes de movimentar.', 'aviso');
      return;
    }
    $('movement-form').reset();
    $('move-product').innerHTML = data.products
      .map(
        (p) =>
          `<option value="${p.id}">${escape(p.name)} · ${escape(p.sku)}</option>`,
      )
      .join('');
    limparErros(ERROS_MOVIMENTACAO, Object.values(CAMPOS_MOVIMENTACAO));
    updateMovementBalance();
    $('movement-dialog').showModal();
  }
  function selectedMovementProduct() {
    return data.products.find((x) => x.id === Number($('move-product').value));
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
  // Cada erro de aplicarMovimentacao aparece sob o seu campo, com foco nele.
  const CAMPOS_MOVIMENTACAO = {
    produto: 'move-product',
    tipo: 'move-type',
    quantidade: 'move-quantity',
  };
  const ERROS_MOVIMENTACAO = Object.values(CAMPOS_MOVIMENTACAO).map(
    (id) => `${id}-error`,
  );
  function mostrarErroMovimentacao({ campo, erro }) {
    const campoId =
      CAMPOS_MOVIMENTACAO[campo] ?? CAMPOS_MOVIMENTACAO.quantidade;
    limparErros(ERROS_MOVIMENTACAO, Object.values(CAMPOS_MOVIMENTACAO));
    marcarInvalido(`${campoId}-error`, erro, campoId);
  }
  function onMovementFieldChange() {
    limparErros(ERROS_MOVIMENTACAO, Object.values(CAMPOS_MOVIMENTACAO));
    updateMovementBalance();
  }
  function saveMovement(event) {
    event.preventDefault();
    if (!exigirOuFechar('movimentar', 'movement-dialog')) return;
    syncFromStorage();
    const type = $('move-type').value,
      quantity = Number($('move-quantity').value),
      note = $('move-note').value.trim(),
      p = selectedMovementProduct();
    const result = aplicarMovimentacao(p, type, quantity);
    if (!result.ok) {
      mostrarErroMovimentacao(result);
      return;
    }
    const antes = structuredClone(data);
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
    const gravado = persist();
    // Nada foi gravado: a tela volta ao que está no armazenamento.
    if (!gravado) data = antes;
    render();
    $('movement-dialog').close();
    if (gravado) notify('Movimentação registrada com sucesso.', 'sucesso');
  }
  function exportCsv() {
    if (!exigir('exportar')) return;
    const csv = montarCsvProdutos(filtered(), {
      movimentacoes: data.movements,
      hoje: new Date(),
    });
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivoCsv('stocklab-produtos', new Date());
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    notify('Exportação concluída.', 'sucesso');
  }
  // ---- Issue #30: aba Perfil e acesso ----
  let assinaturaMatriz = null; // permissões desenhadas na matriz (preserva marcas não salvas)
  let gestaoOcupada = false;
  function renderPerfil() {
    if (!atual) return;
    const { usuario, acesso } = atual;
    $('perfil-usuario').textContent = usuario.usuario;
    $('perfil-perfil').textContent =
      ROTULOS_PERFIL[usuario.perfil] ?? usuario.perfil;
    if (document.activeElement !== $('perfil-nome'))
      $('perfil-nome').value = usuario.nome;
    const gerencia = pode('gerenciar_usuarios');
    $('painel-usuarios').hidden = !gerencia;
    $('painel-permissoes').hidden = !gerencia;
    if (!gerencia) {
      $('usuarios-tabela').innerHTML = '';
      $('permissoes-tabela').innerHTML = '';
      assinaturaMatriz = null;
      return;
    }
    $('usuarios-tabela').innerHTML = [...acesso.usuarios]
      .sort((a, b) => a.id - b.id)
      .map((u) => {
        const proprio = u.id === usuario.id;
        return `<tr data-usuario-id="${u.id}"><td><strong>${escape(u.usuario)}</strong>${proprio ? ' <small>(você)</small>' : ''}</td><td>${escape(u.nome)}</td><td class="usuarios-acoes"><select data-perfil-de="${u.id}" aria-label="Perfil de ${escape(u.usuario)}">${PERFIS.map((p) => `<option value="${p}"${p === u.perfil ? ' selected' : ''}>${ROTULOS_PERFIL[p]}</option>`).join('')}</select></td><td><span class="state-badge ${u.ativo ? 'good' : 'neutral'}">${u.ativo ? 'Ativo' : 'Inativo'}</span></td><td><div class="table-actions"><button type="button" data-alternar-ativo="${u.id}">${u.ativo ? 'Desativar' : 'Ativar'}</button>${proprio ? '' : `<button type="button" data-redefinir-senha="${u.id}">Redefinir senha</button>`}</div></td></tr>`;
      })
      .join('');
    const assinatura = JSON.stringify(acesso.permissoes);
    if (assinatura === assinaturaMatriz) return;
    assinaturaMatriz = assinatura;
    const caixa = (perfil, p) =>
      `<td><input type="checkbox" id="perm-${perfil}-${p}" data-perfil="${perfil}" data-permissao="${p}" aria-label="${ROTULOS_PERFIL[perfil]}: ${ROTULOS_PERMISSAO[p]}"${acesso.permissoes[perfil].includes(p) ? ' checked' : ''}></td>`;
    $('permissoes-tabela').innerHTML =
      PERMISSOES_CONFIGURAVEIS.map(
        (p) =>
          `<tr><td>${ROTULOS_PERMISSAO[p]}</td><td><input type="checkbox" checked disabled aria-label="Administrador: ${ROTULOS_PERMISSAO[p]} (fixo)"></td>${caixa('gestor', p)}${caixa('operador', p)}</tr>`,
      ).join('') +
      `<tr><td>${ROTULOS_PERMISSAO.gerenciar_usuarios}</td><td><input type="checkbox" checked disabled aria-label="Administrador: ${ROTULOS_PERMISSAO.gerenciar_usuarios} (fixo)"></td><td><span aria-label="Não disponível">—</span></td><td><span aria-label="Não disponível">—</span></td></tr>`;
  }
  async function comTrava(botao, acao) {
    if (gestaoOcupada) return;
    gestaoOcupada = true;
    $(botao).disabled = true;
    try {
      await acao();
    } finally {
      gestaoOcupada = false;
      $(botao).disabled = false;
    }
  }
  function limparErros(ids, camposInvalidos) {
    for (const id of ids) {
      $(id).textContent = '';
      $(id).hidden = true;
    }
    for (const id of camposInvalidos) $(id).removeAttribute('aria-invalid');
  }
  function marcarInvalido(erroId, texto, campoId) {
    mostrarErro(erroId, texto);
    $(campoId).setAttribute('aria-invalid', 'true');
    $(campoId).focus();
  }
  // Relê o acesso; sem acesso legível a sessão não vale mais.
  function acessoAtual() {
    const r = lerAcesso();
    if (r.estado !== 'ok') {
      encerrarSessao(AVISO_SESSAO_ENCERRADA);
      return null;
    }
    return r.acesso;
  }
  // Grava, reaplica a sessão e a tela. sessaoNova: usuário cuja sessão continua nesta aba.
  function salvarAcesso(acesso, mensagem, sessaoNova) {
    if (!gravarAcesso(acesso)) {
      assinaturaMatriz = null;
      notify(FALHA_GRAVAR_ACESSO, 'erro');
      renderPerfil();
      return false;
    }
    if (sessaoNova) gravarSessao(sessaoNova);
    const s = sessaoOuEncerrar();
    if (!s) return true;
    atual = s;
    aplicarPermissoes();
    if (mensagem) notify(mensagem, 'sucesso');
    return true;
  }
  function salvarNome(event) {
    event.preventDefault();
    limparErros(['perfil-nome-erro'], ['perfil-nome']);
    const s = sessaoOuEncerrar();
    if (!s) return;
    atual = s;
    const v = validarNomeExibicao($('perfil-nome').value);
    if (!v.ok) {
      marcarInvalido('perfil-nome-erro', v.erro, 'perfil-nome');
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    const u = acesso.usuarios.find((x) => x.id === s.usuario.id);
    if (!u) {
      encerrarSessao(AVISO_SESSAO_ENCERRADA);
      return;
    }
    u.nome = v.nome;
    salvarAcesso(acesso, 'Nome atualizado.');
  }
  async function trocarSenha() {
    const campos = ['senha-atual', 'senha-nova', 'senha-confirmacao'];
    limparErros(['perfil-senha-erro'], campos);
    const s = sessaoOuEncerrar();
    if (!s) return;
    atual = s;
    const senhaAtual = $('senha-atual').value;
    const nova = $('senha-nova').value;
    const confirmacao = $('senha-confirmacao').value;
    let confere = false;
    try {
      confere = await senhaConfere(s.usuario, senhaAtual);
    } catch {}
    if (!confere) {
      $('senha-atual').value = '';
      marcarInvalido(
        'perfil-senha-erro',
        'A senha atual não confere.',
        'senha-atual',
      );
      return;
    }
    const v = validarSenha(nova, confirmacao);
    if (!v.ok) {
      marcarInvalido(
        'perfil-senha-erro',
        v.erro,
        v.campo === 'senha' ? 'senha-nova' : 'senha-confirmacao',
      );
      return;
    }
    let cred = null;
    try {
      cred = await novaCredencial(nova);
    } catch {}
    const s2 = sessaoOuEncerrar();
    if (!s2) return;
    if (!cred) {
      notify(FALHA_GRAVAR_ACESSO, 'erro');
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    const u = acesso.usuarios.find((x) => x.id === s2.usuario.id);
    if (!u || u.ativo !== true) {
      encerrarSessao(AVISO_SESSAO_ENCERRADA);
      return;
    }
    Object.assign(u, cred);
    u.geracao += 1;
    if (!salvarAcesso(acesso, 'Senha alterada.', u)) return;
    for (const id of campos) $(id).value = '';
  }
  async function criarUsuario() {
    const campos = [
      'novo-usuario',
      'novo-nome',
      'novo-perfil',
      'novo-senha',
      'novo-confirmacao',
    ];
    const mapa = {
      usuario: 'novo-usuario',
      nome: 'novo-nome',
      perfil: 'novo-perfil',
      senha: 'novo-senha',
      confirmacao: 'novo-confirmacao',
    };
    limparErros(['novo-usuario-erro'], campos);
    if (!exigir('gerenciar_usuarios')) return;
    const acesso0 = acessoAtual();
    if (!acesso0) return;
    const dados = {
      usuario: $('novo-usuario').value,
      nome: $('novo-nome').value,
      perfil: $('novo-perfil').value,
    };
    const senha = $('novo-senha').value;
    const dadosOk = validarNovoUsuario(dados, acesso0.usuarios);
    const v = dadosOk.ok
      ? validarSenha(senha, $('novo-confirmacao').value)
      : dadosOk;
    if (!v.ok) {
      marcarInvalido('novo-usuario-erro', v.erro, mapa[v.campo]);
      return;
    }
    let cred = null;
    try {
      cred = await novaCredencial(senha);
    } catch {}
    // Outra aba pode ter mudado usuários ou permissões durante o cálculo do hash.
    if (!exigir('gerenciar_usuarios')) return;
    const acesso = acessoAtual();
    if (!acesso) return;
    const n = validarNovoUsuario(dados, acesso.usuarios);
    if (!n.ok) {
      marcarInvalido('novo-usuario-erro', n.erro, mapa[n.campo]);
      return;
    }
    if (!cred) {
      notify(FALHA_GRAVAR_ACESSO, 'erro');
      return;
    }
    const id = acesso.proximoIdUsuario;
    acesso.usuarios.push({
      id,
      usuario: n.usuario,
      nome: n.nome,
      perfil: n.perfil,
      ativo: true,
      geracao: 0,
      ...cred,
    });
    acesso.proximoIdUsuario = id + 1;
    if (!salvarAcesso(acesso, `Usuário ${n.usuario} criado.`)) return;
    $('novo-usuario-form').reset();
  }
  function mudarPerfil(select) {
    const id = Number(select.dataset.perfilDe);
    const perfil = select.value;
    if (!exigir('gerenciar_usuarios')) return;
    const acesso = acessoAtual();
    if (!acesso) return;
    const v = validarAlteracaoUsuario(acesso.usuarios, id, { perfil });
    if (!v.ok) {
      notify(v.erro, 'erro');
      renderPerfil();
      return;
    }
    acesso.usuarios = acesso.usuarios.map((u) => (u.id === id ? v.usuario : u));
    salvarAcesso(
      acesso,
      `Perfil de ${v.usuario.usuario} alterado para ${ROTULOS_PERFIL[perfil]}.`,
    );
  }
  function alternarAtivo(id) {
    if (!exigir('gerenciar_usuarios')) return;
    const acesso = acessoAtual();
    if (!acesso) return;
    const alvo = acesso.usuarios.find((u) => u.id === id);
    const v = validarAlteracaoUsuario(acesso.usuarios, id, {
      ativo: alvo ? !alvo.ativo : true,
    });
    if (!v.ok) {
      notify(v.erro, 'erro');
      renderPerfil();
      return;
    }
    acesso.usuarios = acesso.usuarios.map((u) => (u.id === id ? v.usuario : u));
    salvarAcesso(
      acesso,
      `Usuário ${v.usuario.usuario} ${v.usuario.ativo ? 'ativado' : 'desativado'}.`,
    );
  }
  function abrirRedefinirSenha(id) {
    if (!exigir('gerenciar_usuarios')) return;
    if (id === atual.usuario.id) {
      notify(USE_MEU_PERFIL, 'erro');
      return;
    }
    const alvo = atual.acesso.usuarios.find((u) => u.id === id);
    if (!alvo) {
      notify(validarAlteracaoUsuario([], id, {}).erro, 'erro');
      renderPerfil();
      return;
    }
    $('senha-usuario-form').reset();
    limparErros(['redef-erro'], ['redef-senha', 'redef-confirmacao']);
    $('redef-id').value = String(id);
    $('senha-usuario-desc').textContent = `Nova senha para ${alvo.usuario}.`;
    $('senha-usuario-dialog').showModal();
    $('redef-senha').focus();
  }
  async function redefinirSenha() {
    limparErros(['redef-erro'], ['redef-senha', 'redef-confirmacao']);
    if (!exigirOuFechar('gerenciar_usuarios', 'senha-usuario-dialog')) return;
    const id = Number($('redef-id').value);
    if (id === atual.usuario.id) {
      notify(USE_MEU_PERFIL, 'erro');
      return;
    }
    const senha = $('redef-senha').value;
    const v = validarSenha(senha, $('redef-confirmacao').value);
    if (!v.ok) {
      marcarInvalido(
        'redef-erro',
        v.erro,
        v.campo === 'senha' ? 'redef-senha' : 'redef-confirmacao',
      );
      return;
    }
    let cred = null;
    try {
      cred = await novaCredencial(senha);
    } catch {}
    if (!exigirOuFechar('gerenciar_usuarios', 'senha-usuario-dialog')) return;
    const acesso = acessoAtual();
    if (!acesso) return;
    const alvo = acesso.usuarios.find((u) => u.id === id);
    if (!alvo) {
      notify(validarAlteracaoUsuario(acesso.usuarios, id, {}).erro, 'erro');
      $('senha-usuario-dialog').close();
      renderPerfil();
      return;
    }
    if (!cred) {
      notify(FALHA_GRAVAR_ACESSO, 'erro');
      return;
    }
    Object.assign(alvo, cred);
    alvo.geracao += 1;
    if (!salvarAcesso(acesso, `Senha de ${alvo.usuario} redefinida.`)) return;
    $('senha-usuario-dialog').close();
  }
  function salvarPermissoes() {
    // Lê as marcas antes de exigir(), que redesenha a aba com o que está gravado.
    const marcadas = { gestor: [], operador: [] };
    for (const c of $('permissoes-tabela').querySelectorAll(
      'input[data-perfil][data-permissao]:checked',
    ))
      marcadas[c.dataset.perfil]?.push(c.dataset.permissao);
    if (!exigir('gerenciar_usuarios')) return;
    const v = validarPermissoes(marcadas);
    if (!v.ok) {
      notify(v.erro, 'erro');
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    acesso.permissoes = v.permissoes;
    if (salvarAcesso(acesso, 'Permissões salvas.')) render();
  }
  function ligarEventosPerfil() {
    $('perfil-nome-form').addEventListener('submit', salvarNome);
    $('perfil-senha-form').addEventListener('submit', (e) => {
      e.preventDefault();
      comTrava('perfil-senha-salvar', trocarSenha);
    });
    $('novo-usuario-form').addEventListener('submit', (e) => {
      e.preventDefault();
      comTrava('novo-usuario-criar', criarUsuario);
    });
    $('senha-usuario-form').addEventListener('submit', (e) => {
      e.preventDefault();
      comTrava('redef-salvar', redefinirSenha);
    });
    $('usuarios-tabela').addEventListener('change', (e) => {
      const select = e.target.closest('[data-perfil-de]');
      if (select) mudarPerfil(select);
    });
    $('usuarios-tabela').addEventListener('click', (e) => {
      const ativo = e.target.closest('[data-alternar-ativo]');
      const redef = e.target.closest('[data-redefinir-senha]');
      if (ativo) alternarAtivo(Number(ativo.dataset.alternarAtivo));
      if (redef) abrirRedefinirSenha(Number(redef.dataset.redefinirSenha));
    });
    $('permissoes-salvar').addEventListener('click', salvarPermissoes);
  }
  // Filtro e cadastro usam a mesma lista: CATEGORIAS de regras.js (issue #23).
  function preencherCategorias() {
    for (const id of ['category-filter', 'input-category'])
      $(id).append(...CATEGORIAS.map((c) => new Option(c, c)));
  }
  function ligarEventosPainel() {
    preencherCategorias();
    document
      .querySelectorAll('.nav-link')
      .forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
    document
      .querySelectorAll('[data-open-tab]')
      .forEach((b) =>
        b.addEventListener('click', () => tab(b.dataset.openTab)),
      );
    document
      .querySelectorAll('[data-close]')
      .forEach((b) =>
        b.addEventListener('click', () => $(b.dataset.close).close()),
      );
    $('add-btn').addEventListener('click', () => openProduct());
    $('product-form').addEventListener('submit', saveProduct);
    for (const campoId of Object.values(CAMPOS_PRODUTO))
      $(campoId).addEventListener(
        campoId === CAMPOS_PRODUTO.categoria ? 'change' : 'input',
        () => limparErroProduto(campoId),
      );
    $('product-table').addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]'),
        remove = e.target.closest('[data-remove]');
      if (edit) openProduct(Number(edit.dataset.edit));
      if (remove) removeProduct(Number(remove.dataset.remove));
    });
    $('remove-confirm-btn').addEventListener('click', confirmRemoveProduct);
    $('remove-dialog').addEventListener('close', restoreRemoveFocus);
    $('search-input').addEventListener('input', () =>
      comProtecao(renderProducts),
    );
    $('category-filter').addEventListener('change', () =>
      comProtecao(renderProducts),
    );
    $('move-btn').addEventListener('click', openMovement);
    $('movement-form').addEventListener('submit', saveMovement);
    $('move-product').addEventListener('change', onMovementFieldChange);
    $('move-type').addEventListener('change', onMovementFieldChange);
    $('move-quantity').addEventListener('input', onMovementFieldChange);
    $('export-btn').addEventListener('click', exportCsv);
    ligarEventosPerfil();
    // Mudança feita em outra aba: atualiza a tela e a prévia de saldo.
    window.addEventListener('storage', (e) => {
      if (e.key === null || e.key === KEY_ACESSO) {
        const s = sessaoOuEncerrar();
        if (!s) return;
        atual = s;
        aplicarPermissoes();
        render();
      }
      if (e.key !== null && e.key !== KEY) return;
      syncFromStorage();
      render();
      if ($('movement-dialog').open) updateMovementBalance();
    });
    $('reset-btn').addEventListener('click', () => {
      if (!exigir('restaurar')) return;
      if (
        confirm(
          'Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.',
        )
      ) {
        const antes = data;
        data = initialData();
        const gravado = persist();
        // Nada foi gravado: a tela continua com os dados de antes.
        if (!gravado) data = antes;
        $('search-input').value = '';
        $('category-filter').value = '';
        render();
        if (gravado) {
          $('storage-alert').textContent = '';
          $('storage-alert').hidden = true;
          notify('Dados da demonstração restaurados.', 'sucesso');
        }
      }
    });
    $('logout-btn').addEventListener('click', () => encerrarSessao(AVISO_SAIU));
  }
  // Fim da carga (issue #5): grava a migração uma única vez e mostra o aviso da carga.
  function aplicarCarga(carga) {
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
  }
  let painelIniciado = false;
  // Só aqui os dados do estoque são lidos e desenhados (sempre com sessão válida).
  function iniciarPainel(s, interativo) {
    atual = s;
    $('login-screen').hidden = true;
    $('layout').hidden = false;
    if (!painelIniciado) {
      painelIniciado = true;
      const carga = carregar();
      data = carga.dados;
      ligarEventosPainel();
      aplicarCarga(carga);
    }
    aplicarPermissoes();
    render();
    if (interativo) $('page-title').focus();
  }
  // ---- Tela de entrada (login e primeiro acesso) ----
  let ocupado = false;
  let ouvindoEntrada = false;
  const FORMS_ENTRADA = ['login-form', 'primeiro-acesso-form'];
  function desabilitarEntrada() {
    for (const f of FORMS_ENTRADA)
      for (const el of $(f).querySelectorAll('input, button'))
        el.disabled = true;
  }
  function mostrarAviso(texto) {
    $('login-aviso').textContent = texto || '';
    $('login-aviso').hidden = !texto;
  }
  // Mostra o erro de um formulário; limpa antes para o leitor de tela anunciar de novo.
  function mostrarErro(id, texto) {
    $(id).textContent = '';
    $(id).textContent = texto;
    $(id).hidden = false;
  }
  function mostrarEntrada(avisoExtra) {
    $('layout').hidden = true;
    $('login-screen').hidden = false;
    let aviso = avisoExtra || '';
    try {
      if (lerSessao() === null) sessionStorage.removeItem(KEY_SESSAO);
      const guardado = sessionStorage.getItem(KEY_AVISO_LOGIN);
      if (guardado !== null) {
        sessionStorage.removeItem(KEY_AVISO_LOGIN);
        aviso = aviso || guardado;
      }
    } catch {}
    if (!ouvindoEntrada) {
      ouvindoEntrada = true;
      // Outra aba criou o administrador: esta aba passa do primeiro acesso ao login.
      window.addEventListener('storage', (e) => {
        if (
          !$('login-screen').hidden &&
          (e.key === KEY_ACESSO || e.key === null)
        )
          mostrarEntrada();
      });
    }
    $('login-painel').hidden = true;
    $('primeiro-acesso').hidden = true;
    if (!temCripto) {
      mostrarAviso(ERRO_SEM_CRIPTO);
      $('login-painel').hidden = false;
      desabilitarEntrada();
      return;
    }
    const r = lerAcesso();
    if (r.estado === 'indisponivel') {
      mostrarAviso(ERRO_ARMAZENAMENTO);
      $('login-painel').hidden = false;
      desabilitarEntrada();
      return;
    }
    if (r.estado === 'corrompido') {
      try {
        localStorage.setItem(KEY_ACESSO_CORROMPIDO, r.bruto);
      } catch {}
      aviso = AVISO_ACESSO_CORROMPIDO;
    }
    mostrarAviso(aviso);
    if (r.estado === 'ok') {
      $('login-painel').hidden = false;
      $('login-usuario').focus();
    } else {
      $('primeiro-acesso').hidden = false;
      $('pa-senha').focus();
    }
  }
  function lerTentativas() {
    try {
      const t = JSON.parse(sessionStorage.getItem(KEY_TENTATIVAS));
      if (
        t !== null &&
        typeof t === 'object' &&
        Number.isSafeInteger(t.falhas) &&
        Number.isFinite(t.liberarEm)
      )
        return { falhas: t.falhas, liberarEm: t.liberarEm };
    } catch {}
    return { falhas: 0, liberarEm: 0 };
  }
  async function entrarComSenha(event) {
    event.preventDefault();
    if (ocupado) return;
    const tentativas = lerTentativas();
    if (Date.now() < tentativas.liberarEm) {
      mostrarErro(
        'login-erro',
        muitasTentativas(Math.ceil((tentativas.liberarEm - Date.now()) / 1000)),
      );
      return;
    }
    ocupado = true;
    $('login-enviar').disabled = true;
    $('login-erro').hidden = true;
    const login = normalizarUsuario($('login-usuario').value);
    const senha = $('login-senha').value;
    const r = lerAcesso();
    const u =
      r.estado === 'ok'
        ? r.acesso.usuarios.find((x) => x.usuario === login)
        : undefined;
    let confere = false;
    try {
      confere = await senhaConfere(u ?? CREDENCIAL_FICTICIA, senha);
    } catch {
      confere = false;
    }
    if (!u || u.ativo !== true || !confere) {
      const falhas = tentativas.falhas + 1;
      try {
        sessionStorage.setItem(
          KEY_TENTATIVAS,
          JSON.stringify({
            falhas,
            liberarEm: Date.now() + atrasoLogin(falhas),
          }),
        );
      } catch {}
      $('login-senha').value = '';
      mostrarErro('login-erro', LOGIN_INVALIDO);
      $('login-senha').focus();
      $('login-enviar').disabled = false;
      ocupado = false;
      return;
    }
    try {
      sessionStorage.removeItem(KEY_TENTATIVAS);
    } catch {}
    gravarSessao(u);
    $('login-senha').value = '';
    const s = sessaoValida();
    if (!s) mostrarErro('login-erro', LOGIN_INVALIDO);
    else iniciarPainel(s, true);
    $('login-enviar').disabled = false;
    ocupado = false;
  }
  async function criarAdministrador(event) {
    event.preventDefault();
    if (ocupado) return;
    limparErros(['pa-erro'], ['pa-nome', 'pa-senha', 'pa-confirmacao']);
    const nome = validarNomeExibicao($('pa-nome').value);
    const senha = $('pa-senha').value;
    const checagem = nome.ok
      ? validarSenha(senha, $('pa-confirmacao').value)
      : nome;
    if (!checagem.ok) {
      const campo = {
        nome: 'pa-nome',
        senha: 'pa-senha',
        confirmacao: 'pa-confirmacao',
      }[checagem.campo];
      marcarInvalido('pa-erro', checagem.erro, campo);
      return;
    }
    if (lerAcesso().estado === 'ok') {
      mostrarEntrada(ADMIN_JA_CRIADO);
      return;
    }
    ocupado = true;
    $('pa-enviar').disabled = true;
    let cred = null;
    try {
      cred = await novaCredencial(senha);
    } catch {}
    const terminar = () => {
      $('pa-enviar').disabled = false;
      ocupado = false;
    };
    // Outra aba pode ter criado o administrador durante o cálculo do hash.
    if (lerAcesso().estado === 'ok') {
      terminar();
      mostrarEntrada(ADMIN_JA_CRIADO);
      return;
    }
    const usuario = {
      id: 1,
      usuario: 'admin',
      nome: nome.nome,
      perfil: 'administrador',
      ativo: true,
      geracao: 0,
      ...cred,
    };
    const acesso = {
      versao: 1,
      usuarios: [usuario],
      permissoes: {
        gestor: [...PERMISSOES_PADRAO.gestor],
        operador: [...PERMISSOES_PADRAO.operador],
      },
      proximoIdUsuario: 2,
    };
    if (!cred || !gravarAcesso(acesso)) {
      mostrarErro('pa-erro', FALHA_GRAVAR_ACESSO);
      terminar();
      return;
    }
    $('pa-senha').value = '';
    $('pa-confirmacao').value = '';
    gravarSessao(usuario);
    const s = sessaoValida();
    terminar();
    if (s) iniciarPainel(s, true);
    else mostrarErro('pa-erro', FALHA_GRAVAR_ACESSO);
  }
  $('login-form').addEventListener('submit', entrarComSenha);
  $('primeiro-acesso-form').addEventListener('submit', criarAdministrador);
  const inicial = sessaoValida();
  if (inicial) iniciarPainel(inicial, false);
  else mostrarEntrada();
})();
