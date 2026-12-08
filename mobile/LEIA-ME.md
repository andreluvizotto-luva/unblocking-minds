# App do +Unblocking nas lojas (Capacitor)

Casca nativa que abre https://www.maisunblocking.com.br. O site continua sendo
o app: cada deploy na `main` aparece no app sem nova versão nas lojas. Só
mudanças **nesta pasta** (ícone, permissões, plugins, versão do Capacitor)
exigem gerar e enviar uma versão nova.

- Identificador: `br.com.maisunblocking.app` (Android e iOS). Não muda depois de publicado.
- Capacitor 9 · Android mínimo 8.0 (API 26), alvo API 37 · iOS mínimo 16.
- Node 24 ou mais novo (exigência do Capacitor 9).

## O que o app faz de nativo

| Recurso | Onde |
|---|---|
| Lembrete diário (notificação local, sem servidor) | `src/components/LembreteDiario.tsx` (Perfil, só no app) |
| Tela "sem conexão" embarcada | `www/index.html` |
| Links do e-mail abrem no app (Universal/App Links) | `src/components/PonteApp.tsx` + `.well-known` no site |
| Microfone com permissão do sistema | `Info.plist` / `AndroidManifest.xml` |
| Ícone e splash próprios | `recursos/` → `npm run icones` |

## Regras de loja que o site cumpre quando aberto no app

O app se identifica pelo User-Agent (`MaisUnblockingApp`, ver
`src/lib/app-nativo.ts`). Nesse caso o site:

- esconde o checkout da InfinitePay, o cartão presente (compra e resgate) e a
  mensalidade, e o servidor recusa essas APIs (`src/proxy.ts`). Motivo: Apple
  3.1.1 e Google Play exigem a cobrança da loja para bens digitais vendidos no app;
- "Minha assinatura" vende os planos pela loja: **Apple no iPhone, Google Play no Android** (abaixo);
- mostra "Excluir minha conta" no Perfil (Apple 5.1.1(v) e Google Play).

## Compra pela Apple (iPhone)

- Plugin nativo próprio, sem dependência de terceiros: `CompraApplePlugin` em
  `ios/App/App/CapacitorView.swift` (StoreKit 2). Ponte JS em
  `src/lib/compra-apple.ts`, tela em `src/components/AssinaturaApple.tsx`.
- O servidor (`/api/billing/apple`, `src/lib/apple-iap.ts`) confere a
  assinatura da Apple no JWS (cadeia até a raiz Apple Root CA G3), o bundle, o
  produto e o dono (`appAccountToken` = id do aluno), e soma os dias por
  `apply_payment`, como a InfinitePay. A mesma transação nunca soma duas vezes.
- Compras de teste (Sandbox/TestFlight) liberam acesso, porque é assim que a
  Apple revisa. Para recusar: `APPLE_IAP_SANDBOX=off` na Vercel.
- Reembolso feito pela Apple **não** tira os dias automaticamente (ainda não
  há App Store Server Notifications). Se acontecer, ajuste o acesso pelo admin.

Produtos a criar no App Store Connect (tipo **Assinatura não renovável**):

| ID do produto | Dias |
|---|---|
| `br.com.maisunblocking.app.mensal` | 30 |
| `br.com.maisunblocking.app.trimestral` | 90 |
| `br.com.maisunblocking.app.semestral` | 180 |

O nome e o preço que aparecem no app vêm de lá. Os IDs não podem mudar sem
mudar também `src/lib/apple-iap.ts` e `src/lib/compra-apple.ts`.

## Compra pela Google Play (Android)

- Plugin nativo próprio: `CompraGooglePlugin.java` (Play Billing Library 9.1.0),
  registrado em `MainActivity.java`. Ponte JS em `src/lib/compra-google.ts`;
  a tela é a mesma (`AssinaturaNaLoja.tsx`, via `src/lib/compra-loja.ts`).
- O servidor (`/api/billing/google`, `src/lib/google-play.ts`) consulta a
  compra na Google Play Developer API (`purchases.products.get`), confere se
  está paga, o produto e o dono (`obfuscatedAccountId` = id do aluno), soma
  os dias por `apply_payment` e depois **consome** a compra, para o aluno poder
  comprar o mesmo plano de novo. A mesma compra nunca soma duas vezes.
- Credencial: conta de serviço do Google Cloud com acesso ao app no Play
  Console; o JSON da chave vai em `GOOGLE_PLAY_SERVICE_ACCOUNT` na Vercel.
  Sem ela, toda compra é recusada (o aluno vê "não foi possível confirmar").
- Compras de testadores de licença liberam acesso. Para recusar:
  `GOOGLE_PLAY_TESTE=off`.
- Reembolso feito pela Google também não tira os dias sozinho.

Produtos a criar no Play Console (Monetizar > Produtos > **Produtos de compra
única**), com os mesmos IDs e dias da Apple: `br.com.maisunblocking.app.mensal`
(30), `.trimestral` (90) e `.semestral` (180).

Política de privacidade: `/privacidade` · Termos: `/termos` · Exclusão de conta
(link que a Google Play pede): `/excluir-conta`.

## Gerar as versões

```bash
cd mobile
npm install
npx cap sync          # copia config e plugins para android/ e ios/
npm run icones        # só se mudar algo em recursos/
```

**Android** (qualquer computador com Android Studio):
1. `npx cap open android`
2. Build > Generate Signed App Bundle > Android App Bundle (.aab).
3. Crie a chave de upload quando pedir e guarde o arquivo `.jks` e a senha
   fora do repositório (perder a chave dá trabalho para recuperar).
4. Envie o `.aab` na Play Console, faixa "Teste interno" primeiro.

**iOS** (precisa de um Mac com Xcode 26 ou mais novo):
1. `npx cap open ios`
2. Em Signing & Capabilities, escolha o seu Team (conta Apple Developer).
   A capability "Associated Domains" já está no `App.entitlements`.
3. Product > Archive > Distribute App > App Store Connect.
4. Teste pelo TestFlight antes de enviar para revisão.

A cada nova versão, aumente `versionCode`/`versionName`
(`android/app/build.gradle`) e Version/Build no Xcode.

## Depois de assinar os apps

Coloque na Vercel (Production) e faça um redeploy:

- `APPLE_TEAM_ID` — Team ID da conta Apple Developer (10 caracteres).
- `ANDROID_SHA256_CERT` — SHA-256 do "certificado de assinatura do app" em
  Play Console > Configuração > Integridade do app.

Sem elas o app funciona; só os links do e-mail abrem no navegador em vez do app.
