"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const laundryStatusLabels = {
  submitted: "Submitted",
  tag_verified: "Tag verified",
  batched: "Batched",
  processing: "Processing",
  quality_check: "Quality check",
  ready_for_pickup: "Ready for pickup",
  picked_up: "Picked up",
  completed: "Completed",
  disputed: "Disputed",
};

const laundryStatusColors = {
  submitted: "border-blue-200 bg-blue-50 text-blue-800",
  tag_verified: "border-indigo-200 bg-indigo-50 text-indigo-800",
  batched: "border-violet-200 bg-violet-50 text-violet-800",
  processing: "border-amber-200 bg-amber-50 text-amber-800",
  quality_check: "border-orange-200 bg-orange-50 text-orange-800",
  ready_for_pickup: "border-emerald-200 bg-emerald-50 text-emerald-800",
  picked_up: "border-teal-200 bg-teal-50 text-teal-800",
  completed: "border-slate-200 bg-slate-100 text-slate-700",
  disputed: "border-rose-200 bg-rose-50 text-rose-800",
};

const disputeStatusColors = {
  open: "border-rose-200 bg-rose-50 text-rose-800",
  under_review: "border-amber-200 bg-amber-50 text-amber-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-slate-200 bg-slate-100 text-slate-700",
};

function formatDate(value) {
  if (!value) {
    return "Date not available";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date not available"
    : date.toLocaleDateString();
}

function formatStatus(status) {
  return status
    ? status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Status unavailable";
}

export default function AdminPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [laundry, setLaundry] = useState(null);
  const [disputes, setDisputes] = useState(null);
  const [laundryError, setLaundryError] = useState("");
  const [disputeError, setDisputeError] = useState("");
  const [overviewLoading, setOverviewLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    const results = await Promise.all([
      fetch("/api/laundry", { headers })
        .then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Unable to load laundry requests.");
          }

          return data.laundry || [];
        })
        .then((records) => {
          setLaundry(records);
          setLaundryError("");
        })
        .catch(() => {
          setLaundry(null);
          setLaundryError("Laundry information is temporarily unavailable.");
        }),
      fetch("/api/disputes", { headers })
        .then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Unable to load disputes.");
          }

          return data.disputes || [];
        })
        .then((records) => {
          setDisputes(records);
          setDisputeError("");
        })
        .catch(() => {
          setDisputes(null);
          setDisputeError("Dispute information is temporarily unavailable.");
        }),
    ]);

    setOverviewLoading(false);
    return results;
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/auth");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (!canAccess(currentUser.role, "/admin")) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadOverview();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOverview, router]);

  async function createStaff(e) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage("Staff account created successfully.");
      setName("");
      setEmail("");
      setPassword("");
    } catch (error) {
      setMessage("Failed to create staff account.");
    } finally {
      setLoading(false);
    }
  }

  if (!user || overviewLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600" role="status">
          Loading admin dashboard…
        </p>
      </main>
    );
  }

  const activeLaundry =
    laundry?.filter(
      (item) => item.status !== "completed" && item.status !== "picked_up"
    ) ?? null;
  const readyForPickup =
    laundry?.filter((item) => item.status === "ready_for_pickup") ?? null;
  const openDisputes =
    disputes?.filter((item) => item.status === "open") ?? null;
  const summaryCards = [
    {
      label: "Active laundry",
      value: activeLaundry?.length ?? null,
      note: "Requests still in the workflow",
      category: "Laundry",
      color: "bg-blue-50 text-blue-700",
      error: laundryError,
    },
    {
      label: "Ready for pickup",
      value: readyForPickup?.length ?? null,
      note: "Awaiting student collection",
      category: "Laundry",
      color: "bg-emerald-50 text-emerald-700",
      error: laundryError,
    },
    {
      label: "Open disputes",
      value: openDisputes?.length ?? null,
      note: "Reports awaiting review",
      category: "Disputes",
      color: "bg-rose-50 text-rose-700",
      error: disputeError,
    },
  ];
  const recentLaundry = laundry?.slice(0, 5) ?? [];
  const recentDisputes = disputes?.slice(0, 4) ?? [];
  const staffCreationSucceeded = message.includes("successfully");

  function navigateTo(href) {
    router.push(href);
  }

  function focusStaffForm() {
    document.getElementById("staff-name")?.focus();
  }

  const quickActions = [
    {
      label: "Manage staff",
      description: "Create an account for a laundry staff member.",
      action: focusStaffForm,
      primary: true,
    },
    {
      label: "Manage batches",
      description: "Review batches and their processing stages.",
      href: "/batches",
    },
    {
      label: "View disputes",
      description: "Review issues reported by students.",
      href: "/disputes",
    },
    {
      label: "View notifications",
      description: "Open the notification center.",
      href: "/notifications",
    },
    {
      label: "View laundry requests",
      description: "Open the staff operations and request queue.",
      href: "/staff",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-8 rounded-3xl bg-gradient-to-r from-blue-800 to-blue-700 px-6 py-8 text-white shadow-sm sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-100">
            Admin dashboard
          </p>
          <h1 className="mt-3 break-words text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">
            Manage staff, monitor laundry operations, and keep the hostel
            laundry system running smoothly.
          </p>
        </section>

        <section aria-labelledby="overview-heading">
          <div className="mb-4">
            <h2 id="overview-heading" className="text-xl font-bold text-slate-900">
              Overview
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live totals from laundry and dispute records.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {summaryCards.map((card) => (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-600">{card.label}</p>
                  <span
                    className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${card.color}`}
                  >
                    {card.category}
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                  {card.value === null ? "Unavailable" : card.value}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {card.error || card.note}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.85fr)]">
          <section
            id="staff-management"
            aria-labelledby="staff-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
              Staff management
            </p>
            <h2 id="staff-heading" className="mt-2 text-xl font-bold text-slate-900">
              Create staff account
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Create an account that can manage laundry operations.
            </p>

            {message && (
              <div
                className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
                  staffCreationSucceeded
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
                role={staffCreationSucceeded ? "status" : "alert"}
              >
                {message}
              </div>
            )}

            <form onSubmit={createStaff} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="staff-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Staff name
                </label>
                <input
                  id="staff-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter staff name"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Email
                </label>
                <input
                  id="staff-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@example.com"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="staff-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading ? "Creating staff…" : "Create staff account"}
              </button>
            </form>
          </section>

          <section aria-labelledby="quick-actions-heading">
            <div className="mb-4">
              <h2
                id="quick-actions-heading"
                className="text-xl font-bold text-slate-900"
              >
                Quick actions
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Go straight to an administration area.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() =>
                    action.action ? action.action() : navigateTo(action.href)
                  }
                  className={`rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    action.primary
                      ? "border-blue-700 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                      : "border-slate-200 bg-white text-slate-900 shadow-sm hover:border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  <span className="block font-semibold">{action.label}</span>
                  <span
                    className={`mt-1 block text-sm ${
                      action.primary ? "text-blue-100" : "text-slate-500"
                    }`}
                  >
                    {action.description}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section
            aria-labelledby="recent-laundry-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="recent-laundry-heading"
                  className="text-xl font-bold text-slate-900"
                >
                  Recent laundry activity
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Latest requests and their current status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo("/staff")}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                View all
              </button>
            </div>

            {laundryError ? (
              <p
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-5 text-sm text-rose-800"
                role="alert"
              >
                {laundryError}
              </p>
            ) : recentLaundry.length === 0 ? (
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600">
                No recent laundry activity.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {recentLaundry.map((item) => (
                  <li
                    key={item._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-slate-900">
                        {item.tagId || "Laundry request"}
                      </p>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {item.student?.name || "Student name unavailable"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        laundryStatusColors[item.status] ||
                        "border-slate-200 bg-slate-100 text-slate-700"
                      }`}
                    >
                      {laundryStatusLabels[item.status] ||
                        item.status ||
                        "Status unavailable"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="recent-disputes-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div>
              <h2
                id="recent-disputes-heading"
                className="text-xl font-bold text-slate-900"
              >
                Recent disputes
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Latest issues submitted by students.
              </p>
            </div>

            {disputeError ? (
              <p
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-5 text-sm text-rose-800"
                role="alert"
              >
                {disputeError}
              </p>
            ) : recentDisputes.length === 0 ? (
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600">
                No disputes to show yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {recentDisputes.map((dispute) => (
                  <li key={dispute._id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold capitalize text-slate-900">
                          {formatStatus(dispute.type)}
                        </p>
                        <p className="mt-1 break-words text-sm text-slate-600">
                          {dispute.student?.name || "Student name unavailable"}
                          {dispute.laundry?.tagId
                            ? ` · ${dispute.laundry.tagId}`
                            : ""}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(dispute.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                          disputeStatusColors[dispute.status] ||
                          "border-slate-200 bg-slate-100 text-slate-700"
                        }`}
                      >
                        {formatStatus(dispute.status)}
                      </span>
                    </div>
                    {dispute.description && (
                      <p className="mt-3 break-words text-sm leading-5 text-slate-600">
                        {dispute.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Current administrator
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Name
              </p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                {user.name}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Email
              </p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-900">
                {user.email}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Role
              </p>
              <p className="mt-1 text-sm font-semibold capitalize text-slate-900">
                {user.role}
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
