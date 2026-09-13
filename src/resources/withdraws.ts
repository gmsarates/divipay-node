import { DivipayHttpClient } from "../client";
import {
  CreateWithdrawInput,
  CreateWithdrawResponse,
  ListWithdrawsParams,
  ValidatePixKeyParams,
  ValidatePixKeyResponse,
  WithdrawDetail,
  WithdrawSummary,
} from "../types/withdraw";

export class WithdrawsResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /**
   * Valida uma chave Pix antes de sacar (retorna nome/documento mascarados
   * do titular e um `consultToken` que deve ser enviado como `consultId`
   * ao criar o saque via `type: "DICT"`).
   */
  validatePixKey(params: ValidatePixKeyParams): Promise<ValidatePixKeyResponse> {
    return this.client.request<ValidatePixKeyResponse>({
      method: "GET",
      url: "/api/withdraws/validate-pix",
      params,
    });
  }

  /**
   * Cria uma solicitação de saque (Pix por chave, Pix manual ou pagamento
   * de boleto). O pagamento é efetuado em até 3 dias úteis.
   */
  create(input: CreateWithdrawInput): Promise<CreateWithdrawResponse> {
    return this.client.request<CreateWithdrawResponse>({
      method: "POST",
      url: "/api/withdraws",
      data: input,
    });
  }

  list(params: ListWithdrawsParams = {}): Promise<WithdrawSummary> {
    return this.client.request<WithdrawSummary>({
      method: "GET",
      url: "/api/withdraws",
      params,
    });
  }

  getOne(withdrawId: string, customerId?: string): Promise<WithdrawDetail> {
    return this.client.request<WithdrawDetail>({
      method: "GET",
      url: `/api/withdraws/${withdrawId}`,
      params: { customerId },
    });
  }
}
