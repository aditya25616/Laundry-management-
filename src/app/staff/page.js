"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const statusLabels = {
  submitted: "Submitted",
  tag_verified: "Tag Verified",
  batched: "Batched",
  processing: "Processing",
  quality_check: "Quality Check",
  ready_for_pickup: "Ready for Pickup",
  picked_up: "Picked Up",
  completed: "Completed",
  disputed: "Disputed",
};

const statusColors = {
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

function formatDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString();
}

export default function StaffPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [laundry, setLaundry] = useState([]);
  const [laundryLoaded, setLaundryLoaded] = useState(false);
  const [disputes, setDisputes] = useState(null);
  const [laundryError, setLaundryError] = useState("");
  const [disputeError, setDisputeError] = useState("");
  const [message, setMessage] = useState("");
  const [dataLoading, setDataLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  const loadLaundry = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/auth");
      return;
    }

    try {
      const response = await fetch("/api/laundry", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setLaundry(data.laundry || []);
        setLaundryLoaded(true);
        setLaundryError("");
      } else {
        setLaundryError(data.message || "Unable to load laundry requests.");
      }
    } catch (error) {
      setLaundryError("Failed to load laundry. Please try again.");
    }
  }, [router]);

  const loadDisputes = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      return;
    }

    try {
      const response = await fetch("/api/disputes", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();

      if (response.ok) {
        setDisputes(data.disputes || []);
        setDisputeError("");
      } else {
        setDisputes(null);
        setDisputeError(data.message || "Unable to load disputes.");
      }
    } catch (error) {
      setDisputes(null);
      setDisputeError("Failed to load disputes.");
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    setDataLoading(true);
    await Promise.all([loadLaundry(), loadDisputes()]);
    setDataLoading(false);
  }, [loadDisputes, loadLaundry]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/auth");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (!canAccess(currentUser.role, "/staff")) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadDashboardData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboardData, router]);

  async function verifyTag(laundryId) {
    setVerifying(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("/api/laundry/status", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          laundryId,
          status: "tag_verified",
          remarks: "Laundry tag verified by staff",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage("Laundry tag verified successfully.");
      await loadLaundry();
    } catch (error) {
      setMessage("Failed to verify laundry tag.");
    } finally {
      setVerifying(false);
    }
  }

  if (!user || dataLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600" role="status">
          {user?.role === "admin"
  ? "Loading laundry requests…"
  : "Loading staff dashboard…"}
        </p>
      </main>
    );
  }

  const submittedLaundry = laundry.filter((item) => item.status === "submitted");
  const verifiedLaundry = laundry.filter((item) => item.status === "tag_verified");
  const activeLaundry = laundry.filter(
    (item) => item.status !== "completed" && item.status !== "picked_up"
  );
  const readyForPickup = laundry.filter(
    (item) => item.status === "ready_for_pickup"
  );
  const openDisputes =
    disputes?.filter((item) => item.status === "open").length ?? null;

  const recentActivity = laundry
    .map((item) => {
      const history = Array.isArray(item.statusHistory)
        ? item.statusHistory
        : [];
      const latestHistory = history[history.length - 1];
      const activityDate =
        latestHistory?.changedAt || item.updatedAt || item.createdAt;

      return {
        item,
        activityDate,
        activityStatus: latestHistory?.status || item.status,
        activityRemarks: latestHistory?.remarks,
      };
    })
    .filter(
      (activity) =>
        activity.item.status !== "submitted" && activity.activityDate
    )
    .sort(
      (first, second) =>
        new Date(second.activityDate).getTime() -
        new Date(first.activityDate).getTime()
    )
    .slice(0, 6);

  const summaryCards = [
    {
      label: "Pending verification",
      value: laundryLoaded ? submittedLaundry.length : null,
      note: "Waiting for a staff tag check",
      color: "bg-blue-50 text-blue-800",
    },
    {
      label: "Ready for batch",
      value: laundryLoaded ? verifiedLaundry.length : null,
      note: "Tags verified and awaiting batching",
      color: "bg-indigo-50 text-indigo-800",
    },
    {
      label: "Active laundry",
      value: laundryLoaded ? activeLaundry.length : null,
      note: "Requests still in the workflow",
      color: "bg-amber-50 text-amber-800",
    },
    {
      label: "Ready for pickup",
      value: laundryLoaded ? readyForPickup.length : null,
      note: "Waiting for student collection",
      color: "bg-emerald-50 text-emerald-800",
    },
    {
      label: "Open disputes",
      value: openDisputes,
      note: "Reports awaiting review",
      color: "bg-rose-50 text-rose-800",
    },
  ];

  const actionLinks = [
    {
      title: "Verify laundry tags",
      description: `${laundryLoaded ? submittedLaundry.length : "—"} requests waiting for verification`,
      href: "#pending-verification",
      primary: true,
    },
    {
      title: "Manage batches",
      description: "Group verified requests and move batches forward",
      href: "/batches",
    },
    {
      title: "View disputes",
      description: "Review reported laundry issues",
      href: "/disputes",
    },
    {
      title: "Notifications",
      description: "Check operational updates",
      href: "/notifications",
    },
  ];

  function getRequestAction(item) {
    if (item.status === "tag_verified") {
      return (
        <button
          type="button"
          onClick={() => router.push("/batches")}
          className="min-h-10 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Add to batch
        </button>
      );
    }

    const actionLabels = {
      batched: "Managed by batch",
      processing: "Managed by batch",
      quality_check: "Managed by batch",
      ready_for_pickup: "Waiting for student pickup",
      picked_up: "Pickup confirmed",
      completed: "Completed",
      disputed: "Dispute raised",
    };

    return (
      <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
        {actionLabels[item.status] || "No action available"}
      </span>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-8 rounded-3xl bg-gradient-to-r from-blue-800 to-blue-700 px-6 py-8 text-white shadow-sm sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-100">
  {user.role === "admin" ? "Laundry management" : "Staff dashboard"}
</p>

<h2 className="mt-3 break-words text-3xl font-bold tracking-tight sm:text-4xl">
  {user.role === "admin" ? "Laundry Requests" : `Welcome, ${user.name}`}
</h2>

<p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">
  {user.role === "admin"
    ? "Review laundry requests, verify tags, and monitor the laundry workflow."
    : "Manage laundry requests, verify tags, and keep every batch moving."}
</p>
        </section>

        {message && (
          <div
            role="status"
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              message.toLowerCase().includes("success")
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {message}
          </div>
        )}

        {laundryError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            Laundry data could not be loaded: {laundryError}
          </div>
        )}

        {disputeError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            Dispute summary is unavailable: {disputeError}
          </div>
        )}

        <section aria-labelledby="staff-overview-heading">
          <div className="mb-4">
            <h3
              id="staff-overview-heading"
              className="text-xl font-bold text-slate-900"
            >
              Overview
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Current counts from laundry and dispute records.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {summaryCards.map((card) => (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-600">
                    {card.label}
                  </p>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${card.color}`}
                  >
                    {card.label === "Open disputes" ? "Disputes" : "Laundry"}
                  </span>
                </div>
                <p className="mt-4 break-words text-3xl font-bold tracking-tight text-slate-900">
                  {card.value === null ? "Unavailable" : card.value}
                </p>
                <p className="mt-1 text-sm text-slate-500">{card.note}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="quick-actions-heading" className="mt-8">
          <div className="mb-4">
            <h3
              id="quick-actions-heading"
              className="text-xl font-bold text-slate-900"
            >
              Quick actions
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Go directly to a staff task.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {actionLinks.map((action) => (
              <button
                key={action.title}
                type="button"
                onClick={() =>
                  action.href.startsWith("#")
                    ? document
                        .querySelector(action.href)
                        ?.scrollIntoView({ behavior: "smooth" })
                    : router.push(action.href)
                }
                className={`min-w-0 rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  action.primary
                    ? "border-blue-700 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                    : "border-slate-200 bg-white text-slate-900 shadow-sm hover:border-blue-200 hover:bg-blue-50"
                }`}
              >
                <span className="block font-semibold">{action.title}</span>
                <span
                  className={`mt-1 block text-sm leading-5 ${
                    action.primary ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  {action.description}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section
          id="pending-verification"
          aria-labelledby="pending-verification-heading"
          className="mt-8"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3
                id="pending-verification-heading"
                className="text-xl font-bold text-slate-900 sm:text-2xl"
              >
                Pending tag verification
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Check each tag before adding its request to a batch.
              </p>
            </div>
            {laundryLoaded && (
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-800">
                {submittedLaundry.length} waiting
              </span>
            )}
          </div>

          {laundryError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6 text-sm text-rose-800">
              Verification requests are unavailable until laundry data loads.
            </div>
          ) : submittedLaundry.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
              <h4 className="font-semibold text-slate-900">
                No laundry waiting for verification
              </h4>
              <p className="mt-1 text-sm text-slate-600">
                New student submissions will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {submittedLaundry.map((item) => (
                <article
                  key={item._id}
                  className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="break-all font-bold text-slate-900">
                          {item.tagId || "Tag ID unavailable"}
                        </h4>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColors.submitted}`}
                        >
                          Submitted
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        Student:{" "}
                        <span className="font-semibold text-slate-800">
                          {item.student?.name || "Not available"}
                        </span>
                      </p>
                      {item.student?.email && (
                        <p className="mt-0.5 break-all text-xs text-slate-500">
                          {item.student.email}
                        </p>
                      )}
                      {formatDate(item.createdAt) && (
                        <p className="mt-1 text-xs text-slate-500">
                          Submitted {formatDate(item.createdAt)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => verifyTag(item._id)}
                      className="min-h-11 shrink-0 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {verifying ? "Verifying…" : "Verify tag"}
                    </button>
                  </div>
                  {(item.items || []).length > 0 && (
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {item.items.map((laundryItem, index) => (
                        <li
                          key={
                            laundryItem._id ||
                            `${laundryItem.name}-${index}`
                          }
                          className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3"
                        >
                          <span className="min-w-0">
                            <span className="block break-words text-sm font-medium text-slate-900">
                              {laundryItem.name}
                            </span>
                            {laundryItem.description && (
                              <span className="mt-1 block break-words text-xs text-slate-500">
                                {laundryItem.description}
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                            × {laundryItem.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Laundry activity
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Latest status changes from laundry history.
            </p>
          </div>

          {laundryError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6 text-sm text-rose-800">
              Laundry activity is unavailable until the request list loads.
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
              <h4 className="font-semibold text-slate-900">
                {laundry.length === 0
                  ? "No active laundry requests"
                  : "No recent activity available"}
              </h4>
              <p className="mt-1 text-sm text-slate-600">
                {laundry.length === 0
                  ? "Laundry status activity will appear here as requests move through the workflow."
                  : "Recent status updates are not available for these requests yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map(
                ({ item, activityDate, activityStatus, activityRemarks }) => (
                  <article
                    key={item._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="break-all font-semibold text-slate-900">
                            {item.tagId || "Laundry request"}
                          </h4>
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              statusColors[item.status] ||
                              "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                          >
                            {statusLabels[item.status] || item.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">
                          Student:{" "}
                          <span className="font-medium text-slate-800">
                            {item.student?.name || "Not available"}
                          </span>
                        </p>
                        {item.student?.email && (
                          <p className="mt-0.5 break-all text-xs text-slate-500">
                            {item.student.email}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          {item.batch?.batchNumber && (
                            <span>
                              Batch:{" "}
                              <span className="font-semibold text-slate-700">
                                {item.batch.batchNumber}
                              </span>
                            </span>
                          )}
                          <time dateTime={activityDate}>
                            {formatDate(activityDate)}
                          </time>
                        </div>
                        {activityRemarks && (
                          <p className="mt-2 break-words text-sm text-slate-600">
                            {activityRemarks}
                          </p>
                        )}
                        {(item.items || []).length > 0 && (
                          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                            {item.items.map((laundryItem, index) => (
                              <li
                                key={
                                  laundryItem._id ||
                                  `${laundryItem.name}-${index}`
                                }
                                className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                              >
                                <span className="min-w-0">
                                  <span className="block break-words text-sm font-medium text-slate-900">
                                    {laundryItem.name}
                                  </span>
                                  {laundryItem.description && (
                                    <span className="mt-0.5 block break-words text-xs text-slate-500">
                                      {laundryItem.description}
                                    </span>
                                  )}
                                </span>
                                <span className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700">
                                  × {laundryItem.quantity}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {item.status === "tag_verified" ? (
                        <button
                          type="button"
                          onClick={() => router.push("/batches")}
                          className="min-h-10 shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        >
                          Add to batch
                        </button>
                      ) : (
                        item.status !== "submitted" && getRequestAction(item)
                      )}
                    </div>

                    {item.status === "submitted" && (
                      <div className="mt-3">
                        <button
                          type="button"
                          disabled={verifying}
                          onClick={() => verifyTag(item._id)}
                          className="min-h-10 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {verifying ? "Verifying…" : "Verify tag"}
                        </button>
                      </div>
                    )}

                    {(item.hasIssue ||
                      item.issueType ||
                      item.issueDescription) && (
                      <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                          Laundry issue
                        </p>
                        {item.issueType && (
                          <p className="mt-1 text-sm font-medium capitalize text-rose-900">
                            {String(item.issueType).replaceAll("_", " ")}
                          </p>
                        )}
                        {item.issueDescription && (
                          <p className="mt-1 break-words text-sm leading-5 text-rose-800">
                            {item.issueDescription}
                          </p>
                        )}
                        {!item.issueDescription && !item.issueType && (
                          <p className="mt-1 text-sm text-rose-800">
                            This request has a recorded issue.
                          </p>
                        )}
                      </div>
                    )}

                    {Array.isArray(item.statusHistory) &&
                      item.statusHistory.length > 0 && (
                        <details className="mt-4 border-t border-slate-100 pt-3">
                          <summary className="cursor-pointer text-sm font-semibold text-blue-800 outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-blue-500">
                            View status history
                          </summary>
                          <ol className="mt-3 space-y-3">
                            {item.statusHistory.map((history, index) => (
                              <li
                                key={`${history.status}-${history.changedAt || index}`}
                                className="flex gap-3"
                              >
                                <span
                                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                    index === item.statusHistory.length - 1
                                      ? "bg-blue-700"
                                      : "bg-slate-300"
                                  }`}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-800">
                                    {statusLabels[history.status] ||
                                      history.status}
                                  </p>
                                  {history.changedAt && (
                                    <p className="mt-0.5 text-xs text-slate-500">
                                      {formatDate(history.changedAt)}
                                    </p>
                                  )}
                                  {history.remarks && (
                                    <p className="mt-1 break-words text-sm text-slate-600">
                                      {history.remarks}
                                    </p>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}
                  </article>
                )
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
