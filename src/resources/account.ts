import { DivipayHttpClient } from "../client";
import { AccountBalance, ListMovementsParams, MovementsPage } from "../types/account";

export class AccountResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /**
   * Retorna os dados e saldos da conta autenticada (ou de uma sub-conta,
   * se `customerId` for informado).
   */
  me(customerId?: string): Promise<AccountBalance> {
    return this.client.request<AccountBalance>({
      method: "GET",
      url: "/api/me",
      params: { customerId },
    });
  }

  /**
   * Lista movimentos/vendas para conciliação, paginados por cursor
   * (máximo 1000 registros por página). Documentos de pagadores vêm
   * mascarados.
   */
  listMovements(params: ListMovementsParams): Promise<MovementsPage> {
    return this.client.request<MovementsPage>({
      method: "GET",
      url: "/api/movements",
      params,
    });
  }
}
