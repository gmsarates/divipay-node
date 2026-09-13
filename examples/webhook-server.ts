import express from "express";
import { parseWebhookPayload, verifyWebhookSignature } from "../src";

const app = express();

// Importante: capture o corpo BRUTO (não use express.json() aqui), pois a
// verificação de assinatura precisa dos bytes exatos recebidos.
app.post(
  "/webhooks/divipay",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const rawBody: Buffer = req.body;

    // ATENÇÃO: nome do header e algoritmo abaixo são um placeholder — a
    // DiviPay não documenta publicamente o esquema de assinatura no
    // OpenAPI consultado. Confirme com o time da DiviPay o header real
    // (ex: "x-divipay-signature") e o algoritmo/encoding antes de confiar
    // nessa verificação em produção.
    const signature = req.header("x-divipay-signature");
    const isValid = verifyWebhookSignature(
      rawBody,
      signature,
      process.env.DIVIPAY_WEBHOOK_SECRET!,
      { algorithm: "sha256", encoding: "hex" },
    );

    if (!isValid) {
      return res.status(401).send("Assinatura inválida");
    }

    const event = parseWebhookPayload(rawBody);
    console.log("Evento recebido da DiviPay:", event);

    // Responda 200 rápido; processe o evento de forma assíncrona/idempotente
    // (ex: usando `referenceId`/`id` da cobrança para não processar duas vezes).
    res.sendStatus(200);
  },
);

app.listen(3000, () => console.log("Webhook ouvindo em :3000"));
