"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const activeStatuses = new Set([
  "submitted",
  "tag_verified",
  "batched",
  "processing",
  "quality_check",
  "ready_for_pickup",
  "picked_up",
  "disputed",
]);

const statusLabels = {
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

function getQuickActions(role) {
  if (role === "student") {
    return [
      { label: "Submit laundry", description: "Create a laundry request", href: "/laundry", primary: true },
      { label: "View laundry", description: "Track your requests", href: "/laundry" },
      { label: "Notifications", description: "View recent updates", href: "/notifications" },
      { label: "Disputes", description: "Raise or follow an issue", href: "/disputes" },
    ];
  }

  const actions = [
    { label: "Laundry requests", description: "Review and update laundry", href: "/staff", primary: true },
    { label: "Batches", description: "Manage laundry batches", href: "/batches" },
    { label: "Notifications", description: "View recent updates", href: "/notifications" },
    { label: "Disputes", description: "Review and resolve issues", href: "/disputes" },
  ];

  if (role === "admin") {
    actions.unshift({
      label: "Admin panel",
      description: "Manage system access",
      href: "/admin",
      primary: true,
    });
    actions[1].primary = false;
  }

  return actions;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState({
    laundry: null,
    disputes: null,
    errors: {},
  });
  const [overviewLoading, setOverviewLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/auth");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (!canAccess(currentUser.role, "/dashboard")) {
      router.push("/auth");
      return;
    }

    let active = true;
    const userTimer = window.setTimeout(() => {
      if (active) {
        setUser(currentUser);
      }
    }, 0);

    async function loadOverview() {
      const token = localStorage.getItem("token");

      if (!token) {
        setOverview((current) => ({
          ...current,
          errors: {
            laundry: "Your session has expired. Please sign in again.",
            disputes: "Your session has expired. Please sign in again.",
          },
        }));
        setOverviewLoading(false);
        return;
      }

      const resources = [
        { key: "laundry", endpoint: "/api/laundry", field: "laundry" },
        { key: "disputes", endpoint: "/api/disputes", field: "disputes" },
      ];

      const results = await Promise.all(
        resources.map(async (resource) => {
          try {
            const response = await fetch(resource.endpoint, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.message || "Unable to load this information.");
            }

            return { key: resource.key, value: data[resource.field] || null };
          } catch {
            return { key: resource.key, error: "Unable to load this information." };
          }
        })
      );

      if (active) {
        setOverview((current) => {
          const next = { ...current, errors: {} };

          results.forEach((result) => {
            if (result.error) {
              next.errors[result.key] = result.error;
            } else {
              next[result.key] = result.value;
            }
          });

          return next;
        });
        setOverviewLoading(false);
      }
    }

    loadOverview();

    return () => {
      active = false;
      window.clearTimeout(userTimer);
    };
  }, [router]);

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600" role="status">
          Loading your dashboard…
        </p>
      </main>
    );
  }

  const laundry = overview.laundry || [];
  const disputes = overview.disputes || [];
  const activeLaundry = laundry.filter((item) => activeStatuses.has(item.status));
  const readyLaundry = laundry.filter((item) => item.status === "ready_for_pickup");
  const openDisputes = disputes.filter(
    (item) => item.status === "open" || item.status === "under_review"
  );
  const pendingVerification = laundry.filter((item) => item.status === "submitted");
  const summaryCards = [
    {
      label: user.role === "student" ? "Active requests" : "Active laundry",
      value: overview.laundry === null ? null : activeLaundry.length,
      note: user.role === "student" ? "Your laundry in progress" : "Requests in the workflow",
      color: "bg-blue-50 text-blue-700",
      resource: "laundry",
    },
    {
      label: "Ready for pickup",
      value: overview.laundry === null ? null : readyLaundry.length,
      note: "Awaiting student collection",
      color: "bg-emerald-50 text-emerald-700",
      resource: "laundry",
    },
    ...(user.role !== "student"
      ? [{
          label: "Awaiting verification",
          value: overview.laundry === null ? null : pendingVerification.length,
          note: "Newly submitted requests",
          color: "bg-amber-50 text-amber-700",
          resource: "laundry",
        }]
      : []),
    {
      label: user.role === "student" ? "Open disputes" : "Disputes to review",
      value: overview.disputes === null ? null : openDisputes.length,
      note: "Open or under review",
      color: "bg-rose-50 text-rose-700",
      resource: "disputes",
    },
  ];
  const recentLaundry = laundry.slice(0, 5);
  const quickActions = getQuickActions(user.role);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-8 rounded-3xl bg-gradient-to-r from-blue-800 to-blue-700 px-6 py-8 text-white shadow-sm sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-100">
            {user.role} dashboard
          </p>
          <h2 className="mt-3 break-words text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome, {user.name}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">
            {user.role === "student"
              ? "Keep track of your laundry requests, pickup updates and any issues."
              : "Review laundry progress and stay on top of hostel laundry operations."}
          </p>
        </section>

        <section aria-labelledby="overview-heading">
          <div className="mb-4">
            <h3 id="overview-heading" className="text-xl font-bold text-slate-900">
              Overview
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Current information from your laundry and dispute records.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-600">{card.label}</p>
                  <span className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${card.color}`}>
                    {card.label === "Open disputes" || card.label === "Disputes to review"
                      ? "Issues"
                      : "Laundry"}
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                  {overviewLoading && card.value === null
                    ? "—"
                    : card.value === null
                      ? "Unavailable"
                      : card.value}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {overview.errors[card.resource] || card.note}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
          <section aria-labelledby="recent-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 id="recent-heading" className="text-xl font-bold text-slate-900">
                  Recent laundry
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Latest requests and their current status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push(user.role === "student" ? "/laundry" : "/staff")}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                View all
              </button>
            </div>

            {overviewLoading && overview.laundry === null ? (
              <p className="mt-6 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600" role="status">
                Loading recent laundry…
              </p>
            ) : overview.errors.laundry ? (
              <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-5 text-sm text-rose-800" role="alert">
                Laundry information is temporarily unavailable.
              </p>
            ) : recentLaundry.length === 0 ? (
              <p className="mt-6 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600">
                No laundry requests to show yet.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-100">
                {recentLaundry.map((item) => (
                  <li key={item._id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-slate-900">
                        {item.tagId || "Laundry request"}
                      </p>
                      {user.role !== "student" && item.student?.name && (
                        <p className="mt-1 text-sm text-slate-500">{item.student.name}</p>
                      )}
                      <p className="mt-1 text-xs text-slate-500">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "Date not available"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
                      {statusLabels[item.status] || item.status || "Status unavailable"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="quick-actions-heading">
            <div className="mb-4">
              <h3 id="quick-actions-heading" className="text-xl font-bold text-slate-900">
                Quick actions
              </h3>
              <p className="mt-1 text-sm text-slate-600">Go straight to a service.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {quickActions.map((action) => (
                <button
                  key={`${action.href}-${action.label}`}
                  type="button"
                  onClick={() => router.push(action.href)}
                  className={`rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    action.primary
                      ? "border-blue-700 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                      : "border-slate-200 bg-white text-slate-900 shadow-sm hover:border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  <span className="block font-semibold">{action.label}</span>
                  <span className={`mt-1 block text-sm ${action.primary ? "text-blue-100" : "text-slate-500"}`}>
                    {action.description}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-slate-900">Account information</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Name</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-900">{user.name}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-900">{user.email}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Role</p>
              <p className="mt-1 text-sm font-semibold capitalize text-slate-900">{user.role}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
