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
  MoreVertical,
  Edit,
  Trash2,
  Banknote,
  User,
  Package
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import MaintenanceForm from "@/components/MaintenanceForm";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
}

interface Maintenance {
  id: string;
  assetId: string;
  asset: Asset;
  maintenanceType: string;
  status: string;
  scheduledDate: string;
  completedDate: string | null;
  cost: number;
  notes: string | null;
  performedBy: string | null;
}

import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function MaintenancePage() {
  const { formatCurrency, formatDate } = useSettings();
  const { user } = useAuth();
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null);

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

    const qAssets = query(collection(db, "assets"), orderBy("name", "asc"));
    const unsubscribeAssets = onSnapshot(qAssets, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setAssets(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "assets");
    });

    return () => {
      unsubscribeMaintenance();
      unsubscribeAssets();
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this record?")) return;
    try {
      await deleteDoc(doc(db, "maintenance", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `maintenance/${id}`);
    }
  };

  const filteredMaintenance = maintenance.filter(m => 
    m.asset.name.toLowerCase().includes(search.toLowerCase()) || 
    m.maintenanceType.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Completed": return <CheckCircle2 size={14} className="text-green-500" />;
      case "Scheduled": return <Calendar size={14} className="text-blue-500" />;
      case "In Progress": return <Clock size={14} className="text-orange-500" />;
      case "Cancelled": return <AlertTriangle size={14} className="text-gray-500" />;
      default: return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed": return "success";
      case "Scheduled": return "info";
      case "In Progress": return "warning";
      case "Cancelled": return "neutral";
      default: return "neutral";
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Maintenance</h1>
          <p className="text-gray-500 font-bold tracking-tight mt-1">Track asset service history and scheduled maintenance.</p>
        </div>
        <button 
          onClick={() => {
            setEditingMaintenance(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-8 py-4 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 active:scale-95 cursor-pointer"
        >
          <Plus size={20} />
          Schedule Service
        </button>
      </div>

      <div className="flex items-center gap-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
        <Search className="text-gray-400" size={22} />
        <input
          type="text"
          placeholder="Search by asset name or service type..."
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-bold placeholder:text-gray-300"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-gray-100 rounded-[40px] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredMaintenance.map((item, index) => (
            <div
              key={item.id}
            >
              <Card className="p-8 border-none shadow-sm bg-white rounded-[40px] hover:shadow-xl hover:shadow-mainetti-950/5 transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-all">
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => {
                        setEditingMaintenance(item);
                        setIsModalOpen(true);
                      }}
                      className="p-2 bg-mainetti-50 text-mainetti-800 rounded-xl hover:bg-mainetti-100 transition-colors cursor-pointer"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(item.id)}
                      className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-mainetti-50 group-hover:text-mainetti-800 transition-colors">
                    <Wrench size={28} />
                  </div>
                  <div>
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{item.maintenanceType}</p>
                    <h3 className="text-lg font-black text-gray-900 tracking-tight mt-0.5">{item.asset.name}</h3>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                      <Calendar size={14} />
                      <span>Scheduled</span>
                    </div>
                    <span className="text-xs font-black text-gray-900">{formatDate(item.scheduledDate)}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                      <Banknote size={14} />
                      <span>Est. Cost</span>
                    </div>
                    <span className="text-xs font-black text-gray-900">{formatCurrency(item.cost)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(item.status)}
                    <span className="text-xs font-black text-gray-900 uppercase tracking-widest">{item.status}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                    <User size={14} />
                    <span>{item.performedBy || "TBD"}</span>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredMaintenance.length === 0 && (
        <div className="py-32 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-[32px] flex items-center justify-center text-gray-300 mx-auto mb-6">
            <Wrench size={40} />
          </div>
          <h3 className="text-xl font-black text-gray-900 tracking-tight">No maintenance records</h3>
          <p className="text-gray-400 font-bold mt-2">Schedule your first asset service to get started.</p>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMaintenance ? "Edit Record" : "Schedule Service"}
      >
        <div className="space-y-6">
          {!editingMaintenance && (
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Asset</label>
              <div className="relative">
                <Package className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <select 
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
                  onChange={(e) => setEditingMaintenance({ ...(editingMaintenance || {}), assetId: e.target.value } as any)}
                >
                  <option value="">Choose an asset...</option>
                  {assets.map(asset => (
                    <option key={asset.id} value={asset.id}>{asset.name} ({asset.serialNumber})</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <MaintenanceForm 
            assetId={editingMaintenance?.assetId}
            initialData={editingMaintenance}
            onSuccess={() => {
              setIsModalOpen(false);
            }}
            onCancel={() => setIsModalOpen(false)}
          />
        </div>
      </Modal>
    </div>
  );
}
