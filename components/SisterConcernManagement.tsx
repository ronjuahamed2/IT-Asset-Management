"use client";

import { useState } from "react";
import { 
  Building2, 
  Plus, 
  MapPin, 
  Briefcase, 
  Trash2, 
  CheckCircle2, 
  Star, 
  Search,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Lock,
  AlertCircle,
  Loader2
} from "lucide-react";
import Modal from "@/components/Modal";
import Card from "@/components/Card";
import { useSettings, SisterConcernItem } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";

export default function SisterConcernManagement() {
  const { 
    settings, 
    addSisterConcern, 
    updateSisterConcern, 
    deleteSisterConcern, 
    updateSettings, 
    activeSisterConcern, 
    setActiveSisterConcern 
  } = useSettings();
  const { isAdmin, user } = useAuth();

  // Robust admin detection (Google SSO ronjuahamed24@gmail.com or username 'admin')
  const effectiveIsAdmin = isAdmin || 
    user?.email?.toLowerCase() === "ronjuahamed24@gmail.com" || 
    (user as any)?.username === "admin" || 
    (user as any)?.role === "Admin";

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SisterConcernItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<SisterConcernItem | null>(null);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    location: "Dhaka HQ",
    industry: "Manufacturing & Retail",
    isDefault: false,
  });

  const handleOpenAdd = () => {
    if (!effectiveIsAdmin) {
      setActionMessage({ type: "error", text: "Permission Denied: Only administrators can add a sister concern." });
      return;
    }
    setActionMessage(null);
    setFormData({
      name: "",
      code: "",
      location: "Dhaka HQ",
      industry: "Manufacturing & Retail",
      isDefault: false,
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (item: SisterConcernItem) => {
    if (!effectiveIsAdmin) {
      setActionMessage({ type: "error", text: "Permission Denied: Only administrators can modify sister concerns." });
      return;
    }
    setActionMessage(null);
    setEditingItem(item);
  };

  const handleOpenDelete = (item: SisterConcernItem) => {
    if (!effectiveIsAdmin) {
      setActionMessage({ type: "error", text: "Permission Denied: Only administrators can delete sister concerns." });
      return;
    }
    if ((settings.sisterConcerns || []).length <= 1) {
      setActionMessage({ type: "error", text: "Cannot delete: At least one sister concern / company entity must remain in the system." });
      return;
    }
    setActionMessage(null);
    setDeletingItem(item);
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setIsDeleting(true);
    setActionMessage(null);

    try {
      await deleteSisterConcern(deletingItem.id || deletingItem.name);
      setActionMessage({ 
        type: "success", 
        text: `Sister concern '${deletingItem.name}' has been successfully deleted!` 
      });
      setDeletingItem(null);
    } catch (err: any) {
      console.error("Error deleting sister concern:", err);
      setActionMessage({ 
        type: "error", 
        text: err?.message || "Failed to delete sister concern. Please check network connection." 
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveIsAdmin) return;
    if (!formData.name.trim()) return;

    setIsSaving(true);
    try {
      await addSisterConcern({
        name: formData.name.trim(),
        code: (formData.code || formData.name.slice(0, 3)).toUpperCase().trim(),
        location: formData.location.trim(),
        industry: formData.industry.trim(),
        isDefault: formData.isDefault,
      });

      setActionMessage({ type: "success", text: `Sister concern '${formData.name.trim()}' added successfully!` });
      setIsAddModalOpen(false);
    } catch (err: any) {
      setActionMessage({ type: "error", text: err?.message || "Failed to add sister concern." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveIsAdmin || !editingItem) return;
    if (!editingItem.name.trim()) return;

    setIsSaving(true);
    try {
      await updateSisterConcern(editingItem.id, {
        name: editingItem.name.trim(),
        code: (editingItem.code || editingItem.name.slice(0, 3)).toUpperCase().trim(),
        location: editingItem.location.trim(),
        industry: editingItem.industry?.trim(),
        isDefault: editingItem.isDefault,
      });

      if (editingItem.isDefault) {
        await updateSettings({ companyName: editingItem.name.trim() });
      }

      setActionMessage({ type: "success", text: `Sister concern '${editingItem.name.trim()}' updated successfully!` });
      setEditingItem(null);
    } catch (err: any) {
      setActionMessage({ type: "error", text: err?.message || "Failed to update sister concern." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (scItem: SisterConcernItem) => {
    if (!effectiveIsAdmin) {
      setActionMessage({ type: "error", text: "Permission Denied: Only administrators can set the primary company." });
      return;
    }
    try {
      const updated = (settings.sisterConcerns || []).map(sc => ({
        ...sc,
        isDefault: sc.id === scItem.id || sc.name === scItem.name,
      }));
      await updateSettings({ 
        companyName: scItem.name,
        sisterConcerns: updated 
      });
      setActionMessage({ type: "success", text: `'${scItem.name}' is now set as the primary default company!` });
    } catch (err: any) {
      setActionMessage({ type: "error", text: err?.message || "Failed to set default company." });
    }
  };

  const filtered = (settings.sisterConcerns || []).filter(sc => 
    sc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sc.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sc.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Building2 size={24} className="text-mainetti-800" />
              <span>Sister Concerns & Business Units</span>
            </h2>
            {effectiveIsAdmin ? (
              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck size={12} />
                Admin Full Access
              </span>
            ) : (
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock size={12} />
                Read Only
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Manage your group&apos;s companies, branches, or sister concerns. Only verified Administrators can create, edit, or delete entities.
          </p>
        </div>

        {effectiveIsAdmin ? (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-5 py-3 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/20 active:scale-95 cursor-pointer shrink-0"
          >
            <Plus size={16} />
            <span>Add Sister Concern</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 text-gray-500 rounded-2xl text-xs font-bold border border-gray-200 shrink-0">
            <Lock size={14} />
            <span>Admin Required to Add</span>
          </div>
        )}
      </div>

      {/* Action Message Banner */}
      {actionMessage && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 animate-in fade-in duration-200 ${
          actionMessage.type === "success" 
            ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
            : "bg-red-50 border-red-200 text-red-700"
        }`}>
          <div className="flex items-center gap-2">
            {actionMessage.type === "success" ? (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-red-600 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setActionMessage(null)}
            className="text-xs hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Non-Admin Notice Banner */}
      {!effectiveIsAdmin && (
        <div className="flex items-center gap-2.5 p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-amber-800 text-xs font-semibold">
          <ShieldAlert size={16} className="shrink-0 text-amber-700" />
          <span>You are viewing sister concerns in read-only mode. Adding, editing, and deleting sister concerns requires Administrator privileges.</span>
        </div>
      )}

      {/* Search box */}
      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
        <input
          type="text"
          placeholder="Search sister concerns by name, code, or location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all"
        />
      </div>

      {/* Grid of Sister Concerns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const isSelectedFilter = activeSisterConcern === item.name;
          const isPrimary = item.isDefault || settings.companyName === item.name;

          return (
            <Card
              key={item.id || item.name}
              className={`p-5 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                isSelectedFilter 
                  ? "bg-white border-mainetti-800 shadow-md ring-2 ring-mainetti-800/10" 
                  : "bg-white border-gray-100 hover:border-gray-200 shadow-xs"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-2xl bg-mainetti-50 text-mainetti-800 flex items-center justify-center font-black text-xs shrink-0">
                    {item.code || item.name.slice(0, 3).toUpperCase()}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isPrimary && (
                      <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <Star size={10} className="fill-amber-500 text-amber-500" />
                        Primary Default
                      </span>
                    )}

                    {/* Admin Action Buttons: Edit & Delete */}
                    {effectiveIsAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit / Modify Sister Concern"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(item)}
                          className="p-1.5 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Sister Concern"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-black text-gray-900 leading-tight">
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-1 text-[11px] text-gray-400 mt-1">
                    <MapPin size={11} className="shrink-0" />
                    <span className="truncate">{item.location || "Bangladesh Office"}</span>
                  </div>
                  {item.industry && (
                    <div className="flex items-center gap-1 text-[11px] text-gray-400 mt-0.5">
                      <Briefcase size={11} className="shrink-0" />
                      <span className="truncate">{item.industry}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSisterConcern(isSelectedFilter ? "All" : item.name)}
                  className={`flex-1 py-2 px-3 rounded-xl font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    isSelectedFilter
                      ? "bg-mainetti-800 text-white shadow-xs"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                  }`}
                >
                  <CheckCircle2 size={13} className={isSelectedFilter ? "text-white" : "text-gray-400"} />
                  <span>{isSelectedFilter ? "Active View" : "Filter View"}</span>
                </button>

                {effectiveIsAdmin && !isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(item)}
                    className="py-2 px-3 bg-gray-50 hover:bg-amber-50 hover:text-amber-800 border border-transparent hover:border-amber-200 rounded-xl font-bold text-[11px] text-gray-600 transition-all cursor-pointer"
                    title="Make this sister concern the main default company for the portal"
                  >
                    Set as Default
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Delete Confirmation Modal (In-App Modal, No Browser Confirm!) */}
      <Modal
        isOpen={!!deletingItem}
        onClose={() => {
          if (!isDeleting) setDeletingItem(null);
        }}
        title="Confirm Delete Sister Concern"
      >
        {deletingItem && (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
              <div className="p-2 bg-red-100 rounded-xl text-red-700 shrink-0">
                <Trash2 size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-red-900">
                  Delete &quot;{deletingItem.name}&quot;?
                </h4>
                <p className="text-xs text-red-700 font-medium">
                  Are you sure you want to permanently remove this sister concern? Assets previously registered with this company will retain their historical records.
                </p>
              </div>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 text-xs font-semibold text-gray-700 space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Company Name:</span>
                <span className="font-bold text-gray-900">{deletingItem.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Unit Code:</span>
                <span className="font-mono text-gray-900">{deletingItem.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Location:</span>
                <span>{deletingItem.location}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingItem(null)}
                className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-red-900/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting && <Loader2 size={15} className="animate-spin" />}
                <span>{isDeleting ? "Deleting..." : "Yes, Delete Entity"}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Sister Concern Modal (Admin Only) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New Sister Concern"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
              Sister Concern / Company Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Mainetti Packaging Ltd. or Green Garments"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                Unit / Short Code
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MPL"
                maxLength={6}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                Primary Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Gazipur Unit or Dhaka"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
              Industry / Business Sector
            </label>
            <input
              type="text"
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
              placeholder="e.g. Apparel Accessories, Packaging, Logistics, etc."
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>

          <div className="pt-2 flex items-center gap-2">
            <input
              type="checkbox"
              id="isDefaultCheck"
              checked={formData.isDefault}
              onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
              className="w-4 h-4 text-mainetti-800 rounded focus:ring-mainetti-800"
            />
            <label htmlFor="isDefaultCheck" className="text-xs font-bold text-gray-700 cursor-pointer">
              Set as primary company profile for the portal
            </label>
          </div>

          <div className="pt-3 border-t border-gray-100 flex gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsAddModalOpen(false)}
              className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3 px-4 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/20 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSaving && <Loader2 size={15} className="animate-spin" />}
              <span>{isSaving ? "Saving..." : "Add Sister Concern"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit / Modify Sister Concern Modal (Admin Only) */}
      <Modal
        isOpen={!!editingItem}
        onClose={() => setEditingItem(null)}
        title="Modify Sister Concern"
      >
        {editingItem && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                Sister Concern / Company Name *
              </label>
              <input
                type="text"
                required
                value={editingItem.name}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                  Unit / Short Code
                </label>
                <input
                  type="text"
                  value={editingItem.code}
                  onChange={(e) => setEditingItem({ ...editingItem, code: e.target.value.toUpperCase() })}
                  maxLength={6}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                  Primary Location
                </label>
                <input
                  type="text"
                  value={editingItem.location}
                  onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                Industry / Business Sector
              </label>
              <input
                type="text"
                value={editingItem.industry || ""}
                onChange={(e) => setEditingItem({ ...editingItem, industry: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              />
            </div>

            <div className="pt-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="editIsDefaultCheck"
                checked={editingItem.isDefault || false}
                onChange={(e) => setEditingItem({ ...editingItem, isDefault: e.target.checked })}
                className="w-4 h-4 text-mainetti-800 rounded focus:ring-mainetti-800"
              />
              <label htmlFor="editIsDefaultCheck" className="text-xs font-bold text-gray-700 cursor-pointer">
                Primary company profile for the portal
              </label>
            </div>

            <div className="pt-3 border-t border-gray-100 flex gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setEditingItem(null)}
                className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 py-3 px-4 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/20 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSaving && <Loader2 size={15} className="animate-spin" />}
                <span>{isSaving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
