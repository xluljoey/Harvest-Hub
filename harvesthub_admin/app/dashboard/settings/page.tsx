"use client";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import { useState } from "react";

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("general");

  const sections = [
    { key: "general", label: "General" },
    { key: "notifications", label: "Notifications" },
    { key: "security", label: "Security" },
    { key: "billing", label: "Billing" },
    { key: "api", label: "API Keys" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your admin panel preferences
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <Card className="h-fit lg:w-64" padding="sm">
          <nav className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.key}
                onClick={() => setActiveSection(section.key)}
                className={`w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                  activeSection === section.key
                    ? "bg-primary-50 text-primary-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </Card>

        <div className="flex-1 space-y-6">
          {activeSection === "general" && (
            <Card>
              <h3 className="section-title mb-6">General Settings</h3>
              <div className="space-y-5">
                <Input label="Platform Name" defaultValue="Harvest Hub" />
                <Input
                  label="Support Email"
                  type="email"
                  defaultValue="support@harvesthub.com"
                />
                <Input label="Contact Phone" defaultValue="+233 XX XXX XXXX" />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Platform Description
                  </label>
                  <textarea
                    className="input-field min-h-25 resize-y"
                    defaultValue="Harvest Hub connects local farmers directly with consumers for fresh, farm-to-table produce."
                  />
                </div>
                <div className="flex items-center gap-3 border-t border-gray-100 pt-5">
                  <Button>Save Changes</Button>
                  <Button variant="secondary">Cancel</Button>
                </div>
              </div>
            </Card>
          )}

          {activeSection === "notifications" && (
            <Card>
              <h3 className="section-title mb-6">Notification Preferences</h3>
              <div className="space-y-4">
                {[
                  {
                    label: "New Orders",
                    desc: "Get notified when a new order is placed",
                  },
                  {
                    label: "Farmer Applications",
                    desc: "Notify when new farmers register",
                  },
                  {
                    label: "Flagged Reviews",
                    desc: "Alert when reviews are flagged",
                  },
                  {
                    label: "Low Stock Alerts",
                    desc: "Products running low on stock",
                  },
                  {
                    label: "Payment Issues",
                    desc: "Failed or disputed payments",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-gray-100 p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {item.label}
                      </p>
                      <p className="text-xs text-gray-500">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-500 peer-checked:after:translate-x-full peer-checked:after:border-white" />
                    </label>
                  </div>
                ))}
                <div className="border-t border-gray-100 pt-5">
                  <Button>Save Preferences</Button>
                </div>
              </div>
            </Card>
          )}

          {activeSection === "security" && (
            <Card>
              <h3 className="section-title mb-6">Security Settings</h3>
              <div className="space-y-5">
                <Input
                  label="Current Password"
                  type="password"
                  placeholder="Enter current password"
                />
                <Input
                  label="New Password"
                  type="password"
                  placeholder="Enter new password"
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  placeholder="Confirm new password"
                />
                <div className="border-t border-gray-100 pt-5">
                  <Button>Update Password</Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
