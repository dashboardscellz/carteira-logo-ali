/* CARTEIRA LOGO ALI — progresso do aluno: salva no aparelho e, se houver login, no Firebase. */
(function () {
  'use strict';
  var NOME = 'carteira-logo-ali', M = window.MOTOR, ouvintes = [], memQ = null, fb = null, usuario = null, timer = null, estadoNuvem = 'desligada';

  function vazio() {
    return { v: 1, perfil: { nome: window.ALUNO || '' }, plano: null,
      h: [],        // histórico de questões: {q: questão, r: resposta, ok: 1|0, u: quando}
      exc: {},      // respostas que o aluno excluiu (para não voltarem de outro aparelho)
      zerado: 0,    // tudo do histórico antes deste momento foi apagado
      inicio: 0,    // quando recomeçou do zero
      c: {}, aulas: {}, dias: {}, sims: [], upd: 0 };
  }
  function ler() {
    try { var x = JSON.parse(localStorage.getItem(NOME)); if (x && x.v === 1) return Object.assign(vazio(), x); } catch (e) { /* segue com vazio */ }
    return vazio();
  }
  var E = ler();

  /* junta dois progressos sem perder nada: fica sempre o registro mais recente */
  function limpar(e) { e.h = e.h.filter(function (x) { return x.u > e.zerado && !e.exc[x.u]; }); return e; }
  function desde(e, ini) {
    function f(o, quando) { var r = {}; Object.keys(o).forEach(function (k) { if (quando(k, o[k]) > ini) r[k] = o[k]; }); return r; }
    return Object.assign({}, e, { inicio: ini, plano: null, h: e.h.filter(function (x) { return x.u > ini; }), sims: e.sims.filter(function (x) { return x.u > ini; }),
      c: f(e.c, function (k, x) { return x.u; }), aulas: f(e.aulas, function (k, x) { return x; }), dias: f(e.dias, function (k) { return M.deChave(k).setHours(0); }) });
  }
  function juntar(a, b) {
    if (a.inicio > b.inicio) b = desde(b, a.inicio); else if (b.inicio > a.inicio) a = desde(a, b.inicio);   // recomeçou do zero: só vale o que veio depois
    var r = Object.assign(vazio(), a.upd >= b.upd ? a : b);
    var velho = a.upd >= b.upd ? b : a;
    r.plano = r.plano || velho.plano;                                // aparelho novo não apaga o plano da nuvem
    r.perfil = Object.assign({}, velho.perfil, r.perfil); if (r.perfil.nome === (window.ALUNO || '') && velho.perfil.nome) r.perfil.nome = velho.perfil.nome;
    r.c = Object.assign({}, a.c);
    Object.keys(b.c).forEach(function (id) { if (!r.c[id] || b.c[id].u > r.c[id].u) r.c[id] = b.c[id]; });
    var tem = {};
    r.h = a.h.concat(b.h).filter(function (x) { if (tem[x.u]) return false; tem[x.u] = 1; return true; })
      .sort(function (x, y) { return x.u - y.u; }).slice(-6000);
    r.exc = Object.assign({}, a.exc, b.exc); r.zerado = Math.max(a.zerado, b.zerado);
    r.aulas = Object.assign({}, b.aulas, a.aulas);
    r.dias = Object.assign({}, a.dias);
    Object.keys(b.dias || {}).forEach(function (d) { if (!r.dias[d] || b.dias[d].xp > r.dias[d].xp) r.dias[d] = b.dias[d]; });
    var vistos = {};
    r.sims = (a.sims || []).concat(b.sims || []).filter(function (s) { if (vistos[s.u]) return false; vistos[s.u] = 1; return true; })
      .sort(function (x, y) { return x.u - y.u; });
    r.sims = r.sims.filter(function (s) { return s.u > r.zerado; });
    r.upd = Math.max(a.upd, b.upd);
    return limpar(r);
  }

  function avisar(soEstado) { if (!soEstado) memQ = null; ouvintes.forEach(function (f) { f(soEstado === true); }); }
  function gravarLocal() {
    try { localStorage.setItem(NOME, JSON.stringify(E)); return true; } catch (e) { return false; }
  }
  function salvar() {
    E.upd = Date.now(); gravarLocal();
    if (usuario) { clearTimeout(timer); estadoNuvem = 'salvando'; timer = setTimeout(enviar, 4000); }
  }
  /* memória de cada questão, refeita a partir do histórico (por isso excluir uma resposta apaga o efeito dela) */
  function memoria() {
    if (!memQ) { memQ = {}; E.h.forEach(function (x) { memQ[x.q] = Object.assign(M.revisar(memQ[x.q], x.ok ? 2 : 0, x.u), { ok: x.ok }); }); }
    return memQ;
  }
  function responder(q, r, ok) {
    var u = Date.now(); while (E.h.length && E.h[E.h.length - 1].u >= u) u++;
    E.h.push({ q: q, r: r, ok: ok ? 1 : 0, u: u }); if (E.h.length > 6000) E.h.shift();
    memQ = null; salvar(); return u;
  }
  function excluir(us) { us.forEach(function (u) { E.exc[u] = 1; }); limpar(E); memQ = null; salvar(); }
  function zerarHistorico() { E.zerado = Date.now(); E.exc = {}; E.sims = []; limpar(E); memQ = null; salvar(); }
  function xpTotal() { var t = 0; Object.keys(E.dias).forEach(function (d) { t += E.dias[d].xp || 0; }); return t; }
  function doDia(k) { k = k || M.chave(); return E.dias[k] || (E.dias[k] = { xp: 0 }); }
  function sequencia() {
    var k = M.chave(), n = 0;
    if (!(E.dias[k] && E.dias[k].xp)) k = M.somaDias(k, -1);
    while (E.dias[k] && E.dias[k].xp) { n++; k = M.somaDias(k, -1); }
    return n;
  }

  /* ---------- Firebase ---------- */
  function configurado() { var c = window.FIREBASE_CONFIG; return !!(c && c.apiKey && c.projectId); }
  function carregar(src) {
    return new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
  }
  function iniciar() {
    if (!configurado() || location.protocol === 'file:') return Promise.resolve(false);
    estadoNuvem = 'conectando';
    return carregar('js/firebase/firebase-app-compat.js')
      .then(function () { return Promise.all([carregar('js/firebase/firebase-auth-compat.js'), carregar('js/firebase/firebase-firestore-compat.js')]); })
      .then(function () {
        firebase.initializeApp(window.FIREBASE_CONFIG);
        fb = { auth: firebase.auth(), db: firebase.firestore() };
        fb.auth.languageCode = 'pt-BR';
        fb.auth.onAuthStateChanged(function (u) {
          usuario = u; estadoNuvem = u ? 'conectando' : 'desconectada'; avisar();
          if (u) receber();
        });
        return true;
      }).catch(function () { estadoNuvem = 'erro'; avisar(); return false; });
  }
  function comPrazo(p) { return Promise.race([p, new Promise(function (ok, erro) { setTimeout(function () { erro(new Error('demorou')); }, 15000); })]); }
  function daNuvem(s) { try { var n = JSON.parse(s.data().estado); return n && n.v === 1 ? Object.assign(vazio(), n) : null; } catch (e) { return null; } }
  function receber() { return enviar().then(function () { avisar(); }); }
  /* lê o que está na nuvem, junta com o deste aparelho e grava: dois aparelhos abertos não apagam um ao outro */
  function enviar() {
    if (!usuario || !fb) return Promise.resolve();
    clearTimeout(timer); timer = null;
    var u = usuario, ref = fb.db.collection('usuarios').doc(u.uid), junto = null;
    return comPrazo(fb.db.runTransaction(function (t) {
      return t.get(ref).then(function (s) {
        var n = s.exists ? daNuvem(s) : null; junto = n ? juntar(E, n) : E;
        t.set(ref, { estado: JSON.stringify(junto), atualizado: firebase.firestore.FieldValue.serverTimestamp() });
      });
    })).then(function () {
      if (usuario !== u) return;
      if (junto !== E) { E = juntar(E, junto); memQ = null; gravarLocal(); }
      estadoNuvem = timer ? 'salvando' : 'salvo'; avisar(true);
    }).catch(function () { estadoNuvem = 'erro'; avisar(true); });
  }
  window.addEventListener('online', function () { if (usuario) enviar(); });
  /* o site aberto em duas abas do mesmo navegador */
  window.addEventListener('storage', function (e) {
    if (e.key !== NOME || !e.newValue) return;
    try { var n = JSON.parse(e.newValue); if (n && n.v === 1) { E = juntar(E, Object.assign(vazio(), n)); avisar(); } } catch (x) { /* ignora */ }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && estadoNuvem === 'salvando') enviar(); });

  window.DADOS = {
    get e() { return E; }, get usuario() { return usuario; }, get nuvem() { return estadoNuvem; },
    configurado: configurado, iniciar: iniciar, salvar: salvar, aoMudar: function (f) { ouvintes.push(f); },
    xp: xpTotal, dia: doDia, sequencia: sequencia, juntar: juntar,
    memoria: memoria, responder: responder, excluir: excluir, zerarHistorico: zerarHistorico,
    entrar: function () { return fb ? fb.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()) : Promise.reject(new Error('sem firebase')); },
    /* ao sair, o progresso já está na nuvem; limpa o aparelho para não misturar contas */
    sair: function () { return enviar().then(function () { if (estadoNuvem !== 'salvo') throw new Error('nao salvou'); return fb.auth.signOut(); }).then(function () { E = vazio(); gravarLocal(); avisar(); }); },
    exportar: function () { return JSON.stringify(E); },
    importar: function (t) { var n = JSON.parse(t); if (!n || n.v !== 1 || !n.dias) throw new Error('arquivo inválido'); E = juntar(E, Object.assign(vazio(), n, { inicio: E.inicio })); salvar(); avisar(); },
    /* recomeça do zero aqui e na nuvem */
    recomecar: function () {
      var p = E.perfil; E = vazio(); E.perfil = p; E.inicio = Date.now(); E.upd = E.inicio; gravarLocal(); avisar();
      return enviar();      // sem internet, a nuvem é zerada na próxima conexão, porque o recomeço mais novo vale
    },
    apagarConta: function () {
      clearTimeout(timer);
      var uid = usuario.uid;
      return fb.db.collection('usuarios').doc(uid).delete()
        .then(function () { return usuario.delete(); }).then(function () { E = vazio(); gravarLocal(); avisar(); });
    }
  };
})();
