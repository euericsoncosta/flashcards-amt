"use strict";
/* Flashcards Itaitinga: revisão espaçada simples, guardada no próprio aparelho. */
const LOTE = 20;                       // cartões por rodada
const ESPERA = [2, 5, 10, 20, 30];      // dias até o cartão voltar, a cada acerto seguido
// prova: ano-mês-dia. peso: sorteio de novos; o grupo que não está ali fica fora da revisão do dia
const CARGOS = {
  amt: { nome: "AMT", prova: "2027-03-20", peso: { "Trânsito": 4, "Direito e ética": 2, "Conhecimentos comuns": 2 }, busca: "remoção, CONT.SES, crase" },
  mat: { nome: "Professor de Matemática", prova: "2027-03-21", peso: { "Matemática": 4, "Pedagógico": 2, "Conhecimentos comuns": 2 }, busca: "porcentagem, Bhaskara, crase" },
};
const CHAVE = "flashcards-amt-v1";
const CHAVE_CARGO = "flashcards-amt-cargo";

const app = document.getElementById("app");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// fmt: escapa tudo e depois libera só <sup> e <sub>. semMarca e falado servem onde não há HTML
const fmt = s => esc(s).replace(/&lt;(\/?su[pb])&gt;/g, "<$1>");
const semMarca = s => s.replace(/<\/?su[pb]>/g, "");
const falado = s => semMarca(s.replace(/<sup>/g, "^").replace(/<sub>/g, "_"));
const semAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hoje = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);
function hash(s) { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); }
function embaralha(v) { v = v.slice(); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; }

/* ---------- dados ---------- */
const placa = i => i.g ? `<svg class="placa-des" viewBox="0 0 100 100" role="img" aria-label="Desenho da placa">${PLACAS[i.g]}</svg>` : "";
const ITENS = [], PORID = {};
AREAS.forEach(a => a.temas.forEach(t => t.cards.forEach(c => ITENS.push({ id: a.id + hash(c[0]), area: a, tema: t.nome, p: c[0], r: c[1], g: c[2] }))));
QUESTOES.forEach(q => ITENS.push({ id: "q" + hash(q.p + q.o.join()), area: AREAS.find(a => a.id === q.a), tema: "Questão", q, p: q.p, r: q.r, g: q.g }));
ITENS.forEach(i => PORID[i.id] = i);

let cargo = "amt";
try { const c = localStorage.getItem(CHAVE_CARGO); if (Object.hasOwn(CARGOS, c)) cargo = c; } catch (e) {}
function escolheCargo(c) { cargo = c; aviso = ""; try { localStorage.setItem(CHAVE_CARGO, c); } catch (e) {} }
const doCargo = (a, c = cargo) => a.cargos.includes(c);
// matriz escrita em linhas, depois de uma linha em branco: fica em fonte de largura fixa
const corpo = i => { const k = i.p.indexOf("\n\n"); return i.q && i.area.grupo === "Matemática" && k > 0 ? `${fmt(i.p.slice(0, k))}<span class="mono">${fmt(i.p.slice(k + 2))}</span>` : fmt(i.p); };

let mem = { v: 1, s: {}, p: {} };             // s[id] = { b: acertos seguidos, d: dia em que volta, e: errou na última vez }
                                       // p[dia] = 1: dia do plano marcado como feito
let gravou = true;
try { const x = JSON.parse(localStorage.getItem(CHAVE)); if (x && x.s) mem = x; if (!mem.p) mem.p = {}; } catch (e) { gravou = false; }
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(mem)); } catch (e) { gravou = false; } }
const est = i => mem.s[i.id];
const vencido = i => est(i) && est(i).d <= hoje();
const sabido = i => est(i) && est(i).b >= 2;
function anotar(i, nota) {
  const b = est(i) ? est(i).b : 0;
  if (nota === 0) mem.s[i.id] = { b: 0, d: hoje(), e: 1 };
  if (nota === 1) mem.s[i.id] = { b: Math.min(b, 1), d: hoje() + 1 };
  if (nota === 2 && !(est(i) && est(i).d > hoje())) mem.s[i.id] = { b: b + 1, d: hoje() + ESPERA[Math.min(b, ESPERA.length - 1)] };
  salvar();
}
function sorteiaNovos(lista, n) {      // mistura áreas conforme o peso
  const peso = CARGOS[cargo].peso;
  const g = {}; embaralha(lista).forEach(i => (g[i.area.grupo] = g[i.area.grupo] || []).push(i));
  const out = [];
  while (out.length < n) {
    const vivos = Object.keys(g).filter(k => g[k].length && peso[k]); if (!vivos.length) break;
    let r = Math.random() * vivos.reduce((s, k) => s + peso[k], 0), k = vivos[0];
    for (const x of vivos) { r -= peso[x]; if (r <= 0) { k = x; break; } }
    out.push(g[k].pop());
  }
  return out;
}

