import { constants, createPublicKey, publicEncrypt } from "crypto";

/** Padding RSA usado ao criptografar o cartão. */
export type CardEncryptionPadding = "oaep" | "pkcs1";

/** Dados do cartão em claro, como digitados pelo portador. */
export interface PlainCardData {
  /** Somente números. */
  cardNumber: string;
  holder: string;
  /** Formato MM/AAAA. */
  expirationDate: string;
  securityCode: string;
}

/**
 * Converte a chave pública devolvida por `/api/charge/credit-card/public-key`
 * em um KeyObject. Aceita PEM ou o corpo em base64 (SPKI/DER), com ou sem as
 * linhas BEGIN/END.
 */
export function parsePublicKey(value: string) {
  const text = value.trim();
  const pem = text.includes("BEGIN")
    ? text
    : `-----BEGIN PUBLIC KEY-----\n${(text.replace(/\s/g, "").match(/.{1,64}/g) ?? []).join("\n")}\n-----END PUBLIC KEY-----`;
  return createPublicKey(pem);
}

/**
 * Criptografa o cartão com a chave pública da DiviPay (RSA, saída em base64).
 *
 * A documentação da DiviPay não define o formato do `encryptedCard`: aqui o
 * conteúdo é o JSON de `PlainCardData` e o padding é configurável
 * (`oaep` por padrão). Ajuste aqui quando a DiviPay confirmar o formato real.
 */
export function encryptCard(
  card: PlainCardData,
  publicKey: string,
  padding: CardEncryptionPadding = "oaep",
): string {
  return publicEncrypt(
    {
      key: parsePublicKey(publicKey),
      padding: padding === "pkcs1" ? constants.RSA_PKCS1_PADDING : constants.RSA_PKCS1_OAEP_PADDING,
    },
    Buffer.from(JSON.stringify(card)),
  ).toString("base64");
}

/** Identificador de antifraude no formato sugerido pela DiviPay: af_<timestamp>_<aleatório>. */
export function generateAntiFraudId(): string {
  return `af_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
