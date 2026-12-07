/**
 * OPCIONAL — Registro de pedidos numa Planilha Google + e-mail automático.
 *
 * Como usar (uma vez só, leva uns 5 minutos):
 * 1. Crie uma Planilha Google nova, chamada "Pedidos Cacau Show Pojuca".
 * 2. Menu Extensões > Apps Script. Apague o que estiver lá e cole TODO este arquivo.
 * 3. Clique em Implantar > Nova implantação > tipo "App da Web".
 *      Executar como: Eu  |  Quem pode acessar: Qualquer pessoa
 * 4. Autorize com sua conta Google e copie o "URL do app da Web".
 * 5. Cole esse URL no arquivo config.js, em  webhookPedidos: "COLE_AQUI"
 *
 * A partir daí, cada pedido vira uma linha na aba "Pedidos" e um e-mail
 * é enviado para os endereços abaixo.
 */
const EMAILS = ["taisesnts@gmail.com"]; // adicione mais e-mails separados por vírgula

function doPost(e) {
  const p = JSON.parse(e.postData.contents);
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  let aba = planilha.getSheetByName("Pedidos");
  if (!aba) {
    aba = planilha.insertSheet("Pedidos");
    aba.appendRow(["Data", "Pedido", "Vendedora", "Cliente", "Telefone", "Recebimento", "Endereço", "Referência",
                   "Pagamento", "Troco", "Itens", "Subtotal", "Entrega", "Total", "Observações", "Status"]);
    aba.setFrozenRows(1);
  }
  const itens = (p.itens || []).map(i => `${i.qtd}x ${i.nome}${i.opcao ? " – " + i.opcao : ""} (cód. ${i.cod})`).join("\n");
  aba.appendRow([p.data, p.numero, p.vendedora, p.nome, p.tel, p.recebimento,
                 p.receb === "retirada" ? "-" : `${p.end} – ${p.bairro}`, p.ref || "-",
                 p.pag, p.troco || "", itens, p.subtotal, p.entrega === null ? "a combinar" : p.entrega,
                 p.total, p.obs || "", "Novo"]);

  MailApp.sendEmail({
    to: EMAILS.join(","),
    subject: `🍫 Novo pedido ${p.numero} – ${p.nome} – R$ ${Number(p.total).toFixed(2).replace(".", ",")}`,
    body: p.mensagem.replace(/\*/g, "")
  });
  return ContentService.createTextOutput("ok");
}
