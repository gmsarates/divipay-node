import { AccountPixDTO, AddressDTO, ResponsableDTO } from "./common";

/** Corpo de POST /api/customer — cria uma sub-conta vinculada à conta principal. */
export interface RegisterCustomerInput {
  /** Nome ou razão social. */
  name: string;
  /** Data de nascimento, ou de abertura da empresa quando for CNPJ (ISO 8601). */
  initDate: string;
  /** E-mail, usado para login na plataforma. */
  email: string;
  /** CPF ou CNPJ válido. */
  document: string;
  /** Webhook para notificações de conta/etc dessa sub-conta. */
  webhookUrl?: string;
  /** Telefone com DDD, ex: "11999999999". */
  phone: string;
  address: AddressDTO;
  /** Obrigatório quando document é CNPJ. */
  responsable?: ResponsableDTO;
  /** Informe para habilitar split automático via chave Pix. */
  accountPix?: AccountPixDTO;
}

export interface RegisterCustomerResponse {
  id: string;
  success: boolean;
}

/** 0 - Inativo, 1 - Ativo, 2 - Pendente, 9 - Excluído */
export type CustomerStatus = 0 | 1 | 2 | 9;

export interface UpdateCustomerInput {
  name?: string;
  initDate?: string;
  email?: string;
  webhookUrl?: string;
  phone?: string;
  document?: string;
  /** Chave Pix para saque automático (requer permissão específica na conta). */
  accountPixKey?: string;
  /** Obrigatório quando accountPixKey é informado. */
  accountPixDocument?: string;
  address?: AddressDTO;
  responsable?: ResponsableDTO;
}

export interface UpdateCustomerResponse {
  id: string;
  status: CustomerStatus;
}

export interface ConsultCustomerResponse {
  id: string;
  name: string;
  email: string;
  document: string;
  phone: string;
  taxes: Array<{ id: string; name: string }>;
}

export interface BlockBalanceInput {
  /** Valor negativo remove o valor do saldo bloqueado. */
  amount: number;
}

export interface BlockBalanceResponse {
  id: string;
  status: CustomerStatus;
}

export type WithdrawPeriodType = "DAILY" | "WEEKLY" | "MONTHLY" | "HOURLY";

/** Configura saque automático via chave Pix cadastrada. */
export interface AutoWithdrawPixKeyInput {
  type: "DICT";
  periodType: WithdrawPeriodType;
  /** Dias do mês (DAILY) ou da semana (WEEKLY) em que o saque ocorre. */
  days: number[];
  keyPix: string;
}

/** Configura saque automático via dados bancários manuais. */
export interface AutoWithdrawManualInput {
  type: "MANU";
  periodType: WithdrawPeriodType;
  days: number[];
  accountHolderDocument: string;
  accountHolderName: string;
  account: string;
  accountType: "CC" | "OP";
  agency: string;
  ispb: string;
}

export type ConfigureAutoWithdrawInput = AutoWithdrawPixKeyInput | AutoWithdrawManualInput;

export interface ConfigureAutoWithdrawResponse {
  id: string;
}

export interface UpdateWebhookInput {
  /** URL http(s) que receberá as notificações. Envie null/"" para remover. */
  url: string | null;
  /** @deprecated Prefira `customers.updateSubaccountWebhook(id, ...)`. */
  customerId?: string;
}

export interface UpdateWebhookResponse {
  id: string;
}
