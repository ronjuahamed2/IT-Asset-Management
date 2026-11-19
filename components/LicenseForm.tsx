"use client";

import { useState } from "react";
import { FileText, Key, Calendar, Banknote, Users, Building2, Loader2, AlertCircle, Server, Layers } from "lucide-react";
import { collection, addDoc, updateDoc, doc, serverTimestamp } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { useSettings } from "@/context/SettingsContext";

interface LicenseFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  initialData?: any;
  licenseId?: string;
}

export default function LicenseForm({ onSuccess, onCancel, initialData, licenseId }: LicenseFormProps) {
  const { settings, activeSisterConcern } = useSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [assignmentType, setAssignmentType] = useState<"user" | "device" | "both">(
    initialData?.assignmentType ||
      ((initialData?.assignedAssets?.length || 0) > 0 && (initialData?.assignedUsers?.length || 0) === 0
        ? "device"
        : "user")
  );

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  const existingAllocatedCount =
    (Array.isArray(initialData?.assignedUsers) ? initialData.assignedUsers.length : 0) +
    (Array.isArray(initialData?.assignedAssets) ? initialData.assignedAssets.length : 0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const maxInst = parseInt(data.maxInstallations as string) || 1;
      const currentInst = parseInt(data.installations as string) || existingAllocatedCount;
      const chosenCompany = (data.sisterConcern as string) || initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany);

      const licenseData = {
        name: (data.name as string)?.trim() || "",
        licenseKey: (data.licenseKey as string)?.trim() || "",
        sisterConcern: chosenCompany,
        assignmentType,
        expiryDate: (data.expiryDate as string) || new Date(Date.now() + 365*24*3600*1000).toISOString().split('T')[0],
        cost: parseFloat(data.cost as string) || 0,
        maxInstallations: maxInst,
        installations: currentInst,
        assignedUsers: initialData?.assignedUsers || [],
        assignedAssets: initialData?.assignedAssets || [],
        complianceStatus: currentInst > maxInst ? "Non-Compliant" : "Compliant",
        updatedAt: serverTimestamp(),
      };

      if (licenseId) {
        await updateDoc(doc(db, "licenses", licenseId), licenseData);
      } else {
        await addDoc(collection(db, "licenses"), {
          ...licenseData,
          createdAt: serverTimestamp(),
        });
      }

      onSuccess();
    } catch (err: any) {
      try {
        handleFirestoreError(err, licenseId ? OperationType.UPDATE : OperationType.CREATE, licenseId ? `licenses/${licenseId}` : "licenses");
      } catch {}
      setError(err?.message || "Failed to save license record.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3.5 bg-red-50 text-red-700 rounded-xl text-xs font-bold border border-red-200 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sister Concern / Company Selector */}
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Building2 size={13} className="text-mainetti-800" />
              Sister Concern / Company *
            </span>
            <span className="text-[10px] text-gray-400 font-semibold lowercase">Select license owning entity</span>
          </label>
          <div className="relative">
            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="sisterConcern"
              defaultValue={initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              {(settings.sisterConcerns && settings.sisterConcerns.length > 0
                ? settings.sisterConcerns
                : [{ id: "def", name: defaultCompany, code: "DEF", location: "HQ" }]
              ).map((sc) => (
                <option key={sc.id} value={sc.name}>
                  {sc.name} ({sc.code}) - {sc.location}
                </option>
              ))}
              <option value="Enterprise Shared">Enterprise Shared (All Sister Concerns)</option>
            </select>
          </div>
        </div>

        {/* Assignment Target Type: User vs Device vs Both */}
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
            <span>License Assignment Target *</span>
            <span className="text-[10px] text-gray-400 font-semibold normal-case">User, Device (Firewall/Server), or Both</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "user", label: "User / Employee", icon: Users },
              { id: "device", label: "Device / Hardware", icon: Server },
              { id: "both", label: "Both", icon: Layers },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = assignmentType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAssignmentType(opt.id as "user" | "device" | "both")}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-mainetti-800 text-white border-mainetti-800 shadow-xs"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <Icon size={14} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Software / Device License Name *</label>
          <div className="relative">
            <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="name"
              defaultValue={initialData?.name}
              placeholder={
                assignmentType === "device"
                  ? "e.g. FortiGate 60F UTM Subscription / Sophos XGS Firewall License"
                  : "e.g. Adobe Creative Cloud / Microsoft 365 E5"
              }
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">License Key / Activation Code *</label>
          <div className="relative">
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="licenseKey"
              defaultValue={initialData?.licenseKey}
              placeholder="XXXXX-XXXXX-XXXXX-XXXXX or Appliance / SaaS Portal ID"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Expiry / Renewal Date *</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="expiryDate"
              type="date"
              defaultValue={initialData?.expiryDate ? new Date(initialData.expiryDate).toISOString().split('T')[0] : ""}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Annual Cost / Subscription Fee</label>
          <div className="relative">
            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="cost"
              type="number"
              step="0.01"
              defaultValue={initialData?.cost ?? 0}
              placeholder="0.00"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">
            {assignmentType === "device" ? "Total Device Licenses / Nodes *" : "Total Available Seats *"}
          </label>
          <div className="relative">
            {assignmentType === "device" ? (
              <Server className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            ) : (
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            )}
            <input
              required
              name="maxInstallations"
              type="number"
              min={1}
              defaultValue={initialData?.maxInstallations ?? (assignmentType === "device" ? 1 : 10)}
              placeholder={assignmentType === "device" ? "e.g. 1" : "e.g. 100"}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Assigned / Installed Count</label>
          <div className="relative">
            {assignmentType === "device" ? (
              <Server className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            ) : (
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            )}
            <input
              required
              name="installations"
              type="number"
              min={0}
              defaultValue={initialData?.installations ?? existingAllocatedCount}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all text-xs sm:text-sm cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-5 py-3 bg-mainetti-800 text-white rounded-xl font-bold hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          <span>{loading ? (licenseId ? "Updating..." : "Adding...") : (licenseId ? "Update License" : "Add License")}</span>
        </button>
      </div>
    </form>
  );
}
