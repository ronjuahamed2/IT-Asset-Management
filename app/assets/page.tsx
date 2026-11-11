"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  Laptop, 
  Monitor, 
  Smartphone, 
  MousePointer2, 
  Server,
  User,
  Calendar,
  MapPin,
  Pencil,
  Trash2,
  UserPlus,
  Package,
  FileSpreadsheet
} from "lucide-react";
import Link from "next/link";
import Modal from "@/components/Modal";
import AssetForm from "@/components/AssetForm";
import AssignAssetForm from "@/components/AssignAssetForm";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { Building2 } from "lucide-react";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  category: string;
  sisterConcern?: string;
  status: string;
  location: string;
  employeeId: string | null;
  employee?: { name: string };
  purchaseDate: string;
  warrantyExpiry: string;
  purchaseCost: number;
  vendor: string;
  depreciationLife: number;
}

import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function AssetList() {
  const { formatCurrency, formatDate, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"add" | "edit" | "assign" | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "assets"), orderBy("updatedAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setAssets(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "assets");
      } catch {
        // Fallback to query without orderBy if index was missing
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this asset?")) return;
    try {
      await deleteDoc(doc(db, "assets", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `assets/${id}`);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Laptop": return <Laptop size={18} />;
      case "Monitor": return <Monitor size={18} />;
      case "Mobile": return <Smartphone size={18} />;
      case "Peripheral": return <MousePointer2 size={18} />;
      case "Server": return <Server size={18} />;
      default: return <Package size={18} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Deployed": return "bg-green-100 text-green-700 border-green-200";
      case "Purchased": return "bg-mainetti-50 text-mainetti-800 border-mainetti-200";
      case "In Repair": return "bg-orange-100 text-orange-700 border-orange-200";
      case "Archived": return "bg-gray-100 text-gray-700 border-gray-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const filteredAssets = assets.filter(asset => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      asset.name?.toLowerCase().includes(query) ||
      asset.serialNumber?.toLowerCase().includes(query) ||
      asset.employee?.name?.toLowerCase().includes(query) ||
      asset.sisterConcern?.toLowerCase().includes(query) ||
      asset.location?.toLowerCase().includes(query);

    const matchesSisterConcern = 
      activeSisterConcern === "All" ||
      !asset.sisterConcern ||
      asset.sisterConcern === activeSisterConcern ||
      asset.location?.toLowerCase().includes(activeSisterConcern.toLowerCase());

    return matchesSearch && matchesSisterConcern;
  });

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Assets Inventory</h1>
          <p className="text-gray-500 font-medium mt-1">Manage, sync, and track your hardware resources</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/sheets"
            className="flex items-center justify-center gap-2 px-5 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl font-bold hover:bg-emerald-100 transition-all shadow-xs"
            title="Export or sync assets with Google Sheets"
          >
            <FileSpreadsheet size={18} />
            <span>Google Sheets</span>
          </Link>
          <button 
            onClick={() => {
              setModalType("add");
              setSelectedAsset(null);
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-mainetti-800 text-white rounded-2xl font-bold hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 active:scale-95 cursor-pointer"
          >
            <Plus size={20} />
            <span>Add Asset</span>
          </button>
        </div>
      </div>

      {/* Active Sister Concern Filter Banner */}
      {activeSisterConcern !== "All" && (
        <div className="flex items-center justify-between px-4 py-3 bg-mainetti-50 border border-mainetti-200 rounded-2xl text-xs font-bold text-mainetti-900 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Building2 size={16} className="text-mainetti-800 shrink-0" />
            <span>Filtered for sister concern: <span className="text-mainetti-800 underline decoration-2">{activeSisterConcern}</span></span>
          </div>
          <button
            onClick={() => setActiveSisterConcern("All")}
            className="text-xs text-mainetti-800 hover:text-mainetti-950 font-bold underline cursor-pointer"
          >
            Show All
          </button>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text"
            placeholder="Search by name, serial, or employee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-2xl text-sm font-medium focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all shadow-sm"
          />
        </div>
        <button className="flex items-center justify-center gap-2 px-6 py-4 bg-white border border-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-50 transition-all shadow-sm">
          <Filter size={20} />
          <span>Filters</span>
        </button>
      </div>

      {/* Asset List Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Asset Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Assigned To</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Location</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cost</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-500 group-hover:bg-mainetti-50 group-hover:text-mainetti-800 transition-colors">
                          {getCategoryIcon(asset.category)}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{asset.name}</p>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{asset.serialNumber}</p>
                            {asset.sisterConcern && (
                              <span className="px-1.5 py-0.5 bg-gray-100 text-mainetti-900 text-[9px] font-bold rounded-md border border-gray-200">
                                {asset.sisterConcern}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-gray-600">{asset.category}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(asset.status)}`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                        <User size={14} className="text-gray-400" />
                        <span>{asset.employee?.name || "Unassigned"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                        <MapPin size={14} className="text-gray-400" />
                        <span>{asset.location}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-gray-900">{formatCurrency(asset.purchaseCost)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => {
                            setSelectedAsset(asset);
                            setModalType("assign");
                            setIsModalOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                        >
                          <UserPlus size={18} />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedAsset(asset);
                            setModalType("edit");
                            setIsModalOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all"
                        >
                          <Pencil size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(asset.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && filteredAssets.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-medium">
              No assets found matching your search.
            </div>
          )}
        </div>
      )}

      {/* Modal for Add/Edit/Assign */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={
          modalType === "add" ? "Add New Asset" : 
          modalType === "edit" ? "Edit Asset" : 
          modalType === "assign" ? "Assign Asset" : ""
        }
      >
        {modalType === "add" && (
          <AssetForm 
            onSuccess={() => {
              setIsModalOpen(false);
            }}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
        {modalType === "edit" && selectedAsset && (
          <AssetForm 
            assetId={selectedAsset.id}
            initialData={selectedAsset}
            onSuccess={() => {
              setIsModalOpen(false);
            }}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
        {modalType === "assign" && selectedAsset && (
          <AssignAssetForm 
            assetId={selectedAsset.id}
            onSuccess={() => {
              setIsModalOpen(false);
            }}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
}
