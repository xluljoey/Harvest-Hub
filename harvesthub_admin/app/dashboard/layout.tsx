"use client";

import React, { useEffect, useState, createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import MobileSidebar from "@/components/layout/MobileSidebar";
import Sidebar from "@/components/layout/Sidebar";
import BreadCrumb from "@/components/layout/BreadCrumb";
import toast from "react-hot-toast";

const AuthContext = createContext<{ authorized: boolean }>({
  authorized: false,
});
export const useAuth = () => useContext(AuthContext);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("adminToken")
          : null;

      if (!token) {
        toast.error("You must log in to access the dashboard!");
        router.replace("/login");
        return;
      }

      try {
        const API_URL =
          process.env.NEXT_PUBLIC_API_URL;
        const res = await fetch(`${API_URL}/api/admin/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          localStorage.removeItem("adminToken");
          toast.error("Session expired. Please log in again.");
          router.replace("/login");
          return;
        }

        setAuthorized(true);
      } catch (err) {
        console.error("Auth check failed", err);
        localStorage.removeItem("adminToken");
        toast.error("Authentication failed. Please log in.");
        router.replace("/login");
      } finally {
        setChecking(false);
      }
    };

    checkAuth();
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600 mx-auto mb-4" />
          <p className="text-gray-500">Checking authentication…</p>
        </div>
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <AuthContext.Provider value={{ authorized }}>
      <div className="min-h-screen bg-gray-50">
        <Sidebar />
        <MobileSidebar />
        <div className="transition-all duration-300 lg:ml-70">
          <Header />
          <main className="p-4 lg:p-6">
            <BreadCrumb />
            {children}
          </main>
        </div>
      </div>
    </AuthContext.Provider>
  );
}
