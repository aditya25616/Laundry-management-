"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    const timer = window.setTimeout(() => {
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }

      setMenuOpen(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadUnreadNotifications() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          return;
        }

        const response = await fetch("/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();

        if (response.ok) {
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (error) {
        console.error("Failed to load notification count:", error);
      }
    }

    loadUnreadNotifications();

    const interval = setInterval(loadUnreadNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, pathname]);

  if (!user || pathname === "/auth") {
    return null;
  }

  const navigationItems = [];

  if (user.role === "student") {
    navigationItems.push(
      { label: "Home", path: "/dashboard" },
      { label: "My Laundry", path: "/laundry" },
      { label: "Notifications", path: "/notifications" },
      { label: "Disputes", path: "/disputes" }
    );
  }

  if (user.role === "staff") {
    navigationItems.push(
      { label: "Home", path: "/dashboard" },
      { label: "Laundry Requests", path: "/laundry-requests" },
      { label: "Batches", path: "/batches" },
      { label: "Notifications", path: "/notifications" },
      { label: "Disputes", path: "/disputes" }
    );
  }

  if (user.role === "admin") {
    navigationItems.push(
      { label: "Home", path: "/dashboard" },
      { label: "Admin Panel", path: "/admin" },
      { label: "Laundry Requests", path: "/laundry-requests" },
      { label: "Batches", path: "/batches" },
      { label: "Notifications", path: "/notifications" },
      { label: "Disputes", path: "/disputes" }
    );
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/auth");
  }

  function navigate(path) {
    setMenuOpen(false);
    router.push(path);
  }

  function isActive(path) {
    return pathname === path || pathname.startsWith(`${path}/`);
  }

  function renderUnreadBadge() {
    if (unreadCount === 0) {
      return null;
    }

    return (
      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold leading-none text-rose-800">
        {unreadCount > 99 ? "99+" : unreadCount}
      </span>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-blue-900/10 bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3 py-2">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="shrink-0 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            aria-label="Go to dashboard"
          >
            <span className="block text-lg font-extrabold tracking-tight text-blue-900">
              LAUNDRY
            </span>
            <span className="block text-[10px] font-semibold tracking-[0.14em] text-slate-500">
              HOSTEL MANAGEMENT
            </span>
          </button>

          <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex">
            {navigationItems.map((item) => {
              const active = isActive(item.path);
              const isNotification = item.path === "/notifications";

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? "page" : undefined}
                  aria-label={
                    isNotification && unreadCount > 0
                      ? `Notifications, ${unreadCount} unread`
                      : item.label
                  }
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    active
                      ? "bg-blue-50 text-blue-800"
                      : "text-slate-600 hover:bg-slate-50 hover:text-blue-800"
                  }`}
                >
                  {item.label}
                  {isNotification && renderUnreadBadge()}
                </button>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <div className="max-w-40 border-l border-slate-200 pl-3">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="text-xs capitalize text-slate-500">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Logout
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 xl:hidden"
          >
            <span>{menuOpen ? "Close" : "Menu"}</span>
            {!menuOpen && unreadCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
        </div>

        {menuOpen && (
          <div id="mobile-navigation" className="border-t border-slate-100 py-3 xl:hidden">
            <div className="mb-3 rounded-xl bg-slate-50 px-4 py-3">
              <p className="break-words text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="mt-0.5 text-xs capitalize text-slate-500">{user.role}</p>
            </div>
            <nav aria-label="Mobile navigation" className="grid gap-1">
              {navigationItems.map((item) => {
                const active = isActive(item.path);
                const isNotification = item.path === "/notifications";

                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 w-full items-center justify-between rounded-lg px-4 py-2.5 text-left text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                      active
                        ? "bg-blue-50 text-blue-800"
                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isNotification && renderUnreadBadge()}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={logout}
                className="mt-2 min-h-11 rounded-lg border border-slate-200 px-4 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Logout
              </button>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
