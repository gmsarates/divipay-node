import { DivipayHttpClient } from "../client";
import {
  CreateMercadoPagoChargeInput,
  CreateMercadoPagoChargeResponse,
  MercadoPagoPublicKeyResponse,
} from "../types/mercado-pago";

export class MercadoPagoResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /** Chave pública necessária para tokenizar o cartão via SDK do Mercado Pago. */
  publicKey(): Promise<MercadoPagoPublicKeyResponse> {
    return this.client.request<MercadoPagoPublicKeyResponse>({
      method: "GET",
      url: "/api/charge/mercado-pago",
    });
  }

  /** Cria uma cobrança de cartão de crédito processada via Mercado Pago. */
  create(input: CreateMercadoPagoChargeInput): Promise<CreateMercadoPagoChargeResponse> {
    return this.client.request<CreateMercadoPagoChargeResponse>({
      method: "POST",
      url: "/api/charge/mercado-pago",
      data: input,
    });
  }
}
