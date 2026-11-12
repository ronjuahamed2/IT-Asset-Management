"use client";

import { useState, useEffect } from "react";
import { Wrench, Calendar, Clock, Banknote, User, FileText, Monitor, AlertCircle, Building2, Loader2 } from "lucide-react";
import { collection, addDoc, updateDoc, doc, serverTimestamp, getDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { useSettings } from "@/context/SettingsContext";

interface AssetOption {
  id: string;
  name: string;
  serialNumber: string;
  category?: string;
  sisterConcern?: string;
  employeeId?: string | null;
  employee?: { name: string };
  status?: string;
}

interface MaintenanceFormProps {
  assetId?: string;
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function MaintenanceForm({ assetId, initialData, onSuccess, onCancel }: MaintenanceFormProps) {
  const { settings, activeSisterConcern } = useSettings();
  const [availableAssets, setAvailableAssets] = useState<AssetOption[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  
  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  const [formData, setFormData] = useState({
    assetId: assetId || initialData?.assetId || "",
    maintenanceType: initialData?.maintenanceType || "Hardware Repair",
    status: initialData?.status || "Scheduled",
    scheduledDate: initialData?.scheduledDate ? new Date(initialData.scheduledDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    cost: initialData?.cost || 0,
    notes: initialData?.notes || "",
    performedBy: initialData?.performedBy || "",
    sisterConcern: initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const snap = await getDocs(collection(db, "assets"));
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as AssetOption));
        setAvailableAssets(data);
      } catch (err) {
        console.error("Error fetching assets:", err);
      } finally {
        setLoadingAssets(false);
      }
    };
    fetchAssets();
  }, []);

  // When asset is picked, update sisterConcern automatically
  const handleAssetChange = (pickedAssetId: string) => {
    const found = availableAssets.find(a => a.id === pickedAssetId);
    setFormData(prev => ({
      ...prev,
      assetId: pickedAssetId,
      sisterConcern: found?.sisterConcern || prev.sisterConcern,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.assetId) {
      setError("Please select the hardware asset that requires maintenance.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let assetInfo = initialData?.asset || { name: "Unknown", serialNumber: "N/A" };
      let targetAsset = availableAssets.find(a => a.id === formData.assetId);
      
      if (!targetAsset && formData.assetId) {
        const assetDoc = await getDoc(doc(db, "assets", formData.assetId));
        if (assetDoc.exists()) {
          targetAsset = { id: assetDoc.id, ...assetDoc.data() } as AssetOption;
        }
      }

      if (targetAsset) {
        assetInfo = { 
          id: targetAsset.id,
          name: targetAsset.name, 
          serialNumber: targetAsset.serialNumber,
          category: targetAsset.category || "Hardware",
          sisterConcern: targetAsset.sisterConcern || formData.sisterConcern
        };
      }

      const maintenanceData = {
        ...formData,
        asset: assetInfo,
        sisterConcern: assetInfo.sisterConcern || formData.sisterConcern || defaultCompany,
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

      // Automatically sync Asset status based on maintenance progress
      if (formData.assetId) {
        try {
          const assetRef = doc(db, "assets", formData.assetId);
          if (formData.status === "In Progress" || formData.status === "Scheduled") {
            await updateDoc(assetRef, {
              status: "In Repair",
              updatedAt: serverTimestamp()
            });
          } else if (formData.status === "Completed") {
            // If asset had an employee, return to Deployed; otherwise Purchased (in stock)
            const nextStatus = targetAsset?.employeeId ? "Deployed" : "Purchased";
            await updateDoc(assetRef, {
              status: nextStatus,
              updatedAt: serverTimestamp()
            });
          }

          // Log to asset history
          await addDoc(collection(db, "asset_history"), {
            assetId: formData.assetId,
            asset: {
              name: assetInfo.name,
              serialNumber: assetInfo.serialNumber
            },
            action: `Maintenance ${formData.status}: ${formData.maintenanceType} (${formData.notes || "Servicing"})`,
            timestamp: serverTimestamp()
          });
        } catch (e) {
          console.warn("Notice updating asset status on maintenance:", e);
        }
      }

      onSuccess();
    } catch (err: any) {
      handleFirestoreError(err, initialData?.id ? OperationType.UPDATE : OperationType.CREATE, initialData?.id ? `maintenance/${initialData.id}` : "maintenance");
      setError(err?.message || "Failed to save maintenance record.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
      {error && (
        <div className="p-3.5 bg-red-50 text-red-700 rounded-xl text-xs font-bold border border-red-200 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Select Asset */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Monitor size={14} className="text-mainetti-800" />
            Hardware Asset Under Maintenance *
          </span>
          <span className="text-[10px] text-gray-400">Select device for repair/service</span>
        </label>
        <div className="relative">
          <Monitor className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
          <select
            required
            value={formData.assetId}
            onChange={(e) => handleAssetChange(e.target.value)}
            disabled={!!assetId && !initialData}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all cursor-pointer"
          >
            <option value="">-- Choose Asset from Inventory --</option>
            {availableAssets.map((asset) => {
              const comp = asset.sisterConcern || defaultCompany;
              return (
                <option key={asset.id} value={asset.id}>
                  {asset.name} ({asset.serialNumber}) • {comp} • [{asset.status || "In Stock"}]
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Maintenance Type */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Maintenance Type *</label>
          <div className="relative">
            <Wrench className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select 
              value={formData.maintenanceType}
              onChange={(e) => setFormData({ ...formData, maintenanceType: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all cursor-pointer"
            >
              <option value="Hardware Repair">Hardware Repair</option>
              <option value="Screen Replacement">Screen Replacement</option>
              <option value="Battery / Power Service">Battery / Power Service</option>
              <option value="OS & Software Reinstall">OS & Software Reinstall</option>
              <option value="Routine Preventative Check">Routine Preventative Check</option>
              <option value="Cleaning & Fan Dusting">Cleaning & Fan Dusting</option>
              <option value="RAM / SSD Upgrade">RAM / SSD Upgrade</option>
            </select>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Maintenance Status *</label>
          <div className="relative">
            <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select 
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all cursor-pointer"
            >
              <option value="Scheduled">Scheduled (Upcoming)</option>
              <option value="In Progress">In Progress (Under Repair)</option>
              <option value="Completed">Completed (Fixed & Restored)</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Scheduled Date */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Scheduled Date *</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input 
              type="date"
              required
              value={formData.scheduledDate}
              onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        {/* Cost */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Service Cost (৳ BDT)</label>
          <div className="relative">
            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input 
              type="number"
              step="0.01"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
              placeholder="0.00"
            />
          </div>
        </div>

        {/* Performed By */}
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Technician / Service Center</label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input 
              type="text"
              value={formData.performedBy}
              onChange={(e) => setFormData({ ...formData, performedBy: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
              placeholder="e.g. Mainetti Internal IT Team / Dell Authorized Service"
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Service Notes & Diagnostic Details</label>
        <div className="relative">
          <FileText className="absolute left-3.5 top-3 text-gray-400" size={17} />
          <textarea 
            rows={3}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
            placeholder="Describe the defect, parts replaced, or diagnostic steps taken..."
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
        <button 
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 rounded-xl transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button 
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-mainetti-800 text-white rounded-xl font-bold text-xs hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          <span>{loading ? "Saving..." : initialData ? "Update Record" : "Schedule Service"}</span>
        </button>
      </div>
    </form>
  );
}
