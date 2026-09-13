import { createHmac, timingSafeEqual } from "crypto";

/**
 * Evento recebido no `callbackUrl` configurado (via
 * `customers.updateAccountWebhook` / `updateSubaccountWebhook`, ou por
 * cobrança em `callbackUrl`).
 *
 * IMPORTANTE: a DiviPay não publica, no OpenAPI consultado, o schema do
 * payload de webhook nem o header/algoritmo de assinatura usados para
 * autenticar a origem da chamada (só sabemos, pela descrição do endpoint de
 * lote, que existe um evento `charge_batch.completed`). Por isso este tipo
 * é intencionalmente aberto — trate-o como `unknown` até confirmar o
 * formato real com a DiviPay ou inspecionando um payload de exemplo, e
 * ajuste `WebhookEvent`/`verifyWebhookSignature` no seu projeto conforme
 * necessário.
 */
export interface DivipayWebhookEvent {
  /** Nome do evento, quando presente (ex: "charge_batch.completed"). */
  event?: string;
  [key: string]: unknown;
}

/**
 * Faz o parse seguro do corpo bruto (string ou Buffer) recebido no webhook.
 * Lança um erro claro em vez de deixar o `JSON.parse` estourar de forma
 * genérica — útil para responder 400 rapidamente a payloads malformados.
 */
export function parseWebhookPayload(rawBody: string | Buffer): DivipayWebhookEvent {
  try {
    return JSON.parse(rawBody.toString("utf8"));
  } catch (err) {
    throw new Error("Payload de webhook inválido: não é um JSON válido.");
  }
}

export interface VerifyWebhookSignatureOptions {
  /** Algoritmo HMAC usado pelo gateway. Padrão: "sha256". */
  algorithm?: "sha256" | "sha1";
  /** Codificação da assinatura recebida. Padrão: "hex". */
  encoding?: "hex" | "base64";
  /** Prefixo a remover do header antes de comparar (ex: "sha256="). */
  stripPrefix?: string;
}

/**
 * Verificador HMAC genérico para uso em webhooks — a maioria dos gateways
 * brasileiros (e a própria DiviPay, presumivelmente) assina o corpo bruto
 * da requisição com HMAC usando um secret compartilhado.
 *
 * Como a DiviPay não documenta publicamente o header nem o algoritmo
 * exatos, confirme esses detalhes com o time da DiviPay (ou inspecionando
 * os headers de uma chamada real) antes de usar isto em produção. Ajuste
 * `algorithm`/`encoding`/`stripPrefix` conforme o que for confirmado.
 *
 * @param rawBody corpo bruto da requisição (use o buffer/string cru, nunca
 *   o objeto já parseado — reordenação de chaves quebra a assinatura).
 * @param signatureHeader valor do header de assinatura recebido.
 * @param secret segredo compartilhado configurado com o gateway.
 */
export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string,
  options: VerifyWebhookSignatureOptions = {},
): boolean {
  if (!signatureHeader) return false;
  const { algorithm = "sha256", encoding = "hex", stripPrefix } = options;

  const received = stripPrefix ? signatureHeader.replace(stripPrefix, "") : signatureHeader;
  const expected = createHmac(algorithm, secret).update(rawBody).digest(encoding);

  const receivedBuf = Buffer.from(received, encoding);
  const expectedBuf = Buffer.from(expected, encoding);
  if (receivedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(receivedBuf, expectedBuf);
}
