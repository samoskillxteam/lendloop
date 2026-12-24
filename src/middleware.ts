import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";

const hasClerkKeys =
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
  !String(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY).includes("REPLACE_ME") &&
  Boolean(process.env.CLERK_SECRET_KEY) &&
  !String(process.env.CLERK_SECRET_KEY).includes("REPLACE_ME");

const protectedMiddleware = clerkMiddleware();

export default function middleware(req: NextRequest, ev: NextFetchEvent) {
  if (!hasClerkKeys) {
    return NextResponse.next();
  }
  return protectedMiddleware(req, ev);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
