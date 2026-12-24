import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { signPayload } from "./lib/hmac";

/**
 * Outbound HMAC-SHA256 signed webhook dispatched to n8n when borrow requests
 * are created or change status.
 *
 * Security & data minimization:
 * - Signs `${timestamp}.${rawBody}` with N8N_WEBHOOK_SECRET.
 * - Sends ONLY fields required for notification (no full user profile/secrets).
 * - Logs queued/sent/failed visibility into `automationEvents`.
 */
export const dispatchLoanEvent = internalAction({
  args: {
    loanId: v.id("loans"),
    eventType: v.string(),
    recipientRole: v.union(v.literal("lender"), v.literal("borrower")),
    recipientEmail: v.string(),
    recipientName: v.string(),
    toolName: v.string(),
    status: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args) => {
    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL;
    const secret = process.env.N8N_WEBHOOK_SECRET;

    if (!webhookUrl || !secret) {
      await ctx.runMutation(internal.webhooks.recordAutomationEvent, {
        loanId: args.loanId,
        eventType: args.eventType,
        status: "failed",
        summary: "n8n webhook skipped: N8N_REQUEST_WEBHOOK_URL or N8N_WEBHOOK_SECRET not set",
        idempotencyKey: `${args.idempotencyKey}:missing-config`,
      });
      return { ok: false, reason: "missing_env" };
    }

    const payload = {
      idempotencyKey: args.idempotencyKey,
      eventType: args.eventType,
      loanId: args.loanId,
      toolName: args.toolName,
      status: args.status,
      startDate: args.startDate,
      endDate: args.endDate,
      recipientRole: args.recipientRole,
      recipientEmail: args.recipientEmail,
      recipientName: args.recipientName,
      occurredAt: new Date().toISOString(),
    };

    const rawBody = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signPayload(`${timestamp}.${rawBody}`, secret);

    let lastErr = "";
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-LendLoop-Timestamp": timestamp,
            "X-LendLoop-Signature": `sha256=${signature}`,
            "X-Idempotency-Key": args.idempotencyKey,
          },
          body: rawBody,
        });
        if (res.ok) {
          await ctx.runMutation(internal.webhooks.recordAutomationEvent, {
            loanId: args.loanId,
            eventType: args.eventType,
            status: "sent",
            summary: `Notification webhook delivered (${args.eventType}, attempt ${attempt})`,
            idempotencyKey: `${args.idempotencyKey}:sent`,
          });
          return { ok: true, attempt };
        }
        lastErr = `HTTP ${res.status}`;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : String(err);
      }
    }

    await ctx.runMutation(internal.webhooks.recordAutomationEvent, {
      loanId: args.loanId,
      eventType: args.eventType,
      status: "failed",
      summary: `Webhook failed after 3 attempts (${lastErr})`,
      idempotencyKey: `${args.idempotencyKey}:failed`,
    });
    return { ok: false, error: lastErr };
  },
});

export const recordAutomationEvent = internalMutation({
  args: {
    loanId: v.id("loans"),
    eventType: v.string(),
    status: v.union(v.literal("queued"), v.literal("sent"), v.literal("failed"), v.literal("acknowledged")),
    summary: v.string(),
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_idempotency_key", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .unique();
    if (existing) return existing._id;

    return await ctx.db.insert("automationEvents", {
      loanId: args.loanId,
      eventType: args.eventType,
      status: args.status,
      summary: args.summary,
      idempotencyKey: args.idempotencyKey,
      occurredAt: Date.now(),
    });
  },
});

export const listOverdueLoansInternal = internalQuery({
  args: {
    todayIso: v.string(), // YYYY-MM-DD
  },
  handler: async (ctx, args) => {
    const approved = await ctx.db
      .query("loans")
      .withIndex("by_status_end_date", (q) => q.eq("status", "approved"))
      .collect();

    const overdue = approved.filter((l) => l.endDate < args.todayIso);
    const results = [];
    for (const loan of overdue) {
      const idempotencyKey = `overdue:${loan._id}:${args.todayIso}`;
      // Skip if already reminded today.
      if (loan.lastReminderKey === idempotencyKey) continue;
      const tool = await ctx.db.get(loan.toolId);
      const borrower = await ctx.db.get(loan.borrowerId);
      results.push({
        loanId: loan._id,
        toolName: tool?.name ?? "Borrowed tool",
        borrowerEmail: borrower?.email ?? "",
        borrowerName: borrower?.displayName ?? "Borrower",
        endDate: loan.endDate,
        idempotencyKey,
      });
    }
    return results;
  },
});

export const markReminderSentInternal = internalMutation({
  args: {
    loanId: v.id("loans"),
    idempotencyKey: v.string(),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const existingEvent = await ctx.db
      .query("automationEvents")
      .withIndex("by_idempotency_key", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .unique();
    if (existingEvent) {
      return { duplicate: true, loanId: args.loanId };
    }

    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new Error("Loan not found.");
    }

    const now = Date.now();
    await ctx.db.patch(args.loanId, {
      lastReminderSentAt: now,
      lastReminderKey: args.idempotencyKey,
      reminderCount: loan.reminderCount + 1,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: args.loanId,
      eventType: "overdue_reminder",
      status: "acknowledged",
      summary: args.summary,
      idempotencyKey: args.idempotencyKey,
      occurredAt: now,
    });

    return { duplicate: false, loanId: args.loanId, sentAt: now };
  },
});
