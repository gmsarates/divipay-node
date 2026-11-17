# @attivo/divipay-client

Cliente Node/TypeScript não-oficial para a API da [DiviPay](https://www.divipay.com.br/),
focado nos recursos mais usados para cobrança automatizada de serviços online:
login/autenticação, cobrança Pix, cobrança com cartão de crédito (e Mercado
Pago), lotes de cobrança, sub-contas (split), saques, conta e conciliação, e
um helper de webhook.

> Construída a partir do OpenAPI público da DiviPay (`https://api.divipay.com.br/docs`).
> Alguns endpoints (cobrança com link/boleto, lote, e o payload/assinatura de
> webhook) não têm o schema de resposta totalmente documentado pela DiviPay —
> isso está sinalizado no código (tipos abertos + comentários). Ajuste
> conforme confirmar os detalhes reais com o time da DiviPay.

## Instalação

```bash
npm install
npm run build
```

## Configuração

```ts
import { DivipayClient } from "@attivo/divipay-client";

const divipay = new DivipayClient({
  clientId: process.env.DIVIPAY_CLIENT_ID!,
  clientSecret: process.env.DIVIPAY_CLIENT_SECRET!,
  environment: "sandbox", // ou "production" (padrão)
});
```

O login (`POST /api/auth`) é feito automaticamente na primeira chamada. A
autenticação fica isolada num `DivipayAuthManager` interno que guarda o
token e o `expireOn` retornado pela API: antes de cada requisição ele checa
se o token ainda é válido e só reautentica quando está perto de vencer (com
uma margem de segurança configurável) — nunca faz login a mais do que o
necessário, mesmo com várias chamadas concorrentes. Não é preciso gerenciar
o token manualmente.

```ts
// opcional: inspecionar quando o token atual vence
console.log(divipay.tokenExpiresOn); // Date | null

// opcional: forçar reautenticação (ex: healthcheck de boot)
const { token, expiresOn } = await divipay.login();
```

## Autenticação

- `DivipayAuthManager` (`src/auth-manager.ts`) é o único lugar que sabe
  fazer login. Ele guarda `{ token, expiresOn }` em memória e usa
  `expireOn` (data absoluta vinda da API) — não apenas `expireIn` somado ao
  relógio local — para decidir quando reautenticar.
- `refreshMarginSeconds` (padrão 60s) antecipa a renovação para evitar usar
  um token que expira no meio de uma requisição.
- Logins concorrentes são deduplicados: se 10 chamadas disparam ao mesmo
  tempo com o cache vencido, só 1 `POST /api/auth` é feito.
- Um 401 inesperado do servidor (token revogado, clock drift, etc.) invalida
  o cache e tenta novamente uma única vez com um token novo — de forma
  transparente para quem chama `divipay.pix.create(...)` etc.

## Recursos disponíveis

| Recurso | Métodos |
|---|---|
| `divipay.pix` | `create`, `consult`, `cancel`, `refund` |
| `divipay.creditCard` | `providerInfo`, `publicKey`, `session`, `create`, `consult`, `refund`, `saveCard`, `deleteCard` |
| `divipay.mercadoPago` | `publicKey`, `create` |
| `divipay.charges` | `create` (link/boleto), `consult`, `cancel`, `submitBatch`, `validateBatch`, `getBatchStatus`, `listBatchItems`, `retryBatch` |
| `divipay.customers` | `register`, `update`, `consult`, `blockBalance`, `showBlockedBalance`, `configureAutoWithdraw`, `updateSubaccountWebhook`, `updateAccountWebhook` |
| `divipay.withdraws` | `validatePixKey`, `create`, `list`, `getOne` |
| `divipay.account` | `me`, `listMovements` |

## Helpers de alto nível

- `creditCard.charge(input)`: cobra um cartão a partir dos dados em claro. Busca a
  chave pública (cache de 10 min), criptografa o cartão com RSA (`encryptedCard`),
  gera o `antiFraudId` (`af_<timestamp>_<aleatório>`) e chama `create`. O padding RSA
  (`oaep` padrão ou `pkcs1`) vem de `cardPadding` na config do client; a DiviPay não
  documenta o formato do `encryptedCard`, então confirme no sandbox.
- `pix.create/consult/cancel/refund` devolvem um `PixCharge`: `{ id, status, copyPaste,
  qrCodeImage, raw }`. A leitura é tolerante porque a resposta não é documentada.
- `charges.consult(chargeId)`: consulta qualquer cobrança (Pix, cartão ou link) pela rota genérica `GET /api/charge/{id}` e devolve `{ id, status, amount, referenceId, chargeType, paidAt, raw }`. É a forma recomendada de acompanhar pagamentos. `pix.consult` e `creditCard.consult` usam as rotas específicas por tipo.
- `normalizeChargeStatus(resposta)` → `PENDING | PAID | CANCELED | EXPIRED | REFUSED | REFUNDED`.
- `extractWebhookIdentifiers(payload)`: ids/referências do payload do webhook. Como o
  formato e a assinatura não são documentados, use-os só para achar a cobrança e
  confirme o status consultando a API.

Testes: `npm test`.

## Exemplos

- [`examples/create-pix-charge.ts`](./examples/create-pix-charge.ts) — cobrança Pix simples.
- [`examples/create-card-charge.ts`](./examples/create-card-charge.ts) — tokeniza um cartão e cobra (fluxo típico de assinatura recorrente).
- [`examples/webhook-server.ts`](./examples/webhook-server.ts) — endpoint Express para receber notificações.

```bash
npm run example:pix
npm run example:card
npm run example:webhook
```

## Cobrança recorrente (assinatura) — fluxo sugerido

Não há um endpoint de "assinatura" nativo no OpenAPI consultado. Para
cobrança recorrente automatizada, o padrão comum é:

1. Na primeira cobrança, tokenize o cartão com `creditCard.saveCard` (ou use
   o `cardToken` retornado pela própria `creditCard.create`).
2. Guarde o `cardToken` (e o `customerId`, se usar sub-contas) associado à
   assinatura no seu banco.
3. No seu agendador (cron/queue), chame `creditCard.create` novamente no
   ciclo de cobrança usando `card: { cardToken }` — sem precisar dos dados
   sensíveis do cartão de novo.
4. Trate falhas de cobrança (`412 Precondition Failed`, `DivipayApiError.isPreconditionFailed`)
   com sua própria régua de retentativa/dunning.
5. Para Pix, o padrão recorrente é gerar uma nova cobrança Pix a cada ciclo
   (`pix.create`) com `expirationSeconds` curto e notificar o cliente.

## Webhook

O `callbackUrl` enviado em cada cobrança (ou configurado via
`customers.updateAccountWebhook` / `updateSubaccountWebhook`) recebe uma
notificação quando o status da cobrança muda. Use:

```ts
import { parseWebhookPayload, verifyWebhookSignature } from "@attivo/divipay-client";

const isValid = verifyWebhookSignature(rawBody, req.header("x-divipay-signature"), secret);
if (!isValid) return res.sendStatus(401);

const event = parseWebhookPayload(rawBody);
```

**Atenção:** o OpenAPI da DiviPay não documenta publicamente o nome do
header de assinatura nem o algoritmo usado (o helper acima assume HMAC
configurável — confirme os detalhes reais com o suporte da DiviPay antes de
usar em produção). Trate o processamento do evento de forma idempotente
usando o `referenceId` que você mesmo definiu na criação da cobrança.

## Tratamento de erros

Toda chamada que falha lança `DivipayApiError`, com atalhos para os casos
mais comuns:

```ts
import { DivipayApiError } from "@attivo/divipay-client";

try {
  await divipay.creditCard.create(input);
} catch (err) {
  if (err instanceof DivipayApiError) {
    if (err.isPreconditionFailed) {
      // cartão recusado
    } else if (err.isRateLimited) {
      // 429 — aplique backoff
    }
    console.error(err.status, err.body);
  }
  throw err;
}
```

## Ambientes

| Ambiente | Base URL |
|---|---|
| `sandbox` | `https://pay-sandbox.hge.app` |
| `production` (padrão) | `https://api.divipay.com.br` |

## Limitações conhecidas / pontos em aberto

- Schema de resposta de `pix.create/consult`, `charges.create/consult` e dos
  endpoints de lote (`charges.*Batch*`) não é publicado pelo OpenAPI —
  tipados como objetos abertos (`Record<string, unknown>`).
- Esquema de assinatura de webhook não documentado — `verifyWebhookSignature`
  é um helper HMAC genérico e configurável, não uma implementação oficial.
- `pagbank-split/*` (rotas internas de split via PagBank) não foi incluído
  por não parecer fazer parte da API de integração pública voltada a
  merchants.