/* ---------- navegação ---------- */
let fila = null, temasSel = new Set(), areaSel = null, aviso = "";
function ir(h) { if (location.hash === h) desenha(); else location.hash = h; }
addEventListener("hashchange", desenha);
function desenha() {
  const [, tela, id] = location.hash.split("/");
  const area = AREAS.find(a => a.id === id);
  scrollTo(0, 0);
  if (tela === "rodada" && fila) return telaRodada();
  if (tela === "area" && area) return telaArea(area);
  if (tela === "ler" && area) return telaLer(area);
  if (tela === "busca") return telaBusca();
  if (tela === "plano") return telaPlano(id);
  telaInicio();
}
const liga = (sel, f) => app.querySelectorAll(sel).forEach(e => e.addEventListener("click", () => f(e)));

/* ---------- plano de estudo ---------- */
const AULA = "https://triboconcursos.com.br/aluno/conteudo/conteudo/379074/";
const diaNum = s => { const [a, m, d] = s.split("-").map(Number); return Math.floor(Date.UTC(a, m - 1, d) / 864e5); };
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const semana = n => SEMANA[(n + 4) % 7];
const curta = n => new Date(n * 864e5).toISOString().slice(5, 10).split("-").reverse().join("/");
PLANOS.forEach(p => p.dias.forEach(x => { x.p = p; x.k = p.id === "amt" ? x.d : p.id + ":" + x.d; }));  // k: chave do dia concluído
const DIAS = PLANOS.flatMap(p => p.dias);
const cartasDoDia = x => ITENS.filter(i => !i.q && (x.a[0] === "erros" ? est(i) && est(i).e && doCargo(i.area, x.p.id) : x.a.includes(i.area.id)));
function detalheDia(x) {
  const rot = x.h === 2 ? ["1ª hora", "2ª hora"] : x.h === 3 ? ["Primeiro", "Depois"] : [];
  const nomes = x.a[0] === "erros" ? "os que você errou" : x.a.map(k => AREAS.find(a => a.id === k).nome).join(" e ");
  return `<dl class="horas">${x.f.map((t, k) => `<div>${rot[k] ? `<dt>${rot[k]}</dt>` : ""}<dd>${esc(t)}</dd></div>`).join("")}</dl>
  ${(x.v || []).map(([g, l]) => `<p class="aulas"><span>Aulas, ${esc(g)}:</span> ${l.map(([n, id]) => `<a href="${AULA}${id}" target="_blank" rel="noopener">${esc(/^\d+$/.test(n) ? "aula " + n : n === "única" ? "aula única" : n)}</a>`).join(" ")}</p>`).join("")}
  ${x.pr || x.o ? `<p class="dica">${x.pr ? `Prioridade ${x.pr}. ` : ""}${esc(x.o || "")}</p>` : ""}
  ${x.a.length ? `<button class="modo cards" data-c="${x.k}" ${cartasDoDia(x).length ? "" : "disabled"}><span class="nome">Flashcards: ${esc(nomes)}</span><span>10 min</span></button>` : ""}`;
}
function ligaDia(refaz) {
  const volta = location.hash.startsWith("#/plano") ? location.hash : "#/";
  liga("[data-c]", e => {
    const c = cartasDoDia(DIAS.find(x => x.k === e.dataset.c)), rever = c.filter(vencido), novos = c.filter(i => !est(i));
    const r = embaralha(rever).slice(0, LOTE), n = embaralha(novos).slice(0, LOTE - r.length);
    comecar(embaralha(r.length + n.length ? [...r, ...n] : c).slice(0, LOTE), "Flashcards do plano", volta);
  });
  app.querySelectorAll("[data-f]").forEach(e => e.addEventListener("change", () => { if (e.checked) mem.p[e.dataset.f] = 1; else delete mem.p[e.dataset.f]; salvar(); refaz(e); }));
}
// no cargo Professor, as horas de Português, RLM e Itaitinga do dia de hoje no plano do AMT
const COMUM = /^(Português|RLM|Itaitinga)\b/;
function tambemHoje() {
  if (cargo !== "mat") return "";
  const h = hoje(), x = PLANOS.find(p => p.id === "amt").dias.find(x => diaNum(x.d) === h);
  const horas = x ? x.f.flatMap(t => t.split(/;\s*(?=(?:Português|RLM|Itaitinga|Informática)\b)/)).filter(t => COMUM.test(t)) : [];
  return horas.length ? `<div class="tambem"><p><b>Também hoje, no plano do AMT:</b></p>${horas.map(t => `<p class="dica">${esc(t)}</p>`).join("")}<a href="#/plano/amt">Abrir o plano do AMT</a></div>` : "";
}
function quadroHoje() {
  const dias = PLANOS.find(p => p.id === cargo).dias, h = hoje(), prox = dias.map(x => diaNum(x.d)).filter(n => n >= h).sort((a, b) => a - b)[0]; if (prox === undefined) return "";
  const doDia = dias.filter(x => diaNum(x.d) === prox), agora = prox === h, comecou = dias.some(x => diaNum(x.d) < h), quando = `${semana(prox)}, ${curta(prox)}`;
  return `<section class="hoje" aria-label="Plano de estudo">
  <h2>${agora ? `Hoje, ${quando}` : comecou ? "Hoje é livre no plano" : `O plano começa em ${curta(prox)}, ${semana(prox)}`}</h2>
  ${agora ? doDia.map(x => `<details class="cargo" ${mem.p[x.k] ? "" : "open"}><summary>${esc(x.p.nome)}</summary>${detalheDia(x)}
    ${x.h ? `<label class="feito"><input type="checkbox" data-f="${x.k}" ${mem.p[x.k] ? "checked" : ""}> ${esc(x.p.nome)}: concluído</label>` : ""}</details>`).join("")
    : `${comecou ? `<p class="dica">Próximo dia: ${quando}.</p>` : ""}${doDia.map(x => `<p class="dica"><b>${esc(x.p.nome)}:</b> ${esc(x.f[0])}</p>`).join("")}`}
  ${tambemHoje()}
  <button class="volta" id="pl">Ver o plano completo</button></section>`;
}
const resumoPlano = p => { const t = p.dias.filter(x => x.h), f = t.filter(x => mem.p[x.k]), s = v => v.reduce((a, x) => a + x.h, 0); return `${f.length} de ${t.length} dias concluídos, ${s(f)} de ${s(t)} horas`; };
function telaPlano(id) {
  document.title = "Plano de estudo";
  const p = PLANOS.find(x => x.id === id) || PLANOS.find(x => x.id === cargo), h = hoje(), sem = {};
  p.dias.forEach(x => { const n = diaNum(x.d), s = n - (n + 3) % 7; (sem[s] = sem[s] || []).push(x); });
  const alvo = p.dias.find(x => diaNum(x.d) >= h);
  app.innerHTML = `<button class="volta" id="v">Voltar ao início</button><h1>Plano de estudo</h1>
  <div class="temas" style="margin:12px 0">${PLANOS.map(x => `<button data-p="${x.id}" aria-pressed="${x === p}">${esc(x.nome)}</button>`).join("")}</div>
  <p class="dica" id="rs" role="status">${resumoPlano(p)}</p>
  ${Object.keys(sem).sort((a, b) => a - b).map(s => `<h2>Semana de ${curta(+s)}</h2><ul class="lista">${sem[s].map(x => { const n = diaNum(x.d);
    return `<li class="dia${n === h ? " agora" : ""}${mem.p[x.k] ? " ok" : ""}" ${x === alvo ? 'id="alvo"' : ""}>${x.h ? `<label class="caixa"><input type="checkbox" data-f="${x.k}" ${mem.p[x.k] ? "checked" : ""} aria-label="Concluir ${semana(n)}, ${curta(n)}"></label>` : `<span class="caixa"></span>`}
    <details ${n === h ? "open" : ""}><summary><b>${semana(n)}, ${curta(n)}${n === h ? ", hoje" : ""}</b><span>${esc(x.f[0])}</span></summary>${detalheDia(x)}</details></li>`; }).join("")}</ul>`).join("")}
  <p class="rodape">Perdeu um dia? Siga do próximo, sem acumular. ${p.id === "amt" ? "As aulas só abrem com você logado no Tribo." : "Português, RLM e Itaitinga estão no plano do AMT e servem para as duas provas."}</p>`;
  liga("#v", () => ir("#/"));
  liga("[data-p]", e => ir("#/plano/" + e.dataset.p));
  ligaDia(e => { e.closest("li").classList.toggle("ok", e.checked); app.querySelector("#rs").textContent = resumoPlano(p); });
  const al = app.querySelector("#alvo"); if (al && al.closest("ul") !== app.querySelector("ul")) al.closest("ul").previousElementSibling.scrollIntoView();
}
// o app aberto de um dia para o outro atualiza o "Hoje"
let diaTela = hoje();
document.addEventListener("visibilitychange", () => { if (!document.hidden && hoje() !== diaTela) { diaTela = hoje(); if (!fila) desenha(); } });

