/* ---------- PONTOS POR ASSUNTO ----------
   Cada tópico da pauta ganha uma lista de pontos (subassuntos), cada um com
   situação e vínculo opcional com uma ação (ACT-xx/SON-xx...).
   Modelo:
     PONTOS = { "<topicNumber>": [ {t:"texto", s:"andamento", a:"ACT-01"} ] }
   Situações: aberto | feito | decisao | risco | novo | andamento
*/
var PONTOS = window.PONTOS_DADOS || {};

var PONTO_SIT = {
  aberto:    { rot: "Em aberto",    cls: "bg-slate-100 text-slate-700 border-slate-300",     marca: "○" },
  andamento: { rot: "Em andamento", cls: "bg-sky-50 text-sky-800 border-sky-300",            marca: "◐" },
  feito:     { rot: "Resolvido",    cls: "bg-emerald-50 text-emerald-800 border-emerald-300", marca: "✓" },
  decisao:   { rot: "Decisão",      cls: "bg-indigo-50 text-indigo-800 border-indigo-300",    marca: "◆" },
  risco:     { rot: "Atenção",      cls: "bg-rose-50 text-rose-800 border-rose-300",          marca: "▲" },
  novo:      { rot: "Novo",         cls: "bg-amber-50 text-amber-900 border-amber-300",       marca: "★" }
};

var PONTO_FILTRO = "todos";   /* todos | aberto | feito */

function pontosDe(n) {
  var arr = PONTOS[String(n)] || [];
  return arr.map(function (p, i) {
    return { n: Number(n), i: i, t: p.t, s: p.s || "aberto", a: p.a || "", id: "pt-" + n + "-" + i };
  });
}

function achadoPorId(id) {
  if (!id) return null;
  for (var i = 0; i < T.length; i++) if (T[i].id === id) return T[i];
  return null;
}

function contaPontos() {
  var tot = 0, ab = 0, ri = 0, fe = 0;
  Object.keys(PONTOS).forEach(function (k) {
    (PONTOS[k] || []).forEach(function (p) {
      tot++;
      if (p.s === "risco") ri++;
      if (p.s === "feito") fe++; else ab++;
    });
  });
  return { tot: tot, abertos: ab, riscos: ri, feitos: fe };
}

/* O filtro global de status vale tambem aqui: quando "Concluido" nao esta
   marcado, ponto resolvido nao aparece. MULTI.status vazio = todos os status. */
function statusPts() {
  return (typeof MULTI !== "undefined" && MULTI.status) ? MULTI.status : [];
}
function statusIncluiConcluido() {
  var st = statusPts();
  return st.length === 0 || st.indexOf("Conclu\u00eddo") >= 0;
}
function statusIncluiAberto() {
  var st = statusPts();
  return st.length === 0 || st.indexOf("Pendente") >= 0 || st.indexOf("Em Andamento") >= 0;
}

function passaFiltroPonto(p) {
  /* Ponto resolvido so aparece quando "Concluido" esta marcado no filtro de status. */
  if (p.s === "feito") return statusIncluiConcluido() && PONTO_FILTRO !== "aberto";
  if (!statusIncluiAberto()) return false;
  return PONTO_FILTRO !== "feito";
}


function blocoPonto(p) {
  var sit = PONTO_SIT[p.s] || PONTO_SIT.aberto;
  var ac = achadoPorId(p.a);
  var acTxt = "";
  if (ac) {
    var st = ac.status || "";
    var stCls = st === "Concluído" ? "text-emerald-700" : (st === "Em Andamento" ? "text-sky-700" : "text-slate-500");
    acTxt = '<button data-abrir="' + esc(ac.id) + '" class="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-sky-700 border border-slate-200 rounded px-1.5 py-0.5">' +
            '<span class="' + stCls + '">' + esc(st) + '</span> · ' + esc(ac.id) + ' · ' + esc(ac.assignee) + ' · ' + esc(ac.deadline) + '</button>';
  }
  return '<li class="flex items-start gap-2 py-1.5 border-b border-slate-100 last:border-0" data-ponto="' + p.id + '">' +
         '<span class="shrink-0 mt-0.5 text-xs ' + sit.cls.split(" ")[1] + '">' + sit.marca + '</span>' +
         '<div class="min-w-0 flex-1"><div class="text-xs text-slate-800 leading-snug">' + esc(p.t) + '</div>' +
         '<span class="inline-block mt-0.5 px-1.5 py-[1px] rounded border text-[9px] font-bold uppercase tracking-wide ' + sit.cls + '">' + sit.rot + '</span>' +
         acTxt + '</div></li>';
}

