# 🍫 Loja Cacau Show Pojuca: guia rápido

Site de vendas em que o cliente escolhe os produtos, monta o carrinho e envia o pedido pronto no WhatsApp da **Taise** ou da **Jade**. Uma cópia do pedido também chega por e-mail.

## O que tem na pasta

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página da loja (não precisa mexer) |
| `produtos.xlsx` | Cópia reserva da planilha de produtos (o site usa a **Planilha Google**, veja o passo 3) |
| `produtos.csv` | Cópia reserva da tabela (o site só usa se o `produtos.xlsx` faltar) |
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
2. Clique no arquivo a trocar, por exemplo `produtos.xlsx`.
3. Use **Add file → Upload files** e arraste a versão nova, com o mesmo nome. Fotos vão dentro da pasta `fotos`.
4. Clique em **Commit changes**.

Em 1 ou 2 minutos o site estará atualizado. Se ainda aparecer a versão antiga, recarregue a página no celular.

## 2) Ativar o e-mail de pedidos (uma vez só)

No **primeiro pedido** feito no site, o serviço FormSubmit envia um e-mail de **ativação** para `taisesnts@gmail.com`. Abra e clique em **Activate Form**. A partir daí, todo pedido chega também por e-mail. Se não encontrar a mensagem, procure no Spam.

*Opcional, para guardar os pedidos numa planilha:* siga as instruções no topo do arquivo `google-apps-script.gs`.

## 3) Atualizar preços e produtos (o site atualiza sozinho)

A tabela de produtos fica numa **Planilha Google**: **Cópia de Produtos - Cacau Show Pojuca (site)**, no Google Drive da conta franbadu1983@gmail.com. É **essa** planilha que o site lê.

**Link:** https://docs.google.com/spreadsheets/d/1o5tJoCIBwXP0cfJoC9f055Sp8AhG0XGT3pfXLP25nyM/edit

**Toda alteração salva na planilha aparece no site sozinha**, sem enviar nada ao GitHub:
- quem abrir o site vê a versão nova na hora;
- quem já está com o site aberto vê a mudança em até 2 minutos.

O Google salva sozinho, e dá para editar pelo celular (app Planilhas Google) ou pelo computador.

1. Abra a planilha (aba **Produtos**).
2. Atualize a coluna **preco_tabela** com o preço da loja. Exemplo: `42,49`. O site soma o acréscimo.
3. Em **status** e **destaque**, clique na célula e escolha na **lista**.
4. Produto novo: escreva numa linha vazia no fim. Produto que saiu: marque **Indisponível** ou apague a linha.

Os preços do site = **preço da loja Cacau Show + acréscimo**: **R$ 3,00** para produtos de **R$ 20,00 ou mais** e **R$ 2,00** para os **abaixo de R$ 20,00**. Para mudar, altere `acrescimo`, `acrescimoMenor` e `valorLimite` no `config.js`.

**Cuidados:**
- Não mude o nome das colunas da linha 1 nem o nome da aba **Produtos**.
- Deixe o compartilhamento como **"Qualquer pessoa com o link: Leitor"**, para o site conseguir ler. Para outra pessoa editar (Taise ou Jade), clique em **Compartilhar** e convide pelo e-mail como **Editor**.
- Se a planilha ficar fora do ar, o site usa sozinho a cópia reserva `produtos.xlsx` que está no GitHub. De vez em quando, vale baixar a planilha (*Arquivo → Fazer download → Excel*) e enviar como `produtos.xlsx` para o GitHub, para manter a reserva em dia.

> ⚠ **Não use o Filtro comum (funil) na aba Produtos.** O site só enxerga as linhas visíveis: produto escondido pelo filtro some do site. Para procurar, use **Dados → Visualizações de filtro → Criar nova** ou **Ctrl+F**. Para tirar um produto do site, mude o status para **Indisponível**.

### Colunas da planilha

