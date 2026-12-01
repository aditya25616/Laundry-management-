"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const statusLabels = {
  created: "Created",
  processing: "Processing",
  quality_check: "Quality Check",
  ready_for_pickup: "Ready for Pickup",
  completed: "Completed",
};

const nextStatus = {
  created: "processing",
  processing: "quality_check",
};

const nextActionLabels = {
  processing: "Start processing",
  quality_check: "Move to quality check",
};

const statusColors = {
  created: "border-blue-200 bg-blue-50 text-blue-800",
  processing: "border-amber-200 bg-amber-50 text-amber-800",
  quality_check: "border-orange-200 bg-orange-50 text-orange-800",
  ready_for_pickup: "border-emerald-200 bg-emerald-50 text-emerald-800",
  completed: "border-slate-200 bg-slate-100 text-slate-700",
};

const laundryStatusLabels = {
  batched: "Batched",
  processing: "Processing",
  quality_check: "Quality Check",
  ready_for_pickup: "Ready for Pickup",
  picked_up: "Picked Up",
  completed: "Completed",
};

const batchStatuses = [
  "created",
  "processing",
  "quality_check",
  "ready_for_pickup",
  "completed",
];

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

export default function BatchesPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [laundry, setLaundry] = useState([]);
  const [batches, setBatches] = useState([]);
  const [selectedLaundry, setSelectedLaundry] = useState([]);
  const [remarks, setRemarks] = useState("");
  const [qualityRemarks, setQualityRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updatingBatch, setUpdatingBatch] = useState(null);
  const [message, setMessage] = useState("");
  const [loadErrors, setLoadErrors] = useState({
    laundry: "",
    batches: "",
  });

  const loadData = useCallback(async () => {
    setLoadErrors({ laundry: "", batches: "" });

    try {
      const token = localStorage.getItem("token");
      const [laundryResponse, batchResponse] = await Promise.all([
        fetch("/api/laundry", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch("/api/batches", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const laundryData = await laundryResponse.json();
      const batchData = await batchResponse.json();
      const errors = {
        laundry: "",
        batches: "",
      };

      if (laundryResponse.ok) {
        setLaundry(laundryData.laundry || []);
      } else {
        errors.laundry =
          laundryData.message || "Unable to load laundry requests.";
      }

      if (batchResponse.ok) {
        setBatches(batchData.batches || []);
      } else {
        errors.batches = batchData.message || "Unable to load batches.";
      }
      setLoadErrors(errors);
    } catch (error) {
      setLoadErrors({
        laundry: "Failed to load laundry requests. Please try again.",
        batches: "Failed to load batches. Please try again.",
      });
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

    if (!canAccess(currentUser.role, "/batches")) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData, router]);

  function toggleLaundry(laundryId) {
    setSelectedLaundry((current) =>
      current.includes(laundryId)
        ? current.filter((id) => id !== laundryId)
        : [...current, laundryId]
    );
  }

  async function createBatch() {
    if (selectedLaundry.length === 0) {
      setMessage("Select at least one laundry.");
      return;
    }

    setCreating(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/batches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          laundryIds: selectedLaundry,
          remarks,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage("Batch created successfully.");
      setSelectedLaundry([]);
      setRemarks("");

      await loadData();
    } catch (error) {
      setMessage("Failed to create batch.");
    } finally {
      setCreating(false);
    }
  }

  async function updateBatchStatus(batch, status, batchRemarks = "") {
    setUpdatingBatch(batch._id);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/batches/status", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          batchId: batch._id,
          status,
          remarks: batchRemarks,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setMessage(`Batch ${batch.batchNumber} moved to ${statusLabels[status]}.`);

      if (status === "ready_for_pickup") {
        setQualityRemarks((current) => {
          const updated = { ...current };
          delete updated[batch._id];
          return updated;
        });
      }

      await loadData();
    } catch (error) {
      setMessage("Failed to update batch status.");
    } finally {
      setUpdatingBatch(null);
    }
  }

  function getBatchLaundry(batchId) {
    return laundry.filter(
      (item) => item.batch && item.batch._id === batchId
    );
  }

  function getTotalItems(batchLaundry) {
    return batchLaundry.reduce(
      (total, laundryItem) =>
        total +
        (laundryItem.items || []).reduce(
          (itemTotal, item) => itemTotal + Number(item.quantity || 0),
          0
        ),
      0
    );
  }

  function updateQualityRemarks(batchId, value) {
    setQualityRemarks((current) => ({
      ...current,
      [batchId]: value,
    }));
  }

  async function passQualityCheck(batch) {
    const remarksText = qualityRemarks[batch._id]?.trim() || "";

    if (!remarksText) {
      setMessage(
        "Please enter quality check remarks before passing the batch."
      );
      return;
    }

    await updateBatchStatus(
      batch,
      "ready_for_pickup",
      `Quality check passed: ${remarksText}`
    );
  }

  if (!user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600" role="status">
          Loading batches…
        </p>
      </main>
    );
  }

  const availableLaundry = laundry.filter(
    (item) => item.status === "tag_verified" && !item.batch
  );
  const isSuccessfulMessage =
    message.toLowerCase().includes("success") ||
    message.toLowerCase().includes("moved to");

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
            Laundry services
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Batches
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Manage laundry batches and track their processing stages.
          </p>
        </section>

        {loadErrors.laundry && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            Laundry requests could not be loaded: {loadErrors.laundry}
          </div>
        )}

        {loadErrors.batches && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            Batches could not be loaded: {loadErrors.batches}
          </div>
        )}

        {message && (
          <div
            role="status"
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              isSuccessfulMessage
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {message}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div
            id="create-batch"
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
                Tag-verified laundry
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                Create a batch
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Select verified laundry requests to group for processing.
              </p>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {loadErrors.laundry ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-5 text-sm text-rose-800">
                  Available laundry cannot be shown until the request list loads.
                </div>
              ) : availableLaundry.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-600">
                  No tag-verified laundry is waiting for batching.
                </div>
              ) : (
                <div className="space-y-3">
                  {availableLaundry.map((item) => {
                    const itemCount = (item.items || []).reduce(
                      (total, laundryItem) =>
                        total + Number(laundryItem.quantity || 0),
                      0
                    );

                    return (
                      <label
                        key={item._id}
                        className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          selectedLaundry.includes(item._id)
                            ? "border-blue-300 bg-blue-50"
                            : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedLaundry.includes(item._id)}
                          onChange={() => toggleLaundry(item._id)}
                          className="mt-1 h-4 w-4 shrink-0 accent-blue-700"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="break-all font-semibold text-slate-900">
                              {item.tagId || "Laundry request"}
                            </span>
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                              Tag verified
                            </span>
                          </span>
                          <span className="mt-2 block text-sm text-slate-600">
                            Student: {item.student?.name || "Not available"}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            {(item.items || []).length} item type(s) · {itemCount} pieces
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div>
                <label
                  htmlFor="batch-remarks"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Batch remarks <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <textarea
                  id="batch-remarks"
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  placeholder="Add notes for this batch"
                  rows={3}
                  className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="button"
                onClick={createBatch}
                disabled={creating || selectedLaundry.length === 0}
                className="min-h-11 w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating
                  ? "Creating batch…"
                  : `Create batch${selectedLaundry.length > 0 ? ` (${selectedLaundry.length})` : ""}`}
              </button>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
                Batch workflow
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                Processing stages
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Batches move through each stage in order.
              </p>
            </div>
            <ol className="space-y-3">
              {batchStatuses.map((status, index) => (
                <li key={status} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-800">
                    {index + 1}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm font-semibold text-slate-800">
                      {statusLabels[status]}
                    </p>
                    {status === "quality_check" && (
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        Staff verifies laundry quality before pickup.
                      </p>
                    )}
                    {status === "ready_for_pickup" && (
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        Students confirm pickup before the batch can be completed.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </section>

        <section className="mt-8">
          <div className="mb-5">
            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Batch management
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Review batch contents, progress, and quality checks.
            </p>
          </div>

          {batches.length === 0 && loadErrors.batches ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-7 text-center">
              <h4 className="font-semibold text-rose-900">Batch list unavailable</h4>
              <p className="mt-1 text-sm text-rose-800">
                Resolve the loading issue above and refresh to view existing batches.
              </p>
            </div>
          ) : batches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
              <div
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-xl font-bold text-blue-800"
                aria-hidden="true"
              >
                +
              </div>
              <h4 className="mt-4 text-xl font-bold text-slate-900">No batches yet</h4>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                Create a batch to start processing laundry requests.
              </p>
              <a
                href="#create-batch"
                className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Create batch
              </a>
            </div>
          ) : (
            <div className="space-y-5">
              {batches.map((batch) => {
                const next = nextStatus[batch.status];
                const batchLaundry = getBatchLaundry(batch._id);
                const totalItems = getTotalItems(batchLaundry);
                const pickedUpCount = batchLaundry.filter(
                  (item) =>
                    item.status === "picked_up" || item.status === "completed"
                ).length;
                const requestCount = batch.laundryCount ?? batchLaundry.length;
                const currentStatusIndex = batchStatuses.indexOf(batch.status);
                const canComplete =
                  batchLaundry.length > 0 &&
                  pickedUpCount === batchLaundry.length &&
                  (batch.laundryCount === undefined ||
                    batch.laundryCount === batchLaundry.length);
                const batchDates = [
                  ["Created", batch.createdAt],
                  ["Processing started", batch.processingStartedAt],
                  ["Quality check", batch.qualityCheckAt],
                  ["Ready for pickup", batch.readyAt],
                  ["Completed", batch.completedAt],
                ].filter(([, value]) => formatDate(value));

                return (
                  <article
                    key={batch._id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="border-b border-slate-100 p-5 sm:p-6">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h4 className="break-all text-xl font-bold text-slate-900 sm:text-2xl">
                              {batch.batchNumber}
                            </h4>
                            <span
                              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                statusColors[batch.status] ||
                                "border-slate-200 bg-slate-100 text-slate-700"
                              }`}
                            >
                              {statusLabels[batch.status] || batch.status}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-slate-600">
                            Created by{" "}
                            <span className="font-semibold text-slate-800">
                              {batch.createdBy?.name || "Not available"}
                            </span>
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:min-w-56">
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Requests</p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                              {requestCount}
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Pieces</p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                              {totalItems}
                            </p>
                          </div>
                        </div>
                      </div>

                      {batchDates.length > 0 && (
                        <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {batchDates.map(([label, value]) => (
                            <div key={label} className="min-w-0">
                              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                {label}
                              </dt>
                              <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                                {formatDate(value)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>

                    <div className="p-5 sm:p-6">
                      <div>
                        <h5 className="font-bold text-slate-900">Batch status</h5>
                        <p className="mt-1 text-sm text-slate-600">
                          {pickedUpCount} of {requestCount} requests picked up
                        </p>
                      </div>

                      <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                        {batchStatuses.map((status, index) => {
                          const isComplete =
                            currentStatusIndex >= 0 &&
                            index < currentStatusIndex;
                          const isCurrent = index === currentStatusIndex;

                          return (
                            <li
                              key={status}
                              aria-current={isCurrent ? "step" : undefined}
                              className={`min-w-0 rounded-xl border p-3 ${
                                isCurrent
                                  ? "border-blue-300 bg-blue-50"
                                  : isComplete
                                    ? "border-emerald-200 bg-emerald-50/70"
                                    : "border-slate-200 bg-white"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                    isCurrent
                                      ? "bg-blue-700 text-white"
                                      : isComplete
                                        ? "bg-emerald-700 text-white"
                                        : "bg-slate-100 text-slate-500"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {isComplete ? "✓" : index + 1}
                                </span>
                                <span className="break-words text-xs font-semibold leading-4 text-slate-800">
                                  {statusLabels[status]}
                                </span>
                              </div>
                              <p
                                className={`mt-2 text-[11px] font-medium ${
                                  isCurrent
                                    ? "text-blue-800"
                                    : isComplete
                                      ? "text-emerald-800"
                                      : "text-slate-500"
                                }`}
                              >
                                {isCurrent
                                  ? "Current stage"
                                  : isComplete
                                    ? "Completed"
                                    : "Upcoming"}
                              </p>
                            </li>
                          );
                        })}
                      </ol>

                      <div className="mt-6 border-t border-slate-100 pt-5">
                        <div className="mb-4">
                          <h5 className="font-bold text-slate-900">
                            Laundry in this batch
                          </h5>
                          <p className="mt-1 text-sm text-slate-600">
                            Request details and item quantities.
                          </p>
                        </div>

                        {batchLaundry.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                            Laundry details are not available for this batch.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {batchLaundry.map((laundryItem) => {
                              const hasIssue =
                                laundryItem.hasIssue ||
                                laundryItem.issueType ||
                                laundryItem.issueDescription ||
                                laundryItem.status === "disputed";

                              return (
                                <section
                                  key={laundryItem._id}
                                  className="min-w-0 rounded-xl border border-slate-200 bg-white p-4"
                                >
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <p className="break-all font-semibold text-slate-900">
                                          {laundryItem.tagId || "Tag unavailable"}
                                        </p>
                                        <span
                                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                                            statusColors[laundryItem.status] ||
                                            "border-slate-200 bg-slate-100 text-slate-700"
                                          }`}
                                        >
                                          {laundryStatusLabels[laundryItem.status] ||
                                            String(
                                              laundryItem.status ||
                                                "Status unavailable"
                                            ).replaceAll("_", " ")}
                                        </span>
                                      </div>
                                      <p className="mt-2 text-sm text-slate-600">
                                        Student:{" "}
                                        <span className="font-medium text-slate-800">
                                          {laundryItem.student?.name ||
                                            "Not available"}
                                        </span>
                                      </p>
                                      {laundryItem.student?.email && (
                                        <p className="mt-0.5 break-all text-xs text-slate-500">
                                          {laundryItem.student.email}
                                        </p>
                                      )}
                                    </div>
                                    {formatDate(laundryItem.createdAt) && (
                                      <p className="shrink-0 text-xs text-slate-500">
                                        Submitted {formatDate(laundryItem.createdAt)}
                                      </p>
                                    )}
                                  </div>

                                  {(laundryItem.items || []).length > 0 && (
                                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                                      {(laundryItem.items || []).map(
                                        (item, index) => (
                                          <li
                                            key={
                                              item._id ||
                                              `${item.name}-${index}`
                                            }
                                            className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3"
                                          >
                                            <div className="min-w-0">
                                              <p className="break-words text-sm font-medium text-slate-900">
                                                {item.name}
                                              </p>
                                              {item.description && (
                                                <p className="mt-1 break-words text-xs text-slate-500">
                                                  {item.description}
                                                </p>
                                              )}
                                            </div>
                                            <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                                              × {item.quantity}
                                            </span>
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  )}

                                  {hasIssue && (
                                    <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3">
                                      <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                                        Laundry issue
                                      </p>
                                      {laundryItem.issueType && (
                                        <p className="mt-1 text-sm font-medium capitalize text-rose-900">
                                          {String(laundryItem.issueType).replaceAll(
                                            "_",
                                            " "
                                          )}
                                        </p>
                                      )}
                                      {laundryItem.issueDescription && (
                                        <p className="mt-1 break-words text-sm leading-5 text-rose-800">
                                          {laundryItem.issueDescription}
                                        </p>
                                      )}
                                      {!laundryItem.issueDescription &&
                                        !laundryItem.issueType && (
                                          <p className="mt-1 text-sm text-rose-800">
                                            This laundry request has a recorded issue.
                                          </p>
                                        )}
                                    </div>
                                  )}
                                </section>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {batch.remarks && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Batch remarks
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-slate-700">
                            {batch.remarks}
                          </p>
                        </div>
                      )}

                      {batch.status === "quality_check" && (
                        <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4 sm:p-5">
                          <h5 className="font-bold text-orange-950">
                            Quality check required
                          </h5>
                          <p className="mt-1 text-sm leading-5 text-orange-900/80">
                            Confirm the laundry is clean and complete. Remarks are required to pass this check.
                          </p>
                          <label
                            htmlFor={`quality-remarks-${batch._id}`}
                            className="mb-1.5 mt-4 block text-sm font-medium text-slate-700"
                          >
                            Quality-check remarks
                          </label>
                          <textarea
                            id={`quality-remarks-${batch._id}`}
                            value={qualityRemarks[batch._id] || ""}
                            onChange={(event) =>
                              updateQualityRemarks(
                                batch._id,
                                event.target.value
                              )
                            }
                            placeholder="Record the quality check outcome"
                            rows={3}
                            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          />
                          <button
                            type="button"
                            onClick={() => passQualityCheck(batch)}
                            disabled={updatingBatch === batch._id}
                            className="mt-4 min-h-11 w-full rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                          >
                            {updatingBatch === batch._id
                              ? "Updating…"
                              : "Mark ready for pickup"}
                          </button>
                        </div>
                      )}

                      {next && (
                        <button
                          type="button"
                          onClick={() => updateBatchStatus(batch, next)}
                          disabled={updatingBatch === batch._id}
                          className="mt-5 min-h-11 w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                          {updatingBatch === batch._id
                            ? "Updating…"
                            : nextActionLabels[next] ||
                              `Move to ${statusLabels[next]}`}
                        </button>
                      )}

                      {batch.status === "ready_for_pickup" && (
                        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                          <h5 className="font-semibold text-emerald-950">
                            Ready for student pickup
                          </h5>
                          <p className="mt-1 text-sm leading-5 text-emerald-900/80">
                            {pickedUpCount} of {requestCount} requests have been picked up.
                            {pickedUpCount < requestCount &&
                              " Every request must be confirmed before completing this batch."}
                          </p>
                          {canComplete && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBatchStatus(batch, "completed")
                              }
                              disabled={updatingBatch === batch._id}
                              className="mt-4 min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {updatingBatch === batch._id
                                ? "Updating…"
                                : "Complete batch"}
                            </button>
                          )}
                        </div>
                      )}

                      {batch.status === "completed" && (
                        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
                          Batch workflow completed
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