function painelPontos(t) {
  var todos = pontosDe(t.n);
  var pts = todos.filter(passaFiltroPonto);
  var ocultosPeloStatus = (PONTO_FILTRO === "todos" && !statusIncluiConcluido())
    ? todos.filter(function (p) { return p.s === "feito"; }).length : 0;
  if (!pts.length && !ocultosPeloStatus) return "";
  var feitos = pts.filter(function (p) { return p.s === "feito"; }).length;
  var abertos = pts.length - feitos;
  var resumo = [];
  if (abertos) resumo.push(abertos + " em aberto");
  if (feitos) resumo.push(feitos + " resolvido" + (feitos > 1 ? "s" : ""));
  if (ocultosPeloStatus) resumo.push(ocultosPeloStatus + " resolvido" + (ocultosPeloStatus > 1 ? "s" : "") + " oculto" + (ocultosPeloStatus > 1 ? "s" : "") + " (status Concluído desmarcado)");
  if (!pts.length) return '<div class="mt-3 border border-dashed border-slate-200 rounded-lg px-3 py-2 text-[11px] text-slate-400">' + resumo.join(" \u00b7 ") + '</div>';
  return '<div class="mt-3 border border-slate-200 rounded-lg overflow-hidden">' +
         '<div class="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">' +
         '<span class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Pontos do assunto</span>' +
         '<span class="text-[10px] text-slate-400">' + resumo.join(" · ") + '</span></div>' +
         '<ul class="px-3 py-1">' + pts.map(blocoPonto).join("") + '</ul></div>';
}

