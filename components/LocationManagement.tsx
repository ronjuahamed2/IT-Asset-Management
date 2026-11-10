"use client";

import { useState, useEffect } from "react";
import { 
  MapPin, 
  Plus, 
  Trash2, 
  Pencil, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Navigation, 
  X, 
  Check, 
  AlertTriangle 
} from "lucide-react";
import Card from "./Card";
import { useAuth } from "@/context/AuthContext";

import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  serverTimestamp, 
  query, 
  orderBy 
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export const DEFAULT_LOCATIONS = [
  "Mainetti Dhaka HQ",
  "Mainetti Chattogram Plant",
  "Mainetti Gazipur Unit",
  "Corporate Office",
  "Central IT Depot & Warehouse",
  "Regional Distribution Center",
  "Remote / Work From Home"
];

interface LocationItem {
  id: string;
  name: string;
  createdAt?: any;
}

export default function LocationManagement() {
  const { user } = useAuth();
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [newLocation, setNewLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // In-app Delete Confirmation Modal (Replaces browser window.confirm which is blocked in iframes)
  const [deleteModalLoc, setDeleteModalLoc] = useState<LocationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Listen to locations collection
  useEffect(() => {
    const q = query(collection(db, "locations"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        setLocations(data);
        setLoading(false);
      },
      (err) => {
        console.warn("Locations listener note:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Listen to employees and assets to check usage counts
  useEffect(() => {
    let empCounts: Record<string, number> = {};
    let assetCounts: Record<string, number> = {};

    const updateCombined = () => {
      const combined: Record<string, number> = {};
      Object.keys(empCounts).forEach(k => {
        combined[k] = (combined[k] || 0) + empCounts[k];
      });
      Object.keys(assetCounts).forEach(k => {
        combined[k] = (combined[k] || 0) + assetCounts[k];
      });
      setUsageCounts(combined);
    };

    const unsubEmployees = onSnapshot(
      collection(db, "employees"),
      (snapshot) => {
        const counts: Record<string, number> = {};
        snapshot.docs.forEach((d) => {
          const loc = (d.data().location as string)?.trim();
          if (loc) {
            const key = loc.toLowerCase();
            counts[key] = (counts[key] || 0) + 1;
          }
        });
        empCounts = counts;
        updateCombined();
      },
      (err) => console.warn("Employees count note:", err)
    );

    const unsubAssets = onSnapshot(
      collection(db, "assets"),
      (snapshot) => {
        const counts: Record<string, number> = {};
        snapshot.docs.forEach((d) => {
          const loc = (d.data().location as string)?.trim();
          if (loc) {
            const key = loc.toLowerCase();
            counts[key] = (counts[key] || 0) + 1;
          }
        });
        assetCounts = counts;
        updateCombined();
      },
      (err) => console.warn("Assets count note:", err)
    );

    return () => {
      unsubEmployees();
      unsubAssets();
    };
  }, []);

  const getUsageCount = (locName: string) => {
    return usageCounts[locName.trim().toLowerCase()] || 0;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const locName = newLocation.trim();
    if (!locName) return;

    if (locations.some(l => l.name.toLowerCase() === locName.toLowerCase())) {
      setError(`Location "${locName}" already exists.`);
      return;
    }

    setAdding(true);
    setError("");
    setSuccess("");

    try {
      await addDoc(collection(db, "locations"), {
        name: locName,
        createdBy: user?.email || "ronjuahamed24@gmail.com",
        authorName: user?.displayName || "Ronju Ahamed (Admin)",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setNewLocation("");
      setSuccess(`Location "${locName}" added successfully!`);
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      console.error("Error adding location:", err);
      setError(err?.message || "Failed to add location. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleStartEdit = (locItem: LocationItem) => {
    setEditingId(locItem.id);
    setEditingName(locItem.name);
    setError("");
  };

  const handleSaveEdit = async (locId: string, oldName: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError("Location name cannot be empty.");
      return;
    }

    if (trimmed.toLowerCase() !== oldName.toLowerCase() && 
        locations.some(l => l.id !== locId && l.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Another location with name "${trimmed}" already exists.`);
      return;
    }

    setSavingEdit(true);
    setError("");

    try {
      await updateDoc(doc(db, "locations", locId), {
        name: trimmed,
        updatedAt: serverTimestamp()
      });
      setEditingId(null);
      setSuccess(`Location renamed to "${trimmed}" successfully.`);
      setTimeout(() => setSuccess(""), 3500);
    } catch (err: any) {
      console.error("Error updating location:", err);
      setError("Failed to update location. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Open the in-app confirmation modal
  const handleOpenDeleteModal = (locItem: LocationItem) => {
    setError("");
    setDeleteModalLoc(locItem);
  };

  // Confirm and perform deletion
  const handleConfirmDelete = async () => {
    if (!deleteModalLoc) return;

    setDeleting(true);
    setError("");

    try {
      await deleteDoc(doc(db, "locations", deleteModalLoc.id));
      const deletedName = deleteModalLoc.name;
      setDeleteModalLoc(null);
      setSuccess(`Location "${deletedName}" has been deleted.`);
      setTimeout(() => setSuccess(""), 3500);
    } catch (err: any) {
      console.error("Error deleting location:", err);
      setError("Failed to delete location from database. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setError("");
    setSuccess("");

    try {
      const existingNames = new Set(locations.map(l => l.name.toLowerCase()));
      const toAdd = DEFAULT_LOCATIONS.filter(name => !existingNames.has(name.toLowerCase()));

      if (toAdd.length === 0) {
        setSuccess("All standard Mainetti locations already exist.");
        setTimeout(() => setSuccess(""), 3000);
        setSeeding(false);
        return;
      }

      for (const name of toAdd) {
        await addDoc(collection(db, "locations"), {
          name,
          createdBy: user?.email || "ronjuahamed24@gmail.com",
          authorName: user?.displayName || "Ronju Ahamed (Admin)",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      setSuccess(`Added ${toAdd.length} standard Mainetti locations!`);
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      console.error("Error loading default locations:", err);
      setError(err?.message || "Failed to load default locations.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <Card className="p-6 md:p-10 border border-gray-100 shadow-sm bg-white rounded-3xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-mainetti-50 text-mainetti-800 rounded-2xl shadow-sm">
            <MapPin size={26} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Mainetti Office Locations</h2>
            <p className="text-sm text-gray-500 font-medium">
              Create, edit, and delete office sites, plants, and warehouses across all Mainetti facilities.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSeedDefaults}
          disabled={seeding}
          className="flex items-center gap-2 px-4 py-2.5 bg-mainetti-50 text-mainetti-800 hover:bg-mainetti-100 border border-mainetti-200/80 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer w-fit shrink-0"
          title="Pre-populate standard Mainetti offices, plants, and facilities"
        >
          {seeding ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
          <span>{seeding ? "Populating..." : "Load Standard Locations"}</span>
        </button>
      </div>

      {/* Add Location Form */}
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="flex-1 relative">
          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="Type location name (e.g. Mainetti Dhaka HQ) and press Add"
            className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
          />
        </div>
        <button 
          type="submit"
          disabled={adding || !newLocation.trim()}
          className="px-7 py-3.5 bg-mainetti-800 text-white rounded-xl font-bold text-sm hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-95"
        >
          {adding ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          <span>Add Location</span>
        </button>
      </form>

      {/* Notifications */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-xs font-bold flex items-center gap-2.5 border border-red-200 animate-in fade-in">
          <AlertCircle size={17} className="shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2.5 border border-emerald-200 animate-in fade-in">
          <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Locations List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={32} className="animate-spin text-mainetti-800" />
          </div>
        ) : locations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {locations.map((loc) => {
              const inUseCount = getUsageCount(loc.name);
              const isEditing = editingId === loc.id;

              return (
                <div 
                  key={loc.id}
                  className={`flex items-center justify-between p-4 rounded-2xl transition-all border ${
                    isEditing 
                      ? "bg-white border-mainetti-800 ring-2 ring-mainetti-800/10 shadow-md" 
                      : "bg-gray-50 hover:bg-white border-gray-100 hover:border-mainetti-200 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0 pr-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-xs bg-mainetti-100/60 text-mainetti-800">
                      <Navigation size={17} />
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveEdit(loc.id, loc.name);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="w-full px-3 py-1.5 bg-white border border-mainetti-700 rounded-lg text-sm font-bold text-gray-900 outline-none focus:ring-2 focus:ring-mainetti-800"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(loc.id, loc.name)}
                          disabled={savingEdit || !editingName.trim()}
                          className="p-2 bg-mainetti-800 text-white rounded-lg hover:bg-mainetti-900 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                          title="Save changes"
                        >
                          {savingEdit ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300 transition-colors shrink-0 cursor-pointer"
                          title="Cancel"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0 flex flex-col">
                        <span className="text-sm font-bold text-gray-900 truncate">
                          {loc.name}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          {inUseCount > 0 ? (
                            <span 
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/80 rounded-md text-[10px] font-bold"
                              title={`${inUseCount} staff or hardware assets assigned to this site`}
                            >
                              <span>{inUseCount} assigned {inUseCount === 1 ? "record" : "records"}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md text-[10px] font-medium">
                              <span>0 active records</span>
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons: Always visible and functional */}
                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button 
                        type="button"
                        onClick={() => handleStartEdit(loc)}
                        className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-lg transition-all cursor-pointer"
                        title={`Edit ${loc.name}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleOpenDeleteModal(loc)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                        title={`Delete ${loc.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 px-6 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
            <MapPin size={44} className="mx-auto text-mainetti-300 mb-3" />
            <p className="text-gray-700 font-bold text-base mb-1">No locations added yet</p>
            <p className="text-gray-400 text-xs font-medium max-w-md mx-auto mb-5">
              Click &quot;Load Standard Locations&quot; to populate standard Mainetti plant and office sites.
            </p>
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 text-white rounded-xl text-xs font-bold hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
            >
              {seeding ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span>Load Mainetti Standard Locations</span>
            </button>
          </div>
        )}
      </div>

      {/* In-App Delete Confirmation Modal (Guaranteed to work inside iframes) */}
      {deleteModalLoc && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-100 space-y-5 animate-in zoom-in-95">
            <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
              <Trash2 size={28} />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-xl font-black text-gray-900">Delete Location?</h3>
              <p className="text-sm text-gray-600">
                Are you sure you want to delete <strong className="text-gray-900">&quot;{deleteModalLoc.name}&quot;</strong>?
              </p>

              {getUsageCount(deleteModalLoc.name) > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-left text-xs text-amber-900 font-medium space-y-1 mt-2">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800">
                    <AlertTriangle size={15} />
                    <span>Active Records Notice</span>
                  </div>
                  <p>
                    This location is currently assigned to <strong>{getUsageCount(deleteModalLoc.name)} asset(s) or staff</strong>.
                    Deleting it will remove the location entry from future selections.
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalLoc(null)}
                disabled={deleting}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-red-700/20 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting && <Loader2 size={16} className="animate-spin" />}
                <span>{deleting ? "Deleting..." : "Delete Location"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
