import { ChargeItem, ClientInformation } from "./common";

/** Quem absorve a taxa da cobrança Pix quando ela é paga na modalidade cartão. */
export type PixFeeType = "FROM_PAYER" | "FROM_CUSTOMER";

/** Corpo de POST /api/charge/pix. */
export interface CreatePixChargeInput {
  /**
   * Identificador da sub-conta na plataforma. Se omitido, usa a conta do
   * cliente autenticado.
   */
  customerId?: string;
  /**
   * Responsável pela taxa da cobrança. FROM_PAYER repassa a taxa ao pagador;
   * FROM_CUSTOMER (padrão da API) faz o recebedor absorver a taxa.
   */
  feeType?: PixFeeType;
  /** Taxa fixa cobrada do cliente. Valor negativo inverte o split. */
  fee?: string;
  /** Valor da cobrança, com casas decimais separadas por ponto. */
  amount: number;
  /** Descrição da cobrança. Máximo de 25 caracteres. */
  description: string;
  /** Identificador da cobrança no seu sistema (idempotência lógica no seu lado). */
  referenceId: string;
  /** URL que receberá a notificação de pagamento via webhook. */
  callbackUrl: string;
  /** Tempo de expiração da cobrança Pix, em segundos. */
  expirationSeconds: number;
  client: ClientInformation;
  itens: ChargeItem[];
}

/**
 * A DiviPay não publica o schema de resposta de criação/consulta de cobrança
 * Pix no OpenAPI (apenas a descrição textual do endpoint). O retorno é
 * tipado de forma aberta aqui — inspecione a resposta real (ex: logando
 * `charge.raw`) e estenda esse tipo no seu projeto se quiser algo mais
 * estrito.
 */
export type PixChargeResponse = Record<string, unknown>;

/** Query params de PUT /api/charge/{chargeId}/pix/refund. */
export interface RefundPixChargeParams {
  /**
   * Se true, o valor devolvido é enviado para a conta principal (taxas
   * voltam a ser aplicadas).
   */
  mainRefund?: boolean;
  /** Valor a devolver. Se omitido, devolve o valor total da cobrança. */
  amount?: string;
}