/* ---------- início ---------- */
function telaInicio() {
  document.title = "Flashcards Itaitinga";
  const { peso, prova } = CARGOS[cargo], areas = AREAS.filter(x => doCargo(x)), itens = ITENS.filter(i => doCargo(i.area));
  const vistos = itens.filter(est), rever = itens.filter(vencido), novos = itens.filter(i => !est(i) && !i.q && peso[i.area.grupo]);
  const faltam = diaNum(prova) - hoje();
  const grupos = [...new Set([...Object.keys(peso), ...areas.map(x => x.grupo)])].filter(g => areas.some(x => x.grupo === g));
  app.innerHTML = `
  <header class="topo"><h1>Flashcards Itaitinga</h1><p>${faltam > 1 ? `Faltam ${faltam} dias<br>para a prova` : faltam === 1 ? "A prova é amanhã" : faltam === 0 ? "A prova é hoje" : ""}</p></header>
  <div class="temas" role="group" aria-label="Cargo" style="margin:0 0 14px">${Object.entries(CARGOS).map(([k, c]) => `<button data-cargo="${k}" aria-pressed="${k === cargo}">${esc(c.nome)}</button>`).join("")}</div>
  ${quadroHoje()}
  <section class="placa" aria-label="Revisão do dia"><div class="filete">
    <div class="destino"><span>Para rever hoje</span><b>${rever.length}</b></div>
    <div class="destino"><span>Ainda não vistos</span><b>${novos.length}</b></div>
    <button class="seguir" id="dia" ${rever.length + novos.length ? "" : "disabled"}>Revisar agora<small>rodada de ${Math.min(LOTE, rever.length + novos.length)} cartões, com todas as áreas</small></button>
  </div></section>
  ${gravou ? "" : `<p class="aviso">Este navegador não está guardando o progresso. Abra o app fora da janela anônima.</p>`}
  ${grupos.map(g => `<h2>${esc(g)}</h2><ul class="lista">${areas.filter(x => x.grupo === g).map(x => {
    const c = ITENS.filter(i => i.area === x), s = c.filter(sabido).length, v = c.filter(vencido).length;
    return `<li><button class="linha" data-a="${x.id}"><strong>${esc(x.nome)}</strong><span>${v ? plural(v, "para rever", "para rever") : `${s} de ${c.length}`}</span><div class="faixa" role="img" aria-label="${s} de ${c.length} aprendidos"><i style="width:${100 * s / c.length}%"></i></div></button></li>`;
  }).join("")}</ul>`).join("")}
  <h2>Buscar e guardar</h2>
  <div class="acoes"><button id="busca">Buscar cartão</button><button id="exp">Salvar cópia do progresso</button><button id="imp">Restaurar cópia</button><button id="zera">Zerar progresso</button></div>
  <input type="file" id="arq" accept="application/json,.json" hidden aria-label="Arquivo da cópia">
  <p class="aviso" role="status">${esc(aviso)}</p>
  <p class="rodape">Um cartão conta como aprendido depois de dois acertos seguidos em dias diferentes. Você já viu ${vistos.length} de ${itens.length}. O progresso fica só neste aparelho.</p>`;
  aviso = "";
  liga("#dia", () => { const r = embaralha(rever).slice(0, LOTE); comecar(embaralha([...r, ...sorteiaNovos(novos, LOTE - r.length)]), "Revisão do dia", "#/"); });
  liga("[data-a]", e => ir("#/area/" + e.dataset.a));
  liga("#pl", () => ir("#/plano/" + cargo));
  liga("[data-cargo]", e => { escolheCargo(e.dataset.cargo); telaInicio(); app.querySelector(`[data-cargo="${cargo}"]`).focus({ preventScroll: true }); });
  ligaDia(() => {});
  liga("#busca", () => ir("#/busca"));
  liga("#exp", () => {
    const u = URL.createObjectURL(new Blob([JSON.stringify(mem)], { type: "application/json" })), l = document.createElement("a");
    l.href = u; l.download = "progresso-flashcards-amt.json"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  });
  const arq = app.querySelector("#arq");
  liga("#imp", () => arq.click());
  arq.addEventListener("change", async () => {
    try { const x = JSON.parse(await arq.files[0].text()); if (!x || typeof x.s !== "object" || !x.s) throw 0; mem = { v: 1, s: x.s, p: x.p || mem.p }; salvar(); aviso = "Progresso restaurado."; }
    catch (e) { aviso = "Esse arquivo não é uma cópia do progresso. Escolha o arquivo progresso-flashcards-amt.json."; }
    telaInicio();
  });
  liga("#zera", e => {
    if (!e.dataset.ok) { e.dataset.ok = 1; e.textContent = "Tocar de novo para zerar tudo, dos dois cargos"; return; }
    mem = { v: 1, s: {}, p: {} }; salvar(); aviso = "Progresso zerado."; telaInicio();
  });
}

