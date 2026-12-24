"use client";

import { useQuery } from "convex/react";
import { SignInButton } from "@clerk/nextjs";
import { Wrench } from "lucide-react";
import { api, categoryLabel } from "@/lib/convexApi";

export function PublicCatalogLive() {
  const tools = useQuery(api.tools.listPublicCatalog);

  return (
    <PublicCatalogView
      tools={tools ?? []}
      loading={tools === undefined}
      signInButton={
        <SignInButton mode="modal">
          <button className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800">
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
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-slate-900">
            <Wrench className="h-6 w-6" />
            <h1 className="text-2xl font-bold tracking-tight">LendLoop</h1>
          </div>
          <p className="mt-1 text-slate-600">Borrow what you need. Lend what you don&apos;t.</p>
        </div>
        {signInButton}
      </header>

      {notice ? (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {notice}
        </div>
      ) : null}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Available neighborhood tools</h2>
          <span className="text-xs text-slate-500">Read-only preview · No owner details exposed</span>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading catalog…</p>
        ) : tools.length === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No tools listed yet. Sign in to add the first tool.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => (
              <li
                key={tool._id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs"
              >
                <span className="font-medium text-slate-900">{tool.name}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {categoryLabel(tool.category)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
