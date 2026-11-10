"use client";

import { useState } from "react";
import { Building2, User, Mail, Phone, Globe, MapPin } from "lucide-react";

interface VendorFormProps {
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

import { collection, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface VendorFormProps {
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function VendorForm({ initialData, onSuccess, onCancel }: VendorFormProps) {
  const [formData, setFormData] = useState({
    name: initialData?.name || "",
    contactName: initialData?.contactName || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    website: initialData?.website || "",
    address: initialData?.address || "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const vendorData = {
        ...formData,
        updatedAt: serverTimestamp(),
      };

      if (initialData?.id) {
        await updateDoc(doc(db, "vendors", initialData.id), vendorData);
      } else {
        await addDoc(collection(db, "vendors"), {
          ...vendorData,
          createdAt: serverTimestamp(),
        });
      }
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, initialData?.id ? OperationType.UPDATE : OperationType.CREATE, initialData?.id ? `vendors/${initialData.id}` : "vendors");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Vendor Name</label>
        <div className="relative">
          <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
            placeholder="e.g. Dell Technologies"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Contact Person</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text"
              value={formData.contactName}
              onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="John Doe"
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="sales@vendor.com"
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone Number</label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="+1 (555) 000-0000"
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Website</label>
          <div className="relative">
            <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
              placeholder="https://vendor.com"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Address</label>
        <div className="relative">
          <MapPin className="absolute left-4 top-4 text-gray-400" size={18} />
          <textarea 
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all min-h-[80px]"
            placeholder="Street address, city, state, zip..."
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
          {loading ? "Saving..." : initialData ? "Update Vendor" : "Add Vendor"}
        </button>
      </div>
    </form>
  );
}
