import { ChargeItem, ClientInformation, ShippingAddressInformation } from "./common";

export interface MercadoPagoPublicKeyResponse {
  publicKey: string;
}

export interface MercadoPagoCardData {
  /** ID da conta do Mercado Pago. */
  issuer_id: number;
  /** Token do cartão de crédito, gerado pelo SDK do Mercado Pago. */
  token: string;
  /** ID do método de pagamento (ex: "visa"). */
  payment_method_id: string;
}

/** Corpo de POST /api/charge/mercado-pago. */
export interface CreateMercadoPagoChargeInput {
  customerId?: string;
  amount: number;
  /** Máximo de 15 caracteres. */
  description: string;
  referenceId: string;
  callbackUrl: string;
  installments: number;
  itens: ChargeItem[];
  client: ClientInformation;
  ipAddress: string;
  mercadoPago: MercadoPagoCardData;
  shipping: ShippingAddressInformation;
}

export interface CreateMercadoPagoChargeResponse {
  status: "PENDING" | "PAID" | "CANCELED";
  payedAt?: string;
  id: string;
  amount: number;
  customerId?: string;
}
