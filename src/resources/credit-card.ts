import { DivipayHttpClient } from "../client";
import { CardEncryptionPadding, encryptCard, generateAntiFraudId } from "../card-crypto";
import {
  ChargeCreditCardInput,
  ConsultCreditCardChargeResponse,
  CreateCreditCardChargeInput,
  CreateCreditCardChargeResponse,
  CreditCardProviderInfo,
  CreditCardPublicKeyResponse,
  CreditCardSessionResponse,
  RefundCreditCardChargeInput,
  RefundCreditCardChargeResponse,
  SaveCreditCardInput,
  SaveCreditCardResponse,
} from "../types/credit-card";

/** Por quanto tempo a chave pública fica em cache (ms). */
const PUBLIC_KEY_TTL_MS = 10 * 60 * 1000;

export interface CreditCardResourceOptions {
  /** Padding RSA do cartão criptografado. Padrão: "oaep". */
  padding?: CardEncryptionPadding;
}

export class CreditCardResource {
  private cachedKey: { value: string; expiresAt: number } | null = null;

  constructor(
    private readonly client: DivipayHttpClient,
    private readonly options: CreditCardResourceOptions = {},
  ) {}

  /**
   * Cobra um cartão a partir dos dados em claro: busca a chave pública
   * (com cache), criptografa o cartão (`encryptedCard`), gera o
   * `antiFraudId` e chama `create`. Os dados do cartão só passam pelo
   * processo que chama esta função — não são guardados nem registrados.
   *
   * Dados em claro (`cardNumber` etc.) também seguem no corpo, como exige o
   * tipo `CardInformation`; a DiviPay ainda não confirmou se aceita só o
   * `encryptedCard`.
   */
  async charge(input: ChargeCreditCardInput): Promise<CreateCreditCardChargeResponse> {
    const { antiFraudId, ...plain } = input.card;
    const encryptedCard = encryptCard(plain, await this.cardPublicKey(), this.options.padding);
    return this.create({
      ...input,
      itens: input.itens.map((item) => ({ ...item, feePercent: item.feePercent ?? 0 })),
      card: { ...plain, encryptedCard, antiFraudId: antiFraudId ?? generateAntiFraudId() },
    });
  }

  private async cardPublicKey(): Promise<string> {
    if (this.cachedKey && this.cachedKey.expiresAt > Date.now()) return this.cachedKey.value;
    const { public_key } = await this.publicKey();
    this.cachedKey = { value: public_key, expiresAt: Date.now() + PUBLIC_KEY_TTL_MS };
    return public_key;
  }

  /**
   * Descobre qual provedor de cartão está configurado na conta
   * (PagSeguro, Getnet, Cielo ou Mercado Pago) e os dados necessários para
   * a integração client-side (chave pública / sessão 3DS). Use isso antes
   * de tokenizar/criptografar o cartão no seu frontend.
   */
  providerInfo(): Promise<CreditCardProviderInfo> {
    return this.client.request<CreditCardProviderInfo>({
      method: "GET",
      url: "/api/charge/credit-card/provider",
    });
  }

  /** Chave pública RSA, usada para criptografar o cartão (`encryptedCard`). */
  publicKey(): Promise<CreditCardPublicKeyResponse> {
    return this.client.request<CreditCardPublicKeyResponse>({
      method: "GET",
      url: "/api/charge/credit-card/public-key",
    });
  }

  /** Sessão 3DS da PagSeguro, necessária para transações via débito/3DS. */
  session(): Promise<CreditCardSessionResponse> {
    return this.client.request<CreditCardSessionResponse>({
      method: "GET",
      url: "/api/charge/credit-card/session",
    });
  }

  /**
   * Cria uma cobrança de cartão de crédito (POST /api/charge/credit-card).
   * Retorna 412 se a transação for recusada pelo emissor/antifraude.
   */
  create(input: CreateCreditCardChargeInput): Promise<CreateCreditCardChargeResponse> {
    return this.client.request<CreateCreditCardChargeResponse>({
      method: "POST",
      url: "/api/charge/credit-card",
      data: input,
    });
  }

  /** Consulta uma cobrança de cartão de crédito. */
  consult(chargeId: string): Promise<ConsultCreditCardChargeResponse> {
    return this.client.request<ConsultCreditCardChargeResponse>({
      method: "GET",
      url: `/api/charge/${chargeId}/credit-card`,
    });
  }

  /**
   * Estorna (total ou parcialmente) uma cobrança de cartão já capturada.
   */
  refund(
    chargeId: string,
    input: RefundCreditCardChargeInput,
  ): Promise<RefundCreditCardChargeResponse> {
    return this.client.request<RefundCreditCardChargeResponse>({
      method: "PUT",
      url: `/api/charge/${chargeId}/credit-card/refund`,
      data: input,
    });
  }

  /**
   * Salva (tokeniza) um cartão para cobranças futuras, sem cobrar nada
   * agora. Use o `cardToken` retornado em próximas chamadas de `create`
   * como `card: { cardToken }`, evitando reenviar dados sensíveis do
   * cartão.
   */
  saveCard(input: SaveCreditCardInput): Promise<SaveCreditCardResponse> {
    return this.client.request<SaveCreditCardResponse>({
      method: "POST",
      url: "/api/charge/credit-card/save-card",
      data: input,
    });
  }

  /** Remove um cartão salvo anteriormente. */
  deleteCard(cardToken: string): Promise<void> {
    return this.client.request<void>({
      method: "DELETE",
      url: `/api/charge/credit-card/save-card/${cardToken}`,
    });
  }
}
