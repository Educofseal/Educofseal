// Painel: lê window.PAINEL (gerado por qualidade/pipeline.py) e desenha tudo em SVG, sem biblioteca.

const P = window.PAINEL;
const SQUADS = ["Pagamentos", "Cadastro", "Busca", "App Mobile"]; // ordem fixa = cor fixa
const COR = Object.fromEntries(SQUADS.map((s, i) => [s, `var(--s${i + 1})`]));
const ACOES = { corrigida: "var(--s1)", rejeitada: "var(--s2)", removida: "var(--s3)" };
const NOME_ACAO = { corrigida: "Corrigida", rejeitada: "Rejeitada", removida: "Removida" };
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const pct = (x, casas = 1) => `${(x * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
const pp = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.`;
const rotuloEixo = (v) => pct(v, Math.round(v * 1000) % 10 ? 1 : 0); // 2,5% fica 2,5%, não 3%
const inteiro = (n) => n.toLocaleString("pt-BR");
const mesCurto = (m) => MESES[Number(m.slice(5, 7)) - 1];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svgNS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, pai) {
  const n = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (pai) pai.append(n);
  return n;
}
function texto(pai, x, y, conteudo, attrs = {}) {
  const t = el("text", { x, y, ...attrs }, pai);
  t.textContent = conteudo;
  return t;
}
function novoSvg(container, largura, altura, rotulo) {
  container.innerHTML = "";
  const svg = el("svg", { viewBox: `0 0 ${largura} ${altura}`, width: largura, height: altura, role: "img", "aria-label": rotulo });
  container.append(svg);
  return svg;
}
// barra horizontal com a ponta arredondada (4px) e a base reta
function barra(pai, x, y, w, h, cor) {
  const r = Math.min(4, w, h / 2);
  const d = w <= 0 ? "" : `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${w - r}z`;
  return el("path", { d, fill: cor }, pai);
}
function passos(max, alvo = 4) {
  const bruto = max / alvo;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto);
  return { passo, topo: Math.ceil(max / passo) * passo };
}

// ---------- dica (tooltip) ----------
const dica = document.getElementById("dica");
function mostrarDica(html, x, y) {
  dica.innerHTML = html;
  dica.hidden = false;
  const { width, height } = dica.getBoundingClientRect();
  let left = x + 14, top = y + 14;
  if (left + width > innerWidth - 8) left = x - width - 14;
  if (top + height > innerHeight - 8) top = y - height - 14;
  dica.style.left = `${Math.max(8, left)}px`;
  dica.style.top = `${Math.max(8, top)}px`;
}
const esconderDica = () => { dica.hidden = true; };

// ---------- abertura ----------
function abertura() {
  const q = P.qualidade;
  const [ai, am] = [P.periodo.inicio.slice(0, 7), P.periodo.fim.slice(0, 7)];
  document.getElementById("periodo").textContent =
    `${mesCurto(ai)}–${mesCurto(am)} de ${am.slice(0, 4)} · ${SQUADS.length} squads · dados sintéticos`;

  const t = P.taxa_geral;
  document.getElementById("taxaIngenua").textContent = pct(t.ingenua);
  document.getElementById("taxaValidada").textContent = pct(t.validada);
  document.getElementById("taxaDiferenca").textContent =
    `o dado sujo inflava a taxa em ${pct((t.ingenua - t.validada) / t.validada, 0)}`;
  document.getElementById("linhasBrutas").textContent = inteiro(q.brutas);
  document.getElementById("linhasDestino").textContent =
    `${inteiro(q.aceitas)} aceitas (${inteiro(q.corrigidas)} corrigidas) · ${q.rejeitadas} rejeitadas · ${q.removidas} removidas`;

  // a manchete sai dos números, não é escrita à mão
  const squads = P.squads;
  const maior = (campo) => squads.reduce((a, b) => (b[campo] > a[campo] ? b : a));
  const piorIngenuo = maior("taxa_ingenua");
  const piorValidado = maior("taxa_falha");
  const piorou = squads.reduce((a, b) => (b.taxa_fim - b.taxa_inicio > a.taxa_fim - a.taxa_inicio ? b : a));
  let frase = `Sem validar, <b>${esc(piorIngenuo.squad)}</b> parece o squad com mais falhas no ano: ${pct(piorIngenuo.taxa_ingenua)}. `;
  frase += piorIngenuo.squad === piorValidado.squad
    ? `Validado, continua sendo, com ${pct(piorIngenuo.taxa_falha)}. `
    : `Validado, a taxa dele é ${pct(piorIngenuo.taxa_falha)}, e o pior do ano passa a ser <b>${esc(piorValidado.squad)}</b>. `;
  frase += piorou.squad === piorIngenuo.squad
    ? `O problema de ${esc(piorou.squad)} existe, mas é outro: a taxa subiu de ${pct(piorou.taxa_inicio)} no início do ano para ${pct(piorou.taxa_fim)} nos últimos três meses.`
    : `Quem piorou de verdade foi <b>${esc(piorou.squad)}</b>: de ${pct(piorou.taxa_inicio)} para ${pct(piorou.taxa_fim)}.`;
  document.getElementById("manchete").innerHTML = frase;
}

