# 🍫 Loja Cacau Show Pojuca: guia rápido

Site de vendas em que o cliente escolhe os produtos, monta o carrinho e envia o pedido pronto no WhatsApp da **Taise** ou da **Jade**. Uma cópia do pedido também chega por e-mail.

## O que tem na pasta

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página da loja (não precisa mexer) |
| `produtos.csv` | **Tabela de produtos e preços.** É o único arquivo que você atualiza a cada ciclo |
| `config.js` | Nome da loja, WhatsApps, e-mail, chave Pix, acréscimo nos preços e entrega |
| `fotos/` | Fotos dos produtos, com o **código** como nome do arquivo (ex.: `1003189.jpg`) |
| `assets/` | Visual do site (cores, ícones, imagem de prévia do link) |
| `google-apps-script.gs` | Opcional: grava cada pedido numa Planilha Google |

---

## 1) Onde o site está publicado

O site fica no **GitHub Pages**, que é gratuito:

**https://franklinbadu-lab.github.io/cacaushowpojuca/**

Os arquivos ficam no repositório `franklinbadu-lab/cacaushowpojuca`, no GitHub.

**Para publicar uma atualização** (nova tabela ou fotos novas):

1. Entre em github.com/franklinbadu-lab/cacaushowpojuca.
2. Clique no arquivo a trocar, por exemplo `produtos.csv`.
3. Use **Add file → Upload files** e arraste a versão nova, com o mesmo nome. Fotos vão dentro da pasta `fotos`.
4. Clique em **Commit changes**.

Em 1 ou 2 minutos o site estará atualizado. Se ainda aparecer a versão antiga, recarregue a página no celular.

## 2) Ativar o e-mail de pedidos (uma vez só)

No **primeiro pedido** feito no site, o serviço FormSubmit envia um e-mail de **ativação** para `taisesnts@gmail.com`. Abra e clique em **Activate Form**. A partir daí, todo pedido chega também por e-mail. Se não encontrar a mensagem, procure no Spam.

*Opcional, para guardar os pedidos numa planilha:* siga as instruções no topo do arquivo `google-apps-script.gs`.

## 3) Atualizar preços a cada novo ciclo

Os preços do site = **preço da loja Cacau Show + acréscimo**. O acréscimo é **R$ 3,00** para produtos de **R$ 20,00 ou mais** e **R$ 2,00** para os **abaixo de R$ 20,00**. A soma é automática, então você só digita o preço da loja. Para mudar esses valores, altere `acrescimo`, `acrescimoMenor` e `valorLimite` no `config.js`.

1. Abra o `produtos.csv` no **Excel** ou no **Google Planilhas** (separador: ponto e vírgula).
2. Atualize a coluna **preco_tabela** com a nova tabela. Exemplo: `42,49`.
3. Produto novo: acrescente uma linha. Produto que saiu: apague a linha ou escreva `oculto` em **status**.
4. Salve como **CSV (separado por ponto e vírgula)** com o mesmo nome e envie para o GitHub (passo 1).

**Atualizar sem publicar de novo:** importe o `produtos.csv` numa Planilha Google, vá em *Arquivo → Compartilhar → Publicar na Web → formato CSV*, copie o link e cole em `planilhaUrl` no `config.js`. Publique uma última vez. Depois disso, **qualquer mudança na planilha aparece no site sozinha**, inclusive pelo celular.

### Colunas da planilha

| Coluna | O que colocar |
|---|---|
| `codigo` | Código Cacau Show (também é o nome da foto) |
| `produto`, `categoria`, `peso`, `descricao` | Textos mostrados no site |
| `preco_tabela` | Preço da loja Cacau Show (o site soma o acréscimo) |
| `preco_promocional` | Opcional: preço de tabela em promoção. Aparece riscado ("de/por"), com o selo de % e na seção **Ofertas** |
| `acrescimo` | Opcional: acréscimo diferente para este produto (ex.: `1,00`). Vazio = regra automática (R$ 3,00 ou R$ 2,00) |
| `status` | `disponivel`, `esgotado`, `ultimas` (últimas unidades) ou `oculto` |
| `destaque` | `natal`, `lancamento`, `maisvendido`, separados por vírgula |
| `opcoes` | Cores ou modelos. Ex.: `Vermelho=1004300\|Dourado=1004299` |
| `foto` | Opcional: outro nome de arquivo ou link de imagem |
| `aviso` | `+18` para produtos com álcool |

## 4) Disponível ou esgotado

Na coluna **status**, escreva `esgotado`. O produto continua no site com a faixa **ESGOTADO** e o botão **"Avise-me"**, que manda uma mensagem no WhatsApp da Taise pedindo aviso quando chegar. Quando repor, volte para `disponivel`.

## 5) Fotos

Veja `fotos/COMO-COLOCAR-AS-FOTOS.txt`. Resumo: salve a imagem com o **código do produto** como nome (`1002633.jpg`), de preferência quadrada e com fundo claro. Enquanto não houver foto, o site mostra uma ilustração elegante.

## 6) Pix

No `config.js`, preencha `chave` e `nomeRecebedor` no bloco `pix`. Depois do pedido, o cliente que escolher Pix vê o **QR Code** e o **copia e cola** com o valor exato.

## 7) Taxa de entrega

Hoje: **Retiro grátis**, outros bairros **"a combinar"**. Para cobrar um valor fixo, no `config.js` troque `taxaOutrosBairros: null` por, por exemplo, `taxaOutrosBairros: 5.00`.

---

## Testar no computador

Abrir o `index.html` com dois cliques **não funciona**, porque o navegador bloqueia a leitura da tabela. Teste sempre pelo link publicado.
