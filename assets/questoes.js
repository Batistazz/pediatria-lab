/* Questões de prova: filtro por tema, resposta na hora, placar e "só as que errei" (guardados neste navegador). */
"use strict";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CHAVE = "pedlab-questoes-v1";
const TITULOS = Object.fromEntries((window.TEMAS || []).map((t) => [t.id, t]));
const NOME_EXTRA = { fora: "Cirurgia pediátrica e outros" };
const CURTO = { ivas: "IVAS", asma: "Asma", pneumonia: "Pneumonia", choque: "Choque", pcr: "PCR", fora: "Cirurgia e outros",
  "reanimacao-neo": "Reanimação neonatal", bronquiolite: "Bronquiolite", ictericia: "Icterícia", diarreia: "Diarreia", atb: "Antibióticos", "abdome-agudo": "Abdome agudo" };
const nomeTema = (id) => (TITULOS[id] ? TITULOS[id].titulo : NOME_EXTRA[id] || id);

let respostas = {};
try { respostas = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { respostas = {}; }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(respostas)); } catch (e) {} };

let filtro = "todos";
let ordem = window.QUESTOES.map((q) => q.id);
const porId = Object.fromEntries(window.QUESTOES.map((q) => [q.id, q]));

function linkCaderno(tema) {
  const t = TITULOS[tema];
  if (!t || !t.arquivos) return "";
  return `<a class="botao claro" href="${esc(t.arquivos.caderno.href)}" target="_blank" rel="noopener">Revisar no caderno: ${esc(t.titulo)}</a>`;
}

function cartao(q, pos) {
  const r = respostas[q.id];
  const alts = Object.entries(q.alternativas).map(([letra, texto]) => {
    let cls = "alt-q";
    if (r) {
      if (letra === q.gabarito) cls += " certa";
      else if (letra === r) cls += " errada";
    }
    return `<li><button type="button" class="${cls}" data-q="${esc(q.id)}" data-l="${letra}" ${r ? "disabled" : ""}>
      <b>${letra}</b><span>${esc(texto)}</span></button></li>`;
  }).join("");
  const resultado = r
    ? `<div class="resultado-q ${r === q.gabarito ? "ok" : "nao"}">
        <p><b>${r === q.gabarito ? "Acertou." : `Gabarito: ${q.gabarito}.`}</b> ${esc(q.assunto)}.</p>
        ${q.alerta ? `<p class="alerta-q">Atenção: ${esc(q.alerta)}</p>` : ""}
        ${q.comentario ? `<p>${esc(q.comentario)}</p>` : ""}
        <span class="acoes">${linkCaderno(q.tema)}<button class="ajustar" type="button" data-refazer="${esc(q.id)}">Refazer esta</button></span>
      </div>`
    : "";
  return `<li class="q" id="${esc(q.id)}">
    <p class="meta-q"><span class="rotulo">${esc(nomeTema(q.tema))}</span> · ${esc(q.origem_site)}, questão ${q.numero}</p>
    <p class="enun-q"><b>${pos}.</b> ${esc(q.enunciado)}</p>
    <ol class="alts-q">${alts}</ol>${resultado}</li>`;
}

function visiveis() {
  const soErradas = document.getElementById("so-erradas").checked;
  return ordem.map((id) => porId[id]).filter((q) =>
    (filtro === "todos" || q.tema === filtro) && (!soErradas || (respostas[q.id] && respostas[q.id] !== q.gabarito)));
}

function desenharFiltros() {
  const cont = {};
  window.QUESTOES.forEach((q) => { cont[q.tema] = (cont[q.tema] || 0) + 1; });
  const temas = Object.keys(cont).sort((a, b) => cont[b] - cont[a]);
  const chip = (id, nome, n) => `<button type="button" class="chip-q${filtro === id ? " on" : ""}" data-f="${esc(id)}">${esc(nome)} <small>${n}</small></button>`;
  document.getElementById("filtros").innerHTML =
    chip("todos", "Todas", window.QUESTOES.length) + temas.map((t) => chip(t, CURTO[t] || nomeTema(t), cont[t])).join("");
}

function desenhar() {
  const lista = visiveis();
  document.getElementById("lista").innerHTML = lista.length
    ? lista.map((q, i) => cartao(q, i + 1)).join("")
    : `<li class="vazio">Nenhuma questão aqui.</li>`;
  const doFiltro = window.QUESTOES.filter((q) => filtro === "todos" || q.tema === filtro);
  const feitas = doFiltro.filter((q) => respostas[q.id]);
  const certas = feitas.filter((q) => respostas[q.id] === q.gabarito);
  document.getElementById("placar").textContent =
    `${feitas.length} de ${doFiltro.length} respondidas · ${certas.length} certas` +
    (feitas.length ? ` (${Math.round((100 * certas.length) / feitas.length)}%)` : "");
  desenharFiltros();
}

document.addEventListener("click", (ev) => {
  const alt = ev.target.closest(".alt-q");
  if (alt && !alt.disabled) { respostas[alt.dataset.q] = alt.dataset.l; salvar(); desenhar(); return; }
  const ref = ev.target.closest("[data-refazer]");
  if (ref) { delete respostas[ref.dataset.refazer]; salvar(); desenhar(); return; }
  const chip = ev.target.closest(".chip-q");
  if (chip) { filtro = chip.dataset.f; desenhar(); return; }
});
document.getElementById("so-erradas").addEventListener("change", desenhar);
document.getElementById("embaralhar").addEventListener("click", () => {
  for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
  desenhar();
});
document.getElementById("zerar").addEventListener("click", () => {
  const alvo = window.QUESTOES.filter((q) => filtro === "todos" || q.tema === filtro);
  alvo.forEach((q) => delete respostas[q.id]); salvar();
  ordem = window.QUESTOES.map((q) => q.id); desenhar();
});
desenhar();
