{
/* ===== Dados e estado ===== */
const ORDEM = ['cp', 'eco', 'soc', 'mat'];
const ATIV = () => (Array.isArray(st.cadeiras) && st.cadeiras.length) ? ORDEM.filter(i => st.cadeiras.includes(i)) : ORDEM;
const S = {};          // cadeiras
const EX = {};         // exercícios por id: {e, subj, tema}
const FOLGAS_BASE = ['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01'];
let st = {             // estado guardado
  done: {}, doneAt: {}, off: null, cap: null, dia: {}, datas: {}, resp: {}, papel: {}
};
let db = null, uid = null, sample = null, ready = false;
const SITE = (window.SITE_CFG && window.SITE_CFG.url && window.SITE_CFG.key) ? window.SITE_CFG : null;
let supa = null, nome = 'Rita', rankCache = null;
const LKEY = () => SITE ? 'exjan_' + (uid || 'anon') : 'exjan';
let rota = 'plano', subview = {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ===== Datas ===== */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const hoje = () => iso(new Date());
const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const fmt = s => { const d = parse(s); return DS[d.getDay()] + ', ' + d.getDate() + ' ' + MS[d.getMonth()]; };
const fmtC = s => { const d = parse(s); return d.getDate() + ' ' + MS[d.getMonth()]; };
const hm = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min';

const dataPrincipal = id => st.datas[id] || S[id].exames.find(x => x.principal).data;
const exameOf = id => S[id].exames.find(x => x.principal);

/* ===== Guardar ===== */
let saveT = null;
let ultimaGravacao = null, erroGravacao = null;
function guardar() {
  st._t = Date.now();
  try { localStorage.setItem(LKEY(), JSON.stringify(st)); } catch (e) {}
  if (SITE) { if (supa && uid) guardarSite(); return; }
  if (!db || !uid) { setSync('Guardado neste navegador'); return; }
  clearTimeout(saveT);
  setSync('A guardar…');
  saveT = setTimeout(async () => {
    try {
      const base = 'data/users/' + uid + '/estado/';
      await db.doc(base + 'plano').set({ done: st.done, doneAt: st.doneAt, off: st.off, cap: st.cap, dia: st.dia, datas: st.datas, papel: st.papel });
      for (const id of ORDEM) await db.doc(base + 'resp_' + id).set({ r: st.resp[id] || {} });
      setSync('Guardado na tua conta');
    } catch (e) { setSync('Não consegui guardar na conta; fica neste navegador'); }
  }, 600);
}
function statsRank() {
  let feitos = 0, p = 0, m = 0, c = 0;
  for (const s of ORDEM) for (const r of Object.values(st.resp[s] || {})) { if (!r) continue; feitos++; if (r.pts != null && r.max) { p += r.pts; m += r.max; c++; } }
  const media = m ? Math.round(200 * p / m) / 10 : 0, seq = sequencia();
  return { feitos, media, corrigidos: c, sequencia: seq, pontos: feitos + (c >= 5 ? Math.round(media * 5) : 0) + seq * 10 };
}
function guardarSite() {
  clearTimeout(saveT); setSync('A guardar…');
  saveT = setTimeout(async () => {
    try {
      const agora = new Date().toISOString();
      const a1 = await supa.from('estado').upsert({ id: uid, dados: st, atualizado: agora });
      const a2 = await supa.from('ranking').upsert({ id: uid, nome, ...statsRank(), atualizado: agora });
      if (a1.error || a2.error) throw a1.error || a2.error;
      ultimaGravacao = new Date(); erroGravacao = null;
      rankCache = null; setSync('Guardado na tua conta');
    } catch (e) { erroGravacao = (e && e.message) || String(e); setSync('Não consegui guardar na conta; fica neste navegador'); }
    if (rota === 'conta') render();
  }, 800);
}
async function entrarSite() {
  supa = window.supabase.createClient(SITE.url, SITE.key);
  const { data } = await supa.auth.getSession();
  if (data && data.session) return posLogin(data.session.user);
  vLogin();
}
function vLogin(msg) {
  $('#tabs').innerHTML = ''; setSync('');
  $('#app').innerHTML = `<section class="card" style="max-width:460px;margin:30px auto">
    <h1 style="font-style:italic">exames de janeiro</h1><p class="mute">Entra com a tua conta para guardares o teu progresso e apareceres no ranking.</p>
    <div class="ctl" style="display:grid;gap:12px">
      <div id="lnomebox" hidden><label for="lnome">Nome (aparece no ranking)</label><input id="lnome" type="text" autocomplete="nickname" maxlength="30"></div>
      <div><label for="lemail">Email</label><input id="lemail" type="email" autocomplete="email"></div>
      <div><label for="lpass">Palavra-passe (mínimo 6 caracteres)</label><input id="lpass" type="password" autocomplete="current-password"></div>
      <div class="row"><button class="pri" id="lentrar">Entrar</button><button id="lcriar">Criar conta</button></div>
      <p class="small" id="lmsg" style="color:var(--acc)">${esc(msg || '')}</p></div></section>`;
}
async function acaoLogin(criar) {
  const email = $('#lemail').value.trim(), password = $('#lpass').value, box = $('#lnomebox');
  if (criar && box.hidden) { box.hidden = false; $('#lnome').focus(); $('#lmsg').textContent = 'Escreve o teu nome e carrega outra vez em «Criar conta».'; return; }
  if (!email || password.length < 6) { $('#lmsg').textContent = 'Preenche o email e uma palavra-passe com pelo menos 6 caracteres.'; return; }
  $('#lmsg').textContent = 'Um momento…';
  if (criar) {
    const n = $('#lnome').value.trim(); if (!n) { $('#lmsg').textContent = 'Falta o nome.'; return; }
    const { data, error } = await supa.auth.signUp({ email, password, options: { data: { nome: n } } });
    if (error) { $('#lmsg').textContent = 'Não foi possível criar a conta: ' + error.message; return; }
    if (!data.session) { $('#lmsg').textContent = 'Conta criada. Confirma o email que recebeste e depois entra.'; return; }
    return posLogin(data.session.user);
  }
  const { data, error } = await supa.auth.signInWithPassword({ email, password });
  if (error) { $('#lmsg').textContent = 'Email ou palavra-passe errados.'; return; }
  posLogin(data.user);
}
async function posLogin(user) {
  uid = user.id; nome = (user.user_metadata && user.user_metadata.nome) || user.email.split('@')[0];
  st = { done: {}, doneAt: {}, off: null, cap: null, dia: {}, datas: {}, resp: {}, papel: {} };
  let L = null, D = null;
  try { const l = localStorage.getItem(LKEY()); if (l) L = JSON.parse(l); } catch (e) {}
  try { const { data } = await supa.from('estado').select('dados').eq('id', uid).maybeSingle(); if (data && data.dados) D = data.dados; } catch (e) {}
  // fica a versão mais recente; a escolha de cadeiras, uma vez confirmada, nunca se perde
  const novo = (L && (!D || (L._t || 0) > (D._t || 0))) ? L : D;
  if (novo) Object.assign(st, novo);
  const comCad = [L, D].filter(x => x && x.cadeirasOk).sort((a, b) => (b._t || 0) - (a._t || 0))[0];
  if (comCad) { st.cadeirasOk = true; if (Array.isArray(comCad.cadeiras)) st.cadeiras = comCad.cadeiras; }
  migrarDatas();
  if (!st.off) { st.off = {}; FOLGAS_BASE.forEach(d => st.off[d] = true); }
  if (!st.dia) st.dia = {};
  if (!$('#sair')) $('.top .wrap').insertAdjacentHTML('beforeend', '<button id="sair" class="offbtn">Sair</button>');
  setSync('Sincronizado com a tua conta'); guardarSite();
  ready = true; lerRota(); render();
}
async function carregarRanking() {
  const { data, error } = await supa.from('ranking').select('id,nome,feitos,media,corrigidos,sequencia,pontos');
  rankCache = error ? [] : (data || []);
  if (rota === 'ranking') render();
}
function vRanking() {
  if (!SITE) return '<p class="mute">O ranking só existe na versão do site.</p>';
  if (!rankCache) { carregarRanking(); return '<p class="mute">A carregar o ranking…</p>'; }
  const L = rankCache;
  const lista = (rows, val, fmtv) => rows.length ? `<ol class="rank">${rows.map((r, i) => `<li class="${r.id === uid ? 'eu' : ''}"><span class="pos">${i + 1}</span><b>${esc(r.nome)}</b><span class="v">${fmtv(r[val])}</span></li>`).join('')}</ol>` : '<p class="small mute">Ainda ninguém aqui.</p>';
  const ord = (k, f = () => true) => L.filter(f).sort((x, y) => (y[k] - x[k]) || (y.pontos - x.pontos));
  const geral = ord('pontos');
  const pod = geral.slice(0, 3);
  return `<h1>Ranking</h1><p class="mute">Atualiza sempre que cada uma usa a plataforma. Cada uma só vê o seu próprio progresso; aqui só aparecem os totais.</p>
  <section class="card" style="border:2px solid var(--acc);margin-bottom:18px"><h2 style="font-style:italic">Geral</h2>
    ${pod.length ? `<div class="podio">${pod.map((r, i) => `<div class="p${i + 1}"><span>${i + 1}.º</span><b>${esc(r.nome)}</b><i>${r.pontos} pts</i></div>`).join('')}</div>` : ''}
    ${lista(geral, 'pontos', v => v + ' pts')}
    <p class="small mute" style="margin-bottom:0">Pontos = 1 por exercício feito + 5 × nota média (só a partir de 5 exercícios corrigidos) + 10 por cada dia seguido a estudar.</p></section>
  <div class="grid3">
    <div class="card"><h3>Exercícios feitos</h3>${lista(ord('feitos'), 'feitos', v => v)}</div>
    <div class="card"><h3>Nota média</h3>${lista(ord('media', r => r.corrigidos >= 5), 'media', v => String(v).replace('.', ',') + '/20')}<p class="small mute">Só entra quem tem pelo menos 5 exercícios corrigidos.</p></div>
    <div class="card"><h3>Dias seguidos</h3>${lista(ord('sequencia'), 'sequencia', v => v + (v === 1 ? ' dia' : ' dias'))}</div>
  </div>
  <div class="row" style="margin-top:14px"><button id="rankrefresh">Atualizar ranking</button></div>`;
}
function copiarParaClaude() {
  const id = run.ids[run.i], x = EX[id], e = x.e, txt = ($('#abresp')?.value || '').trim();
  if (txt.length < 15) { $('#iamsg').textContent = 'Escreve primeiro a tua resposta.'; return; }
  run.rascunho[id] = txt;
  const p = `Corrige a minha resposta a esta pergunta de exame de ${S[x.subj].nome} (Iscte), como um docente universitário rigoroso e justo. Responde em português de Portugal.

PERGUNTA: ${strip(e.enunciado)}
COTAÇÃO: ${e.pontos} valores

CRITÉRIOS DE CORREÇÃO:
${e.criterios.map((c, i) => (i + 1) + '. ' + strip(c)).join('\n')}

RESPOSTA MODELO (referência, não é a única certa): ${strip(e.modelo)}

A MINHA RESPOSTA:
${txt}

Diz-me a nota de 0 a ${e.pontos} (com uma casa decimal), o que está bem e o que falta para a cotação máxima.`;
  const ok = () => { $('#iamsg').textContent = 'Copiado. Cola numa conversa com o Claude. Quando tiveres a nota, carrega em «Ver resposta modelo e autoavaliar» e escreve-a em «Nota que o Claude te deu».'; };
  try { navigator.clipboard.writeText(p).then(ok, () => fallbackCopy(p, ok)); } catch (err) { fallbackCopy(p, ok); }
}
function fallbackCopy(t, ok) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { $('#iamsg').textContent = 'Não consegui copiar automaticamente.'; } ta.remove(); }
const setSync = t => { const el = $('#sync'); if (el) el.textContent = t; };


const DATAS_ANTIGAS = { cp: ['2027-01-06', '2027-01-08'], eco: ['2027-01-09', '2027-01-11'], soc: ['2027-01-16', '2027-01-18'], mat: ['2027-01-23', '2027-01-25'] };
function migrarDatas() { for (const id in DATAS_ANTIGAS) if (st.datas && DATAS_ANTIGAS[id].includes(st.datas[id])) delete st.datas[id]; }
async function carregarConta() {
  if (SITE) return;
  try {
    db = await window.claude?.use?.('db');
    const user = await window.claude?.use?.('user');
    if (db && user) uid = await user.id();
  } catch (e) { db = null; }
  if (!db || !uid) { setSync('Guardado neste navegador'); return; }
  const timer = setTimeout(() => setSync('A conta está lenta; uso o que está neste navegador'), 10000);
  try {
    const base = 'data/users/' + uid + '/estado/';
    const p = await db.doc(base + 'plano').get();
    if (p.exists) { Object.assign(st, JSON.parse(JSON.stringify(p.data()))); migrarDatas(); }
    for (const id of ORDEM) {
      const r = await db.doc(base + 'resp_' + id).get();
      if (r.exists) st.resp[id] = JSON.parse(JSON.stringify(r.data().r || {}));
    }
    clearTimeout(timer);
    setSync('Sincronizado com a tua conta');
    render();
  } catch (e) { clearTimeout(timer); setSync('Sem ligação à conta; uso este navegador'); }
}

/* ===== Arranque ===== */
async function iniciar() {
  try { const l = SITE ? null : localStorage.getItem('exjan'); if (l) { Object.assign(st, JSON.parse(l)); migrarDatas(); } } catch (e) {}
  if (!st.off) { st.off = {}; FOLGAS_BASE.forEach(d => st.off[d] = true); }
  if (!st.dia) st.dia = {};
  const js = await Promise.all(ORDEM.map(id => fetch('data/' + id + '.json').then(r => r.json())));
  js.forEach(d => {
    S[d.id] = d;
    d.temas.forEach(t => t.ex.forEach(e => EX[e.id] = { e, subj: d.id, tema: t.id }));
    d.antigos.forEach(a => a.ex.forEach(e => { if (typeof e === 'object') EX[e.id] = { e, subj: d.id, tema: e.tema }; }));
  });
  window.addEventListener('hashchange', () => { lerRota(); render(); });
  if (SITE) { entrarSite(); return; }
  ready = true;
  lerRota(); render();
  carregarConta();
  window.claude?.use?.('sample')?.then(s => { sample = s; render(); if (run) vRun(); }).catch(() => {});
}
function lerRota() { const h = location.hash.replace('#', ''); rota = ['plano', ...ATIV(), 'analise', ...(SITE ? ['ranking'] : []), 'conta'].includes(h) ? h : 'plano'; }

/* ===== Tarefas e plano ===== */
const minEx = e => e.tipo === 'mc' ? 2 : e.tipo === 'num' ? 4 : (e.pontos >= 4 ? 15 : 7);
function tarefas(id) {
  const d = S[id], out = [];
  d.temas.forEach(t => {
    out.push({ id: 'st:' + t.id, subj: id, kind: 'estudo', titulo: 'Estudar: ' + t.titulo, min: t.min, tema: t.id });
    const m = Math.min(60, Math.max(10, Math.round(t.ex.reduce((a, e) => a + minEx(e), 0) / 5) * 5));
    out.push({ id: 'ex:' + t.id, subj: id, kind: 'ex', titulo: 'Exercícios: ' + t.titulo, min: m, tema: t.id });
  });
  d.antigos.filter(a => a.plano).forEach(a => out.push({ id: 'an:' + a.id, subj: id, kind: 'sim', titulo: 'Resolver: ' + a.titulo, min: a.min, ant: a.id }));
  out.push({ id: 'rv:' + id, subj: id, kind: 'rev', titulo: 'Revisão final: dicas, conceitos e erros', min: 60, pin: true });
  return out;
}
function capDia(dia, cap) {
  if (st.off[dia]) return 0;
  if (st.dia && st.dia[dia] != null) return st.dia[dia];
  const exame = ATIV().some(id => dataPrincipal(id) === dia);
  return exame ? Math.round(cap / 2 / 5) * 5 : cap;
}
function agendar(cap) {
  const ini = hoje();
  const fim = ATIV().map(dataPrincipal).sort().pop();
  const dias = []; for (let d = ini; d <= fim; d = addD(d, 1)) dias.push(d);
  const livre = {}; dias.forEach(d => livre[d] = capDia(d, cap));
  const plano = {}; dias.forEach(d => plano[d] = []);
  const fila = {}, prazo = {};
  ATIV().forEach(id => { prazo[id] = dataPrincipal(id); fila[id] = tarefas(id).filter(t => !st.done[t.id]).map(t => ({ ...t })); });
  // revisão final fixa no último dia útil antes do exame
  ATIV().forEach(id => {
    const i = fila[id].findIndex(t => t.pin); if (i < 0) return;
    const t = fila[id][i];
    for (let d = addD(prazo[id], -1); d >= ini; d = addD(d, -1)) if (livre[d] >= 30) { plano[d].push(t); livre[d] -= t.min; fila[id].splice(i, 1); break; }
  });
  const rem = id => fila[id].reduce((a, t) => a + t.min, 0);
  const slackDe = (id, d, left) => {
    let capS = left; for (let x = addD(d, 1); x < prazo[id]; x = addD(x, 1)) capS += livre[x] || 0;
    return capS - ATIV().filter(o => prazo[o] <= prazo[id]).reduce((a, o) => a + rem(o), 0);
  };
  const colocar = (d, id, left, limite) => {
    const t = fila[id][0];
    if (t.min <= Math.min(left, limite) + 10) { plano[d].push(t); fila[id].shift(); return t.min; }
    if (Math.min(left, limite) >= 30 && t.kind !== 'sim') { const m = Math.floor(Math.min(left, limite) / 5) * 5; plano[d].push({ ...t, min: m, parte: true }); t.min -= m; return m; }
    return 0;
  };
  for (const d of dias) {
    let left = livre[d], guard = 0;
    const ativos = ATIV().filter(id => fila[id].length && prazo[id] > d).sort((a, b) => prazo[a] < prazo[b] ? -1 : 1);
    if (ativos.length && left >= 15) {
      const pri = ativos[0], quota = diff(d, prazo[pri]) <= 2 ? left : Math.round(left * 0.6);
      let usado = 0;
      while (fila[pri].length && usado < quota - 10 && guard++ < 30) { const m = colocar(d, pri, left, quota - usado); if (!m) break; usado += m; left -= m; }
    }
    while (left >= 15 && guard++ < 60) {
      const cands = ATIV().filter(id => fila[id].length && prazo[id] > d);
      if (!cands.length) break;
      let best = null, bs = Infinity;
      for (const id of cands) { const sl = slackDe(id, d, left); if (sl < bs || (sl === bs && prazo[id] < prazo[best])) { bs = sl; best = id; } }
      const m = colocar(d, best, left, left); if (!m) break; left -= m;
    }
    livre[d] = left;
  }
  const avisos = ATIV().filter(id => fila[id].length).map(id => ({ id, falta: rem(id) }));
  return { dias, plano, avisos };
}
function capAuto() {
  for (let c = 60; c <= 720; c += 5) if (!agendar(c).avisos.length) return c;
  return 720;
}

/* ===== Respostas ===== */
const R = (subj, id) => (st.resp[subj] || {})[id];
function setR(subj, id, v) { (st.resp[subj] = st.resp[subj] || {})[id] = v; guardar(); }
function progTema(subj, t) {
  const L = t.pratica ? t.pratica.map(i => ({ id: i })) : t.ex;
  const n = L.length; let f = 0, p = 0, m = 0;
  L.forEach(e => { const r = R(subj, e.id); if (r && r.pts != null) { f++; p += r.pts; m += r.max; } });
  return { n, f, pct: m ? p / m : null };
}
function verificarAutoEx(subj, temaId) {
  const t = S[subj].temas.find(x => x.id === temaId); if (!t) return;
  const p = progTema(subj, t);
  if (p.f >= Math.ceil(p.n * 0.8) && !st.done['ex:' + temaId]) { st.done['ex:' + temaId] = true; st.doneAt['ex:' + temaId] = hoje(); }
}

/* ===== Render ===== */
function tabs() {
  const it = [['plano', 'Plano', 'todas'], ...ATIV().map(id => [id, S[id].curto, fmtC(dataPrincipal(id))]), ['analise', 'Análise', 'treino'], ...(SITE ? [['ranking', 'Ranking', 'todas']] : []), ['conta', 'Definições', SITE ? 'a tua conta' : 'as tuas']];
  $('#tabs').innerHTML = it.map(([h, n, s]) => `<a href="#${h}" style="--c:${S[h]?.cor || 'var(--acc)'}" ${rota === h ? 'aria-current="page"' : ''}><b>${esc(n)}</b><span>${esc(s)}</span></a>`).join('');
}
function render() {
  if (!ready) return;
  tabs();
  const app = $('#app');
  if (rota === 'plano') app.innerHTML = vPlano();
  else if (rota === 'analise') app.innerHTML = vAnalise();
  else if (rota === 'ranking') app.innerHTML = vRanking();
  else if (rota === 'conta') app.innerHTML = vConta();
  else app.innerHTML = vCadeira(rota);
  math(app);
  if (rota !== ultimaRota) { window.scrollTo?.(0, 0); ultimaRota = rota; }
}
let ultimaRota = null;
function math(el) {
  try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {}
}

/* ----- Plano ----- */
function vPlano() {
  const auto = capAuto();
  const cap = st.cap || auto;
  const { dias, plano, avisos } = agendar(cap);
  const h = hoje();
  const prox = ATIV().map(id => ({ id, d: dataPrincipal(id) })).filter(x => x.d >= h).sort((a, b) => a.d < b.d ? -1 : 1);
  const p0 = prox[0];
  const todas = ATIV().flatMap(tarefas); const feitas = todas.filter(t => st.done[t.id]).length;
  const tot = todas.filter(t => !st.done[t.id]).reduce((a, t) => a + t.min, 0);
  const segundas = ATIV().map(id => ({ id, e: S[id].exames.find(x => !x.principal) })).filter(x => x.e);
  const conflito = (() => { const m = {}; segundas.forEach(x => (m[x.e.data] = m[x.e.data] || []).push(x.id)); return Object.entries(m).filter(([, v]) => v.length > 1); })();
  const pct = Math.round(100 * feitas / todas.length);
  const fr = FRASES[diff('2026-01-01', h) % FRASES.length];
  const hr = new Date().getHours(), sauda = hr < 6 ? 'Boa noite' : hr < 13 ? 'Bom dia' : hr < 20 ? 'Boa tarde' : 'Boa noite';
  const hojeT = plano[h] || [], hojeMin = hojeT.reduce((x, t) => x + t.min, 0);
  let html = `<section class="hero">
    <div class="card ola"><p class="hello">${sauda}, ${esc(nome)}</p>
      ${p0 ? `<h1 style="margin:4px 0 6px">Faltam <span style="color:${S[p0.id].cor}">${diff(h, p0.d)} dias</span> para ${esc(S[p0.id].curto)}</h1>` : '<h1>Sem exames marcados</h1>'}
      <p style="margin:0">${st.off[h] ? 'Hoje é folga. Descansa a sério.' : hojeT.length ? `Hoje tens <b>${hojeT.length} ${hojeT.length === 1 ? 'tarefa' : 'tarefas'}</b>, cerca de ${hm(hojeMin)}.` : 'Hoje não tens nada marcado.'}</p>
      ${ILUS.desk}</div>
    <div class="side">
      <div class="postit"><p>«${esc(fr[0])}»</p>${fr[1] ? `<small>${esc(fr[1])}</small>` : '<small>nota para hoje</small>'}</div>
      <div class="stats">
        <div class="stat"><div class="ring" style="--p:${pct}"><i>${pct}%</i></div><span>do plano feito</span></div>
        <div class="stat"><b>${sequencia()}</b><span>${sequencia() === 1 ? 'dia seguido' : 'dias seguidos'} a estudar</span></div>
        <div class="stat"><b>${hm(tot).replace(' min', 'm')}</b><span>por fazer até ${fmtC(ATIV().map(dataPrincipal).sort().pop())}</span></div>
      </div>
      <div class="card" style="padding:16px 18px"><b>2.ª época</b><p class="small mute" style="margin:4px 0 0">${segundas.map(x => esc(S[x.id].curto) + ' ' + fmtC(x.e.data)).join(' · ')}</p>
      ${conflito.map(([d, v]) => `<p class="small" style="margin:6px 0 0;color:var(--acc)"><b>Atenção:</b> ${v.map(i => esc(S[i].curto)).join(' e ')} têm 2.ª época no mesmo dia (${fmtC(d)}).</p>`).join('')}</div>
    </div></section>
  ${tempoHTML(cap, auto, avisos)}
  <section class="tiles">${ATIV().map(id => ({ id, d: dataPrincipal(id) })).sort((x, y) => x.d < y.d ? -1 : 1).map(x => `<a class="tile" href="#${x.id}" style="--c:${S[x.id].cor}"><span class="l">${fmt(x.d)} · ${esc(exameOf(x.id).peso)}</span><h3>${esc(S[x.id].curto)}</h3><span class="n">${Math.max(0, diff(h, x.d))}<span style="font-size:16px;font-weight:500"> dias</span></span>${ILUS[x.id]}</a>`).join('')}</section>`;
  if (SITE && !st.cadeirasOk) html = `<section class="card" style="border:2px solid var(--acc);margin-bottom:18px"><h2 style="font-style:italic">Que exames vais fazer?</h2><p class="mute">Desmarca as cadeiras a que não vais. O plano, os separadores e o ritmo diário passam a contar só com as que ficarem. Só te pergunto isto uma vez; podes mudar depois em «Definições».</p><div class="cadbox">${ORDEM.map(id => `<label class="cadchk" style="--c:${S[id].cor}"><input type="checkbox" data-cad="${id}" ${ATIV().includes(id) ? 'checked' : ''}> ${esc(S[id].nome)}</label>`).join('')}</div><div class="row" style="margin-top:12px"><button class="pri" id="cadok">Confirmar</button></div></section>` + html;
  html += `<section class="days">` + dias.map(d => {
    const ts = plano[d], ex = ATIV().filter(id => dataPrincipal(id) === d);
    const feitosHoje = d === h ? Object.keys(st.doneAt).filter(k => st.doneAt[k] === h && st.done[k]) : [];
    const mins = ts.reduce((a, t) => a + t.min, 0);
    return `<article class="day ${d === h ? 'today' : ''} ${ex.length ? 'exam' : ''} ${st.off[d] ? 'off' : ''}" style="--c:${ex.length ? S[ex[0]].cor : 'var(--acc)'}">
      <div class="dayhead"><b>${d === h ? 'Hoje · ' : ''}${fmt(d)}</b><span class="row"><span class="mute small">${st.off[d] ? 'Folga' : hm(mins)}</span>${diaSel(d, cap)}</span></div>
      ${ex.map(id => `<span class="examtag" style="--c:${S[id].cor}">Exame de ${esc(S[id].curto)}</span>`).join('')}
      ${ts.map(t => tarefaHTML(t, false)).join('')}
      ${feitosHoje.map(k => { const t = ATIV().flatMap(tarefas).find(x => x.id === k); return t ? tarefaHTML(t, true) : ''; }).join('')}
      ${!ts.length && !ex.length && !feitosHoje.length ? `<p class="mute small" style="margin:4px 0 0">${st.off[d] ? 'Dia livre.' : reserva(d)}</p>` : ''}
    </article>`;
  }).join('') + `</section>`;
  return html;
}
const OPC = [30, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600];
function valDia(d) { return st.off[d] ? 'off' : (st.dia && st.dia[d] != null) ? String(st.dia[d]) : 'n'; }
function diaSel(d, cap) {
  const v = valDia(d), normal = capDia2(d, cap);
  return `<select class="diasel${v !== 'n' ? ' mexido' : ''}" data-dia="${d}" aria-label="Tempo de estudo em ${fmt(d)}">
    <option value="n" ${v === 'n' ? 'selected' : ''}>Normal (${hm(normal)})</option>
    <option value="off" ${v === 'off' ? 'selected' : ''}>Folga</option>
    ${OPC.map(m => `<option value="${m}" ${v === String(m) ? 'selected' : ''}>Só ${hm(m)}</option>`).join('')}</select>`;
}
function capDia2(d, cap) { const exame = ATIV().some(id => dataPrincipal(id) === d); return exame ? Math.round(cap / 2 / 5) * 5 : cap; }
function tempoHTML(cap, auto, avisos) {
  const h = hoje(), v = valDia(h);
  const chips = [['off', 'Folga'], ['60', '1 h'], ['120', '2 h'], ['180', '3 h'], ['240', '4 h'], ['300', '5 h'], ['n', 'O normal']];
  const mex = Object.keys(st.dia || {}).filter(d => d >= h && st.dia[d] != null).sort();
  const mexOff = Object.keys(st.off || {}).filter(d => d >= h && st.off[d] && !FOLGAS_BASE.includes(d)).sort();
  const lista = [...mex.map(d => [d, hm(st.dia[d])]), ...mexOff.map(d => [d, 'folga'])].sort((a, b) => a[0] < b[0] ? -1 : 1);
  return `<section class="card tempo" id="tempo">
    <div class="tempohead"><h2>O teu tempo de estudo</h2><span class="small mute">Cada pessoa escolhe o seu. Fica guardado na tua conta.</span></div>
    <div class="tempogrid">
      <div class="tbox"><p class="tlab">1 · Num dia normal estudo</p>
        <p class="tbig" id="capv">${hm(cap)}</p>
        <input type="range" id="cap" min="45" max="720" step="15" value="${cap}" aria-label="Tempo de estudo num dia normal">
        <p class="small mute" style="margin:6px 0 0">Para caber tudo precisas de pelo menos ${hm(auto)}. ${st.cap ? '<button class="offbtn" id="capauto">Usar o mínimo</button>' : 'Estás no mínimo, que se ajusta sozinho.'}</p></div>
      <div class="tbox"><p class="tlab">2 · Hoje tenho</p>
        <div class="tchips" role="group" aria-label="Tempo disponível hoje">${chips.map(([k, n]) => `<button aria-pressed="${v === k}" data-hoje="${k}">${n}</button>`).join('')}</div>
        <p class="small mute" style="margin:8px 0 0">Para outro dia, escolhe o tempo no próprio dia, na lista em baixo. O que tirares a um dia passa para os outros.</p></div>
    </div>
    ${lista.length ? `<p class="small" style="margin:12px 0 0"><b>Dias à medida:</b> ${lista.map(([d, t]) => `<span class="tmex">${fmtC(d)} · ${t} <button class="tx" data-limpa="${d}" aria-label="Voltar ao normal em ${fmtC(d)}">✕</button></span>`).join(' ')}</p>` : ''}
    ${avisos.length ? `<div class="warn">Com ${hm(cap)} num dia normal não cabe tudo: ${avisos.map(a => `faltam ${hm(a.falta)} de <b>${esc(S[a.id].curto)}</b> antes de ${fmtC(dataPrincipal(a.id))}`).join('; ')}. ${st.cap ? `<button class="pri" data-compensa="1" style="margin-left:6px">Compensar nos outros dias (${hm(auto)})</button>` : 'Nem com 12 h por dia cabe tudo: tira menos tempo a alguns dias ou desmarca um exame em Definições.'}</div>` : ''}
    <p class="small mute" style="margin:10px 0 0">Nos dias de exame conto metade do tempo normal. As cadeiras e as datas estão em <a href="#conta">Definições</a>.</p>
  </section>`;
}
function setDia(d, v) {
  if (!st.dia) st.dia = {};
  if (v === 'off') { st.off[d] = true; delete st.dia[d]; }
  else { st.off[d] = false; if (v === 'n') delete st.dia[d]; else st.dia[d] = +v; }
  guardar(); render();
}
function sequencia() {
  const dias = new Set(Object.entries(st.doneAt).filter(([k]) => st.done[k]).map(([, v]) => v));
  let d = hoje(), n = 0; if (!dias.has(d)) d = addD(d, -1);
  while (dias.has(d)) { n++; d = addD(d, -1); }
  return n;
}
function festa(x, y) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = PARABENS[Math.floor(Math.random() * PARABENS.length)];
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cs = ['#7b2328', '#4b3428', '#9a5a5f', '#5e5a52', '#c9a27c', '#efdcd6'];
  for (let i = 0; i < 18; i++) { const c = document.createElement('i'); c.className = 'conf'; c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cs[i % cs.length]; c.style.setProperty('--dx', (Math.random() * 220 - 110) + 'px'); c.style.setProperty('--dy', (Math.random() * -160 - 30) + 'px'); document.body.appendChild(c); setTimeout(() => c.remove(), 1200); }
}
function reserva(d) {
  const id = ATIV().filter(i => dataPrincipal(i) > d).sort((a, b) => dataPrincipal(a) < dataPrincipal(b) ? -1 : 1)[0];
  if (!id) return 'Nada marcado.';
  return `Dia de reserva. Se tiveres tempo, refaz os exercícios que erraste de ${esc(S[id].curto)} (Análise → Treino dirigido).`;
}
function tarefaHTML(t, feito) {
  const c = S[t.subj].cor;
  let link = '';
  if (t.kind === 'estudo') link = `<a href="#${t.subj}" data-abrirtema="${t.tema}">Guia</a>`;
  else if (t.kind === 'ex') link = `<a href="#${t.subj}" data-treinotema="${t.subj}:${t.tema}">Fazer</a>`;
  else if (t.kind === 'sim') link = `<a href="#${t.subj}" data-ant="${t.subj}:${t.ant}">Abrir</a>`;
  else link = `<a href="#${t.subj}">Dicas</a>`;
  return `<div class="task ${feito ? 'done' : ''}" style="--c:${c}"><input type="checkbox" aria-label="Marcar como feita" data-done="${t.id}" ${feito || st.done[t.id] ? 'checked' : ''}><div class="t"><span class="chip" style="--c:${c};padding:1px 8px;font-size:12px"><span class="dot"></span>${esc(S[t.subj].curto)}</span> ${esc(t.titulo)}${t.parte ? ' (parte)' : ''}<small>${hm(t.min)}</small></div>${link}</div>`;
}

