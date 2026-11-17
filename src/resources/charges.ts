import { DivipayHttpClient } from "../client";
import { Charge, parseCharge } from "../parsers";
import {
  ChargeBatchInput,
  ChargeBatchItemsResponse,
  ChargeBatchListItemsParams,
  ChargeBatchStatusResponse,
  ChargeBatchSubmitResponse,
  ChargeBatchValidationResponse,
  CreateInvoiceChargeInput,
  InvoiceChargeResponse,
} from "../types/charge";

export class ChargesResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /** Cria uma cobrança com link de pagamento (estilo boleto/invoice). */
  create(input: CreateInvoiceChargeInput): Promise<InvoiceChargeResponse> {
    return this.client.request<InvoiceChargeResponse>({
      method: "POST",
      url: "/api/charge",
      data: input,
    });
  }

  /**
   * Consulta uma cobrança de qualquer tipo (Pix, cartão ou link) em GET /api/charge/{chargeId}. É a rota
   * recomendada para acompanhar pagamentos: o formato da resposta é o mesmo para todos os meios.
   * (`pix.consult` e `creditCard.consult` usam rotas específicas por tipo.)
   */
  consult(chargeId: string): Promise<Charge> {
    return this.client
      .request<unknown>({
        method: "GET",
        url: `/api/charge/${chargeId}`,
      })
      .then(parseCharge);
  }

  /** Cancela uma cobrança. Só é possível antes do pagamento. */
  cancel(chargeId: string): Promise<InvoiceChargeResponse> {
    return this.client.request<InvoiceChargeResponse>({
      method: "DELETE",
      url: `/api/charge/${chargeId}`,
    });
  }

  /**
   * Envia, de forma assíncrona, um lote de cobranças (boleto + pix).
   * `idempotencyKey` é obrigatório: reenviar a mesma chave devolve o mesmo
   * lote, sem recriar. Acompanhe o resultado com `getBatchStatus` /
   * `listBatchItems`, ou pelo webhook `charge_batch.completed`.
   *
   * O schema de item do lote ainda não é publicado pela DiviPay — use
   * `validateBatch` (dry-run) antes de submeter em produção.
   */
  submitBatch(
    input: ChargeBatchInput,
    idempotencyKey: string,
  ): Promise<ChargeBatchSubmitResponse> {
    return this.client.request<ChargeBatchSubmitResponse>({
      method: "POST",
      url: "/api/charge/batch",
      data: input,
      headers: { "Idempotency-Key": idempotencyKey },
    });
  }

  /** Valida um lote item a item sem criar ou enfileirar nada (dry-run). */
  validateBatch(
    input: ChargeBatchInput,
  ): Promise<ChargeBatchValidationResponse> {
    return this.client.request<ChargeBatchValidationResponse>({
      method: "POST",
      url: "/api/charge/batch/validate",
      data: input,
    });
  }

  /** Consulta status e contadores de um lote. */
  getBatchStatus(batchId: string): Promise<ChargeBatchStatusResponse> {
    return this.client.request<ChargeBatchStatusResponse>({
      method: "GET",
      url: `/api/charge/batch/${batchId}`,
    });
  }

  /** Lista o resultado item a item de um lote (paginado). */
  listBatchItems(
    batchId: string,
    params: ChargeBatchListItemsParams = {},
  ): Promise<ChargeBatchItemsResponse> {
    return this.client.request<ChargeBatchItemsResponse>({
      method: "GET",
      url: `/api/charge/batch/${batchId}/items`,
      params,
    });
  }

  /** Reprocessa apenas os itens com falha (FAILED) de um lote. Idempotente. */
  retryBatch(batchId: string): Promise<ChargeBatchStatusResponse> {
    return this.client.request<ChargeBatchStatusResponse>({
      method: "POST",
      url: `/api/charge/batch/${batchId}/retry`,
    });
  }
}
