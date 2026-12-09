/**
 * Cacau Show Pojuca — BAIXA AUTOMÁTICA DE ESTOQUE + registro de pedidos + e-mail
 *
 * Instale UMA VEZ, dentro da Planilha Google "Produtos - Cacau Show Pojuca (site)":
 * 1. Abra a planilha > menu Extensões > Apps Script.
 * 2. Apague tudo o que estiver lá e cole TODO este arquivo. Clique em Salvar (ícone de disquete).
 * 3. Clique em Implantar > Nova implantação > engrenagem > "App da Web".
 *      Executar como: Eu   |   Quem pode acessar: Qualquer pessoa
 * 4. Clique em Implantar, autorize com sua conta Google
 *    (se aparecer "O Google não verificou este app": Avançado > Acessar ... (não seguro)).
 * 5. Copie o "URL do app da Web" (termina em /exec) e cole na aba "Config" da
 *    planilha, na célula B2 (ao lado de webhookPedidos). Pronto: o site passa a
 *    baixar o estoque sozinho a cada pedido.
 *
 * O que acontece em cada pedido enviado pelo site:
 *  - a coluna "estoque" da aba Produtos diminui a quantidade comprada;
 *  - quando chega a 0, o site mostra o produto como INDISPONÍVEL sozinho;
 *  - o pedido é registrado na aba "Pedidos" (criada automaticamente);
 *  - um e-mail com o pedido é enviado para o(s) endereço(s) da aba Config, célula B4
 *    (emailPedidos; vários separados por vírgula). Para trocar o e-mail, mude só a B4.
 * Pedido cancelado? Some a quantidade de volta na coluna estoque.
 */
const EMAILS_PADRAO = ["fran_badu@hotmail.com"]; // usado só se a célula B4 da aba Config estiver vazia

// Lê o(s) e-mail(s) da aba Config (linha com "emailPedidos" na coluna A).
function emailsDestino(planilha) {
  try {
    const cfg = planilha.getSheetByName("Config");
    if (cfg) {
      const linhas = cfg.getDataRange().getValues();
      for (const l of linhas) {
        if (String(l[0]).trim().toLowerCase() === "emailpedidos") {
          const lista = String(l[1] || "").split(/[,;\s]+/).filter((x) => /@/.test(x));
          if (lista.length) return lista;
        }
      }
    }
  } catch (err) {}
  return EMAILS_PADRAO;
}
const ABA_PRODUTOS = "Produtos";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // evita dois pedidos ao mesmo tempo baixarem errado
  try {
    const p = JSON.parse(e.postData.contents);
    if (!p || !p.numero || !Array.isArray(p.itens)) return ContentService.createTextOutput("ignorado");
    const planilha = SpreadsheetApp.getActiveSpreadsheet();

    // 1) Pedido repetido? (o mesmo número não baixa duas vezes)
    let aba = planilha.getSheetByName("Pedidos");
    if (!aba) {
      aba = planilha.insertSheet("Pedidos");
      aba.appendRow(["Data", "Pedido", "Vendedora", "Cliente", "Telefone", "Recebimento", "Endereço", "Referência",
                     "Pagamento", "Troco", "Itens", "Subtotal", "Entrega", "Total", "Observações", "Baixa no estoque", "Status"]);
      aba.setFrozenRows(1);
      aba.getRange("1:1").setFontWeight("bold");
    }
    const numeros = aba.getLastRow() > 1 ? aba.getRange(2, 2, aba.getLastRow() - 1, 1).getValues().flat().map(String) : [];
    if (numeros.indexOf(String(p.numero)) >= 0) return ContentService.createTextOutput("repetido");

    // 2) Baixa no estoque
    const prod = planilha.getSheetByName(ABA_PRODUTOS);
    const dados = prod.getDataRange().getValues();
    const cab = dados[0].map(h => String(h).trim().toLowerCase());
    const cCod = cab.indexOf("codigo"), cEst = cab.indexOf("estoque");
    const baixas = [];
    if (cCod >= 0 && cEst >= 0) {
      (p.itens || []).forEach(it => {
        const qtd = Math.max(0, Math.min(99, Math.floor(Number(it.qtd) || 0)));
        const id = String(it.id || it.cod).trim();
        for (let r = 1; r < dados.length; r++) {
          if (String(dados[r][cCod]).trim() !== id) continue;
          const atual = dados[r][cEst];
          if (atual === "" || atual === null || isNaN(Number(atual))) { baixas.push(`${it.nome}: sem controle`); break; }
          const novo = Number(atual) - qtd;
          prod.getRange(r + 1, cEst + 1).setValue(Math.max(0, novo));
          dados[r][cEst] = Math.max(0, novo);
          baixas.push(`${it.nome}: ${atual} → ${Math.max(0, novo)}${novo < 0 ? " (FALTOU " + (-novo) + ")" : ""}`);
          break;
        }
      });
    }

    // 3) Registro do pedido
    const itens = p.itens.map(i => `${i.qtd}x ${i.nome}${i.opcao ? " – " + i.opcao : ""} (cód. ${i.cod})`).join("\n");
    aba.appendRow([p.data, p.numero, p.vendedora, p.nome, p.tel, p.recebimento,
                   p.receb === "retirada" ? "-" : `${p.end} – ${p.bairro}`, p.ref || "-",
                   p.pag, p.troco || "", itens, p.subtotal, p.entrega === null ? "a combinar" : p.entrega,
                   p.total, p.obs || "", baixas.join("\n"), "Novo"]);

    // 4) E-mail
    try {
      MailApp.sendEmail({
        to: emailsDestino(planilha).join(","),
        subject: `🍫 Novo pedido ${p.numero} – ${p.nome} – R$ ${Number(p.total).toFixed(2).replace(".", ",")}`,
        body: String(p.mensagem || itens).replace(/\*/g, "") + (baixas.length ? "\n\nEstoque:\n" + baixas.join("\n") : "")
      });
    } catch (err) { /* sem e-mail, mas a baixa e o registro já foram feitos */ }

    return ContentService.createTextOutput("ok");
  } finally {
    lock.releaseLock();
  }
}

// Abra o URL /exec no navegador: se aparecer "Funcionando", está instalado.
function doGet() {
  return ContentService.createTextOutput("Funcionando ✓ Cacau Show Pojuca");
}
