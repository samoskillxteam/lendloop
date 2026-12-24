"use client";

import { Authenticated, Unauthenticated } from "convex/react";
import { IS_CONFIGURED } from "./Providers";
import { PublicCatalogLive, PublicCatalogView } from "./PublicCatalog";
import { MemberDashboard } from "./MemberDashboard";

const PREVIEW_TOOLS = [
  { _id: "preview-1", name: "Cordless Hammer Drill", category: "power_tools" },
  { _id: "preview-2", name: "4-Person Camping Tent", category: "camping" },
  { _id: "preview-3", name: "Pressure Washer", category: "garden" },
  { _id: "preview-4", name: "Stand Mixer", category: "kitchen" },
];

export function LendLoopClient() {
  if (!IS_CONFIGURED) {
    return (
      <PublicCatalogView
        tools={PREVIEW_TOOLS}
        notice="Demo preview mode: copy .env.example to .env.local and add your Clerk + Convex keys to enable live sign-in, database writes, and n8n webhooks."
        signInButton={
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg bg-slate-400 px-5 py-2.5 text-sm font-medium text-white"
          >
            Sign in to lend or borrow
          </button>
        }
      />
    );
  }

  return (
    <>
      <Unauthenticated>
        <PublicCatalogLive />
      </Unauthenticated>
      <Authenticated>
        <MemberDashboard />
      </Authenticated>
    </>
  );
}
