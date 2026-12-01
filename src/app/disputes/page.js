"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";

const disputeTypes = [
  {
    value: "missing_item",
    label: "Missing Item",
  },
  {
    value: "damaged_item",
    label: "Damaged Item",
  },
  {
    value: "wrong_item",
    label: "Wrong Item",
  },
  {
    value: "wrong_quantity",
    label: "Wrong Quantity",
  },
  {
    value: "other",
    label: "Other",
  },
];

const disputeStatusLabels = {
  open: "Open",
  under_review: "Under Review",
  resolved: "Resolved",
  rejected: "Rejected",
};

const disputeStatusColors = {
  open: "border-amber-200 bg-amber-50 text-amber-800",
  under_review: "border-blue-200 bg-blue-50 text-blue-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-rose-200 bg-rose-50 text-rose-800",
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

export default function DisputesPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [laundry, setLaundry] = useState([]);
  const [disputes, setDisputes] = useState([]);

  const [laundryId, setLaundryId] = useState("");
  const [type, setType] = useState("missing_item");
  const [description, setDescription] = useState("");

  const [resolutionText, setResolutionText] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  const loadData = useCallback(async (role) => {
    setLoadError("");

    try {
      const token = localStorage.getItem("token");

      const disputeResponse = await fetch("/api/disputes", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const disputeData = await disputeResponse.json();

      if (disputeResponse.ok) {
        setDisputes(disputeData.disputes || []);
      } else {
        setLoadError(disputeData.message || "Unable to load disputes.");
      }

      if (role === "student") {
        const laundryResponse = await fetch("/api/laundry", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const laundryData = await laundryResponse.json();

        if (laundryResponse.ok) {
          setLaundry(laundryData.laundry || []);
        } else {
          setLoadError(laundryData.message || "Unable to load laundry requests.");
        }
      }
    } catch (error) {
      setLoadError("Failed to load dispute data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/auth");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (
      currentUser.role !== "student" &&
      currentUser.role !== "staff" &&
      currentUser.role !== "admin"
    ) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadData(currentUser.role);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData, router]);

  async function submitDispute(e) {
    e.preventDefault();

    if (!laundryId) {
      setMessage("Please select a laundry request.");
      return;
    }

    if (!description.trim()) {
      setMessage("Please describe the problem.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("/api/disputes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          laundryId,
          type,
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage("Dispute submitted successfully.");

      setLaundryId("");
      setType("missing_item");
      setDescription("");

      await loadData("student");
    } catch (error) {
      setMessage("Failed to submit dispute.");
    } finally {
      setSubmitting(false);
    }
  }

  function updateResolutionText(disputeId, value) {
    setResolutionText((current) => ({
      ...current,
      [disputeId]: value,
    }));
  }

  async function updateDispute(disputeId, status) {
    if (
      (status === "resolved" || status === "rejected") &&
      !resolutionText[disputeId]?.trim()
    ) {
      setMessage(
        "Please enter a resolution before completing the dispute."
      );
      return;
    }

    setUpdatingId(disputeId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("/api/disputes", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          disputeId,
          status,
          resolution: resolutionText[disputeId] || "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage("Dispute updated successfully.");

      await loadData(user.role);
    } catch (error) {
      setMessage("Failed to update dispute.");
    } finally {
      setUpdatingId(null);
    }
  }

  if (!user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-sm font-medium text-slate-600" role="status">
          Loading dispute information…
        </div>
      </main>
    );
  }

  const isStudent = user.role === "student";
  const isStaff = user.role === "staff";
  const isAdmin = user.role === "admin";
  const canManageDisputes = isStaff || isAdmin;
  const disputeGroups = Object.keys(disputeStatusLabels).map((status) => ({
    status,
    disputes: disputes.filter((dispute) => dispute.status === status),
  }));

  function renderDisputeCard(dispute) {
    const typeLabel =
      disputeTypes.find((item) => item.value === dispute.type)?.label ||
      String(dispute.type || "Other")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
    const createdAt = formatDate(dispute.createdAt);
    const updatedAt = formatDate(dispute.updatedAt);
    const resolvedAt = formatDate(dispute.resolvedAt);

    return (
      <article
        key={dispute._id}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h4 className="text-lg font-bold text-slate-900">{typeLabel}</h4>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                  disputeStatusColors[dispute.status] ||
                  "border-slate-200 bg-slate-100 text-slate-700"
                }`}
              >
                {disputeStatusLabels[dispute.status] || dispute.status}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              <p>
                Tag ID:{" "}
                <span className="break-all font-semibold text-slate-800">
                  {dispute.laundry?.tagId || "Not available"}
                </span>
              </p>
              {createdAt && (
                <p>
                  Reported: <span className="font-medium text-slate-700">{createdAt}</span>
                </p>
              )}
              {canManageDisputes && (
                <>
                  <p>
                    Student:{" "}
                    <span className="font-medium text-slate-800">
                      {dispute.student?.name || "Not available"}
                    </span>
                  </p>
                  <p className="break-all">
                    Email:{" "}
                    <span className="font-medium text-slate-800">
                      {dispute.student?.email || "Not available"}
                    </span>
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Description
          </p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">
            {dispute.description}
          </p>
        </div>

        {canManageDisputes && (
          <div className="mt-4 rounded-xl border border-slate-200 p-4 sm:p-5">
            <h5 className="font-semibold text-slate-900">Dispute actions</h5>
            <label
              htmlFor={`resolution-${dispute._id}`}
              className="mb-1.5 mt-4 block text-sm font-medium text-slate-700"
            >
              Review notes or resolution
            </label>
            <textarea
              id={`resolution-${dispute._id}`}
              value={resolutionText[dispute._id] || ""}
              onChange={(event) =>
                updateResolutionText(dispute._id, event.target.value)
              }
              placeholder="Add review notes or explain the resolution or rejection."
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <div className="mt-4 flex flex-wrap gap-2.5">
              {dispute.status === "open" && (
                <button
                  type="button"
                  disabled={updatingId === dispute._id}
                  onClick={() => updateDispute(dispute._id, "under_review")}
                  className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {updatingId === dispute._id ? "Updating…" : "Start review"}
                </button>
              )}

              {dispute.status !== "resolved" &&
                dispute.status !== "rejected" && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === dispute._id}
                      onClick={() => updateDispute(dispute._id, "resolved")}
                      className="min-h-10 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {updatingId === dispute._id ? "Updating…" : "Resolve"}
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === dispute._id}
                      onClick={() => updateDispute(dispute._id, "rejected")}
                      className="min-h-10 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-800 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {updatingId === dispute._id ? "Updating…" : "Reject"}
                    </button>
                  </>
                )}
            </div>
          </div>
        )}

        {dispute.resolution && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Resolution
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-emerald-950">
              {dispute.resolution}
            </p>
          </div>
        )}

        {(dispute.handledBy?.name || updatedAt || resolvedAt) && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
            {dispute.handledBy?.name && (
              <p>
                Handled by{" "}
                <span className="font-semibold text-slate-700">{dispute.handledBy.name}</span>
              </p>
            )}
            {updatedAt && (
              <p>
                Last updated: <span className="font-medium text-slate-700">{updatedAt}</span>
              </p>
            )}
            {resolvedAt && (
              <p>
                Resolved: <span className="font-medium text-slate-700">{resolvedAt}</span>
              </p>
            )}
          </div>
        )}
      </article>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
            Laundry services
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Disputes
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            {isStudent
              ? "Report and track issues with your laundry requests."
              : "Review reported laundry issues and track their resolution."}
          </p>
        </section>

        {loadError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {loadError}
          </div>
        )}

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

        {isStudent && (
          <section
            id="dispute-form"
            className="mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
                Report a problem
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                Create a dispute
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Select the laundry request and tell us what happened.
              </p>
            </div>

            <form onSubmit={submitDispute} className="space-y-5 p-5 sm:p-7">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="dispute-laundry"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Laundry request
                  </label>
                  <select
                    id="dispute-laundry"
                    value={laundryId}
                    onChange={(event) => setLaundryId(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select a laundry request</option>
                    {laundry.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.tagId || "Laundry request"} —{" "}
                        {String(item.status || "status unavailable").replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                  {laundry.length === 0 && (
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      No laundry requests are available to attach to a dispute.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="dispute-type"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Dispute type
                  </label>
                  <select
                    id="dispute-type"
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    {disputeTypes.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dispute-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="dispute-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the issue, including which item is affected and what happened."
                  rows={4}
                  required
                  className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "Submit dispute"}
              </button>
            </form>
          </section>
        )}

        <section>
          <div className="mb-5">
            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {isStudent ? "Dispute history" : "Student disputes"}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {isStudent
                ? "Track the status of your reported problems."
                : "Review and resolve reported laundry problems."}
            </p>
          </div>

          {disputes.length === 0 ? (
            loadError ? null : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-xl font-bold text-blue-800" aria-hidden="true">
                !
              </div>
              <h4 className="mt-4 text-xl font-bold text-slate-900">
                No disputes yet
              </h4>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                {isStudent
                  ? "If you have an issue with your laundry, you can report it here."
                  : "New student disputes will appear here when they are reported."}
              </p>
              {isStudent && (
                <a
                  href="#dispute-form"
                  className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Create a dispute
                </a>
              )}
            </div>
            )
          ) : (
            isStudent ? (
              <div className="space-y-4">{disputes.map(renderDisputeCard)}</div>
            ) : (
              <div className="space-y-6">
                {disputeGroups.map((group) => (
                  <section
                    key={group.status}
                    aria-labelledby={`dispute-group-${group.status}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h4
                        id={`dispute-group-${group.status}`}
                        className="text-base font-bold text-slate-900"
                      >
                        {disputeStatusLabels[group.status]} disputes
                      </h4>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {group.disputes.length}
                      </span>
                    </div>
                    {group.disputes.length > 0 ? (
                      <div className="space-y-4">
                        {group.disputes.map(renderDisputeCard)}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                        No {disputeStatusLabels[group.status].toLowerCase()} disputes.
                      </p>
                    )}
                  </section>
                ))}
              </div>
            )
          )}
        </section>
      </div>
    </main>
  );
}