/* ----- Cadeira ----- */
function vCadeira(id) {
  const d = S[id], v = subview[id] || 'guia', h = hoje(), dp = dataPrincipal(id);
  const temasFeitos = d.temas.filter(t => st.done['st:' + t.id]).length;
  let html = `<section class="banner" style="--c:${d.cor}"><div><p class="small" style="margin:0;opacity:.85">${esc(d.docente)}</p><h1>${esc(d.nome)}</h1>
    <div class="row">${d.exames.map(e => `<span class="chip"><span class="dot"></span>${esc(e.fase)}: ${fmtC(st.datas[id] && e.principal ? st.datas[id] : e.data)} · ${esc(e.peso)}</span>`).join('')}</div>
    <p style="margin:14px 0 0"><span class="cnt">${Math.max(0, diff(h, dp))}</span> dias · ${temasFeitos} de ${d.temas.length} temas estudados</p></div>${ILUS[id]}</section>
    <section class="duo" style="--c:${d.cor}"><div class="card"><h3>Como é a prova</h3><p style="margin:0">${esc(d.formato)}</p><div class="bar" style="margin-top:14px"><i style="width:${Math.round(100 * temasFeitos / d.temas.length)}%"></i></div></div>
    <div class="postit"><p style="font-size:24px;margin-bottom:6px">o que importa</p><ul class="small" style="padding-left:18px;margin:0;font-family:var(--serif)">${d.dicas.map(x => `<li style="margin:4px 0">${x}</li>`).join('')}</ul></div></section>`;
  const sv = [['guia', 'Guia de estudo'], ['ex', 'Exercícios'], ['ant', 'Exames anteriores'], ...(d.ficha ? [['ficha', 'Ficha resolvida']] : []), ['mat', 'Slides e bibliografia']];
  html += `<div class="sub" style="--c:${d.cor}" role="tablist">${sv.map(([k, n]) => `<button aria-pressed="${v === k}" data-sv="${id}:${k}">${n}</button>`).join('')}</div>`;
  if (v === 'guia') html += d.temas.map((t, i) => temaHTML(id, t, i + 1)).join('');
  if (v === 'ex') html += `<div class="masonry" style="--c:${d.cor}">${d.temas.map(t => { const p = progTema(id, t); return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(t.titulo)}</b><span class="prog">${p.f}/${p.n}</span></div><div class="bar" style="margin:10px 0"><i style="width:${Math.round(100 * p.f / p.n)}%"></i></div><div class="row"><button class="pri" data-treinotema="${id}:${t.id}">${p.f ? 'Continuar' : 'Começar'}</button>${p.pct != null ? `<span class="small mute">${Math.round(p.pct * 100)}% dos pontos</span>` : ''}</div></div>`; }).join('')}</div>`;
  if (v === 'ant') html += `<div class="masonry" style="--c:${d.cor}">${d.antigos.map(a => { const ids = a.ex.map(e => typeof e === 'string' ? e : e.id); let p = 0, m = 0, f = 0; ids.forEach(x => { const r = R(id, x); if (r && r.pts != null) { p += r.pts; m += r.max; f++; } }); return `<div class="card"><b>${esc(a.titulo)}</b><p class="small mute">${esc(a.nota)}</p><p class="small" style="margin:0 0 8px">${ids.length} perguntas · cerca de ${hm(a.min)}${f ? ` · feitas ${f}, ${(20 * p / m).toFixed(1).replace('.', ',')}/20 nas corrigidas` : ''}</p><div class="row"><button class="pri" data-ant="${id}:${a.id}">Fazer na plataforma</button>${a.url ? `<a class="small" href="${esc(a.url)}" target="_blank" rel="noopener">Enunciado original</a>` : ''}</div><div class="row" style="margin-top:10px"><label class="small" for="pp_${a.id}">Fiz em papel, nota /20:</label><input id="pp_${a.id}" type="number" min="0" max="20" step="0.1" style="width:100px" data-papel="${a.id}" value="${st.papel[a.id] ?? ''}"></div></div>`; }).join('')}</div>`;
  if (v === 'ficha' && d.ficha) html += fichaHTML(id);
  if (v === 'mat') {
    html += `<div class="grid2" style="--c:${d.cor}"><div class="card"><h3>Bibliografia e apoio</h3><div class="links">${(d.leiturasTodas || []).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">${esc(l.tipo)}</span>${esc(l.t)}</a>`).join('')}${d.temas.flatMap(t => t.leituras || []).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">${esc(l.tipo)}</span>${esc(l.t)}</a>`).join('')}</div></div>
      <div class="card"><h3>Slides</h3><div class="links">${(d.slidesTodos || d.temas.flatMap(t => t.slides || [])).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">slides</span>${esc(l.t)}</a>`).join('')}</div>
      ${d.fichas ? `<h3 style="margin-top:14px">Fichas da professora</h3><div class="links">${d.fichas.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">ficha</span>${esc(l.t)}</a>`).join('')}</div>` : ''}</div></div>
      <p class="small mute">Os ficheiros abrem na tua Google Drive.</p>`;
  }
  return html;
}
function fichaHTML(id) {
  const d = S[id], f = d.ficha;
  return `<section class="card" style="--c:${d.cor};margin-bottom:14px"><h3>${esc(f.titulo)}</h3><p class="small" style="margin:0">${esc(f.intro)}</p><p class="small mute" style="margin:8px 0 0">As referências entre parênteses dizem onde está cada informação: Giddens (2013), caps. 1 e 3 e glossário; Mills (1959); Wieviorka (2010); slides das aulas, pela página do PDF.</p></section>` +
    f.respostas.map(r => { const t = d.temas.find(x => x.id === r.tema) || {}; return `<details class="tema ficha" style="--c:${t.cor || d.cor}"><summary><span class="tnum">${esc(r.n)}</span><div class="tt">${esc(r.pergunta)}<small>${esc(t.titulo || '')}</small></div></summary><div class="tbody">${r.html}<div class="row" style="margin-top:12px"><button class="pri" data-treinotema="${id}:${r.tema}">Treinar este tema</button></div></div></details>`; }).join('');
}
function vConta() {
  const cap = st.cap || capAuto();
  const estado = !SITE ? 'O teu progresso fica guardado neste navegador e na tua conta Claude.' : erroGravacao ? `<span style="color:var(--acc)">Não consegui guardar na conta (${esc(erroGravacao)}). O progresso fica neste navegador até voltar a ligar.</span>` : ultimaGravacao ? `Guardado na tua conta às ${ultimaGravacao.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}.` : 'Sincronizado com a tua conta.';
  return `<h1>Definições</h1><p class="mute">Tudo o que é teu e podes mudar quando quiseres. As alterações ficam guardadas logo.</p>
  ${SITE ? `<section class="card" style="margin-bottom:14px"><h2>Conta</h2><div class="ctl" style="display:grid;gap:12px">
    <div><label for="cnome">Nome (aparece no ranking)</label><div class="row"><input id="cnome" type="text" maxlength="30" value="${esc(nome)}" style="flex:1"><button class="pri" id="gnome">Guardar nome</button></div><p class="small" id="cnomemsg"></p></div>
    <p class="small mute" style="margin:0">${estado}</p>
    <div><button class="offbtn" id="sair2">Sair da conta</button></div></div></section>` : `<section class="card" style="margin-bottom:14px"><h2>Gravação</h2><p class="small mute" style="margin:0">${estado}</p></section>`}
  <section class="card" style="margin-bottom:14px"><h2>Que exames vais fazer</h2><p class="small mute">O plano, os separadores e o tempo por dia contam só com as cadeiras marcadas.</p><div class="cadbox">${ORDEM.map(id => `<label class="cadchk" style="--c:${S[id].cor}"><input type="checkbox" data-cad="${id}" ${ATIV().includes(id) ? 'checked' : ''}> ${esc(S[id].nome)}</label>`).join('')}</div></section>
  <section class="card" style="margin-bottom:14px"><h2>Datas dos exames</h2><p class="small mute">1.ª época. Se alguma data mudar, corrige-a aqui e o plano reorganiza-se.</p>${ATIV().map(id => `<div class="row" style="margin:6px 0"><span class="chip" style="--c:${S[id].cor};min-width:130px"><span class="dot"></span>${esc(S[id].curto)}</span><input type="date" data-data="${id}" value="${dataPrincipal(id)}" style="width:auto;flex:1"></div>`).join('')}</section>
  <section class="card" style="margin-bottom:14px"><h2>Ritmo de estudo</h2><div class="ctl"><div><label for="cap">Tempo de estudo por dia: <span id="capv">${hm(cap)}</span></label><input type="range" id="cap" min="45" max="720" step="15" value="${cap}"><div class="small mute">Mínimo para caber tudo: ${hm(capAuto())}. ${st.cap ? '<button class="offbtn" id="capauto">Voltar ao mínimo</button>' : 'Estás no mínimo.'}</div></div></div>
    <p class="small mute" style="margin:10px 0 0">Folgas: ${Object.keys(st.off || {}).filter(d => st.off[d]).sort().map(d => fmtC(d)).join(', ') || 'nenhuma'}. Mudam-se no Plano, no cartão «O teu tempo de estudo» ou na lista de cada dia.</p></section>`;
}
async function guardarNome() {
  const n = ($('#cnome').value || '').trim(), m = $('#cnomemsg');
  if (!n) { m.textContent = 'Escreve um nome.'; return; }
  m.textContent = 'A guardar…';
  try { const { error } = await supa.auth.updateUser({ data: { nome: n } }); if (error) throw error; nome = n; guardarSite(); m.textContent = 'Nome guardado.'; }
  catch (e) { m.textContent = 'Não consegui guardar o nome: ' + ((e && e.message) || e); }
}
function fichaNav(b, ds) {
  const w = b.closest('.fichaw'); if (!w) return;
  let g = ds.fgrp, q = ds.fq;
  if (ds.fir) { [g, q] = ds.fir.split('|'); }
  if (g) {
    w.querySelectorAll('.fsub button').forEach(x => x.setAttribute('aria-pressed', x.dataset.fgrp === g));
    w.querySelectorAll('.fpan').forEach(x => { x.hidden = x.dataset.g !== g; });
    if (!q) q = 'all';
  }
  const pan = w.querySelector('.fpan:not([hidden])'); if (!pan) return;
  if (q) {
    pan.querySelectorAll('.fqchips button').forEach(x => x.setAttribute('aria-pressed', x.dataset.fq === q));
    pan.querySelectorAll('.fq').forEach(x => { x.hidden = q !== 'all' && x.dataset.q !== q; });
  }
  if (ds.fir || ds.fq) (ds.fir ? w.querySelector('.fsub') : pan).scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function temaHTML(id, t, n) {
  const p = progTema(id, t), feito = st.done['st:' + t.id];
  return `<details class="tema" id="tema_${t.id}" style="--c:${t.cor || S[id].cor}"><summary><span class="tnum">${n}</span><div class="tt">${esc(t.titulo)}<small>${esc(t.aula)} · ${hm(t.min)} de estudo · ${p.f}/${p.n} exercícios</small></div><span class="chip">${feito ? '✓ Estudado' : 'Por estudar'}</span></summary>
  <div class="tbody">${t.guia}
  ${t.conceitos && t.conceitos.length ? `<h4>Conceitos para decorar</h4><div class="conc">${t.conceitos.map(([a, b]) => `<div><b>${esc(a)}</b>${esc(b)}</div>`).join('')}</div>` : ''}
  ${(t.slides || []).length || (t.leituras || []).length ? `<h4>Materiais</h4><div class="links">${(t.slides || []).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">slides</span>${esc(l.t)}</a>`).join('')}${(t.leituras || []).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><span class="k">${esc(l.tipo)}</span>${esc(l.t)}</a>`).join('')}</div>` : ''}
  <div class="row" style="margin-top:14px"><button class="pri" data-treinotema="${id}:${t.id}">Praticar este tema (${(t.pratica || t.ex).length})</button><button data-estudei="${t.id}">${feito ? 'Desmarcar «já estudei»' : 'Já estudei'}</button></div></div></details>`;
}

/* ----- Análise ----- */
const TIPO = { mc: 'Escolha múltipla', num: 'Cálculo', aberta: 'Desenvolvimento' };
function stats(id) {
  const rs = st.resp[id] || {}; const porTema = {}, porTipo = {}; let p = 0, m = 0, n = 0;
  Object.entries(rs).forEach(([eid, r]) => {
    const x = EX[eid]; if (!x || r.pts == null) return; n++; p += r.pts; m += r.max;
    const tt = porTema[x.tema] = porTema[x.tema] || { p: 0, m: 0, n: 0 }; tt.p += r.pts; tt.m += r.max; tt.n++;
    const tp = porTipo[x.e.tipo] = porTipo[x.e.tipo] || { p: 0, m: 0 }; tp.p += r.pts; tp.m += r.max;
  });
  return { p, m, n, porTema, porTipo };
}
function vAnalise() {
  let html = `<h1>Análise</h1><p class="mute">Calculada a partir dos exercícios que já corrigiste. Os pontos perdidos mostram onde a nota sobe mais depressa.</p>`;
  html += `<div class="grid2">` + ATIV().map(id => {
    const s = stats(id), d = S[id];
    const temas = Object.entries(s.porTema).map(([tid, v]) => ({ t: d.temas.find(x => x.id === tid), ...v })).filter(x => x.t).sort((a, b) => (b.m - b.p) - (a.m - a.p));
    return `<div class="card" style="--c:${d.cor}"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(d.curto)}</h3><span class="chip"><span class="dot"></span>${s.n} corrigidos</span></div>
      ${s.n ? `<div class="big" style="margin:8px 0;color:${d.cor}">${(20 * s.p / s.m).toFixed(1).replace('.', ',')}<span style="font-size:20px"> /20</span></div>
      <h4>Pontos a recuperar</h4>${temas.slice(0, 5).map(x => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span class="small">${esc(x.t.titulo)}</span><span class="prog">−${(x.m - x.p).toFixed(1).replace('.', ',')} pts</span></div><div class="bar"><i style="width:${Math.round(100 * x.p / x.m)}%"></i></div></div>`).join('')}
      <h4>Por tipo de pergunta</h4>${Object.entries(s.porTipo).map(([k, v]) => `<div class="row" style="justify-content:space-between"><span class="small">${TIPO[k]}</span><b>${(20 * v.p / v.m).toFixed(1).replace('.', ',')}/20</b></div>`).join('')}
      <div class="row" style="margin-top:14px"><button class="pri" data-dirigido="${id}" ${s.n < 6 ? 'disabled' : ''}>Treino dirigido</button>${s.n < 6 ? `<span class="small mute">Precisa de pelo menos 6 exercícios corrigidos (faltam ${6 - s.n}).</span>` : ''}</div>`
      : `<p class="mute">Ainda não corrigiste exercícios desta cadeira.</p>`}</div>`;
  }).join('') + `</div>`;
  html += paraRever();
  html += `<section class="card" style="margin-top:16px"><h2>Ficha personalizada</h2><p class="mute">Escolhe a matéria, por exemplo a do próximo exame, e a plataforma monta a ficha.</p>
    <div class="ctl"><div><label for="fsubj">Cadeira</label><select id="fsubj">${ATIV().map(id => `<option value="${id}">${esc(S[id].nome)}</option>`).join('')}</select></div>
    <div><label for="fn">Quantos exercícios</label><select id="fn"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></div>
    <div><label for="ftipo">Tipo</label><select id="ftipo"><option value="mix">Misturado</option><option value="auto">Só escolha múltipla e cálculo</option><option value="aberta">Só desenvolvimento</option></select></div>
    <div><label><input type="checkbox" id="fnovos" checked style="width:auto;min-height:auto"> Só os que ainda não fiz</label></div></div>
    <div id="ftemas" class="row" style="margin-top:12px"></div>
    <div class="row" style="margin-top:12px"><button class="pri" id="fcriar">Criar ficha</button><span class="small mute" id="fmsg"></span></div></section>`;
  setTimeout(fTemas, 0);
  return html;
}
function paraRever() {
  const blocos = ATIV().map(id => {
    const d = S[id], porTema = {};
    for (const t of d.temas) for (const e of t.ex) {
      const r = R(id, e.id); if (!r || e.tipo !== 'aberta') continue;
      let itens = [];
      if (r.critMarcado && e.criterios) itens = e.criterios.filter((c, k) => !(r.crit && r.crit[k])).map(strip);
      else if (r.falta && r.falta.length) itens = r.falta.map(String);
      if (itens.length) (porTema[t.id] = porTema[t.id] || { t, itens: [] }).itens.push(...itens);
    }
    const L = Object.values(porTema); if (!L.length) return '';
    return `<div class="card" style="--c:${d.cor}"><h3 style="margin:0 0 6px">${esc(d.curto)}</h3>${L.map(x => `<p class="small" style="margin:10px 0 4px"><b>${esc(x.t.titulo)}</b></p><ul class="crit" style="margin:0">${[...new Set(x.itens)].map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('')}</div>`;
  }).filter(Boolean);
  return `<section style="margin-top:16px"><h2>Para rever</h2><p class="mute">O que faltou nas tuas respostas de desenvolvimento: os critérios que não marcaste e o que a correção por IA apontou.</p>${blocos.length ? `<div class="grid2">${blocos.join('')}</div>` : '<p class="small mute">Ainda nada. Depois de corrigires uma pergunta de desenvolvimento, marca os critérios que puseste e o resto aparece aqui.</p>'}</section>`;
}
function fTemas() {
  const s = $('#fsubj'); if (!s) return; const d = S[s.value];
  $('#ftemas').innerHTML = d.temas.map(t => `<label class="chip" style="--c:${d.cor}"><input type="checkbox" value="${t.id}" checked style="width:auto;min-height:auto"> ${esc(t.titulo)}</label>`).join('');
}

/* ===== Runner de exercícios ===== */
let run = null; // {titulo, subj, ids, i, rascunho:{}}
function abrirRunner(titulo, subj, ids, i = 0) {
  if (!ids.length) { alertBox('Não há exercícios para estes filtros.'); return; }
  run = { titulo, subj, ids, i, rascunho: {} };
  $('#runner').classList.add('on'); document.body.style.overflow = 'hidden';
  vRun();
}
function fecharRunner() { run = null; $('#runner').classList.remove('on'); document.body.style.overflow = ''; render(); }
function alertBox(t) { const m = $('#fmsg'); if (m) m.textContent = t; }
function vRun() {
  const el = $('#runner'); if (!run) return;
  const id = run.ids[run.i], x = EX[id], e = x.e, r = R(x.subj, id), d = S[x.subj];
  const tema = d.temas.find(t => t.id === x.tema);
  const max = e.tipo === 'mc' ? 1 : e.pontos;
  let corpo = '';
  if (e.tipo === 'mc') {
    corpo = e.opcoes.map((o, k) => {
      let cl = ''; if (r) { if (k === e.correta) cl = 'right'; else if (r.resp === k) cl = 'wrong'; } else if (run.rascunho[id] === k) cl = 'sel';
      return `<button class="opt ${cl}" data-op="${k}" ${r ? 'disabled' : ''}>(${'ABCDE'[k]}) ${o}</button>`;
    }).join('');
    if (!r) corpo += `<div class="row"><button class="pri" data-corrigir ${run.rascunho[id] == null ? 'disabled' : ''}>Corrigir</button><button data-branco>Deixar em branco</button></div>`;
  } else if (e.tipo === 'num') {
    corpo = `<label for="numresp" class="small">A tua resposta (número; usa vírgula ou ponto)</label><input id="numresp" type="text" inputmode="decimal" value="${esc(r ? r.resp : (run.rascunho[id] ?? ''))}" ${r ? 'disabled' : ''}>`;
    if (!r) corpo += `<div class="row" style="margin-top:10px"><button class="pri" data-corrigir>Corrigir</button><button data-branco>Ver resolução</button></div>`;
  } else {
    corpo = `<label for="abresp" class="small">Escreve a tua resposta como no exame${x.subj === 'mat' ? ' (podes escrever contas em texto, ex.: x^2, sqrt(x), ln(x))' : ''}</label><textarea id="abresp" ${r ? 'disabled' : ''}>${esc(r ? r.resp : (run.rascunho[id] ?? ''))}</textarea>`;
    if (!r) corpo += `<div class="row" style="margin-top:10px"><button class="pri" data-ia ${sample ? '' : 'disabled'}>Corrigir com IA</button><button data-auto>Ver resposta modelo e autoavaliar</button><button data-copiar>Copiar para corrigir no Claude</button></div>${sample ? '' : '<p class="small mute">A correção por IA não está disponível aqui: copia a pergunta e a tua resposta para o Claude, ou autoavalia-te.</p>'}<p class="small mute" id="iamsg"></p>`;
  }
  let fb = '';
  if (r) {
    const okc = r.pts >= max * 0.75 ? 'ok' : 'ko';
    fb = `<div class="fb ${okc}"><div class="score">${fmtN(r.pts)} / ${fmtN(max)} ${max === 1 ? 'ponto' : 'valores'}</div>`;
    if (r.coment) fb += `<p id="coment"></p>`;
    if (e.explicacao) fb += `<p>${e.explicacao}</p>`;
    if (e.criterios && e.tipo === 'aberta') fb += `<h4>Critérios de correção</h4><p class="small mute" style="margin:0 0 6px">Opcional: marca o que puseste na tua resposta. O que ficar por marcar aparece na Análise, em «Para rever».</p><ul class="crit critchk">${e.criterios.map((c, k) => `<li><label><input type="checkbox" data-crit="${k}" ${r.crit && r.crit[k] ? 'checked' : ''}> <span>${c}</span></label></li>`).join('')}</ul>`;
    else if (e.criterios) fb += `<h4>Critérios de correção</h4><ul class="crit">${e.criterios.map(c => `<li>${c}</li>`).join('')}</ul>`;
    if (r.falta && r.falta.length) fb += `<p class="small"><b>Faltou:</b> <span id="falta"></span></p>`;
    if (e.modelo) fb += `<div class="modelo"><b>Resposta modelo</b>${e.modelo}</div>`;
    if (r.self) fb += `<div class="notabox"><label for="notaclaude"><b>Nota que o Claude te deu</b></label><div class="row" style="margin-top:6px"><input id="notaclaude" type="text" inputmode="decimal" placeholder="ex.: 1,5" style="width:110px"><span>/ ${fmtN(max)} ${max === 1 ? "ponto" : "valores"}</span><button class="pri" data-nota>Registar nota</button></div><p class="small" id="notamsg" style="margin:6px 0 0;color:var(--acc)"></p></div>`;
    if (r.self) fb += `<div class="row" style="margin-top:10px"><span class="small">Ou autoavalia-te: quanto acertaste?</span>${[1, 0.5, 0].map(f => `<button data-self="${f}">${f === 1 ? 'Tudo' : f === 0.5 ? 'Metade' : 'Pouco ou nada'}</button>`).join('')}</div>`;
    fb += `<div class="row" style="margin-top:10px"><button data-refazer>Refazer</button></div></div>`;
  }
  el.innerHTML = `<div class="rtop"><div class="wrap"><button data-fechar>← Voltar</button><b>${esc(run.titulo)}</b><span class="prog">${run.ids.filter(i => R(EX[i].subj, i)).length} de ${run.ids.length} feitos</span></div>
    <div class="wrap"><div class="pager">${run.ids.map((i, k) => { const rr = R(EX[i].subj, i), mx = EX[i].e.tipo === 'mc' ? 1 : EX[i].e.pontos; const c = rr ? (rr.pts >= mx * 0.75 ? 'ok' : 'ko') : ''; return `<button class="${k === run.i ? 'cur' : ''} ${c}" data-ir="${k}" aria-label="Exercício ${k + 1}">${k + 1}</button>`; }).join('')}</div></div></div>
    <div class="wrap"><div class="q" style="--c:${d.cor}"><div class="qmeta">${esc(d.curto)} · ${esc(tema ? tema.titulo : '')} · ${TIPO[e.tipo]} · ${fmtN(max)} ${max === 1 ? 'ponto' : 'valores'}</div>
    <div class="qtext">${e.enunciado}</div>${corpo}${fb}
    <div class="row" style="margin-top:22px;justify-content:space-between"><button data-ir="${run.i - 1}" ${run.i ? '' : 'disabled'}>← Anterior</button><button class="pri" data-ir="${run.i + 1}" ${run.i < run.ids.length - 1 ? '' : 'disabled'}>Seguinte →</button></div></div></div>`;
  if (r && r.coment) $('#coment').textContent = r.coment;
  if (r && r.falta && r.falta.length) $('#falta').textContent = r.falta.join('; ');
  math(el);
  el.scrollTop = 0;
}
const fmtN = n => (Math.round(n * 10) / 10).toString().replace('.', ',');

async function corrigirIA() {
  const id = run.ids[run.i], x = EX[id], e = x.e;
  const txt = ($('#abresp')?.value || '').trim();
  if (txt.length < 15) { $('#iamsg').textContent = 'Escreve uma resposta um pouco mais longa antes de pedir a correção.'; return; }
  run.rascunho[id] = txt;
  $('#iamsg').textContent = 'A corrigir…';
  const prompt = `És docente universitário em Portugal e corriges uma resposta de exame da cadeira "${S[x.subj].nome}" com rigor e justiça. Responde em português de Portugal.
PERGUNTA: ${strip(e.enunciado)}
COTAÇÃO: ${e.pontos} valores
CRITÉRIOS DE CORREÇÃO (cada um vale aproximadamente o mesmo):
${e.criterios.map((c, i) => (i + 1) + '. ' + strip(c)).join('\n')}
RESPOSTA MODELO (referência, não é a única resposta certa): ${strip(e.modelo)}
RESPOSTA DA ALUNA: """${txt}"""
Atribui a cotação com base nos critérios que a resposta cumpre de facto. Não dês pontos por ideias que não estão escritas. Se a resposta estiver em branco ou fora do tema, dá 0.
Devolve só JSON: {"pontos": número de 0 a ${e.pontos} com uma casa decimal, "comentario": "2 a 4 frases diretas: o que está bem e o que falta para a cotação máxima", "emFalta": ["critérios em falta, curtos"]}`;
  try {
    const v = await sample.json(prompt, { modelTier: 'default' });
    const pts = Math.max(0, Math.min(e.pontos, Number(v.pontos) || 0));
    setR(x.subj, id, { resp: txt, pts, max: e.pontos, coment: String(v.comentario || ''), falta: Array.isArray(v.emFalta) ? v.emFalta.map(String).slice(0, 8) : [], ts: Date.now() });
    verificarAutoEx(x.subj, x.tema); vRun();
  } catch (err) {
    $('#iamsg').textContent = err && err.code === 'rate_limited' ? 'Muitos pedidos seguidos; espera um pouco ou usa a autoavaliação.' : 'Não foi possível corrigir agora. Usa «Ver resposta modelo e autoavaliar».';
  }
}
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/* ===== Eventos ===== */
document.addEventListener('click', ev => {
  const b = ev.target.closest('button,a,[data-off]'); if (!b) return;
  const ds = b.dataset;
  if (b.id === 'lentrar') { acaoLogin(false); return; }
  if (b.id === 'lcriar') { acaoLogin(true); return; }
  if (b.id === 'sair2') { supa.auth.signOut().then(() => location.reload()); return; }
  if (b.id === 'sair') { supa.auth.signOut().then(() => location.reload()); return; }
  if (b.id === 'cadok') { st.cadeirasOk = true; if (!Array.isArray(st.cadeiras)) st.cadeiras = ATIV(); guardar(); render(); return; }
  if (b.id === 'gnome') { guardarNome(); return; }
  if (b.id === 'rankrefresh') { rankCache = null; render(); return; }
  if (ds.copiar !== undefined) { copiarParaClaude(); return; }
  if (ds.off) { st.off[ds.off] = !st.off[ds.off]; guardar(); render(); return; }
  if (b.id === 'capauto') { st.cap = null; guardar(); render(); return; }
  if (ds.compensa) { st.cap = null; guardar(); render(); return; }
  if (ds.hoje) { setDia(hoje(), ds.hoje); return; }
  if (ds.limpa) { setDia(ds.limpa, 'n'); return; }
  if (ds.fgrp || ds.fq || ds.fir) { fichaNav(b, ds); return; }
  if (ds.sv) { const [s, v] = ds.sv.split(':'); subview[s] = v; render(); return; }
  if (ds.estudei) { const k = 'st:' + ds.estudei; st.done[k] = !st.done[k]; if (st.done[k]) { st.doneAt[k] = hoje(); const r = b.getBoundingClientRect(); festa(r.left, r.top); } guardar(); const open = ds.estudei; render(); const t = $('#tema_' + open); if (t) { t.open = true; t.scrollIntoView(); } return; }
  if (ds.abrirtema) { ev.preventDefault(); const [s] = [b.getAttribute('href').slice(1)]; subview[s] = 'guia'; location.hash = s; setTimeout(() => { const t = $('#tema_' + ds.abrirtema); if (t) { t.open = true; t.scrollIntoView(); } }, 50); return; }
  if (ds.treinotema) { ev.preventDefault(); const [s, tid] = ds.treinotema.split(':'); const t = S[s].temas.find(x => x.id === tid); const ids = t.pratica ? t.pratica.slice() : t.ex.map(e => e.id); const k = ids.findIndex(i => !R(s, i)); abrirRunner(t.titulo, s, ids, Math.max(0, k)); return; }
  if (ds.ant) { ev.preventDefault(); const [s, aid] = ds.ant.split(':'); const a = S[s].antigos.find(x => x.id === aid); abrirRunner(a.titulo, s, a.ex.map(e => typeof e === 'string' ? e : e.id)); return; }
  if (ds.dirigido) {
    const s = ds.dirigido, stt = stats(s), d = S[s];
    const fracos = Object.entries(stt.porTema).sort((a, b) => a[1].p / a[1].m - b[1].p / b[1].m).slice(0, 3).map(x => x[0]);
    const pool = d.temas.filter(t => fracos.includes(t.id)).flatMap(t => t.ex.map(e => e.id));
    const ids = [...pool.filter(i => !R(s, i)), ...pool.filter(i => { const r = R(s, i); return r && r.pts < r.max * 0.75; })].slice(0, 10);
    abrirRunner('Treino dirigido: ' + d.curto, s, ids); return;
  }
  if (b.id === 'fcriar') {
    const s = $('#fsubj').value, n = +$('#fn').value, tipo = $('#ftipo').value, novos = $('#fnovos').checked;
    const ts = [...document.querySelectorAll('#ftemas input:checked')].map(i => i.value);
    let pool = S[s].temas.filter(t => ts.includes(t.id)).flatMap(t => t.ex);
    if (tipo === 'auto') pool = pool.filter(e => e.tipo !== 'aberta'); if (tipo === 'aberta') pool = pool.filter(e => e.tipo === 'aberta');
    if (novos) pool = pool.filter(e => !R(s, e.id));
    pool = pool.map(e => [Math.random(), e.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
    abrirRunner('Ficha personalizada: ' + S[s].curto, s, pool); return;
  }
  // runner
  if (!run) return;
  const id = run.ids[run.i], x = EX[id], e = x.e;
  if (ds.fechar !== undefined) { fecharRunner(); return; }
  if (ds.ir !== undefined) { guardarRascunho(); const k = +ds.ir; if (k >= 0 && k < run.ids.length) { run.i = k; vRun(); } return; }
  if (ds.op !== undefined) { run.rascunho[id] = +ds.op; vRun(); return; }
  if (ds.corrigir !== undefined) {
    if (e.tipo === 'mc') { const k = run.rascunho[id]; setR(x.subj, id, { resp: k, pts: k === e.correta ? 1 : 0, max: 1, ts: Date.now() }); }
    else { const raw = ($('#numresp').value || '').trim(); const v = parseFloat(raw.replace(/\s/g, '').replace(',', '.')); const ok = !isNaN(v) && Math.abs(v - e.resposta) <= (e.tol || 0.001); setR(x.subj, id, { resp: raw, pts: ok ? e.pontos : 0, max: e.pontos, ts: Date.now() }); }
    verificarAutoEx(x.subj, x.tema); vRun(); return;
  }
  if (ds.branco !== undefined) { const mx = e.tipo === 'mc' ? 1 : e.pontos; setR(x.subj, id, { resp: e.tipo === 'num' ? ($('#numresp').value || '') : null, pts: 0, max: mx, ts: Date.now() }); verificarAutoEx(x.subj, x.tema); vRun(); return; }
  if (ds.ia !== undefined) { corrigirIA(); return; }
  if (ds.auto !== undefined) { const txt = $('#abresp').value; setR(x.subj, id, { resp: txt, pts: 0, max: e.pontos, self: true, ts: Date.now() }); vRun(); return; }
  if (ds.nota !== undefined) {
    const v = parseFloat(($('#notaclaude').value || '').replace(',', '.'));
    if (isNaN(v) || v < 0 || v > e.pontos) { $('#notamsg').textContent = `Escreve um número entre 0 e ${fmtN(e.pontos)}.`; return; }
    const r = R(x.subj, id); setR(x.subj, id, { ...r, pts: Math.round(v * 10) / 10, self: false, fonte: 'claude' }); verificarAutoEx(x.subj, x.tema); vRun(); return;
  }
  if (ds.self !== undefined) { const r = R(x.subj, id); setR(x.subj, id, { ...r, pts: Math.round(e.pontos * +ds.self * 10) / 10, self: false }); verificarAutoEx(x.subj, x.tema); vRun(); return; }
  if (ds.refazer !== undefined) { const r = R(x.subj, id); run.rascunho[id] = e.tipo === 'mc' ? undefined : (r && r.resp) || ''; delete st.resp[x.subj][id]; guardar(); vRun(); return; }
});
function guardarRascunho() { if (!run) return; const id = run.ids[run.i]; const t = $('#abresp') || $('#numresp'); if (t && !t.disabled) run.rascunho[id] = t.value; }
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.done) { const k = t.dataset.done; st.done[k] = t.checked; if (t.checked) st.doneAt[k] = hoje(); else delete st.doneAt[k]; guardar(); if (t.checked) { const r = t.getBoundingClientRect(); festa(r.left, r.top); } render(); }
  if (t.dataset.data) { if (t.value) { st.datas[t.dataset.data] = t.value; guardar(); render(); } }
  if (t.dataset.papel) { const v = parseFloat(t.value); if (isNaN(v)) delete st.papel[t.dataset.papel]; else st.papel[t.dataset.papel] = Math.max(0, Math.min(20, v)); guardar(); }
  if (t.id === 'fsubj') fTemas();
  if (t.id === 'cap') { st.cap = +t.value; guardar(); render(); }
  if (t.dataset.dia) setDia(t.dataset.dia, t.value);
  if (t.dataset.crit !== undefined && run) { const id = run.ids[run.i], x = EX[id], r = R(x.subj, id); if (r) { const c = { ...(r.crit || {}) }; c[t.dataset.crit] = t.checked; setR(x.subj, id, { ...r, crit: c, critMarcado: true }); } return; }
  if (t.dataset.cad) { const sel = new Set(ATIV()); if (t.checked) sel.add(t.dataset.cad); else sel.delete(t.dataset.cad); if (!sel.size) { t.checked = true; return; } st.cadeiras = ORDEM.filter(i => sel.has(i)); guardar(); render(); }
});
document.addEventListener('input', ev => { if (ev.target.id === 'cap') { const v = $('#capv'); if (v) v.textContent = hm(+ev.target.value); } });
document.addEventListener('keydown', ev => {
  if (!run) return;
  if (ev.key === 'Escape') fecharRunner();
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  if (ev.key === 'ArrowRight' && run.i < run.ids.length - 1) { run.i++; vRun(); }
  if (ev.key === 'ArrowLeft' && run.i > 0) { run.i--; vRun(); }
});

/* Rascunhos e posição sobrevivem a uma nova versão da página */
window.claude?.hot?.snapshot?.(() => { guardarRascunho(); return { rota, subview, run }; });
const arrancar = (data) => iniciar().then(() => {
  if (data && data.subview) subview = data.subview;
  if (data && data.run && data.run.ids && data.run.ids.every(i => EX[i])) { run = data.run; $('#runner').classList.add('on'); document.body.style.overflow = 'hidden'; vRun(); }
  render();
});
window.claude?.hot?.ready ? window.claude.hot.ready(arrancar) : arrancar(window.claude?.hot?.data ?? {});
}