/* ---------- área ---------- */
function telaArea(a) {
  document.title = a.nome;
  if (areaSel !== a) { areaSel = a; temasSel = new Set(); }
  const doTema = i => i.area === a && !i.q && (!temasSel.size || temasSel.has(i.tema));
  const c = ITENS.filter(doTema), rever = c.filter(vencido), novos = c.filter(i => !est(i)), erros = c.filter(i => est(i) && est(i).e);
  const q = ITENS.filter(i => i.area === a && i.q), qf = q.filter(i => !est(i) || vencido(i));
  const n = Math.min(LOTE, rever.length + novos.length);
  app.innerHTML = `
  <button class="volta" id="v">Voltar ao início</button>
  <section class="placa"><div class="filete">
    <h1>${esc(a.nome)}</h1>
    <div class="destino" style="margin-top:10px"><span>Para rever hoje</span><b>${rever.length}</b></div>
    <div class="destino"><span>Ainda não vistos</span><b>${novos.length}</b></div>
    <button class="seguir" id="e" ${n ? "" : "disabled"}>${n ? `Revisar ${plural(n, "cartão", "cartões")}` : "Tudo em dia aqui"}</button>
  </div></section>
  <h2>Temas</h2><p class="dica">Toque para estudar só alguns.</p>
  <div class="temas">${a.temas.map((t, k) => `<button data-t="${k}" aria-pressed="${temasSel.has(t.nome)}">${esc(t.nome)} (${t.cards.length})</button>`).join("")}</div>
  <h2>Outras formas de estudar</h2>
  <div class="modos">
    <button class="modo" id="er" ${erros.length ? "" : "disabled"}>Só os que errei <span>${erros.length}</span></button>
    <button class="modo" id="td">Repassar todos, embaralhados <span>${c.length}</span></button>
    ${q.length ? `<button class="modo" id="qu">Questões de múltipla escolha <span>${qf.length ? `${qf.length} pendentes` : `refazer ${q.length}`}</span></button>` : ""}
    <button class="modo" id="le">Ler em lista <span>${c.length}</span></button>
  </div>`;
  const volta = "#/area/" + a.id;
  liga("#v", () => ir("#/"));
  liga("[data-t]", e => { const t = a.temas[e.dataset.t].nome, y = scrollY; temasSel.has(t) ? temasSel.delete(t) : temasSel.add(t); telaArea(a); scrollTo(0, y); app.querySelector(`[data-t="${e.dataset.t}"]`).focus({ preventScroll: true }); });
  liga("#e", () => { const r = embaralha(rever).slice(0, LOTE); comecar(embaralha([...r, ...embaralha(novos).slice(0, LOTE - r.length)]), a.nome, volta); });
  liga("#er", () => comecar(embaralha(erros).slice(0, LOTE), a.nome, volta));
  liga("#td", () => comecar(embaralha(c), a.nome, volta));
  liga("#qu", () => comecar(embaralha(qf.length ? qf : q).slice(0, LOTE), a.nome, volta));
  liga("#le", () => ir("#/ler/" + a.id));
}
const itemLista = (i, onde) => `<dt>${onde ? `<small>${esc(i.area.nome)}, ${esc(i.tema)}</small>` : ""}${placa(i)}${corpo(i)}</dt><dd>${fmt(i.r)}</dd>`;
function telaLer(a) {
  const ts = a.temas.filter(t => areaSel !== a || !temasSel.size || temasSel.has(t.nome));
  app.innerHTML = `<button class="volta" id="v">Voltar para ${esc(a.nome)}</button><h1>${esc(a.nome)}</h1>
  ${ts.map(t => `<h2>${esc(t.nome)}</h2><dl class="ler">${t.cards.map(c => itemLista({ p: c[0], r: c[1], g: c[2] })).join("")}</dl>`).join("")}`;
  liga("#v", () => ir("#/area/" + a.id));
}
function telaBusca() {
  app.innerHTML = `<button class="volta" id="v">Voltar ao início</button><h1 style="margin-bottom:12px">Buscar cartão</h1>
  <input type="search" id="b" placeholder="Exemplo: ${esc(CARGOS[cargo].busca)}" aria-label="Palavra para buscar"><div id="res" aria-live="polite"></div>`;
  liga("#v", () => ir("#/"));
  const b = app.querySelector("#b"), res = app.querySelector("#res"); b.focus();
  b.addEventListener("input", () => {
    const w = semAcento(b.value).split(/\s+/).filter(Boolean);
    if (!w.length || w.join("").length < 2) { res.innerHTML = ""; return; }
    const r = ITENS.filter(i => !i.q && doCargo(i.area) && (t => w.every(x => t.includes(x)))(semAcento(semMarca(i.p + " " + i.r))));
    res.innerHTML = r.length ? `<p class="dica" style="margin-top:12px">${plural(r.length, "cartão", "cartões")}${r.length > 60 ? ", mostrando 60" : ""}</p><dl class="ler">${r.slice(0, 60).map(i => itemLista(i, true)).join("")}</dl>` : `<p class="dica" style="margin-top:12px">Nenhum cartão com essas palavras. Tente uma só.</p>`;
  });
}

