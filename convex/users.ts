import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthenticatedUser, requireAdmin, resolveRoleFromEnv } from "./lib/rbac";

/**
 * Called after Clerk sign-in to upsert the current user's profile.
 * Role assignment happens strictly server-side using ADMIN_EMAILS env var.
 */
export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized: sign in required.");
    }

    const email = (identity.email ?? "").trim().toLowerCase();
    const displayName =
      identity.name ?? identity.nickname ?? (email ? email.split("@")[0] : "Neighbor");
    const envRole = resolveRoleFromEnv(email);
    const now = Date.now();

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_user_id", (q) => q.eq("clerkUserId", identity.subject))
      .unique();

    if (existing) {
      const nextRole = envRole === "admin" ? "admin" : existing.role;
      await ctx.db.patch(existing._id, {
        email: email || existing.email,
        displayName,
        role: nextRole,
        updatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkUserId: identity.subject,
      email,
      displayName,
      role: envRole,
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_user_id", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    if (!user) return null;
    return {
      _id: user._id,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      trustedLender: user.trustedLender,
    };
  },
});

export const listLendersForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      displayName: u.displayName,
      email: u.email,
      role: u.role,
      trustedLender: u.trustedLender,
    }));
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    trusted: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new Error("User not found.");
    }
    await ctx.db.patch(args.userId, {
      trustedLender: args.trusted,
      updatedAt: Date.now(),
    });
    return { userId: args.userId, trustedLender: args.trusted };
  },
});

export const getCurrentProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    return {
      _id: user._id,
      displayName: user.displayName,
      role: user.role,
      trustedLender: user.trustedLender,
    };
  },
});