// ---------- antes x depois (dumbbell) ----------
function comparacao() {
  const box = document.getElementById("g-comparacao");
  const W = box.clientWidth, estreito = W < 560;
  const linhaH = estreito ? 52 : 44, topo = 8, rodape = 26, esq = estreito ? 96 : 120, dir = estreito ? 16 : 120;
  const ordem = [...P.squads].sort((a, b) => b.taxa_ingenua - a.taxa_ingenua);
  const H = topo + ordem.length * linhaH + rodape;
  const svg = novoSvg(box, W, H, "Taxa de falha de cada squad, sem validar e validada.");
  const { passo, topo: max } = passos(Math.max(...ordem.map((s) => Math.max(s.taxa_ingenua, s.taxa_falha))));
  const x = (v) => esq + (v / max) * (W - esq - dir);

  for (let v = 0; v <= max + 1e-9; v += passo) {
    el("line", { x1: x(v), x2: x(v), y1: topo, y2: H - rodape, class: "grade" }, svg);
    texto(svg, x(v), H - 8, rotuloEixo(v), { class: "eixo", "text-anchor": "middle" });
  }
  ordem.forEach((s, i) => {
    const y = topo + i * linhaH + linhaH / 2;
    texto(svg, 0, estreito ? y : y + 4, s.squad, { class: "forte" });
    const [a, b] = [x(s.taxa_ingenua), x(s.taxa_falha)];
    el("line", { x1: a, x2: b, y1: y, y2: y, stroke: "var(--linha)", "stroke-width": 4, "stroke-linecap": "round" }, svg);
    for (const [cx, cor] of [[a, "var(--bruto)"], [b, "var(--s1)"]]) {
      el("circle", { cx, cy: y, r: 6, fill: cor, stroke: "var(--superficie)", "stroke-width": 2 }, svg);
    }
    // rótulo só onde o dado sujo moveu o número de forma visível
    if (Math.abs(s.taxa_ingenua - s.taxa_falha) >= 0.003) {
      const rotulo = `${pct(s.taxa_ingenua)} → ${pct(s.taxa_falha)}`;
      if (estreito) texto(svg, 0, y + 20, rotulo, { class: "eixo" });
      else texto(svg, Math.max(a, b) + 12, y + 4, rotulo, { class: "eixo" });
    }
    const alvo = el("rect", { x: 0, y: y - linhaH / 2, width: W, height: linhaH, fill: "transparent" }, svg);
    alvo.addEventListener("pointermove", (e) => mostrarDica(
      `<b>${esc(s.squad)}</b>
       <div class="linha"><span><i style="--cor: var(--bruto)"></i>Sem validar</span><span class="num">${pct(s.taxa_ingenua)}</span></div>
       <div class="linha"><span><i style="--cor: var(--s1)"></i>Validado</span><span class="num">${pct(s.taxa_falha)}</span></div>`,
      e.clientX, e.clientY));
    alvo.addEventListener("pointerleave", esconderDica);
  });
}