/* ---------- rodada ---------- */
function comecar(itens, nome, volta) {
  if (!itens.length) return;
  fila = { itens, total: itens.length, nome, volta, k: 0, notas: [], repete: [], erros: [], virado: false, fim: false };
  ir("#/rodada");
}
function telaRodada() {
  const f = fila; document.title = f.nome;
  if (f.k >= f.itens.length) return telaFim();
  const i = f.itens[f.k], extra = f.k >= f.total, seg = Math.min(f.total, 40);
  const marca = n => n === 2 ? "ok" : n === 1 ? "quase" : "erro";
  const barra = f.total <= 40 ? Array.from({ length: seg }, (_, x) => `<i class="${x < f.notas.length ? marca(f.notas[x]) : x === f.k ? "agora" : ""}"></i>`).join("") : `<i class="ok" style="flex:${f.k}"></i><i style="flex:${Math.max(0, f.total - f.k)}"></i>`;
  const cab = `<div class="topo" style="margin-bottom:4px"><button class="volta" id="v">Encerrar</button><p>${extra ? "Repetindo os que errou" : `${f.k + 1} de ${f.total}`}</p></div><div class="pista" aria-hidden="true">${barra}</div>`;
  const onde = f.nome === i.area.nome ? i.tema : `${i.area.nome}, ${i.tema.toLowerCase() === "questão" ? "questão" : i.tema}`;
  if (i.q) {
    app.innerHTML = `<div class="sessao">${cab}<div class="questao"><p class="dica">${esc(i.area.nome)}</p>
    ${i.q.t ? `<details><summary>Texto da questão</summary><p>${fmt(i.q.t)}</p></details>` : ""}
    <p class="enun">${corpo(i)}</p>${placa(i)}<div class="alts">${i.q.o.map((o, x) => `<button class="alt" data-o="${x}"><b>${"ABCDE"[x]}</b><span>${fmt(o)}</span></button>`).join("")}</div><div id="com" aria-live="polite"></div></div></div>`;
    liga("[data-o]", e => {
      const x = +e.dataset.o, ok = x === i.q.c; registrar(i, ok ? 2 : 0, extra);
      app.querySelectorAll(".alt").forEach((b, y) => { b.disabled = true;
        if (y === i.q.c) { b.classList.add("certa"); b.insertAdjacentHTML("beforeend", "<em>Correta</em>"); }
        else if (y === x) { b.classList.add("errada"); b.insertAdjacentHTML("beforeend", "<em>Sua resposta</em>"); } });
      const com = app.querySelector("#com");
      com.innerHTML = `<p class="coment"><strong>${ok ? "Certo." : `Errado. É a ${"ABCDE"[i.q.c]}.`}</strong> ${fmt(i.r)}</p><button class="mostrar" id="p">Próxima</button>`;
      liga("#p", proximo); com.scrollIntoView({ block: "nearest" }); app.querySelector("#p").focus({ preventScroll: true });
    });
  } else {
    app.innerHTML = `<div class="sessao">${cab}<button class="vira" id="c" aria-label="Pergunta: ${esc(falado(i.p))} Tocar para ver a resposta.">
      <span class="lado frente"><span><span class="onde">${esc(onde)}</span>${placa(i)}<span class="perg">${fmt(i.p)}</span><span class="toque">Tente responder antes de virar</span></span></span>
      <span class="lado verso" aria-hidden="true"><span>${i.g ? placa(i) : `<span class="lembra">${fmt(i.p)}</span>`}<span class="resp">${fmt(i.r)}</span></span></span></button>
      <p id="fala" role="status" style="position:absolute;left:-9999px"></p>
      <div id="botoes"><button class="mostrar" id="m">Mostrar resposta</button></div></div>`;
    const c = app.querySelector("#c");
    const vira = () => {
      c.classList.toggle("virado"); if (f.virado) return; f.virado = true;
      app.querySelector("#fala").textContent = "Resposta: " + falado(i.r); c.setAttribute("aria-label", "Virar o cartão");
      const b = est(i) ? est(i).b : 0, dias = ESPERA[Math.min(b, ESPERA.length - 1)];
      app.querySelector("#botoes").innerHTML = `<div class="semaforo"><button class="s0" data-n="0">Errei<small>volta já</small></button><button class="s1" data-n="1">Quase<small>volta amanhã</small></button><button class="s2" data-n="2">Acertei<small>volta em ${plural(dias, "dia", "dias")}</small></button></div>`;
      liga("[data-n]", e => { registrar(i, +e.dataset.n, extra); proximo(); });
    };
    f.virado = false; liga("#c", vira); liga("#m", vira);
  }
  liga("#v", () => { if (f.notas.length) { f.itens.length = f.k; f.fim = true; telaFim(); } else { fila = null; ir(f.volta); } });
}
function registrar(i, n, extra) {
  // na repetição do mesmo dia, o acerto só tira o cartão da fila: ele volta amanhã
  if (extra && n === 2) { mem.s[i.id] = { b: 0, d: hoje() + 1, e: 1 }; salvar(); } else anotar(i, n);
  if (!extra) fila.notas.push(n);
  if (n === 0) { fila.itens.push(i); if (!extra) fila.erros.push(i); }
}
function proximo() { fila.k++; scrollTo(0, 0); telaRodada(); }
function telaFim() {
  const f = fila, n = x => f.notas.filter(y => y === x).length;
  app.innerHTML = `<h1>Rodada concluída</h1><p class="dica">${esc(f.nome)}, ${plural(f.notas.length, "cartão", "cartões")}</p>
  <div class="placar"><div class="s0"><b>${n(0)}</b>errei</div><div class="s1"><b>${n(1)}</b>quase</div><div class="s2"><b>${n(2)}</b>acertei</div></div>
  <button class="mostrar" id="o">${f.volta === "#/" ? "Ir para o início" : f.volta.startsWith("#/plano") ? "Voltar para o plano" : "Voltar para a área"}</button>
  ${f.erros.length ? `<h2>Para olhar de novo</h2><dl class="ler">${f.erros.map(i => itemLista(i.q ? { ...i, r: `${"ABCDE"[i.q.c]}) ${i.q.o[i.q.c]}\n${i.r}` } : i, true)).join("")}</dl>` : ""}`;
  liga("#o", () => { fila = null; ir(f.volta); });
}
addEventListener("keydown", e => {
  if (!fila || e.ctrlKey || e.metaKey || e.altKey) return;
  const b = app.querySelector({ "1": '[data-n="0"]', "2": '[data-n="1"]', "3": '[data-n="2"]' }[e.key] || "x-nada"); if (b) b.click();
});

if (location.hash === "#/rodada") history.replaceState(null, "", "#/");
desenha();
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register("sw.js").catch(() => {});
