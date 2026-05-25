"use client";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import {
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  
  const handleLogin = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;

    try {
      const res = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Login failed");
        return;
      }

      toast.success("Login successful!");
      localStorage.setItem("adminToken", data.token);
      router.push("/dashboard");
    } catch {
      toast.error("Login failed. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="flex w-full items-center justify-center px-6 lg:w-1/2">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500 shadow-lg shadow-primary-500/25">
              <span className="text-2xl font-bold text-white">H</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>
            <p className="mt-2 text-gray-500">
              Sign in to the Harvest Hub admin panel
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <Input
              name="email"
              label="Email Address"
              type="email"
              placeholder="user@gmail.com"
              icon={<EnvelopeIcon className="h-5 w-5" />}
              required
            />

            <div className="relative">
              <Input
                name="password"
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                icon={<LockClosedIcon className="h-5 w-5" />}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9.5 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5" />
                ) : (
                  <EyeIcon className="h-5 w-5" />
                )}
              </button>
            </div>

            <Button type="submit" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>
        </div>
      </div>
      <div className="relative hidden w-1/2 items-center justify-center bg-linear-to-br from-primary-500 via-primary-600 to-primary-800 lg:flex">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="relative z-10 max-w-lg space-y-6 px-12 text-center">
          <div className="text-6xl">🌾</div>
          <h2 className="text-4xl font-bold text-white">Harvest Hub</h2>
          <p className="text-lg text-primary-100">
            Manage your farm-to-table marketplace. Monitor orders, users,
            farmers, and analytics all in one place.
          </p>
        </div>
      </div>
    </div>
  );
}
