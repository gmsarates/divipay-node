/**
 * Tipos compartilhados entre os recursos da API DiviPay.
 * Espelham fielmente os schemas do OpenAPI da DiviPay (info.title: "Api para
 * integração com a DiviPay", version consultada: 1.292.1).
 */

/** Ambiente de execução: define a base URL usada pelo cliente. */
export type DivipayEnvironment = "sandbox" | "production";

/** Dados do pagador/cliente final de uma cobrança (usado em Pix, cartão e Mercado Pago). */
export interface ClientInformation {
  /** Nome do cliente. Máximo de 255 caracteres. */
  name: string;
  /** Telefone do cliente. Somente números. DDD + Celular. Ex: "11999999999" */
  phone: string;
  /** Fingerprint do dispositivo do cliente, usado por antifraude. */
  fingerprint: string;
  /** CPF ou CNPJ do cliente. Somente números. */
  document: string;
  /** E-mail do cliente. Máximo de 255 caracteres. */
  email?: string;
  /** IP do cliente autenticado realizando o pagamento. */
  ip?: string;
}

/** Item de uma cobrança Pix ou de link de pagamento. */
export interface ChargeItem {
  /** Nome do item. Máximo de 255 caracteres. */
  name: string;
  /** Quantidade do item. */
  quantity: number;
  /** Valor unitário do item. */
  unitPrice: number;
  /**
   * Percentual da taxa na hora de realizar a splitagem da venda (ex: 1.99 = 1,99%).
   * Relevante apenas para contas com sub-contas.
   */
  feePercent: number;
}

/** Item de uma cobrança de cartão de crédito (feePercent é exigido pela API). */
export interface CreditCardChargeItem {
  /** Nome do item. Máximo de 255 caracteres. */
  name: string;
  /** Quantidade do item. */
  quantity: number;
  /** Valor unitário do item. */
  unitPrice: number;
  /** Percentual da taxa de split. A API exige o campo, mesmo sem split (use 0). */
  feePercent: number;
}

/** Endereço de entrega, exigido em cobranças de link e cartão de crédito. */
export interface ShippingAddressInformation {
  /** CEP do endereço. Somente números. */
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  /** Sigla do estado (UF). */
  state: string;
}

/** Endereço genérico usado no cadastro de sub-contas. */
export interface AddressDTO {
  street: string;
  streetNumber: string;
  complement: string;
  neighborhood: string;
  cep: string;
}

/** Responsável legal, obrigatório quando a sub-conta é uma pessoa jurídica (CNPJ). */
export interface ResponsableDTO {
  name: string;
  /** CPF ou CNPJ do responsável. */
  document: string;
  phone: string;
  /** Data de nascimento (ISO 8601). */
  birthDate: string;
  /** RG ou Inscrição Estadual. */
  secondDocument?: string;
  email: string;
  address: AddressDTO;
}

/** Chave Pix vinculada a uma sub-conta para recebimento automático de split. */
export interface AccountPixDTO {
  keyPix: string;
  /** CPF ou CNPJ do titular da chave Pix (validação de segurança). */
  document: string;
}

/** Resposta paginada por cursor, usada em /api/movements. */
export interface CursorPage<T> {
  data: T[];
  nextCursor?: string | null;
  hasMore: boolean;
}
