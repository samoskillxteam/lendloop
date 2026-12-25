import { internalMutation } from "./_generated/server";

function isoDaysFromNow(offsetDays: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Idempotent CLI-only demo seed for Samson Nnah's Workplace.
 * Run with: npx convex run seed:seedDemoData
 *
 * Uses `internalMutation` so unauthenticated/browser clients can never trigger seeding.
 */
export const seedDemoData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const ensureUser = async (
      clerkUserId: string,
      email: string,
      displayName: string,
      role: "admin" | "user",
      trustedLender: boolean,
    ) => {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .unique();
      if (existing) return existing;
      const id = await ctx.db.insert("users", {
        clerkUserId,
        email,
        displayName,
        role,
        trustedLender,
        createdAt: now,
        updatedAt: now,
      });
      return (await ctx.db.get(id))!;
    };

    const samsonAdmin = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "me@samsonnnah.name.ng"))
      .unique();

    const lender = await ensureUser(
      "seed_user_amaka",
      "amaka.neighbor@example.com",
      "Amaka Okafor (Samson Nnah's Workplace)",
      "user",
      true,
    );
    const borrower = await ensureUser(
      "seed_user_david",
      "david.borrower@example.com",
      "David Bello (Samson Nnah's Workplace)",
      "user",
      false,
    );

    const sampleTools = [
      {
        name: "DeWalt 20V Cordless Hammer Drill",
        category: "power_tools",
        condition: "good",
        description: "Includes two 5Ah batteries, charger, and masonry bit set. Ideal for home shelving and light concrete work.",
        owner: lender,
      },
      {
        name: "4-Person Waterproof Camping Tent",
        category: "camping",
        condition: "new",
        description: "Quick-pitch dome tent with rainfly, stakes, and carry bag. Fits four sleeping mats comfortably.",
        owner: lender,
      },
      {
        name: "Electric Pressure Washer (2000 PSI)",
        category: "garden",
        condition: "good",
        description: "Great for driveways, patios, and outdoor tiles. Comes with 25ft hose and 3 quick-connect nozzles.",
        owner: samsonAdmin ?? lender,
      },
      {
        name: "Heavy-Duty Stand Mixer (5QT)",
        category: "kitchen",
        condition: "good",
        description: "Stainless bowl with dough hook, whisk, and flat beater. Please wipe clean before return.",
        owner: lender,
      },
      {
        name: "120-Piece Mechanic Socket & Wrench Set",
        category: "hand_tools",
        condition: "fair",
        description: "Metric and imperial sockets in a hard carrying case with torque ratchet.",
        owner: samsonAdmin ?? lender,
      },
      {
        name: "OBD2 Automotive Diagnostic Scanner",
        category: "automotive",
        condition: "good",
        description: "Reads and clears check-engine fault codes for most vehicles built after 1996.",
        owner: lender,
      },
    ];

    const existingTools = await ctx.db.query("tools").collect();
    const byName = new Map(existingTools.map((t) => [t.name, t]));
    let toolsAdded = 0;

    for (const item of sampleTools) {
      if (byName.has(item.name)) continue;
      const toolId = await ctx.db.insert("tools", {
        name: item.name,
        category: item.category,
        condition: item.condition,
        description: item.description,
        ownerId: item.owner._id,
        ownerClerkId: item.owner.clerkUserId,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
      byName.set(item.name, (await ctx.db.get(toolId))!);
      toolsAdded += 1;
    }

    let loansAdded = 0;
    const drill = byName.get("DeWalt 20V Cordless Hammer Drill");
    if (drill) {
      const existingLoan = await ctx.db
        .query("loans")
        .withIndex("by_tool", (q) => q.eq("toolId", drill._id))
        .first();
      if (!existingLoan) {
        const overdueLoanId = await ctx.db.insert("loans", {
          toolId: drill._id,
          lenderId: lender._id,
          borrowerId: borrower._id,
          startDate: isoDaysFromNow(-7),
          endDate: isoDaysFromNow(-3),
          status: "approved",
          reminderCount: 0,
          createdAt: now - 7 * 86400000,
          updatedAt: now - 6 * 86400000,
        });
        await ctx.db.insert("automationEvents", {
          loanId: overdueLoanId,
          eventType: "request_approved",
          status: "sent",
          summary: "Seeded demo event: approval webhook signed with HMAC-SHA256",
          idempotencyKey: `seed:loan:${overdueLoanId}:approved`,
          occurredAt: now - 6 * 86400000,
        });
        loansAdded += 1;
      }
    }

    const washer = byName.get("Electric Pressure Washer (2000 PSI)");
    if (washer) {
      const existingWasherLoan = await ctx.db
        .query("loans")
        .withIndex("by_tool", (q) => q.eq("toolId", washer._id))
        .first();
      if (!existingWasherLoan) {
        const pendingLoanId = await ctx.db.insert("loans", {
          toolId: washer._id,
          lenderId: washer.ownerId,
          borrowerId: borrower._id,
          startDate: isoDaysFromNow(1),
          endDate: isoDaysFromNow(4),
          status: "pending",
          reminderCount: 0,
          createdAt: now - 3600000,
          updatedAt: now - 3600000,
        });
        await ctx.db.insert("automationEvents", {
          loanId: pendingLoanId,
          eventType: "request_created",
          status: "queued",
          summary: "Seeded demo event: awaiting lender approval",
          idempotencyKey: `seed:loan:${pendingLoanId}:created`,
          occurredAt: now - 3600000,
        });
        loansAdded += 1;
      }
    }

    return {
      workspace: "Samson Nnah's Workplace",
      toolsAdded,
      loansAdded,
      totalTools: byName.size,
      note: "Run n8n workflow 02 (Overdue Reminders) to test reminders + idempotency against the overdue drill loan.",
    };
  },
});
