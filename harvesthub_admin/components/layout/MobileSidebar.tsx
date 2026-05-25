"use client";

import { SIDEBAR_LINKS } from "@/constants";
import { useSidebar } from "@/hooks/useSidebar";
import { cn } from "@/lib/utils";
import { XMarkIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export default function MobileSidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useSidebar();

  useEffect(() => {
    close();
  }, [pathname, close]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
      <div className="fixed left-0 top-0 h-full w-70 bg-white shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-gray-100 px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500">
              <span className="text-lg font-bold text-white">H</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Harvest Hub</h1>
              <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Admin Panel
              </p>
            </div>
          </div>
          <button
            onClick={close}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4">
          {SIDEBAR_LINKS.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/dashboard" && pathname.startsWith(link.href));

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "sidebar-link",
                  isActive && "sidebar-link-active"
                )}
              >
                <link.icon className="h-5 w-5 shrink-0" />
                <span className="flex-1">{link.label}</span>
                {link.badge && !isActive && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-100 px-1.5 text-[10px] font-bold text-primary-700">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}