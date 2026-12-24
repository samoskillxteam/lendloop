import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { verifySignature } from "./lib/hmac";

const http = httpRouter();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Inbound n8n endpoint #1: fetch overdue approved loans not yet reminded today.
 * Authenticated with HMAC-SHA256 over `${timestamp}.${canonicalQuery}`.
 */
http.route({
  path: "/api/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.N8N_WEBHOOK_SECRET ?? "";
    const timestamp = request.headers.get("X-LendLoop-Timestamp") ?? "";
    const signature = request.headers.get("X-LendLoop-Signature") ?? "";
    const url = new URL(request.url);
    const todayIso = url.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);

    const check = await verifySignature(`GET:/api/n8n/overdue-loans?date=${todayIso}`, timestamp, signature, secret);
    if (!check.valid) {
      return jsonResponse({ error: check.reason ?? "Invalid signature" }, 401);
    }

    const loans = await ctx.runQuery(internal.webhooks.listOverdueLoansInternal, { todayIso });
    return jsonResponse({ date: todayIso, count: loans.length, loans });
  }),
});

/**
 * Inbound n8n endpoint #2: idempotent reminder status write-back.
 * Authenticated with HMAC-SHA256 over `${timestamp}.${rawBody}`.
 */
http.route({
  path: "/api/n8n/overdue-ack",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.N8N_WEBHOOK_SECRET ?? "";
    const timestamp = request.headers.get("X-LendLoop-Timestamp") ?? "";
    const signature = request.headers.get("X-LendLoop-Signature") ?? "";
    const rawBody = await request.text();

    const check = await verifySignature(rawBody, timestamp, signature, secret);
    if (!check.valid) {
      return jsonResponse({ error: check.reason ?? "Invalid signature" }, 401);
    }

    let parsed: { loanId?: string; idempotencyKey?: string; summary?: string };
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    if (!parsed.loanId || !parsed.idempotencyKey) {
      return jsonResponse({ error: "loanId and idempotencyKey are required" }, 400);
    }

    const result = await ctx.runMutation(internal.webhooks.markReminderSentInternal, {
      loanId: parsed.loanId as Id<"loans">,
      idempotencyKey: parsed.idempotencyKey,
      summary: parsed.summary ?? "Overdue reminder sent via n8n workflow",
    });

    return jsonResponse({ ok: true, ...result });
  }),
});

export default http;
