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
  FileSpreadsheet,
  Building2,
  AlertTriangle,
  Loader2,
  X,
  QrCode,
  Camera,
  Upload
} from "lucide-react";
import Link from "next/link";
import Modal from "@/components/Modal";
import AssetForm from "@/components/AssetForm";
import AssignAssetForm from "@/components/AssignAssetForm";
import AssetQRModal from "@/components/AssetQRModal";
import BulkImportModal from "@/components/BulkImportModal";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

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

export default function AssetList() {
  const { formatCurrency, formatDate, settings, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"add" | "edit" | "assign" | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [qrAsset, setQrAsset] = useState<Asset | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);

  // In-app delete confirmation modal state
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "assets"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setAssets(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "assets");
      } catch {
        // Fallback
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const confirmDelete = async () => {
    if (!assetToDelete) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteDoc(doc(db, "assets", assetToDelete.id));
      setAssetToDelete(null);
    } catch (err: any) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `assets/${assetToDelete.id}`);
      } catch {}
      setDeleteError(err?.message || "Failed to delete asset. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Laptop": return <Laptop size={18} />;
      case "Desktop": return <Monitor size={18} />;
      case "Monitor": return <Monitor size={18} />;
      case "Mobile": return <Smartphone size={18} />;
      case "Peripheral": return <MousePointer2 size={18} />;
      case "Server": return <Server size={18} />;
      default: return <Package size={18} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Deployed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Purchased": return "bg-mainetti-50 text-mainetti-800 border-mainetti-200";
      case "In Repair": return "bg-amber-50 text-amber-700 border-amber-200";
      case "Archived": return "bg-gray-100 text-gray-600 border-gray-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  // Company count mapping for filter tabs
  const getCompanyCount = (companyName: string) => {
    if (companyName === "All") return assets.length;
    return assets.filter(a => (a.sisterConcern || defaultCompany) === companyName).length;
  };

  const filteredAssets = assets.filter(asset => {
    const queryStr = searchQuery.toLowerCase();
    const assetCompany = asset.sisterConcern || defaultCompany;

    const matchesSearch = 
      asset.name?.toLowerCase().includes(queryStr) ||
      asset.serialNumber?.toLowerCase().includes(queryStr) ||
      asset.employee?.name?.toLowerCase().includes(queryStr) ||
      assetCompany.toLowerCase().includes(queryStr) ||
      asset.location?.toLowerCase().includes(queryStr) ||
      asset.category?.toLowerCase().includes(queryStr);

    const matchesSisterConcern = 
      activeSisterConcern === "All" || assetCompany === activeSisterConcern;

    return matchesSearch && matchesSisterConcern;
  });

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Assets Inventory</h1>
          <p className="text-gray-500 font-medium mt-1">Manage, sync, and track your hardware resources company-wise</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/assets/scan"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-200 text-gray-800 rounded-2xl font-bold hover:bg-gray-50 transition-all shadow-xs text-xs sm:text-sm"
            title="Scan QR tag on physical asset using camera or lookup"
          >
            <Camera size={18} className="text-mainetti-800" />
            <span>Scan Tag</span>
          </Link>
          <button
            onClick={() => setIsBulkImportOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-50 border border-purple-200 text-purple-900 rounded-2xl font-bold hover:bg-purple-100 transition-all shadow-xs text-xs sm:text-sm cursor-pointer"
            title="Bulk import assets from Excel or CSV spreadsheet"
          >
            <Upload size={18} className="text-purple-700" />
            <span>Bulk Import</span>
          </button>
          <Link
            href="/sheets"
            className="flex items-center justify-center gap-2 px-5 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl font-bold hover:bg-emerald-100 transition-all shadow-xs text-xs sm:text-sm"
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
            className="flex items-center justify-center gap-2 px-6 py-3 bg-mainetti-800 text-white rounded-2xl font-bold hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 active:scale-95 cursor-pointer text-xs sm:text-sm"
          >
            <Plus size={20} />
            <span>Add Asset</span>
          </button>
        </div>
      </div>

      {/* Sister Concern / Company Filter Pills */}
      <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-gray-100 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
            <Building2 size={13} className="text-mainetti-800" />
            Filter By Sister Concern / Company
          </span>
          <span className="text-xs font-bold text-gray-500">
            Showing {filteredAssets.length} of {assets.length} Assets
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
          <button
            onClick={() => setActiveSisterConcern("All")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
              activeSisterConcern === "All"
                ? "bg-mainetti-800 text-white shadow-sm shadow-mainetti-950/20"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            <span>All Sister Concerns</span>
            <span className={cn(
              "px-1.5 py-0.5 rounded-md text-[10px] font-black",
              activeSisterConcern === "All" ? "bg-white/20 text-white" : "bg-white text-gray-700"
            )}>
              {assets.length}
            </span>
          </button>

          {(settings.sisterConcerns || []).map((sc) => {
            const count = getCompanyCount(sc.name);
            const isSelected = activeSisterConcern === sc.name;
            return (
              <button
                key={sc.id}
                onClick={() => setActiveSisterConcern(sc.name)}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
                  isSelected
                    ? "bg-mainetti-800 text-white shadow-sm shadow-mainetti-950/20"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                <span>{sc.name}</span>
                <span className={cn(
                  "px-1.5 py-0.5 rounded-md text-[10px] font-black",
                  isSelected ? "bg-white/20 text-white" : "bg-white text-gray-700"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
        <Search className="text-gray-400" size={20} />
        <input 
          type="text"
          placeholder="Search by asset name, serial tag, company, category, or assigned staff..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium outline-none"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery("")} 
            className="text-xs font-bold text-gray-400 hover:text-gray-600 px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Delete Confirmation Modal (Iframe Safe) */}
      <Modal
        isOpen={!!assetToDelete}
        onClose={() => !isDeleting && setAssetToDelete(null)}
        title="Delete Hardware Asset"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 text-red-800 rounded-2xl flex items-start gap-3 border border-red-100">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div className="text-xs space-y-1">
              <p className="font-bold">Are you sure you want to delete this asset?</p>
              <p className="text-red-700">
                You are about to permanently delete <strong>{assetToDelete?.name}</strong> (Serial: {assetToDelete?.serialNumber}) from <strong>{assetToDelete?.sisterConcern || defaultCompany}</strong>.
              </p>
            </div>
          </div>

          {deleteError && (
            <p className="text-xs text-red-600 font-bold">{deleteError}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              onClick={() => setAssetToDelete(null)}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors flex items-center gap-2 cursor-pointer shadow-sm shadow-red-900/20 disabled:opacity-50"
            >
              {isDeleting && <Loader2 size={14} className="animate-spin" />}
              <span>{isDeleting ? "Deleting..." : "Yes, Delete Asset"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Asset List Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Asset Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Sister Concern / Company</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Assigned To</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Location</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cost</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredAssets.map((asset) => {
                  const company = asset.sisterConcern || defaultCompany;
                  return (
                    <tr key={asset.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-500 group-hover:bg-mainetti-50 group-hover:text-mainetti-800 transition-colors border border-gray-100">
                            {getCategoryIcon(asset.category)}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{asset.name}</p>
                            <p className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                              {asset.serialNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-mainetti-50 text-mainetti-900 text-xs font-bold rounded-xl border border-mainetti-100 inline-flex items-center gap-1.5">
                          <Building2 size={12} className="text-mainetti-800 shrink-0" />
                          <span>{company}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-lg">{asset.category}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border ${getStatusColor(asset.status)}`}>
                          {asset.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                          <User size={13} className={asset.employee?.name ? "text-mainetti-800" : "text-gray-300"} />
                          <span className={asset.employee?.name ? "text-gray-900 font-bold" : "text-gray-400 font-medium"}>
                            {asset.employee?.name || "In Stock / Unassigned"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                          <MapPin size={13} className="text-gray-400 shrink-0" />
                          <span>{asset.location}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-black text-gray-900">{formatCurrency(asset.purchaseCost || 0)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => setQrAsset(asset)}
                            title="Generate QR Code & Print Sticker Tag"
                            className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                          >
                            <QrCode size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedAsset(asset);
                              setModalType("assign");
                              setIsModalOpen(true);
                            }}
                            title="Assign to Employee"
                            className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                          >
                            <UserPlus size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedAsset(asset);
                              setModalType("edit");
                              setIsModalOpen(true);
                            }}
                            title="Edit Asset"
                            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all cursor-pointer"
                          >
                            <Pencil size={16} />
                          </button>
                          <button 
                            onClick={() => setAssetToDelete(asset)}
                            title="Delete Asset"
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!loading && filteredAssets.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-medium space-y-2">
              <Package size={36} className="mx-auto text-gray-300" />
              <p className="text-sm font-bold text-gray-600">No assets found</p>
              <p className="text-xs text-gray-400">
                {activeSisterConcern !== "All" 
                  ? `There are no assets recorded under "${activeSisterConcern}".`
                  : "Try clearing your search query or add a new asset."}
              </p>
              {activeSisterConcern !== "All" && (
                <button
                  onClick={() => setActiveSisterConcern("All")}
                  className="mt-2 px-4 py-1.5 bg-mainetti-50 text-mainetti-800 rounded-xl text-xs font-bold hover:bg-mainetti-100 transition-colors"
                >
                  View All Companies
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal for Add/Edit/Assign */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={
          modalType === "add" ? "Add New Hardware Asset" : 
          modalType === "edit" ? `Edit Asset - ${selectedAsset?.name || ""}` : 
          modalType === "assign" ? `Assign Asset - ${selectedAsset?.name || ""}` : ""
        }
      >
        {modalType === "add" && (
          <AssetForm 
            initialData={{
              sisterConcern: activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany
            }}
            onSuccess={() => setIsModalOpen(false)}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
        {modalType === "edit" && selectedAsset && (
          <AssetForm 
            assetId={selectedAsset.id}
            initialData={selectedAsset}
            onSuccess={() => setIsModalOpen(false)}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
        {modalType === "assign" && selectedAsset && (
          <AssignAssetForm 
            assetId={selectedAsset.id}
            onSuccess={() => setIsModalOpen(false)}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
      </Modal>

      {/* Asset QR Code & Physical Label Sticker Modal */}
      <AssetQRModal
        isOpen={!!qrAsset}
        onClose={() => setQrAsset(null)}
        asset={qrAsset}
      />

      {/* Bulk Import CSV / Excel Modal */}
      <BulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        defaultType="assets"
      />
    </div>
  );
}