/* ---------- Aba Ata / Tópicos com os pontos ---------- */
function pautaComPontos(l) {
  var c = document.getElementById("vPauta"), map = {};
  (DADOS.acoes || []).forEach(function (a) { if (!map[a.topicNumber]) map[a.topicNumber] = { n: a.topicNumber, title: a.topicTitle, area: a.area, acts: [] }; });
  l.forEach(function (a) { if (map[a.topicNumber]) map[a.topicNumber].acts.push(a); });
  /* tópicos que só existem na pauta (sem ação agora) */
  Object.keys(PONTOS).forEach(function (k) {
    if (!map[k]) {
      var achou = (DADOS.acoes || []).filter(function (a) { return String(a.topicNumber) === String(k); })[0];
      map[k] = { n: Number(k), title: achou ? achou.topicTitle : ("Tópico " + k), area: achou ? achou.area : "Institucional", acts: [] };
    }
  });

  var barra = '<div class="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center gap-2 flex-wrap sticky top-0 z-10">' +
    '<span class="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Pontos</span>' +
    '<button data-pf="todos" class="pf px-2 py-1 rounded text-[11px] border ' + (PONTO_FILTRO === "todos" ? "bg-sky-900 text-white border-sky-900 font-bold" : "bg-white text-slate-600 border-slate-300") + '">Todos</button>' +
    '<button data-pf="aberto" class="pf px-2 py-1 rounded text-[11px] border ' + (PONTO_FILTRO === "aberto" ? "bg-sky-900 text-white border-sky-900 font-bold" : "bg-white text-slate-600 border-slate-300") + '">Só o que está aberto</button>' +
    '<button data-pf="feito" class="pf px-2 py-1 rounded text-[11px] border ' + (PONTO_FILTRO === "feito" ? "bg-sky-900 text-white border-sky-900 font-bold" : "bg-white text-slate-600 border-slate-300") + '">Só o resolvido</button>' +
    '<span class="ml-auto text-[10px] text-slate-400" id="ptResumo"></span></div>';

  c.innerHTML = barra + Object.keys(map).sort(function (x, y) { return x - y; }).map(function (k) {
    var t = map[k], txt = (DADOS.ata || {})[k] || "";
    var pts = pontosDe(t.n);
    var abertosN = pts.filter(function (p) { return p.s !== "feito"; }).length;
    var riscoN = pts.filter(function (p) { return p.s === "risco"; }).length;
    var badge = pts.length ? '<span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold shrink-0">' + abertosN + '/' + pts.length + '</span>' : '';
    var riscoBadge = riscoN ? '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold shrink-0">▲ ' + riscoN + '</span>' : '';
    var corpo = painelPontos(t);
    if (!corpo) {
      /* tópicos antigos (21, 22...) sem pontos: cai no texto da ata */
      corpo = txt ? '<div class="mt-3 text-xs text-slate-600 leading-relaxed bg-sky-50/50 border-l-2 border-sky-300 pl-3 py-2 rounded-r">' + txt + '</div>' : "";
      if (pts.length === 0 && !txt) corpo = '<div class="mt-3 text-xs text-slate-400 italic">Sem pontos cadastrados neste assunto.</div>';
    }
    return '<div class="bg-white rounded-xl border border-slate-200 overflow-hidden">' +
      '<div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">' +
      '<div class="flex items-center gap-2 min-w-0"><span class="w-6 h-6 rounded-full bg-sky-900 text-white flex items-center justify-center text-xs font-bold shrink-0">' + t.n + '</span>' +
      '<h3 class="text-sm font-bold text-slate-900 truncate">' + esc(t.title) + '</h3>' + badge + riscoBadge + '</div>' +
      '<span class="hidden sm:inline px-2 py-0.5 rounded text-xs border shrink-0 ' + (AREA[t.area] || "") + '">' + esc(t.area) + '</span></div>' +
      '<div class="p-4">' + corpo +
      (t.acts.length ? '<div class="mt-3"><div class="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Próximos passos</div><div class="grid grid-cols-1 md:grid-cols-2 gap-2">' + t.acts.map(function (a) {
        var d = a.status === "Concluído";
        return '<div class="p-2.5 rounded-lg border ' + (d ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200 hover:border-sky-300") + ' flex justify-between gap-2 text-xs cursor-pointer" data-abrir="' + esc(a.id) + '"><div><div class="font-semibold ' + (d ? "line-through text-slate-400" : "text-slate-900") + '">' + esc(a.title) + '</div><div class="text-[11px] text-slate-500 mt-0.5"><strong>Resp:</strong> ' + esc(a.assignee) + ' · <strong>Prazo:</strong> ' + esc(a.deadline) + '</div></div><button data-toggle="' + esc(a.id) + '" class="shrink-0 ' + (d ? "text-emerald-600" : "text-slate-400 hover:text-emerald-600") + '">' + (d ? "✓" : "○") + '</button></div>';
      }).join("") + '</div></div>' : '<div class="mt-3 text-xs text-slate-400 italic">Sem ações nesta filtragem.</div>') +
      '</div></div>';
  }).join("");

  var filtroBtns = c.querySelectorAll(".pf");
  for (var i = 0; i < filtroBtns.length; i++) {
    filtroBtns[i].onclick = function () { PONTO_FILTRO = this.getAttribute("data-pf"); pautaComPontos(l); };
  }
  var r = contaPontos();
  var res = document.getElementById("ptResumo");
  if (res) res.textContent = r.tot + " pontos · " + r.abertos + " em aberto · " + r.riscos + " em atenção";
  telaPts();
}

/* KPIs da tela inicial */
function telaPts() {
  var r = contaPontos();
  var a = document.getElementById("kptAtencao"); if (a) a.textContent = r.riscos;
  var n = document.getElementById("kPtsN"); if (n) n.textContent = r.tot;
  var b = document.getElementById("kPtsA"); if (b) b.textContent = r.abertos + " em aberto";
}

/* substitui a função original da aba Ata / Tópicos */
var _pautaOriginal = pauta;
pauta = pautaComPontos;
