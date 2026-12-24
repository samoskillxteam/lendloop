/**
 * HMAC-SHA256 helpers using Web Crypto API so signing and verification work
 * natively inside Convex runtime (no Node-only dependencies needed).
 */

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function signPayload(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toHex(sig);
}

export async function verifySignature(
  rawBody: string,
  timestamp: string,
  providedSignature: string,
  secret: string,
  maxSkewSeconds = 300,
): Promise<{ valid: boolean; reason?: string }> {
  if (!secret) return { valid: false, reason: "Missing webhook secret" };
  if (!timestamp || !providedSignature) {
    return { valid: false, reason: "Missing timestamp or signature header" };
  }
  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) {
    return { valid: false, reason: "Invalid timestamp format" };
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > maxSkewSeconds) {
    return { valid: false, reason: "Timestamp outside replay window" };
  }

  const signedMessage = `${timestamp}.${rawBody}`;
  const expected = await signPayload(signedMessage, secret);
  const normalized = providedSignature.replace(/^sha256=/i, "").trim().toLowerCase();
  if (!timingSafeEqual(expected, normalized)) {
    return { valid: false, reason: "Signature mismatch" };
  }
  return { valid: true };
}
