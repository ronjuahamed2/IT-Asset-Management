"use client";

import { useState } from "react";
import { FileText, Key, Calendar, Banknote, Users, Building2 } from "lucide-react";

import { collection, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface LicenseFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  initialData?: any;
  licenseId?: string;
}

export default function LicenseForm({ onSuccess, onCancel, initialData, licenseId }: LicenseFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const licenseData = {
        ...data,
        cost: parseFloat(data.cost as string),
        maxInstallations: parseInt(data.maxInstallations as string),
        installations: parseInt(data.installations as string),
        complianceStatus: "Compliant", // Default for now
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
      handleFirestoreError(err, licenseId ? OperationType.UPDATE : OperationType.CREATE, licenseId ? `licenses/${licenseId}` : "licenses");
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 md:col-span-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Software Name</label>
          <div className="relative">
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="name"
              defaultValue={initialData?.name}
              placeholder="e.g. Adobe Creative Cloud"
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">License Key</label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="licenseKey"
              defaultValue={initialData?.licenseKey}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Expiry Date</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="expiryDate"
              type="date"
              defaultValue={initialData?.expiryDate ? new Date(initialData.expiryDate).toISOString().split('T')[0] : ""}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cost</label>
          <div className="relative">
            <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="cost"
              type="number"
              step="0.01"
              defaultValue={initialData?.cost}
              placeholder="0.00"
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Max Installations</label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="maxInstallations"
              type="number"
              defaultValue={initialData?.maxInstallations}
              placeholder="e.g. 100"
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Current Installations</label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              required
              name="installations"
              type="number"
              defaultValue={initialData?.installations || "0"}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-mainetti-700 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-6 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-all"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-6 py-3 bg-mainetti-800 text-white rounded-xl font-bold hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
        >
          {loading ? (licenseId ? "Updating..." : "Adding...") : (licenseId ? "Update License" : "Add License")}
        </button>
      </div>
    </form>
  );
}
