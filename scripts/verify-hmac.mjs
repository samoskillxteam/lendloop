import crypto from "node:crypto";
import assert from "node:assert/strict";

const secret = "test-secret-for-local-verification-only";
const timestamp = String(Math.floor(Date.now() / 1000));
const payload = JSON.stringify({ loanId: "loan_123", idempotencyKey: "overdue:loan_123:2026-12-24" });

const sig = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");

function verify(rawBody, ts, provided, sec, maxSkew = 300) {
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > maxSkew) return false;
  const expected = crypto.createHmac("sha256", sec).update(`${ts}.${rawBody}`).digest("hex");
  const norm = provided.replace(/^sha256=/i, "");
  return expected.length === norm.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(norm));
}

assert.equal(verify(payload, timestamp, `sha256=${sig}`, secret), true, "Valid signature should pass");
assert.equal(verify(payload + " ", timestamp, `sha256=${sig}`, secret), false, "Tampered body must fail");
assert.equal(verify(payload, String(Number(timestamp) - 600), `sha256=${sig}`, secret), false, "Expired replay must fail");
assert.equal(verify(payload, timestamp, `sha256=${sig}`, "wrong-secret"), false, "Wrong secret must fail");

console.log("HMAC verification checks passed (valid pass, tampered reject, replay reject, wrong-secret reject).");
