import { DivipayHttpClient } from "../client";
import { parsePixCharge } from "../parsers";
import {
  CreatePixChargeInput,
  PixChargeResponse,
  RefundPixChargeParams,
} from "../types/pix";

export class PixResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /**
   * Cria uma cobrança Pix (POST /api/charge/pix). O valor é creditado na
   * conta do recebedor (ou na sub-conta, se `customerId` for informado).
   * Quando o pagamento é confirmado, a DiviPay envia um evento para o
   * webhook configurado na conta.
   */
  create(input: CreatePixChargeInput): Promise<PixChargeResponse> {
    return this.client
      .request<unknown>({
        method: "POST",
        url: "/api/charge/pix",
        data: input,
      })
      .then(parsePixCharge);
  }

  /** Consulta o status de uma cobrança Pix (GET /api/charge/{chargeId}/pix). */
  consult(chargeId: string): Promise<PixChargeResponse> {
    return this.client
      .request<unknown>({
        method: "GET",
        url: `/api/charge/${chargeId}/pix`,
      })
      .then(parsePixCharge);
  }

  /**
   * Cancela uma cobrança Pix (DELETE /api/charge/{chargeId}/pix).
   * Só é possível cancelar antes do pagamento.
   */
  cancel(chargeId: string): Promise<PixChargeResponse> {
    return this.client
      .request<unknown>({
        method: "DELETE",
        url: `/api/charge/${chargeId}/pix`,
      })
      .then(parsePixCharge);
  }

  /**
   * Estorna uma cobrança Pix já paga (PUT /api/charge/{chargeId}/pix/refund).
   * O valor volta para a conta do pagador; se enviado para a conta
   * principal (`mainRefund: true`), as taxas são reaplicadas.
   */
  refund(
    chargeId: string,
    params: RefundPixChargeParams = {},
  ): Promise<PixChargeResponse> {
    return this.client
      .request<unknown>({
        method: "PUT",
        url: `/api/charge/${chargeId}/pix/refund`,
        params: {
          main_refund:
            params.mainRefund !== undefined
              ? String(params.mainRefund)
              : undefined,
          amount: params.amount,
        },
      })
      .then(parsePixCharge);
  }
}
