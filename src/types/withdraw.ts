export type WithdrawStatus = "PENDING" | "FINISHED" | "PROCESSING" | "CANCELED";
export type WithdrawType = "DICT" | "MANU" | "BILLET";

export interface WithdrawViaPixKeyInput {
  type: "DICT";
  /** Id da sub-conta. Se omitido, usa o cliente autenticado. */
  customerId?: string;
  amount: number;
  keyPix: string;
  /**
   * Token retornado por `withdraws.validatePixKey`, garantindo que a chave
   * foi validada previamente.
   */
  consultId?: string;
}

export interface WithdrawViaManualAccountInput {
  type: "MANU";
  customerId?: string;
  accountHolderDocument: string;
  accountHolderName: string;
  amount: number;
  account: string;
  accountType: "CC" | "OP";
  agency: string;
  ispb: string;
}

export interface WithdrawViaBilletInput {
  type: "BILLET";
  customerId?: string;
  amount: number;
  billetCode: string;
}

export type CreateWithdrawInput =
  | WithdrawViaPixKeyInput
  | WithdrawViaManualAccountInput
  | WithdrawViaBilletInput;

export interface CreateWithdrawResponse {
  id: string;
  status: number;
}

export interface ListWithdrawsParams {
  limit?: number;
  offset?: number;
  customerId?: string;
}

export interface WithdrawSummary {
  id: string;
  status: WithdrawStatus;
  amount: string;
}

export interface ValidatePixKeyParams {
  /** Chave Pix a validar: CPF, CNPJ, e-mail, telefone ou chave aleatória. */
  key: string;
  customerId?: string;
}

export interface ValidatePixKeyResponse {
  name: string;
  /** CPF/CNPJ parcialmente mascarado. */
  document: string;
  key: string;
  ispb: string;
  /** Envie de volta como `consultId` ao criar o saque. */
  consultToken?: string;
}

export interface WithdrawDetail {
  id: string;
  status: WithdrawStatus;
  amount: string;
  createdAt: string;
  type: WithdrawType;
  description?: string;
  customerId?: string;
  fileName?: string;
  billetCode?: string;
}