// ---------- mensal (linhas) ----------
function mensal() {
  const box = document.getElementById("g-mensal");
  const W = box.clientWidth, H = Math.round(Math.min(380, Math.max(260, W * 0.42)));
  const m = { t: 12, r: W < 560 ? 12 : 96, b: 28, l: 40 };
  const meses = [...new Set(P.mensal.map((r) => r.mes))].sort();
  const serie = Object.fromEntries(SQUADS.map((s) => [s, meses.map((mes) => P.mensal.find((r) => r.mes === mes && r.squad === s))]));
  const { passo, topo: max } = passos(Math.max(...P.mensal.map((r) => r.taxa_falha)));
  const x = (i) => m.l + (i / (meses.length - 1)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  const svg = novoSvg(box, W, H, "Taxa de falha mensal de cada squad. A tabela abaixo tem os mesmos números.");

  for (let v = 0; v <= max + 1e-9; v += passo) {
    el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: v === 0 ? "base" : "grade" }, svg);
    texto(svg, m.l - 8, y(v) + 4, rotuloEixo(v), { class: "eixo", "text-anchor": "end" });
  }
  meses.forEach((mes, i) => {
    if (W < 420 && i % 2) return;
    texto(svg, x(i), H - 8, mesCurto(mes), { class: "eixo", "text-anchor": "middle" });
  });

  // rótulos no fim das linhas, afastados para não se sobreporem
  const finais = SQUADS.map((s) => ({ s, y: y(serie[s].at(-1).taxa_falha) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < finais.length; i++) finais[i].y = Math.max(finais[i].y, finais[i - 1].y + 15);

  for (const s of SQUADS) {
    const d = serie[s].map((r, i) => `${i ? "L" : "M"}${x(i)},${y(r.taxa_falha)}`).join("");
    el("path", { d, fill: "none", stroke: COR[s], "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    el("circle", { cx: x(meses.length - 1), cy: y(serie[s].at(-1).taxa_falha), r: 4, fill: COR[s], stroke: "var(--superficie)", "stroke-width": 2 }, svg);
    if (m.r > 40) texto(svg, x(meses.length - 1) + 10, finais.find((f) => f.s === s).y + 4, s, { class: "forte" });
  }

  const mira = el("line", { y1: m.t, y2: H - m.b, class: "mira", visibility: "hidden" }, svg);
  const pontos = SQUADS.map((s) => el("circle", { r: 4, fill: COR[s], stroke: "var(--superficie)", "stroke-width": 2, visibility: "hidden" }, svg));
  const alvo = el("rect", { x: m.l, y: 0, width: W - m.l - m.r + 8, height: H, fill: "transparent" }, svg);
  alvo.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const i = Math.max(0, Math.min(meses.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (meses.length - 1))));
    mira.setAttribute("x1", x(i)); mira.setAttribute("x2", x(i)); mira.setAttribute("visibility", "visible");
    SQUADS.forEach((s, k) => {
      pontos[k].setAttribute("cx", x(i)); pontos[k].setAttribute("cy", y(serie[s][i].taxa_falha)); pontos[k].setAttribute("visibility", "visible");
    });
    const linhas = [...SQUADS].sort((a, b) => serie[b][i].taxa_falha - serie[a][i].taxa_falha).map((s) =>
      `<div class="linha"><span><i style="--cor: ${COR[s]}"></i>${esc(s)}</span><span class="num">${pct(serie[s][i].taxa_falha)}</span></div>`).join("");
    mostrarDica(`<b>${mesCurto(meses[i])} de ${meses[i].slice(0, 4)}</b>${linhas}`, e.clientX, e.clientY);
  });
  alvo.addEventListener("pointerleave", () => {
    esconderDica();
    mira.setAttribute("visibility", "hidden");
    pontos.forEach((p) => p.setAttribute("visibility", "hidden"));
  });
}

