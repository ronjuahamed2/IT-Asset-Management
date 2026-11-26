"use client";

import { useState, useEffect } from "react";
import { 
  Wrench, 
  Plus, 
  Search, 
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Edit,
  Trash2,
  Banknote,
  User,
  Package,
  Building2,
  Loader2,
  X,
  Filter
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import MaintenanceForm from "@/components/MaintenanceForm";
import TablePagination, { usePagination } from "@/components/TablePagination";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { cn, matchesSisterConcern } from "@/lib/utils";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  sisterConcern?: string;
  category?: string;
}

interface Maintenance {
  id: string;
  assetId: string;
  asset: Asset;
  sisterConcern?: string;
  maintenanceType: string;
  status: string;
  scheduledDate: string;
  completedDate: string | null;
  cost: number;
  notes: string | null;
  performedBy: string | null;
}

export default function MaintenancePage() {
  const { formatCurrency, formatDate, settings, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const { user } = useAuth();
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null);

  // In-app delete modal state
  const [recordToDelete, setRecordToDelete] = useState<Maintenance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const qMaintenance = query(collection(db, "maintenance"), orderBy("scheduledDate", "desc"));
    const unsubscribeMaintenance = onSnapshot(qMaintenance, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        asset: doc.data().asset || { name: "Unknown Asset", serialNumber: "N/A" }
      } as any));
      setMaintenance(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "maintenance");
      setLoading(false);
    });

    return () => unsubscribeMaintenance();
  }, [user]);

  const confirmDeleteRecord = async () => {
    if (!recordToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "maintenance", recordToDelete.id));
      setRecordToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `maintenance/${recordToDelete.id}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const getCompanyCount = (companyName: string) => {
    if (companyName === "All") return maintenance.length;
    return maintenance.filter(m => matchesSisterConcern(m.sisterConcern || m.asset?.sisterConcern, companyName, defaultCompany)).length;
  };

  const filteredMaintenance = maintenance.filter(m => {
    const q = search.toLowerCase();
    const comp = m.sisterConcern || m.asset?.sisterConcern || defaultCompany;

    const matchesSearch = 
      m.asset?.name?.toLowerCase().includes(q) || 
      m.asset?.serialNumber?.toLowerCase().includes(q) ||
      m.maintenanceType?.toLowerCase().includes(q) ||
      m.performedBy?.toLowerCase().includes(q) ||
      comp.toLowerCase().includes(q);

    const matchesCompany = matchesSisterConcern(m.sisterConcern || m.asset?.sisterConcern, activeSisterConcern, defaultCompany);

    return matchesSearch && matchesCompany;
  });

  const maintenancePagination = usePagination(filteredMaintenance, 25);

  // Calculate maintenance KPIs for active company
  const companyMaintenance = maintenance.filter(m =>
    matchesSisterConcern(m.sisterConcern || m.asset?.sisterConcern, activeSisterConcern, defaultCompany)
  );

  const totalCost = companyMaintenance.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
  const inProgressCount = companyMaintenance.filter(m => m.status === "In Progress").length;
  const scheduledCount = companyMaintenance.filter(m => m.status === "Scheduled").length;
  const completedCount = companyMaintenance.filter(m => m.status === "Completed").length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Completed": return <CheckCircle2 size={13} className="text-emerald-600" />;
      case "Scheduled": return <Calendar size={13} className="text-blue-600" />;
      case "In Progress": return <Clock size={13} className="text-amber-600" />;
      case "Cancelled": return <AlertTriangle size={13} className="text-gray-400" />;
      default: return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Scheduled": return "bg-blue-50 text-blue-700 border-blue-200";
      case "In Progress": return "bg-amber-50 text-amber-700 border-amber-200";
      case "Cancelled": return "bg-gray-100 text-gray-500 border-gray-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="sticky-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Wrench size={26} />
            <span>Hardware Maintenance &amp; Servicing</span>
          </h1>
          <p className="text-xs sm:text-sm font-medium mt-1">
            Track equipment repairs, scheduled servicing, parts replacement, and maintenance costs by company.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingMaintenance(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#851435] hover:bg-[#6d102b] text-white rounded-xl font-bold transition-all shadow-md shadow-black/20 active:scale-95 cursor-pointer text-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Schedule Service</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-mainetti-800">
          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Total Services</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{companyMaintenance.length}</p>
          <p className="text-xs text-gray-500 mt-0.5">Records in active view</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-amber-600">
          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">In Progress (Repair)</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{inProgressCount}</p>
          <p className="text-xs text-gray-500 mt-0.5">{scheduledCount} scheduled</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-600">
          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Completed Repairs</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{completedCount}</p>
          <p className="text-xs text-emerald-700 font-medium mt-0.5">Fixed & restored</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-purple-600">
          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Total Repair Cost</span>
          <p className="text-xl sm:text-2xl font-black text-gray-900 mt-1 truncate">{formatCurrency(totalCost)}</p>
          <p className="text-xs text-purple-700 font-medium mt-0.5">Combined service fees</p>
        </Card>
      </div>

      {/* Sister Concern / Company Filter Pills */}
      <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-gray-100 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
            <Building2 size={13} className="text-mainetti-800" />
            Filter Maintenance by Sister Concern
          </span>
          <span className="text-xs font-bold text-gray-500">
            Showing {filteredMaintenance.length} of {maintenance.length} Records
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
            <span>All Companies</span>
            <span className={cn(
              "px-1.5 py-0.5 rounded-md text-[10px] font-black",
              activeSisterConcern === "All" ? "bg-white/20 text-white" : "bg-white text-gray-700"
            )}>
              {maintenance.length}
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

      {/* Search Input Bar */}
      <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
        <Search className="text-gray-400" size={20} />
        <input 
          type="text"
          placeholder="Search by asset name, serial, repair type, or technician..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium outline-none"
        />
        {search && (
          <button 
            onClick={() => setSearch("")} 
            className="text-xs font-bold text-gray-400 hover:text-gray-600 px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Delete Confirmation Modal (Safe in Iframe) */}
      <Modal
        isOpen={!!recordToDelete}
        onClose={() => !isDeleting && setRecordToDelete(null)}
        title="Delete Maintenance Record"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 text-red-800 rounded-2xl flex items-start gap-3 border border-red-100">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div className="text-xs space-y-1">
              <p className="font-bold">Are you sure you want to delete this maintenance entry?</p>
              <p className="text-red-700">
                Service log for <strong>{recordToDelete?.asset?.name}</strong> ({recordToDelete?.maintenanceType}) will be permanently removed.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              onClick={() => setRecordToDelete(null)}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteRecord}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors flex items-center gap-2 cursor-pointer shadow-sm shadow-red-900/20 disabled:opacity-50"
            >
              {isDeleting && <Loader2 size={14} className="animate-spin" />}
              <span>{isDeleting ? "Deleting..." : "Yes, Delete Record"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Maintenance Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Device & Serial</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Sister Concern</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Service Type</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Scheduled Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Technician</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cost</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {maintenancePagination.paginatedItems.map((record) => {
                  const comp = record.sisterConcern || record.asset?.sisterConcern || defaultCompany;
                  return (
                    <tr key={record.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-700 group-hover:bg-amber-100 transition-colors shrink-0 border border-amber-100">
                            <Wrench size={18} />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{record.asset?.name || "Unknown Asset"}</p>
                            <p className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                              {record.asset?.serialNumber || "N/A"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-mainetti-50 text-mainetti-900 text-xs font-bold rounded-xl border border-mainetti-100 inline-flex items-center gap-1.5">
                          <Building2 size={12} className="text-mainetti-800 shrink-0" />
                          <span>{comp}</span>
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-gray-800">{record.maintenanceType}</span>
                        {record.notes && (
                          <p className="text-[11px] text-gray-400 line-clamp-1 max-w-xs">{record.notes}</p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1.5",
                          getStatusBadge(record.status)
                        )}>
                          {getStatusIcon(record.status)}
                          <span>{record.status}</span>
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                          <Calendar size={13} className="text-gray-400 shrink-0" />
                          <span>{formatDate(record.scheduledDate)}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                          <User size={13} className="text-gray-400 shrink-0" />
                          <span>{record.performedBy || "Internal Staff"}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-xs font-black text-gray-900">{formatCurrency(record.cost || 0)}</span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => {
                              setEditingMaintenance(record);
                              setIsModalOpen(true);
                            }}
                            title="Edit Service Record"
                            className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-all cursor-pointer"
                          >
                            <Edit size={16} />
                          </button>
                          <button 
                            onClick={() => setRecordToDelete(record)}
                            title="Delete Record"
                            className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-all cursor-pointer"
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

          {!loading && filteredMaintenance.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-medium space-y-2">
              <Wrench size={36} className="mx-auto text-gray-300" />
              <p className="text-sm font-bold text-gray-600">No maintenance records found</p>
              <p className="text-xs text-gray-400">
                {activeSisterConcern !== "All"
                  ? `No maintenance activities registered under "${activeSisterConcern}".`
                  : "All equipment are healthy. Click 'Schedule Service' to record a maintenance activity."}
              </p>
            </div>
          )}
        </div>
        <TablePagination
          totalItems={maintenancePagination.totalItems}
          pageSize={maintenancePagination.pageSize}
          currentPage={maintenancePagination.currentPage}
          onPageChange={maintenancePagination.setCurrentPage}
          onPageSizeChange={maintenancePagination.setPageSize}
          itemLabel="maintenance records"
        />
        </div>
      )}

      {/* Add / Edit Maintenance Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingMaintenance(null);
        }}
        maxWidth="2xl"
        title={editingMaintenance ? "Edit Maintenance Record" : "Schedule Hardware Service"}
        subtitle="Log repair orders and automatically keep hardware inventory status in sync"
      >
        <MaintenanceForm 
          initialData={editingMaintenance}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingMaintenance(null);
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingMaintenance(null);
          }}
        />
      </Modal>
    </div>
  );
}
