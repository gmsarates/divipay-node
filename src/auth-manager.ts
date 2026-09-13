import { AxiosInstance } from "axios";
import { LoginCredentials, LoginResponse } from "./types/auth";

export interface DivipayAuthManagerConfig {
  credentials: LoginCredentials;
  http: AxiosInstance;
  /**
   * Margem de segurança (em segundos) subtraída de `expireOn` para decidir
   * quando renovar. Evita usar um token que expira no meio de uma
   * requisição em andamento. Padrão: 60s.
   */
  refreshMarginSeconds?: number;
}

interface CachedToken {
  token: string;
  /** Timestamp (epoch ms) a partir do qual o token é considerado expirado, já com a margem de segurança aplicada. */
  refreshAt: number;
  /** `expireOn` original retornado pela API, sem margem — só para inspeção/log. */
  expiresOn: Date;
}

/**
 * Cuida de toda a autenticação com a DiviPay de forma isolada:
 * - Faz `POST /api/auth` (login) apenas quando necessário.
 * - Guarda o token em memória junto com o `expireOn` retornado pela API.
 * - Antes de cada requisição, verifica se o token ainda é válido; se estiver
 *   perto de expirar (ou já ter expirado), reautentica automaticamente
 *   antes de devolver o token.
 * - Deduplica logins concorrentes: se várias chamadas pedirem o token ao
 *   mesmo tempo com o cache vencido, apenas uma chamada de login é feita.
 *
 * Não expõe o token diretamente para o resto da aplicação — só
 * `getValidToken()` (usado internamente pelo `DivipayHttpClient`) e
 * `getCachedExpiry()` para inspeção/observabilidade.
 */
export class DivipayAuthManager {
  private readonly http: AxiosInstance;
  private readonly credentials: LoginCredentials;
  private readonly refreshMarginMs: number;

  private cached: CachedToken | null = null;
  private pendingLogin: Promise<CachedToken> | null = null;

  constructor(config: DivipayAuthManagerConfig) {
    this.http = config.http;
    this.credentials = config.credentials;
    this.refreshMarginMs = (config.refreshMarginSeconds ?? 60) * 1000;
  }

  /**
   * Retorna um token válido, autenticando (ou reautenticando) se
   * necessário. É seguro chamar isso concorrentemente de vários lugares —
   * apenas um login real acontece por vez.
   */
  async getValidToken(): Promise<string> {
    if (this.isCacheValid()) {
      return this.cached!.token;
    }
    return this.authenticate();
  }

  /**
   * Força uma nova autenticação, ignorando o cache atual. Use se você
   * quiser validar credenciais antecipadamente (ex: healthcheck de boot),
   * ou depois de um 401 inesperado (o `DivipayHttpClient` já faz isso
   * sozinho).
   */
  async forceReauthenticate(): Promise<string> {
    this.invalidate();
    return this.authenticate();
  }

  /** Descarta o token em cache, forçando login na próxima chamada. */
  invalidate(): void {
    this.cached = null;
  }

  /** `expireOn` (Date) do token atualmente em cache, se houver. Útil para logs/observabilidade. */
  getCachedExpiry(): Date | null {
    return this.cached?.expiresOn ?? null;
  }

  private isCacheValid(): boolean {
    return this.cached !== null && this.cached.refreshAt > Date.now();
  }

  private authenticate(): Promise<string> {
    if (!this.pendingLogin) {
      this.pendingLogin = this.login().finally(() => {
        this.pendingLogin = null;
      });
    }
    return this.pendingLogin.then((cached) => cached.token);
  }

  private async login(): Promise<CachedToken> {
    const { data } = await this.http.post<LoginResponse>("/api/auth", this.credentials);

    // Preferimos `expireOn` (data/hora absoluta reportada pela própria API)
    // em vez de só somar `expireIn` ao relógio local — isso evita drift se
    // o processo ficar muito tempo de pé ou o clock local desviar um
    // pouco. Se `expireOn` vier ausente/inválido (contrato muda, ambiente
    // de teste, etc.), caímos de volta para `expireIn` como segurança.
    const expiresOn = this.resolveExpiry(data);
    const refreshAt = expiresOn.getTime() - this.refreshMarginMs;

    this.cached = { token: data.token, refreshAt, expiresOn };
    return this.cached;
  }

  private resolveExpiry(data: LoginResponse): Date {
    const parsed = data.expireOn ? new Date(data.expireOn) : null;
    if (parsed && !Number.isNaN(parsed.getTime())) {
      return parsed;
    }
    return new Date(Date.now() + data.expireIn * 1000);
  }
}
