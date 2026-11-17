const test = require("node:test");
const assert = require("node:assert");
const { constants, generateKeyPairSync, privateDecrypt } = require("crypto");
const {
  parsePixCharge,
  parseCharge,
  normalizeChargeStatus,
  extractWebhookIdentifiers,
  encryptCard,
  generateAntiFraudId,
} = require("../dist");

const emv = "00020126580014br.gov.bcb.pix0136abc520400005303986540510.005802BR6304ABCD";

test("parsePixCharge acha id, copia e cola e QR em qualquer nível", () => {
  const charge = parsePixCharge({ data: { id: "ch_1", status: "PENDING", pix: { emv, qrCodeImage: "x".repeat(300) } } });
  assert.strictEqual(charge.id, "ch_1");
  assert.strictEqual(charge.copyPaste, emv);
  assert.strictEqual(charge.qrCodeImage, `data:image/png;base64,${"x".repeat(300)}`);
  assert.strictEqual(charge.status, "PENDING");
});

test("normalizeChargeStatus", () => {
  assert.strictEqual(normalizeChargeStatus({ status: "PAID" }), "PAID");
  assert.strictEqual(normalizeChargeStatus({ status: "CANCELED" }), "CANCELED");
  assert.strictEqual(normalizeChargeStatus({}), "PENDING");
});

test("extractWebhookIdentifiers", () => {
  const ids = extractWebhookIdentifiers({ event: "paid", data: { id: "ch_12345678", referenceId: "abcd-1234-efgh" } });
  assert.ok(ids.includes("ch_12345678") && ids.includes("abcd-1234-efgh"));
});

test("encryptCard com chave PEM ou base64 puro", () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const card = { cardNumber: "4111111111111111", holder: "A", expirationDate: "12/2030", securityCode: "123" };
  const enc = encryptCard(card, pem.replace(/-----[^-]+-----|\s/g, ""), "oaep");
  const open = privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING }, Buffer.from(enc, "base64"));
  assert.deepStrictEqual(JSON.parse(open.toString()), card);
  assert.ok(encryptCard(card, pem, "pkcs1"));
  assert.match(generateAntiFraudId(), /^af_\d+_/);
});

test("parseCharge interpreta a resposta genérica (Pix, cartão ou link)", () => {
  const c = parseCharge({ id: "x1", status: "PAID", amount: 100, referenceId: "pedido-123", chargeType: "PIX", paidAt: "2024-11-04T15:30:00.000Z" });
  assert.strictEqual(c.status, "PAID");
  assert.strictEqual(c.amount, 100);
  assert.strictEqual(c.referenceId, "pedido-123");
  assert.strictEqual(c.chargeType, "PIX");
  assert.strictEqual(c.paidAt.toISOString(), "2024-11-04T15:30:00.000Z");
});

test("normalizeChargeStatus cobre os status da doc de consulta", () => {
  for (const [entrada, esperado] of [["PENDING", "PENDING"], ["PAID", "PAID"], ["CANCELED", "CANCELED"], ["EXPIRED", "EXPIRED"], ["REFUNDED", "REFUNDED"], ["APPROVED", "PAID"]]) {
    assert.strictEqual(normalizeChargeStatus({ status: entrada }), esperado);
  }
});
