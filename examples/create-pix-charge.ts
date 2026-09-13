import { DivipayClient } from "../src";

async function main() {
  const divipay = new DivipayClient({
    clientId: process.env.DIVIPAY_CLIENT_ID!,
    clientSecret: process.env.DIVIPAY_CLIENT_SECRET!,
    environment: "sandbox",
  });

  const charge = await divipay.pix.create({
    amount: 49.9,
    description: "Assinatura mensal",
    referenceId: `sub_${Date.now()}`,
    callbackUrl: "https://minha-api.com/webhooks/divipay",
    expirationSeconds: 3600,
    client: {
      name: "João da Silva",
      phone: "11999999999",
      document: "12345678901",
      fingerprint: "device-fingerprint-do-cliente",
      email: "joao@exemplo.com",
    },
    itens: [
      {
        name: "Plano Pro - mensal",
        quantity: 1,
        unitPrice: 49.9,
        feePercent: 0,
      },
    ],
  });

  console.log("Cobrança Pix criada:", charge);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
