"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";
import { ReactNode, useMemo } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

export const IS_CONFIGURED =
  Boolean(convexUrl) &&
  !convexUrl.includes("YOUR-DEPLOYMENT") &&
  Boolean(clerkKey) &&
  !clerkKey.includes("REPLACE_ME");

export function Providers({ children }: { children: ReactNode }) {
  const convex = useMemo(
    () => (IS_CONFIGURED ? new ConvexReactClient(convexUrl) : null),
    [],
  );

  if (!IS_CONFIGURED || !convex) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
