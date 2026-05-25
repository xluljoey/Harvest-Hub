"use client";

import { useSidebar } from "@/hooks/useSidebar";
import {
  getAdminNotifications,
  getUnreadCount,
  AdminNotification,
} from "@/lib/api/notification";
import {
  Bars3Icon,
  BellIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  UserPlusIcon,
  ShieldCheckIcon,
  CubeIcon,
  ClipboardDocumentListIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const NOTIFICATION_ICONS: Record<string, React.ReactNode> = {
  ORDER: <ShoppingBagIcon className="h-4 w-4 text-blue-600" />,
  USER: <UserPlusIcon className="h-4 w-4 text-purple-600" />,
  VERIFICATION: <ShieldCheckIcon className="h-4 w-4 text-amber-600" />,
  PRODUCT: <CubeIcon className="h-4 w-4 text-emerald-600" />,
};

const NOTIFICATION_BG: Record<string, string> = {
  ORDER: "bg-blue-50",
  USER: "bg-purple-50",
  VERIFICATION: "bg-amber-50",
  PRODUCT: "bg-emerald-50",
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function Header() {
  const { toggle } = useSidebar();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const router = useRouter();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnreadCount(data.total);
    } catch (error) {
      console.error("Failed to fetch unread count:", error);
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const fetchNotifications = async () => {
    setIsLoadingNotifications(true);
    try {
      const data = await getAdminNotifications({ limit: 10 });
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      toast.error("Failed to load notifications");
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  const handleToggleNotifications = () => {
    const newState = !showNotifications;
    setShowNotifications(newState);
    setShowProfileMenu(false);

    if (newState) {
      fetchNotifications();
    }
  };

  const handleNotificationClick = (notification: AdminNotification) => {
    setShowNotifications(false);
    if (notification.actionHref) {
      router.push(notification.actionHref);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      localStorage.removeItem("adminToken");
      toast.success("Logged out successfully");
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Failed to logout");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-100 bg-white/80 px-4 backdrop-blur-xl lg:px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={toggle}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 lg:hidden"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>

        <div className="hidden items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2 sm:flex">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-64 border-none bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
          />
          <kbd className="hidden rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[10px] font-medium text-gray-400 lg:block">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            onClick={handleToggleNotifications}
            className="relative rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <BellIcon className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-96 rounded-2xl border border-gray-100 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <h3 className="font-semibold text-gray-900">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                      {unreadCount} pending
                    </span>
                  )}
                </div>

                <div className="max-h-105 overflow-y-auto">
                  {isLoadingNotifications ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="py-12 text-center">
                      <BellIcon className="mx-auto h-8 w-8 text-gray-300" />
                      <p className="mt-2 text-sm text-gray-400">
                        No notifications
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50">
                      {notifications.map((notif) => (
                        <button
                          key={notif.id}
                          onClick={() => handleNotificationClick(notif)}
                          className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50"
                        >
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                              NOTIFICATION_BG[notif.type] || "bg-gray-50"
                            }`}
                          >
                            {NOTIFICATION_ICONS[notif.type] || (
                              <ClipboardDocumentListIcon className="h-4 w-4 text-gray-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {notif.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">
                              {notif.description}
                            </p>
                            <p className="mt-1 text-[10px] text-gray-400">
                              {timeAgo(notif.time)}
                            </p>
                          </div>
                          {!notif.read && (
                            <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {notifications.length > 0 && (
                  <div className="border-t border-gray-100 p-2">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        router.push("/notifications");
                      }}
                      className="w-full rounded-xl py-2 text-center text-sm font-medium text-primary-600 transition-colors hover:bg-gray-50"
                    >
                      View all notifications
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="h-8 w-px bg-gray-200" />

        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-gray-50"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100">
              <UserIcon className="h-4 w-4 text-primary-600" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-gray-900">Admin User</p>
              <p className="text-[11px] text-gray-500">Super Admin</p>
            </div>
            <ChevronDownIcon className="hidden h-4 w-4 text-gray-400 sm:block" />
          </button>

          {showProfileMenu && (
            <>
              <div
                className="fixed inset-0"
                onClick={() => setShowProfileMenu(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-gray-100 bg-white py-2 shadow-xl">
                <div className="border-b border-gray-100 px-4 pb-3 pt-2">
                  <p className="font-semibold text-gray-900">Admin User</p>
                  <p className="text-xs text-gray-500">admin@harvesthub.com</p>
                </div>
                <div className="border-t border-gray-100 py-1">
                  <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full cursor-pointer px-4 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    {loggingOut ? "Signing out..." : "Sign Out"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
