/**
 * Leitura das respostas da DiviPay cujo schema não é publicado (cobrança
 * Pix e payload de webhook). A busca é tolerante: procura os campos pelo
 * nome e pelo formato do valor, em qualquer nível do objeto. Quando a
 * DiviPay confirmar os formatos reais, simplifique aqui — os consumidores da
 * lib não precisam mudar.
 */

type Rec = Record<string, unknown>;

/** Situação normalizada de uma cobrança. */
export type ChargeStatus = "PENDING" | "PAID" | "CANCELED" | "EXPIRED" | "REFUSED" | "REFUNDED";

const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

/** Todos os textos do objeto (chave, valor), em qualquer nível. */
function strings(obj: unknown, depth = 0, out: [string, string][] = []): [string, string][] {
  if (depth > 5 || obj === null || obj === undefined) return out;
  if (Array.isArray(obj)) {
    obj.forEach((v) => strings(v, depth + 1, out));
  } else if (isRec(obj)) {
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === "string") out.push([key, value]);
      else strings(value, depth + 1, out);
    }
  }
  return out;
}

/** Primeiro valor texto/número entre as chaves, no objeto ou em `data`. */
function field(obj: unknown, ...keys: string[]): string | null {
  for (const level of [obj, isRec(obj) ? obj.data : undefined]) {
    if (!isRec(level)) continue;
    for (const key of keys) {
      const v = level[key];
      if (typeof v === "string" && v) return v;
      if (typeof v === "number") return String(v);
    }
  }
  return null;
}

/** Id da cobrança em uma resposta (Pix, cartão ou webhook). */
export function extractChargeId(response: unknown): string | null {
  return field(response, "id", "chargeId", "charge_id");
}

/** Normaliza o campo `status` de uma resposta de cobrança. */
export function normalizeChargeStatus(response: unknown): ChargeStatus {
  const status = (field(response, "status") ?? "").toUpperCase();
  if (["PAID", "PAYED", "APPROVED"].includes(status)) return "PAID";
  if (status.startsWith("REFUND")) return "REFUNDED";
  if (status.startsWith("CANCEL")) return "CANCELED";
  if (status.startsWith("EXPIR")) return "EXPIRED";
  if (["REFUSED", "DECLINED", "FAILED"].includes(status)) return "REFUSED";
  return "PENDING";
}

/** Cobrança Pix já interpretada; `raw` guarda a resposta original da DiviPay. */
export interface PixCharge {
  id: string | null;
  status: ChargeStatus;
  /** Código "copia e cola" (payload EMV, que sempre começa com 000201). */
  copyPaste: string | null;
  /** Imagem do QR Code (data URI ou URL), quando a DiviPay devolve. */
  qrCodeImage: string | null;
  raw: Record<string, unknown>;
}

export function parsePixCharge(response: unknown): PixCharge {
  const raw = isRec(response) ? response : {};
  const texts = strings(raw);

  let qrCodeImage: string | null = null;
  for (const [key, value] of texts) {
    if (value.startsWith("data:image")) {
      qrCodeImage = value;
      break;
    }
    if (!/qr/i.test(key)) continue;
    if (/^https?:\/\//.test(value)) {
      qrCodeImage = value;
      break;
    }
    if (/^[A-Za-z0-9+/=\s]{200,}$/.test(value)) {
      qrCodeImage = `data:image/png;base64,${value.replace(/\s/g, "")}`;
      break;
    }
  }

  return {
    id: extractChargeId(raw),
    status: normalizeChargeStatus(raw),
    copyPaste: texts.find(([, v]) => v.startsWith("000201"))?.[1] ?? null,
    qrCodeImage,
    raw,
  };
}

/**
 * Valores de texto do payload de um webhook que podem identificar a
 * cobrança (id da DiviPay, referenceId). Como o formato e a assinatura do
 * webhook não são documentados, o payload não deve ser tratado como
 * verdade: use estes valores para localizar a cobrança e confirme o status
 * consultando a API.
 */
export function extractWebhookIdentifiers(payload: unknown): string[] {
  return [
    ...new Set(
      strings(payload)
        .map(([, v]) => v)
        .filter((v) => v.length >= 8 && v.length <= 100),
    ),
  ];
}

/** Cobrança de qualquer tipo (Pix, cartão, link) como devolve `GET /api/charge/{id}`; `raw` guarda a resposta original. */
export interface Charge {
  id: string | null;
  status: ChargeStatus;
  amount: number | null;
  referenceId: string | null;
  /** Ex.: "PIX", "CREDIT_CARD", "INVOICE". */
  chargeType: string | null;
  paidAt: Date | null;
  raw: Record<string, unknown>;
}

export function parseCharge(response: unknown): Charge {
  const raw = isRec(response) ? response : {};
  const data = (key: string) => {
    const v = field(raw, key);
    return v ? new Date(v) : null;
  };
  const amount = field(raw, "amount");
  return {
    id: extractChargeId(raw),
    status: normalizeChargeStatus(raw),
    amount: amount === null ? null : Number(amount),
    referenceId: field(raw, "referenceId", "reference_id"),
    chargeType: field(raw, "chargeType", "charge_type"),
    paidAt: data("paidAt") ?? data("payedAt"),
    raw,
  };
}
