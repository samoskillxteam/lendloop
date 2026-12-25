"use client";

import { useQuery } from "convex/react";
import { SignInButton } from "@clerk/nextjs";
import { Lock, RefreshCw, ShieldCheck, Wrench } from "lucide-react";
import { api, categoryLabel } from "@/lib/convexApi";
import { ClerkLogo, ConvexLogo, LendLoopLogo, N8nLogo, NextLogo } from "./BrandLogos";

const CATEGORY_TONES: Record<string, string> = {
  power_tools: "bg-sky-50 text-sky-700 border-sky-200",
  garden: "bg-emerald-50 text-emerald-700 border-emerald-200",
  kitchen: "bg-amber-50 text-amber-700 border-amber-200",
  camping: "bg-teal-50 text-teal-700 border-teal-200",
  hand_tools: "bg-indigo-50 text-indigo-700 border-indigo-200",
  automotive: "bg-rose-50 text-rose-700 border-rose-200",
  other: "bg-slate-100 text-slate-700 border-slate-200",
};

export function PublicCatalogLive() {
  const tools = useQuery(api.tools.listPublicCatalog);

  return (
    <PublicCatalogView
      tools={tools ?? []}
      loading={tools === undefined}
      signInButton={
        <SignInButton mode="modal">
          <button className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800">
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100/80">
      <div className="mx-auto max-w-5xl px-6 py-8 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <LendLoopLogo size={42} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">LendLoop</span>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Samson Nnah&apos;s Workplace
                </span>
              </div>
              <p className="text-xs text-slate-500">Neighborhood Tool-Lending &amp; Automated Workflows</p>
            </div>
          </div>
          {signInButton}
        </header>

        <section className="relative mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-7 text-white shadow-lg sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />

          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-sky-200">
              Built with Next.js, Clerk, Convex &amp; n8n
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              A secure neighborhood tool-lending board engineered in <strong className="text-white">Samson Nnah&apos;s Workplace</strong> with server-side RBAC, public data minimization, bidirectional HMAC-SHA256 webhooks, and idempotent overdue reminders powered by n8n.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Server-side RBAC</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                <Lock className="h-4 w-4 shrink-0 text-sky-400" />
                <span>HMAC-SHA256 Webhooks</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                <RefreshCw className="h-4 w-4 shrink-0 text-rose-400" />
                <span>Idempotent n8n Reminders</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Powered by
          </span>
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <NextLogo />
            <ClerkLogo />
            <ConvexLogo />
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1">
              <N8nLogo />
            </div>
          </div>
        </section>

        {notice ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {notice}
          </div>
        ) : null}

        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-slate-700" />
              <h2 className="text-lg font-semibold text-slate-900">Available neighborhood tools</h2>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
              Read-only preview · No owner details exposed
            </span>
          </div>

          {loading ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
              ))}
            </div>
          ) : tools.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <LendLoopLogo size={40} />
              <p className="mt-3 text-sm font-medium text-slate-900">No neighborhood tools listed yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Sign in to publish the first listing, or run <code className="rounded bg-slate-100 px-1.5 py-0.5">npx convex run seed:seedDemoData</code> to load sample tools.
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => {
                const tone = CATEGORY_TONES[tool.category] ?? CATEGORY_TONES.other;
                return (
                  <li
                    key={tool._id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <span className="text-sm font-semibold text-slate-900">{tool.name}</span>
                    <div>
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>
                        {categoryLabel(tool.category)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <LendLoopLogo size={20} />
            <span>
              <strong className="text-slate-700">Samson Nnah&apos;s Workplace</strong> · LendLoop Neighborhood Tool-Lending Board
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a href="https://samsonnnah.name.ng/" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              Portfolio
            </a>
            <a href="https://github.com/samoskillxteam" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              GitHub
            </a>
            <a href="https://www.linkedin.com/in/samsonnnah/" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              LinkedIn
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
