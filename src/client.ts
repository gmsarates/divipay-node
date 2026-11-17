import axios, { AxiosInstance, AxiosRequestConfig, isAxiosError } from "axios";
import { CardEncryptionPadding } from "./card-crypto";
import { DivipayAuthManager } from "./auth-manager";
import { DivipayApiError } from "./errors";
import { LoginResponse } from "./types/auth";
import { DivipayEnvironment } from "./types/common";

const BASE_URLS: Record<DivipayEnvironment, string> = {
  sandbox: "https://pay-sandbox.hge.app",
  production: "https://api.divipay.com.br",
};

export interface DivipayClientConfig {
  /** client_id obtido no painel da DiviPay. */
  clientId: string;
  /** client_secret obtido no painel da DiviPay. */
  clientSecret: string;
  /** "sandbox" ou "production". Padrão: "production". */
  environment?: DivipayEnvironment;
  /** Sobrescreve a base URL calculada por `environment`, se necessário. */
  baseUrl?: string;
  /** Timeout de requisição em ms. Padrão: 15000. */
  timeoutMs?: number;
  /**
   * Margem de segurança (em segundos) subtraída do `expireOn` retornado
   * pela API para decidir quando reautenticar. Padrão: 60s.
   */
  refreshMarginSeconds?: number;
  /** Padding RSA do cartão criptografado em `creditCard.charge`. Padrão: "oaep". */
  cardPadding?: CardEncryptionPadding;
}

/**
 * Cliente HTTP de baixo nível: delega toda a autenticação ao
 * `DivipayAuthManager` (login único + fica de olho no `expireOn` para saber
 * se precisa renovar antes da próxima chamada) e padroniza erros em
 * `DivipayApiError`. Os recursos de alto nível (pix, creditCard, customers,
 * etc.) usam esse client internamente — normalmente você não chama
 * `request()` diretamente.
 */
export class DivipayHttpClient {
  private readonly http: AxiosInstance;
  private readonly auth: DivipayAuthManager;

  constructor(config: DivipayClientConfig) {
    if (!config.clientId || !config.clientSecret) {
      throw new Error("DivipayHttpClient: clientId e clientSecret são obrigatórios.");
    }
    const baseURL = config.baseUrl ?? BASE_URLS[config.environment ?? "production"];
    this.http = axios.create({
      baseURL,
      timeout: config.timeoutMs ?? 15_000,
      headers: { "Content-Type": "application/json" },
    });
    this.auth = new DivipayAuthManager({
      http: this.http,
      credentials: { client_id: config.clientId, client_secret: config.clientSecret },
      refreshMarginSeconds: config.refreshMarginSeconds,
    });
  }

  /**
   * Força uma nova autenticação (POST /api/auth), ignorando qualquer token
   * em cache. Normalmente desnecessário: o client autentica uma vez e
   * depois só reautentica sozinho quando o `expireOn` estiver perto de
   * vencer.
   */
  async login(): Promise<{ token: string; expiresOn: Date | null }> {
    const token = await this.auth.forceReauthenticate();
    return { token, expiresOn: this.auth.getCachedExpiry() };
  }

  /** `expireOn` do token atualmente em cache, se já houve login. */
  get tokenExpiresOn(): Date | null {
    return this.auth.getCachedExpiry();
  }

  /** Executa uma requisição autenticada e normaliza erros em `DivipayApiError`. */
  async request<T>(config: AxiosRequestConfig & { retryOn401?: boolean }): Promise<T> {
    const { retryOn401 = true, ...axiosConfig } = config;
    const token = await this.auth.getValidToken();
    try {
      const response = await this.http.request<T>({
        ...axiosConfig,
        headers: {
          ...axiosConfig.headers,
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (err) {
      if (isAxiosError(err)) {
        if (err.response?.status === 401 && retryOn401) {
          // O servidor recusou o token mesmo achando que era válido
          // localmente (ex: revogado do outro lado, clock drift). Força
          // reautenticação e tenta uma única vez a mais.
          this.auth.invalidate();
          return this.request<T>({ ...config, retryOn401: false });
        }
        throw new DivipayApiError(
          err.response?.data?.message ?? err.message ?? "Erro na requisição à API DiviPay",
          {
            status: err.response?.status,
            body: err.response?.data,
            method: axiosConfig.method,
            url: axiosConfig.url,
          },
        );
      }
      throw err;
    }
  }
}
