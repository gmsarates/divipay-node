import { DivipayHttpClient } from "../client";
import {
  BlockBalanceInput,
  BlockBalanceResponse,
  ConfigureAutoWithdrawInput,
  ConfigureAutoWithdrawResponse,
  ConsultCustomerResponse,
  RegisterCustomerInput,
  RegisterCustomerResponse,
  UpdateCustomerInput,
  UpdateCustomerResponse,
  UpdateWebhookInput,
  UpdateWebhookResponse,
} from "../types/customer";

export class CustomersResource {
  constructor(private readonly client: DivipayHttpClient) {}

  /**
   * Cria uma sub-conta vinculada à sua conta principal. Use sub-contas
   * quando seus próprios clientes venderem através da sua plataforma e
   * você precisar repassar (split) parte do valor para eles — a divisão é
   * definida na criação de cada cobrança.
   */
  register(input: RegisterCustomerInput): Promise<RegisterCustomerResponse> {
    return this.client.request<RegisterCustomerResponse>({
      method: "POST",
      url: "/api/customer",
      data: input,
    });
  }

  update(customerId: string, input: UpdateCustomerInput): Promise<UpdateCustomerResponse> {
    return this.client.request<UpdateCustomerResponse>({
      method: "PUT",
      url: `/api/customer/${customerId}`,
      data: input,
    });
  }

  consult(customerId: string): Promise<ConsultCustomerResponse> {
    return this.client.request<ConsultCustomerResponse>({
      method: "GET",
      url: `/api/customer/${customerId}`,
    });
  }

  /** Bloqueia parte do saldo da sub-conta (valor negativo desbloqueia). */
  blockBalance(customerId: string, input: BlockBalanceInput): Promise<BlockBalanceResponse> {
    return this.client.request<BlockBalanceResponse>({
      method: "POST",
      url: `/api/customer/${customerId}/blocks`,
      data: input,
    });
  }

  showBlockedBalance(customerId: string): Promise<BlockBalanceResponse> {
    return this.client.request<BlockBalanceResponse>({
      method: "GET",
      url: `/api/customer/${customerId}/blocks`,
    });
  }

  /** Configura saque automático (Pix ou dados bancários manuais) da sub-conta. */
  configureAutoWithdraw(
    customerId: string,
    input: ConfigureAutoWithdrawInput,
  ): Promise<ConfigureAutoWithdrawResponse> {
    return this.client.request<ConfigureAutoWithdrawResponse>({
      method: "POST",
      url: `/api/customer/${customerId}/account`,
      data: input,
    });
  }

  /** Configura o webhook de notificações de uma sub-conta específica. */
  updateSubaccountWebhook(
    customerId: string,
    input: UpdateWebhookInput,
  ): Promise<UpdateWebhookResponse> {
    return this.client.request<UpdateWebhookResponse>({
      method: "PUT",
      url: `/api/customer/${customerId}/webhook`,
      data: input,
    });
  }

  /**
   * Configura o webhook de notificações da conta principal (o mesmo que
   * recebe eventos de cobranças criadas sem `customerId`).
   */
  updateAccountWebhook(input: UpdateWebhookInput): Promise<UpdateWebhookResponse> {
    return this.client.request<UpdateWebhookResponse>({
      method: "PUT",
      url: "/api/customer/webhook",
      data: input,
    });
  }
}
