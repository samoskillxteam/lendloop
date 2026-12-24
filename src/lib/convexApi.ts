import { anyApi } from "convex/server";

/**
 * Runtime-safe references matching convex/*.ts exports so the app builds and
 * typechecks cleanly both before and after running `npx convex dev`.
 */
export const api = anyApi as {
  users: {
    syncCurrentUser: any;
    me: any;
    listLendersForAdmin: any;
    setTrustedLender: any;
  };
  tools: {
    listPublicCatalog: any;
    listAllForMembers: any;
    listMyListings: any;
    createTool: any;
    updateTool: any;
    deleteTool: any;
  };
  loans: {
    listMyRequests: any;
    listIncomingRequests: any;
    listAllLoansForAdmin: any;
    requestBorrow: any;
    respondToRequest: any;
    markReturned: any;
  };
};

export const CATEGORIES = [
  { value: "power_tools", label: "Power Tools" },
  { value: "garden", label: "Garden" },
  { value: "kitchen", label: "Kitchen" },
  { value: "camping", label: "Camping" },
  { value: "hand_tools", label: "Hand Tools" },
  { value: "automotive", label: "Automotive" },
  { value: "other", label: "Other" },
] as const;

export const CONDITIONS = ["new", "good", "fair", "worn"] as const;

export function categoryLabel(val: string): string {
  return CATEGORIES.find((c) => c.value === val)?.label ?? val;
}
