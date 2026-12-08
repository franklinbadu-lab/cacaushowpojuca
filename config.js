/* =====================================================================
   CONFIGURAÇÃO DA LOJA — Cacau Show Pojuca
   Edite somente os textos entre aspas. Não apague vírgulas nem chaves.
   ===================================================================== */
window.LOJA = {
  nome: "Cacau Show Pojuca",
  subtitulo: "Revendedora Autorizada",
  ciclo: "até 31/12",

  /* Campanha em destaque no início do site. Use uma destas:
     natal, anonovo, pascoa, diadamulher, diadasmaes, diadosnamorados, festajunina,
     diadospais, diadosavos, diadochocolate, diadascriancas, diadosprofessores,
     halloween, blackfriday */
  campanhaAtual: "natal",

  /* Valor somado ao preço da loja Cacau Show em CADA produto (R$):
     - preço da loja a partir de R$ 20,00  -> soma R$ 3,00 (acrescimo)
     - preço da loja abaixo de R$ 20,00    -> soma R$ 2,00 (acrescimoMenor)
     Para um produto específico, preencha a coluna "acrescimo" na planilha. */
  acrescimo: 3.00,
  acrescimoMenor: 2.00,
  valorLimite: 20.00,

  /* Tabela de produtos:
     - Deixe vazio ("") para usar a planilha produtos.xlsx que está junto do site
       (se ela não existir, o site usa produtos.csv).
     - Ou cole aqui o link da Planilha Google publicada como CSV
       (Arquivo > Compartilhar > Publicar na Web > CSV). Assim, basta editar a
       planilha que o site atualiza sozinho, sem publicar de novo. */
  planilhaUrl: "",

  /* Vendedoras que recebem o pedido no WhatsApp (DDI 55 + DDD + número, só dígitos) */
  vendedoras: [
    { nome: "Taise", whatsapp: "5571996342508" },
    { nome: "Jade", whatsapp: "5571999537602" }
  ],

  /* Cópia de cada pedido por e-mail (via FormSubmit — veja o LEIA-ME para ativar) */
  emailPedidos: "taisesnts@gmail.com",

  /* Opcional: link do Google Apps Script que grava os pedidos numa planilha
     e envia o e-mail (veja google-apps-script.gs). Se preenchido, substitui o FormSubmit. */
  webhookPedidos: "",

  instagram: "", // ex.: "cacaushowpojuca" (sem @)

  /* Pix: preencha a chave para mostrar o QR Code e o "copia e cola" no final do pedido */
  pix: {
    chave: "",
    nomeRecebedor: "",      // até 25 letras, sem acento. Ex.: "TAISE SANTOS"
    cidade: "POJUCA"
  },

  pagamentos: ["Pix", "Cartão de crédito/débito", "Dinheiro"],

  entrega: {
    bairrosSemTaxa: ["Retiro"],
    taxaOutrosBairros: null,   // número (ex.: 5.00) ou null para "a combinar"
    textoTaxa: "Taxa de entrega combinada pelo WhatsApp conforme o bairro."
  },

  retirada: {
    texto: "Retire com a vendedora — o endereço e horário são combinados pelo WhatsApp."
  }
};
