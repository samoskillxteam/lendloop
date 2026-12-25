"use client";

import { useQuery } from "convex/react";
import { SignInButton } from "@clerk/nextjs";
import { api, categoryLabel } from "@/lib/convexApi";
import { ClerkLogo, ConvexLogo, LendLoopLogo, N8nLogo, NextLogo } from "./BrandLogos";

export function PublicCatalogLive() {
  const tools = useQuery(api.tools.listPublicCatalog);

  return (
    <PublicCatalogView
      tools={tools ?? []}
      loading={tools === undefined}
      signInButton={
        <SignInButton mode="modal">
          <button className="rounded-md bg-[#0052CC] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0043A8]">
            Sign in to lend or borrow
          </button>
        </SignInButton>
      }
    />
  );
}

export function PublicCatalogView({
  tools,
  loading = false,
  signInButton,
  notice,
}: {
  tools: Array<{ _id: string; name: string; category: string }>;
  loading?: boolean;
  signInButton: React.ReactNode;
  notice?: string;
}) {
  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <LendLoopLogo size={32} />
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="font-display text-lg font-bold tracking-tight text-zinc-900">
                LendLoop
              </span>
              <span className="text-xs font-medium text-zinc-500">
                Samson Nnah&apos;s Workplace
              </span>
            </div>
          </div>
          {signInButton}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        <section className="grid gap-10 border-b border-zinc-200 py-14 md:grid-cols-[1.35fr_0.9fr] md:items-center md:py-20">
          <div>
            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
              Borrow what you need.
              <br />
              Lend what you don&apos;t.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600">
              A shared neighborhood tool shelf created in Samson Nnah&apos;s Workplace. Browse what is on the shelf without signing in, then sign in to list tools, request dates, and approve loans with server-enforced permissions.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              {signInButton}
              <div className="flex flex-wrap items-center gap-4 border-l border-zinc-200 pl-5">
                <NextLogo />
                <ClerkLogo />
                <ConvexLogo />
              </div>
            </div>
          </div>

          <aside className="rounded-xl border border-zinc-200 bg-[#F3F4F6] p-6">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
              <N8nLogo />
              <span className="text-xs font-medium text-zinc-600">Automated workflows</span>
            </div>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="font-semibold text-zinc-900">Request notifications</dt>
                <dd className="mt-0.5 text-zinc-600">
                  Loan requests and status changes dispatch HMAC-SHA256 signed webhooks with replay protection.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Daily overdue reminders</dt>
                <dd className="mt-0.5 text-zinc-600">
                  A scheduled job checks overdue loans, notifies borrowers, and records idempotent acknowledgements.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Visible failure alerts</dt>
                <dd className="mt-0.5 text-zinc-600">
                  Retries and a dedicated error handler keep failed deliveries visible on every loan record.
                </dd>
              </div>
            </dl>
          </aside>
        </section>

        {notice ? (
          <div className="mt-8 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {notice}
          </div>
        ) : null}

        <section className="py-12">
          <div className="flex flex-wrap items-end justify-between gap-2 pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
                Tool shelf
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Public read-only view. Owner names and contact details stay hidden until sign-in.
              </p>
            </div>
            {!loading ? (
              <span className="text-sm font-medium text-zinc-500">
                {tools.length} {tools.length === 1 ? "item" : "items"} listed
              </span>
            ) : null}
          </div>

          {loading ? (
            <div className="divide-y divide-zinc-200 border-y border-zinc-200">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 animate-pulse bg-zinc-50" />
              ))}
            </div>
          ) : tools.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-[#F3F4F6] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-zinc-900">No tools are on the shelf yet</p>
              <p className="mt-1 text-sm text-zinc-600">
                Sign in to publish a listing, or run{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-xs text-zinc-800 border border-zinc-200">
                  npx convex run seed:seedDemoData
                </code>{" "}
                to load sample tools.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
              {tools.map((tool) => (
                <li
                  key={tool._id}
                  className="flex items-center justify-between gap-4 px-2 py-4 transition hover:bg-zinc-50"
                >
                  <span className="text-[15px] font-medium text-zinc-900">{tool.name}</span>
                  <span className="shrink-0 text-sm text-zinc-500">
                    {categoryLabel(tool.category)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-[#F3F4F6]">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-6 py-8 text-sm text-zinc-600 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <LendLoopLogo size={22} />
            <span>
              <strong className="font-semibold text-zinc-900">Samson Nnah&apos;s Workplace</strong>{" "}
              <span className="text-zinc-500">LendLoop tool library</span>
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-5">
            <a
              href="https://samsonnnah.name.ng/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-900"
            >
              Portfolio
            </a>
            <a
              href="https://github.com/samoskillxteam"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-900"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/samsonnnah/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-900"
            >
              LinkedIn
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