function legendaMensal() {
  document.getElementById("legendaMensal").innerHTML = SQUADS.map((s) =>
    `<span><i class="traco" style="--cor: ${COR[s]}"></i>${esc(s)}</span>`).join("");
  const meses = [...new Set(P.mensal.map((r) => r.mes))].sort();
  document.getElementById("tabelaMensal").innerHTML = `<div class="rolavel"><table>
    <thead><tr><th>Mês</th>${SQUADS.map((s) => `<th>${esc(s)}</th>`).join("")}</tr></thead>
    <tbody>${meses.map((mes) => `<tr><td>${mesCurto(mes)}/${mes.slice(2, 4)}</td>${SQUADS.map((s) =>
      `<td>${pct(P.mensal.find((r) => r.mes === mes && r.squad === s).taxa_falha)}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

// ---------- tendência (tabela com status) ----------
const ICONE = {
  piorou: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4 8l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 8 8)"/></svg>`,
  melhorou: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4 8l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  estavel: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};

function tendencia() {
  const linhas = [...P.squads].sort((a, b) => (b.taxa_fim - b.taxa_inicio) - (a.taxa_fim - a.taxa_inicio));
  document.getElementById("tabelaTendencia").innerHTML = `<div class="rolavel"><table>
    <thead><tr><th>Squad</th><th>Ano</th><th>3 primeiros meses</th><th>3 últimos meses</th><th>Variação</th><th>Situação</th></tr></thead>
    <tbody>${linhas.map((s) => {
      const d = s.taxa_fim - s.taxa_inicio;
      const sit = d > 0.01 ? "piorou" : d < -0.01 ? "melhorou" : "estavel";
      const nome = { piorou: "Piorou", melhorou: "Melhorou", estavel: "Estável" }[sit];
      return `<tr>
        <td><span class="marcador" style="--cor: ${COR[s.squad]}"></span>${esc(s.squad)}</td>
        <td>${pct(s.taxa_falha)}</td><td>${pct(s.taxa_inicio)}</td><td>${pct(s.taxa_fim)}</td><td>${pp(d)}</td>
        <td><span class="status ${sit}">${ICONE[sit]}${nome}</span></td></tr>`;
    }).join("")}</tbody>
  </table></div>`;
}

// ---------- regras (barras horizontais) ----------
function regras() {
  const lista = P.qualidade.regras.filter((r) => r.linhas > 0);
  document.getElementById("legendaRegras").innerHTML = Object.keys(ACOES).map((a) =>
    `<span><i class="quadro" style="--cor: ${ACOES[a]}"></i>${NOME_ACAO[a]}</span>`).join("");

  const box = document.getElementById("g-regras");
  const W = box.clientWidth, estreito = W < 560;
  const linhaH = estreito ? 46 : 30, esq = estreito ? 0 : 300, dir = 44;
  const H = lista.length * linhaH + 4;
  const svg = novoSvg(box, W, H, "Quantidade de linhas afetadas por cada regra de validação.");
  const max = Math.max(...lista.map((r) => r.linhas));
  const largura = (n) => (n / max) * (W - esq - dir);

  lista.forEach((r, i) => {
    const topo = i * linhaH;
    const yBarra = estreito ? topo + 20 : topo + 6;
    texto(svg, 0, estreito ? topo + 14 : topo + 19, r.descricao);
    barra(svg, esq, yBarra, largura(r.linhas), 16, ACOES[r.acao]);
    texto(svg, esq + largura(r.linhas) + 8, yBarra + 13, inteiro(r.linhas), { class: "forte" });
    const alvo = el("rect", { x: 0, y: topo, width: W, height: linhaH, fill: "transparent" }, svg);
    alvo.addEventListener("pointermove", (e) => mostrarDica(
      `<b>${esc(r.descricao)}</b>
       <div class="linha"><span><i style="--cor: ${ACOES[r.acao]}"></i>${NOME_ACAO[r.acao]}</span><span class="num">${inteiro(r.linhas)} linhas</span></div>
       ${r.exemplos.map((x) => `<div class="exemplo">linha ${x.linha}: ${esc(x.valor)}</div>`).join("")}`,
      e.clientX, e.clientY));
    alvo.addEventListener("pointerleave", esconderDica);
  });
}

// ---------- carga (concentração) ----------
function carga() {
  const box = document.getElementById("g-carga");
  const porSquad = SQUADS.map((s) => {
    const pessoas = P.carga.filter((c) => c.squad === s).sort((a, b) => b.parcela - a.parcela);
    return { squad: s, pessoas, topo: pessoas[0] };
  }).sort((a, b) => b.topo.parcela - a.topo.parcela);

  const W = box.clientWidth, estreito = W < 560;
  const linhaH = estreito ? 64 : 48, esq = estreito ? 0 : 130, dir = estreito ? 8 : 230;
  const H = porSquad.length * linhaH;
  const svg = novoSvg(box, W, H, "Parcela dos casos executados pela pessoa que mais executa, por squad.");
  const x = (v) => esq + v * (W - esq - dir);
  const limite = 0.6;

  el("line", { x1: x(limite), x2: x(limite), y1: 0, y2: H, stroke: "var(--critico)", "stroke-width": 1 }, svg);
  porSquad.forEach((s, i) => {
    const topo = i * linhaH;
    const yBarra = estreito ? topo + 22 : topo + 14;
    texto(svg, 0, estreito ? topo + 15 : topo + 27, s.squad, { class: "forte" });
    el("rect", { x: esq, y: yBarra, width: x(1) - esq, height: 16, rx: 4, fill: "var(--grade)" }, svg);
    barra(svg, esq, yBarra, x(s.topo.parcela) - esq, 16, COR[s.squad]);
    const risco = s.topo.parcela >= limite;
    const legenda = `${esc(s.topo.pessoa)} · ${pct(s.topo.parcela, 0)} dos casos`;
    const t = texto(svg, estreito ? 0 : x(1) + 12, estreito ? yBarra + 32 : yBarra + 13, "", { class: risco ? "forte" : "" });
    t.innerHTML = risco ? `⚠ ${legenda}` : legenda;
    if (risco) t.style.fill = "var(--critico-texto)";

    const alvo = el("rect", { x: 0, y: topo, width: W, height: linhaH, fill: "transparent" }, svg);
    alvo.addEventListener("pointermove", (e) => mostrarDica(
      `<b>${esc(s.squad)}</b>${s.pessoas.map((p) =>
        `<div class="linha"><span>${esc(p.pessoa)}</span><span class="num">${pct(p.parcela, 0)} · ${Math.round(p.horas)} h</span></div>`).join("")}`,
      e.clientX, e.clientY));
    alvo.addEventListener("pointerleave", esconderDica);
  });
  texto(svg, x(limite) + 4, H - 4, "limite de 60%", { class: "eixo" });
}

function desenhar() {
  comparacao();
  mensal();
  regras();
  carga();
}

abertura();
legendaMensal();
tendencia();
desenhar();
document.documentElement.classList.remove("montando");
let pendente;
new ResizeObserver(() => {
  cancelAnimationFrame(pendente);
  pendente = requestAnimationFrame(desenhar);
}).observe(document.querySelector("main"));
