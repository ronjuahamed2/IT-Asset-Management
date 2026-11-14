"use client";

import DepartmentManagement from "@/components/DepartmentManagement";
import { Building2, ArrowLeft } from "lucide-react";
import Link from "next/link";

import { useSettings } from "@/context/SettingsContext";

export default function DepartmentsPage() {
  const { settings } = useSettings();
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Breadcrumb / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2.5 bg-white border border-gray-200 hover:border-mainetti-300 rounded-xl text-gray-500 hover:text-mainetti-800 transition-colors shadow-xs"
            title="Back to Dashboard"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
              <span>Departments</span>
              <span className="text-xs px-2.5 py-1 bg-mainetti-50 text-mainetti-800 border border-mainetti-200 rounded-lg font-bold">
                {settings.companyName || "Mainetti IT"}
              </span>
            </h1>
            <p className="text-sm text-gray-500 font-medium">
              Create and manage corporate departments for staff assignments, IT asset allocations, and service tickets.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/employees"
            className="px-4 py-2 bg-white border border-gray-200 hover:border-mainetti-300 rounded-xl text-xs font-bold text-gray-700 hover:text-mainetti-800 transition-all shadow-xs"
          >
            View Staff Directory
          </Link>
          <Link
            href="/locations"
            className="px-4 py-2 bg-mainetti-50 border border-mainetti-200 hover:bg-mainetti-100 rounded-xl text-xs font-bold text-mainetti-800 transition-all shadow-xs"
          >
            Manage Locations
          </Link>
        </div>
      </div>

      {/* Main Department Management Component */}
      <DepartmentManagement />
    </div>
  );
}