| Coluna | O que colocar |
|---|---|
| `codigo` | Código Cacau Show (também é o nome da foto) |
| `produto`, `categoria`, `peso`, `descricao` | Textos mostrados no site (categoria tem lista suspensa) |
| `preco_tabela` | Preço da loja Cacau Show (o site soma o acréscimo) |
| `preco_promocional` | Opcional: preço da loja em promoção. Aparece riscado ("de/por"), com o selo de % e na seção **Ofertas** |
| `acrescimo` | Opcional: acréscimo diferente para este produto (ex.: `1,00`). Vazio = regra automática (R$ 3,00 ou R$ 2,00) |
| `status` | Lista: **Disponível**, **A consultar** ou **Indisponível** |
| `destaque` e `destaque_2` | Lista de datas comemorativas: Natal, Ano Novo, Dia da Mulher, Páscoa, Dia das Mães, Dia dos Namorados, Festa Junina, Dia do Chocolate, Dia dos Avós, Dia dos Pais, Dia das Crianças, Dia dos Professores, Halloween, Black Friday, além de Lançamento e Mais vendido. Use as duas colunas se o produto servir para duas datas |
| `opcoes` | Cores ou modelos. Ex.: `Vermelho=1004300\|Dourado=1004299` |
| `foto` | Opcional: outro nome de arquivo ou link de imagem |
| `aviso` | `+18` para produtos com álcool |

## 4) Status: Disponível, A consultar ou Indisponível

- **Disponível**: o cliente compra normalmente.
- **A consultar**: o produto aparece com o selo amarelo **A CONSULTAR**. O cliente pode colocar no pedido, e a mensagem do WhatsApp chega com o item marcado *(a consultar)* para você confirmar.
- **Indisponível**: o produto continua no site com a faixa **INDISPONÍVEL** e o botão **"Avise-me"**, que manda uma mensagem no WhatsApp da Taise pedindo aviso quando chegar.

### Botão "Só disponíveis"

Ao lado das categorias, o cliente pode marcar **Só disponíveis**. O site passa a mostrar só os produtos com estoque, prontos para entrega, e esconde os "A consultar" e os "Indisponível". O número no botão é quantos produtos estão disponíveis agora. Categorias sem nenhum produto disponível somem enquanto o botão está marcado. Clicando de novo, volta a mostrar tudo.

As categorias aparecem sempre inteiras, em até duas linhas. As que não cabem ficam no botão **"+ N categorias"**, que abre a lista completa.

### Datas comemorativas

Cada data marcada em **destaque** vira um botão de filtro e uma seção no site, e também entra na busca (quem digitar "páscoa" acha os produtos de Páscoa). A data que aparece em primeiro lugar, no início do site, é `campanhaAtual` no `config.js`. Hoje está `"natal"`. Depois do Natal, troque por `"anonovo"`, `"pascoa"`, `"diadasmaes"` etc.

## 4.1) Estoque com baixa automática

Na planilha, a coluna **estoque** tem a quantidade de cada produto que está com vocês.

- **Cada pedido enviado pelo site baixa a quantidade sozinho.** Quando chega a **0**, o site mostra o produto como **INDISPONÍVEL** automaticamente.
- O cliente não consegue pedir mais do que existe: o site avisa "Temos só X unidades".
- Com até 3 unidades, o site mostra "Últimas X unidades"; acima disso, "Pronta entrega · X em estoque".
- **Chegou mercadoria:** some a quantidade nova na coluna estoque.
- **Pedido cancelado:** devolva a quantidade na coluna estoque.
- **Estoque vazio** (célula em branco): o produto não tem controle de estoque e vale o que estiver em **status**. Hoje, os produtos fora da lista de estoque estão como **A consultar**.

### Instalar a baixa automática (uma vez só, uns 5 minutos)

1. Abra a Planilha Google dos produtos → menu **Extensões → Apps Script**.
2. Apague o que estiver lá, cole **todo** o código do documento **"Script de estoque - copiar e colar"** (no seu Google Drive; é o mesmo arquivo `google-apps-script.gs`) e clique em **Salvar** (ícone de disquete).
3. Clique em **Implantar → Nova implantação** → na engrenagem, escolha **App da Web**.
   - *Executar como:* **Eu**
   - *Quem pode acessar:* **Qualquer pessoa**
