import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertOwnerOrAdmin, getAuthenticatedUser } from "./lib/rbac";

const ALLOWED_CATEGORIES = new Set([
  "power_tools",
  "garden",
  "kitchen",
  "camping",
  "hand_tools",
  "automotive",
  "other",
]);
const ALLOWED_CONDITIONS = new Set(["new", "good", "fair", "worn"]);

function sanitizeText(input: string, maxLen: number, fieldName: string): string {
  const cleaned = input.trim().replace(/\s+/g, " ");
  if (!cleaned) {
    throw new Error(`${fieldName} is required.`);
  }
  if (cleaned.length > maxLen) {
    throw new Error(`${fieldName} must be ${maxLen} characters or fewer.`);
  }
  return cleaned;
}

/**
 * PUBLIC read-only catalog.
 * Strict data minimization: returns ONLY name and category (zero owner details).
 */
export const listPublicCatalog = query({
  args: {},
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_active", (q) => q.eq("isArchived", false))
      .collect();

    return tools.map((t) => ({
      _id: t._id,
      name: t.name,
      category: t.category,
    }));
  },
});

/**
 * Authenticated browse view with availability status and trusted-lender badge.
 */
export const listAllForMembers = query({
  args: {
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await getAuthenticatedUser(ctx);

    const tools =
      args.category && args.category !== "all"
        ? await ctx.db
            .query("tools")
            .withIndex("by_category", (q) => q.eq("category", args.category!))
            .filter((q) => q.eq(q.field("isArchived"), false))
            .collect()
        : await ctx.db
            .query("tools")
            .withIndex("by_active", (q) => q.eq("isArchived", false))
            .collect();

    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_status_end_date", (q) => q.eq("status", "approved"))
      .collect();
    const busyToolIds = new Set(approvedLoans.map((l) => l.toolId));

    const results = [];
    for (const t of tools) {
      const owner = await ctx.db.get(t.ownerId);
      results.push({
        _id: t._id,
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        ownerId: t.ownerId,
        ownerDisplayName: owner?.displayName ?? "Neighbor",
        ownerTrusted: owner?.trustedLender ?? false,
        availability: busyToolIds.has(t._id) ? "on_loan" : "available",
        createdAt: t.createdAt,
      });
    }
    return results;
  },
});

export const listMyListings = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .filter((q) => q.eq(q.field("isArchived"), false))
      .collect();
  },
});

export const createTool = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    if (!ALLOWED_CATEGORIES.has(args.category)) {
      throw new Error("Invalid tool category.");
    }
    if (!ALLOWED_CONDITIONS.has(args.condition)) {
      throw new Error("Invalid tool condition.");
    }

    const now = Date.now();
    return await ctx.db.insert("tools", {
      name: sanitizeText(args.name, 80, "Tool name"),
      category: args.category,
      condition: args.condition,
      description: sanitizeText(args.description, 400, "Description"),
      ownerId: user._id,
      ownerClerkId: user.clerkUserId,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateTool = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isArchived) {
      throw new Error("Tool not found.");
    }
    assertOwnerOrAdmin(user, tool.ownerId, "listing");

    if (!ALLOWED_CATEGORIES.has(args.category)) {
      throw new Error("Invalid tool category.");
    }
    if (!ALLOWED_CONDITIONS.has(args.condition)) {
      throw new Error("Invalid tool condition.");
    }

    await ctx.db.patch(args.toolId, {
      name: sanitizeText(args.name, 80, "Tool name"),
      category: args.category,
      condition: args.condition,
      description: sanitizeText(args.description, 400, "Description"),
      updatedAt: Date.now(),
    });
    return args.toolId;
  },
});

export const deleteTool = mutation({
  args: {
    toolId: v.id("tools"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found.");
    }
    // Enforced strictly on server: owner can delete own listing; admin can remove any listing.
    assertOwnerOrAdmin(user, tool.ownerId, "listing");

    await ctx.db.patch(args.toolId, {
      isArchived: true,
      updatedAt: Date.now(),
    });
    return { deleted: true, toolId: args.toolId };
  },
});
