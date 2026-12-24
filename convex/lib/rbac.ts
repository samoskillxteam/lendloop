import { QueryCtx, MutationCtx } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

/**
 * Server-side RBAC helpers. Never trust role flags sent from the browser UI.
 */
export async function getAuthenticatedUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Unauthorized: sign in required.");
  }

  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_user_id", (q) => q.eq("clerkUserId", identity.subject))
    .unique();

  if (!user) {
    throw new Error("Account not synced yet. Please refresh after signing in.");
  }
  return user;
}

export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await getAuthenticatedUser(ctx);
  if (user.role !== "admin") {
    throw new Error("Forbidden: admin role required.");
  }
  return user;
}

export function assertOwnerOrAdmin(
  user: Doc<"users">,
  ownerId: Doc<"users">["_id"],
  resourceLabel: string,
): void {
  if (user.role === "admin") return;
  if (user._id !== ownerId) {
    throw new Error(`Forbidden: you cannot modify another user's ${resourceLabel}.`);
  }
}

export function resolveRoleFromEnv(email: string): "admin" | "user" {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const admins = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase()) ? "admin" : "user";
}
