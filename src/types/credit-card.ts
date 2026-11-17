import type { PlainCardData } from "../card-crypto";
import {
  ClientInformation,
  CreditCardChargeItem,
  ShippingAddressInformation,
} from "./common";

export type CreditCardStatus = "PENDING" | "PAID" | "CANCELED";

/** Provider de cartão configurado na conta. */
export type CreditCardProviderType = "PAG_SEGURO" | "GETNET" | "CIELO" | "MERCADO_PAGO";

export interface CreditCardProviderInfo {
  providerType: CreditCardProviderType;
  integrationId: string;
  /** Presente somente se providerType = PAG_SEGURO. */
  pagseguro?: { sessionId: string; publicKey: string };
  /** Presente somente se providerType = GETNET. */
  getnet?: { sessionId: string };
  /** Presente somente se providerType = CIELO. */
  cielo?: Record<string, unknown>;
  /** Presente somente se providerType = MERCADO_PAGO. */
  mercadoPago?: { publicKey: string };
}

export interface CreditCardPublicKeyResponse {
  public_key: string;
  created_at: number;
}

export interface CreditCardSessionResponse {
  session: string;
  env: string;
}

/**
 * Dados do cartão. Duas formas de uso:
 * - Cartão novo: informe cardNumber/holder/expirationDate/securityCode
 *   junto com antiFraudId e encryptedCard.
 * - Cartão salvo: informe apenas cardToken (retornado por saveCard ou por
 *   uma cobrança anterior).
 */
export type CardInformation =
  | {
      cardToken: string;
      securityCode?: string;
      threedsToken?: string;
      antiFraudId?: string;
      encryptedCard?: string;
      cardNumber?: never;
      holder?: never;
      expirationDate?: never;
    }
  | {
      /** Número do cartão. Somente números. */
      cardNumber: string;
      holder: string;
      /** Formato MM/AAAA. */
      expirationDate: string;
      securityCode: string;
      /** ID da transação na plataforma de antifraude. */
      antiFraudId: string;
      /** Cartão criptografado (obtido via SDK do provider — ver providerInfo/publicKey/session). */
      encryptedCard: string;
      /** Token de autenticação 3DS, obrigatório se a transação for 3DS. */
      threedsToken?: string;
      cardToken?: never;
    };

/** Corpo de POST /api/charge/credit-card. */
export interface CreateCreditCardChargeInput {
  customerId?: string;
  amount: number;
  fee?: number;
  /** Máximo de 15 caracteres. */
  description: string;
  referenceId: string;
  /**
   * Identificador da integração (provider) a usar. Se omitido, o provider é
   * resolvido automaticamente.
   */
  integrationId?: string;
  callbackUrl?: string;
  /** Número de parcelas. Padrão 1. */
  installments: number;
  itens: CreditCardChargeItem[];
  card: CardInformation;
  /** Para cartão a DiviPay exige o IP do pagador (`ip`). */
  client: ClientInformation & { ip: string };
  shipping?: ShippingAddressInformation;
}

export interface CreateCreditCardChargeResponse {
  status: CreditCardStatus;
  payedAt?: string;
  id: string;
  /** Valor da cobrança em reais, com duas casas decimais. */
  amount: string;
  customerId?: string;
  /** Token do cartão, reutilizável em próximas cobranças. */
  cardToken?: string;
  nsu?: string;
  authorizationCode?: string;
  proofOfSale?: string;
  returnCode?: string;
  returnMessage?: string;
}

export interface ConsultCreditCardChargeResponse {
  status: CreditCardStatus;
  createdAt: string;
  id: string;
  amount: number;
  customerId?: string;
  clientId?: string;
  description?: string;
  referenceId?: string;
  chargeType?: string;
  devedorCpfCnpj?: string;
  devedorName?: string;
}

export interface SaveCreditCardInput {
  cardNumber: string;
  holder: string;
  /** Formato MM/AAAA. */
  expirationDate: string;
  securityCode: string;
}

export interface SaveCreditCardResponse {
  customerId: string;
  cardToken: string;
}

export interface RefundCreditCardChargeInput {
  amount: number;
}

export interface RefundCreditCardChargeResponse {
  id: string;
  status: CreditCardStatus;
  ok: boolean;
  message?: string;
  amountRefunded?: number;
}

/**
 * Corpo de `creditCard.charge`: igual ao de `create`, mas com o cartão em
 * claro. A lib busca a chave pública, gera o `encryptedCard` e o
 * `antiFraudId` (se não informado) e envia tudo à DiviPay.
 */
export type ChargeCreditCardInput = Omit<CreateCreditCardChargeInput, "card" | "itens"> & {
  /** `feePercent` é opcional aqui e vai como 0 quando omitido. */
  itens: Array<Omit<CreditCardChargeItem, "feePercent"> & { feePercent?: number }>;
  card: PlainCardData & { antiFraudId?: string };
};
