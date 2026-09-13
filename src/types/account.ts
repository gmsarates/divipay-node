export interface AccountBalance {
  id: string;
  name: string;
  /** Saldo disponível. */
  balance: number;
  /** Saldo bloqueado. */
  balanceBlocked: number;
  /** Saldo travado. */
  balanceLocked: number;
}

export type MovementType = "CREDIT_CARD" | "DEBIT_CARD" | "PIX" | "CASH" | "TICKET";
export type MovementStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "CHARGEBACK";
export type CardFlag =
  | "MASTERCARD"
  | "VISA"
  | "VISA_ELECTRON"
  | "ELO"
  | "AMEX"
  | "HIPERCARD"
  | "DINERS"
  | "DISCOVER"
  | "AURA"
  | "JCB"
  | "MAESTRO"
  | "CABAL"
  | "CREDZ"
  | "BRASILCARD"
  | "BACEN"
  | "OUTROS"
  | "PLENOCARD"
  | "PERSONALCARD";

export interface ListMovementsParams {
  /** Registros por página (1-1000). */
  limit: number;
  /** Cursor de paginação (UUID do último item da página anterior). */
  cursor?: string;
  /** Data inicial (ISO 8601), ex: "2026-01-01". */
  initialDate: string;
  /** Data final (ISO 8601), ex: "2026-01-31". */
  finalDate: string;
  status?: MovementStatus;
  type?: MovementType;
  terminalId?: string;
  transactionCode?: string;
  flagCard?: CardFlag;
  installments?: "parceled" | "cash";
  /** UUID da sub-conta. */
  customerId?: string;
}

export interface MovementItem {
  id: string;
  transactionCode: string;
  date: string;
  /** Valor bruto. */
  amount: number;
  /** Valor líquido. */
  amountLiquid: number;
  taxes: number;
  type: string;
  status: string;
  terminalNumber?: string | null;
  flagCard?: string | null;
  installmentCount?: number | null;
  nsu?: string | null;
  authorizationCode?: string | null;
  payerName?: string | null;
  /** Documento do pagador, mascarado. */
  payerDocument?: string | null;
}

export interface MovementsPage {
  data: MovementItem[];
  nextCursor?: string | null;
  hasMore: boolean;
}
