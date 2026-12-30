/* CARTEIRA LOGO ALI — motor do jogo (sem interface).
   Níveis, curva do esquecimento, escolha de questões e plano de estudos. */
(function (raiz) {
  'use strict';
  var DIA = 86400000;

  /* ---------- datas (sempre no fuso do aluno) ---------- */
  function chave(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function deChave(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function somaDias(k, n) { var d = deChave(k); d.setDate(d.getDate() + n); return chave(d); }
  function diasEntre(a, b) { return Math.round((deChave(b) - deChave(a)) / DIA); }

  /* ---------- níveis ---------- */
  var TITULOS = [
    [1, 'Calouro'], [3, 'Monitor de turma'], [5, 'Estagiário'], [8, 'Estagiário de fórum'],
    [11, 'Pesquisador de biblioteca'], [14, 'Formando'], [17, 'Bacharel'], [20, 'Examinando'],
    [24, 'Aprovado na 1ª fase'], [28, 'Carteira na mão']
  ];
  function xpDoNivel(n) { return 50 * n * (n - 1); }          // XP total para chegar ao nível n
  function nivel(xp) {
    var n = 1; while (xp >= xpDoNivel(n + 1)) n++;
    var t = TITULOS[0][1]; TITULOS.forEach(function (x) { if (n >= x[0]) t = x[1]; });
    var ini = xpDoNivel(n), fim = xpDoNivel(n + 1);
    return { n: n, titulo: t, ini: ini, fim: fim, falta: fim - xp, pct: Math.round(100 * (xp - ini) / (fim - ini)) };
  }
  /* pontos: acertar vale mais; errar também ensina; repetir no mesmo dia quase não pontua */
  function xpResposta(acertou, sequencia, repetidaHoje) {
    if (repetidaHoje) return acertou ? 1 : 0;
    if (!acertou) return 2;
    return 10 + Math.min(5, Math.max(0, (sequencia || 0) - 1));
  }

  /* ---------- curva do esquecimento ----------
     s = "força" da memória: em quantos dias a chance de lembrar cai para 90%.
     Chance de lembrar depois de t dias: R = (1 + 19/81 * t/s) ^ -0,5  */
  function lembranca(m, agora) {
    if (!m) return 0;
    var t = Math.max(0, ((agora || Date.now()) - m.u) / DIA);
    return Math.pow(1 + (19 / 81) * (t / m.s), -0.5);
  }
  var INICIO = [0.4, 1, 3, 7], FATOR = [0, 1.3, 2.2, 3.2];
  /* nota: 0 errei, 1 difícil, 2 bom, 3 fácil. limite = dias até a prova */
  function revisar(m, nota, agora, limite) {
    agora = agora || Date.now();
    var s;
    if (!m) s = INICIO[nota];
    else if (nota === 0) s = Math.max(0.4, Math.min(3, m.s * 0.25));   // errou: a memória volta quase ao começo
    else {
      var r = lembranca(m, agora), t = (agora - m.u) / DIA;
      // revisar cedo demais quase não fortalece; revisar perto de esquecer fortalece mais
      var ganho = t < 0.5 ? 1.05 : FATOR[nota] * (1 + (1 - r));
      s = Math.min(365, m.s * ganho);
    }
    var espera = nota === 0 ? 0 : Math.max(1, Math.round(s));
    if (limite > 1 && espera >= limite) espera = Math.max(1, limite - 1);   // nada marcado para depois da prova
    return { s: Math.round(s * 100) / 100, u: agora, p: somaDias(chave(new Date(agora)), espera),
      n: (m ? m.n : 0) + 1, e: (m ? m.e : 0) + (nota === 0 ? 1 : 0) };
  }
  function intervalo(m, nota, agora, limite) {
    var x = revisar(m, nota, agora, limite); return diasEntre(chave(new Date(x.u)), x.p);
  }
  function vencido(m, hoje) { return !!m && m.p <= hoje; }

  /* ---------- sorteio ---------- */
  function embaralhar(v, rnd) {
    v = v.slice(); rnd = rnd || Math.random;
    for (var i = v.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = v[i]; v[i] = v[j]; v[j] = t; }
    return v;
  }
  /* ordem: nunca vistas, depois as que o aluno está esquecendo, depois as demais */
  function escolher(qs, mem, n, agora, rnd) {
    var hoje = chave(new Date(agora || Date.now()));
    return embaralhar(qs, rnd).map(function (q) {
      var m = mem[q.id];
      return { q: q, o: !m ? 0 : vencido(m, hoje) ? 1 : 2 + lembranca(m, agora) };
    }).sort(function (a, b) { return a.o - b.o; }).slice(0, n).map(function (x) { return x.q; });
  }
  /* simulado curto com o mesmo peso por matéria da prova real */
  function simuladoProporcional(questoes, materias, total, mem, rnd) {
    var soma = materias.reduce(function (a, m) { return a + m.qtd; }, 0), cotas = materias.map(function (m) {
      var v = m.qtd * total / soma; return { m: m, n: Math.floor(v), r: v - Math.floor(v) };
    });
    var falta = total - cotas.reduce(function (a, c) { return a + c.n; }, 0);
    cotas.slice().sort(function (a, b) { return b.r - a.r; }).slice(0, falta).forEach(function (c) { c.n++; });
    var r = [];
    cotas.forEach(function (c) {
      r = r.concat(escolher(questoes.filter(function (q) { return q.m === c.m.id && !q.anulada; }), mem || {}, c.n, null, rnd));
    });
    return r;
  }

  /* ---------- plano de estudos ----------
     tema: {id, m, inc (questões por prova, em média), min (minutos de aula), nq}
     op: {hoje, prova, minutosDia, dias:[0..6], modo:'aprovacao'|'completo', feitos:{id:1}, dificeis:[materia]} */
  var META_COBERTURA = 52, TAXA_ESTUDADA = 0.75, TAXA_CHUTE = 0.25;
  function custo(t) { return t.min + Math.min(6, Math.max(3, t.nq)) * 3 + 5; } // aula + questões + cartões

  function selecionar(temas, modo, dificeis) {
    var v = temas.slice().sort(function (a, b) {
      return b.inc / custo(b) - a.inc / custo(a) || (a.id < b.id ? -1 : 1);
    });
    if (modo === 'completo') return v;
    var cob = 0, sel = [];
    v.forEach(function (t) { if (cob < META_COBERTURA) { sel.push(t); cob += t.inc; } });
    return sel;
  }
  function estimar(temas, todos) {
    var cob = temas.reduce(function (a, t) { return a + t.inc; }, 0);
    return { cobertura: cob, acertos: Math.round(cob * TAXA_ESTUDADA + Math.max(0, 80 - cob) * TAXA_CHUTE) };
  }
  function intercalar(v) {           // evita três aulas seguidas da mesma matéria
    v = v.slice(); var r = [];
    while (v.length) {
      var a = r[r.length - 1], b = r[r.length - 2], i = 0;
      if (a && b && a.m === b.m) { while (i < v.length && v[i].m === a.m) i++; if (i === v.length) i = 0; }
      r.push(v.splice(i, 1)[0]);
    }
    return r;
  }
  function planejar(temas, op) {
    /* o plano é refeito todo dia, mas as semanas e a reta final ficam presas à data em que ele começou */
    var ini = op.inicio && op.inicio < op.hoje ? op.inicio : op.hoje;
    var feitos = op.feitos || {}, total = Math.max(0, diasEntre(op.hoje, op.prova)), todos = [];
    for (var i = 0, tt = Math.max(0, diasEntre(ini, op.prova)); i < tt; i++) {
      var k = somaDias(ini, i);
      if (op.dias.indexOf(deChave(k).getDay()) >= 0) todos.push(k);
    }
    var dias = todos.filter(function (d) { return d >= op.hoje; }), pulados = todos.length - dias.length;
    function semana(d) { return Math.floor(diasEntre('2024-01-01', d) / 7); }      // semanas de segunda a domingo
    var sel = selecionar(temas, op.modo), fila = intercalar(sel.filter(function (t) { return !feitos[t.id]; }));
    if (op.dificeis && op.dificeis.length) {   // matérias difíceis entram antes, com tempo de revisar
      var d = fila.filter(function (t) { return op.dificeis.indexOf(t.m) >= 0; });
      var o = fila.filter(function (t) { return op.dificeis.indexOf(t.m) < 0; }), mix = [];
      while (d.length || o.length) { if (d.length) mix.push(d.shift()); if (o.length) mix.push(o.shift()); }
      fila = mix;
    }
    var fim = todos.length < 4 ? 0 : Math.min(12, Math.max(2, Math.round(todos.length * 0.15)));
    var corte = todos.length - fim - pulados, agenda = [], semanaDe = {}, resto = null, alocados = [];
    dias.forEach(function (k, i) {
      var sem = semana(k), it = [], livre = op.minutosDia;
      var ultimoDaSemana = i === dias.length - 1 || semana(dias[i + 1]) !== sem;
      if (i >= corte) {                         // reta final
        if (k === somaDias(op.prova, -1)) it.push({ t: 'leve', min: 30 });
        else if ((i - corte) % 3 === 0 && op.minutosDia >= 60) it.push({ t: 'simulado', n: op.minutosDia >= 180 ? 80 : op.minutosDia >= 90 ? 40 : 20 });
        else { it.push({ t: 'revisao', min: Math.round(livre * 0.4) }); it.push({ t: 'erros', min: Math.round(livre * 0.6) }); }
        agenda.push({ d: k, sem: sem, fase: 'reta', itens: it }); return;
      }
      if (ultimoDaSemana && diasEntre(ini, k) > 2 && semanaDe[sem] !== 1 && op.minutosDia >= 45) {
        semanaDe[sem] = 1;
        it.push({ t: 'simulado', n: sem % 2 === 0 && op.minutosDia >= 180 ? 80 : op.minutosDia >= 90 ? 40 : 20 });
        it.push({ t: 'erros', min: 20 });
        agenda.push({ d: k, sem: sem, fase: 'base', itens: it }); return;
      }
      if (i > 0 || op.rever) { var rev = Math.round(op.minutosDia * 0.25); it.push({ t: 'revisao', min: rev }); livre -= rev; }
      if (resto) { it.push({ t: 'continua', id: resto.id, min: Math.min(livre, resto.min) }); livre -= resto.min; if (livre < 0) { resto.min = -livre; } else resto = null; }
      while (fila.length && !resto && livre >= 15) {
        var t = fila.shift(), c = custo(t); alocados.push(t);
        it.push({ t: 'aula', id: t.id, min: Math.min(c, livre) });
        if (c > livre + 10) resto = { id: t.id, min: c - livre };
        livre -= c;
      }
      if (!fila.length && !resto && livre >= 15) it.push({ t: 'reforco', min: livre });
      agenda.push({ d: k, sem: sem, fase: 'base', itens: it });
    });
    var cobertos = sel.filter(function (t) { return feitos[t.id]; }).concat(alocados);
    // feitos fora da seleção também contam na estimativa
    var extra = temas.filter(function (t) { return feitos[t.id] && sel.indexOf(t) < 0; });
    return { agenda: agenda, selecionados: sel, fora: fila, dias: dias.length, total: total,
      estimativa: estimar(cobertos.concat(extra)), necessario: Math.ceil(sel.filter(function (t) { return !feitos[t.id]; })
        .reduce(function (a, t) { return a + custo(t); }, 0) / Math.max(1, corte * 0.75 * 0.85)) };
  }

  /* ---------- probabilidade de aprovação ----------
     Para cada matéria: taxa de acerto do aluno, puxada para 35% enquanto há poucas respostas.
     Soma-se o peso de cada matéria na prova e calcula-se a chance de fazer 40 pontos ou mais. */
  function fi(z) {          // distribuição normal acumulada (aproximação de Zelen e Severo)
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function chance(materias, acertos) {   // acertos: {materia: {n, ok}}
    var media = 0, varia = 0, n = 0;
    materias.forEach(function (m) {
      var a = acertos[m.id] || { n: 0, ok: 0 }, peso = 6, p = (a.ok + 0.35 * peso) / (a.n + peso);
      n += a.n; media += m.qtd * p;
      varia += m.qtd * p * (1 - p) + m.qtd * m.qtd * p * (1 - p) / (a.n + peso + 1);
    });
    return { n: n, nota: media, margem: 1.28 * Math.sqrt(varia), chance: fi((media - 39.5) / Math.sqrt(varia)) };
  }

  raiz.MOTOR = { chance: chance, chave: chave, deChave: deChave, somaDias: somaDias, diasEntre: diasEntre, nivel: nivel, xpDoNivel: xpDoNivel,
    xpResposta: xpResposta, lembranca: lembranca, revisar: revisar, intervalo: intervalo, vencido: vencido, embaralhar: embaralhar,
    escolher: escolher, simuladoProporcional: simuladoProporcional, planejar: planejar, selecionar: selecionar, estimar: estimar, custo: custo };
  if (typeof module !== 'undefined') module.exports = raiz.MOTOR;
})(typeof window !== 'undefined' ? window : globalThis);
