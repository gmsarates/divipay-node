/**
 * Erro lançado para qualquer resposta não-2xx da API DiviPay.
 * Preserva status HTTP, corpo da resposta e a URL/método chamados,
 * para facilitar log e tratamento (ex: 401 -> reautenticar, 429 -> retry).
 */
export class DivipayApiError extends Error {
  public readonly status?: number;
  public readonly body: unknown;
  public readonly method?: string;
  public readonly url?: string;

  constructor(message: string, opts: { status?: number; body?: unknown; method?: string; url?: string }) {
    super(message);
    this.name = "DivipayApiError";
    this.status = opts.status;
    this.body = opts.body;
    this.method = opts.method;
    this.url = opts.url;
  }

  /** 401 — token ausente/expirado/inválido. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /** 403 — acesso negado (permissão da API não habilitada para o recurso). */
  get isForbidden(): boolean {
    return this.status === 403;
  }

  /** 412 — pré-condição falhou (comum em cobranças de cartão recusadas). */
  get isPreconditionFailed(): boolean {
    return this.status === 412;
  }

  /** 429 — limite de requisições simultâneas excedido. */
  get isRateLimited(): boolean {
    return this.status === 429;
  }
}
