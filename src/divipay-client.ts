import { DivipayClientConfig, DivipayHttpClient } from "./client";
import { AccountResource } from "./resources/account";
import { ChargesResource } from "./resources/charges";
import { CreditCardResource } from "./resources/credit-card";
import { CustomersResource } from "./resources/customers";
import { MercadoPagoResource } from "./resources/mercado-pago";
import { PixResource } from "./resources/pix";
import { WithdrawsResource } from "./resources/withdraws";

/**
 * Cliente principal da lib. Uso típico:
 *
 * ```ts
 * const divipay = new DivipayClient({
 *   clientId: process.env.DIVIPAY_CLIENT_ID!,
 *   clientSecret: process.env.DIVIPAY_CLIENT_SECRET!,
 *   environment: "sandbox",
 * });
 *
 * const charge = await divipay.pix.create({ ... });
 * ```
 *
 * O login (POST /api/auth) é feito automaticamente na primeira chamada e
 * o token é renovado sozinho quando expira — não é preciso chamar
 * `divipay.login()` manualmente, a menos que você queira validar as
 * credenciais antecipadamente.
 */
export class DivipayClient {
  private readonly http: DivipayHttpClient;

  readonly pix: PixResource;
  readonly creditCard: CreditCardResource;
  readonly mercadoPago: MercadoPagoResource;
  readonly charges: ChargesResource;
  readonly customers: CustomersResource;
  readonly withdraws: WithdrawsResource;
  readonly account: AccountResource;

  constructor(config: DivipayClientConfig) {
    this.http = new DivipayHttpClient(config);
    this.pix = new PixResource(this.http);
    this.creditCard = new CreditCardResource(this.http, { padding: config.cardPadding });
    this.mercadoPago = new MercadoPagoResource(this.http);
    this.charges = new ChargesResource(this.http);
    this.customers = new CustomersResource(this.http);
    this.withdraws = new WithdrawsResource(this.http);
    this.account = new AccountResource(this.http);
  }

  /**
   * Força uma nova autenticação (POST /api/auth). Normalmente desnecessário
   * — o client autentica sozinho na primeira chamada e reautentica antes
   * do `expireOn` vencer.
   */
  login(): Promise<{ token: string; expiresOn: Date | null }> {
    return this.http.login();
  }

  /** `expireOn` do token atualmente em cache (null se ainda não autenticou). */
  get tokenExpiresOn(): Date | null {
    return this.http.tokenExpiresOn;
  }
}
