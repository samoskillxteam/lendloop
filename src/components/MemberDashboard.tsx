"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { BadgeCheck, Shield, Trash2 } from "lucide-react";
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
        notify("Changes saved.");
      } else {
        await createTool(newTool);
        notify("Tool published.");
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
      notify("Borrow request sent.");
    } catch (err) {
      fail(err);
    }
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-16 text-sm text-zinc-600">
        Loading your LendLoop profile...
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
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <LendLoopLogo size={32} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-tight text-zinc-900">
                  LendLoop
                </h1>
                <span className="text-xs font-medium text-zinc-500">
                  Samson Nnah&apos;s Workplace
                </span>
                {me.role === "admin" ? (
                  <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                    <Shield className="h-3 w-3 text-[#0052CC]" /> Admin
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-zinc-500">
                {me.displayName} ({me.email})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <N8nLogo />
            </div>
            <UserButton />
          </div>
        </div>

        <nav className="mx-auto flex max-w-5xl gap-6 overflow-x-auto px-6" aria-label="Dashboard sections">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap border-b-2 py-3 text-sm font-medium transition ${
                  active
                    ? "border-[#0052CC] text-zinc-900"
                    : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-900"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {feedback ? (
          <p className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
            {feedback}
          </p>
        ) : null}
        {error ? (
          <p className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900">
            {error}
          </p>
        ) : null}

        {tab === "browse" ? (
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-zinc-900">Tool shelf</h2>
              <div className="flex items-center gap-2.5">
                <label htmlFor="catFilter" className="text-sm text-zinc-600">
                  Category
                </label>
                <select
                  id="catFilter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900"
                >
                  <option value="all">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {browseTools === undefined ? (
              <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 animate-pulse bg-zinc-50" />
                ))}
              </div>
            ) : browseTools.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-300 bg-[#F3F4F6] px-6 py-12 text-center">
                <h3 className="text-sm font-semibold text-zinc-900">
                  {categoryFilter === "all"
                    ? "No tools listed in Samson Nnah's Workplace yet"
                    : `No tools found in ${categoryLabel(categoryFilter)}`}
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  {categoryFilter === "all"
                    ? "Publish your first tool in My listings, or run npx convex run seed:seedDemoData to load sample listings."
                    : "Choose All categories to view other tools on the shelf."}
                </p>
                <button
                  onClick={() => (categoryFilter === "all" ? setTab("my_listings") : setCategoryFilter("all"))}
                  className="mt-4 rounded-md bg-[#0052CC] px-4 py-2 text-sm font-medium text-white hover:bg-[#0043A8]"
                >
                  {categoryFilter === "all" ? "List your first tool" : "Show all categories"}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                {browseTools.map((t: any) => (
                  <article key={t._id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-[15px] font-semibold text-zinc-900">{t.name}</h3>
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            t.availability === "available"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {t.availability === "available" ? "Available" : "On loan"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-zinc-600">{t.description}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                        <span>{categoryLabel(t.category)}</span>
                        <span className="capitalize">Condition: {t.condition}</span>
                        <span>Owner: {t.ownerDisplayName}</span>
                        {t.ownerTrusted ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <BadgeCheck className="h-3.5 w-3.5" /> Trusted lender
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {t.ownerId !== me._id ? (
                        borrowTarget === t._id ? (
                          <div className="flex w-full flex-col gap-2 rounded-md border border-zinc-200 bg-[#F3F4F6] p-3 sm:w-72">
                            <div className="flex gap-2">
                              <input
                                type="date"
                                value={dates.startDate}
                                onChange={(e) => setDates({ ...dates, startDate: e.target.value })}
                                className="w-full rounded border border-zinc-300 bg-white px-2 py-1 text-xs"
                              />
                              <input
                                type="date"
                                value={dates.endDate}
                                onChange={(e) => setDates({ ...dates, endDate: e.target.value })}
                                className="w-full rounded border border-zinc-300 bg-white px-2 py-1 text-xs"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleBorrow(t._id)}
                                className="rounded-md bg-[#0052CC] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0043A8]"
                              >
                                Send request
                              </button>
                              <button
                                onClick={() => setBorrowTarget(null)}
                                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-700"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setBorrowTarget(t._id)}
                            className="rounded-md bg-[#0052CC] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0043A8]"
                          >
                            Request to borrow
                          </button>
                        )
                      ) : null}

                      {me.role === "admin" ? (
                        <button
                          onClick={() => deleteTool({ toolId: t._id }).then(() => notify("Listing removed.")).catch(fail)}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50"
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
          <section className="grid gap-8 md:grid-cols-[320px_1fr]">
            <form onSubmit={handleSaveTool} className="space-y-3 self-start rounded-lg border border-zinc-200 bg-[#F3F4F6] p-5">
              <h2 className="font-display text-lg font-semibold text-zinc-900">
                {editingId ? "Edit tool" : "List a tool"}
              </h2>
              <input
                required
                placeholder="Tool name (for example, Cordless Drill)"
                value={newTool.name}
                onChange={(e) => setNewTool({ ...newTool, name: e.target.value })}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
              />
              <select
                value={newTool.category}
                onChange={(e) => setNewTool({ ...newTool, category: e.target.value })}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <select
                value={newTool.condition}
                onChange={(e) => setNewTool({ ...newTool, condition: e.target.value })}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm capitalize"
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
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-md bg-[#0052CC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0043A8]"
                >
                  {editingId ? "Save changes" : "Publish tool"}
                </button>
                {editingId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setNewTool({ name: "", category: "power_tools", condition: "good", description: "" });
                    }}
                    className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>

            <div>
              <h2 className="mb-3 font-display text-lg font-semibold text-zinc-900">Your listings</h2>
              {(myListings ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-300 bg-[#F3F4F6] px-6 py-10 text-center text-sm text-zinc-600">
                  You have not published any tools yet.
                </p>
              ) : (
                <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                  {(myListings ?? []).map((t: any) => (
                    <div key={t._id} className="flex items-start justify-between gap-4 py-4">
                      <div>
                        <h3 className="text-[15px] font-semibold text-zinc-900">{t.name}</h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {categoryLabel(t.category)}, condition: {t.condition}
                        </p>
                        <p className="mt-1 text-sm text-zinc-600">{t.description}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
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
                          className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTool({ toolId: t._id }).then(() => notify("Listing deleted.")).catch(fail)}
                          className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
          <section className="space-y-10">
            <div>
              <h2 className="font-display text-xl font-semibold text-zinc-900">Members</h2>
              <p className="mt-1 text-sm text-zinc-500">Manage Trusted Lender status across the workspace.</p>
              <div className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
                {(adminUsers ?? []).map((u: any) => (
                  <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                    <div>
                      <span className="font-medium text-zinc-900">{u.displayName}</span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {u.email} ({u.role})
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        setTrustedLender({ userId: u._id, trusted: !u.trustedLender })
                          .then(() => notify("Trusted lender status updated."))
                          .catch(fail)
                      }
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                        u.trustedLender
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {u.trustedLender ? "Trusted lender" : "Mark trusted"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-3 font-display text-xl font-semibold text-zinc-900">All loans</h2>
              <LoanList loans={adminLoans ?? []} mode="lender" onRespond={respondToRequest} onReturn={markReturned} onNotify={notify} onFail={fail} />
            </div>
          </section>
        ) : null}
      </main>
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
      <p className="rounded-lg border border-dashed border-zinc-300 bg-[#F3F4F6] px-6 py-10 text-center text-sm text-zinc-600">
        No requests here yet.
      </p>
    );
  }
  return (
    <div className="divide-y divide-zinc-200 border-y border-zinc-200">
      {loans.map((l) => (
        <article key={l._id} className="py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-900">{l.toolName}</h3>
              <p className="mt-0.5 text-sm text-zinc-600">
                {l.startDate} to {l.endDate} |{" "}
                {mode === "lender" ? `Borrower: ${l.borrowerName}` : `Owner: ${l.lenderName}`}
              </p>
            </div>
            <span className="rounded bg-zinc-100 px-2.5 py-1 text-xs font-medium capitalize text-zinc-700">
              {l.status}
            </span>
          </div>

          {l.lastReminderSentAt ? (
            <p className="mt-2 inline-block rounded bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
              Reminder sent {formatRelativeTime(l.lastReminderSentAt)} ({l.reminderCount} total)
            </p>
          ) : null}

          {l.automationEvents?.length > 0 ? (
            <ul className="mt-3 space-y-1 border-l-2 border-zinc-200 pl-3 text-xs text-zinc-500">
              {l.automationEvents.map((ev: any) => (
                <li key={ev._id}>
                  <span className="font-medium text-zinc-700">[{ev.status}]</span> {ev.summary} ({formatRelativeTime(ev.occurredAt)})
                </li>
              ))}
            </ul>
          ) : null}

          {mode === "lender" ? (
            <div className="mt-4 flex gap-2">
              {l.status === "pending" ? (
                <>
                  <button
                    onClick={() => onRespond({ loanId: l._id, decision: "approved" }).then(() => onNotify("Request approved.")).catch(onFail)}
                    className="rounded-md bg-[#0052CC] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0043A8]"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => onRespond({ loanId: l._id, decision: "declined" }).then(() => onNotify("Request declined.")).catch(onFail)}
                    className="rounded-md border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Decline
                  </button>
                </>
              ) : null}
              {l.status === "approved" ? (
                <button
                  onClick={() => onReturn({ loanId: l._id }).then(() => onNotify("Marked as returned.")).catch(onFail)}
                  className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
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
