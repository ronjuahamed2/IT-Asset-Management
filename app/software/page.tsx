"use client";

import { useState, useEffect } from "react";
import { 
  FileText, 
  Plus, 
  Search, 
  Calendar,
  CreditCard,
  CheckCircle,
  AlertCircle,
  MoreVertical,
  Edit,
  Trash2
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import LicenseForm from "@/components/LicenseForm";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";

interface License {
  id: string;
  name: string;
  licenseKey: string;
  expiryDate: string;
  complianceStatus: string;
  cost: number;
  installations: number;
  maxInstallations: number;
}

import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function SoftwareLicenses() {
  const { formatCurrency, formatDate } = useSettings();
  const { user } = useAuth();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLicense, setEditingLicense] = useState<License | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "licenses"), orderBy("updatedAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setLicenses(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "licenses");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this license?")) return;
    try {
      await deleteDoc(doc(db, "licenses", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `licenses/${id}`);
    }
  };

  const handleEdit = (license: License) => {
    setEditingLicense(license);
    setIsModalOpen(true);
  };

  const filteredLicenses = licenses.filter(l => 
    l.name.toLowerCase().includes(search.toLowerCase()) || 
    l.licenseKey.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Software Licenses</h2>
          <p className="text-gray-500">Manage subscriptions and compliance.</p>
        </div>
        <button 
          onClick={() => {
            setEditingLicense(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-mainetti-800 text-white rounded-xl font-semibold hover:bg-mainetti-900 transition-all shadow-sm active:scale-95 cursor-pointer"
        >
          <Plus size={20} />
          Add License
        </button>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingLicense(null);
        }}
        title={editingLicense ? "Edit License" : "Add New License"}
      >
        <LicenseForm 
          initialData={editingLicense}
          licenseId={editingLicense?.id}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingLicense(null);
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingLicense(null);
          }}
        />
      </Modal>

      <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <Search className="text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search by name or license key..."
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* License List Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Software Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Compliance</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Usage</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cost</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Expiry Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredLicenses.map((license) => (
                  <tr key={license.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600 group-hover:bg-purple-100 transition-colors">
                          <FileText size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{license.name}</p>
                          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">{license.licenseKey}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={license.complianceStatus === 'Compliant' ? 'success' : 'warning'}>
                        {license.complianceStatus}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 w-32">
                        <div className="flex items-center justify-between text-[10px] font-bold text-gray-500">
                          <span>{Math.round((license.installations / license.maxInstallations) * 100)}%</span>
                          <span>{license.installations}/{license.maxInstallations}</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-500 ${license.installations / license.maxInstallations > 0.9 ? 'bg-red-500' : 'bg-mainetti-800'}`}
                            style={{ width: `${(license.installations / license.maxInstallations) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm font-bold text-gray-900">
                        <CreditCard size={14} className="text-gray-400" />
                        <span>{formatCurrency(license.cost)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm font-bold text-gray-900">
                        <Calendar size={14} className="text-gray-400" />
                        <span>{formatDate(license.expiryDate)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => handleEdit(license)}
                          className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(license.id)}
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
          {!loading && filteredLicenses.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-medium">
              No licenses found matching your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