4. Clique em **Implantar** e autorize com sua conta Google. Se aparecer "O Google não verificou este app", clique em **Avançado → Acessar (não seguro)**. O script é seu e só mexe nesta planilha.
5. Copie o **URL do app da Web** (termina em `/exec`). Abra esse link no navegador: deve aparecer **"Funcionando ✓"**.
6. Na planilha, abra a aba **Config** e cole esse link na célula **B2** (ao lado de `webhookPedidos`). Pronto: não precisa mexer no site nem no GitHub.

Depois disso, cada pedido também fica registrado na aba **Pedidos** (com a baixa feita) e chega por e-mail.

### Trocar de planilha no futuro

O site lê a planilha cujo link está no arquivo `config.js` (`planilhaUrl`). Para trocar sem mexer no site, cole o link da planilha nova na célula **B3** (`planilhaUrl`) da aba **Config** da planilha atual. A planilha nova precisa estar em **Compartilhar → "Qualquer pessoa com o link" → Leitor**, e o link do script dela vai na **B2** da aba Config dela.

### Produto com cores e estoque por cor (ex.: Caneca Ursinhos Carinhosos)

Na linha principal, a coluna **opcoes** liga cada cor a uma linha: `Amarela=EST-CANECA|Azul=EST-CANECA-AZUL|Rosa=EST-CANECA-ROSA`. Cada cor tem a sua linha com a sua quantidade na coluna **estoque**. As linhas das outras cores **não aparecem sozinhas** no site: viram opções da caneca.
- Cor com estoque **0**: aparece riscada como **indisponível** e não pode ser escolhida.
- Chegou caneca Azul: ponha a quantidade na linha **EST-CANECA-AZUL** (status **Disponível**).
- Cada pedido baixa o estoque da cor escolhida.

## 5) Fotos

Veja `fotos/COMO-COLOCAR-AS-FOTOS.txt`. Resumo: salve a imagem com o **código do produto** como nome (`1002633.jpg`), de preferência quadrada e com fundo claro. Enquanto não houver foto, o site mostra uma ilustração elegante.

## 6) Pix

No `config.js`, preencha `chave` e `nomeRecebedor` no bloco `pix`. Depois do pedido, o cliente que escolher Pix vê o **QR Code** e o **copia e cola** com o valor exato.

## 7) Taxa de entrega

Hoje: **entrega grátis no bairro do Retiro**, outros bairros **"a combinar"**. Para cobrar um valor fixo, no `config.js` troque `taxaOutrosBairros: null` por, por exemplo, `taxaOutrosBairros: 5.00`.

---

## Testar no computador

Abrir o `index.html` com dois cliques **não funciona**, porque o navegador bloqueia a leitura da tabela. Teste sempre pelo link publicado.

---

## 8) Endereço do site sem "franklinbadu-lab"

O GitHub sempre põe o nome da conta no endereço. Para o site ficar **https://cacaushowpojuca.github.io/**, crie uma organização gratuita com o nome da loja e passe o site para ela:

1. No GitHub, clique no **+** (canto de cima) → **New organization** → plano **Free**. Nome: `cacaushowpojuca` (se estiver ocupado, use outro, por exemplo `lojacacaushowpojuca`).
2. Abra o repositório **franklinbadu-lab/cacaushowpojuca** → **Settings** → no fim da página, **Transfer** (*Transfer ownership*) → escolha a organização nova → confirme.
3. Já na organização, abra o repositório → **Settings** → em **Repository name**, escreva `cacaushowpojuca.github.io` (o nome da organização + `.github.io`) → **Rename**.
4. Ainda em **Settings**, no fim da página, verifique se o repositório está **Public** (*Change visibility → Make public*).
5. **Settings → Pages** → *Source*: **Deploy from a branch** → branch **main**, pasta **/(root)** → **Save**.
6. Em 2 minutos o site abre em **https://cacaushowpojuca.github.io/** (ou no nome que você escolheu).
7. No `index.html`, troque o endereço da linha `og:image` pelo novo (exemplo: `https://cacaushowpojuca.github.io/assets/og-image.jpg`), para a foto aparecer quando o link for compartilhado no WhatsApp.

**Outra opção (paga, cerca de R$ 40 por ano):** registrar um domínio próprio, como `cacaushowpojuca.com.br`, no registro.br e informar em **Settings → Pages → Custom domain**.

