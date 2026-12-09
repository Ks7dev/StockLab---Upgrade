/* StockLab v1.5 - cenário fictício para continuidade de projeto. */
(() => {
  'use strict';
  // ---- Cartão 30: tema (Claro, Escuro ou Sistema), salvo só neste navegador ----
  // data-tema guarda a escolha; data-tema-ativo, o tema que vale agora (o CSS usa este).
  const KEY_TEMA = 'stocklab.tema.v15';
  const TEMAS = ['claro', 'escuro', 'sistema'];
  const consultaEscuro =
    typeof matchMedia === 'function'
      ? matchMedia('(prefers-color-scheme: dark)')
      : null;
  function lerTema() {
    try {
      const t = localStorage.getItem(KEY_TEMA);
      return TEMAS.includes(t) ? t : 'sistema';
    } catch {
      return 'sistema';
    }
  }
  // Fonte da verdade da sessão: a escolha aplicada (vale mesmo se a gravação falhou).
  function temaEscolhido() {
    const t = document.documentElement.dataset.tema;
    return TEMAS.includes(t) ? t : 'sistema';
  }
  function aplicarTema(tema) {
    const escuro =
      tema === 'escuro' ||
      (tema === 'sistema' && Boolean(consultaEscuro?.matches));
    document.documentElement.dataset.tema = tema;
    document.documentElement.dataset.temaAtivo = escuro ? 'escuro' : 'claro';
  }
  // false se o navegador não deixou guardar (o tema vale até recarregar).
  function gravarTema(tema) {
    aplicarTema(tema);
    try {
      localStorage.setItem(KEY_TEMA, tema);
      return true;
    } catch {
      return false;
    }
  }
  aplicarTema(lerTema());
  // Com "Sistema", acompanha a mudança do aparelho sem recarregar.
  consultaEscuro?.addEventListener?.('change', () => {
    if (temaEscolhido() === 'sistema') aplicarTema('sistema');
  });
  const NECESSARIAS = [
    'aplicarMovimentacao',
    'calcularValorEmEstoque',
    'validarPreco',
    'contarMovimentacoes',
    'migrarV14paraV15',
    'validarDadosV15',
    'produtoDaMovimentacao',
    'migrarDadosAcesso',
    'permissoesDoUsuario',
    'permissoesDoPerfil',
    'permissoesPersonalizadas',
    'aplicarPermissoesIndividuais',
    'filtrarUsuarios',
    'permissoesDoNivel',
    'validarSolicitacao',
    'resumoSolicitacao',
    'decidirSolicitacao',
    'usuarioDaSolicitacao',
    'solicitacaoDecidida',
    'validarSenha',
    'validarNomeExibicao',
    'normalizarUsuario',
    'atrasoLogin',
    'validarNovoUsuario',
    'validarAlteracaoUsuario',
    'validarPermissoes',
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
    'aplicarAjuste',
    'previaAjuste',
  ];
  const regras = window.StockLabRegras;
  const clienteApi = window.StockLabApi;
  const falhaDeCarga = (arquivo) => {
    const aviso = document.createElement('div');
    aviso.className = 'erro-carregamento';
    aviso.setAttribute('role', 'alert');
    aviso.textContent = `Não foi possível carregar o arquivo ${arquivo}. Confirme que ele está na mesma pasta do index.html e recarregue a página.`;
    document.body.prepend(aviso);
  };
  if (!regras || NECESSARIAS.some((n) => typeof regras[n] !== 'function')) {
    falhaDeCarga('regras.js');
    return;
  }
  if (
    !clienteApi ||
    typeof clienteApi.ErroApi !== 'function' ||
    typeof clienteApi.apiListarProdutos !== 'function'
  ) {
    falhaDeCarga('api.js');
    return;
  }
  const {
    ErroApi,
    apiListarProdutos,
    apiSalvarProduto,
    apiExcluirProduto,
    apiListarMovimentacoes,
    apiRegistrarMovimentacao,
    apiRegistrarAjuste,
    apiRestaurarDados,
    apiImportarDados,
    apiObterConfig,
  } = clienteApi;
  const {
    aplicarMovimentacao,
    calcularValorEmEstoque,
    contarMovimentacoes,
    migrarV14paraV15,
    validarDadosV15,
    produtoDaMovimentacao,
    validarDadosAcesso,
    migrarDadosAcesso,
    permissoesDoUsuario,
    permissoesDoPerfil,
    permissoesPersonalizadas,
    aplicarPermissoesIndividuais,
    filtrarUsuarios,
    permissoesDoNivel,
    validarSolicitacao,
    resumoSolicitacao,
    decidirSolicitacao,
    usuarioDaSolicitacao,
    solicitacaoDecidida,
    validarSenha,
    validarNomeExibicao,
    normalizarUsuario,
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
    aplicarAjuste,
    previaAjuste,
    ESTOQUE_MINIMO_PADRAO,
    JANELA_CONSUMO_DIAS,
    PRAZO_REPOSICAO_PADRAO,
    PRAZO_REPOSICAO_MAXIMO,
    DIAS_SEGURANCA_PADRAO,
    PERMISSOES_PADRAO,
    PERMISSOES_CONFIGURAVEIS,
    ROTULOS_PERMISSAO,
    PERMISSOES,
    PERFIS,
    ROTULOS_PERFIL,
    ROTULOS_NIVEL,
    CATEGORIAS,
  } = regras;
  const PRODUTO_NAO_ENCONTRADO =
    'Produto não encontrado; ele pode ter sido excluído em outra aba. Nenhuma alteração foi salva.';
  // Cartão 15: os dados vêm do servidor (API). Textos do estado da conexão.
  const SERVIDOR_INDISPONIVEL = 'Servidor indisponível';
  const ORIENTACAO_SERVIDOR =
    'Não foi possível falar com o servidor do StockLab. Rode "npm start" na pasta do projeto e abra http://127.0.0.1:3000 no navegador.';
  const AVISO_SALVO_SEM_TELA =
    'Salvo no servidor, mas não foi possível atualizar a tela. Recarregue a página para ver o resultado.';
  const NADA_SALVO = 'Servidor indisponível. Nada foi salvo.';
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
    prazoReposicaoDias: 'input-lead-time',
    estoqueSeguranca: 'input-safety',
    estoqueMinimoManual: 'input-min-manual',
  };
  // Cartão 11: campos opcionais do estoque mínimo (campo da API -> campo do formulário).
  const CAMPOS_MINIMO = [
    'prazoReposicaoDias',
    'estoqueSeguranca',
    'estoqueMinimoManual',
  ];
  // Textos do grupo "Estoque mínimo (opcional)", com as constantes reais das regras.
  const DICA_GRUPO_MINIMO = `Deixe em branco para usar os padrões. O mínimo é calculado pelo consumo dos últimos ${JANELA_CONSUMO_DIAS} dias; sem histórico de saídas, vale ${ESTOQUE_MINIMO_PADRAO} un.`;
  const DICA_PRAZO = `Padrão: ${PRAZO_REPOSICAO_PADRAO} dias. De 1 a ${PRAZO_REPOSICAO_MAXIMO}.`;
  const DICA_SEGURANCA = `Padrão: consumo de ${DIAS_SEGURANCA_PADRAO} dias. Mínimo 0.`;
  const DICA_MANUAL = `Vale quando não há histórico; sem ele, ${ESTOQUE_MINIMO_PADRAO} un. Mínimo 0.`;
  // Quantas movimentações a Visão geral mostra (apresentação; a ordem é regra).
  const RECENTES_NO_PAINEL = 4;
  const KEY_ACESSO = 'stocklab.acesso.v15';
  const KEY_ACESSO_CORROMPIDO = 'stocklab.acesso.v15.corrompido';
  const KEY_ACESSO_V1 = 'stocklab.acesso.v15.v1'; // cópia dos dados de acesso antes da migração para a versão 2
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
  const AVISO_TROCAR_SENHA =
    'Troque a senha inicial em Configurações, Meu perfil, antes de continuar.';
  const FALHA_GRAVAR_ACESSO =
    'O navegador não conseguiu salvar os dados de acesso.';
  const ERRO_SEM_CRIPTO =
    'Este navegador não oferece a criptografia necessária para o login. Abra o StockLab (http://127.0.0.1:3000) no Google Chrome ou no Microsoft Edge.';
  const ERRO_ARMAZENAMENTO =
    'O navegador bloqueou o armazenamento local, e o StockLab não consegue guardar os usuários. Libere o armazenamento do site e recarregue a página.';
  const muitasTentativas = (s) =>
    `Muitas tentativas seguidas. Aguarde ${s} s e tente de novo.`;
  // Texto do botão Entrar durante a espera entre tentativas.
  const aguardeBotao = (s) => `Aguarde ${s} s…`;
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
  const $ = (id) => document.getElementById(id);
  // Situação do estoque (obterSituacao, regras.js) -> modificador do selo.
  const MODIFICADOR_SITUACAO = {
    zero: 'selo--estoque-zerado',
    low: 'selo--estoque-baixo',
    good: 'selo--sucesso',
  };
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
  // Dados do estoque (issue #17): ficam em memória, lidos do servidor pela API.
  // Nada de produto ou movimentação é lido ou gravado no localStorage, a não ser
  // a leitura única para migração (bloco "Migração" mais abaixo).
  let data = { products: [], movements: [] };
  let carregado = false; // true depois da primeira leitura bem-sucedida da API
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
  // Dados da versão 1 são migrados para a 2 na leitura (migrarDadosAcesso). A
  // gravação da versão 2 só acontece depois de a cópia da versão 1 (KEY_ACESSO_V1)
  // ser guardada; se uma das duas falhar, a versão 1 fica como estava e a
  // migração é refeita (em memória) a cada leitura.
  function lerAcesso() {
    let bruto;
    try {
      bruto = localStorage.getItem(KEY_ACESSO);
    } catch {
      return { estado: 'indisponivel' };
    }
    if (bruto === null) return { estado: 'vazio' };
    try {
      const r = migrarDadosAcesso(JSON.parse(bruto));
      if (r.ok) {
        if (r.migrado) guardarMigracaoAcesso(bruto, r.dados);
        return { estado: 'ok', acesso: r.dados };
      }
    } catch {}
    return { estado: 'corrompido', bruto };
  }
  function guardarMigracaoAcesso(brutoV1, dados) {
    try {
      localStorage.setItem(KEY_ACESSO_V1, brutoV1);
      localStorage.setItem(KEY_ACESSO, JSON.stringify(dados));
    } catch {}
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
  // Permissões efetivas: as individuais do usuário ou, sem elas, as do perfil.
  const permitido = (s, p) =>
    permissoesDoUsuario(s.usuario, s.acesso.permissoes).includes(p);
  const pode = (p) => Boolean(atual) && permitido(atual, p);
  // Entrada de toda ação: relê usuário e perfil do armazenamento.
  function exigir(p) {
    const s = sessaoOuEncerrar();
    if (!s) return false;
    atual = s;
    aplicarPermissoes();
    if (s.usuario.trocarSenha === true) {
      notify(AVISO_TROCAR_SENHA, 'erro');
      return false;
    }
    if (!permitido(s, p)) {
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
    atualizarAcoesDoCabecalho();
    $('export-btn').hidden = !pode('exportar');
    $('move-btn').hidden = !pode('movimentar');
    atualizarBotoesDeDados();
    atualizarAvisoMigracao();
    for (const [dialogo, permissao] of [
      ['product-dialog', 'produto_editar'],
      ['movement-dialog', 'movimentar'],
      ['ajuste-dialog', 'produto_editar'],
      ['remove-dialog', 'produto_excluir'],
      ['importar-dialog', 'restaurar'],
      ['senha-usuario-dialog', 'gerenciar_usuarios'],
      ['perfil-dialog', 'gerenciar_usuarios'],
      ['decisao-dialog', 'gerenciar_usuarios'],
    ])
      if (!pode(permissao) && $(dialogo).open) $(dialogo).close();
    // Aba Perfil visível (tab() alterna a classe oculto das seções).
    if (!$('tab-perfil').classList.contains('oculto')) renderPerfil();
  }
  let removeTarget = null; // { id, index } do produto no diálogo de exclusão
  // Issue #27: fila de avisos. Cada aviso é um item do contêiner #toast (o DOM
  // é o estado da fila). Erro não é sobrescrito nem some sozinho: fica até o
  // usuário fechar (role="alert"). Sucesso e aviso somem sozinhos e são lidos
  // com cortesia (o contêiner é aria-live="polite" desde o carregamento).
  // Sucesso só é emitido depois da resposta OK da API (issue #17).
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
    fila.classList.toggle('notificacao--visivel', fila.children.length > 0);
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
    const proximo = $('toast').querySelector('.notificacao__fechar');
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
      [
        ...fila.querySelectorAll(
          '.notificacao__item--erro .notificacao__texto',
        ),
      ].some((t) => t.textContent === message)
    )
      return;
    // Fila cheia: sai o aviso mais antigo que some sozinho; se só há erros,
    // sai o erro mais antigo (a fila nunca passa de MAX_AVISOS).
    if (fila.children.length >= MAX_AVISOS) {
      const descartavel = [...fila.children].find(
        (i) => !i.classList.contains('notificacao__item--erro'),
      );
      (descartavel ?? fila.children[0]).remove();
    }
    const item = document.createElement('div');
    item.className = `notificacao__item notificacao__item--${tipo}`;
    item.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
    item.focoAnterior = document.activeElement;
    fila.appendChild(item);
    const texto = document.createElement('span');
    texto.className = 'notificacao__texto';
    texto.textContent = message;
    item.appendChild(texto);
    if (tipo === 'erro') {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'notificacao__fechar';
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
  // ---- Issue #17: dados vindos da API ----
  // Chamadas à API em andamento (para não reler no meio de um envio).
  let requisicoes = 0;
  // Um envio por vez em cada formulário: sem envio duplo (botão desabilitado e esta trava).
  const emTrabalho = {
    produto: false,
    movimentacao: false,
    ajuste: false,
    remocao: false,
    restaurar: false,
    importar: false,
  };
  const comoErroApi = (e) =>
    e instanceof ErroApi
      ? e
      : new ErroApi({ mensagem: 'Não foi possível concluir a operação.' });
  // Faixa persistente (não some sozinha): servidor fora do ar ou falha ao carregar.
  function mostrarFalhaDeCarga(erro) {
    $('server-alert-titulo').textContent = erro.indisponivel
      ? SERVIDOR_INDISPONIVEL
      : 'Não foi possível carregar os dados';
    $('server-alert-detalhe').textContent = erro.indisponivel
      ? ORIENTACAO_SERVIDOR
      : erro.mensagem;
    $('server-alert').hidden = false;
  }
  // Toda chamada passa por aqui: servidor que não responde acende a faixa;
  // qualquer resposta da API (até de erro) prova que ele está no ar.
  async function chamarApi(chamada) {
    requisicoes += 1;
    try {
      const resultado = await chamada();
      $('server-alert').hidden = true;
      return resultado;
    } catch (e) {
      const erro = comoErroApi(e);
      if (erro.indisponivel) mostrarFalhaDeCarga(erro);
      else $('server-alert').hidden = true;
      throw erro;
    } finally {
      requisicoes -= 1;
    }
  }
  // Lê produtos e movimentações do servidor; só troca `data` se as duas leituras derem certo.
  async function carregarDados() {
    const [produtos, movimentos] = await chamarApi(() =>
      Promise.all([apiListarProdutos(), apiListarMovimentacoes()]),
    );
    if (!Array.isArray(produtos) || !Array.isArray(movimentos))
      throw new ErroApi({ mensagem: 'Resposta inesperada do servidor.' });
    // A API entrega as movimentações da mais nova para a mais antiga; a tela
    // (ultimasMovimentacoes) espera a ordem de gravação, da mais antiga para a mais nova.
    data = { products: produtos, movements: [...movimentos].reverse() };
    carregado = true;
    await lerConfiguracaoDoServidor();
  }
  let demoAtivo = false;
  async function lerConfiguracaoDoServidor() {
    try {
      const config =
        typeof apiObterConfig === 'function' ? await apiObterConfig() : null;
      demoAtivo = config?.demo === true;
    } catch {
      demoAtivo = false;
    }
    $('demo-pill').hidden = !demoAtivo;
    atualizarAcoesDoCabecalho();
  }
  let abaAtual = 'inicio';
  function atualizarAcoesDoCabecalho() {
    if (!atual) return;
    const novo = abaAtual === 'produtos' && pode('produto_editar');
    const restaurar = demoAtivo && pode('restaurar');
    $('add-btn').hidden = !novo;
    $('reset-btn').hidden = !restaurar;
    $('destaque-acoes').hidden = !(novo || restaurar);
  }
  // Sem dados do servidor não há o que cadastrar, movimentar, exportar ou restaurar.
  function atualizarBotoesDeDados() {
    for (const id of ['add-btn', 'move-btn', 'reset-btn', 'export-btn'])
      $(id).disabled = !carregado;
  }
  // Depois de uma alteração: relê do servidor e redesenha. Falha na releitura não
  // desfaz a alteração (o servidor já a confirmou); a faixa de erro explica.
  // `salvou`: a alteração já foi confirmada (false quando a releitura é só para mostrar
  // o que mudou em outro navegador depois de um erro).
  async function releituraAposAlteracao(salvou = true) {
    gravouNaTarefa ||= salvou;
    try {
      await carregarDados();
      atualizarBotoesDeDados();
    } catch {
      if (salvou) notify(AVISO_SALVO_SEM_TELA, 'aviso');
    }
    try {
      render();
    } catch (e) {
      console.error(e);
      if (salvou) notify(AVISO_SALVO_SEM_TELA, 'aviso');
    }
  }
  // Voltar para a aba/janela: outro navegador pode ter alterado os dados.
  // Substitui a antiga sincronização entre abas pelo evento "storage".
  let atualizando = false;
  async function atualizarEmSegundoPlano() {
    if (!painelIniciado || atualizando || requisicoes > 0) return;
    atualizando = true;
    try {
      await carregarDados();
      atualizarBotoesDeDados();
      render();
      if ($('movement-dialog').open) updateMovementBalance();
      if ($('ajuste-dialog').open && produtoDoAjuste()) {
        $('ajuste-atual').value = number(produtoDoAjuste().stock);
        atualizarPreviaAjuste();
      }
    } catch {
    } finally {
      atualizando = false;
    }
  }
  // Envio de um formulário: trava contra envio duplo, desabilita o botão e mostra
  // "Carregando..." até a resposta. Devolve { ok, valor } ou { ok: false, erro } (ErroApi),
  // ou { ocupado: true } se já havia um envio em andamento. `aoFalhar(erro)` mostra o erro
  // (campo, aviso...) ainda dentro do "Carregando...", com o botão já de volta.
  let gravouNaTarefa = false; // a API já confirmou a alteração da tarefa em curso
  async function enviar({ chave, botaoId, carregandoId, aoFalhar }, tarefa) {
    if (emTrabalho[chave]) return { ocupado: true };
    emTrabalho[chave] = true;
    gravouNaTarefa = false;
    // Botão desabilitado perde o foco: guarda para devolver ao terminar.
    const tinhaFoco = document.activeElement === $(botaoId);
    $(botaoId).disabled = true;
    $(carregandoId).hidden = false;
    let resultado;
    try {
      resultado = { ok: true, valor: await tarefa() };
    } catch (e) {
      // Erro que não é da API depois de a API confirmar: está salvo, só a tela falhou.
      if (gravouNaTarefa && !(e instanceof ErroApi)) {
        console.error(e);
        notify(AVISO_SALVO_SEM_TELA, 'aviso');
        resultado = { ok: true };
      } else resultado = { ok: false, erro: comoErroApi(e) };
    }
    $(botaoId).disabled = false;
    emTrabalho[chave] = false;
    if (
      tinhaFoco &&
      [document.body, $(botaoId)].includes(document.activeElement) &&
      focavel($(botaoId))
    )
      $(botaoId).focus();
    try {
      if (!resultado.ok && aoFalhar) await aoFalhar(resultado.erro);
    } finally {
      $(carregandoId).hidden = true;
    }
    return resultado;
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
      'Configurações',
      'Configurações',
      'Cuide do seu perfil. Administrador e gestor também cuidam do acesso da equipe.',
    ],
  };
  function tab(name) {
    // D11: nome de aba desconhecido é ignorado, sem efeito colateral.
    if (!Object.prototype.hasOwnProperty.call(TITULOS_ABAS, name)) return;
    // Senha inicial ainda não trocada: só Configurações (Meu perfil) está liberada.
    if (atual?.usuario.trocarSenha === true && name !== 'perfil') {
      notify(AVISO_TROCAR_SENHA, 'erro');
      return;
    }
    for (const b of document.querySelectorAll('.navegacao__link'))
      b.classList.toggle('navegacao__link--ativo', b.dataset.tab === name);
    for (const s of document.querySelectorAll('.aba'))
      s.classList.toggle('oculto', s.id !== `tab-${name}`);
    abaAtual = name;
    atualizarAcoesDoCabecalho();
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
  // O diálogo "Ajuste de inventário" grava o ajuste pela API; o histórico e o painel o exibem.
  const diferencaComSinal = (d) =>
    d > 0 ? `+${number(d)}` : d < 0 ? `−${number(-d)}` : '0';
  function linhaMovimentoPainel(m) {
    const prod = produtoDaMovimentacao(m, data.products);
    const ajuste = m.type === 'ajuste';
    const tipo = rotuloTipoMovimentacao(m.type);
    const dia = new Date(m.date).toLocaleDateString('pt-BR');
    const complemento = ajuste ? ` · ${escape(m.note)}` : '';
    const textos = prod.vinculado
      ? `<div class="item-lista__nome">${escape(prod.nome)}</div><div class="item-lista__subtitulo">${tipo} · ${dia}${complemento}</div>`
      : `<div class="item-lista__nome"><span class="selo selo--neutro">${escape(prod.rotulo)}</span></div><div class="item-lista__subtitulo"><span class="item-lista__detalhe-removido">${escape(prod.detalhe)}</span> · ${tipo} · ${dia}${complemento}</div>`;
    const saida = ajuste ? m.diferenca < 0 : m.type === 'saida';
    const icone = ajuste ? '⇅' : saida ? '↗' : '↙';
    const valor = ajuste
      ? diferencaComSinal(m.diferenca)
      : `${saida ? '-' : '+'}${number(m.quantity)}`;
    return `<div class="item-lista"><div class="movimentacao__meta"><span class="movimentacao__tipo ${saida ? 'movimentacao__tipo--saida' : ''}">${icone}</span><div>${textos}</div></div><strong>${valor}</strong></div>`;
  }
  function linhaMovimentoTabela(m) {
    const prod = produtoDaMovimentacao(m, data.products);
    const celula = prod.vinculado
      ? `<strong>${escape(prod.nome)}</strong>`
      : `<span class="selo selo--neutro">${escape(prod.rotulo)}</span><small class="item-lista__detalhe-removido">${escape(prod.detalhe)}</small>`;
    const classe =
      m.type === 'ajuste'
        ? 'selo--neutro'
        : m.type === 'entrada'
          ? 'selo--sucesso'
          : 'selo--estoque-baixo';
    const quantidade =
      m.type === 'ajuste'
        ? `${diferencaComSinal(m.diferenca)}<small>Saldo: ${number(m.saldoAnterior)} → ${number(m.quantity)}</small>`
        : number(m.quantity);
    // data-label: rótulo de cada campo quando a tabela vira cartões no celular.
    return `<tr role="row"><td role="cell" data-label="Data">${new Date(m.date).toLocaleString('pt-BR')}</td><td role="cell" data-label="Produto">${celula}</td><td role="cell" data-label="Operação"><span class="selo ${classe}">${rotuloTipoMovimentacao(m.type)}</span></td><td role="cell" data-label="Quantidade">${quantidade}</td><td role="cell" data-label="Observação">${escape(m.note || '—')}</td></tr>`;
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
    // Antes da primeira resposta da API não há o que mostrar (nem "0 produtos").
    if (!carregado) return;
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
        `<div class="item-lista"><div><div class="item-lista__nome">${escape(p.name)}</div><div class="item-lista__subtitulo">${escape(p.sku)} · ${escape(p.category)}</div></div><span class="selo selo--quantidade">${number(p.stock)} unidade(s)</span></div>`,
      '<div class="estado-vazio">Nenhum produto em atenção neste momento.</div>',
    );
    $('recent-movements').innerHTML = listaOuVazio(
      ultimasMovimentacoes(data.movements, RECENTES_NO_PAINEL),
      linhaMovimentoPainel,
      '<div class="estado-vazio">Ainda não há movimentações registradas.</div>',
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
    return `<small class="estoque-minimo" title="${escape(explicacao)}">mín. ${number(m.estoqueMinimo)} (${origem})</small>`;
  }
  const PRODUTOS_POR_PAGINA = 50;
  let produtosVisiveis = PRODUTOS_POR_PAGINA;
  let filtroDaPagina = '';
  function movimentacoesPorProduto(movimentos) {
    const grupos = new Map();
    for (const m of movimentos) {
      const lista = grupos.get(m.produtoId);
      if (lista) lista.push(m);
      else grupos.set(m.produtoId, [m]);
    }
    return grupos;
  }
  function renderProducts() {
    if (!carregado) return;
    const hoje = new Date();
    const todos = filtered();
    const chaveFiltro = `${termoDeBusca()}|${$('category-filter').value}`;
    if (chaveFiltro !== filtroDaPagina) {
      filtroDaPagina = chaveFiltro;
      produtosVisiveis = PRODUTOS_POR_PAGINA;
    }
    const products = todos.slice(0, produtosVisiveis);
    const grupos = movimentacoesPorProduto(data.movements);
    $('table-summary').textContent =
      `Exibindo ${todos.length} de ${data.products.length} produto(s)` +
      (products.length < todos.length
        ? `, mostrando os primeiros ${products.length}`
        : '');
    const maisBtn = $('load-more-products');
    maisBtn.hidden = todos.length <= products.length;
    maisBtn.textContent = `Carregar mais (${Math.min(PRODUTOS_POR_PAGINA, todos.length - products.length)})`;

    $('product-table').innerHTML = listaOuVazio(
      products,
      (p) => {
        const minimo = calcularEstoqueMinimo(p, grupos.get(p.id) ?? [], {
          hoje,
        });
        const { rotulo: s, classe: c } = obterSituacao(p, minimo);
        const botoes =
          (pode('produto_editar')
            ? `<button type="button" data-edit="${p.id}">Editar</button><button type="button" data-ajustar="${p.id}">Ajustar estoque</button>`
            : '') +
          (pode('produto_excluir')
            ? `<button type="button" class="acoes-tabela__perigo" data-remove="${p.id}">Excluir</button>`
            : '');
        const acoes = botoes
          ? `<div class="acoes-tabela">${botoes}</div>`
          : '<span class="celula-discreta" aria-label="Sem ações disponíveis">—</span>';
        // data-label: rótulo de cada campo quando a tabela vira cartões no celular.
        return `<tr role="row"><td role="cell" data-label="Produto"><strong>${escape(p.name)}</strong><small>${escape(p.sku)}</small></td><td role="cell" data-label="Categoria">${escape(p.category)}</td><td role="cell" data-label="Valor unitário">${money(p.price)}</td><td role="cell" data-label="Em estoque">${number(p.stock)}</td><td role="cell" data-label="Situação"><span class="selo ${MODIFICADOR_SITUACAO[c]}">${s}</span>${textoEstoqueMinimo(minimo)}</td><td role="cell" data-label="Ações">${acoes}</td></tr>`;
      },
      `<tr role="row"><td role="cell" colspan="6" style="text-align:center;padding:35px">${
        buscaAtiva()
          ? `Nenhum produto encontrado para '${escape(termoDeBusca())}'.`
          : 'Nenhum produto encontrado.'
      }</td></tr>`,
    );
  }
  function preencherFiltroDeProduto() {
    const select = $('mov-filter-product');
    const escolhido = select.value;
    select.innerHTML =
      '<option value="">Todos os produtos</option>' +
      data.products
        .map((p) => `<option value="${p.id}">${escape(p.name)}</option>`)
        .join('');
    select.value = data.products.some((p) => String(p.id) === escolhido)
      ? escolhido
      : '';
  }
  function movimentacoesFiltradas() {
    let lista = ultimasMovimentacoes(data.movements);
    const produtoId = $('mov-filter-product').value;
    const tipo = $('mov-filter-type').value;
    const limite = Number($('mov-filter-limit').value);
    if (produtoId !== '')
      lista = lista.filter((m) => String(m.produtoId) === produtoId);
    if (tipo !== '') lista = lista.filter((m) => m.type === tipo);
    return limite > 0 ? lista.slice(0, limite) : lista;
  }
  const filtroDeMovimentacaoAtivo = () =>
    $('mov-filter-product').value !== '' || $('mov-filter-type').value !== '';
  function renderMovements() {
    if (!carregado) return;
    preencherFiltroDeProduto();
    $('movement-table').innerHTML = listaOuVazio(
      movimentacoesFiltradas(),
      linhaMovimentoTabela,
      `<tr role="row"><td role="cell" colspan="5">${
        filtroDeMovimentacaoAtivo()
          ? 'Nenhuma movimentação encontrada com esses filtros.'
          : 'Nenhuma movimentação registrada.'
      }</td></tr>`,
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
    for (const el of ocultarIds) $(el).classList.add('oculto');
    $(fecharId).classList.remove('oculto');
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
      $(el).classList.remove('oculto');
    $('product-close-btn').classList.add('oculto');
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
    for (const campo of CAMPOS_MINIMO)
      $(CAMPOS_PRODUTO[campo]).value = p?.[campo] ?? '';
    // O saldo só muda por movimentação (a API recusa mudar o estoque na edição).
    $('input-stock').readOnly = Boolean(p);
    $('input-stock-hint').hidden = !p;
    $('product-ajustar-btn').hidden = !p;
    $('product-ajustar-btn').dataset.id = p?.id ?? '';
    $('product-dialog').showModal();
  }
  // Corpo de POST/PUT /api/produtos. O estoque só vai no cadastro (estoque inicial).
  // Campos do estoque mínimo: na edição, vazio vai como null (a API apaga o valor;
  // ausente manteria); no cadastro, vazio fica de fora.
  const corpoDoProduto = (produto, edicao) => ({
    nome: produto.name,
    sku: produto.sku,
    categoria: produto.category,
    preco: produto.price,
    ...(edicao ? {} : { estoque: produto.stock }),
    ...Object.fromEntries(
      CAMPOS_MINIMO.filter((c) => edicao || produto[c] !== undefined).map(
        (c) => [c, produto[c] ?? null],
      ),
    ),
  });
  // Erro da API no diálogo de produto: o que tem campo do formulário aparece sob o
  // campo (e o diálogo continua aberto); o resto vira aviso de erro.
  async function falhaDeProduto(erro) {
    if (erro.indisponivel) {
      notify(NADA_SALVO, 'erro');
      return;
    }
    if (erro.status === 404) {
      await releituraAposAlteracao(false);
      showProductNotFound();
      return;
    }
    const lista = erro.erros?.length
      ? erro.erros
      : [{ campo: erro.campo, mensagem: erro.mensagem }];
    const doFormulario = lista.filter((e) => CAMPOS_PRODUTO[e.campo]);
    if (doFormulario.length) mostrarErrosProduto(doFormulario);
    else notify(erro.mensagem, 'erro');
    // SKU repetido: outro navegador cadastrou depois da última leitura; a lista passa a mostrá-lo.
    if (erro.status === 409) await releituraAposAlteracao(false);
  }
  async function saveProduct(event) {
    event.preventDefault();
    if (emTrabalho.produto) return;
    if (!exigirOuFechar('produto_editar', 'product-dialog')) return;
    const id = Number($('product-id').value);
    const p = id ? data.products.find((x) => x.id === id) : null;
    // A lista pode estar defasada (outro navegador excluiu o produto).
    if (id && !p) {
      render();
      showProductNotFound();
      return;
    }
    const precoBruto = $('input-price').value;
    // Validação local, para responder sem ir ao servidor. Quem decide é a API
    // (SKU repetido cadastrado em outro navegador, por exemplo).
    const v = validarProduto(
      {
        nome: $('input-name').value,
        sku: $('input-sku').value,
        categoria: $('input-category').value,
        preco: precoBruto === '' ? NaN : Number(precoBruto),
        estoque: $('input-stock').value,
        ...Object.fromEntries(
          CAMPOS_MINIMO.map((c) => [c, $(CAMPOS_PRODUTO[c]).value]),
        ),
      },
      data.products,
      id || null,
    );
    if (!v.ok) {
      render();
      mostrarErrosProduto(v.erros);
      return;
    }
    const r = await enviar(
      {
        chave: 'produto',
        botaoId: 'product-save-btn',
        carregandoId: 'product-carregando',
        aoFalhar: falhaDeProduto,
      },
      async () => {
        await chamarApi(() =>
          apiSalvarProduto(id || null, corpoDoProduto(v.produto, Boolean(id))),
        );
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return; // ocupado ou erro (já mostrado por falhaDeProduto)
    $('product-dialog').close();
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
      $(el).classList.remove('oculto');
    $('remove-close-btn').classList.add('oculto');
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
  // Texto do diálogo de exclusão para o produto `p` (com o aviso de movimentações, se houver).
  function descreverRemocao(p) {
    const n = contarMovimentacoes(data.movements, p);
    $('remove-dialog-desc').textContent =
      `Excluir ${p.name} (${p.sku})? Esta ação não pode ser desfeita.`;
    if (n > 0) {
      $('remove-warning').textContent = movementWarning(n);
      $('remove-warning').hidden = false;
      $('remove-confirm-btn').textContent = 'Excluir mesmo assim';
    }
  }
  // "Excluir" só abre a confirmação; nada é apagado aqui.
  function removeProduct(id) {
    if (!exigir('produto_excluir')) return;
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
    descreverRemocao(p);
    $('remove-dialog').showModal();
    $('remove-cancel-btn').focus();
  }
  // Erro da API ao excluir: o diálogo continua aberto (menos quando o produto sumiu).
  async function falhaDeRemocao(erro, id) {
    if (erro.indisponivel) {
      notify(NADA_SALVO, 'erro');
      return;
    }
    if (erro.status === 404) {
      await releituraAposAlteracao(false);
      showRemoveNotFound();
      return;
    }
    if (erro.status === 409 && erro.campo === 'confirmar') {
      // Apareceram movimentações depois da última leitura: mostra o aviso atualizado.
      await releituraAposAlteracao(false);
      const p = data.products.find((x) => x.id === id);
      if (!p) {
        showRemoveNotFound();
        return;
      }
      resetRemoveDialog();
      descreverRemocao(p);
      notify(
        'O histórico do produto mudou. Leia o aviso e confirme de novo.',
        'aviso',
      );
      return;
    }
    notify(erro.mensagem, 'erro');
  }
  async function confirmRemoveProduct() {
    if (!removeTarget || emTrabalho.remocao) return;
    if (!exigirOuFechar('produto_excluir', 'remove-dialog')) return;
    const { id } = removeTarget;
    const p = data.products.find((x) => x.id === id);
    if (!p) {
      render();
      showRemoveNotFound();
      return;
    }
    // Com movimentações a API só exclui com confirmar=true (o aviso já foi mostrado).
    const confirmar = contarMovimentacoes(data.movements, p) > 0;
    const r = await enviar(
      {
        chave: 'remocao',
        botaoId: 'remove-confirm-btn',
        carregandoId: 'remove-carregando',
        aoFalhar: (erro) => falhaDeRemocao(erro, id),
      },
      async () => {
        await chamarApi(() => apiExcluirProduto(id, { confirmar }));
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return;
    $('remove-dialog').close();
    notify('Produto excluído.', 'sucesso');
  }
  // Ao fechar (Cancelar, ✕, Esc, Fechar ou depois de excluir): o foco volta à
  // linha; se ela sumiu, à linha que ocupou o lugar; sem linhas, à busca.
  function restoreRemoveFocus() {
    // O evento close chega depois: se o diálogo já foi reaberto (Esc e Enter
    // rápidos pelo teclado), ele é de outra exclusão e não pode apagar o alvo.
    if (!removeTarget || $('remove-dialog').open) return;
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
  // Campo da API (POST /api/movimentacoes) → campo do diálogo.
  const CAMPO_API_MOVIMENTACAO = {
    produtoId: 'produto',
    tipo: 'tipo',
    quantidade: 'quantidade',
  };
  async function falhaDeMovimentacao(erro) {
    if (erro.indisponivel) {
      notify(NADA_SALVO, 'erro');
      return;
    }
    if (erro.status === 404) {
      await releituraAposAlteracao(false);
      mostrarErroMovimentacao({
        campo: 'produto',
        erro: PRODUTO_NAO_ENCONTRADO,
      });
      return;
    }
    const campo = CAMPO_API_MOVIMENTACAO[erro.campo];
    if (!campo) {
      notify(erro.mensagem, 'erro');
      return;
    }
    // Saldo mudou em outro navegador: a prévia do diálogo passa a mostrar o saldo real.
    if (erro.status === 422) {
      await releituraAposAlteracao(false);
      updateMovementBalance();
    }
    mostrarErroMovimentacao({ campo, erro: erro.mensagem });
  }
  async function saveMovement(event) {
    event.preventDefault();
    if (emTrabalho.movimentacao) return;
    if (!exigirOuFechar('movimentar', 'movement-dialog')) return;
    const type = $('move-type').value,
      quantity = Number($('move-quantity').value),
      note = $('move-note').value.trim(),
      p = selectedMovementProduct();
    // Conferência local (resposta imediata); a API confere de novo com o saldo gravado.
    const result = aplicarMovimentacao(p, type, quantity);
    if (!result.ok) {
      mostrarErroMovimentacao(result);
      return;
    }
    const r = await enviar(
      {
        chave: 'movimentacao',
        botaoId: 'movement-save-btn',
        carregandoId: 'movement-carregando',
        aoFalhar: falhaDeMovimentacao,
      },
      async () => {
        await chamarApi(() =>
          apiRegistrarMovimentacao({
            produtoId: p.id,
            tipo: type,
            quantidade: quantity,
            observacao: note,
          }),
        );
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return;
    $('movement-dialog').close();
    notify('Movimentação registrada com sucesso.', 'sucesso');
  }
  // ---- Cartão 22: ajuste de inventário ----
  let ajusteOrigem = null; // { id, de: 'linha' | 'edicao' }: de onde o diálogo foi aberto
  const CAMPOS_AJUSTE = { quantidade: 'ajuste-saldo', motivo: 'ajuste-motivo' };
  const ERROS_AJUSTE = Object.values(CAMPOS_AJUSTE).map((id) => `${id}-error`);
  const limparErrosAjuste = () =>
    limparErros(ERROS_AJUSTE, Object.values(CAMPOS_AJUSTE));
  const produtoDoAjuste = () =>
    data.products.find((x) => x.id === Number($('ajuste-id').value));
  // Contagem digitada: vazio ou ilegível vira NaN (aplicarAjuste recusa).
  const contagemDigitada = () =>
    $('ajuste-saldo').value.trim() === ''
      ? NaN
      : Number($('ajuste-saldo').value);
  function atualizarPreviaAjuste() {
    const p = produtoDoAjuste();
    $('ajuste-previa').textContent = p
      ? previaAjuste(p.stock, contagemDigitada())
      : '';
  }
  function resetAjusteDialog() {
    $('ajuste-alert').textContent = '';
    $('ajuste-alert').hidden = true;
    for (const el of ['ajuste-fields', 'ajuste-cancel-btn', 'ajuste-save-btn'])
      $(el).classList.remove('oculto');
    $('ajuste-close-btn').classList.add('oculto');
    limparErrosAjuste();
  }
  const CONFIRMA_DESCARTAR_PRODUTO =
    'Descartar as alterações do produto e abrir o ajuste de estoque?';
  // O formulário de edição difere do produto gravado (nome, SKU, categoria ou preço)?
  function produtoAlterado(p) {
    const preco = $('input-price').value;
    return (
      $('input-name').value !== p.name ||
      $('input-sku').value !== p.sku ||
      $('input-category').value !== p.category ||
      CAMPOS_MINIMO.some(
        (c) => $(CAMPOS_PRODUTO[c]).value !== String(p[c] ?? ''),
      ) ||
      (preco !== String(p.price) && Number(preco) !== p.price)
    );
  }
  function abrirAjuste(id, de) {
    if (!exigir('produto_editar')) return;
    const p = data.products.find((x) => x.id === id);
    if (!p) {
      render();
      notify(PRODUTO_NAO_ENCONTRADO, 'erro');
      return;
    }
    // Aberto a partir da edição: fecha o diálogo do produto (nada é salvo aqui).
    // Com alterações não salvas, pergunta antes; Cancelar mantém tudo como está.
    if ($('product-dialog').open) {
      if (produtoAlterado(p) && !confirm(CONFIRMA_DESCARTAR_PRODUTO)) return;
      $('product-dialog').close();
    }
    ajusteOrigem = { id, de };
    $('ajuste-form').reset();
    resetAjusteDialog();
    $('ajuste-id').value = p.id;
    $('ajuste-produto').value = `${p.name} · ${p.sku}`;
    $('ajuste-atual').value = number(p.stock);
    atualizarPreviaAjuste();
    $('ajuste-dialog').showModal();
    $('ajuste-saldo').focus();
  }
  // Ao fechar (Cancelar, ✕, Esc, Fechar ou depois de registrar): o foco volta ao
  // botão que abriu; a lista é redesenhada, então o botão é procurado de novo.
  function restoreAjusteFocus() {
    // Mesmo cuidado da exclusão: diálogo reaberto antes do close chegar.
    if (!ajusteOrigem || $('ajuste-dialog').open) return;
    const { id, de } = ajusteOrigem;
    ajusteOrigem = null;
    const botao = $('product-table').querySelector(
      de === 'edicao' ? `[data-edit="${id}"]` : `[data-ajustar="${id}"]`,
    );
    ($('product-table').contains(botao) ? botao : $('search-input')).focus();
  }
  // Cada erro de aplicarAjuste aparece sob o seu campo, com foco nele.
  function mostrarErroAjuste({ campo, erro }) {
    const campoId = CAMPOS_AJUSTE[campo] ?? CAMPOS_AJUSTE.quantidade;
    limparErrosAjuste();
    marcarInvalido(`${campoId}-error`, erro, campoId);
  }
  function onAjusteFieldChange() {
    limparErrosAjuste();
    atualizarPreviaAjuste();
  }
  // Campo da API (POST /api/produtos/:id/ajustes) → campo do diálogo.
  const CAMPO_API_AJUSTE = { novoSaldo: 'quantidade', motivo: 'motivo' };
  async function falhaDeAjuste(erro) {
    if (erro.indisponivel) {
      notify(NADA_SALVO, 'erro');
      return;
    }
    if (erro.status === 404) {
      await releituraAposAlteracao(false);
      mostrarProdutoNaoEncontrado(
        'ajuste-alert',
        ['ajuste-fields', 'ajuste-cancel-btn', 'ajuste-save-btn'],
        'ajuste-close-btn',
      );
      return;
    }
    const campo = CAMPO_API_AJUSTE[erro.campo];
    if (!campo) {
      notify(erro.mensagem, 'erro');
      return;
    }
    // Saldo mudou em outro navegador: a prévia passa a mostrar o saldo real.
    await releituraAposAlteracao(false);
    const p = produtoDoAjuste();
    if (p) $('ajuste-atual').value = number(p.stock);
    atualizarPreviaAjuste();
    mostrarErroAjuste({ campo, erro: erro.mensagem });
  }
  async function saveAjuste(event) {
    event.preventDefault();
    if (emTrabalho.ajuste) return;
    if (!exigirOuFechar('produto_editar', 'ajuste-dialog')) return;
    const p = produtoDoAjuste();
    if (!p) {
      render();
      mostrarProdutoNaoEncontrado(
        'ajuste-alert',
        ['ajuste-fields', 'ajuste-cancel-btn', 'ajuste-save-btn'],
        'ajuste-close-btn',
      );
      return;
    }
    // Conferência local (resposta imediata); a API confere de novo com o saldo gravado.
    const r0 = aplicarAjuste(p, contagemDigitada(), $('ajuste-motivo').value);
    if (!r0.ok) {
      mostrarErroAjuste(r0);
      return;
    }
    const r = await enviar(
      {
        chave: 'ajuste',
        botaoId: 'ajuste-save-btn',
        carregandoId: 'ajuste-carregando',
        aoFalhar: falhaDeAjuste,
      },
      async () => {
        await chamarApi(() =>
          apiRegistrarAjuste(p.id, {
            novoSaldo: r0.estoque,
            motivo: r0.motivo,
          }),
        );
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return;
    $('ajuste-dialog').close();
    notify('Ajuste registrado.', 'sucesso');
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
  // ---- Issue #30: aba Configurações (antes Perfil e acesso) ----
  let assinaturaMatriz = null; // permissões desenhadas na matriz (preserva marcas não salvas)
  let gestaoOcupada = false;
  // Abas de Configurações por perfil (cartão 30). O Operador só tem Meu perfil.
  const ABAS_CONFIG = {
    administrador: ['meu-perfil', 'usuarios', 'liberacao'],
    gestor: ['meu-perfil', 'solicitar', 'minhas'],
    operador: ['meu-perfil'],
  };
  const TODAS_ABAS_CONFIG = [
    'meu-perfil',
    'usuarios',
    'liberacao',
    'solicitar',
    'minhas',
  ];
  let abaConfig = 'meu-perfil';
  const abasDoPerfil = (usuario) =>
    ABAS_CONFIG[usuario.perfil] ?? ['meu-perfil'];
  const pedidosPendentes = (acesso) =>
    acesso.solicitacoes.filter((x) => x.situacao === 'pendente').length;
  // Mostra só as abas do perfil, marca a ativa (roving tabindex) e o contador de pendentes.
  function renderAbasConfig() {
    const { usuario, acesso } = atual;
    const disponiveis = abasDoPerfil(usuario);
    if (!disponiveis.includes(abaConfig) || usuario.trocarSenha === true)
      abaConfig = 'meu-perfil';
    for (const nome of TODAS_ABAS_CONFIG) {
      const aba = $(`cfg-aba-${nome}`);
      const ativa = nome === abaConfig;
      aba.hidden = !disponiveis.includes(nome);
      aba.setAttribute('aria-selected', String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      $(`cfg-painel-${nome}`).hidden = !ativa || aba.hidden;
    }
    const n = disponiveis.includes('liberacao') ? pedidosPendentes(acesso) : 0;
    $('cfg-contador-liberacao').textContent = String(n);
    $('cfg-contador-liberacao').hidden = n === 0;
    if (n > 0)
      $('cfg-aba-liberacao').setAttribute(
        'aria-label',
        `Liberação de acesso, ${n} ${n === 1 ? 'pedido pendente' : 'pedidos pendentes'}`,
      );
    else $('cfg-aba-liberacao').removeAttribute('aria-label');
  }
  function selecionarAbaConfig(nome, focar) {
    if (!atual || !abasDoPerfil(atual.usuario).includes(nome)) return;
    // Senha inicial ainda não trocada: só Meu perfil.
    if (atual.usuario.trocarSenha === true && nome !== 'meu-perfil') {
      notify(AVISO_TROCAR_SENHA, 'erro');
      return;
    }
    abaConfig = nome;
    renderAbasConfig();
    if (focar) $(`cfg-aba-${nome}`).focus();
  }
  // Setas, Home e End movem entre as abas visíveis (ativação automática).
  function teclaNasAbasConfig(e) {
    const visiveis = TODAS_ABAS_CONFIG.filter((n) => !$(`cfg-aba-${n}`).hidden);
    const i = visiveis.indexOf(e.target.dataset.configAba);
    if (i < 0) return;
    const destino = {
      ArrowRight: visiveis[(i + 1) % visiveis.length],
      ArrowLeft: visiveis[(i - 1 + visiveis.length) % visiveis.length],
      Home: visiveis[0],
      End: visiveis[visiveis.length - 1],
    }[e.key];
    if (!destino) return;
    e.preventDefault();
    selecionarAbaConfig(destino, true);
  }
  // Lista somente leitura com as permissões efetivas (individuais ou do perfil).
  function renderMinhasPermissoes() {
    const { usuario, acesso } = atual;
    const efetivas = permissoesDoUsuario(usuario, acesso.permissoes);
    $('minhas-permissoes').replaceChildren(
      ...PERMISSOES.map((p) => {
        const tem = efetivas.includes(p);
        const item = document.createElement('li');
        const nome = document.createElement('span');
        nome.textContent = ROTULOS_PERMISSAO[p];
        const situacao = document.createElement('span');
        situacao.className = `selo ${tem ? 'selo--sucesso' : 'selo--neutro'}`;
        situacao.textContent = tem ? 'Permitido' : 'Não permitido';
        item.append(nome, situacao);
        item.dataset.minhaPermissao = p;
        return item;
      }),
    );
  }
  function renderPerfil() {
    if (!atual) return;
    const { usuario, acesso } = atual;
    renderAbasConfig();
    $('perfil-usuario').value = usuario.usuario;
    $('perfil-perfil').value = ROTULOS_PERFIL[usuario.perfil] ?? usuario.perfil;
    renderMinhasPermissoes();
    if (usuario.perfil === 'gestor') {
      renderSolicitar();
      renderMinhasSolicitacoes();
    }
    if (usuario.perfil === 'administrador') renderLiberacao();
    $('perfil-troca-aviso').hidden = usuario.trocarSenha !== true;
    $(`tema-${temaEscolhido()}`).checked = true;
    if (document.activeElement !== $('perfil-nome'))
      $('perfil-nome').value = usuario.nome;
    const gerencia = pode('gerenciar_usuarios');
    $('painel-usuarios').hidden = !gerencia;
    $('painel-permissoes').hidden = !gerencia;
    if (!gerencia) {
      limparIntegrantes();
      $('permissoes-tabela').innerHTML = '';
      assinaturaMatriz = null;
      return;
    }
    renderIntegrantes();
    const assinatura = JSON.stringify(acesso.permissoes);
    if (assinatura === assinaturaMatriz) return;
    assinaturaMatriz = assinatura;
    const caixa = (perfil, p) =>
      `<td><label class="permissoes__alvo"><input type="checkbox" id="perm-${perfil}-${p}" data-perfil="${perfil}" data-permissao="${p}" aria-label="${ROTULOS_PERFIL[perfil]}: ${ROTULOS_PERMISSAO[p]}"${acesso.permissoes[perfil].includes(p) ? ' checked' : ''}></label></td>`;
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
    salvarAcesso(acesso, 'Perfil atualizado.');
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
    if (s.usuario.trocarSenha === true && nova === senhaAtual) {
      marcarInvalido(
        'perfil-senha-erro',
        'A nova senha precisa ser diferente da senha inicial.',
        'senha-nova',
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
    delete u.trocarSenha;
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
  // Muda o perfil sobre o acesso recém-lido; as permissões individuais saem (validarAlteracaoUsuario).
  function aplicarMudancaPerfil(acesso, id, perfil) {
    const v = validarAlteracaoUsuario(acesso.usuarios, id, { perfil });
    if (!v.ok) {
      notify(v.erro, 'erro');
      redesenharIntegrantes();
      return;
    }
    acesso.usuarios = acesso.usuarios.map((u) => (u.id === id ? v.usuario : u));
    salvarAcesso(
      acesso,
      `Perfil de ${v.usuario.usuario} alterado para ${ROTULOS_PERFIL[perfil]}.`,
    );
  }
  function mudarPerfil(select) {
    const id = Number(select.dataset.perfilDe);
    const perfil = select.value;
    $('int-aviso').textContent = '';
    if (!exigir('gerenciar_usuarios')) {
      redesenharIntegrantes();
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    const alvo = acesso.usuarios.find((u) => u.id === id);
    // Só avisa quando há permissões personalizadas a perder.
    if (
      alvo &&
      alvo.perfil !== perfil &&
      permissoesPersonalizadas(alvo, acesso.permissoes).personalizado
    ) {
      pendentePerfil = { id, perfil };
      $('perfil-dialog-desc').textContent =
        `As permissões personalizadas de ${alvo.usuario} serão descartadas. Ele passará a ter os padrões do perfil ${ROTULOS_PERFIL[perfil]}. Deseja mudar o perfil?`;
      $('perfil-dialog').showModal();
      $('perfil-dialog-cancelar').focus();
      return;
    }
    aplicarMudancaPerfil(acesso, id, perfil);
  }
  function confirmarMudancaPerfil() {
    const p = pendentePerfil;
    if (!exigirOuFechar('gerenciar_usuarios', 'perfil-dialog')) return;
    if (!p) {
      $('perfil-dialog').close();
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    confirmandoPerfil = true;
    try {
      aplicarMudancaPerfil(acesso, p.id, p.perfil);
    } finally {
      confirmandoPerfil = false;
    }
    $('perfil-dialog').close();
  }
  // Cancelar, Esc, Fechar ou confirmar: o seletor volta ao que está gravado e recebe o foco.
  function aoFecharPerfil() {
    pendentePerfil = null;
    if (!atual) return;
    redesenharIntegrantes();
    if (!$('int-conteudo').hidden) $('int-perfil').focus();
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
      redesenharIntegrantes();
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
  // ---- Cartão 30, parte 4: Permissões por integrante (administrador) ----
  const NOTA_INT_SO_ADMIN = 'Só o administrador tem';
  let integranteSel = null; // id do usuário aberto no detalhe
  let assinaturaLista = null;
  let assinaturaDetalhe = null; // dados gravados desenhados no detalhe (preserva marcas não salvas)
  let pendentePerfil = null; // {id, perfil} no diálogo de confirmação
  let confirmandoPerfil = false; // a própria confirmação está gravando
  let idDetalhe = null; // usuário desenhado no detalhe
  let marcasDesenhadas = []; // marcas do gravado no último desenho
  let perfilDesenhado = null;
  const textoSemResultado = (busca) =>
    busca.trim() === ''
      ? 'Nenhum usuário encontrado.'
      : `Nenhum usuário encontrado para '${busca.trim()}'.`;
  function limparIntegrantes() {
    integranteSel = null;
    assinaturaLista = null;
    assinaturaDetalhe = null;
    $('int-lista').replaceChildren();
    $('int-conteudo').hidden = true;
    $('int-placeholder').hidden = false;
    $('int-busca').value = '';
    $('int-filtro').value = '';
    $('int-status').textContent = '';
    $('int-vazio').hidden = true;
  }
  // Força o redesenho com o que está gravado (marcas e seletor não salvos saem).
  function redesenharIntegrantes() {
    assinaturaLista = null;
    assinaturaDetalhe = null;
    renderPerfil();
  }
  function itemDeIntegrante(u, usuarioLogado) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const selecionado = u.id === integranteSel;
    b.type = 'button';
    b.className = 'integrantes__item';
    b.id = `int-user-${u.id}`;
    b.dataset.integrante = String(u.id);
    b.dataset.integranteUsuario = u.usuario;
    b.setAttribute('aria-pressed', String(selecionado));
    if (selecionado) b.setAttribute('aria-current', 'true');
    const texto = document.createElement('span');
    texto.className = 'integrantes__item-texto';
    const nome = document.createElement('strong');
    nome.textContent = u.nome;
    const detalhe = document.createElement('small');
    detalhe.textContent = `${u.usuario} · ${ROTULOS_PERFIL[u.perfil] ?? u.perfil}${u.id === usuarioLogado.id ? ' · você' : ''}`;
    texto.append(nome, detalhe);
    const situacao = document.createElement('span');
    situacao.className = `selo ${u.ativo ? 'selo--sucesso' : 'selo--neutro'}`;
    situacao.textContent = u.ativo ? 'Ativo' : 'Inativo';
    b.append(texto, situacao);
    li.append(b);
    return li;
  }
  function renderIntegrantes() {
    const { usuario, acesso } = atual;
    const busca = $('int-busca').value;
    const itens = filtrarUsuarios(
      [...acesso.usuarios].sort((a, b) => a.id - b.id),
      { busca, perfil: $('int-filtro').value },
    );
    if (
      integranteSel !== null &&
      !acesso.usuarios.some((u) => u.id === integranteSel)
    )
      integranteSel = null;
    const status =
      itens.length === 0
        ? textoSemResultado(busca)
        : `${itens.length} ${itens.length === 1 ? 'usuário' : 'usuários'} na lista.`;
    if ($('int-status').textContent !== status)
      $('int-status').textContent = status;
    $('int-vazio').hidden = itens.length !== 0;
    const assinatura = JSON.stringify([
      integranteSel,
      usuario.id,
      itens.map((u) => [u.id, u.nome, u.usuario, u.perfil, u.ativo]),
    ]);
    if (assinatura !== assinaturaLista) {
      assinaturaLista = assinatura;
      const foco = document.activeElement;
      const focoId = foco?.closest?.('#int-lista')
        ? foco.dataset.integrante
        : undefined;
      $('int-lista').replaceChildren(
        ...itens.map((u) => itemDeIntegrante(u, usuario)),
      );
      if (focoId !== undefined)
        $('int-lista').querySelector(`[data-integrante="${focoId}"]`)?.focus();
    }
    renderDetalheIntegrante();
  }
  // Etiqueta "personalizada" em cada permissão que difere do padrão do perfil (com as marcas de agora).
  function atualizarMarcasIntegrante() {
    const alvoAdmin =
      $('int-permissoes').dataset.perfilAlvo === 'administrador';
    const padrao = JSON.parse($('int-permissoes').dataset.padrao || '[]');
    for (const p of PERMISSOES) {
      const caixa = $(`int-perm-${p}`);
      const personalizada =
        !alvoAdmin &&
        PERMISSOES_CONFIGURAVEIS.includes(p) &&
        caixa.checked !== padrao.includes(p);
      $(`int-perm-${p}-tag`).hidden = !personalizada;
      const ids = [];
      if (personalizada) ids.push(`int-perm-${p}-tag`);
      if ($(`int-perm-${p}-nota`).textContent !== '')
        ids.push(`int-perm-${p}-nota`);
      if (ids.length) caixa.setAttribute('aria-describedby', ids.join(' '));
      else caixa.removeAttribute('aria-describedby');
    }
  }
  function renderDetalheIntegrante() {
    const { usuario, acesso } = atual;
    const alvo =
      integranteSel === null
        ? undefined
        : acesso.usuarios.find((u) => u.id === integranteSel);
    $('int-placeholder').hidden = Boolean(alvo);
    $('int-conteudo').hidden = !alvo;
    if (!alvo) {
      assinaturaDetalhe = null;
      return;
    }
    const padrao = permissoesDoPerfil(alvo.perfil, acesso.permissoes);
    const assinatura = JSON.stringify([
      alvo.id,
      alvo.nome,
      alvo.usuario,
      alvo.perfil,
      alvo.ativo,
      alvo.permissoesIndividuais ?? null,
      padrao,
      alvo.id === usuario.id,
    ]);
    if (assinatura === assinaturaDetalhe) return;
    // Mesmo usuário que mudou em outra aba: o gravado vale; o que estava marcado e não foi salvo se perde, com aviso.
    const mesmoUsuario = assinaturaDetalhe !== null && idDetalhe === alvo.id;
    const marcasAntes = mesmoUsuario ? marcadasIntegrante() : null;
    const perfilAntes = mesmoUsuario ? $('int-perfil').value : null;
    const dialogoAberto =
      mesmoUsuario &&
      !confirmandoPerfil &&
      pendentePerfil?.id === alvo.id &&
      $('perfil-dialog').open;
    const eraAdmin = $('int-permissoes').dataset.perfilAlvo === 'administrador';
    assinaturaDetalhe = assinatura;
    const admin = alvo.perfil === 'administrador';
    const proprio = alvo.id === usuario.id;
    $('int-nome').textContent = alvo.nome;
    $('int-usuario').textContent =
      `Usuário: ${alvo.usuario}${proprio ? ' (você)' : ''}`;
    $('int-situacao').className =
      `selo ${alvo.ativo ? 'selo--sucesso' : 'selo--neutro'}`;
    $('int-situacao').textContent = alvo.ativo ? 'Ativo' : 'Inativo';
    $('int-perfil').value = alvo.perfil;
    $('int-perfil').dataset.perfilDe = String(alvo.id);
    $('int-alternar').dataset.alternarAtivo = String(alvo.id);
    $('int-alternar').textContent = alvo.ativo ? 'Desativar' : 'Ativar';
    $('int-redefinir').dataset.redefinirSenha = String(alvo.id);
    $('int-redefinir').hidden = proprio;
    // Efetivas como se estivesse ativo: a situação não muda o que está marcado.
    const efetivas = admin
      ? [...PERMISSOES]
      : permissoesDoUsuario({ ...alvo, ativo: true }, acesso.permissoes);
    for (const p of PERMISSOES) {
      const caixa = $(`int-perm-${p}`);
      caixa.checked = efetivas.includes(p);
      caixa.disabled = admin || p === 'gerenciar_usuarios';
      $(`int-perm-${p}-nota`).textContent =
        p === 'gerenciar_usuarios' ? NOTA_INT_SO_ADMIN : '';
    }
    $('int-nota-fixa').hidden = !admin;
    $('int-permissoes').dataset.perfilAlvo = alvo.perfil;
    $('int-permissoes').dataset.padrao = JSON.stringify(padrao);
    $('int-voltar').hidden = !permissoesPersonalizadas(alvo, acesso.permissoes)
      .personalizado;
    $('int-salvar').hidden = admin;
    atualizarMarcasIntegrante();
    const marcasAgora = marcadasIntegrante();
    const sujo =
      mesmoUsuario &&
      !eraAdmin &&
      ((JSON.stringify(marcasAntes) !== JSON.stringify(marcasDesenhadas) &&
        JSON.stringify(marcasAntes) !== JSON.stringify(marcasAgora)) ||
        (perfilAntes !== perfilDesenhado && perfilAntes !== alvo.perfil));
    if (sujo || dialogoAberto) {
      if (dialogoAberto) $('perfil-dialog').close();
      $('int-aviso').textContent =
        `Os dados de ${alvo.nome} mudaram em outra aba; suas alterações não salvas foram descartadas.`;
    }
    idDetalhe = alvo.id;
    marcasDesenhadas = marcasAgora;
    perfilDesenhado = alvo.perfil;
  }
  const marcadasIntegrante = () =>
    [
      ...$('int-permissoes').querySelectorAll(
        'input[name="int-permissao"]:checked',
      ),
    ].map((c) => c.value);
  function selecionarIntegrante(id) {
    integranteSel = id;
    assinaturaLista = null;
    assinaturaDetalhe = null;
    $('int-aviso').textContent = '';
    renderIntegrantes();
    $('int-lista').querySelector(`[data-integrante="${id}"]`)?.focus();
  }
  function limparBuscaIntegrantes() {
    $('int-busca').value = '';
    $('int-filtro').value = '';
    renderIntegrantes();
    $('int-busca').focus();
  }
  // Grava as marcas do integrante aberto. As marcas são lidas antes de exigir(), que redesenha a aba.
  function salvarIntegrante() {
    const id = integranteSel;
    const marcadas = marcadasIntegrante();
    $('int-aviso').textContent = '';
    gravarPermissoesDoIntegrante(id, (alvo, acesso) =>
      aplicarPermissoesIndividuais(alvo, marcadas, acesso.permissoes),
    );
  }
  function voltarAoPadraoDoIntegrante() {
    gravarPermissoesDoIntegrante(
      integranteSel,
      (alvo, acesso) =>
        aplicarPermissoesIndividuais(
          alvo,
          permissoesDoPerfil(alvo.perfil, acesso.permissoes),
          acesso.permissoes,
        ),
      'Permissões do integrante voltaram ao padrão do perfil.',
    );
  }
  function gravarPermissoesDoIntegrante(
    id,
    calcular,
    mensagem = 'Permissões atualizadas.',
  ) {
    if (!exigir('gerenciar_usuarios')) return;
    const acesso = acessoAtual();
    if (!acesso) return;
    const alvo = acesso.usuarios.find((u) => u.id === id);
    if (!alvo) {
      notify(validarAlteracaoUsuario([], id, {}).erro, 'erro');
      redesenharIntegrantes();
      return;
    }
    const r = calcular(alvo, acesso);
    if (!r.ok) {
      notify(r.erro, 'erro');
      return;
    }
    acesso.usuarios = acesso.usuarios.map((u) => (u.id === id ? r.usuario : u));
    salvarAcesso(acesso, mensagem);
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
  // ---- Cartão 30, parte 2: Solicitar acesso e Minhas solicitações (gestor) ----
  const CAMPOS_SOLICITACAO = {
    nome: 'sol-nome',
    usuario: 'sol-usuario',
    motivo: 'sol-motivo',
  };
  const ERROS_SOLICITACAO = [
    'sol-nome-erro',
    'sol-usuario-erro',
    'sol-motivo-erro',
    'sol-nivel-erro',
    'sol-permissoes-erro',
  ];
  const NOTA_SEM_PERMISSAO = 'Indisponível — você não tem esta permissão';
  const NOTA_NUNCA_PEDIDA = 'Indisponível — nunca pode ser pedida';
  const DICA_PERMISSOES = {
    '': 'Escolha o nível de acesso para ver as permissões.',
    igual_ao_meu: 'Todas as suas permissões. Esta lista é só para conferir.',
    gestor_personalizado: 'Marque as suas permissões que a pessoa vai receber.',
    funcionario:
      'O padrão do Operador, limitado às suas permissões. Esta lista é só para conferir.',
  };
  const ROTULOS_SITUACAO = {
    pendente: 'Pendente',
    aprovado: 'Aprovado',
    ajustado: 'Ajustado',
    recusado: 'Recusado',
  };
  // Marcas do nível "Gestor personalizado", guardadas ao trocar de nível.
  let marcasPersonalizadas = new Set();
  const nivelEscolhido = () =>
    document.querySelector('input[name="sol-nivel"]:checked')?.value ?? '';
  const caixasSolicitacao = () => [
    ...document.querySelectorAll('input[name="sol-permissao"]'),
  ];
  const rotuloEmMinusculas = (p) => {
    const r = ROTULOS_PERMISSAO[p];
    return r.charAt(0).toLowerCase() + r.slice(1);
  };
  const listaDePermissoes = (lista) =>
    lista.length ? lista.map(rotuloEmMinusculas).join(', ') : 'só consulta';
  // Permissões que o gestor pode pedir (as dele, sem gerenciar_usuarios).
  const permissoesPedidaveis = ({ usuario, acesso }) =>
    permissoesDoUsuario(usuario, acesso.permissoes).filter(
      (p) => p !== 'gerenciar_usuarios',
    );
  // Mostra a lista de permissões conforme o nível; só o personalizado é marcável.
  function renderPermissoesSolicitacao() {
    const nivel = nivelEscolhido();
    const doGestor = permissoesPedidaveis(atual);
    marcasPersonalizadas = new Set(
      [...marcasPersonalizadas].filter((p) => doGestor.includes(p)),
    );
    const fixas = nivel
      ? permissoesDoNivel(nivel, atual.usuario, {
          permissoes: atual.acesso.permissoes,
          escolhidas: [...marcasPersonalizadas],
        })
      : { ok: false };
    $('sol-permissoes-dica').textContent = DICA_PERMISSOES[nivel] ?? '';
    for (const caixa of caixasSolicitacao()) {
      const p = caixa.value;
      const item = caixa.closest('li');
      const nunca = p === 'gerenciar_usuarios';
      const tem = !nunca && doGestor.includes(p);
      const nota = $(`sol-perm-${p}-nota`);
      item.classList.toggle('solicitacao__permissao--indisponivel', !tem);
      nota.textContent = nunca
        ? NOTA_NUNCA_PEDIDA
        : tem
          ? ''
          : NOTA_SEM_PERMISSAO;
      if (!tem) {
        caixa.checked = false;
        caixa.disabled = true;
      } else if (nivel === 'gestor_personalizado') {
        caixa.disabled = false;
        caixa.checked = marcasPersonalizadas.has(p);
      } else {
        caixa.disabled = true;
        caixa.checked =
          nivel !== '' && fixas.ok && fixas.permissoes.includes(p);
      }
    }
  }
  // Resumo ao vivo da frase que o administrador vai ler.
  function renderResumoSolicitacao() {
    const nivel = nivelEscolhido();
    let texto = 'Escolha o nível de acesso para ver o resumo do pedido.';
    if (nivel) {
      const marcadas =
        nivel === 'gestor_personalizado'
          ? caixasSolicitacao()
              .filter((c) => c.checked && !c.disabled)
              .map((c) => c.value)
          : undefined;
      const n = permissoesDoNivel(nivel, atual.usuario, {
        permissoes: atual.acesso.permissoes,
        escolhidas: marcadas,
      });
      texto = n.ok
        ? resumoSolicitacao(atual.usuario.nome, {
            nome: $('sol-nome').value.trim() || 'a pessoa',
            nivel,
            permissoes: n.permissoes,
          })
        : 'Marque pelo menos uma permissão para ver o resumo do pedido.';
    }
    if ($('sol-resumo').textContent !== texto)
      $('sol-resumo').textContent = texto;
  }
  function renderSolicitar() {
    renderPermissoesSolicitacao();
    renderResumoSolicitacao();
  }
  function limparErrosSolicitacao() {
    limparErros(ERROS_SOLICITACAO, Object.values(CAMPOS_SOLICITACAO));
    $('sol-niveis').removeAttribute('aria-invalid');
    for (const c of caixasSolicitacao()) c.removeAttribute('aria-invalid');
  }
  // Erro da regra no próprio campo, com foco nele.
  function mostrarErroSolicitacao({ campo, erro }) {
    if (CAMPOS_SOLICITACAO[campo]) {
      marcarInvalido(
        `${CAMPOS_SOLICITACAO[campo]}-erro`,
        erro,
        CAMPOS_SOLICITACAO[campo],
      );
    } else if (campo === 'nivel') {
      mostrarErro('sol-nivel-erro', erro);
      $('sol-niveis').setAttribute('aria-invalid', 'true');
      $('sol-nivel-igual_ao_meu').focus();
    } else if (campo === 'permissoes') {
      mostrarErro('sol-permissoes-erro', erro);
      const alvo =
        caixasSolicitacao().find((c) => !c.disabled) ?? $('sol-permissoes');
      alvo.setAttribute('aria-invalid', 'true');
      alvo.focus();
    } else {
      notify(erro, 'erro');
    }
  }
  // Confere o gestor na hora do envio, com o acesso relido do armazenamento.
  function enviarSolicitacao() {
    limparErrosSolicitacao();
    const s = sessaoOuEncerrar();
    if (!s) return;
    atual = s;
    if (s.usuario.trocarSenha === true) {
      notify(AVISO_TROCAR_SENHA, 'erro');
      return;
    }
    const acesso = acessoAtual();
    if (!acesso) return;
    const gestor = acesso.usuarios.find((u) => u.id === s.usuario.id);
    const nivel = nivelEscolhido();
    const v = validarSolicitacao(
      {
        nome: $('sol-nome').value,
        usuario: $('sol-usuario').value,
        motivo: $('sol-motivo').value,
        nivel,
        // Lê as caixas marcadas no DOM: a regra recusa o que o gestor não tem.
        permissoes:
          nivel === 'gestor_personalizado'
            ? caixasSolicitacao()
                .filter((c) => c.checked)
                .map((c) => c.value)
            : undefined,
      },
      {
        gestor,
        usuarios: acesso.usuarios,
        solicitacoes: acesso.solicitacoes,
        permissoes: acesso.permissoes,
      },
    );
    if (!v.ok) {
      mostrarErroSolicitacao(v);
      return;
    }
    const id = acesso.proximoIdSolicitacao;
    acesso.solicitacoes.push({
      id,
      ...v.solicitacao,
      criadaEm: new Date().toISOString(),
    });
    acesso.proximoIdSolicitacao = id + 1;
    if (!salvarAcesso(acesso, 'Pedido enviado ao administrador.')) return;
    $('sol-form').reset();
    marcasPersonalizadas = new Set();
    if (atual) renderPerfil();
    $('sol-nome').focus();
  }
  function linhaDeSolicitacao(rotulo, valor) {
    const linha = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = rotulo;
    const dd = document.createElement('dd');
    dd.textContent = valor;
    linha.append(dt, dd);
    return linha;
  }
  function itemDeSolicitacao(x) {
    const item = document.createElement('li');
    item.className = 'solicitacao__item';
    item.dataset.solicitacaoId = String(x.id);
    const topo = document.createElement('div');
    topo.className = 'solicitacao__topo';
    const nome = document.createElement('strong');
    nome.textContent = x.nome;
    const selo = document.createElement('span');
    selo.className = `selo selo--${x.situacao}`;
    selo.dataset.situacao = x.situacao;
    selo.textContent = ROTULOS_SITUACAO[x.situacao] ?? x.situacao;
    topo.append(nome, selo);
    const lista = document.createElement('dl');
    lista.className = 'solicitacao__detalhes';
    lista.append(
      linhaDeSolicitacao('Usuário', x.usuario),
      linhaDeSolicitacao('Nível', ROTULOS_NIVEL[x.nivel] ?? x.nivel),
      linhaDeSolicitacao('Permissões pedidas', listaDePermissoes(x.permissoes)),
      linhaDeSolicitacao('Motivo', x.motivo),
      linhaDeSolicitacao(
        'Enviado em',
        new Date(x.criadaEm).toLocaleString('pt-BR'),
      ),
    );
    if (x.situacao === 'aprovado' || x.situacao === 'ajustado')
      lista.append(
        linhaDeSolicitacao(
          'Permissões concedidas',
          listaDePermissoes(x.concedidas),
        ),
      );
    if (x.situacao === 'recusado')
      lista.append(linhaDeSolicitacao('Motivo da recusa', x.motivoRecusa));
    item.append(topo, lista);
    return item;
  }
  // Pedidos do próprio gestor, do mais recente ao mais antigo (nada de innerHTML).
  function renderMinhasSolicitacoes() {
    const { usuario, acesso } = atual;
    const meus = acesso.solicitacoes
      .filter((x) => x.gestorId === usuario.id)
      .sort((a, b) => b.id - a.id);
    $('minhas-solicitacoes').hidden = meus.length === 0;
    $('minhas-solicitacoes-vazio').hidden = meus.length > 0;
    $('minhas-solicitacoes').replaceChildren(...meus.map(itemDeSolicitacao));
  }
  function aoMudarSolicitacao(e) {
    const alvo = e.target;
    if (alvo.name === 'sol-nivel') {
      $('sol-nivel-erro').hidden = true;
      $('sol-niveis').removeAttribute('aria-invalid');
    } else if (alvo.name === 'sol-permissao') {
      if (alvo.checked) marcasPersonalizadas.add(alvo.value);
      else marcasPersonalizadas.delete(alvo.value);
      $('sol-permissoes-erro').hidden = true;
      for (const c of caixasSolicitacao()) c.removeAttribute('aria-invalid');
    } else if (Object.values(CAMPOS_SOLICITACAO).includes(alvo.id)) {
      $(`${alvo.id}-erro`).hidden = true;
      alvo.removeAttribute('aria-invalid');
    }
    renderSolicitar();
  }
  // ---- Cartão 30, parte 3: Liberação de acesso (administrador) ----
  const ULTIMAS_DECISOES = 5; // quantas decisões a aba mostra (apresentação)
  const NOTA_NAO_PEDIDA = 'Indisponível — não foi pedida';
  const NOTA_GESTOR_SEM_PERMISSAO =
    'Indisponível — o gestor não tem esta permissão';
  const NOTA_NUNCA_CONCEDIDA =
    'Indisponível — nunca pode ser concedida por pedido';
  const PEDIDO_JA_DECIDIDO = 'Este pedido já foi decidido.';
  const PERMISSOES_MUDARAM =
    'As permissões do gestor mudaram. Confira o que será concedido e confirme de novo.';
  const DECISOES = {
    aprovar: { titulo: 'Aprovar pedido', botao: 'Aprovar pedido' },
    ajustar: { titulo: 'Ajustar e aprovar', botao: 'Ajustar e aprovar' },
    recusar: { titulo: 'Recusar pedido', botao: 'Recusar pedido' },
  };
  const ERROS_DECISAO = [
    'decisao-permissoes-erro',
    'decisao-senha-erro',
    'decisao-motivo-erro',
  ];
  let decisaoEmCurso = null; // { id, acao, esperadas } do pedido no diálogo
  let assinaturaLiberacao = null; // evita refazer a fila (e perder o foco) sem mudança
  const caixasDecisao = () => [
    ...document.querySelectorAll('input[name="decisao-permissao"]'),
  ];
  const quando = (iso) => new Date(iso).toLocaleString('pt-BR');
  const nomeDoUsuario = (acesso, id) =>
    acesso.usuarios.find((u) => u.id === id)?.nome ?? 'usuário removido';
  const mesmaLista = (a, b) =>
    a.length === b.length && a.every((p) => b.includes(p));
  // Contexto que decidirSolicitacao pede, sempre montado do acesso recém-lido.
  function contextoDaDecisao(acesso, pedido) {
    return {
      admin: atual.usuario,
      gestor: acesso.usuarios.find((u) => u.id === pedido.gestorId) ?? null,
      usuarios: acesso.usuarios,
      permissoes: acesso.permissoes,
    };
  }
  function itemDaFila(x, acesso) {
    const item = document.createElement('li');
    item.className = 'solicitacao__item';
    item.dataset.solicitacaoId = String(x.id);
    const topo = document.createElement('div');
    topo.className = 'solicitacao__topo';
    const nome = document.createElement('strong');
    nome.textContent = x.nome;
    const selo = document.createElement('span');
    selo.className = 'selo selo--pendente';
    selo.textContent = ROTULOS_SITUACAO.pendente;
    topo.append(nome, selo);
    const lista = document.createElement('dl');
    lista.className = 'solicitacao__detalhes';
    lista.append(
      linhaDeSolicitacao('Usuário', x.usuario),
      linhaDeSolicitacao('Pedido por', nomeDoUsuario(acesso, x.gestorId)),
      linhaDeSolicitacao('Nível', ROTULOS_NIVEL[x.nivel] ?? x.nivel),
      linhaDeSolicitacao('Permissões pedidas', listaDePermissoes(x.permissoes)),
      linhaDeSolicitacao('Motivo', x.motivo),
      linhaDeSolicitacao('Enviado em', quando(x.criadaEm)),
    );
    const acoes = document.createElement('div');
    acoes.className = 'solicitacao__acoes';
    for (const [acao, rotulo, classe] of [
      ['aprovar', 'Aprovar', 'botao--primario'],
      ['ajustar', 'Ajustar e aprovar', 'botao--fantasma'],
      ['recusar', 'Recusar', 'botao--fantasma'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `botao ${classe} botao--compacto`;
      b.dataset.liberacaoAcao = acao;
      b.textContent = rotulo;
      b.setAttribute('aria-label', `${rotulo} o pedido de ${x.nome}`);
      acoes.append(b);
    }
    item.append(topo, lista, acoes);
    return item;
  }
  function itemDeDecisao(x, acesso) {
    const item = document.createElement('li');
    item.className = 'liberacao__decisao';
    item.dataset.solicitacaoId = String(x.id);
    const nome = document.createElement('strong');
    nome.textContent = x.nome;
    const selo = document.createElement('span');
    selo.className = `selo selo--${x.situacao}`;
    selo.dataset.situacao = x.situacao;
    selo.textContent = ROTULOS_SITUACAO[x.situacao] ?? x.situacao;
    const info = document.createElement('span');
    info.className = 'liberacao__decisao-info';
    const detalhe =
      x.situacao === 'recusado'
        ? `Motivo: ${x.motivoRecusa}`
        : `Concedidas: ${listaDePermissoes(x.concedidas)}`;
    info.textContent = `Por ${nomeDoUsuario(acesso, x.decididaPor)} em ${quando(x.decididaEm)}. ${detalhe}.`;
    item.append(nome, selo, info);
    return item;
  }
  // Fila (mais antigos primeiro) e últimas decisões (mais recentes primeiro).
  function renderLiberacao() {
    const { acesso } = atual;
    const pendentes = acesso.solicitacoes
      .filter((x) => x.situacao === 'pendente')
      .sort((a, b) => a.id - b.id);
    const decididas = acesso.solicitacoes
      .filter((x) => x.situacao !== 'pendente')
      .sort((a, b) => b.decididaEm.localeCompare(a.decididaEm) || b.id - a.id)
      .slice(0, ULTIMAS_DECISOES);
    const assinatura = JSON.stringify([
      pendentes,
      decididas,
      acesso.usuarios.map((u) => [u.id, u.nome]),
    ]);
    if (assinatura === assinaturaLiberacao) return;
    assinaturaLiberacao = assinatura;
    $('lib-fila').hidden = pendentes.length === 0;
    $('lib-vazio').hidden = pendentes.length > 0;
    // O redesenho recria os botões: o foco volta ao mesmo pedido e ação ou, se o
    // pedido sumiu, ao primeiro botão da fila (ou ao título da aba).
    const foco = document.activeElement;
    const tinhaFoco =
      $('lib-fila').contains(foco) && foco.dataset.liberacaoAcao;
    const focoId = foco.closest?.('[data-solicitacao-id]')?.dataset
      .solicitacaoId;
    const focoAcao = foco.dataset?.liberacaoAcao;
    $('lib-fila').replaceChildren(
      ...pendentes.map((x) => itemDaFila(x, acesso)),
    );
    if (tinhaFoco)
      (
        $('lib-fila').querySelector(
          `[data-solicitacao-id="${focoId}"] [data-liberacao-acao="${focoAcao}"]`,
        ) ??
        $('lib-fila').querySelector('[data-liberacao-acao]') ??
        $('lib-titulo')
      ).focus();
    $('lib-ultimas-bloco').hidden = decididas.length === 0;
    $('lib-ultimas').replaceChildren(
      ...decididas.map((x) => itemDeDecisao(x, acesso)),
    );
  }
  function limparErrosDecisao() {
    limparErros(ERROS_DECISAO, ['decisao-senha', 'decisao-confirmacao']);
    $('decisao-motivo').removeAttribute('aria-invalid');
    for (const c of caixasDecisao()) c.removeAttribute('aria-invalid');
  }
  // Lista de permissões do diálogo: só as pedidas que o gestor ainda tem se
  // marcam; as outras ficam indisponíveis, cada uma com o seu motivo.
  function desenharPermissoesDecisao(pedido, teto, acao, marcadas) {
    const pedidas = pedido.permissoes;
    for (const caixa of caixasDecisao()) {
      const p = caixa.value;
      const nota = $(`decisao-perm-${p}-nota`);
      const item = caixa.closest('li');
      const livre = teto.includes(p);
      nota.textContent = livre
        ? ''
        : p === 'gerenciar_usuarios'
          ? NOTA_NUNCA_CONCEDIDA
          : pedidas.includes(p)
            ? NOTA_GESTOR_SEM_PERMISSAO
            : NOTA_NAO_PEDIDA;
      item.classList.toggle('solicitacao__permissao--indisponivel', !livre);
      caixa.checked = livre && (!marcadas || marcadas.includes(p));
      caixa.disabled = !livre || acao === 'aprovar';
    }
    const perdidas = pedidas.filter((p) => !teto.includes(p));
    $('decisao-aviso').hidden = perdidas.length === 0;
    $('decisao-aviso').textContent = perdidas.length
      ? `O gestor perdeu permissões desde o pedido (${listaDePermissoes(perdidas)}). O pedido ficará como Ajustado, sem elas.`
      : '';
    $('decisao-permissoes-dica').textContent =
      acao === 'aprovar'
        ? 'Estas serão as permissões da pessoa. Para retirar alguma, use Ajustar e aprovar.'
        : 'Desmarque o que não quer conceder. Só é possível retirar permissões do pedido.';
  }
  function abrirDecisao(id, acao) {
    if (!exigir('gerenciar_usuarios')) return;
    const { acesso } = atual;
    const pedido = acesso.solicitacoes.find((x) => x.id === id);
    if (!pedido || pedido.situacao !== 'pendente') {
      notify(PEDIDO_JA_DECIDIDO, 'erro');
      return;
    }
    const previa =
      acao === 'recusar'
        ? { ok: true, permissoes: [] }
        : decidirSolicitacao(
            pedido,
            { acao: 'aprovar' },
            contextoDaDecisao(acesso, pedido),
          );
    if (!previa.ok) {
      notify(previa.erro, 'erro');
      return;
    }
    limparErrosDecisao();
    $('decisao-form').reset();
    decisaoEmCurso = { id, acao, esperadas: previa.permissoes };
    $('decisao-titulo').textContent = DECISOES[acao].titulo;
    $('decisao-confirmar').textContent = DECISOES[acao].botao;
    $('decisao-resumo').textContent = resumoSolicitacao(
      nomeDoUsuario(acesso, pedido.gestorId),
      pedido,
    );
    const concede = acao !== 'recusar';
    $('decisao-bloco-permissoes').hidden = !concede;
    $('decisao-bloco-senha').hidden = !concede;
    $('decisao-bloco-motivo').hidden = concede;
    $('decisao-aviso').hidden = true;
    if (concede) desenharPermissoesDecisao(pedido, previa.permissoes, acao);
    $('decisao-dialog').showModal();
    if (!concede) $('decisao-motivo').focus();
    else if (acao === 'aprovar') $('decisao-senha').focus();
    else
      (
        caixasDecisao().find((c) => !c.disabled) ?? $('decisao-permissoes')
      ).focus();
  }
  // Erro de campo fica no campo; o que mudou no acesso fecha o diálogo e avisa.
  function mostrarErroDecisao({ campo, erro }, pedido, acesso) {
    if (campo === 'motivo') {
      marcarInvalido('decisao-motivo-erro', erro, 'decisao-motivo');
    } else if (campo === 'permissoes') {
      // Refaz a lista com o que o gestor tem agora, mantendo as marcas possíveis.
      const previa = decidirSolicitacao(
        pedido,
        { acao: 'aprovar' },
        contextoDaDecisao(acesso, pedido),
      );
      if (previa.ok)
        desenharPermissoesDecisao(
          pedido,
          previa.permissoes,
          decisaoEmCurso.acao,
          caixasDecisao()
            .filter((c) => c.checked)
            .map((c) => c.value),
        );
      mostrarErro('decisao-permissoes-erro', erro);
      const alvo =
        caixasDecisao().find((c) => !c.disabled) ?? $('decisao-permissoes');
      alvo.setAttribute('aria-invalid', 'true');
      alvo.focus();
    } else {
      $('decisao-dialog').close();
      renderPerfil();
      notify(erro, 'erro');
    }
  }
  async function decidirPedido() {
    limparErrosDecisao();
    if (!decisaoEmCurso) return;
    if (!exigirOuFechar('gerenciar_usuarios', 'decisao-dialog')) return;
    const { id, acao } = decisaoEmCurso;
    const fechadores = [
      ...$('decisao-dialog').querySelectorAll('[data-close]'),
    ];
    for (const b of fechadores) b.disabled = true;
    try {
      await decidirPedidoComTrava(id, acao);
    } finally {
      for (const b of fechadores) b.disabled = false;
    }
  }
  async function decidirPedidoComTrava(id, acao) {
    const decisao =
      acao === 'recusar'
        ? { acao, motivo: $('decisao-motivo').value }
        : {
            acao,
            permissoes: caixasDecisao()
              .filter((c) => c.checked)
              .map((c) => c.value),
          };
    const avaliar = () => {
      const acesso = acessoAtual();
      if (!acesso) return null;
      const pedido = acesso.solicitacoes.find((x) => x.id === id);
      if (!pedido) {
        $('decisao-dialog').close();
        notify(PEDIDO_JA_DECIDIDO, 'erro');
        return null;
      }
      // O que o gestor pode conceder hoje mudou desde que o diálogo abriu: o
      // administrador confirma de novo o que está vendo (Aprovar e Ajustar).
      if (acao !== 'recusar') {
        const previa = decidirSolicitacao(
          pedido,
          { acao: 'aprovar' },
          contextoDaDecisao(acesso, pedido),
        );
        if (
          previa.ok &&
          !mesmaLista(previa.permissoes, decisaoEmCurso.esperadas)
        ) {
          decisaoEmCurso.esperadas = previa.permissoes;
          desenharPermissoesDecisao(
            pedido,
            previa.permissoes,
            acao,
            acao === 'ajustar' ? decisao.permissoes : undefined,
          );
          mostrarErro('decisao-permissoes-erro', PERMISSOES_MUDARAM);
          $('decisao-permissoes').focus();
          return null;
        }
      }
      const r = decidirSolicitacao(
        pedido,
        decisao,
        contextoDaDecisao(acesso, pedido),
      );
      if (!r.ok) {
        mostrarErroDecisao(r, pedido, acesso);
        return null;
      }
      return { acesso, pedido, r };
    };
    if (!avaliar()) return;
    let cred = null;
    if (acao !== 'recusar') {
      const senha = $('decisao-senha').value;
      const v = validarSenha(senha, $('decisao-confirmacao').value);
      if (!v.ok) {
        marcarInvalido(
          'decisao-senha-erro',
          v.erro,
          v.campo === 'senha' ? 'decisao-senha' : 'decisao-confirmacao',
        );
        return;
      }
      try {
        cred = await novaCredencial(senha);
      } catch {}
      // O diálogo pode ter sido fechado (ou trocado de pedido) durante o cálculo.
      if (!$('decisao-dialog').open || decisaoEmCurso?.id !== id) return;
      // Outra aba pode ter mudado o acesso durante o cálculo do hash.
      if (!exigirOuFechar('gerenciar_usuarios', 'decisao-dialog')) return;
    }
    // Reavalia com o acesso relido: pedido ainda pendente, gestor ativo e com as
    // permissões de agora, usuário ainda inexistente.
    const dados = avaliar();
    if (!dados) return;
    const { acesso, pedido, r } = dados;
    if (acao !== 'recusar' && !cred) {
      notify(FALHA_GRAVAR_ACESSO, 'erro');
      return;
    }
    acesso.solicitacoes = acesso.solicitacoes.map((x) =>
      x.id === id
        ? solicitacaoDecidida(
            pedido,
            r,
            atual.usuario.id,
            new Date().toISOString(),
          )
        : x,
    );
    if (acao !== 'recusar') {
      const novo = usuarioDaSolicitacao(pedido, r, acesso.permissoes);
      acesso.usuarios.push({
        id: acesso.proximoIdUsuario,
        ...novo,
        ...cred,
      });
      acesso.proximoIdUsuario += 1;
    }
    const mensagem =
      r.situacao === 'recusado'
        ? `Pedido de ${pedido.nome} recusado.`
        : `Pedido ${r.situacao === 'ajustado' ? 'ajustado e aprovado' : 'aprovado'}: usuário ${pedido.usuario} criado.`;
    if (!salvarAcesso(acesso, mensagem)) return;
    $('decisao-dialog').close();
  }
  // Ao fechar (Esc, Cancelar, Fechar ou depois de decidir): limpa e devolve o foco.
  function aoFecharDecisao() {
    const d = decisaoEmCurso;
    decisaoEmCurso = null;
    $('decisao-form').reset();
    limparErrosDecisao();
    if (!d || $('layout').hidden) return;
    const botao = $('lib-fila').querySelector(
      `[data-solicitacao-id="${d.id}"] [data-liberacao-acao="${d.acao}"]`,
    );
    (
      botao ??
      $('lib-fila').querySelector('[data-liberacao-acao]') ??
      $('lib-titulo')
    ).focus();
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
    $('int-busca').addEventListener(
      'input',
      () => atual && renderIntegrantes(),
    );
    $('int-filtro').addEventListener(
      'change',
      () => atual && renderIntegrantes(),
    );
    $('int-limpar').addEventListener('click', limparBuscaIntegrantes);
    $('int-lista').addEventListener('click', (e) => {
      const b = e.target.closest('[data-integrante]');
      if (b) selecionarIntegrante(Number(b.dataset.integrante));
    });
    $('int-detalhe').addEventListener('change', (e) => {
      const select = e.target.closest('[data-perfil-de]');
      if (select) mudarPerfil(select);
      else if (e.target.name === 'int-permissao') {
        $('int-aviso').textContent = '';
        atualizarMarcasIntegrante();
      }
    });
    $('int-detalhe').addEventListener('click', (e) => {
      const ativo = e.target.closest('[data-alternar-ativo]');
      const redef = e.target.closest('[data-redefinir-senha]');
      if (ativo) alternarAtivo(Number(ativo.dataset.alternarAtivo));
      if (redef) abrirRedefinirSenha(Number(redef.dataset.redefinirSenha));
    });
    $('int-salvar').addEventListener('click', salvarIntegrante);
    $('int-voltar').addEventListener('click', voltarAoPadraoDoIntegrante);
    $('perfil-dialog-confirmar').addEventListener(
      'click',
      confirmarMudancaPerfil,
    );
    $('perfil-dialog').addEventListener('close', aoFecharPerfil);
    $('permissoes-salvar').addEventListener('click', salvarPermissoes);
    $('sol-form').addEventListener('submit', (e) => {
      e.preventDefault();
      comTrava('sol-enviar', enviarSolicitacao);
    });
    $('lib-fila').addEventListener('click', (e) => {
      const b = e.target.closest('[data-liberacao-acao]');
      if (b)
        abrirDecisao(
          Number(b.closest('[data-solicitacao-id]').dataset.solicitacaoId),
          b.dataset.liberacaoAcao,
        );
    });
    $('decisao-form').addEventListener('submit', (e) => {
      e.preventDefault();
      comTrava('decisao-confirmar', decidirPedido);
    });
    $('decisao-dialog').addEventListener('close', aoFecharDecisao);
    // Com a senha sendo preparada o diálogo não fecha (nem por Esc).
    $('decisao-dialog').addEventListener('cancel', (e) => {
      if (gestaoOcupada) e.preventDefault();
    });
    $('sol-form').addEventListener('input', aoMudarSolicitacao);
    $('sol-form').addEventListener('change', aoMudarSolicitacao);
    $('config-abas').addEventListener('click', (e) => {
      const aba = e.target.closest('[data-config-aba]');
      if (aba) selecionarAbaConfig(aba.dataset.configAba, false);
    });
    $('config-abas').addEventListener('keydown', teclaNasAbasConfig);
    $('painel-meu-perfil').addEventListener('change', (e) => {
      if (e.target.name !== 'tema' || !TEMAS.includes(e.target.value)) return;
      if (!gravarTema(e.target.value))
        notify(
          'O navegador não conseguiu salvar o tema. Ele vale só até recarregar a página.',
          'aviso',
        );
    });
  }
  // Filtro e cadastro usam a mesma lista: CATEGORIAS de regras.js (issue #23).
  function preencherCategorias() {
    for (const id of ['category-filter', 'input-category'])
      $(id).append(...CATEGORIAS.map((c) => new Option(c, c)));
  }
  // Restaurar: pede ao servidor os dados de exemplo (substitui tudo; o servidor guarda backup).
  async function restaurarDados() {
    if (!exigir('restaurar')) return;
    if (
      !confirm(
        'Restaurar os dados iniciais da demonstração? Todos os produtos e movimentações do servidor serão substituídos pelos dados de exemplo.',
      )
    )
      return;
    const r = await enviar(
      {
        chave: 'restaurar',
        botaoId: 'reset-btn',
        carregandoId: 'restaurar-carregando',
        aoFalhar: (erro) =>
          notify(erro.indisponivel ? NADA_SALVO : erro.mensagem, 'erro'),
      },
      async () => {
        await chamarApi(() => apiRestaurarDados());
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return;
    $('search-input').value = '';
    $('category-filter').value = '';
    render();
    $('storage-alert').textContent = '';
    $('storage-alert').hidden = true;
    notify('Dados da demonstração restaurados.', 'sucesso');
  }
  // ---- Migração dos dados que ficaram só no navegador (issue #17) ----
  // ÚNICO ponto do app que toca no localStorage de produtos e movimentações, e só
  // para migrar: LÊ a chave da v1.5 (ou, se não houver, a da v1.4) e, depois de a
  // pessoa importar ou descartar, a RENOMEIA para "<chave>.importado" ou
  // "<chave>.descartado" (nunca apaga a cópia). Nada do estoque é gravado nele.
  // O teste test/unit/sem-armazenamento-local.test.js vigia que só este bloco o faça.
  const DADOS_ANTIGOS = [
    { chave: 'stocklab.demo.v15', versao: '1.5' },
    { chave: 'stocklab.demo.v14', versao: '1.4' },
  ];
  let migracao = null; // dados antigos pendentes de decisão, ou null
  function lerDadosAntigos() {
    const [v15, v14] = DADOS_ANTIGOS;
    let alvo = null;
    let bruto = null;
    try {
      bruto = localStorage.getItem(v15.chave);
      if (bruto !== null) alvo = v15;
      else if (
        // A v1.4 fica guardada para sempre depois de migrada pela v1.5: só vale
        // se a v1.5 nunca foi importada nem descartada.
        localStorage.getItem(`${v15.chave}.importado`) === null &&
        localStorage.getItem(`${v15.chave}.descartado`) === null
      ) {
        bruto = localStorage.getItem(v14.chave);
        if (bruto !== null) alvo = v14;
      }
    } catch {
      return null;
    }
    if (!alvo) return null;
    let corpo = null;
    let produtos = 0;
    let movimentacoes = 0;
    try {
      const json = JSON.parse(bruto);
      const r = alvo === v15 ? validarDadosV15(json) : migrarV14paraV15(json);
      if (r.ok) {
        corpo = alvo === v15 ? r.dados : json; // a v1.4 é convertida pelo servidor
        produtos = r.dados.products.length;
        movimentacoes = r.dados.movements.length;
      }
    } catch {}
    return { ...alvo, bruto, corpo, produtos, movimentacoes };
  }
  // Renomeia a chave (copia para o novo nome e só então remove a antiga).
  function guardarDadosAntigos(antigo, sufixo) {
    try {
      localStorage.setItem(`${antigo.chave}.${sufixo}`, antigo.bruto);
      localStorage.removeItem(antigo.chave);
      return true;
    } catch {
      return false;
    }
  }
  const plural = (n, um, varios) => `${number(n)} ${n === 1 ? um : varios}`;
  function atualizarAvisoMigracao() {
    const mostrar = Boolean(migracao) && pode('restaurar');
    $('migracao-alert').hidden = !mostrar;
    if (!mostrar) return;
    $('migracao-texto').textContent = migracao.corpo
      ? `Há dados salvos só neste navegador (versão ${migracao.versao}): ${plural(migracao.produtos, 'produto', 'produtos')} e ${plural(migracao.movimentacoes, 'movimentação', 'movimentações')}. Eles não estão no servidor.`
      : `Há dados salvos só neste navegador (versão ${migracao.versao}), mas não puderam ser lidos e não podem ser importados.`;
    $('migracao-importar-btn').hidden = !migracao.corpo;
  }
  // Outra aba pode já ter importado ou descartado: relê a chave antes de agir.
  // Devolve os dados antigos ainda pendentes, ou null (e esconde o aviso).
  function migracaoPendente() {
    const agora = lerDadosAntigos();
    if (!agora || agora.bruto !== migracao?.bruto) {
      migracao = agora;
      atualizarAvisoMigracao();
      if (!agora)
        notify(
          'Os dados salvos neste navegador já foram importados ou descartados em outra aba.',
          'aviso',
        );
    }
    return migracao;
  }
  function abrirImportacao() {
    if (!exigir('restaurar') || !migracaoPendente()?.corpo) return;
    $('importar-desc').textContent =
      `Importar ${plural(migracao.produtos, 'produto', 'produtos')} e ${plural(migracao.movimentacoes, 'movimentação', 'movimentações')} salvos neste navegador (versão ${migracao.versao})?`;
    $('importar-warning').textContent =
      `Isto substitui os dados do servidor (${plural(data.products.length, 'produto', 'produtos')} e ${plural(data.movements.length, 'movimentação', 'movimentações')} agora). O servidor guarda um backup dos dados atuais.`;
    $('importar-dialog').showModal();
    $('importar-cancel-btn').focus();
  }
  async function importarDadosAntigos() {
    if (emTrabalho.importar) return;
    if (!exigirOuFechar('restaurar', 'importar-dialog')) return;
    const antigo = migracaoPendente();
    if (!antigo?.corpo) {
      $('importar-dialog').close();
      return;
    }
    const r = await enviar(
      {
        chave: 'importar',
        botaoId: 'importar-confirm-btn',
        carregandoId: 'importar-carregando',
        aoFalhar: (erro) =>
          notify(erro.indisponivel ? NADA_SALVO : erro.mensagem, 'erro'),
      },
      async () => {
        await chamarApi(() => apiImportarDados(antigo.corpo));
        await releituraAposAlteracao();
      },
    );
    if (!r.ok) return;
    const guardou = guardarDadosAntigos(antigo, 'importado');
    migracao = null;
    $('importar-dialog').close();
    atualizarAvisoMigracao();
    notify(
      `Dados do navegador importados para o servidor: ${plural(antigo.produtos, 'produto', 'produtos')} e ${plural(antigo.movimentacoes, 'movimentação', 'movimentações')}.`,
      'sucesso',
    );
    if (!guardou)
      notify(
        'Os dados foram importados, mas o navegador não conseguiu marcar a cópia antiga como importada. O aviso pode voltar.',
        'aviso',
      );
  }
  function descartarDadosAntigos() {
    if (!exigir('restaurar')) return;
    const antigo = migracaoPendente();
    if (!antigo) return;
    if (!guardarDadosAntigos(antigo, 'descartado')) {
      notify(
        'O navegador não conseguiu guardar a cópia. Os dados continuam salvos como estavam.',
        'erro',
      );
      return;
    }
    migracao = null;
    atualizarAvisoMigracao();
    notify(
      `Dados do navegador descartados. Uma cópia ficou guardada neste navegador (${antigo.chave}.descartado).`,
      'aviso',
    );
  }
  // ---- Fim da migração ----
  function ligarEventosPainel() {
    preencherCategorias();
    document
      .querySelectorAll('.navegacao__link')
      .forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
    document
      .querySelectorAll('[data-open-tab]')
      .forEach((b) =>
        b.addEventListener('click', () => tab(b.dataset.openTab)),
      );
    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => {
        // Com a senha sendo preparada o diálogo de decisão não fecha.
        if (b.dataset.close === 'decisao-dialog' && gestaoOcupada) return;
        $(b.dataset.close).close();
      }),
    );
    $('add-btn').addEventListener('click', () => openProduct());
    $('product-form').addEventListener('submit', saveProduct);
    $('min-group-dica').textContent = DICA_GRUPO_MINIMO;
    $('input-lead-time-hint').textContent = DICA_PRAZO;
    $('input-safety-hint').textContent = DICA_SEGURANCA;
    $('input-min-manual-hint').textContent = DICA_MANUAL;
    for (const campoId of Object.values(CAMPOS_PRODUTO))
      $(campoId).addEventListener(
        campoId === CAMPOS_PRODUTO.categoria ? 'change' : 'input',
        () => limparErroProduto(campoId),
      );
    $('product-table').addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]'),
        remove = e.target.closest('[data-remove]');
      if (edit) openProduct(Number(edit.dataset.edit));
      const ajustar = e.target.closest('[data-ajustar]');
      if (remove) removeProduct(Number(remove.dataset.remove));
      if (ajustar) abrirAjuste(Number(ajustar.dataset.ajustar), 'linha');
    });
    $('product-ajustar-btn').addEventListener('click', (e) =>
      abrirAjuste(Number(e.currentTarget.dataset.id), 'edicao'),
    );
    $('ajuste-form').addEventListener('submit', saveAjuste);
    $('ajuste-dialog').addEventListener('close', restoreAjusteFocus);
    // Com o envio em andamento o diálogo não fecha (nem por Esc).
    $('ajuste-dialog').addEventListener('cancel', (e) => {
      if (emTrabalho.ajuste) e.preventDefault();
    });
    $('ajuste-saldo').addEventListener('input', onAjusteFieldChange);
    $('ajuste-motivo').addEventListener('input', onAjusteFieldChange);
    $('remove-confirm-btn').addEventListener('click', confirmRemoveProduct);
    $('remove-dialog').addEventListener('close', restoreRemoveFocus);
    $('search-input').addEventListener('input', () =>
      comProtecao(renderProducts),
    );
    $('category-filter').addEventListener('change', () =>
      comProtecao(renderProducts),
    );
    $('load-more-products').addEventListener('click', () => {
      produtosVisiveis += PRODUTOS_POR_PAGINA;
      comProtecao(renderProducts);
    });
    for (const id of [
      'mov-filter-product',
      'mov-filter-type',
      'mov-filter-limit',
    ])
      $(id).addEventListener('change', () => comProtecao(renderMovements));
    $('move-btn').addEventListener('click', openMovement);
    $('movement-form').addEventListener('submit', saveMovement);
    $('move-product').addEventListener('change', onMovementFieldChange);
    $('move-type').addEventListener('change', onMovementFieldChange);
    $('move-quantity').addEventListener('input', onMovementFieldChange);
    $('export-btn').addEventListener('click', exportCsv);
    ligarEventosPerfil();
    // Mudança de acesso feita em outra aba (login e perfis continuam locais).
    window.addEventListener('storage', (e) => {
      if (e.key !== null && e.key !== KEY_ACESSO) return;
      const s = sessaoOuEncerrar();
      if (!s) return;
      atual = s;
      aplicarPermissoes();
      render();
    });
    // Dados do estoque: ao voltar para a aba, relê do servidor.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') atualizarEmSegundoPlano();
    });
    $('server-retry-btn').addEventListener('click', carregarInicial);
    $('migracao-importar-btn').addEventListener('click', abrirImportacao);
    $('migracao-descartar-btn').addEventListener(
      'click',
      descartarDadosAntigos,
    );
    $('importar-confirm-btn').addEventListener('click', importarDadosAntigos);
    $('reset-btn').addEventListener('click', restaurarDados);
    $('logout-btn').addEventListener('click', () => encerrarSessao(AVISO_SAIU));
  }
  // Primeira leitura dos dados no servidor (e de novo no "Tentar novamente").
  async function carregarInicial() {
    $('carregando').hidden = false;
    try {
      await carregarDados();
      migracao = lerDadosAntigos();
    } catch (e) {
      mostrarFalhaDeCarga(comoErroApi(e));
    } finally {
      $('carregando').hidden = true;
    }
    atualizarBotoesDeDados();
    atualizarAvisoMigracao();
    render();
  }
  let painelIniciado = false;
  // Só aqui os dados do estoque são pedidos ao servidor (sempre com sessão válida).
  function iniciarPainel(s, interativo) {
    atual = s;
    $('login-screen').hidden = true;
    $('layout').hidden = false;
    if (!painelIniciado) {
      painelIniciado = true;
      ligarEventosPainel();
      carregarInicial();
    }
    aplicarPermissoes();
    render();
    // Senha inicial definida pelo administrador: a pessoa a troca antes de tudo.
    if (s.usuario.trocarSenha === true) {
      tab('perfil');
      selecionarAbaConfig('meu-perfil', false);
      $('senha-atual').focus();
    } else if (interativo) $('page-title').focus();
  }
  // ---- Tela de entrada (login e primeiro acesso) ----
  let ocupado = false;
  let ouvindoEntrada = false;
  const FORMS_ENTRADA = ['login-form', 'primeiro-acesso-form'];
  let entradaBloqueada = false; // sem Web Crypto ou sem armazenamento: nada reabilita
  let relogioEspera = null;
  // Botão Entrar: desabilitado durante a espera do atraso progressivo, com a
  // contagem "Aguarde N s…"; volta sozinho ao fim. Retoma a contagem ao recarregar
  // (o contador fica no sessionStorage da aba).
  function atualizarEsperaLogin() {
    const botao = $('login-enviar');
    const falta = lerTentativas().liberarEm - Date.now();
    if (falta > 0 && !entradaBloqueada) {
      botao.disabled = true;
      botao.textContent = aguardeBotao(Math.ceil(falta / 1000));
      if (!relogioEspera)
        relogioEspera = setInterval(atualizarEsperaLogin, 250);
      return;
    }
    clearInterval(relogioEspera);
    relogioEspera = null;
    botao.textContent = 'Entrar';
    botao.disabled = ocupado || entradaBloqueada;
  }
  function desabilitarEntrada() {
    entradaBloqueada = true;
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
      atualizarEsperaLogin();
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
      ocupado = false;
      atualizarEsperaLogin();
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
    ocupado = false;
    atualizarEsperaLogin();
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
      versao: 2,
      usuarios: [usuario],
      permissoes: {
        gestor: [...PERMISSOES_PADRAO.gestor],
        operador: [...PERMISSOES_PADRAO.operador],
      },
      solicitacoes: [],
      proximoIdUsuario: 2,
      proximoIdSolicitacao: 1,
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
  // Aviso de Caps Lock no campo Senha (some ao desligar o Caps Lock ou quando o
  // foco sai do campo para fora dos botões do formulário).
  const avisarCapsLock = (e) => {
    if (typeof e.getModifierState !== 'function') return;
    $('login-caps').hidden = !e.getModifierState('CapsLock');
  };
  $('login-senha').addEventListener('keydown', avisarCapsLock);
  $('login-senha').addEventListener('keyup', avisarCapsLock);
  $('login-senha').addEventListener('blur', (e) => {
    // Indo para um botão do próprio formulário (Entrar, Mostrar senha...), o
    // aviso fica: escondê-lo no meio do clique sobe o botão e o clique se perde.
    if (e.relatedTarget?.closest?.('#login-painel button')) return;
    $('login-caps').hidden = true;
  });
  // Saindo do formulário a partir de um desses botões, o aviso some também.
  $('login-painel').addEventListener('focusout', (e) => {
    if (e.relatedTarget?.closest?.('#login-painel')) return;
    $('login-caps').hidden = true;
  });
  $('login-senha-ver').addEventListener('click', () => {
    const mostrar = $('login-senha').type === 'password';
    $('login-senha').type = mostrar ? 'text' : 'password';
    $('login-senha-ver').setAttribute('aria-pressed', String(mostrar));
    $('login-senha-ver').textContent = mostrar
      ? 'Ocultar senha'
      : 'Mostrar senha';
  });
  // "Esqueci a senha" só orienta: não há recuperação automática.
  $('login-esqueci').addEventListener('click', () => {
    const abrir = $('login-esqueci-texto').hidden;
    $('login-esqueci-texto').hidden = !abrir;
    $('login-esqueci').setAttribute('aria-expanded', String(abrir));
  });
  $('login-form').addEventListener('submit', entrarComSenha);
  $('primeiro-acesso-form').addEventListener('submit', criarAdministrador);
  const inicial = sessaoValida();
  if (inicial) iniciarPainel(inicial, false);
  else mostrarEntrada();
})();
