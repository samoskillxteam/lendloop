import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { getAuthenticatedUser, requireAdmin } from "./lib/rbac";
import { Doc } from "./_generated/dataModel";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function hydrateLoans(ctx: any, loans: Doc<"loans">[]) {
  const out = [];
  for (const loan of loans) {
    const [tool, lender, borrower, events] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.lenderId),
      ctx.db.get(loan.borrowerId),
      ctx.db
        .query("automationEvents")
        .withIndex("by_loan", (q: any) => q.eq("loanId", loan._id))
        .order("desc")
        .take(5),
    ]);
    out.push({
      _id: loan._id,
      toolId: loan.toolId,
      toolName: tool?.name ?? "Removed tool",
      toolCategory: tool?.category ?? "other",
      lenderName: lender?.displayName ?? "Neighbor",
      lenderTrusted: lender?.trustedLender ?? false,
      borrowerName: borrower?.displayName ?? "Neighbor",
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
      lastReminderSentAt: loan.lastReminderSentAt,
      reminderCount: loan.reminderCount,
      automationEvents: events.map((e: any) => ({
        _id: e._id,
        eventType: e.eventType,
        status: e.status,
        summary: e.summary,
        occurredAt: e.occurredAt,
      })),
    });
  }
  return out;
}

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listAllLoansForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const requestBorrow = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const borrower = await getAuthenticatedUser(ctx);
    if (!DATE_RE.test(args.startDate) || !DATE_RE.test(args.endDate)) {
      throw new Error("Dates must use YYYY-MM-DD format.");
    }
    if (args.endDate < args.startDate) {
      throw new Error("End date must be on or after start date.");
    }

    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isArchived) {
      throw new Error("Tool is no longer available.");
    }
    if (tool.ownerId === borrower._id) {
      throw new Error("You cannot request to borrow your own tool.");
    }

    const lender = await ctx.db.get(tool.ownerId);
    if (!lender) {
      throw new Error("Tool owner account not found.");
    }

    const now = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      lenderId: lender._id,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      reminderCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.webhooks.dispatchLoanEvent, {
      loanId,
      eventType: "request_created",
      recipientRole: "lender",
      recipientEmail: lender.email,
      recipientName: lender.displayName,
      toolName: tool.name,
      status: "pending",
      startDate: args.startDate,
      endDate: args.endDate,
      idempotencyKey: `loan:${loanId}:created`,
    });

    return loanId;
  },
});

export const respondToRequest = mutation({
  args: {
    loanId: v.id("loans"),
    decision: v.union(v.literal("approved"), v.literal("declined")),
  },
  handler: async (ctx, args) => {
    const actor = await getAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan request not found.");

    // Strict RBAC: only the lender (tool owner) or admin can approve/decline.
    if (actor.role !== "admin" && actor._id !== loan.lenderId) {
      throw new Error("Forbidden: only the tool owner can approve or decline this request.");
    }
    if (loan.status !== "pending") {
      throw new Error(`Cannot change status from '${loan.status}'.`);
    }

    await ctx.db.patch(loan._id, {
      status: args.decision,
      updatedAt: Date.now(),
    });

    const [tool, borrower] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.borrowerId),
    ]);

    await ctx.scheduler.runAfter(0, internal.webhooks.dispatchLoanEvent, {
      loanId: loan._id,
      eventType: `request_${args.decision}`,
      recipientRole: "borrower",
      recipientEmail: borrower?.email ?? "",
      recipientName: borrower?.displayName ?? "Borrower",
      toolName: tool?.name ?? "Tool",
      status: args.decision,
      startDate: loan.startDate,
      endDate: loan.endDate,
      idempotencyKey: `loan:${loan._id}:${args.decision}`,
    });

    return { loanId: loan._id, status: args.decision };
  },
});

export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const actor = await getAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan not found.");

    if (actor.role !== "admin" && actor._id !== loan.lenderId) {
      throw new Error("Forbidden: only the tool owner can mark a loan as returned.");
    }
    if (loan.status !== "approved") {
      throw new Error("Only approved loans can be marked as returned.");
    }

    await ctx.db.patch(loan._id, {
      status: "returned",
      updatedAt: Date.now(),
    });

    const [tool, borrower] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.borrowerId),
    ]);

    await ctx.scheduler.runAfter(0, internal.webhooks.dispatchLoanEvent, {
      loanId: loan._id,
      eventType: "loan_returned",
      recipientRole: "borrower",
      recipientEmail: borrower?.email ?? "",
      recipientName: borrower?.displayName ?? "Borrower",
      toolName: tool?.name ?? "Tool",
      status: "returned",
      startDate: loan.startDate,
      endDate: loan.endDate,
      idempotencyKey: `loan:${loan._id}:returned`,
    });

    return { loanId: loan._id, status: "returned" };
  },
});
