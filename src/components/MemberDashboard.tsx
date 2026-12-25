"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { BadgeCheck, Shield, Trash2, Wrench } from "lucide-react";
import { api, CATEGORIES, CONDITIONS, categoryLabel } from "@/lib/convexApi";
import { LendLoopLogo, N8nLogo } from "./BrandLogos";

type Tab = "browse" | "my_listings" | "my_requests" | "incoming" | "admin";

function formatRelativeTime(ms?: number): string {
  if (!ms) return "";
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
}

export function MemberDashboard() {
  const syncUser = useMutation(api.users.syncCurrentUser);
  const me = useQuery(api.users.me);
  const [tab, setTab] = useState<Tab>("browse");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [feedback, setFeedback] = useState<string>("");
  const [error, setError] = useState<string>("");

  const [newTool, setNewTool] = useState({
    name: "",
    category: "power_tools",
    condition: "good",
    description: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [borrowTarget, setBorrowTarget] = useState<string | null>(null);
  const [dates, setDates] = useState({
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
  });

  useEffect(() => {
    syncUser().catch(() => {});
  }, [syncUser]);

  const browseTools = useQuery(api.tools.listAllForMembers, me ? { category: categoryFilter } : "skip");
  const myListings = useQuery(api.tools.listMyListings, me ? {} : "skip");
  const myRequests = useQuery(api.loans.listMyRequests, me ? {} : "skip");
  const incoming = useQuery(api.loans.listIncomingRequests, me ? {} : "skip");
  const adminLoans = useQuery(
    api.loans.listAllLoansForAdmin,
    me?.role === "admin" && tab === "admin" ? {} : "skip",
  );
  const adminUsers = useQuery(
    api.users.listLendersForAdmin,
    me?.role === "admin" && tab === "admin" ? {} : "skip",
  );

  const createTool = useMutation(api.tools.createTool);
  const updateTool = useMutation(api.tools.updateTool);
  const deleteTool = useMutation(api.tools.deleteTool);
  const requestBorrow = useMutation(api.loans.requestBorrow);
  const respondToRequest = useMutation(api.loans.respondToRequest);
  const markReturned = useMutation(api.loans.markReturned);
  const setTrustedLender = useMutation(api.users.setTrustedLender);

  const notify = (msg: string) => {
    setError("");
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3000);
  };
  const fail = (err: unknown) => {
    setFeedback("");
    setError(err instanceof Error ? err.message : "Action failed.");
  };

  async function handleSaveTool(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await updateTool({ toolId: editingId, ...newTool });
        notify("Listing updated.");
      } else {
        await createTool(newTool);
        notify("Tool listed.");
      }
      setEditingId(null);
      setNewTool({ name: "", category: "power_tools", condition: "good", description: "" });
    } catch (err) {
      fail(err);
    }
  }

  async function handleBorrow(toolId: string) {
    try {
      await requestBorrow({ toolId, ...dates });
      setBorrowTarget(null);
      notify("Borrow request submitted.");
    } catch (err) {
      fail(err);
    }
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center text-sm text-slate-600">
        Syncing your LendLoop profile…
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "browse", label: "All tools" },
    { id: "my_listings", label: "My listings" },
    { id: "my_requests", label: "My requests" },
    { id: "incoming", label: "Incoming requests" },
    ...(me.role === "admin" ? [{ id: "admin" as Tab, label: "Admin" }] : []),
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-3">
          <LendLoopLogo size={38} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">LendLoop</h1>
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                Samson Nnah&apos;s Workplace
              </span>
              {me.role === "admin" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                  <Shield className="h-3 w-3" /> Admin
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500">Signed in as {me.displayName} ({me.email})</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden rounded-lg border border-rose-200 bg-rose-50/70 px-2 py-1 sm:block">
            <N8nLogo />
          </div>
          <UserButton />
        </div>
      </header>

      <nav className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              tab === t.id
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {feedback ? (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {feedback}
        </p>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {tab === "browse" ? (
        <section className="mt-6">
          <div className="mb-4 flex items-center gap-3">
            <label htmlFor="catFilter" className="text-sm font-medium text-slate-700">
              Filter by category:
            </label>
            <select
              id="catFilter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {browseTools === undefined ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
              ))}
            </div>
          ) : browseTools.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <Wrench className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {categoryFilter === "all"
                  ? "No tools listed in Samson Nnah's Workplace yet"
                  : `No tools found in ${categoryLabel(categoryFilter)}`}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {categoryFilter === "all"
                  ? "Add your first tool in My listings, or seed demo tools with: npx convex run seed:seedDemoData"
                  : "Try selecting All categories or publish a tool in this category."}
              </p>
              <button
                onClick={() => (categoryFilter === "all" ? setTab("my_listings") : setCategoryFilter("all"))}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {categoryFilter === "all" ? "List your first tool" : "Show all categories"}
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {browseTools.map((t: any) => (
              <article key={t._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{t.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <span>{categoryLabel(t.category)}</span>
                      <span>·</span>
                      <span>{t.condition}</span>
                      <span>·</span>
                      <span>{t.ownerDisplayName}</span>
                      {t.ownerTrusted ? (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700">
                          <BadgeCheck className="h-3.5 w-3.5" /> Trusted
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      t.availability === "available"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {t.availability === "available" ? "Available" : "On loan"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{t.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {t.ownerId !== me._id ? (
                    borrowTarget === t._id ? (
                      <div className="flex w-full flex-col gap-2 rounded-lg bg-slate-50 p-3">
                        <div className="flex gap-2">
                          <input
                            type="date"
                            value={dates.startDate}
                            onChange={(e) => setDates({ ...dates, startDate: e.target.value })}
                            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                          <input
                            type="date"
                            value={dates.endDate}
                            onChange={(e) => setDates({ ...dates, endDate: e.target.value })}
                            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleBorrow(t._id)}
                            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                          >
                            Confirm request
                          </button>
                          <button
                            onClick={() => setBorrowTarget(null)}
                            className="rounded border border-slate-300 px-3 py-1.5 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setBorrowTarget(t._id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Request to borrow
                      </button>
                    )
                  ) : null}

                  {me.role === "admin" ? (
                    <button
                      onClick={() => deleteTool({ toolId: t._id }).then(() => notify("Listing removed by admin.")).catch(fail)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === "my_listings" ? (
        <section className="mt-6 grid gap-6 md:grid-cols-[320px_1fr]">
          <form onSubmit={handleSaveTool} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-slate-900">{editingId ? "Edit tool" : "List a tool"}</h2>
            <input
              required
              placeholder="Tool name (e.g. Cordless Drill)"
              value={newTool.name}
              onChange={(e) => setNewTool({ ...newTool, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={newTool.category}
              onChange={(e) => setNewTool({ ...newTool, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <select
              value={newTool.condition}
              onChange={(e) => setNewTool({ ...newTool, condition: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              placeholder="Short description"
              value={newTool.description}
              onChange={(e) => setNewTool({ ...newTool, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                {editingId ? "Save changes" : "Publish tool"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setNewTool({ name: "", category: "power_tools", condition: "good", description: "" });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>

          <div className="space-y-3">
            {(myListings ?? []).map((t: any) => (
              <div key={t._id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{t.name}</h3>
                  <p className="text-xs text-slate-500">{categoryLabel(t.category)} · {t.condition}</p>
                  <p className="mt-1 text-sm text-slate-600">{t.description}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(t._id);
                      setNewTool({
                        name: t.name,
                        category: t.category,
                        condition: t.condition,
                        description: t.description,
                      });
                    }}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteTool({ toolId: t._id }).then(() => notify("Listing deleted.")).catch(fail)}
                    className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "my_requests" ? (
        <LoanList loans={myRequests ?? []} mode="borrower" onRespond={respondToRequest} onReturn={markReturned} onNotify={notify} onFail={fail} />
      ) : null}

      {tab === "incoming" ? (
        <LoanList loans={incoming ?? []} mode="lender" onRespond={respondToRequest} onReturn={markReturned} onNotify={notify} onFail={fail} />
      ) : null}

      {tab === "admin" && me.role === "admin" ? (
        <section className="mt-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-slate-900">Members &amp; Trusted Lender badges</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {(adminUsers ?? []).map((u: any) => (
                <div key={u._id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-slate-900">{u.displayName}</span>{" "}
                    <span className="text-xs text-slate-500">({u.email} · {u.role})</span>
                  </div>
                  <button
                    onClick={() =>
                      setTrustedLender({ userId: u._id, trusted: !u.trustedLender })
                        .then(() => notify("Trusted Lender status updated."))
                        .catch(fail)
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                      u.trustedLender
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {u.trustedLender ? "Trusted Lender ✓" : "Mark Trusted"}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-2 font-semibold text-slate-900">All loans</h2>
            <LoanList loans={adminLoans ?? []} mode="lender" onRespond={respondToRequest} onReturn={markReturned} onNotify={notify} onFail={fail} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function LoanList({
  loans,
  mode,
  onRespond,
  onReturn,
  onNotify,
  onFail,
}: {
  loans: any[];
  mode: "borrower" | "lender";
  onRespond: any;
  onReturn: any;
  onNotify: (msg: string) => void;
  onFail: (err: unknown) => void;
}) {
  if (loans.length === 0) {
    return (
      <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
        No requests here yet.
      </p>
    );
  }
  return (
    <div className="mt-6 space-y-3">
      {loans.map((l) => (
        <article key={l._id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-900">{l.toolName}</h3>
              <p className="text-xs text-slate-500">
                {l.startDate} → {l.endDate} · {mode === "lender" ? `Borrower: ${l.borrowerName}` : `Lender: ${l.lenderName}`}
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
              {l.status}
            </span>
          </div>

          {l.lastReminderSentAt ? (
            <p className="mt-2 text-xs text-amber-700">
              Reminder sent {formatRelativeTime(l.lastReminderSentAt)} ({l.reminderCount} total)
            </p>
          ) : null}

          {l.automationEvents?.length > 0 ? (
            <ul className="mt-2 space-y-0.5 border-t border-slate-100 pt-2 text-xs text-slate-500">
              {l.automationEvents.map((ev: any) => (
                <li key={ev._id}>
                  [{ev.status}] {ev.summary} · {formatRelativeTime(ev.occurredAt)}
                </li>
              ))}
            </ul>
          ) : null}

          {mode === "lender" ? (
            <div className="mt-3 flex gap-2">
              {l.status === "pending" ? (
                <>
                  <button
                    onClick={() => onRespond({ loanId: l._id, decision: "approved" }).then(() => onNotify("Request approved.")).catch(onFail)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => onRespond({ loanId: l._id, decision: "declined" }).then(() => onNotify("Request declined.")).catch(onFail)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  >
                    Decline
                  </button>
                </>
              ) : null}
              {l.status === "approved" ? (
                <button
                  onClick={() => onReturn({ loanId: l._id }).then(() => onNotify("Marked as returned.")).catch(onFail)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Mark as returned
                </button>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}
