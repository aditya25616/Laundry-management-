"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const flowStatuses = [
  "submitted",
  "tag_verified",
  "batched",
  "processing",
  "quality_check",
  "ready_for_pickup",
  "picked_up",
  "completed",
];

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

const statusBadgeColors = {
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

function formatDate(value, options) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, options);
}

export default function LaundryPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [laundry, setLaundry] = useState([]);
  const [items, setItems] = useState([
    {
      name: "",
      quantity: 1,
      description: "",
    },
  ]);
  const [message, setMessage] = useState("");
  const [laundryError, setLaundryError] = useState("");
  const [laundryLoading, setLaundryLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [pickupLoading, setPickupLoading] = useState(null);

  const loadLaundry = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/auth");
      setLaundryLoading(false);
      return;
    }

    setLaundryLoading(true);
    setLaundryError("");

    try {
      const response = await fetch("/api/laundry", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setLaundry(data.laundry || []);
      } else {
        setLaundryError(data.message || "Unable to load laundry right now.");
      }
    } catch (error) {
      setLaundryError("Failed to load laundry. Please try again.");
    } finally {
      setLaundryLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.push("/auth");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (!canAccess(currentUser.role, "/laundry")) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadLaundry();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadLaundry, router]);

  function updateItem(index, field, value) {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  }

  function addItem() {
    setItems((currentItems) => [
      ...currentItems,
      {
        name: "",
        quantity: 1,
        description: "",
      },
    ]);
  }

  function removeItem(index) {
    setItems((currentItems) =>
      currentItems.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function submitLaundry(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/laundry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to submit laundry.");
        return;
      }

      setMessage("Laundry submitted successfully.");
      setItems([
        {
          name: "",
          quantity: 1,
          description: "",
        },
      ]);
      await loadLaundry();
    } catch (error) {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmPickup(laundryId) {
    setPickupLoading(laundryId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/laundry/pickup", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ laundryId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to confirm pickup.");
        return;
      }

      setMessage(
        data.batchCompleted
          ? "Pickup confirmed. All laundry in the batch has been picked up."
          : "Pickup confirmed successfully."
      );
      await loadLaundry();
    } catch (error) {
      setMessage("Failed to confirm pickup. Please try again.");
    } finally {
      setPickupLoading(null);
    }
  }

  function getTotalQuantity(item) {
    return item.items?.reduce(
      (total, laundryItem) =>
        total + Number(laundryItem.quantity || 0),
      0
    ) || 0;
  }

  function getPickupMessage(status) {
    if (status === "ready_for_pickup") {
      return {
        title: "Your laundry is ready",
        description:
          "Your laundry has passed the quality check. Collect it from the laundry counter and confirm pickup below.",
      };
    }

    if (status === "picked_up") {
      return {
        title: "Pickup confirmed",
        description: "You have confirmed that you received this laundry.",
      };
    }

    if (status === "completed") {
      return {
        title: "Laundry completed",
        description: "This laundry request has been completely processed.",
      };
    }

    return null;
  }

  function getFlowPosition(item) {
    if (item.status !== "disputed") {
      return flowStatuses.indexOf(item.status);
    }

    const history = Array.isArray(item.statusHistory) ? item.statusHistory : [];

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const previousStatusIndex = flowStatuses.indexOf(history[index].status);

      if (previousStatusIndex >= 0) {
        return previousStatusIndex;
      }
    }

    return -1;
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600" role="status">
          Loading your laundry…
        </p>
      </main>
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
            My laundry
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Submit your clothes, follow each processing stage and confirm pickup when ready.
          </p>
        </section>

        <section
          id="submit-laundry"
          className="mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
              New request
            </p>
            <h3 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              Submit laundry
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Add each type of clothing you are sending.
            </p>
          </div>

          <form onSubmit={submitLaundry} className="space-y-4 p-5 sm:p-7">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Item {index + 1}
                  </h4>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label htmlFor={`item-name-${index}`} className="mb-1.5 block text-sm font-medium text-slate-700">
                      Item name
                    </label>
                    <input
                      id={`item-name-${index}`}
                      type="text"
                      placeholder="e.g. Shirt"
                      value={item.name}
                      onChange={(event) => updateItem(index, "name", event.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label htmlFor={`item-quantity-${index}`} className="mb-1.5 block text-sm font-medium text-slate-700">
                      Quantity
                    </label>
                    <input
                      id={`item-quantity-${index}`}
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(event) => updateItem(index, "quantity", Number(event.target.value))}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label htmlFor={`item-description-${index}`} className="mb-1.5 block text-sm font-medium text-slate-700">
                      Description <span className="font-normal text-slate-500">(optional)</span>
                    </label>
                    <input
                      id={`item-description-${index}`}
                      type="text"
                      placeholder="Color, fabric or other details"
                      value={item.description}
                      onChange={(event) => updateItem(index, "description", event.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
              <button
                type="button"
                onClick={addItem}
                className="min-h-11 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                + Add another item
              </button>
              <button
                type="submit"
                disabled={loading}
                className="min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Submitting…" : "Submit laundry"}
              </button>
            </div>

            {message && (
              <p
                role="status"
                className={`rounded-lg border px-4 py-3 text-sm ${
                  message.toLowerCase().includes("success") ||
                  message.toLowerCase().includes("confirmed")
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {message}
              </p>
            )}
          </form>
        </section>

        <section aria-labelledby="laundry-history-heading">
          <div className="mb-5">
            <h3 id="laundry-history-heading" className="text-xl font-bold text-slate-900 sm:text-2xl">
              Laundry history
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Track each request from submission through pickup.
            </p>
          </div>

          {laundryLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center shadow-sm" role="status">
              <p className="text-sm font-medium text-slate-600">Loading your laundry requests…</p>
            </div>
          ) : laundryError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-8 text-center" role="alert">
              <h4 className="font-semibold text-rose-900">Laundry could not be loaded</h4>
              <p className="mt-2 text-sm text-rose-800">{laundryError}</p>
              <button
                type="button"
                onClick={loadLaundry}
                className="mt-4 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                Try again
              </button>
            </div>
          ) : laundry.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-xl" aria-hidden="true">
                +
              </div>
              <h4 className="mt-4 text-lg font-semibold text-slate-900">No laundry yet</h4>
              <p className="mt-1 text-sm text-slate-600">
                Your laundry requests will appear here after you submit one.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {laundry.map((item) => {
                const pickupInfo = getPickupMessage(item.status);
                const statusHistory = Array.isArray(item.statusHistory) ? item.statusHistory : [];
                const flowPosition = getFlowPosition(item);
                const hasIssue =
                  item.status === "disputed" ||
                  item.hasIssue ||
                  item.issueType ||
                  item.issueDescription;
                const expectedCompletion = formatDate(item.expectedCompletionDate, {
                  dateStyle: "medium",
                });
                const createdDate = formatDate(item.createdAt, {
                  dateStyle: "medium",
                });

                return (
                  <article
                    key={item._id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="border-b border-slate-100 p-5 sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h4 className="text-lg font-bold text-slate-900">
                              Laundry request
                            </h4>
                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                                statusBadgeColors[item.status] ||
                                "border-slate-200 bg-slate-100 text-slate-700"
                              }`}
                            >
                              {statusLabels[item.status] || item.status || "Status unavailable"}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                            <p className="min-w-0">
                              <span className="text-slate-500">Tag ID</span>
                              <span className="ml-2 break-all rounded bg-blue-50 px-2 py-1 font-mono text-xs font-bold text-blue-900">
                                {item.tagId || "Not available"}
                              </span>
                            </p>
                            {item.batch && (
                              <p>
                                <span className="text-slate-500">Batch</span>
                                <span className="ml-2 font-semibold text-slate-800">
                                  {item.batch.batchNumber || "Assigned"}
                                </span>
                              </p>
                            )}
                          </div>
                          <p className="mt-2 text-sm text-slate-600">
                            {getTotalQuantity(item)} {getTotalQuantity(item) === 1 ? "item" : "items"}
                            {createdDate && <span> · Submitted {createdDate}</span>}
                          </p>
                        </div>

                        {item.status === "ready_for_pickup" && (
                          <button
                            type="button"
                            disabled={pickupLoading === item._id}
                            onClick={() => confirmPickup(item._id)}
                            className="min-h-11 shrink-0 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {pickupLoading === item._id ? "Confirming…" : "Confirm pickup"}
                          </button>
                        )}
                      </div>
                    </div>

                    {(expectedCompletion || item.batch?.status) && (
                      <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:grid-cols-2 sm:px-6">
                        {expectedCompletion && (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Expected completion
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">{expectedCompletion}</p>
                          </div>
                        )}
                        {item.batch?.status && (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Batch status
                            </p>
                            <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                              {String(item.batch.status).replaceAll("_", " ")}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {pickupInfo && (
                      <div
                        className={`mx-5 mt-5 rounded-xl border p-4 sm:mx-6 ${
                          item.status === "ready_for_pickup"
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-blue-200 bg-blue-50"
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">{pickupInfo.title}</p>
                            <p className="mt-1 text-sm leading-5 text-slate-600">
                              {pickupInfo.description}
                            </p>
                          </div>
                          {item.pickupConfirmedAt && (
                            <div className="shrink-0 rounded-lg bg-white/80 px-3 py-2">
                              <p className="text-xs font-medium text-slate-500">Pickup confirmed</p>
                              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                                {formatDate(item.pickupConfirmedAt) || "Date not available"}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {hasIssue && (
                      <div className="mx-5 mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:mx-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-semibold text-rose-900">
                              {item.status === "disputed" ? "Issue under review" : "Issue information"}
                            </p>
                            {item.issueType && (
                              <p className="mt-1 text-sm capitalize text-rose-800">
                                {String(item.issueType).replaceAll("_", " ")}
                              </p>
                            )}
                            {item.issueDescription && (
                              <p className="mt-1 text-sm leading-5 text-rose-800">
                                {item.issueDescription}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => router.push("/disputes")}
                            className="shrink-0 self-start rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                          >
                            View disputes
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 className="font-semibold text-slate-900">Laundry items</h5>
                        <span className="text-xs font-medium text-slate-500">
                          Total quantity: {getTotalQuantity(item)}
                        </span>
                      </div>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {(item.items || []).map((laundryItem, index) => (
                          <li
                            key={laundryItem._id || `${laundryItem.name}-${index}`}
                            className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-sm font-semibold text-slate-900">
                                {laundryItem.name}
                              </p>
                              {laundryItem.description && (
                                <p className="mt-1 break-words text-xs text-slate-500">
                                  {laundryItem.description}
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-700">
                              × {laundryItem.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:p-6">
                      <h5 className="font-semibold text-slate-900">Status timeline</h5>
                      <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {flowStatuses.map((status, index) => {
                          const isDisputed = item.status === "disputed";
                          const state = isDisputed
                            ? index <= flowPosition
                              ? "complete"
                              : "upcoming"
                            : index < flowPosition
                              ? "complete"
                              : index === flowPosition
                                ? "current"
                                : "upcoming";

                          return (
                            <li
                              key={status}
                              aria-current={state === "current" ? "step" : undefined}
                              className={`min-w-0 rounded-xl border p-3 ${
                                state === "current"
                                  ? "border-blue-300 bg-blue-50"
                                  : state === "complete"
                                    ? "border-emerald-200 bg-emerald-50/70"
                                    : "border-slate-200 bg-white"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                    state === "current"
                                      ? "bg-blue-700 text-white"
                                      : state === "complete"
                                        ? "bg-emerald-700 text-white"
                                        : "bg-slate-100 text-slate-500"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {state === "complete" ? "✓" : index + 1}
                                </span>
                                <span
                                  className={`text-xs font-semibold leading-4 ${
                                    state === "upcoming" ? "text-slate-500" : "text-slate-800"
                                  }`}
                                >
                                  {statusLabels[status]}
                                </span>
                              </div>
                              <p
                                className={`mt-2 text-[11px] font-medium ${
                                  state === "current"
                                    ? "text-blue-800"
                                    : state === "complete"
                                      ? "text-emerald-800"
                                      : "text-slate-500"
                                }`}
                              >
                                {state === "current"
                                  ? "Current stage"
                                  : state === "complete"
                                    ? "Completed"
                                    : "Upcoming"}
                              </p>
                            </li>
                          );
                        })}
                      </ol>

                      {item.status === "disputed" && (
                        <div className="mt-3 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-700 text-xs font-bold text-white" aria-hidden="true">
                            !
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-rose-900">Disputed · Current status</p>
                            <p className="mt-0.5 text-xs leading-5 text-rose-800">
                              This request has an issue recorded. Review the dispute details for updates.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="mt-6 border-t border-slate-200 pt-4">
                        <h6 className="text-sm font-semibold text-slate-800">Status history</h6>
                        {statusHistory.length === 0 ? (
                          <p className="mt-2 text-sm text-slate-500">
                            No status history available yet.
                          </p>
                        ) : (
                          <ol className="mt-3 space-y-3">
                            {statusHistory.map((history, index) => (
                              <li key={`${history.status}-${history.changedAt || index}`} className="flex gap-3">
                                <span
                                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                    index === statusHistory.length - 1 ? "bg-blue-700" : "bg-slate-300"
                                  }`}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-800">
                                    {statusLabels[history.status] || history.status}
                                  </p>
                                  {history.changedAt && (
                                    <p className="mt-0.5 text-xs text-slate-500">
                                      {formatDate(history.changedAt) || "Date not available"}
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
                        )}
                      </div>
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
