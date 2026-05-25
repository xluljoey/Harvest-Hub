"use client";

import { SIDEBAR_LINKS } from "@/constants";
import { useSidebar } from "@/hooks/useSidebar";
import { cn } from "@/lib/utils";
import {
  ArrowRightEndOnRectangleIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed, toggleCollapse } = useSidebar();
  const [loggingOut, setLoggingOut] = useState(false);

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
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 hidden h-screen flex-col border-r border-gray-100 bg-white transition-all duration-300 lg:flex",
        isCollapsed ? "w-20" : "w-70",
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-gray-100 px-4">
        {!isCollapsed && (
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 shadow-lg shadow-primary-500/25">
              <span className="text-lg font-bold text-white">H</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Harvest Hub</h1>
              <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Admin Panel
              </p>
            </div>
          </Link>
        )}
        {isCollapsed && (
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 shadow-lg shadow-primary-500/25">
            <span className="text-lg font-bold text-white">H</span>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {SIDEBAR_LINKS.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(link.href));

          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "sidebar-link group relative",
                isActive && "sidebar-link-active",
              )}
              title={isCollapsed ? link.label : undefined}
            >
              <link.icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  isActive
                    ? "text-white"
                    : "text-gray-500 group-hover:text-primary-600",
                )}
              />

              {!isCollapsed && (
                <>
                  <span className="flex-1">{link.label}</span>
                  
                </>
              )}
              
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 p-3 space-y-2">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
            "text-red-600 hover:bg-red-50 hover:text-red-700",
            "disabled:cursor-not-allowed disabled:opacity-50",
            isCollapsed && "justify-center",
          )}
          title={isCollapsed ? "Logout" : undefined}
        >
          <ArrowRightEndOnRectangleIcon
            className={cn("h-5 w-5 shrink-0", loggingOut && "animate-pulse")}
          />
          {!isCollapsed && (
            <span className="flex-1 text-left">
              {loggingOut ? "Logging out..." : "Logout"}
            </span>
          )}
        </button>
        <button
          onClick={toggleCollapse}
          className="sidebar-link cursor-pointer w-full justify-center"
        >
          {isCollapsed ? (
            <ChevronDoubleRightIcon className="h-5 w-5" />
          ) : (
            <>
              <ChevronDoubleLeftIcon className="h-5 w-5" />
              <span className="flex-1">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
