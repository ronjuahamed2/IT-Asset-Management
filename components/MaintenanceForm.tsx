"use client";

import { useState } from "react";
import { Wrench, Calendar, Clock, Banknote, User, FileText } from "lucide-react";

interface MaintenanceFormProps {
  assetId?: string;
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

import { collection, addDoc, updateDoc, doc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface MaintenanceFormProps {
  assetId?: string;
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function MaintenanceForm({ assetId, initialData, onSuccess, onCancel }: MaintenanceFormProps) {
  const [formData, setFormData] = useState({
    assetId: assetId || initialData?.assetId || "",
    maintenanceType: initialData?.maintenanceType || "Hardware Repair",
    status: initialData?.status || "Scheduled",
    scheduledDate: initialData?.scheduledDate ? new Date(initialData.scheduledDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    cost: initialData?.cost || 0,
    notes: initialData?.notes || "",
    performedBy: initialData?.performedBy || "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let assetInfo = initialData?.asset || { name: "Unknown", serialNumber: "N/A" };
      
      if (formData.assetId && (!initialData || initialData.assetId !== formData.assetId)) {
        const assetDoc = await getDoc(doc(db, "assets", formData.assetId));
        if (assetDoc.exists()) {
          const ad = assetDoc.data();
          assetInfo = { name: ad.name, serialNumber: ad.serialNumber };
        }
      }

      const maintenanceData = {
        ...formData,
        asset: assetInfo,
        updatedAt: serverTimestamp(),
      };

      if (initialData?.id) {
        await updateDoc(doc(db, "maintenance", initialData.id), maintenanceData);
      } else {
        await addDoc(collection(db, "maintenance"), {
          ...maintenanceData,
          createdAt: serverTimestamp(),
        });
      }
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, initialData?.id ? OperationType.UPDATE : OperationType.CREATE, initialData?.id ? `maintenance/${initialData.id}` : "maintenance");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Maintenance Type</label>
          <div className="relative">
            <Wrench className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select 
              value={formData.maintenanceType}
              onChange={(e) => setFormData({ ...formData, maintenanceType: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all appearance-none"
            >
              <option value="Hardware Repair">Hardware Repair</option>
              <option value="Software Update">Software Update</option>
              <option value="Routine Check">Routine Check</option>
              <option value="Cleaning">Cleaning</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</label>
          <div className="relative">
            <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select 
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all appearance-none"
            >
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Scheduled Date</label>
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Estimated Cost</label>
          <div className="relative">
            <Banknote className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="number"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="0.00"
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Performed By</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text"
              value={formData.performedBy}
              onChange={(e) => setFormData({ ...formData, performedBy: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="Technician name"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Notes</label>
        <div className="relative">
          <FileText className="absolute left-4 top-4 text-gray-400" size={18} />
          <textarea 
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all min-h-[100px]"
            placeholder="Describe the service needed or performed..."
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4">
        <button 
          type="button"
          onClick={onCancel}
          className="px-6 py-3 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-all"
        >
          Cancel
        </button>
        <button 
          type="submit"
          disabled={loading}
          className="px-8 py-3 bg-mainetti-800 text-white rounded-xl font-bold text-sm hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Saving..." : initialData ? "Update Record" : "Schedule Service"}
        </button>
      </div>
    </form>
  );
}
