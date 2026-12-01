"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { canAccess } from "@/lib/roleAccess";

const typeLabels = {
  laundry: "Laundry",
  pickup: "Pickup",
  dispute: "Dispute",
  system: "System",
};

const typeColors = {
  laundry: "border-blue-200 bg-blue-50 text-blue-800",
  pickup: "border-emerald-200 bg-emerald-50 text-emerald-800",
  dispute: "border-rose-200 bg-rose-50 text-rose-800",
  system: "border-slate-200 bg-slate-100 text-slate-700",
};

export default function NotificationsPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [notificationsLoaded, setNotificationsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch("/api/notifications", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setLoadError(data.message || "Unable to load notifications.");
        return;
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setNotificationsLoaded(true);
      setLoadError("");
    } catch (error) {
      setLoadError("Failed to load notifications. Please try again.");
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

    if (!canAccess(currentUser.role, "/notifications")) {
      router.push("/dashboard");
      return;
    }

    const timer = window.setTimeout(() => {
      setUser(currentUser);
      loadNotifications();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadNotifications, router]);

  async function markAsRead(notificationId) {
    setUpdatingId(notificationId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "/api/notifications",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            notificationId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId
            ? {
                ...notification,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : notification
        )
      );

      setUnreadCount((current) =>
        Math.max(current - 1, 0)
      );
    } catch (error) {
      setMessage(
        "Failed to mark notification as read."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function openLaundry(notification) {
    if (notification.laundry?._id) {
      router.push("/laundry");
    }
  }

  function openDispute(notification) {
    if (notification.dispute?._id) {
      router.push("/disputes");
    }
  }

  if (!user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-sm font-medium text-slate-600" role="status">
          Loading notifications…
        </div>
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
            Notifications
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Stay updated about your laundry, pickup, and disputes.
          </p>
        </section>

        <section aria-label="Notification summary" className="mb-8 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-600">Total notifications</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {notificationsLoaded ? notifications.length : "—"}
            </p>
            <p className="mt-1 text-sm text-slate-500">All updates in your inbox</p>
          </article>
          <article className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 shadow-sm">
            <p className="text-sm font-medium text-blue-800">Unread notifications</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-blue-900">
              {notificationsLoaded ? unreadCount : "—"}
            </p>
            <p className="mt-1 text-sm text-blue-800/75">Updates that still need your attention</p>
          </article>
        </section>

        {message && (
          <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {message}
          </div>
        )}

        {loadError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6">
            <h3 className="font-semibold text-rose-900">Notifications could not be loaded</h3>
            <p className="mt-1 text-sm text-rose-800">{loadError}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-2xl" aria-hidden="true">
              🔔
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">No notifications yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              You will see updates about your laundry, pickup, and disputes here.
            </p>
          </div>
        ) : (
          <div className="space-y-4" aria-label="Notification list">
            {notifications.map((notification) => (
              <article
                key={notification._id}
                className={`rounded-2xl border shadow-sm transition-colors ${
                  notification.isRead
                    ? "border-slate-200 bg-white"
                    : "border-blue-200 border-l-4 border-l-blue-600 bg-blue-50/50"
                }`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 gap-3 sm:gap-4">
                      <div
                        aria-hidden="true"
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${
                          typeColors[notification.type] || "border-slate-200 bg-slate-100 text-slate-700"
                        }`}
                      >
                        {notification.type ===
                          "laundry" && "L"}

                        {notification.type ===
                          "pickup" && "P"}

                        {notification.type ===
                          "dispute" && "!"}

                        {notification.type ===
                          "system" && "i"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-base font-bold text-slate-900 sm:text-lg">
                            {notification.title}
                          </h3>
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              typeColors[notification.type] || "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                          >
                            {typeLabels[notification.type] || notification.type}
                          </span>
                          {!notification.isRead && (
                            <span className="rounded-full bg-blue-700 px-2.5 py-1 text-xs font-bold text-white">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="mt-2 break-words text-sm leading-6 text-slate-700">
                          {notification.message}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                          <time dateTime={notification.createdAt}>
                            {new Date(notification.createdAt).toLocaleString()}
                          </time>
                          <span className="font-medium text-slate-600">
                            {notification.isRead ? "Read" : "Unread"}
                          </span>
                          {notification.laundry?.tagId && (
                            <span className="break-all">
                              Tag ID: <span className="font-semibold text-slate-700">{notification.laundry.tagId}</span>
                            </span>
                          )}
                          {notification.dispute?.type && (
                            <span className="capitalize">
                              Dispute: {String(notification.dispute.type).replaceAll("_", " ")}
                            </span>
                          )}
                          {notification.dispute?.status && (
                            <span className="capitalize">
                              Status: {String(notification.dispute.status).replaceAll("_", " ")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:shrink-0">
                      {notification.laundry?._id && (
                        <button
                          type="button"
                          onClick={() => openLaundry(notification)}
                          className="min-h-10 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        >
                          View laundry
                        </button>
                      )}
                      {notification.dispute?._id && (
                        <button
                          type="button"
                          onClick={() => openDispute(notification)}
                          className="min-h-10 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        >
                          View dispute
                        </button>
                      )}
                      {!notification.isRead && (
                        <button
                          type="button"
                          disabled={updatingId === notification._id}
                          onClick={() => markAsRead(notification._id)}
                          className="min-h-10 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {updatingId === notification._id ? "Updating…" : "Mark as read"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}