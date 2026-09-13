import { ChargeItem, ClientInformation, ShippingAddressInformation } from "./common";

/** Corpo de POST /api/charge — cobrança com link de pagamento. */
export interface CreateInvoiceChargeInput {
  /** Identificador da sub-conta. Se omitido, usa a conta autenticada. */
  customerId?: string;
  /** Valor da cobrança, casas decimais separadas por ponto. */
  amount: number;
  /** Valor da taxa de serviço. */
  fee?: number;
  /** Descrição da cobrança. Máximo de 25 caracteres. */
  description: string;
  /**
   * Dias para vencimento da cobrança após a data de vencimento (dueDate).
   * Máximo de 60 dias, padrão 5.
   */
  payAfterDueDateDays: number;
  /** Identificador da cobrança no seu sistema. */
  referenceId: string;
  /** URL para onde o pagador é redirecionado após o pagamento. */
  callbackUrl: string;
  /** Bloqueia o saldo da conta do pagador (validação). */
  lockDiscount: boolean;
  /** Data de vencimento da cobrança (ISO 8601, ex: "2026-01-01"). */
  dueDate: string;
  client: ClientInformation;
  itens: ChargeItem[];
  shipping: ShippingAddressInformation;
}

/**
 * Resposta de criação/consulta de cobrança com link — schema não publicado
 * pela DiviPay no OpenAPI. Tipado de forma aberta; valide o payload real
 * antes de confiar em campos específicos.
 */
export type InvoiceChargeResponse = Record<string, unknown>;

/**
 * Item de um lote de cobranças (boleto + pix). A DiviPay ainda não publica
 * o schema desse DTO no OpenAPI (schema vazio) — envie o payload conforme
 * orientação do time DiviPay e use `validateChargeBatch` (dry-run) antes de
 * submeter em produção.
 */
export interface ChargeBatchInput {
  [key: string]: unknown;
}

export interface ChargeBatchSubmitResponse {
  batchId: string;
  [key: string]: unknown;
}

export type ChargeBatchValidationResponse = Record<string, unknown>;
export type ChargeBatchStatusResponse = Record<string, unknown>;

export interface ChargeBatchListItemsParams {
  status?: "FAILED" | "SUCCEEDED" | "PENDING" | string;
  page?: number;
  pageSize?: number;
}
export type ChargeBatchItemsResponse = Record<string, unknown>;
