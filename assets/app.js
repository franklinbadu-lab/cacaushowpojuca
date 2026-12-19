/* Cacau Show Pojuca — vitrine e carrinho com pedido via WhatsApp */
(function () {
  "use strict";
  const CFG = window.LOJA || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------------- Utilidades ---------------- */
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (s) => {
    if (s === undefined || s === null) return NaN;
    let t = String(s).replace(/[R$\s]/g, "");
    if (!t) return NaN;
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    return parseFloat(t);
  };
  const round2 = (v) => Math.round(v * 100) / 100;

  function parseCSV(text) {
    text = text.replace(/^﻿/, "");
    const first = text.split(/\r?\n/)[0];
    const delim = [";", "\t", ","].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
  }

  /* ---------------- Produtos ---------------- */
  let PRODUTOS = [];
  const MAPA = new Map();
  const ORDEM_CAT = ["Natal", "Trufas", "laCreme", "Presentes CS", "Dreams", "Bendito Cacao", "Bombons Avulsos", "Tabletes", "Biscoiteria", "Bless Zero Açúcar", "LaNut", "Angel", "Bytes", "Clássicos e Licores", "Infantil", "MonteBello", "Personalize seu Presente", "Lifestyle"];

  /* Datas comemorativas (coluna "destaque" da planilha) */
  const DATAS = [
    ["natal", "🎄 Natal", "Natal"], ["anonovo", "🥂 Ano Novo", "Ano Novo"], ["diadamulher", "🌷 Dia da Mulher", "Dia da Mulher"],
    ["pascoa", "🐰 Páscoa", "Páscoa"], ["diadasmaes", "💐 Dia das Mães", "Dia das Mães"], ["diadosnamorados", "💘 Dia dos Namorados", "Dia dos Namorados"],
    ["festajunina", "🌽 Festa Junina", "Festa Junina"], ["diadochocolate", "🍫 Dia do Chocolate", "Dia do Chocolate"], ["diadosavos", "👵 Dia dos Avós", "Dia dos Avós"],
    ["diadospais", "👔 Dia dos Pais", "Dia dos Pais"], ["diadascriancas", "🧸 Dia das Crianças", "Dia das Crianças"], ["diadosprofessores", "🍎 Dia dos Professores", "Dia dos Professores"],
    ["halloween", "🎃 Halloween", "Halloween"], ["blackfriday", "🖤 Black Friday", "Black Friday"],
  ];
  const ALIAS = { lancamentos: "lancamento", novidade: "lancamento", maisvendidos: "maisvendido", ofertas: "oferta", pascoa: "pascoa", diadoschocolate: "diadochocolate", criancas: "diadascriancas", maes: "diadasmaes", pais: "diadospais", namorados: "diadosnamorados" };
  const chaveDest = (x) => { const k = norm(x).replace(/[^a-z0-9]/g, ""); return ALIAS[k] || k; };
  const CAMPANHA = chaveDest(CFG.campanhaAtual || "natal");
  const ROTULOS = { lancamento: "✨ Lançamentos", maisvendido: "❤ Mais vendidos", oferta: "🏷 Ofertas" };
  const NOMES = { lancamento: "Lançamento novidade", maisvendido: "Mais vendido", oferta: "Oferta promoção" };
  DATAS.forEach(([k, r, n]) => { ROTULOS[k] = r; NOMES[k] = n; });

  function montarProduto(o, idx) {
    const tabela = num(o.preco_tabela);
    if (!o.codigo || isNaN(tabela)) return null;
    const acPadrao = (CFG.acrescimoMenor != null && tabela < Number(CFG.valorLimite || 0)) ? Number(CFG.acrescimoMenor) : Number(CFG.acrescimo || 0);
    const ac = isNaN(num(o.acrescimo)) ? acPadrao : num(o.acrescimo);
    const promo = num(o.preco_promocional);
    const status = norm(o.status).replace(/\s+/g, "");
    const st = /^(esg|indisp|falt|sem)/.test(status) ? "esgotado" : /consult/.test(status) ? "consultar" : status.startsWith("ult") ? "ultimas" : status.startsWith("ocul") ? "oculto" : "disponivel";
    // Estoque: número = controla (0 ou menos = Indisponível); vazio = vale só o status
    const est = num(o.estoque);
    const estoque = isNaN(est) ? null : Math.max(0, Math.floor(est));
    let stF = st;
    if (estoque !== null && st !== "oculto") stF = estoque <= 0 ? "esgotado" : st === "esgotado" ? "esgotado" : "disponivel";
    const destTxt = Object.keys(o).filter((k) => k.startsWith("destaque")).map((k) => o[k]).join(",");
    const dest = new Set(destTxt.split(/[,|/;]+/).map(chaveDest).filter(Boolean));
    const preco = round2(tabela + ac);
    const precoPromo = !isNaN(promo) && promo > 0 && promo < tabela ? round2(promo + ac) : null;
    if (precoPromo) dest.add("oferta");
    if (norm(o.categoria) === "natal") dest.add("natal");
    const destNomes = [...dest].map((d) => NOMES[d] || d).join(" ");
    const opcoes = String(o.opcoes || "").split("|").map((x) => x.trim()).filter(Boolean).map((x) => {
      const [nome, cod] = x.split("=").map((y) => (y || "").trim());
      return { nome, cod: cod || o.codigo };
    });
    return {
      id: String(o.codigo).trim(), idx, nome: (o.produto || "").trim(), cat: (o.categoria || "Outros").trim(),
      peso: (o.peso || "").trim(), desc: (o.descricao || "").trim(), preco, precoPromo, final: precoPromo || preco,
      busca: norm([o.produto, o.categoria, o.descricao, o.codigo, o.peso, destNomes, opcoes.map((x) => x.nome + " " + x.cod).join(" ")].join(" ")),
      status: stF, estoque, dest, opcoes, foto: (o.foto || "").trim(), mais18: /18/.test(o.aviso || ""),
      nomeBusca: norm(o.produto),
    };
  }

  async function lerTabela() {
    // 1) Planilha Google publicada (CSV)  2) produtos.xlsx  3) produtos.csv
    if (CFG.planilhaUrl) {
      try {
        let url = String(CFG.planilhaUrl).trim();
        // Aceita o link normal da Planilha Google (…/spreadsheets/d/ID/edit…) e lê a aba "Produtos"
        const m = url.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/);
        if (m && !/\/pub|output=csv|tqx=out:csv/.test(url)) url = `https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(CFG.planilhaAba || "Produtos")}`;
        const r = await fetch(url + (url.includes("?") ? "&" : "?") + "_=" + Date.now(), { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const linhas = parseCSV(await r.text());
        if (linhas.length > 1 && linhas[0].some((h) => norm(h) === "codigo")) return linhas;
        throw new Error("planilha sem a coluna codigo");
      } catch (e) { console.warn("Planilha Google indisponível, usando produtos.xlsx", e); }
    }
    if (window.XLSX) {
      try {
        const r = await fetch("produtos.xlsx?v=" + Date.now(), { cache: "no-store" });
        if (r.ok) {
          const wb = XLSX.read(await r.arrayBuffer(), { type: "array" });
          const nome = wb.SheetNames.find((n) => norm(n) === "produtos") || wb.SheetNames[0];
          const linhas = XLSX.utils.sheet_to_json(wb.Sheets[nome], { header: 1, defval: "", raw: true, blankrows: false })
            .map((l) => l.map((x) => (x == null ? "" : String(x))))
            .filter((l) => l.some((x) => x.trim() !== ""));
          if (linhas.length > 1) return linhas;
        }
      } catch (e) { console.warn("produtos.xlsx não pôde ser lido, usando produtos.csv", e); }
    }
    const r = await fetch("produtos.csv?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return parseCSV(await r.text());
  }

  /* Aba "Config" da Planilha Google:
     - webhookPedidos: link do script de estoque (baixa automática)
     - planilhaUrl: link de OUTRA planilha que passa a alimentar o site (troca de conta sem mexer no site) */
  const idPlanilha = (u) => (String(u || "").match(/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/) || [])[1];
  async function lerConfig(url) {
    const id = idPlanilha(url); const out = {};
    if (!id) return out;
    try {
      const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&sheet=Config&_=${Date.now()}`, { cache: "no-store" });
      if (r.ok) parseCSV(await r.text()).forEach(([k, v]) => { out[norm(k)] = String(v || "").trim(); });
    } catch (_) {}
    return out;
  }
  const ehScript = (v) => /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[\w-]{20,}\/exec\/?$/.test(String(v || "").trim());
  async function carregarConfigPlanilha() {
    let c = await lerConfig(CFG.planilhaUrl);
    const nova = c.planilhaurl;
    if (nova && idPlanilha(nova) && idPlanilha(nova) !== idPlanilha(CFG.planilhaUrl)) {
      CFG.planilhaUrl = nova;
      const c2 = await lerConfig(nova);
      if (ehScript(c2.webhookpedidos)) c = c2;
      else if (Object.keys(c2).length) c = { webhookpedidos: c2.webhookpedidos || "" };
    }
    if (ehScript(c.webhookpedidos)) CFG.webhookPedidos = c.webhookpedidos;
  }

  async function carregarProdutos() {
    const linhas = await lerTabela();
    const cab = linhas.shift().map((h) => norm(h).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
    MAPA.clear();
    const todos = linhas.map((l, i) => {
      const o = {}; cab.forEach((h, j) => (o[h] = (l[j] ?? "").trim())); return montarProduto(o, i);
    }).filter(Boolean);
    // Opções com estoque próprio: "Amarela=COD1|Azul=COD2", onde COD2 é outra linha da planilha
    // (com sua coluna estoque). Essas linhas não aparecem sozinhas: viram opções do produto principal.
    const porId = new Map(todos.map((p) => [p.id, p]));
    const filhos = new Set();
    todos.forEach((p) => {
      if (p.opcoes.length < 2) return;
      const linhas = p.opcoes.map((o) => porId.get(o.cod));
      if (!linhas.some((r) => r && r !== p && r.estoque !== null)) return;
      p.opEstoque = true;
      p.opcoes.forEach((o, i) => {
        const r = linhas[i];
        if (r && r !== p) filhos.add(r.id);
        o.estoque = r ? r.estoque : null;
        o.esgotado = r ? r.status === "esgotado" : false;
      });
      const temLivre = p.opcoes.some((o) => !o.esgotado && (o.estoque === null || o.estoque > 0));
      p.estoque = p.opcoes.every((o) => o.estoque !== null) ? p.opcoes.reduce((t, o) => t + (o.esgotado ? 0 : o.estoque), 0) : null;
      if (p.status !== "oculto") p.status = temLivre ? (p.status === "consultar" && p.estoque === null ? "consultar" : "disponivel") : "esgotado";
    });
    // Nunca mostrar "Indisponível": sem estoque (ou status Indisponível) vira "A consultar".
    // Para voltar ao comportamento antigo, use nuncaIndisponivel: false no config.js.
    if (CFG.nuncaIndisponivel !== false) todos.forEach((p) => {
      if (p.opEstoque) p.opcoes.forEach((o) => {
        if (o.esgotado || o.estoque === 0) { o.esgotado = false; o.estoque = null; o.consultar = true; }
      });
      if (p.status === "esgotado") { p.status = "consultar"; p.estoque = null; }
    });
    PRODUTOS = todos.filter((p) => p.status !== "oculto" && !filhos.has(p.id));
    PRODUTOS.forEach((p) => MAPA.set(p.id, p));
  }

  /* ---------------- Fotos ---------------- */
  function fotosDe(p) {
    if (p.foto) return [/^https?:|\//.test(p.foto) ? p.foto : "fotos/" + p.foto];
    return ["jpg", "png", "webp", "jpeg"].map((e) => `fotos/${p.id}.${e}`);
  }
  function tipoIlustracao(p) {
    const n = norm(p.nome + " " + p.cat);
    if (/panettone/.test(n)) return "panettone";
    if (/trufa|bombom|cerejao|mini show|botao/.test(n)) return "trufa";
    if (/tablete|chocoarte|lingua de gato|miau/.test(n)) return "tablete";
    if (/caneca|copo|garrafa/.test(n)) return "caneca";
    if (/pelucia/.test(n)) return "urso";
    if (/biscoito|cookie|wafer/.test(n)) return "biscoito";
    return "presente";
  }
  const SVG = {
    panettone: '<path d="M18 62h64l-4 20H22z" fill="#c9a35c"/><path d="M18 62c0-22 14-36 32-36s32 14 32 36z" fill="#6b3d24"/><path d="M28 50c6-4 10 2 16-2s10 2 16-2 10 2 14-1" stroke="#f6e2b3" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 66h64" stroke="#a3172f" stroke-width="5"/>',
    trufa: '<ellipse cx="50" cy="80" rx="30" ry="5" fill="#000" opacity=".08"/><path d="M22 60c0-18 12-32 28-32s28 14 28 32c0 10-12 18-28 18s-28-8-28-18z" fill="#4e2b19"/><path d="M34 46c6-6 12-6 16 0s10 6 16 0" stroke="#e8c987" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 66l8 14h48l8-14" fill="#c9a35c" opacity=".9"/>',
    tablete: '<rect x="20" y="20" width="60" height="62" rx="6" fill="#4e2b19"/><g fill="#6b3d24" stroke="#3a1f12" stroke-width="1.5"><rect x="26" y="26" width="22" height="16" rx="2"/><rect x="52" y="26" width="22" height="16" rx="2"/><rect x="26" y="46" width="22" height="16" rx="2"/><rect x="52" y="46" width="22" height="16" rx="2"/></g><path d="M20 62h60v14a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z" fill="#c9a35c"/>',
    caneca: '<path d="M24 28h44v42a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10z" fill="#f4eadc" stroke="#6b3d24" stroke-width="3"/><path d="M68 38h6a8 8 0 0 1 0 16h-6" fill="none" stroke="#6b3d24" stroke-width="3"/><path d="M24 28h44v10c-8 6-14-2-22 2s-14 2-22-2z" fill="#6b3d24"/>',
    urso: '<circle cx="30" cy="30" r="10" fill="#8b5434"/><circle cx="70" cy="30" r="10" fill="#8b5434"/><circle cx="50" cy="48" r="24" fill="#a26a45"/><ellipse cx="50" cy="56" rx="11" ry="8" fill="#e8c9a5"/><circle cx="41" cy="44" r="3" fill="#2a160d"/><circle cx="59" cy="44" r="3" fill="#2a160d"/><circle cx="50" cy="53" r="3" fill="#2a160d"/><path d="M38 74h24l-12 8z" fill="#a3172f"/>',
    biscoito: '<circle cx="50" cy="52" r="28" fill="#d9a066"/><path d="M22 52a28 28 0 0 0 56 0z" fill="#4e2b19"/><circle cx="40" cy="40" r="3" fill="#4e2b19"/><circle cx="58" cy="36" r="3" fill="#4e2b19"/><circle cx="52" cy="46" r="2.5" fill="#4e2b19"/>',
    presente: '<rect x="20" y="42" width="60" height="40" rx="5" fill="#4e2b19"/><rect x="16" y="32" width="68" height="14" rx="4" fill="#a3172f"/><rect x="46" y="32" width="8" height="50" fill="#c9a35c"/><path d="M50 32c-6-12-20-14-20-6s14 6 20 6c6 0 20 2 20-6s-14-6-20 6z" fill="none" stroke="#c9a35c" stroke-width="4"/>',
  };
  function placeholder(p) {
    return `<div class="ph"><svg viewBox="0 0 100 100" aria-hidden="true">${SVG[tipoIlustracao(p)]}</svg><span class="ph__cod">${esc(p.id)}</span></div>`;
  }
  function imgHTML(p, cls = "") {
    const f = fotosDe(p);
    return `<img class="${cls}" src="${esc(f[0])}" data-alt="${esc(f.slice(1).join("|"))}" data-pid="${esc(p.id)}" alt="${esc(p.nome)}" loading="lazy" decoding="async">`;
  }
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.pid) return;
    const alt = (img.dataset.alt || "").split("|").filter(Boolean);
    if (alt.length) { img.dataset.alt = alt.slice(1).join("|"); img.src = alt[0]; return; }
    const p = MAPA.get(img.dataset.pid);
    if (p) img.outerHTML = placeholder(p);
  }, true);

  /* ---------------- Carrinho ---------------- */
  const CHAVE = "csp_carrinho_v1";
  let carrinho = [];
  try { carrinho = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (_) { carrinho = []; }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(carrinho)); } catch (_) {} };
  const chaveItem = (id, op) => id + (op ? "::" + op : "");
  function limparInvalidos() {
    carrinho = carrinho.filter((i) => { const p = MAPA.get(i.id); return p && p.status !== "esgotado"; });
    carrinho.forEach((i) => { const p = MAPA.get(i.id); const outros = usadoItem(p, i.opcao) - i.qtd; i.qtd = Math.max(0, Math.min(i.qtd, limiteItem(p, i.opcao) - outros)); });
    carrinho = carrinho.filter((i) => i.qtd > 0);
    salvar();
  }
  const limite = (p) => (p.estoque === null ? Infinity : p.estoque);
  function qtdNoCarrinho(id) { return carrinho.filter((i) => i.id === id).reduce((s, i) => s + i.qtd, 0); }
  // Limite de um item (produto, ou cor com estoque próprio) e quanto dele já está no carrinho
  const opDe = (p, opcao) => (p && p.opEstoque ? p.opcoes.find((o) => o.nome === opcao) : null);
  function limiteItem(p, opcao) {
    const o = opDe(p, opcao);
    if (!o) return limite(p);
    if (o.esgotado) return 0;
    return o.estoque === null ? Infinity : o.estoque;
  }
  function usadoItem(p, opcao) {
    return opDe(p, opcao) ? carrinho.filter((i) => i.id === p.id && i.opcao === opcao).reduce((s, i) => s + i.qtd, 0) : qtdNoCarrinho(p.id);
  }
  function msgLimite(p, opcao) {
    const n = limiteItem(p, opcao), nome = p.nome + (opDe(p, opcao) ? " (" + opcao + ")" : "");
    return n <= 0 ? `${nome} está indisponível` : `Temos só ${n} ${n === 1 ? "unidade" : "unidades"} de ${nome}`;
  }
  function adicionar(id, qtd = 1, opcao = "") {
    const p = MAPA.get(id); if (!p || p.status === "esgotado") return;
    const livre = limiteItem(p, opcao) - usadoItem(p, opcao);
    if (livre <= 0) { toast(msgLimite(p, opcao)); return; }
    if (qtd > livre) { toast(msgLimite(p, opcao) + ": ajustamos a quantidade"); qtd = livre; }
    const k = chaveItem(id, opcao);
    const it = carrinho.find((i) => i.k === k);
    if (it) it.qtd += qtd; else carrinho.push({ k, id, opcao, qtd });
    salvar(); atualizarCarrinhoUI(true);
    toast(`✓ ${p.nome}${opcao ? " (" + opcao + ")" : ""} no carrinho`);
  }
  function mudarQtd(k, delta) {
    const it = carrinho.find((i) => i.k === k); if (!it) return;
    const p = MAPA.get(it.id);
    if (delta > 0 && p && usadoItem(p, it.opcao) + delta > limiteItem(p, it.opcao)) { toast(msgLimite(p, it.opcao)); return; }
    it.qtd += delta;
    if (it.qtd <= 0) carrinho = carrinho.filter((i) => i.k !== k);
    salvar(); atualizarCarrinhoUI();
  }
  function totais() {
    let qtd = 0, sub = 0;
    carrinho.forEach((i) => { const p = MAPA.get(i.id); if (p) { qtd += i.qtd; sub += p.final * i.qtd; } });
    return { qtd, sub: round2(sub) };
  }
  function atualizarCarrinhoUI(pular) {
    const { qtd, sub } = totais();
    const b = $("#qtdCarrinho"); b.textContent = qtd; b.hidden = qtd === 0;
    if (pular) { const btn = $("#abrirCarrinho"); btn.classList.remove("pulo"); void btn.offsetWidth; btn.classList.add("pulo"); }
    $("#barraCarrinho").hidden = qtd === 0 || !$("#gaveta").hidden;
    $("#barraQtd").textContent = qtd + (qtd === 1 ? " item" : " itens");
    $("#barraTotal").textContent = brl(sub);
    // atualiza botões dos cards
    $$(".card[data-id]").forEach((c) => { const p = MAPA.get(c.dataset.id); if (p) c.querySelector(".card__acao").innerHTML = acaoCard(p); });
    if (!$("#gaveta").hidden && etapa === "carrinho") renderGaveta();
  }

  /* ---------------- Vitrine ---------------- */
  let filtro = "inicio", busca = "", ordem = "rel", soDisp = false;
  // "Só disponíveis": esconde produtos indisponíveis e a consultar
  const dispOk = (p) => p.status === "disponivel" || p.status === "ultimas";
  const vis = (l) => (soDisp ? l.filter(dispOk) : l);

  function selos(p) {
    const s = [];
    if (p.dest.has("oferta") && p.precoPromo) s.push(`<span class="selo selo--oferta">-${Math.round((1 - p.precoPromo / p.preco) * 100)}%</span>`);
    if (p.dest.has("lancamento")) s.push('<span class="selo selo--novo">Novidade</span>');
    if (p.dest.has("maisvendido")) s.push('<span class="selo selo--top">❤ Mais vendido</span>');
    if (p.status === "consultar") s.push('<span class="selo selo--consultar">A consultar</span>');
    if (p.dest.has(CAMPANHA) && filtro !== CAMPANHA && s.length < 2) s.push(`<span class="selo selo--natal">${esc(NOMES[CAMPANHA] || "")}</span>`);
    if (p.mais18) s.push('<span class="selo selo--18">+18</span>');
    return s.slice(0, 3).join("");
  }
  function dispHTML(p) {
    if (p.status === "esgotado") return '<span class="disp disp--esgotado">Indisponível</span>';
    if (p.status === "consultar") return '<span class="disp disp--consultar">A consultar · confirmamos no WhatsApp</span>';
    if (p.status === "ultimas") return '<span class="disp disp--ultimas">Últimas unidades</span>';
    if (p.estoque !== null && p.estoque <= 3) return `<span class="disp disp--ultimas">${p.estoque === 1 ? "Última unidade" : "Últimas " + p.estoque + " unidades"}</span>`;
    if (p.estoque !== null) return `<span class="disp disp--ok">Pronta entrega · ${p.estoque} em estoque</span>`;
    return '<span class="disp disp--ok">Disponível</span>';
  }
  function precoHTML(p) {
    return `<div class="preco">${p.precoPromo ? `<s>${brl(p.preco)}</s>` : ""}<strong>${brl(p.final)}</strong></div>`;
  }
  const ICONE_MAIS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  function acaoCard(p) {
    if (p.status === "esgotado") return `<button class="btn-add btn-add--avise" data-avise="${esc(p.id)}">🔔 <span class="txt">Avise-me</span></button>`;
    if (p.opcoes.length > 1) return `<button class="btn-add" data-abrir="${esc(p.id)}">${ICONE_MAIS}<span class="txt">Escolher</span></button>`;
    const it = carrinho.find((i) => i.k === chaveItem(p.id, p.opcoes[0]?.nome || ""));
    if (it) return `<div class="passo-qtd"><button data-menos="${esc(it.k)}" aria-label="Diminuir">−</button><span>${it.qtd}</span><button data-mais="${esc(it.k)}" aria-label="Aumentar">+</button></div>`;
    return `<button class="btn-add" data-add="${esc(p.id)}">${ICONE_MAIS}<span class="txt">Adicionar</span></button>`;
  }
  function cardHTML(p) {
    return `<article class="card ${p.status === "esgotado" ? "card--esgotado" : ""}" data-id="${esc(p.id)}">
      <button class="card__foto" data-abrir="${esc(p.id)}" aria-label="Ver ${esc(p.nome)}">
        <div class="selos">${selos(p)}</div>
        ${p.status === "esgotado" ? '<div class="faixa-esgotado"><span>INDISPONÍVEL</span></div>' : ""}
        ${imgHTML(p)}
      </button>
      <div class="card__info">
        <h3 class="card__nome" data-abrir="${esc(p.id)}">${esc(p.nome)}</h3>
        <span class="card__peso">${esc(p.peso || p.cat)}${p.opcoes.length > 1 ? " · " + p.opcoes.length + " opções" : ""}</span>
        ${dispHTML(p)}
        <div class="card__rodape">${precoHTML(p)}<div class="card__acao">${acaoCard(p)}</div></div>
      </div>
    </article>`;
  }
  const ordenar = (lista) => {
    const l = vis(lista);
    const pesoStatus = (p) => (p.status === "esgotado" ? 2 : p.status === "consultar" ? 1 : 0);
    if (ordem === "menor") l.sort((a, b) => a.final - b.final);
    else if (ordem === "maior") l.sort((a, b) => b.final - a.final);
    else if (ordem === "az") l.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    else l.sort((a, b) => a.idx - b.idx);
    return l.sort((a, b) => pesoStatus(a) - pesoStatus(b));
  };
  const comDestaque = (d) => PRODUTOS.filter((p) => p.dest.has(d));
  const categorias = () => {
    const set = [...new Set(PRODUTOS.map((p) => p.cat))];
    return set.sort((a, b) => (ORDEM_CAT.indexOf(a) + 1 || 99) - (ORDEM_CAT.indexOf(b) + 1 || 99));
  };

  function renderChips() {
    const chips = [["inicio", "Início"]];
    const ordemDest = [CAMPANHA, "oferta", "lancamento", "maisvendido", ...DATAS.map((d) => d[0])];
    [...new Set(ordemDest)].forEach((d) => { if (vis(comDestaque(d)).length || d === filtro) chips.push([d, ROTULOS[d] || d]); });
    categorias().filter((c) => norm(c) !== "natal").forEach((c) => { if (vis(PRODUTOS.filter((p) => p.cat === c)).length || "cat:" + c === filtro) chips.push(["cat:" + c, c]); });
    const bd = $("#soDisp");
    if (bd) { bd.setAttribute("aria-pressed", soDisp ? "true" : "false"); bd.classList.toggle("ativo", soDisp); bd.querySelector("small").textContent = PRODUTOS.filter(dispOk).length; }
    $("#chips").innerHTML = chips.map(([v, t]) => `<button class="chip ${v === CAMPANHA ? "chip--natal" : ""} ${v === filtro ? "ativo" : ""}" data-filtro="${esc(v)}">${esc(t)}</button>`).join("");
    ajustarChips();
  }

  /* Categorias sempre inteiras: quebram em até 2 linhas; o que não cabe
     fica atrás do botão "+ N categorias" (nada aparece cortado na borda). */
  let chipsAbertos = false;
  const LINHAS_CHIPS = 2;
  function ajustarChips() {
    const nav = $("#chips"); if (!nav) return;
    nav.querySelector(".chip--mais")?.remove();
    nav.parentElement.classList.toggle("aberto", chipsAbertos);
    const todos = [...nav.querySelectorAll(".chip[data-filtro]")];
    todos.forEach((c) => (c.hidden = false));
    if (!todos.length || !nav.parentElement.offsetParent) return;
    const ref = $("#soDisp") || todos[0];
    const linha = (el) => Math.round((el.getBoundingClientRect().top - ref.getBoundingClientRect().top) / (ref.offsetHeight + 4));
    const passou = () => todos.some((c) => !c.hidden && linha(c) >= LINHAS_CHIPS);
    if (!passou() && !chipsAbertos) return;
    const mais = document.createElement("button");
    mais.type = "button"; mais.className = "chip chip--mais"; nav.appendChild(mais);
    if (chipsAbertos) { mais.textContent = "Menos categorias ▴"; return; }
    let ocultos = 0;
    const visiveis = () => todos.filter((c) => !c.hidden);
    while (ocultos < todos.length - 1) {
      mais.textContent = `+ ${ocultos} categorias ▾`;
      if (ocultos && !passou() && linha(mais) < LINHAS_CHIPS) break;
      const v = visiveis(); let alvo = v[v.length - 1];
      if (alvo.classList.contains("ativo")) alvo = v[v.length - 2];
      if (!alvo) break;
      alvo.hidden = true; ocultos++;
    }
    mais.textContent = `+ ${ocultos} ${ocultos === 1 ? "categoria" : "categorias"} ▾`;
  }

  function secao(id, titulo, sub, lista, { trilho = false, extra = "", ver = "" } = {}) {
    if (!lista.length) return "";
    return `<section class="secao ${extra}" id="${id}">
      <div class="secao__cab"><div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${ver ? `<button class="ver" data-filtro="${esc(ver)}">Ver todos (${lista.length})</button>` : ""}</div>
      <div class="${trilho ? "trilho" : "grade"}">${lista.map(cardHTML).join("")}</div>
    </section>`;
  }

  function renderVitrine() {
    const v = $("#vitrine");
    if (busca) {
      const res = buscar(busca);
      v.innerHTML = res.length
        ? secao("sec-busca", `Resultados para “${esc(busca)}”`, `${res.length} produto${res.length > 1 ? "s" : ""}`, res)
        : `<div class="vazio"><b>Nenhum produto encontrado</b>${soDisp ? "Nenhum item disponível com essa palavra. Desmarque “Só disponíveis” para ver todos." : "Tente outra palavra, como “trufa”, “caixa” ou “pistache”."}</div>`;
      return;
    }
    if (filtro === "inicio") {
      const camp = ordenar(comDestaque(CAMPANHA));
      const titulo = CAMPANHA === "natal" ? "🎄 Especial de Natal" : "Especial " + (ROTULOS[CAMPANHA] || "");
      const subt = CAMPANHA === "natal" ? "Panettones, latas e presentes que encantam" : "Presentes escolhidos para a data";
      let html = secao("sec-natal", titulo, `${subt} · ${camp.length} produtos`, camp, { extra: "secao--natal" });
      html += secao("sec-ofertas", "🏷 Ofertas", "Preços especiais por tempo limitado", ordenar(comDestaque("oferta")), { trilho: true, ver: "oferta" });
      html += secao("sec-lanc", "✨ Lançamentos", "Acabaram de chegar no catálogo", ordenar(comDestaque("lancamento")), { trilho: true, ver: "lancamento" });
      html += secao("sec-top", "❤ Mais vendidos", "Os queridinhos dos nossos clientes", ordenar(comDestaque("maisvendido")), { trilho: true, ver: "maisvendido" });
      DATAS.map((d) => d[0]).filter((d) => d !== CAMPANHA).forEach((d) => {
        html += secao("sec-" + d, ROTULOS[d], "", ordenar(comDestaque(d)), { trilho: true, ver: d });
      });
      categorias().filter((c) => norm(c) !== "natal").forEach((c, i) => {
        const l = ordenar(PRODUTOS.filter((p) => p.cat === c));
        html += secao("cat-" + i, esc(c), "", l);
      });
      v.innerHTML = html;
      if (!document.getElementById("sec-natal")) {
        // garante a âncora do botão do topo mesmo sem itens de Natal
        v.insertAdjacentHTML("afterbegin", '<span id="sec-natal"></span>');
      }
      return;
    }
    let lista, titulo, sub = "";
    if (filtro.startsWith("cat:")) { const c = filtro.slice(4); lista = PRODUTOS.filter((p) => p.cat === c); titulo = esc(c); }
    else { lista = comDestaque(filtro); titulo = ROTULOS[filtro] || "Produtos"; }
    lista = ordenar(lista);
    sub = `${lista.length} produto${lista.length !== 1 ? "s" : ""}`;
    v.innerHTML = secao("sec-filtro", titulo, sub, lista) || (soDisp ? `<div class="vazio"><b>Nenhum produto disponível aqui agora</b>Desmarque “Só disponíveis” para ver todos os produtos desta seção.</div>` : `<div class="vazio"><b>Nada por aqui ainda</b>Volte em breve!</div>`);
  }

  /* Busca: todos os itens que contêm TODAS as palavras digitadas (sem acento,
     no nome, código, categoria, descrição, peso ou data comemorativa).
     Aceita singular/plural ("trufas" acha "trufa"). */
  function buscar(txt) {
    const termos = norm(txt).replace(/[^a-z0-9%,.\s-]/g, " ").split(/\s+/).filter(Boolean);
    if (!termos.length) return [];
    const variantes = termos.map((t) => {
      const v = [t];
      if (t.length > 3 && /s$/.test(t)) v.push(t.slice(0, -1));
      if (t.length > 4 && /es$/.test(t)) v.push(t.slice(0, -2));
      if (t.length > 4 && /oes$|aes$/.test(t)) v.push(t.slice(0, -3) + "ao");
      return v;
    });
    const res = vis(PRODUTOS.filter((p) => variantes.every((v) => v.some((t) => p.busca.includes(t)))));
    if (ordem !== "rel") return ordenar(res);
    const pont = (p) => (p.id === termos[0] ? -3 : 0) + (variantes.every((v) => v.some((t) => p.nomeBusca.includes(t))) ? -2 : 0) + (p.nomeBusca.startsWith(termos[0]) ? -1 : 0) + (p.status === "esgotado" ? 5 : 0);
    return res.sort((a, b) => pont(a) - pont(b) || a.idx - b.idx);
  }

  function setFiltro(f, rolar = true) {
    filtro = f; chipsAbertos = false; busca = ""; $("#busca").value = "";
    renderChips(); renderVitrine();
    const chip = $(`.chip[data-filtro="${CSS.escape(f)}"]`); chip && chip.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    if (rolar) $("#catalogo").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------------- Modal do produto ---------------- */
  function abrirProduto(id) {
    const p = MAPA.get(id); if (!p) return;
    let qtd = 1;
    const ops = p.opcoes;
    const esg = p.status === "esgotado";
    const op1 = (ops.find((o) => !p.opEstoque || limiteItem(p, o.nome) > 0) || ops[0] || {}).nome || "";
    const consulta = p.status === "consultar" ? '<div class="aviso18" style="background:#fff6e0;border-color:#f0d58a;color:#7a5200">💬 Produto <b>a consultar</b>: você pode incluir no pedido e a vendedora confirma a disponibilidade pelo WhatsApp.</div>' : "";
    $("#modalConteudo").innerHTML = `<div class="det">
      <div class="det__foto"><div class="selos">${selos(p)}</div>${imgHTML(p)}</div>
      <div class="det__info">
        <span class="det__cat">${esc(p.cat)}</span>
        <h2 id="modalTitulo">${esc(p.nome)}</h2>
        <span class="det__meta">${p.peso ? esc(p.peso) + " · " : ""}Cód. <span id="detCod">${esc((ops.find((o) => o.nome === op1) || ops[0])?.cod || p.id)}</span></span>
        ${dispHTML(p)}
        <p class="det__desc">${esc(p.desc)}</p>
        ${ops.length > 1 ? `<div><div class="det__meta" style="margin-bottom:6px">Escolha a opção:</div><div class="opcoes">${ops.map((o) => { const off = p.opEstoque && limiteItem(p, o.nome) <= 0; return `<label class="${off ? "op--off" : ""}"><input type="radio" name="op" value="${esc(o.nome)}" data-cod="${esc(o.cod)}" ${o.nome === op1 ? "checked" : ""} ${off ? "disabled" : ""}><span>${esc(o.nome)}${off ? " · indisponível" : ""}</span></label>`; }).join("")}</div></div>` : ""}
        ${consulta}
        ${p.mais18 ? '<div class="aviso18">🔞 Contém álcool. Venda proibida para menores de 18 anos.</div>' : ""}
        <div class="det__preco">${p.precoPromo ? `<s>${brl(p.preco)}</s>` : ""}<strong>${brl(p.final)}</strong></div>
        <div class="det__acoes">
          ${esg
            ? `<button class="btn btn--zap" data-avise="${esc(p.id)}">🔔 Avise-me quando chegar</button>`
            : `<div class="passo-qtd"><button id="dMenos" aria-label="Diminuir">−</button><span id="dQtd">1</span><button id="dMais" aria-label="Aumentar">+</button></div>
               <button class="btn btn--escuro" id="dAdd">Adicionar · <span id="dTotal">${brl(p.final)}</span></button>`}
        </div>
        <button class="ver" id="dShare" style="align-self:flex-start;border:0;background:none;color:#6b3d24;font-weight:600;text-decoration:underline;padding:4px 0">↗ Compartilhar este produto</button>
      </div></div>`;
    abrirModal();
    history.replaceState(null, "", "#p=" + encodeURIComponent(p.id));
    const up = () => { $("#dQtd").textContent = qtd; $("#dTotal").textContent = brl(p.final * qtd); };
    if (!esg) {
      $("#dMenos").onclick = () => { if (qtd > 1) { qtd--; up(); } };
      const opSel = () => { const sel = $('input[name="op"]:checked'); return sel ? sel.value : op1; };
      $("#dMais").onclick = () => { if (qtd + usadoItem(p, opSel()) >= limiteItem(p, opSel())) { toast(msgLimite(p, opSel())); return; } qtd++; up(); };
      $("#dAdd").onclick = () => {
        const sel = $('input[name="op"]:checked');
        adicionar(p.id, qtd, sel ? sel.value : op1);
        fecharModal();
      };
    }
    $$('input[name="op"]').forEach((r) => (r.onchange = () => { $("#detCod").textContent = r.dataset.cod; qtd = 1; if ($("#dQtd")) up(); }));
    $("#dShare").onclick = async () => {
      const url = location.href.split("#")[0] + "#p=" + encodeURIComponent(p.id);
      const texto = `${p.nome} por ${brl(p.final)} na ${CFG.nome} 🍫`;
      try {
        if (navigator.share) await navigator.share({ title: p.nome, text: texto, url });
        else { await navigator.clipboard.writeText(texto + " " + url); toast("Link copiado!"); }
      } catch (_) {}
    };
  }
  function abrirModal() { $("#modal").hidden = false; document.body.style.overflow = "hidden"; }
  function fecharModal() {
    $("#modal").hidden = true; document.body.style.overflow = "";
    if (location.hash.startsWith("#p=")) history.replaceState(null, "", location.pathname + location.search);
  }

  /* ---------------- Avise-me ---------------- */
  function aviseMe(id) {
    const p = MAPA.get(id); const v = (CFG.vendedoras || [])[0]; if (!p || !v) return;
    const msg = `Olá, ${v.nome}! 🍫 Tenho interesse no produto *${p.nome}*${p.peso ? " (" + p.peso + ")" : ""} – cód. ${p.id}, que está indisponível no site. Pode me avisar quando chegar?`;
    window.open(`https://wa.me/${v.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  /* ---------------- Gaveta / checkout ---------------- */
  let etapa = "carrinho", ultimoPedido = null;
  const CLIENTE = "csp_cliente_v1";
  function abrirGaveta(e = "carrinho") {
    etapa = e; $("#gaveta").hidden = false; document.body.style.overflow = "hidden";
    $("#barraCarrinho").hidden = true; renderGaveta();
  }
  function fecharGaveta() {
    $("#gaveta").hidden = true; document.body.style.overflow = "";
    if (etapa === "ok") etapa = "carrinho";
    atualizarCarrinhoUI();
  }

  function itensHTML() {
    return carrinho.map((i) => {
      const p = MAPA.get(i.id); if (!p) return "";
      return `<div class="item">
        <div class="item__foto">${imgHTML(p)}</div>
        <div><div class="item__nome">${esc(p.nome)}</div>
          <div class="item__sub">${esc([i.opcao && p.opcoes.length > 1 ? i.opcao : "", p.peso].filter(Boolean).join(" · "))}</div>
          <div class="item__preco">${brl(p.final * i.qtd)}</div></div>
        <div class="item__lado"><div class="passo-qtd"><button data-menos="${esc(i.k)}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button data-mais="${esc(i.k)}" aria-label="Aumentar">+</button></div>
          <button class="remover" data-remover="${esc(i.k)}">remover</button></div>
      </div>`;
    }).join("");
  }

  function renderGaveta() {
    const corpo = $("#gavetaCorpo"), rod = $("#gavetaRodape");
    $("#voltarCarrinho").hidden = etapa !== "checkout";
    const { qtd, sub } = totais();
    if (etapa === "carrinho") {
      $("#gavetaTitulo").textContent = "Seu carrinho";
      if (!qtd) {
        corpo.innerHTML = `<div class="carrinho-vazio"><div class="emoji">🍫</div><b>Seu carrinho está vazio</b>Que tal começar pelas trufas ou pelos panettones de Natal?</div>`;
        rod.innerHTML = `<button class="btn btn--escuro btn--bloco" data-fechar-gaveta>Ver produtos</button>`;
        return;
      }
      corpo.innerHTML = itensHTML();
      rod.innerHTML = `<div class="linha"><span>${qtd} ${qtd === 1 ? "item" : "itens"}</span><span>${brl(sub)}</span></div>
        <div class="linha" style="color:var(--suave);font-size:.8rem"><span>Entrega grátis no bairro do Retiro · ou retire com a gente</span></div>
        <div class="linha linha--total"><span>Subtotal</span><strong>${brl(sub)}</strong></div>
        <button class="btn btn--ouro btn--bloco" id="irCheckout">Finalizar pedido →</button>`;
      $("#irCheckout").onclick = () => { etapa = "checkout"; renderGaveta(); };
      return;
    }
    if (etapa === "checkout") { renderCheckout(corpo, rod, sub); return; }
    if (etapa === "ok") renderOk(corpo, rod);
  }

  function renderCheckout(corpo, rod, sub) {
    $("#gavetaTitulo").textContent = "Finalizar pedido";
    let c = {}; try { c = JSON.parse(localStorage.getItem(CLIENTE)) || {}; } catch (_) {}
    const vends = CFG.vendedoras || [];
    const gratis = (CFG.entrega?.bairrosSemTaxa || ["Retiro"]);
    const taxa = CFG.entrega?.taxaOutrosBairros;
    corpo.innerHTML = `<form class="form" id="formPedido" novalidate>
      <fieldset><legend>Seus dados</legend>
        <div class="campo"><label for="fNome">Nome completo *</label><input id="fNome" name="nome" autocomplete="name" value="${esc(c.nome || "")}" required></div>
        <div class="campo"><label for="fTel">WhatsApp / telefone *</label><input id="fTel" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(71) 99999-9999" value="${esc(c.tel || "")}" required></div>
      </fieldset>
      <fieldset><legend>Como prefere receber?</legend>
        <div class="opcoes-card">
          <label><input type="radio" name="receb" value="retiro" ${c.receb === "retiro" || !c.receb ? "checked" : ""}><span>Entrega no bairro do ${esc(gratis.join(" / "))}<small>Entrega grátis no bairro do ${esc(gratis.join(" / "))}</small></span><span class="tag">GRÁTIS</span></label>
          <label><input type="radio" name="receb" value="outro" ${c.receb === "outro" ? "checked" : ""}><span>Entrega em outro bairro<small>${taxa != null ? "Taxa de " + brl(Number(taxa)) : esc(CFG.entrega?.textoTaxa || "Taxa a combinar")}</small></span><span class="tag" style="color:var(--laranja)">${taxa != null ? brl(Number(taxa)) : "A COMBINAR"}</span></label>
          <label><input type="radio" name="receb" value="retirada" ${c.receb === "retirada" ? "checked" : ""}><span>Vou retirar<small>${esc(CFG.retirada?.texto || "Combine o local pelo WhatsApp")}</small></span><span class="tag">GRÁTIS</span></label>
        </div>
        <div id="blocoEnd">
          <div class="campo" id="campoBairro"><label for="fBairro">Bairro *</label><input id="fBairro" name="bairro" value="${esc(c.bairro || "")}"></div>
          <div class="campo"><label for="fEnd">Endereço (rua e número) *</label><input id="fEnd" name="end" autocomplete="street-address" value="${esc(c.end || "")}"></div>
          <div class="campo"><label for="fRef">Ponto de referência *</label><input id="fRef" name="ref" placeholder="Ex.: perto da praça, casa de portão azul" value="${esc(c.ref || "")}"></div>
        </div>
      </fieldset>
      <fieldset><legend>Pagamento</legend>
        <div class="opcoes-card">${(CFG.pagamentos || ["Pix", "Cartão", "Dinheiro"]).map((pg, i) => `<label><input type="radio" name="pag" value="${esc(pg)}" ${(c.pag ? c.pag === pg : i === 0) ? "checked" : ""}><span>${pg.startsWith("Pix") ? "⚡ " : pg.startsWith("Cart") ? "💳 " : "💵 "}${esc(pg)}</span></label>`).join("")}</div>
        <div class="campo" id="campoTroco" hidden><label for="fTroco">Precisa de troco para quanto?</label><input id="fTroco" name="troco" inputmode="decimal" placeholder="Ex.: 100 (deixe vazio se não precisar)"></div>
      </fieldset>
      ${vends.length > 1 ? `<fieldset><legend>Enviar pedido para</legend><div class="dupla">${vends.map((v, i) => `<div class="opcoes-card"><label><input type="radio" name="vend" value="${i}" ${(c.vend ? String(c.vend) === String(i) : i === 0) ? "checked" : ""}><span>${esc(v.nome)}</span></label></div>`).join("")}</div></fieldset>` : ""}
      <div class="campo"><label for="fObs">Observações</label><textarea id="fObs" name="obs" placeholder="Ex.: é para presente, horário de entrega…"></textarea></div>
      <p class="nota">Ao enviar, o WhatsApp abrirá com seu pedido pronto. É só tocar em <b>enviar</b>. A vendedora confirma a disponibilidade, a entrega e o pagamento com você.</p>
    </form>`;
    const f = $("#formPedido");
    const atualizar = () => {
      const r = f.receb.value;
      $("#blocoEnd").hidden = r === "retirada";
      $("#campoBairro").hidden = r !== "outro";
      $("#campoTroco").hidden = !/dinheiro/i.test(f.pag.value);
      const fee = r === "outro" ? (taxa != null ? Number(taxa) : null) : 0;
      $("#totFrete").textContent = fee === null ? "a combinar" : fee === 0 ? "Grátis" : brl(fee);
      $("#totFinal").textContent = brl(sub + (fee || 0)) + (fee === null ? " + entrega" : "");
    };
    rod.innerHTML = `<div class="linha"><span>Subtotal</span><span>${brl(sub)}</span></div>
      <div class="linha"><span>Entrega</span><span id="totFrete">Grátis</span></div>
      <div class="linha linha--total"><span>Total</span><strong id="totFinal">${brl(sub)}</strong></div>
      <button class="btn btn--zap btn--bloco" id="enviarPedido"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3z"/></svg> Enviar pedido pelo WhatsApp</button>`;
    f.addEventListener("change", atualizar);
    const tel = $("#fTel");
    tel.addEventListener("input", () => {
      let d = tel.value.replace(/\D/g, "").slice(0, 11);
      tel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    });
    atualizar();
    $("#enviarPedido").onclick = () => enviarPedido(f, sub);
  }

  function validar(f) {
    $$(".erro", f).forEach((e) => e.remove()); $$(".campo--erro", f).forEach((e) => e.classList.remove("campo--erro"));
    const erros = [];
    const req = (el, msg) => { if (!el.value.trim()) { erros.push(el); el.parentElement.classList.add("campo--erro"); el.insertAdjacentHTML("afterend", `<span class="erro">${msg}</span>`); } };
    req(f.nome, "Informe seu nome");
    if (f.tel.value.replace(/\D/g, "").length < 10) { erros.push(f.tel); f.tel.parentElement.classList.add("campo--erro"); f.tel.insertAdjacentHTML("afterend", '<span class="erro">Informe um telefone com DDD</span>'); }
    if (f.receb.value !== "retirada") {
      if (f.receb.value === "outro") req(f.bairro, "Informe o bairro");
      req(f.end, "Informe o endereço");
      req(f.ref, "Informe um ponto de referência");
    }
    if (erros.length) { erros[0].focus(); erros[0].scrollIntoView({ block: "center", behavior: "smooth" }); }
    return !erros.length;
  }

  function enviarPedido(f, sub) {
    if (!validar(f)) { toast("Preencha os campos destacados"); return; }
    const vends = CFG.vendedoras || [];
    const vend = vends[Number(f.vend ? f.vend.value : 0)] || vends[0];
    const gratis = CFG.entrega?.bairrosSemTaxa || ["Retiro"];
    const taxa = CFG.entrega?.taxaOutrosBairros;
    const r = f.receb.value;
    const fee = r === "outro" ? (taxa != null ? Number(taxa) : null) : 0;
    const total = round2(sub + (fee || 0));
    const agora = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const numero = `CSP${pad(agora.getDate())}${pad(agora.getMonth() + 1)}-${pad(agora.getHours())}${pad(agora.getMinutes())}${Math.floor(Math.random() * 90 + 10)}`;
    const dados = { nome: f.nome.value.trim(), tel: f.tel.value.trim(), receb: r, bairro: r === "retiro" ? gratis[0] : f.bairro.value.trim(), end: f.end.value.trim(), ref: f.ref.value.trim(), pag: f.pag.value, troco: f.troco.value.trim(), obs: f.obs.value.trim(), vend: f.vend ? f.vend.value : "0" };
    try { localStorage.setItem(CLIENTE, JSON.stringify({ ...dados, obs: "" })); } catch (_) {}

    const itens = carrinho.map((i) => {
      const p = MAPA.get(i.id); if (!p) return null;
      const op = p.opcoes.find((o) => o.nome === i.opcao);
      return { id: p.opEstoque && op ? op.cod : p.id, pid: p.id, consultar: p.status === "consultar" || !!(op && op.consultar), qtd: i.qtd, nome: p.nome, opcao: p.opcoes.length > 1 ? i.opcao : "", peso: p.peso, cod: op ? op.cod : p.id, unit: p.final, total: round2(p.final * i.qtd) };
    }).filter(Boolean);

    const receb = r === "retirada" ? "🏠 Retirada com a vendedora" : r === "retiro" ? `🚚 Entrega grátis no bairro do ${gratis[0]}` : `🚚 Entrega em ${dados.bairro} (${fee === null ? "taxa a combinar" : "taxa " + brl(fee)})`;
    const L = [];
    L.push(`🍫 *NOVO PEDIDO – ${CFG.nome}*`);
    L.push(`Pedido nº *${numero}*`);
    L.push("━━━━━━━━━━━━━━");
    itens.forEach((it) => {
      L.push(`*${it.qtd}x* ${it.nome}${it.opcao ? " – " + it.opcao : ""}${it.peso ? " (" + it.peso + ")" : ""}`);
      L.push(`      cód. ${it.cod} · ${brl(it.unit)} un. = *${brl(it.total)}*${it.consultar ? " _(a consultar)_" : ""}`);
    });
    if (itens.some((it) => it.consultar)) L.push("⚠ Itens marcados _(a consultar)_: por favor, confirme a disponibilidade.");
    L.push("━━━━━━━━━━━━━━");
    L.push(`Subtotal: ${brl(sub)}`);
    L.push(`Entrega: ${fee === null ? "a combinar" : fee === 0 ? "grátis" : brl(fee)}`);
    L.push(`*TOTAL: ${brl(total)}${fee === null ? " + entrega" : ""}*`);
    L.push("━━━━━━━━━━━━━━");
    L.push(`👤 *Cliente:* ${dados.nome}`);
    L.push(`📱 *Telefone:* ${dados.tel}`);
    L.push(`📦 *Recebimento:* ${receb}`);
    if (r !== "retirada") {
      L.push(`📍 *Endereço:* ${dados.end}${r === "outro" ? " – " + dados.bairro : " – " + gratis[0]}`);
      L.push(`🧭 *Referência:* ${dados.ref}`);
    }
    L.push(`💰 *Pagamento:* ${dados.pag}${/dinheiro/i.test(dados.pag) && dados.troco ? " (troco para R$ " + dados.troco + ")" : ""}`);
    if (dados.obs) L.push(`📝 *Obs.:* ${dados.obs}`);
    const msg = L.join("\n");
    const link = `https://wa.me/${vend.whatsapp}?text=${encodeURIComponent(msg)}`;

    // 1) abre o WhatsApp imediatamente (precisa ser no mesmo clique)
    const janela = window.open(link, "_blank");
    if (!janela) location.href = link;

    // 2) cópia por e-mail / planilha (em segundo plano)
    const pedido = { numero, data: agora.toLocaleString("pt-BR"), vendedora: vend.nome, ...dados, recebimento: receb, itens, subtotal: sub, entrega: fee, total, mensagem: msg };
    notificar(pedido);

    // baixa local imediata (a planilha é atualizada pelo script da Planilha Google)
    itens.forEach((it) => {
      const p = MAPA.get(it.pid || it.id); if (!p) return;
      const o = opDe(p, it.opcao);
      if (o) {
        const nunca = CFG.nuncaIndisponivel !== false;
        if (o.estoque !== null) { o.estoque = Math.max(0, o.estoque - it.qtd); if (!o.estoque) { if (nunca) { o.estoque = null; o.consultar = true; } else o.esgotado = true; } }
        if (p.estoque !== null) p.estoque = Math.max(0, p.estoque - it.qtd);
        if (p.opcoes.every((x) => x.esgotado)) p.status = "esgotado";
      } else if (p.estoque !== null) {
        p.estoque = Math.max(0, p.estoque - it.qtd);
        if (!p.estoque) { if (CFG.nuncaIndisponivel !== false) { p.status = "consultar"; p.estoque = null; } else p.status = "esgotado"; }
      }
    });
    ultimoPedido = { numero, link, total, fee, pag: dados.pag, vend: vend.nome };
    carrinho = []; salvar();
    etapa = "ok"; $("#toast").classList.remove("mostrar"); renderVitrine(); renderGaveta(); atualizarCarrinhoUI();
  }

  function notificar(p) {
    const opts = { method: "POST", keepalive: true };
    try {
      if (CFG.webhookPedidos) {
        fetch(CFG.webhookPedidos, { ...opts, mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) }).catch(() => {});
      } else if (CFG.emailPedidos) {
        const itensTxt = p.itens.map((i) => `${i.qtd}x ${i.nome}${i.opcao ? " – " + i.opcao : ""} (cód. ${i.cod}) = ${brl(i.total)}`).join("\n");
        fetch("https://formsubmit.co/ajax/" + encodeURIComponent(CFG.emailPedidos), {
          ...opts, headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `🍫 Novo pedido ${p.numero} – ${p.nome} – ${brl(p.total)}`, _template: "box", _captcha: "false",
            Pedido: p.numero, Data: p.data, "Enviado para": p.vendedora, Cliente: p.nome, Telefone: p.tel,
            Recebimento: p.recebimento, Endereço: p.receb === "retirada" ? "-" : `${p.end} – ${p.bairro}`, Referência: p.ref || "-",
            Pagamento: p.pag + (p.troco ? " (troco para " + p.troco + ")" : ""), Itens: itensTxt,
            Subtotal: brl(p.subtotal), Entrega: p.entrega === null ? "a combinar" : brl(p.entrega), Total: brl(p.total), Observações: p.obs || "-",
          }),
        }).catch(() => {});
      }
    } catch (_) {}
  }

  /* ---- Pix (BR Code) ---- */
  function crc16(s) {
    let crc = 0xffff;
    for (let i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }
  function pixPayload(valor, txid) {
    const P = CFG.pix || {};
    const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;
    const limpa = (s, n) => norm(s).toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, n) || "LOJA";
    let s = tlv("00", "01") + tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", P.chave.trim())) + tlv("52", "0000") + tlv("53", "986");
    if (valor) s += tlv("54", valor.toFixed(2));
    s += tlv("58", "BR") + tlv("59", limpa(P.nomeRecebedor || CFG.nome, 25)) + tlv("60", limpa(P.cidade || "POJUCA", 15));
    s += tlv("62", tlv("05", (txid || "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25)));
    s += "6304";
    return s + crc16(s);
  }
  function carregarQR() {
    return new Promise((ok, erro) => {
      if (window.qrcode) return ok();
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";
      s.onload = ok; s.onerror = erro; document.head.appendChild(s);
    });
  }

  function renderOk(corpo, rod) {
    const u = ultimoPedido; if (!u) { etapa = "carrinho"; return renderGaveta(); }
    $("#gavetaTitulo").textContent = "Pedido enviado";
    const temPix = /pix/i.test(u.pag) && CFG.pix && CFG.pix.chave;
    corpo.innerHTML = `<div class="ok">
      <div class="ok__icone">✓</div>
      <h3>Obrigada pelo pedido! 🍫</h3>
      <p>Seu pedido <b>${esc(u.numero)}</b> foi montado no WhatsApp da <b>${esc(u.vend)}</b>.<br>Confira se a mensagem foi <b>enviada</b>. Em seguida, ela confirma a disponibilidade e a entrega com você.</p>
      <a class="btn btn--zap btn--bloco" href="${esc(u.link)}" target="_blank" rel="noopener">Não abriu? Toque aqui para abrir o WhatsApp</a>
      ${temPix ? `<div class="pix"><b>Pague com Pix</b><div class="nota">${u.fee === null ? "Valor dos produtos (a entrega é combinada à parte)" : "Valor total do pedido"}: <b>${brl(u.total)}</b></div><div id="qrPix"></div><textarea readonly id="pixCola"></textarea><button class="btn btn--escuro btn--bloco" id="copiarPix">Copiar código Pix</button><p class="nota" style="margin-top:8px">Depois de pagar, envie o comprovante no WhatsApp.</p></div>` : ""}
    </div>`;
    rod.innerHTML = `<button class="btn btn--ouro btn--bloco" data-fechar-gaveta>Continuar comprando</button>`;
    if (temPix) {
      const code = pixPayload(u.total, u.numero);
      $("#pixCola").value = code;
      $("#copiarPix").onclick = async () => { try { await navigator.clipboard.writeText(code); toast("Código Pix copiado!"); } catch (_) { $("#pixCola").select(); } };
      carregarQR().then(() => {
        const qr = window.qrcode(0, "M"); qr.addData(code); qr.make();
        $("#qrPix").innerHTML = `<img alt="QR Code Pix" src="${qr.createDataURL(6, 8)}">`;
      }).catch(() => {});
    }
  }

  /* ---------------- Toast ---------------- */
  let tt;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("mostrar"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("mostrar"), 2200); }

  /* ---------------- Eventos ---------------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-add],[data-abrir],[data-mais],[data-menos],[data-remover],[data-avise],[data-filtro],[data-fechar],[data-fechar-gaveta]");
    if (!t) return;
    const d = t.dataset;
    if (d.add) { const p = MAPA.get(d.add); adicionar(d.add, 1, p?.opcoes[0]?.nome || ""); }
    else if (d.abrir) abrirProduto(d.abrir);
    else if (d.mais) mudarQtd(d.mais, 1);
    else if (d.menos) mudarQtd(d.menos, -1);
    else if (d.remover) mudarQtd(d.remover, -1e6);
    else if (d.avise) aviseMe(d.avise);
    else if (d.filtro) setFiltro(d.filtro);
    else if ("fechar" in d) fecharModal();
    else if ("fecharGaveta" in d) fecharGaveta();
  });
  $("#abrirCarrinho").onclick = () => abrirGaveta();
  $("#barraCarrinho").onclick = () => abrirGaveta();
  $("#voltarCarrinho").onclick = () => { etapa = "carrinho"; renderGaveta(); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!$("#modal").hidden) fecharModal(); else if (!$("#gaveta").hidden) fecharGaveta(); } });
  let tb;
  $("#busca").addEventListener("input", (e) => {
    clearTimeout(tb);
    tb = setTimeout(() => {
      busca = e.target.value.trim();
      if (busca) { $$("#chips .chip").forEach((c) => c.classList.remove("ativo")); } else renderChips();
      renderVitrine();
      const cat = $("#catalogo"); if (busca && cat.getBoundingClientRect().top > 120) cat.scrollIntoView({ behavior: "smooth" });
    }, 120);
  });
  $("#ordenar").addEventListener("change", (e) => { ordem = e.target.value; renderVitrine(); });
  // texto curto na busca em telas estreitas (evita palavra cortada)
  const phBusca = () => { const i = $("#busca"); i.placeholder = matchMedia("(max-width:560px)").matches ? "Buscar produto…" : "Buscar produto, código ou data: trufa, panettone, páscoa…"; };
  phBusca(); addEventListener("resize", phBusca);
  $("#chips").addEventListener("click", (e) => { if (e.target.closest(".chip--mais")) { chipsAbertos = !chipsAbertos; ajustarChips(); } });
  let tChips; addEventListener("resize", () => { clearTimeout(tChips); tChips = setTimeout(ajustarChips, 120); });
  $("#soDisp").addEventListener("click", () => { soDisp = !soDisp; renderChips(); renderVitrine(); });
  $$('a[href="#sec-natal"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); setFiltro(CAMPANHA); }));

  /* ---------------- Início ---------------- */
  function preencherLoja() {
    $$("[data-loja]").forEach((el) => { const v = CFG[el.dataset.loja]; if (v) el.textContent = v; });
    const zap = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';
    let html = (CFG.vendedoras || []).map((v) => `<a href="https://wa.me/${esc(v.whatsapp)}?text=${encodeURIComponent("Olá, " + v.nome + "! Vim pelo site da " + CFG.nome + " 🍫")}" target="_blank" rel="noopener">${zap} ${esc(v.nome)}</a>`).join("");
    if (CFG.instagram) html += `<a href="https://instagram.com/${esc(CFG.instagram)}" target="_blank" rel="noopener">📸 @${esc(CFG.instagram)}</a>`;
    $("#contatosRodape").innerHTML = html;
  }

  /* Capa: alterna as fotos a cada 5 segundos */
  function capa() {
    const fig = $("#heroFotos"); if (!fig) return;
    const imgs = $$("img", fig); if (imgs.length < 2) return;
    let i = 0, timer;
    const pontos = $("#heroPontos");
    pontos.innerHTML = imgs.map((_, k) => `<button type="button" aria-label="Foto ${k + 1}" class="${k ? "" : "ativo"}"></button>`).join("");
    const ir = (n) => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((im, k) => { im.classList.toggle("ativo", k === i); if (k === i) im.loading = "eager"; });
      $$("button", pontos).forEach((b, k) => b.classList.toggle("ativo", k === i));
      $("#heroLegenda").innerHTML = imgs[i].dataset.legenda || "";
    };
    const iniciarTimer = () => { clearInterval(timer); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => { if (!document.hidden) ir(i + 1); }, 5000); };
    $$("button", pontos).forEach((b, k) => (b.onclick = () => { ir(k); iniciarTimer(); }));
    setTimeout(() => imgs.forEach((im) => (im.loading = "eager")), 2500);
    iniciarTimer();
  }

  async function iniciar() {
    preencherLoja(); capa();
    await Promise.race([carregarConfigPlanilha(), new Promise((ok) => setTimeout(ok, 4000))]);
    try { await carregarProdutos(); }
    catch (err) {
      $("#vitrine").innerHTML = `<div class="vazio"><b>Não foi possível carregar os produtos</b>Verifique sua conexão e tente novamente.<br><br><button class="btn btn--escuro" onclick="location.reload()">Tentar de novo</button></div>`;
      console.error(err); return;
    }
    limparInvalidos(); renderChips(); renderVitrine(); atualizarCarrinhoUI();
    const m = location.hash.match(/^#p=(.+)$/);
    if (m) abrirProduto(decodeURIComponent(m[1]));
    // Atualização automática: confere a planilha a cada 2 minutos enquanto o site está aberto
    const ass = () => JSON.stringify(PRODUTOS.map((p) => [p.id, p.nome, p.final, p.status, p.estoque, [...p.dest], p.opcoes.map((o) => [o.nome, o.estoque, o.esgotado])]));
    let assinatura = ass();
    setInterval(async () => {
      if (document.hidden || !$("#modal").hidden) return;
      try {
        const antes = PRODUTOS;
        await carregarProdutos();
        const nova = ass();
        if (!PRODUTOS.length) { PRODUTOS = antes; antes.forEach((p) => MAPA.set(p.id, p)); return; }
        if (nova === assinatura) return;
        assinatura = nova;
        const y = scrollY;
        limparInvalidos(); renderChips(); renderVitrine(); atualizarCarrinhoUI(); scrollTo(0, y);
      } catch (_) {}
    }, 60000);
  }
  iniciar();
})();
