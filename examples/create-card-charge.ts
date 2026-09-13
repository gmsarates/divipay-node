import { DivipayApiError } from "../src";
import { DivipayClient } from "../src";

async function main() {
  const divipay = new DivipayClient({
    clientId: process.env.DIVIPAY_CLIENT_ID!,
    clientSecret: process.env.DIVIPAY_CLIENT_SECRET!,
    environment: "sandbox",
  });

  const client = {
    name: "Maria Souza",
    phone: "11988887777",
    document: "98765432100",
    fingerprint: "device-fingerprint-do-cliente",
    email: "maria@exemplo.com",
  };

  // 1) Primeira cobrança: salva o cartão para cobranças futuras (ex: nas
  // próximas renovações de uma assinatura você usa só o cardToken).
  try {
    const saved = await divipay.creditCard.saveCard({
      cardNumber: "4111111111111111",
      holder: "MARIA SOUZA",
      expirationDate: "12/2028",
      securityCode: "123",
    });

    const charge = await divipay.creditCard.create({
      amount: 99.9,
      description: "Plano anual",
      referenceId: `sub_${Date.now()}`,
      installments: 1,
      itens: [{ name: "Plano Pro - anual", quantity: 1, unitPrice: 99.9 }],
      card: { cardToken: saved.cardToken },
      client,
    });

    console.log("Cobrança criada:", charge);
  } catch (err) {
    if (err instanceof DivipayApiError && err.isPreconditionFailed) {
      console.error("Pagamento recusado pelo emissor/antifraude:", err.body);
      return;
    }
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
