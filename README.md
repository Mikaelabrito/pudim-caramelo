# Pudim & Caramelo

Página de pedidos e painel de controle do Pudim & Caramelo, em **pudimcaramelo.com.br**.

- **`/`**: página de pedidos. O pedido vai direto para o banco de dados e chega um e-mail de aviso.
- **`/painel`**: painel com senha, com pedidos, produção, gastos, relatórios, metas, ajustes e as mensagens prontas de WhatsApp.

Roda no **Vercel** (grátis), com **MongoDB Atlas** (grátis) e e-mail pelo **Resend** (grátis).

## Estrutura

```
public/index.html          página de pedidos
public/painel/index.html   painel
api/publico.js             GET: dados da página · POST: cria pedido (preço calculado aqui)
api/login.js               entrar / sair do painel
api/admin.js               pedidos, gastos e ajustes (só logado)
lib/padrao.js              produtos, dias e textos iniciais
scripts/testar.js          testes (npm test)
```

Produtos, preços, dias de entrega, prazos, capacidade, metas, Pix e o aviso do topo são editados no painel, em **Ajustes**. Não é preciso mexer no código para isso.

## Colocar no ar

### 1. MongoDB Atlas
1. Crie uma conta em mongodb.com/atlas e um cluster **M0 (Free)**. A região São Paulo, se houver, é a mais próxima.
2. Em **Database Access**, crie um usuário com senha.
3. Em **Network Access**, adicione `0.0.0.0/0`. O Vercel não tem IP fixo; o acesso continua protegido pelo usuário e senha.
4. Em **Connect → Drivers**, copie a *connection string* (`mongodb+srv://...`) e troque `<password>` pela senha do usuário.

### 2. Resend (e-mail de aviso)
1. Crie a conta em resend.com **com o e-mail que vai receber os avisos** (pudimeecaramelo@gmail.com).
2. Em **API Keys**, crie uma chave.

Sem domínio verificado no Resend, o remetente `onboarding@resend.dev` só consegue mandar e-mail para o dono da conta, que é exatamente o caso aqui.

### 3. Vercel
1. Em vercel.com, faça **Add New → Project** e importe este repositório. Não precisa mudar nada na configuração de build.
2. Em **Environment Variables**, cadastre:

| Nome | Valor |
|---|---|
| `MONGODB_URI` | a connection string do Atlas |
| `PAINEL_SENHA` | a senha para entrar no painel |
| `SESSION_SECRET` | um texto aleatório comprido (32+ caracteres) |
| `RESEND_API_KEY` | a chave do Resend |
| `EMAIL_AVISO` | pudimeecaramelo@gmail.com |

3. Clique em **Deploy** e teste no endereço `.vercel.app`: faça um pedido e entre no `/painel`.

### 4. Domínio
1. No Vercel: **Settings → Domains → Add**, digite `pudimcaramelo.com.br` e também `www.pudimcaramelo.com.br`.
2. No registro.br, em **Configurar endereçamento → modo avançado**, troque as entradas que hoje apontam para o Netlify pelas que o Vercel mostrar (um registro **A** para o domínio e um **CNAME** para o `www`).

## Testes

```
npm install
npm test
```
