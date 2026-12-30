/* CARTEIRA LOGO ALI — telas do site. */
(function () {
  'use strict';
  var M = window.MOTOR, D = window.DADOS, MATS = window.MATERIAS, AULAS = window.AULAS, QS = window.QUESTOES, TECNICAS = window.TECNICAS, EXAMES = window.EXAMES;
  var PROVAS = window.PROVAS_FUTURAS;
  var tela = document.getElementById('conteudo'), L = 'ABCD';
  var mat = {}, aula = {}, questao = {}, qsAula = {}, cartoes = {};
  MATS.forEach(function (m) { mat[m.id] = m; });
  AULAS.forEach(function (a) { aula[a.id] = a; qsAula[a.id] = []; a.cartoes.forEach(function (c, i) { cartoes[a.id + '#' + i] = { id: a.id + '#' + i, a: a.id, f: c[0], v: c[1] }; }); });
  QS.forEach(function (q) { questao[q.id] = q; if (qsAula[q.a]) qsAula[q.a].push(q); });
  /* só as provas que estão completas no site servem para medir o que mais cai */
  var COMPLETAS = EXAMES.filter(function (e) { return QS.filter(function (q) { return q.ex === e.n; }).length >= 70; }), completa = {};
  COMPLETAS.forEach(function (e) { completa[e.n] = 1; });
  AULAS.forEach(function (a) { a.nq = qsAula[a.id].length; a.caiu = qsAula[a.id].filter(function (q) { return completa[q.ex]; }).length; a.inc = a.caiu / Math.max(1, COMPLETAS.length); });
  var J = null;          // sessão de questões em andamento
  var K = null;          // sessão de cartões em andamento
  var relogio = null;

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function pl(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function br(k) { return M.deChave(k).toLocaleDateString('pt-BR'); }
  function curta(k) { return M.deChave(k).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', ''); }
  function tempo(min) { min = Math.round(min); return min < 60 ? min + ' min' : Math.floor(min / 60) + 'h' + (min % 60 ? ('0' + min % 60).slice(-2) : ''); }
  function barra(p, cls) { return '<div class="barra ' + (cls || '') + '" role="img" aria-label="' + p + '%"><i style="width:' + Math.min(100, p) + '%"></i></div>'; }
  function cab(t, s, volta) { return '<div class="cab">' + (volta ? '<a class="volta" href="' + volta[0] + '">Voltar para ' + esc(volta[1]) + '</a>' : '') + '<h1>' + t + '</h1>' + (s ? '<p>' + s + '</p>' : '') + '</div>'; }
  function bt(txt, acao, v, cls) { return '<button type="button" class="bt ' + (cls || '') + '" data-a="' + acao + '" data-v="' + esc(v == null ? '' : v) + '">' + txt + '</button>'; }
  var tAviso;
  function avisar(t) { var e = document.getElementById('aviso'); e.textContent = t; e.className = 'aviso vis'; clearTimeout(tAviso); tAviso = setTimeout(function () { e.className = 'aviso'; }, 3500); }
  var IC = {
    inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', estudar: 'M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zm0 15a2 2 0 0 0 2 2h14v-4',
    revisar: 'M4 12a8 8 0 0 1 14-5l2 2m0-5v5h-5M20 12a8 8 0 0 1-14 5l-2-2m0 5v-5h5', questoes: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4', simulado: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',
    plano: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5', desempenho: 'M4 21V10M10 21V4M16 21v-8M21 21H3', historico: 'M4 6h16M4 12h16M4 18h10', mais: 'M4 6h16M4 12h16M4 18h16', conta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    ok: 'M4 12l5 5L20 6', rever: 'M12 5v9M12 18v1', tesoura: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 7.5L20 18M8.5 16.5L20 6',
    medalha: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 13l-2 8 5-3 5 3-2-8M10 9l1.5 1.5L14 8'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + IC[n] + '"/></svg>'; }
  function sortear(v, n) { return M.escolher(v, D.memoria(), n); }

  /* ---------- números do aluno ---------- */
  function hoje() { return M.chave(); }
  function diasProva() { return D.e.plano ? M.diasEntre(hoje(), D.e.plano.prova) : 0; }
  /* tudo que o aluno está prestes a esquecer; nada fica marcado para depois da prova */
  function prazo(m) { var p = m.p, pr = D.e.plano && D.e.plano.prova; if (pr && pr > hoje() && p >= pr) p = M.somaDias(pr, -1); return p; }
  function qsRevisar() { var m = D.memoria(), h = hoje(); return QS.filter(function (q) { return m[q.id] && prazo(m[q.id]) <= h; }); }
  function cartoesHoje() {
    var h = hoje(), c = D.e.c, dev = [], novos = [];
    Object.keys(cartoes).forEach(function (id) { if (c[id]) { if (prazo(c[id]) <= h) dev.push(id); } else if (D.e.aulas[cartoes[id].a]) novos.push(id); });
    dev.sort(function (a, b) { return M.lembranca(c[a]) - M.lembranca(c[b]); });
    return dev.concat(novos.slice(0, 15));
  }
  function porMateria(desde) {
    var r = {}; D.e.h.forEach(function (x) { var q = questao[x.q]; if (!q || (desde && x.u < desde)) return; var a = r[q.m] || (r[q.m] = { n: 0, ok: 0 }); a.n++; a.ok += x.ok; });
    return r;
  }
  function memoriaAula(id) {
    var mq = D.memoria(), v = [];
    qsAula[id].forEach(function (q) { if (mq[q.id]) v.push(mq[q.id]); });
    aula[id].cartoes.forEach(function (c, i) { var m = D.e.c[id + '#' + i]; if (m) v.push(m); });
    return v;
  }
  function media(v, quando) { return v.length ? v.reduce(function (a, m) { return a + M.lembranca(m, quando); }, 0) / v.length : null; }
  function contagem(desde) { return D.e.h.filter(function (x) { return x.u >= desde; }).length; }
  function inicioHoje() { return new Date().setHours(0, 0, 0, 0); }
  function inicioSemana() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  /* revisão do dia: quem já reviu 20 itens hoje está liberado, mesmo que ainda haja fila */
  function faltaRever() {
    var h = inicioHoje(), n = 0, antes = {};
    Object.keys(D.e.c).forEach(function (k) { if (D.e.c[k].u >= h) n++; });
    D.e.h.forEach(function (x) { if (x.u >= h && antes[x.q]) n++; antes[x.q] = 1; });
    return n >= 20 ? 0 : Math.min(20 - n, qsRevisar().length + cartoesHoje().length);
  }
  function fezSimulado() { return D.e.sims.some(function (s) { return s.u >= inicioHoje(); }); }
  function plano() {
    var p = D.e.plano; if (!p) return null;
    return M.planejar(AULAS, { hoje: hoje(), prova: p.prova, minutosDia: p.min, dias: p.dias, modo: p.modo, dificeis: p.dificeis, feitos: D.e.aulas, inicio: p.inicio, rever: faltaRever() > 0 });
  }
  function ganhar(n) { if (!n) return; var a = M.nivel(D.xp()).n; D.dia().xp += n; var b = M.nivel(D.xp()); if (b.n > a) avisar('Você chegou ao nível ' + b.n + ': ' + b.titulo); }

  var INSIGNIAS = [
    ['Primeira aula', 'Concluir uma aula', function () { return Object.keys(D.e.aulas).length >= 1; }],
    ['Dez aulas', 'Concluir 10 aulas', function () { return Object.keys(D.e.aulas).length >= 10; }],
    ['Base completa', 'Concluir todas as aulas essenciais do plano', function () { var s = M.selecionar(AULAS, 'aprovacao'); return s.length > 0 && s.every(function (a) { return D.e.aulas[a.id]; }); }],
    ['Uma semana firme', 'Estudar 7 dias seguidos', function () { return maiorSequencia() >= 7; }],
    ['Um mês firme', 'Estudar 30 dias seguidos', function () { return maiorSequencia() >= 30; }],
    ['Cem questões', 'Responder 100 questões', function () { return D.e.h.length >= 100; }],
    ['Quinhentas questões', 'Responder 500 questões', function () { return D.e.h.length >= 500; }],
    ['Ética em dia', 'Acertar 80% em Ética, com 20 respostas ou mais', function () { var e = porMateria().etica; return !!e && e.n >= 20 && e.ok / e.n >= 0.8; }],
    ['Memória treinada', 'Revisar 100 cartões', function () { var n = 0; Object.keys(D.e.c).forEach(function (k) { n += D.e.c[k].n; }); return n >= 100; }],
    ['Passou da metade', 'Fazer 50% ou mais em um simulado', function () { return D.e.sims.some(function (s) { return s.ok / s.n >= 0.5; }); }],
    ['Prova inteira', 'Terminar um simulado de prova completa', function () { return D.e.sims.some(function (s) { return s.n >= 75; }); }],
    ['Com folga', 'Fazer 70% em uma prova completa', function () { return D.e.sims.some(function (s) { return s.n >= 75 && s.ok / s.n >= 0.7; }); }]
  ];
  function maiorSequencia() {
    var ks = Object.keys(D.e.dias).filter(function (k) { return D.e.dias[k].xp; }).sort(), m = 0, n = 0, ant = null;
    ks.forEach(function (k) { n = ant && M.diasEntre(ant, k) === 1 ? n + 1 : 1; m = Math.max(m, n); ant = k; }); return m;
  }

  /* ---------- moldura ---------- */
  function moldura(rota) {
    var rev = qsRevisar().length + cartoesHoje().length;
    var itens = [['', 'Início', 'inicio'], ['estudar', 'Estudar', 'estudar'], ['questoes', 'Questões', 'questoes'], ['revisar', 'Revisar', 'revisar', rev],
      ['simulado', 'Simulado', 'simulado', 0, 1], ['plano', 'Meu plano', 'plano', 0, 1], ['desempenho', 'Desempenho', 'desempenho', 0, 1], ['historico', 'Histórico', 'historico', 0, 1], ['conta', 'Minha conta', 'conta', 0, 1], ['mais', 'Mais', 'mais', 0, 2]];
    var pai = { materia: 'estudar', aula: 'estudar', fgv: 'estudar' }[rota] || rota, noMais = ['simulado', 'plano', 'desempenho', 'historico', 'conta', 'fontes'].indexOf(pai) >= 0;
    document.getElementById('menu').innerHTML = itens.map(function (i) {
      var at = i[0] === pai || (i[0] === 'mais' && noMais);
      return '<a href="#/' + i[0] + '" class="' + (i[4] === 1 ? 'so-pc' : i[4] === 2 ? 'so-cel' : '') + '"' + (at ? ' aria-current="page"' : '') + '>' + ic(i[2]) + '<span>' + i[1] + '</span>' + (i[3] ? '<span class="num" aria-label="' + i[3] + ' para revisar">' + (i[3] > 99 ? '99+' : i[3]) + '</span>' : '') + '</a>';
    }).join('');
    var n = M.nivel(D.xp()), d = diasProva();
    document.getElementById('topo-info').innerHTML = (D.e.plano && d > 0 ? '<span>Prova em <b>' + pl(d, 'dia', 'dias') + '</b></span>' : '') +
      '<span class="so-pc">Nível <b>' + n.n + '</b>, ' + n.titulo + '</span>' +
      (D.configurado() ? '<a href="#/conta">' + (D.usuario ? 'Conta' : 'Entrar') + '</a>' : '');
  }

  /* ---------- início ---------- */
  function nomeTarefa(i) {
    if (i.t === 'aula') return ['Aula: ' + esc(aula[i.id].t), mat[aula[i.id].m].nome];
    if (i.t === 'continua') return ['Terminar: ' + esc(aula[i.id].t), mat[aula[i.id].m].nome];
    if (i.t === 'revisao') return ['Revisão do dia', 'Cartões e questões que você está quase esquecendo'];
    if (i.t === 'erros') return ['Refazer o que errou', 'Questões que você errou na última vez'];
    if (i.t === 'simulado') return ['Simulado de ' + i.n + ' questões', 'Com tempo, igual à prova'];
    if (i.t === 'leve') return ['Véspera: só revisão leve', 'Durma cedo e separe documento e caneta preta'];
    return ['Mais questões', 'Reforço nas matérias em que você mais erra'];
  }
  function metas() {
    var p = D.e.plano, dia = p ? p.meta : 10, sem = dia * (p ? p.dias.length : 5), a = contagem(inicioHoje()), b = contagem(inicioSemana());
    function m(t, x, y) { return '<div class="meta"><p><span>' + t + '</span><b>' + x + ' de ' + y + '</b></p>' + barra(pct(x, y), x >= y ? 'ok' : '') + '</div>'; }
    return m('Questões hoje', a, dia) + m('Questões nesta semana', b, sem);
  }
  function caixaChance() {
    var c = M.chance(MATS, porMateria()), min = 40;
    if (c.n < min) return '<h2>Chance de aprovação</h2><p>Responda mais <b>' + pl(min - c.n, 'questão', 'questões') + '</b> para liberar este cálculo. Com poucas respostas, qualquer número seria chute.</p>' + barra(pct(c.n, min));
    var p = Math.max(1, Math.min(99, Math.round(c.chance * 100)));
    return '<h2>Chance de aprovação</h2><p class="chance">' + p + '%</p><p>Se a prova fosse hoje, você faria entre <b>' + Math.max(0, Math.round(c.nota - c.margem)) + '</b> e <b>' + Math.min(80, Math.round(c.nota + c.margem)) + '</b> pontos. Precisa de 40.</p><p class="suave peq">Estimativa pelos seus acertos em cada matéria e pelo peso dela na prova. Não é garantia.</p>';
  }
  function vInicio() {
    var p = plano(), nome = D.e.perfil.nome;
    if (!p) return '<div class="cab"><h1>Sua carteira da OAB começa aqui</h1><p>Você lê uma aula curta, responde questões reais da FGV e revisa antes de esquecer. É de graça.</p></div>' +
      '<section class="caixa agora"><h2>Primeiro passo: monte seu plano</h2><p>Diga quando é a sua prova e quanto tempo você tem por dia. O site organiza o resto.</p><div class="bts"><a class="bt p g" href="#/plano">Montar meu plano</a><a class="bt g" href="#/estudar">Ver as aulas</a></div></section>' +
      '<section class="caixa"><h2>Como funciona</h2><ol><li><b>Aula curta</b>, em linguagem simples.</li><li><b>Questões reais</b> daquele assunto, logo em seguida.</li><li><b>Revisão</b> no dia certo, antes de você esquecer.</li><li><b>Simulado</b> para ver se já dá para passar.</li></ol></section>' + rodape();
    var h = p.agenda.length && p.agenda[0].d === hoje() ? p.agenda[0] : null, prox = null, d = diasProva();
    if (d <= 0) return cab(d === 0 ? 'Hoje é o dia da prova' : 'Sua prova já passou') + '<section class="caixa agora"><h2>' + (d === 0 ? 'Boa prova!' : 'Vamos para a próxima etapa?') + '</h2><p>' + (d === 0 ? 'Leia o enunciado inteiro, elimine as absurdas e marque o cartão com calma.' : 'Atualize a data para o site montar um plano novo. Seu progresso continua guardado.') + '</p><div class="bts"><a class="bt p" href="#/plano">Mudar a data da prova</a></div></section>';
    var pend = AULAS.filter(function (a) { return !D.e.aulas[a.id]; }), rev = cartoesHoje().length + qsRevisar().length;
    p.agenda.some(function (x) { return x.itens.some(function (i) { if (i.t === 'aula') { prox = i; return true; } }); });
    var s = '<div class="cab"><h1>' + (nome ? 'Olá, ' + esc(nome) : 'Seu estudo de hoje') + '</h1><p>' + (h ? 'Você reservou ' + tempo(D.e.plano.min) + ' para hoje.' : 'Hoje é seu dia de folga no plano. Se quiser adiantar, é só continuar.') + '</p></div>';
    if (J && !J.fim) return s + '<section class="caixa agora"><span class="suave">Você parou no meio</span><h2>' + (J.modo === 'prova' ? 'Simulado' : J.aula ? 'Questões de ' + esc(aula[J.aula].t) : 'Treino de questões') + '</h2><p class="suave">Questão ' + (J.i + 1) + ' de ' + J.qs.length + '. Tudo o que você respondeu está salvo.</p><div class="bts"><a class="bt p g" href="#/' + (J.modo === 'prova' ? 'simulado' : 'questoes') + '">Continuar</a>' + (J.modo === 'prova' ? '' : bt('Deixar para lá', 'largar', '', 'simples')) + '</div></section><section class="caixa"><h2>Suas metas</h2>' + metas() + '</section>' + rodape();
    var agora = h && h.itens[0], fr = faltaRever();
    if (h) h.itens = h.itens.filter(function (i) { return i.t !== 'simulado' || !fezSimulado(); });
    function caixa(sup, t, txt, botao) { return '<section class="caixa agora"><span class="suave">' + sup + '</span><h2>' + t + '</h2><p class="suave">' + txt + '</p><div class="bts">' + botao + bt('Só tenho 10 minutos', 'rapida') + '</div></section>'; }
    if (agora && (agora.t === 'revisao' || agora.t === 'leve') && fr) s += caixa('Comece por aqui', 'Revisão de hoje', pl(fr, 'item que você está quase esquecendo', 'itens que você está quase esquecendo') + (h.fase === 'reta' ? '.' : '. Depois vem a aula.'), '<a class="bt p g" href="#/revisar">Revisar</a>');
    else if (agora && agora.t === 'simulado' && !fezSimulado()) s += caixa('Hoje é dia de simulado', 'Simulado de ' + agora.n + ' questões', 'Com tempo, igual à prova. Você pode fechar e voltar.', bt('Começar', 'sim', agora.n, 'p g'));
    else if (h && h.fase === 'reta') s += caixa('Reta final', 'Questões e revisão', 'Agora o que mais rende é refazer o que você errou.', bt('Fazer questões', 'reforco', '', 'p g'));
    else if (prox) { var a = aula[prox.id], ja = lugar(a.id); s += '<section class="caixa agora"><span class="suave">Estude agora, ' + mat[a.m].nome + '</span><h2>' + esc(a.t) + '</h2><p class="suave">Aula de ' + a.min + ' min' + (a.nq ? ' e depois ' + pl(a.nq > 5 ? 5 : a.nq, 'questão real', 'questões reais') + ' da FGV' : '') + '.</p><div class="bts"><a class="bt p g" href="#/aula/' + a.id + '">' + (ja ? 'Continuar a aula' : 'Começar') + '</a>' + bt('Só tenho 10 minutos', 'rapida') + '</div></section>'; }
    else s += '<section class="caixa agora"><h2>' + (pend.length ? 'Aulas do seu plano concluídas' : 'Todas as aulas concluídas') + '</h2><p>Agora o que mais ajuda é fazer questões e revisar.</p><div class="bts">' + bt('Fazer questões', 'reforco', '', 'p g') + bt('Só tenho 10 minutos', 'rapida') + '</div></section>';
    if (h) s += '<section class="caixa"><h2>O que fazer hoje</h2><ul class="lista">' + h.itens.map(function (i) {
      var n = nomeTarefa(i), href = i.t === 'aula' || i.t === 'continua' ? '#/aula/' + i.id : i.t === 'simulado' ? '#/simulado' : i.t === 'revisao' || i.t === 'leve' ? '#/revisar' : i.t === 'erros' ? '#/questoes/erros' : '#/questoes';
      return '<li><a class="linha" href="' + href + '"><span class="m"><span class="t">' + n[0] + '</span><span class="s">' + n[1] + '</span></span><span class="f">' + (i.min ? tempo(i.min) : '') + '</span></a></li>';
    }).join('') + '</ul></section>';
    s += '<div class="dupla"><section class="caixa"><h2>Suas metas</h2>' + metas() + '<p class="suave peq">' + (D.sequencia() ? pl(D.sequencia(), 'dia seguido', 'dias seguidos') + ' de estudo.' : 'Estude hoje para começar sua sequência.') + '</p></section>' +
      '<section class="caixa">' + caixaChance() + '</section></div>';
    if (rev && fr && h && !h.itens.some(function (i) { return i.t === 'revisao'; })) s += '<section class="caixa"><h2>Para revisar hoje: ' + rev + '</h2><p>São itens que você está quase esquecendo.</p><div class="bts"><a class="bt" href="#/revisar">Revisar</a></div></section>';
    return s + rodape();
  }
  function rodape() { return '<p class="rodape">Site de estudo independente, sem ligação com a OAB ou a FGV. As questões são das provas oficiais do Exame de Ordem Unificado, aplicadas pela FGV. <a href="#/fontes">De onde vem o conteúdo</a></p>'; }

  /* ---------- estudar ---------- */
  function vEstudar() {
    var pm = porMateria();
    return cab('Estudar', 'Escolha a matéria. O número à direita é quantas questões ela costuma ter na prova.') + '<section class="caixa agora"><h2>Como a FGV cobra</h2><p>Aprenda o jeito da banca antes de sair respondendo. Leitura de 5 minutos.</p><div class="bts"><a class="bt" href="#/fgv">Ver as jogadas da banca</a></div></section>' + '<section class="caixa"><ul class="lista">' + MATS.slice().sort(function (a, b) { return b.qtd - a.qtd; }).map(function (m) {
      var as = AULAS.filter(function (a) { return a.m === m.id; }), f = as.filter(function (a) { return D.e.aulas[a.id]; }).length, x = pm[m.id];
      return '<li><a class="linha" href="#/materia/' + m.id + '"><span class="m"><span class="t">' + m.nome + '</span><span class="s">' + f + ' de ' + pl(as.length, 'aula feita', 'aulas feitas') + (x ? ', você acerta ' + pct(x.ok, x.n) + '%' : '') + '</span>' + barra(pct(f, as.length), 'ok') + '</span><span class="f">' + pl(m.qtd, 'questão', 'questões') + '</span></a></li>';
    }).join('') + '</ul></section>';
  }
  function vMateria(id) {
    var m = mat[id]; if (!m) return vNada();
    var ess = {}; M.selecionar(AULAS, 'aprovacao').forEach(function (a) { ess[a.id] = 1; });
    var as = AULAS.filter(function (a) { return a.m === id; }).sort(function (a, b) { return (ess[b.id] || 0) - (ess[a.id] || 0) || b.caiu - a.caiu; }), qs = QS.filter(function (q) { return q.m === id; });
    return cab(m.nome, esc(m.dica), ['#/estudar', 'matérias']) + '<section class="caixa"><h2>Aulas</h2><ul class="lista">' + as.map(function (a) {
      var f = D.e.aulas[a.id], r = f && media(memoriaAula(a.id)), rv = r !== null && f && r < 0.85;
      return '<li><a class="linha" href="#/aula/' + a.id + '"><span class="sinal ' + (rv ? 'rever' : f ? 'feito' : '') + '">' + (rv ? ic('rever') : f ? ic('ok') : '') + '</span><span class="m"><span class="t">' + esc(a.t) + (ess[a.id] ? ' <span class="selo">Essencial</span>' : '') + '</span><span class="s">' + (f ? (rv ? 'Hora de revisar' : 'Feita') + (r ? ', memória em ' + Math.round(r * 100) + '%' : '') : a.min + ' min de aula') + '</span></span><span class="f">' + pl(a.nq, 'questão', 'questões') + '</span></a></li>';
    }).join('') + '</ul></section>' + (qs.length ? '<div class="bts">' + bt('Fazer 10 questões de ' + m.nome, 'treino', 'm:' + id, 'p') + '</div>' : '');
  }
  /* a aula aparece em partes curtas, uma por vez; o lugar onde parou fica guardado neste aparelho */
  var LUGAR = {}; try { LUGAR = JSON.parse(localStorage.getItem('cla-aula')) || {}; } catch (e) { LUGAR = {}; }
  function lugar(id, i) { if (i == null) return LUGAR[id] || 0; if (i) LUGAR[id] = i; else delete LUGAR[id]; try { localStorage.setItem('cla-aula', JSON.stringify(LUGAR)); } catch (e) { /* sem espaço */ } }
  function partesAula(a) {
    var v = a.html.split(/(?=<h2)/).filter(function (x) { return x.trim(); });
    if (v.length > 1 && v[0].indexOf('<h2') !== 0) v.splice(0, 2, v[0] + v[1]);
    v.push('<h2>Tente lembrar</h2><p>Responda de cabeça antes de abrir. Puxar da memória fixa mais do que reler.</p>' + a.cartoes.slice(0, 3).map(function (c) { return '<details class="lembrar"><summary>' + c[0] + '</summary><p>' + c[1] + '</p></details>'; }).join(''));
    v.push('<div class="bloco dec"><h3>Guarde isto</h3><ul>' + a.decore.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' +
      (a.pega.length ? '<div class="bloco peg"><h3>Onde a FGV pega</h3><ul>' + a.pega.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="fontes"><b>Leia na lei (site oficial)</b><ul>' + a.leis.map(function (l) { return '<li><a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a></li>'; }).join('') + '</ul></div>');
    return v;
  }
  function vAula(id) {
    var a = aula[id]; if (!a) return vNada();
    var n = Math.min(5, a.nq), ps = partesAula(a), tudo = D.e.perfil.inteira, i = Math.min(lugar(id), ps.length - 1), fim = tudo || i === ps.length - 1;
    var s = cab(esc(a.t), mat[a.m].nome + ', ' + a.min + ' min' + (a.caiu ? '. Caiu ' + pl(a.caiu, 'vez', 'vezes') + ' em ' + COMPLETAS.length + ' provas recentes.' : ''), ['#/materia/' + a.m, mat[a.m].nome]);
    if (!tudo) s += '<div class="q-topo largo"><b>Parte ' + (i + 1) + ' de ' + ps.length + '</b>' + barra(pct(i + 1, ps.length)) + '</div>';
    s += '<article class="caixa aula">' + (tudo ? ps.join('') : ps[i]) + (fim ? '' : '<div class="bts">' + bt('Continuar', 'parte', id + ':' + (i + 1), 'p g') + (i ? bt('Voltar', 'parte', id + ':' + (i - 1), 'simples') : '') + '</div>') + '</article>';
    if (fim) s += '<section class="caixa agora largo"><h2>' + (n ? 'Agora, questões da prova' : 'Aula lida') + '</h2><p>' + (n ? pl(n, 'questão real', 'questões reais') + ' sobre este assunto, com comentário.' : 'Marque como feita para liberar os cartões de revisão.') + '</p><div class="bts">' + (n ? bt('Responder questões', 'treino', 'a:' + id, 'p g') : bt('Concluir aula', 'concluir', id, 'p g')) + (tudo ? '' : bt('Voltar', 'parte', id + ':' + (i - 1), 'simples')) + '</div></section>';
    return s + '<p class="peq">' + bt(tudo ? 'Ver uma parte por vez' : 'Ver a aula inteira de uma vez', 'inteira', tudo ? 0 : 1, 'simples') + '</p>';
  }

  /* ---------- como a FGV cobra ---------- */
  function porTecnica() { var r = {}; D.e.h.forEach(function (x) { var q = questao[x.q]; if (!q || !q.p) return; var a = r[q.p] || (r[q.p] = { n: 0, ok: 0 }); a.n++; a.ok += x.ok; }); return r; }
  function vFgv() {
    var c = {}, meu = porTecnica(); QS.forEach(function (q) { if (q.p) c[q.p] = (c[q.p] || 0) + 1; });
    var E = window.ESTUDO_FGV, ks = Object.keys(TECNICAS).filter(function (k) { return c[k]; }).sort(function (a, b) { return c[b] - c[a]; });
    return cab('Como a FGV cobra', 'As jogadas que a banca repete e como você se defende de cada uma.', ['#/estudar', 'matérias']) +
      '<article class="caixa aula largo"><h2>Leia nesta ordem</h2><ol><li><b>Vá primeiro à última frase.</b> Ela diz o que a banca quer: a certa, o recurso, o prazo.</li><li><b>Leia o caso procurando detalhes.</b> Data, idade, cargo, valor e parentesco quase sempre estão ali por um motivo.</li><li><b>Responda de cabeça</b> antes de olhar as alternativas.</li><li><b>Elimine com a tesoura</b> as que têm um erro claro. Restando duas, procure a palavra que muda entre elas.</li><li><b>Não deixe em branco.</b> Errar não tira ponto.</li></ol>' +
      '<h2>O que os números mostram</h2><p>Contamos as alternativas de ' + E.n + ' questões do ' + E.de + 'º ao ' + E.ate + 'º Exame. No chute, cada alternativa tem 25% de chance.</p><div class="rolagem"><table><tr><th>Alternativa com</th><th class="n">Era a certa em</th></tr>' + E.linhas.map(function (l) { return '<tr><td>' + l[0] + '</td><td class="n">' + l[1] + '%</td></tr>'; }).join('') + '</table></div><p>Use isso só para desempatar. Já a letra e o tamanho da alternativa <b>não ajudam</b>: A, B, C e D aparecem quase igual no gabarito, e a mais longa é a certa em ' + E.longa + '% das vezes, o mesmo que o acaso.</p></article>' +
      '<section class="caixa largo"><h2>As jogadas da banca</h2><p class="suave">Contagem nas ' + QS.length + ' questões deste site.</p><ul class="lista">' + ks.map(function (k) {
        var x = meu[k]; return '<li class="linha tec"><span class="m"><span class="t">' + TECNICAS[k][0] + '</span><span class="s">' + TECNICAS[k][1] + '</span><span class="s">' + pl(c[k], 'questão', 'questões') + (x ? '. Você acerta ' + pct(x.ok, x.n) + '% (' + x.ok + ' de ' + x.n + ').' : '.') + '</span></span>' + bt('Treinar', 'tecnica', k) + '</li>';
      }).join('') + '</ul></section>';
  }
  function caixaTecnicas() {
    var x = porTecnica(), v = Object.keys(x).filter(function (k) { return x[k].n >= 4; }).sort(function (a, b) { return x[a].ok / x[a].n - x[b].ok / x[b].n; }).slice(0, 3);
    return '<section class="caixa"><h2>Onde a FGV mais te pega</h2>' + (v.length ? '<ul class="lista">' + v.map(function (k) { return '<li class="linha tec"><span class="m"><span class="t">' + TECNICAS[k][0] + '</span><span class="s">Você acerta ' + pct(x[k].ok, x[k].n) + '% (' + x[k].ok + ' de ' + x[k].n + ')</span></span>' + bt('Treinar', 'tecnica', k) + '</li>'; }).join('') + '</ul>' : '<p>Responda mais questões para o site descobrir em qual jogada da banca você mais cai.</p>') + '<p class="peq"><a href="#/fgv">Ver todas as jogadas da banca</a></p></section>';
  }

  /* ---------- questões ---------- */
  function vQuestoes(filtro) {
    if (J && !J.fim && J.modo === 'treino') return vJogo();
    var mq = D.memoria(), er = QS.filter(function (q) { return mq[q.id] && !mq[q.id].ok; }).length;
    return cab('Questões', 'Treine sem precisar de aula ou simulado. Todas são de provas reais da OAB, sorteadas. As que você errar voltam no dia certo para não esquecer.') + '<form class="caixa" data-f="questoes"><div class="filtros"><label>Matéria<select class="campo" name="m" data-m="1"><option value="">Todas</option>' + MATS.map(function (m) { return '<option value="' + m.id + '">' + m.nome + '</option>'; }).join('') + '</select></label>' +
      '<label>Assunto<select class="campo" name="a" disabled><option value="">Escolha a matéria antes</option></select></label>' +
      '<label>Prova<select class="campo" name="ex"><option value="">Todas</option>' + EXAMES.map(function (e) { return '<option value="' + e.n + '">' + e.n + 'º Exame</option>'; }).join('') + '</select></label>' +
      '<label>Quais<select class="campo" name="t"><option value="">Todas</option><option value="novas">Ainda não fiz</option><option value="erros"' + (filtro === 'erros' ? ' selected' : '') + '>Só as que errei (' + er + ')</option></select></label>' +
      '<label>Quantas<select class="campo" name="n"><option>5</option><option selected>10</option><option>20</option><option>40</option></select></label></div><div class="bts"><button class="bt p g">Começar</button></div></form>';
  }
  function iniciar(qs, op) {
    if (!qs.length) { avisar('Nenhuma questão com esses filtros.'); return; }
    if (J && J.modo === 'prova' && !J.fim && !confirm('Há um simulado em andamento. Abandonar e começar outro?')) { ir('simulado'); return; }
    J = Object.assign({ qs: qs.map(function (q) { return q.id; }), i: 0, r: {}, risco: {}, sel: null, seq: 0, ts: {}, ini: Date.now(), modo: 'treino', fim: false, xp: 0 }, op); guardarProva();
    ir(J.modo === 'prova' ? 'simulado' : 'questoes');
  }
  function guardarProva() { try { if (J && !J.fim) localStorage.setItem('cla-prova', JSON.stringify(J)); else localStorage.removeItem('cla-prova'); } catch (e) { /* sem espaço: segue só na memória */ } }
  function ficha(q) { return '<div class="ficha"><span><b>' + q.ex + 'º Exame de Ordem</b></span><span>Banca: <b>FGV</b></span><span>Questão <b>' + q.n + '</b></span><span>Matéria: <b>' + mat[q.m].nome + '</b></span></div>'; }
  function corpoQ(q, resp, prova) {
    var feito = resp != null && !prova, ri = J.risco[q.id] || {};
    return ficha(q) + '<div class="enun">' + q.e.split('\n').map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div><ol class="alts">' + q.o.map(function (o, i) {
      var l = L[i], c = feito ? (l === q.g ? ' certa' : l === resp ? ' errada' : '') : ((prova ? resp : J.sel) === l ? ' sel' : '');
      return '<li class="alt' + c + (ri[l] && !feito ? ' risco' : '') + '"><button type="button" data-a="marcar" data-v="' + l + '"' + (feito ? ' disabled' : ' aria-pressed="' + (c === ' sel') + '"') + '><span class="l">' + l + '</span><span class="tx">' + esc(o) + (feito && l === q.g ? '<span class="pular"> (certa)</span>' : '') + '</span></button>' +
        (feito ? '' : '<button type="button" class="cortar" data-a="riscar" data-v="' + l + '" aria-pressed="' + !!ri[l] + '" aria-label="Eliminar alternativa ' + l + '" title="Eliminar alternativa">' + ic('tesoura') + '</button>') + '</li>';
    }).join('') + '</ol>';
  }
  function correcao(q, r) {
    var err = L.split('').filter(function (l) { return l !== q.g; }); if (r && r !== q.g) err.sort(function (a, b) { return a === r ? -1 : b === r ? 1 : a < b ? -1 : 1; });
    return '<p><b>Por que a ' + q.g + ' é a certa:</b> ' + q.c + '</p><h4>Por que as outras estão erradas</h4><ul class="porques">' + err.map(function (l) { return '<li><b>' + l + (l === r ? ' (sua resposta)' : '') + ':</b> ' + q.x[l] + '</li>'; }).join('') + '</ul>' +
      (q.p ? '<p class="tecnica"><b>Técnica da FGV: ' + TECNICAS[q.p][0] + '.</b> ' + TECNICAS[q.p][1] + '</p>' : '') +
      (q.l.length ? '<p class="fontes"><b>Na lei:</b> ' + q.l.map(function (l) { return '<a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>'; }).join(', ') + '</p>' : '');
  }
  function vJogo() {
    if (J.fim) return vResultado();
    var q = questao[J.qs[J.i]], r = J.r[q.id], s = '<div class="q-topo"><b>' + (J.i + 1) + ' de ' + J.qs.length + '</b>' + barra(pct(J.i + (r ? 1 : 0), J.qs.length)) + bt('Parar', 'parar', '', 'simples') + '</div><section class="caixa">' + corpoQ(q, r);
    if (!r) s += '<div class="bts">' + '<button type="button" class="bt p g" data-a="responder"' + (J.sel ? '' : ' disabled') + '>Responder</button></div>';
    else {
      var ok = r === q.g;
      s += '<div class="resp" id="resp" tabindex="-1"><h3 class="' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Certa resposta' : 'Você marcou ' + r + '. A certa é ' + q.g) + '</h3>' + correcao(q, r) +
        (!ok && aula[q.a] && J.aula !== q.a ? '<p class="fontes">Reveja a aula: <a href="#/aula/' + q.a + '">' + esc(aula[q.a].t) + '</a></p>' : '') + '</div>' +
        '<div class="bts">' + bt(J.i + 1 < J.qs.length ? 'Próxima questão' : 'Ver resultado', 'proxima', '', 'p g') + (J.ts[q.id] ? bt('Não contar esta resposta', 'naocontar', q.id, 'simples') : '<span class="suave peq">Esta resposta não conta no seu histórico.</span>') + '</div>';
    }
    return s + '</section>';
  }
  function vResultado() {
    var ok = J.qs.filter(function (id) { return J.r[id] === questao[id].g; }).length, n = J.modo === 'prova' ? J.qs.length : Object.keys(J.r).length, p = pct(ok, n), err = J.qs.filter(function (id) { return J.r[id] && J.r[id] !== questao[id].g; });
    if (J.modo === 'prova') return vFimProva(ok, n, p);
    var a = J.aula && aula[J.aula], mais = a && a.nq > n;
    var s = cab('Você acertou ' + ok + ' de ' + n, p >= 70 ? 'Muito bom. Esse assunto está no caminho certo.' : p >= 50 ? 'Está no nível da aprovação, mas ainda dá para melhorar.' : 'Normal no começo. Releia a aula e tente de novo: é assim que se aprende.') + '<section class="caixa">' + barra(p, p >= 50 ? 'ok' : 'mal') + '<p class="suave">+' + J.xp + ' pontos de estudo. O site já marcou o dia de você rever estas questões.</p><div class="bts">';
    if (a) {
      s += bt('Quero mais questões', 'mais', '', 'p g') + '<a class="bt g" href="#/revisar/' + a.id + '">Ver os cartões desta aula</a>' + (p < 50 ? '<a class="bt" href="#/aula/' + a.id + '">Reler a aula</a>' : '');
      if (!mais) s += '<p class="suave peq" style="flex-basis:100%;margin:0">Você já viu todas as questões desta aula. As próximas serão de ' + mat[a.m].nome + '.</p>';
    } else s += bt('Quero mais questões', 'mais', '', 'p g');
    s += (err.length ? bt('Refazer as que errei', 'refazer', '') : '') + '<a class="bt simples" href="#/">Ir para o início</a></div></section>';
    return s;
  }
  function vRevisaoProva() {
    return '<h2 style="margin:22px 0 10px">Correção</h2>' + J.qs.map(function (id, i) {
      var q = questao[id], r = J.r[id], ok = r === q.g;
      return '<details class="caixa"><summary>' + (i + 1) + '. ' + mat[q.m].nome + ' <span class="selo ' + (ok ? 'ok">Certa' : 'v">' + (r ? 'Errada' : 'Em branco')) + '</span></summary>' + corpoQ(q, r || '-') + '<div class="resp">' + correcao(q, r) + '</div></details>';
    }).join('');
  }

  /* ---------- simulado ---------- */
  function vSimulado() {
    if (J && J.modo === 'prova') return J.fim ? vResultado() : vProva();
    var s = cab('Simulado', 'Sem ajuda e com tempo, igual à prova. Para passar na 1ª fase é preciso acertar metade: 40 de 80.');
    s += '<section class="caixa"><h2>Simulado rápido</h2><p>Mistura as matérias na mesma proporção da prova.</p><div class="bts">' + bt('20 questões, 1h15', 'sim', '20', 'p') + bt('40 questões, 2h30', 'sim', '40') + bt('80 questões, 5h', 'sim', '80') + '</div></section>';
    s += '<section class="caixa"><h2>Prova completa da OAB</h2><p>A prova como foi aplicada, sem as questões anuladas.</p><ul class="lista">' + COMPLETAS.map(function (e) {
      var f = D.e.sims.filter(function (x) { return x.ex === e.n; }), m = f.reduce(function (a, x) { return Math.max(a, x.ok); }, 0), n = QS.filter(function (q) { return q.ex === e.n; }).length;
      return '<li class="linha"><span class="m"><span class="t">' + e.n + 'º Exame</span><span class="s">Aplicado em ' + br(e.data) + ', ' + n + ' questões' + (f.length ? ', sua melhor nota: ' + m : '') + '</span></span>' + bt('Fazer', 'provareal', e.n) + '</li>';
    }).join('') + '</ul></section>';
    if (D.e.sims.length) s += '<section class="caixa"><h2>Seus simulados</h2><div class="rolagem"><table><tr><th>Data</th><th>Prova</th><th class="n">Acertos</th></tr>' + D.e.sims.slice(-10).reverse().map(function (x) { return '<tr><td>' + new Date(x.u).toLocaleDateString('pt-BR') + '</td><td>' + (x.ex ? x.ex + 'º Exame' : 'Misto') + '</td><td class="n">' + x.ok + ' de ' + x.n + ' (' + pct(x.ok, x.n) + '%)</td></tr>'; }).join('') + '</table></div></section>';
    return s;
  }
  function resta() { return Math.max(0, J.ini + J.lim * 60000 - Date.now()); }
  function hms(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ':' + ('0' + Math.floor(s / 60) % 60).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
  function vProva() {
    var q = questao[J.qs[J.i]], f = Object.keys(J.r).length;
    return '<div class="q-topo"><b>Questão ' + (J.i + 1) + ' de ' + J.qs.length + '</b><span style="flex:1"></span><span class="relogio" id="relogio">' + hms(resta()) + '</span>' + bt('Entregar', 'entregar') + '</div><section class="caixa">' + corpoQ(q, J.r[q.id], true) +
      '<div class="bts">' + (J.i ? bt('Anterior', 'irq', J.i - 1) : '') + (J.i + 1 < J.qs.length ? bt('Próxima', 'irq', J.i + 1, 'p') : bt('Entregar a prova', 'entregar', '', 'p')) + '</div></section>' +
      '<section class="caixa"><h2>' + f + ' de ' + J.qs.length + ' respondidas</h2><div class="mapa">' + J.qs.map(function (id, i) { return '<button type="button" data-a="irq" data-v="' + i + '" class="' + (J.r[id] ? 'r' : '') + (i === J.i ? ' a' : '') + '" aria-label="Questão ' + (i + 1) + (J.r[id] ? ', respondida' : '') + '">' + (i + 1) + '</button>'; }).join('') + '</div></section>';
  }
  function entregar(tempoAcabou) {
    var vazias = J.qs.length - Object.keys(J.r).length;
    if (!tempoAcabou && !confirm(vazias ? 'Faltam ' + pl(vazias, 'questão', 'questões') + ' sem resposta. Entregar assim mesmo?' : 'Entregar a prova?')) return;
    var ok = 0; J.qs.forEach(function (id) { var r = J.r[id]; if (r) { var c = r === questao[id].g; ok += c ? 1 : 0; J.ts[id] = D.responder(id, r, c); } });
    J.xp = Math.round(J.qs.length / 2) + ok * 5; J.fim = true;
    D.e.sims.push({ u: Date.now(), n: J.qs.length, ok: ok, ex: J.ex || 0 }); ganhar(J.xp); D.salvar(); guardarProva(); desenhar(true);
  }
  function vFimProva(ok, n, p) {
    var cont = {}; J.qs.forEach(function (id) { var q = questao[id], c = cont[q.m] || (cont[q.m] = { n: 0, ok: 0 }); c.n++; c.ok += J.r[id] === q.g ? 1 : 0; });
    return cab(p >= 50 ? 'Você passaria nesta prova' : 'Ainda não foi desta vez', 'Acertou ' + ok + ' de ' + n + ' (' + p + '%). O mínimo é 50%.') + '<section class="caixa">' + barra(p, p >= 50 ? 'ok' : 'mal') + '<div class="rolagem"><table><tr><th>Matéria</th><th class="n">Acertos</th></tr>' + MATS.filter(function (m) { return cont[m.id]; }).map(function (m) { var c = cont[m.id]; return '<tr><td>' + m.nome + '</td><td class="n">' + c.ok + ' de ' + c.n + '</td></tr>'; }).join('') + '</table></div><div class="bts">' + bt('Fechar', 'fechar', '', 'p') + '</div></section>' + vRevisaoProva();
  }

  /* ---------- revisar (curva do esquecimento e cartões) ---------- */
  function vRevisar(idAula) {
    if (idAula && aula[idAula] && !(K && K.aula === idAula)) K = { fila: aula[idAula].cartoes.map(function (c, i) { return idAula + '#' + i; }), i: 0, vira: false, aula: idAula, feitos: 0 };
    if (!idAula && K && K.aula) K = null;
    if (K) return K.i < K.fila.length ? vCartao() : vFimCartoes();
    var c = cartoesHoje(), q = qsRevisar(), s = cab('Revisar', 'A gente esquece rápido o que estuda uma vez só. O site calcula quando você está quase esquecendo e traz o assunto de volta nesse dia.');
    s += '<div class="dupla"><section class="caixa"><h2>Cartões de memória</h2><p>Leia a pergunta, tente lembrar e só então veja a resposta.</p><p class="chance">' + c.length + '</p><p class="suave">para hoje</p><div class="bts">' + (c.length ? bt('Revisar cartões', 'cartoes', '', 'p') : '<span class="suave">' + (Object.keys(D.e.aulas).length ? 'Nada para hoje. Volte amanhã.' : 'Conclua uma aula para liberar os cartões dela.') + '</span>') + '</div></section>' +
      '<section class="caixa"><h2>Questões para rever</h2><p>Questões que você já fez e está na hora de testar de novo.</p><p class="chance">' + q.length + '</p><p class="suave">para hoje</p><div class="bts">' + (q.length ? bt('Rever questões', 'treino', 'rev', q.length && !c.length ? 'p' : '') : '<span class="suave">Nada para hoje.</span>') + '</div></section></div>';
    return s + curva();
  }
  function curva() {
    var v = []; var mq = D.memoria(); Object.keys(mq).forEach(function (k) { v.push(mq[k]); }); Object.keys(D.e.c).forEach(function (k) { v.push(D.e.c[k]); });
    if (v.length < 5) return '';
    var W = 640, H = 220, x0 = 44, y0 = 14, w = W - x0 - 12, h = H - y0 - 34, t = Date.now(), pts = [], i;
    function X(d) { return x0 + w * d / 30; } function Y(r) { return y0 + h * (1 - r); }
    for (i = 0; i <= 30; i++) pts.push(X(i).toFixed(1) + ',' + Y(media(v, t + i * 864e5)).toFixed(1));
    var a = Math.round(media(v, t) * 100), b = Math.round(media(v, t + 30 * 864e5) * 100);
    var lista = AULAS.map(function (x) { return { a: x, r: media(memoriaAula(x.id)) }; }).filter(function (x) { return x.r !== null; }).sort(function (x, y) { return x.r - y.r; }).slice(0, 5);
    return '<section class="caixa"><h2>Sua curva do esquecimento</h2><p>Hoje você lembra de cerca de <b>' + a + '%</b> do que estudou. Sem revisar, em 30 dias cai para <b>' + b + '%</b>.</p><svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Memória hoje ' + a + '%, em 30 dias sem revisar ' + b + '%">' +
      [0, 50, 100].map(function (g) { return '<line x1="' + x0 + '" x2="' + (W - 12) + '" y1="' + Y(g / 100) + '" y2="' + Y(g / 100) + '" stroke="var(--linha)"/><text x="' + (x0 - 8) + '" y="' + (Y(g / 100) + 4) + '" text-anchor="end">' + g + '%</text>'; }).join('') +
      [0, 10, 20, 30].map(function (d) { return '<text x="' + X(d) + '" y="' + (H - 10) + '" text-anchor="' + (d === 0 ? 'start' : d === 30 ? 'end' : 'middle') + '">' + (d ? d + ' dias' : 'hoje') + '</text>'; }).join('') +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="var(--carteira)" stroke-width="3" stroke-linejoin="round"/></svg><h3 style="margin-top:14px">Assuntos que você está esquecendo primeiro</h3><ul class="lista">' + lista.map(function (x) { return '<li><a class="linha" href="#/aula/' + x.a.id + '"><span class="m"><span class="t">' + esc(x.a.t) + '</span><span class="s">' + mat[x.a.m].nome + '</span></span><span class="f">' + Math.round(x.r * 100) + '%</span></a></li>'; }).join('') + '</ul></section>';
  }
  function vCartao() {
    var c = cartoes[K.fila[K.i]], m = D.e.c[c.id], lim = diasProva(), s = '<div class="centro"><div class="q-topo"><b>' + (K.i + 1) + ' de ' + K.fila.length + '</b>' + barra(pct(K.i, K.fila.length)) + bt('Parar', 'pararcartoes', '', 'simples') + '</div></div><section class="caixa cartao"><span class="suave peq">' + mat[aula[c.a].m].nome + ', ' + esc(aula[c.a].t) + '</span><p class="fr">' + c.f + '</p>';
    if (!K.vira) return s + '</section><div class="centro bts" style="justify-content:center">' + bt('Mostrar resposta', 'virar', '', 'p g') + '</div>';
    function q(n) { var d = M.intervalo(m, n, Date.now(), lim); return d === 0 ? 'de novo hoje' : d === 1 ? 'volta amanhã' : 'volta em ' + d + ' dias'; }
    return s + '<div class="vs">' + c.v + '</div></section><p class="suave" style="text-align:center">Você lembrou?</p><div class="notas">' + ['Não', 'Com esforço', 'Sim', 'Fácil'].map(function (t, n) { return bt('<span>' + t + '</span><small>' + q(n) + '</small>', 'nota', n, n === 2 ? 'p' : ''); }).join('') + '</div>';
  }
  function vFimCartoes() { var a = K.aula; return cab('Cartões em dia', 'Você revisou ' + pl(K.feitos, 'cartão', 'cartões') + '. Eles voltam no dia certo.') + '<div class="bts"><a class="bt p" href="#/">Ir para o início</a>' + (a ? '<a class="bt" href="#/materia/' + aula[a].m + '">Próxima aula de ' + mat[aula[a].m].nome + '</a>' : '') + '</div>'; }

  /* ---------- plano ---------- */
  function vPlano(sub) {
    var p = D.e.plano; if (!p || sub === 'editar') return formPlano(p || {});
    var x = plano(), e = x.estimativa, porSem = {}, h = hoje();
    x.agenda.forEach(function (d) { (porSem[d.sem] = porSem[d.sem] || []).push(d); });
    var essN = x.selecionados.length, f = x.selecionados.filter(function (a) { return D.e.aulas[a.id]; }).length;
    var s = cab('Meu plano', 'Prova em ' + br(p.prova) + ', ' + tempo(p.min) + ' por dia, ' + pl(p.dias.length, 'dia', 'dias') + ' por semana.') + '<section class="caixa"><h2>' + (p.modo === 'aprovacao' ? 'Só para passar' : 'Estudo completo') + '</h2>' + barra(pct(f, essN), 'ok') + '<p>' + f + ' de ' + essN + ' aulas do plano feitas.' + (p.modo === 'aprovacao' ? ' Estas são as aulas que mais caem; as outras ' + (AULAS.length - essN) + ' ficaram de fora para você não perder tempo.' : '') + '</p>';
    if (x.fora.length) s += '<p class="bloco peg">Com esse tempo, <b>' + pl(x.fora.length, 'aula fica', 'aulas ficam') + ' de fora</b>. Para caber tudo, estude perto de ' + tempo(Math.ceil(x.necessario / 15) * 15) + ' por dia' + (p.modo === 'completo' ? ' ou mude para o modo "Só para passar"' : '') + '.</p>';
    if (EXAMES.length) s += '<p class="suave">Cumprindo o plano com 75% de acerto no que estudar, a conta dá cerca de <b>' + e.acertos + ' acertos</b> (precisa de 40). É uma projeção, não uma promessa.</p>';
    s += '<div class="bts"><a class="bt" href="#/plano/editar">Mudar meu plano</a></div></section><section class="caixa"><h2>Calendário</h2><p class="suave">Se você atrasar ou adiantar, ele se ajusta sozinho.</p>' + Object.keys(porSem).map(function (k, i) {
      var ds = porSem[k], reta = ds.some(function (d) { return d.fase === 'reta'; });
      return '<details' + (i === 0 ? ' open' : '') + '><summary>Semana ' + (i + 1) + (reta ? ' <span class="selo v">Reta final</span>' : '') + ' <span class="suave" style="font-weight:400">' + br(ds[0].d).slice(0, 5) + ' a ' + br(ds[ds.length - 1].d).slice(0, 5) + '</span></summary>' + ds.map(function (d) { return '<div class="dia' + (d.d === h ? ' hoje' : '') + '"><span class="q">' + (d.d === h ? 'Hoje' : curta(d.d)) + '</span><ul>' + d.itens.map(function (i) { return '<li>' + nomeTarefa(i)[0] + (i.min ? ' <span class="suave">' + tempo(i.min) + '</span>' : '') + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</details>';
    }).join('') + '</section>'; return s;
  }
  function op(tipo, nome, v, txt, on) { return '<label class="op"><input type="' + tipo + '" name="' + nome + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + txt + '</span></label>'; }
  function formPlano(p) {
    var h = hoje(), fut = PROVAS.filter(function (x) { return x.data > h; }), dias = p.dias || [1, 2, 3, 4, 5], min = p.min || 60, qd = p.prova && !fut.some(function (x) { return x.data === p.prova; });
    return cab(p.prova ? 'Mudar meu plano' : 'Montar meu plano', 'Responda e pronto. Dá para mudar depois.') + '<form class="caixa" data-f="plano">' +
      '<fieldset><legend>1. Quando você vai fazer a prova?</legend><div class="ops">' + fut.map(function (x, i) { return op('radio', 'quando', x.data, '<b>' + x.n + 'º Exame</b><small>' + br(x.data) + '</small>', p.prova ? p.prova === x.data : i === (fut.length > 1 && M.diasEntre(h, fut[0].data) < 30 ? 1 : 0)); }).join('') + '</div>' +
      '<p style="margin:14px 0 8px">Ou diga em quantos meses:</p><div class="ops">' + [1, 2, 3, 4, 5, 6, 8, 10, 12].map(function (n) { return op('radio', 'quando', 'm' + n, n === 1 ? '1 mês' : n + ' meses'); }).join('') + (qd ? op('radio', 'quando', p.prova, br(p.prova), true) : '') + '</div></fieldset>' +
      '<fieldset><legend>2. O que você quer?</legend><div class="ops larga">' + op('radio', 'modo', 'aprovacao', '<b>Só passar na OAB</b><small>Estuda apenas os assuntos que mais caem.</small>', p.modo !== 'completo') + op('radio', 'modo', 'completo', '<b>Estudar tudo</b><small>Todas as aulas, de todas as matérias.</small>', p.modo === 'completo') + '</div></fieldset>' +
      '<fieldset><legend>3. Quanto tempo por dia?</legend><div class="ops">' + [30, 45, 60, 90, 120, 180, 240].map(function (n) { return op('radio', 'min', n, tempo(n), n === min); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>4. Em quais dias?</legend><div class="ops">' + [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']].map(function (d) { return op('checkbox', 'dias', d[0], d[1], dias.indexOf(d[0]) >= 0); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>5. Tem mais dificuldade em alguma? <span class="suave" style="font-weight:400">(opcional)</span></legend><div class="ops">' + MATS.map(function (m) { return op('checkbox', 'dificeis', m.id, m.nome, (p.dificeis || []).indexOf(m.id) >= 0); }).join('') + '</div></fieldset>' +
      '<button class="bt p g">' + (p.prova ? 'Salvar plano' : 'Criar meu plano') + '</button></form>';
  }

  /* ---------- desempenho ---------- */
  function vDesempenho() {
    var h = D.e.h, ok = h.reduce(function (a, x) { return a + x.ok; }, 0), pm = porMateria(), n = M.nivel(D.xp());
    var s = cab('Desempenho', 'Como você está indo e onde vale a pena focar.') + '<section class="caixa numeros"><div><b>' + h.length + '</b><span>questões feitas</span></div><div><b>' + pct(ok, h.length) + '%</b><span>de acerto</span></div><div><b>' + Object.keys(D.e.aulas).length + '</b><span>aulas concluídas</span></div><div><b>' + D.sequencia() + '</b><span>dias seguidos</span></div></section>' +
      '<div class="dupla"><section class="caixa">' + caixaChance() + '</section><section class="caixa"><h2>Metas</h2>' + metas() + '</section></div>' +
      '<section class="caixa"><h2>Por matéria</h2>' + (h.length ? '<div class="rolagem"><table><tr><th>Matéria</th><th class="n">Peso na prova</th><th class="n">Feitas</th><th class="n">Acerto</th></tr>' + MATS.slice().sort(function (a, b) { function g(m) { var x = pm[m.id]; return x ? m.qtd * (1 - x.ok / x.n) : -1; } return g(b) - g(a); }).map(function (m) { var x = pm[m.id]; return '<tr><td><a href="#/materia/' + m.id + '">' + m.nome + '</a></td><td class="n">' + m.qtd + '</td><td class="n">' + (x ? x.n : 0) + '</td><td class="n">' + (x ? '<span class="selo ' + (x.ok / x.n >= 0.5 ? 'ok' : 'v') + '">' + pct(x.ok, x.n) + '%</span>' : '-') + '</td></tr>'; }).join('') + '</table></div><p class="suave peq">No topo estão as matérias em que melhorar rende mais pontos.</p>' : '<p>Responda algumas questões para ver seus números aqui.</p>') + '</section>' +
      caixaTecnicas() + '<section class="caixa"><h2>Nível ' + n.n + ': ' + n.titulo + '</h2>' + barra(n.pct) + '<p class="suave">Faltam ' + n.falta + ' pontos para o nível ' + (n.n + 1) + '. Você ganha pontos ao estudar, responder e revisar.</p></section>' +
      '<section class="caixa"><h2>Insígnias</h2><div class="insignias">' + INSIGNIAS.map(function (i) { var t = i[2](); return '<div class="insignia ' + (t ? 'tem' : '') + '">' + ic('medalha') + '<span><b>' + i[0] + '</b><small>' + (t ? 'Conquistada' : i[1]) + '</small></span></div>'; }).join('') + '</div></section>';
    return s;
  }

  /* ---------- histórico ---------- */
  var FH = { m: '', t: '', n: 30 };
  function doHistorico() { return D.e.h.filter(function (x) { var q = questao[x.q]; return q && (!FH.m || q.m === FH.m) && (!FH.t || (FH.t === 'erros') === !x.ok); }).reverse(); }
  function vHistorico() {
    var v = doHistorico(), s = cab('Histórico de questões', 'Tudo o que você respondeu. O que você excluir deixa de contar no desempenho, na chance de aprovação e nas revisões.');
    if (!D.e.h.length) return s + '<section class="caixa"><p>Nenhuma questão no histórico.</p><div class="bts"><a class="bt p" href="#/questoes">Fazer questões</a></div></section>';
    s += '<section class="caixa"><div class="filtros"><label>Matéria<select class="campo" data-h="m"><option value="">Todas</option>' + MATS.map(function (m) { return '<option value="' + m.id + '"' + (FH.m === m.id ? ' selected' : '') + '>' + m.nome + '</option>'; }).join('') + '</select></label><label>Mostrar<select class="campo" data-h="t"><option value="">Certas e erradas</option><option value="erros"' + (FH.t === 'erros' ? ' selected' : '') + '>Só as que errei</option><option value="certas"' + (FH.t === 'certas' ? ' selected' : '') + '>Só as que acertei</option></select></label></div></section>';
    s += '<section class="caixa"><h2>' + pl(v.length, 'resposta', 'respostas') + '</h2><ul class="lista">' + v.slice(0, FH.n).map(function (x) {
      var q = questao[x.q]; return '<li class="linha"><span class="selo ' + (x.ok ? 'ok">Certa' : 'v">Errada') + '</span><span class="m"><span class="t">' + mat[q.m].nome + (aula[q.a] ? ': ' + esc(aula[q.a].t) : '') + '</span><span class="s">' + q.ex + 'º Exame, questão ' + q.n + ', ' + new Date(x.u).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</span></span><span class="f">' + bt('Ver', 'verq', q.id, 'simples') + bt('Excluir', 'exc1', x.u, 'simples') + '</span></li>';
    }).join('') + '</ul>' + (v.length > FH.n ? '<div class="bts">' + bt('Mostrar mais', 'maish') + '</div>' : '') + '</section>' +
      '<section class="caixa"><h2>Limpar</h2><p>Suas aulas, cartões e pontos continuam guardados. Não dá para desfazer.</p><div class="bts">' + ((FH.m || FH.t) && v.length ? bt('Excluir estas ' + v.length, 'excfiltro', '', 'perigo') : '') + bt('Excluir todo o histórico', 'exctudo', '', 'perigo') + '</div></section>';
    return s;
  }

  /* ---------- conta ---------- */
  function vConta() {
    var e = D.e, s = cab('Minha conta');
    s += '<section class="caixa"><h2>Salvar na nuvem</h2>' + (!D.configurado() ? '<p>Seu progresso está salvo só neste aparelho. Para usar no celular e no computador, conecte o Firebase (passo a passo no arquivo LEIA-ME).</p>' :
      D.usuario ? '<p>Você entrou como <b>' + esc(D.usuario.email) + '</b>. ' + ({ salvo: 'Tudo salvo.', salvando: 'Salvando...', conectando: 'Conectando...', erro: 'Sem conexão com a nuvem agora. O progresso está guardado neste aparelho.' }[D.nuvem] || '') + '</p><div class="bts">' + bt('Sair', 'sair') + '</div>' :
      '<p>Entre com sua conta Google para usar o mesmo progresso no celular e no computador.</p><div class="bts">' + bt('Entrar com Google', 'entrar', '', 'p') + '</div>') + '</section>';
    s += '<form class="caixa" data-f="perfil"><h2>Seus dados</h2><div class="filtros"><label>Como quer ser chamado<input class="campo" name="nome" maxlength="30" autocomplete="given-name" value="' + esc(e.perfil.nome) + '"></label><label>Meta de questões por dia<input class="campo" type="number" name="meta" min="1" max="200" value="' + (e.plano ? e.plano.meta : 10) + '"' + (e.plano ? '' : ' disabled') + '></label>' +
      '</div><div class="bts"><button class="bt p">Salvar</button></div></form>';
    s += '<section class="caixa"><h2>Cópia de segurança</h2><p>Guarde seu progresso em um arquivo ou leve os cartões para o Anki.</p><div class="bts">' + bt('Baixar progresso', 'baixar') + bt('Trazer progresso', 'trazer') + bt('Baixar cartões para o Anki', 'anki') + '<input type="file" id="arq" accept=".json" hidden></div></section>' +
      '<section class="caixa"><h2>Recomeçar</h2><p>Apaga aulas feitas, histórico, cartões, pontos e plano.' + (D.usuario ? ' Vale também para a nuvem.' : '') + '</p><div class="bts">' + bt('Recomeçar do zero', 'recomecar', '', 'perigo') + (D.usuario ? bt('Excluir minha conta', 'apagarconta', '', 'perigo') : '') + '</div></section>';
    return s + rodape();
  }
  function vMais() { return cab('Mais') + '<section class="caixa"><ul class="lista">' + [['simulado', 'Simulado', 'Prova com tempo'], ['plano', 'Meu plano', 'Calendário até a prova'], ['desempenho', 'Desempenho', 'Acertos, chance de aprovação e insígnias'], ['historico', 'Histórico', 'Questões feitas, com opção de excluir'], ['conta', 'Minha conta', 'Entrar, metas e cópia de segurança'], ['fontes', 'De onde vem o conteúdo', 'Provas e leis oficiais']].map(function (x) { return '<li><a class="linha" href="#/' + x[0] + '"><span class="m"><span class="t">' + x[1] + '</span><span class="s">' + x[2] + '</span></span></a></li>'; }).join('') + '</ul></section>'; }
  function vFontes() {
    return cab('De onde vem o conteúdo') + '<section class="caixa aula"><h2>Questões</h2><p>São das provas da 1ª fase do Exame de Ordem Unificado, aplicadas pela FGV, com o gabarito definitivo. Cada questão mostra o exame e o número. Questões anuladas ficaram de fora. Os comentários foram escritos para este site.</p><ul>' + EXAMES.map(function (e) { return '<li>' + e.n + 'º Exame, de ' + br(e.data) + (e.prova ? ': <a href="' + esc(e.prova) + '" target="_blank" rel="noopener">prova</a> e <a href="' + esc(e.gabarito) + '" target="_blank" rel="noopener">gabarito</a>' : '') + (e.anuladas && e.anuladas.length ? ' (anuladas: ' + e.anuladas.join(', ') + ')' : '') + '</li>'; }).join('') + '</ul><h2>Leis</h2><p>As aulas foram escritas a partir do texto das leis no <a href="https://www.planalto.gov.br/ccivil_03/" target="_blank" rel="noopener">site do Planalto</a>, consultado em ' + br(window.CONSULTA_LEIS) + '. As leis mudam: na dúvida, confira pelo link que aparece em cada aula.</p><h2>Quantas questões por matéria</h2><p>É o padrão observado nas provas recentes. O edital não garante essa divisão.</p></section>';
  }
  function vNada() { return cab('Página não encontrada') + '<a class="bt p" href="#/">Ir para o início</a>'; }

  /* ---------- rotas ---------- */
  function rota() { return location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); }
  var jaFoi = false;     // muda de tela na hora, sem esperar o navegador avisar que o endereço mudou
  function ir(r) { if (location.hash !== '#/' + r) { jaFoi = true; location.hash = '#/' + r; } desenhar(true); }
  function desenhar(topo) {
    var r = rota(), v = { '': vInicio, estudar: vEstudar, materia: vMateria, aula: vAula, questoes: vQuestoes, revisar: vRevisar, simulado: vSimulado, plano: vPlano, desempenho: vDesempenho, historico: vHistorico, conta: vConta, mais: vMais, fontes: vFontes, fgv: vFgv }[r[0]] || vNada;
    if (r[0] === 'questoes' && J && J.modo === 'treino' && J.fim) v = vResultado;
    tela.innerHTML = v(r[1]); moldura(r[0]);
    document.title = (r[0] ? tela.querySelector('h1') ? tela.querySelector('h1').textContent + ' | ' : '' : '') + 'Carteira Logo Ali';
    if (topo) { window.scrollTo(0, 0); tela.focus({ preventScroll: true }); }
    clearInterval(relogio);
    if (r[0] === 'simulado' && J && J.modo === 'prova' && !J.fim) relogio = setInterval(function () { var x = resta(), e = document.getElementById('relogio'); if (e) e.textContent = hms(x); if (!x) { clearInterval(relogio); avisar('Tempo esgotado. Prova entregue.'); entregar(true); } }, 1000);
  }
  function baixar(nome, txt, tipo) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function semTags(t) { return t.replace(/[\t\n]/g, ' '); }

  /* ---------- ações ---------- */
  var A = {
    treino: function (v) {
      if (v === 'rev') return iniciar(sortear(qsRevisar(), 10), {});
      var t = v.split(':');
      if (t[0] === 'a') iniciar(sortear(qsAula[t[1]], 5), { aula: t[1] }); else iniciar(sortear(QS.filter(function (q) { return q.m === t[1]; }), 10), { m: t[1] });
    },
    /* sessão curta: primeiro o que ele está esquecendo, depois o que já estudou, depois o que mais cai */
    rapida: function () {
      var m = D.memoria(), v = sortear(qsRevisar(), 5), tem = {}; v.forEach(function (q) { tem[q.id] = 1; });
      function junta(f) { if (v.length < 5) sortear(QS.filter(function (q) { return !tem[q.id] && f(q); }), 5 - v.length).forEach(function (q) { tem[q.id] = 1; v.push(q); }); }
      junta(function (q) { return D.e.aulas[q.a] && !m[q.id]; }); junta(function (q) { return q.m === 'etica' && !m[q.id]; }); junta(function () { return true; });
      iniciar(v, { rapida: 1 });
    },
    tecnica: function (p) { iniciar(sortear(QS.filter(function (q) { return q.p === p; }), 10), { p: p }); },
    parte: function (v) { var x = v.split(':'); lugar(x[0], +x[1]); desenhar(true); },
    inteira: function (v) { D.e.perfil.inteira = v === '1' ? 1 : 0; D.salvar(); desenhar(true); },
    largar: function () { J = null; guardarProva(); desenhar(true); },
    reforco: function () {   // sorteia dando preferência às matérias com mais pontos a ganhar
      var pm = porMateria(), ms = MATS.slice().sort(function (a, b) { function g(m) { var x = pm[m.id] || { n: 0, ok: 0 }; return m.qtd * (1 - (x.ok + 2) / (x.n + 5)); } return g(b) - g(a); }).slice(0, 5).map(function (m) { return m.id; });
      iniciar(sortear(QS.filter(function (q) { return ms.indexOf(q.m) >= 0; }), 10), {});
    },
    marcar: function (l) { var q = J.qs[J.i]; if (J.modo === 'prova') { J.r[q] = l; guardarProva(); } else J.sel = l; if (J.risco[q]) delete J.risco[q][l]; guardarProva(); desenhar(); },
    riscar: function (l) { var q = J.qs[J.i], r = J.risco[q] = J.risco[q] || {}; r[l] = !r[l]; if (r[l]) { if (J.sel === l) J.sel = null; if (J.modo === 'prova' && J.r[q] === l) delete J.r[q]; } guardarProva(); desenhar(); },
    responder: function () {
      if (!J.sel) return; var q = questao[J.qs[J.i]], ok = J.sel === q.g, rep = D.e.h.some(function (x) { return x.q === q.id && x.u >= inicioHoje(); });
      J.r[q.id] = J.sel; J.sel = null; J.seq = ok ? J.seq + 1 : 0; var g = M.xpResposta(ok, J.seq, rep); J.xp += g; ganhar(g); J.ts[q.id] = D.responder(q.id, J.r[q.id], ok); guardarProva();
      desenhar(); var e = document.getElementById('resp'); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); }
    },
    naocontar: function (id) { D.excluir([J.ts[id]]); delete J.ts[id]; guardarProva(); avisar('Resposta retirada do histórico.'); desenhar(); },
    proxima: function () {
      if (J.i + 1 < J.qs.length) J.i++; else { J.fim = true; if (J.aula) concluir(J.aula); } guardarProva(); desenhar(true);
    },
    parar: function () { if (Object.keys(J.r).length) { J.qs = J.qs.filter(function (id) { return J.r[id]; }); J.fim = true; } else J = null; guardarProva(); desenhar(true); },
    mais: function () {
      var feitas = {}; J.qs.forEach(function (id) { feitas[id] = 1; });
      if (J.aula) { var a = aula[J.aula], v = qsAula[a.id].filter(function (q) { return !feitas[q.id] && !D.memoria()[q.id]; }); if (v.length) return iniciar(sortear(v, 5), { aula: a.id }); return iniciar(sortear(QS.filter(function (q) { return q.m === a.m && !feitas[q.id]; }), 5), { m: a.m }); }
      if (J.rapida) return A.rapida();
      function busca(as, m, p) { return QS.filter(function (q) { return (!m || q.m === m) && (!as || q.a === as) && (!p || q.p === p) && !feitas[q.id]; }); }
      var n = Math.max(5, J.qs.length), v2 = busca(J.as, J.m, J.p);
      if (v2.length) return iniciar(sortear(v2, n), { m: J.m, as: J.as, p: J.p });
      avisar(J.as ? 'Você já fez todas deste assunto. Agora, outras de ' + mat[J.m].nome + '.' : 'Você já fez todas com esse filtro. Agora, questões de todas as matérias.');
      v2 = J.as ? busca('', J.m) : busca(); iniciar(sortear(v2.length ? v2 : QS, n), J.as && v2.length ? { m: J.m } : {});
    },
    refazer: function () { iniciar(J.qs.filter(function (id) { return J.r[id] && J.r[id] !== questao[id].g; }).map(function (id) { return questao[id]; }), { m: J.m, as: J.as, p: J.p }); },
    concluir: function (id) { concluir(id); ir('revisar/' + id); },
    fechar: function () { J = null; guardarProva(); desenhar(true); },
    sim: function (n) { var q = M.simuladoProporcional(QS, MATS, +n, D.memoria()); iniciar(q, { modo: 'prova', lim: q.length * 3.75 }); },
    provareal: function (ex) { var q = QS.filter(function (x) { return x.ex === +ex; }).sort(function (a, b) { return a.n - b.n; }); if (confirm('A prova completa leva até 5 horas. Você pode fechar e voltar, mas o tempo continua correndo. Começar?')) iniciar(q, { modo: 'prova', lim: 300, ex: +ex }); },
    irq: function (i) { J.i = +i; guardarProva(); desenhar(true); }, entregar: function () { entregar(false); },
    cartoes: function () { K = { fila: cartoesHoje(), i: 0, vira: false, feitos: 0 }; desenhar(true); }, virar: function () { K.vira = true; desenhar(); }, pararcartoes: function () { K = null; ir('revisar'); },
    nota: function (n) { var id = K.fila[K.i]; n = +n; D.e.c[id] = M.revisar(D.e.c[id], n, Date.now(), diasProva()); if (n === 0) K.fila.push(id); else { K.feitos++; ganhar(2); } K.i++; K.vira = false; D.salvar(); desenhar(true); },
    exc1: function (u) { D.excluir([+u]); avisar('Excluída do histórico.'); desenhar(); },
    excfiltro: function () { var v = doHistorico(); if (confirm('Excluir ' + v.length + ' respostas do histórico?')) { D.excluir(v.map(function (x) { return x.u; })); FH.m = FH.t = ''; desenhar(true); } },
    exctudo: function () { if (confirm('Excluir todo o histórico de questões e simulados? Não dá para desfazer.')) { D.zerarHistorico(); avisar('Histórico apagado.'); desenhar(true); } },
    maish: function () { FH.n += 30; desenhar(); }, verq: function (id) { iniciar([questao[id]], {}); },
    entrar: function () { D.entrar().catch(function (e) { avisar(e && e.code === 'auth/unauthorized-domain' ? 'Falta autorizar este endereço no Firebase (passo 6 do LEIA-ME).' : 'Não foi possível entrar. Tente de novo.'); }); },
    sair: function () { D.sair().then(function () { J = K = null; guardarProva(); ir(''); }).catch(function () { avisar('Sem conexão. Tente sair quando a internet voltar, para não perder progresso.'); }); },
    baixar: function () { baixar('PROGRESSO CARTEIRA LOGO ALI.json', D.exportar(), 'application/json'); }, trazer: function () { document.getElementById('arq').click(); },
    anki: function () { baixar('CARTOES OAB PARA ANKI.txt', '#separator:tab\n#html:true\n#deck:Carteira Logo Ali\n#tags column:3\n' + Object.keys(cartoes).map(function (k) { var c = cartoes[k]; return semTags(c.f) + '\t' + semTags(c.v) + '\t' + mat[aula[c.a].m].nome.replace(/ /g, '_'); }).join('\n'), 'text/plain;charset=utf-8'); avisar('No Anki: Arquivo, Importar, e escolha o arquivo baixado.'); },
    recomecar: function () { if (confirm('Apagar todo o seu progresso e começar do zero? Não dá para desfazer.')) { J = K = null; guardarProva(); D.recomecar().then(function () { avisar('Pronto. Começando do zero.'); ir(''); }); } },
    apagarconta: function () { if (confirm('Excluir sua conta e tudo o que está salvo na nuvem? Não dá para desfazer.')) D.apagarConta().then(function () { J = K = null; guardarProva(); ir(''); }).catch(function () { avisar('Por segurança, saia, entre de novo e repita a exclusão.'); }); }
  };
  function concluir(id) { lugar(id, 0); if (!D.e.aulas[id]) { D.e.aulas[id] = Date.now(); ganhar(20); D.salvar(); } }

  document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b.dataset.v); });
  document.addEventListener('change', function (e) {
    var h = e.target.dataset && e.target.dataset.h; if (h) { FH[h] = e.target.value; FH.n = 30; desenhar(); }
    if (e.target.dataset && e.target.dataset.m) {
      var sa = e.target.form.elements.a, as = AULAS.filter(function (a) { return a.m === e.target.value && a.nq; });
      sa.disabled = !as.length; sa.innerHTML = '<option value="">' + (as.length ? 'Todos os assuntos' : 'Escolha a matéria antes') + '</option>' + as.map(function (a) { return '<option value="' + a.id + '">' + esc(a.t) + ' (' + a.nq + ')</option>'; }).join('');
    }
    if (e.target.id === 'arq' && e.target.files[0]) e.target.files[0].text().then(function (t) { D.importar(t); avisar('Progresso recuperado.'); }).catch(function () { avisar('Este arquivo não é uma cópia do site.'); });
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); var t = e.target.dataset.f, f = new FormData(e.target);
    if (t === 'questoes') {
      var m = D.memoria(), v = QS.filter(function (q) { return (!f.get('m') || q.m === f.get('m')) && (!f.get('a') || q.a === f.get('a')) && (!f.get('ex') || q.ex === +f.get('ex')) && (f.get('t') === 'novas' ? !m[q.id] : f.get('t') === 'erros' ? m[q.id] && !m[q.id].ok : true); });
      iniciar(sortear(v, +f.get('n')), { m: f.get('m') || undefined, as: f.get('a') || undefined });
    } else if (t === 'plano') {
      var q = f.get('quando'), dias = f.getAll('dias').map(Number); if (!q) return avisar('Escolha quando é a prova.'); if (!dias.length) return avisar('Escolha pelo menos um dia da semana.');
      var min = +f.get('min'), ant = D.e.plano;
      var prova = q[0] === 'm' ? M.somaDias(hoje(), Math.round(+q.slice(1) * 30.4)) : q;
      D.e.plano = { prova: prova, inicio: ant && ant.prova === prova && ant.inicio ? ant.inicio : hoje(), modo: f.get('modo'), min: min, dias: dias, dificeis: f.getAll('dificeis'), meta: ant && ant.min === min ? ant.meta : Math.max(5, Math.round(min / 6)) };
      D.salvar(); avisar('Plano pronto.'); ir(ant ? 'plano' : '');
    } else if (t === 'perfil') {
      var p = D.e.perfil; p.nome = f.get('nome').trim(); if (D.e.plano) D.e.plano.meta = Math.max(1, Math.min(200, +f.get('meta') || 10));
      D.salvar(); avisar('Salvo.'); desenhar();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; var r = rota()[0], k = e.key.toUpperCase();
    if ((r === 'questoes' || r === 'simulado') && J && !J.fim) { var q = J.qs[J.i], ab = J.modo === 'prova' || !J.r[q]; if (ab && L.indexOf(k) >= 0 && k.length === 1) A.marcar(k); else if (k === 'ENTER' && J.modo === 'treino' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { if (J.r[q]) A.proxima(); else A.responder(); } }
    else if (r === 'revisar' && K && K.i < K.fila.length && e.target.tagName !== 'BUTTON') { if (!K.vira && (k === ' ' || k === 'ENTER')) { e.preventDefault(); A.virar(); } else if (K.vira && '1234'.indexOf(k) >= 0) A.nota(+k - 1); }
  });
  window.addEventListener('hashchange', function () { if (jaFoi) { jaFoi = false; return; } desenhar(true); });
  D.aoMudar(function (soEstado) {
    var r = rota()[0];
    if (soEstado ? r !== 'conta' : false) return;
    if ((J && !J.fim && (r === 'questoes' || r === 'simulado')) || (K && r === 'revisar') || (r !== 'conta' && tela.querySelector('form')) || /INPUT|SELECT/.test((document.activeElement || {}).tagName || '')) return moldura(r);
    desenhar();
  });

  try { var g = JSON.parse(localStorage.getItem('cla-prova')); if (g && Array.isArray(g.qs) && g.qs.length && g.qs[g.i] && g.qs.every(function (id) { return questao[id]; }) && (!g.aula || aula[g.aula]) && (g.modo === 'prova' || Date.now() - g.ini < 3 * 864e5)) J = g; } catch (e) { /* sem prova pendente */ }
  desenhar(); D.iniciar();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () { /* sem uso offline */ });
})();
