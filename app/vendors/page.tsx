"use client";

import { useState, useEffect } from "react";
import { 
  Building2, 
  Plus, 
  Search, 
  Mail,
  Phone,
  Globe,
  MapPin,
  MoreVertical,
  Edit,
  Trash2,
  Package,
  User
} from "lucide-react";
import Card from "@/components/Card";
import Modal from "@/components/Modal";
import VendorForm from "@/components/VendorForm";
import { useAuth } from "@/context/AuthContext";

interface Vendor {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  _count: { assets: number };
}

import { collection, onSnapshot, query, orderBy, deleteDoc, doc, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function VendorsPage() {
  const { user } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const qVendors = query(collection(db, "vendors"), orderBy("name", "asc"));
    const unsubscribeVendors = onSnapshot(qVendors, async (snapshot) => {
      const vendorData = await Promise.all(snapshot.docs.map(async (vendorDoc) => {
        const vendor = { id: vendorDoc.id, ...vendorDoc.data() } as any;
        
        // Fetch asset count for this vendor
        const assetsQuery = query(collection(db, "assets"), where("vendorId", "==", vendorDoc.id));
        const assetsSnapshot = await getDocs(assetsQuery);
        
        return {
          ...vendor,
          _count: { assets: assetsSnapshot.size }
        };
      }));
      
      setVendors(vendorData);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "vendors");
      setLoading(false);
    });

    return () => unsubscribeVendors();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this vendor?")) return;
    try {
      await deleteDoc(doc(db, "vendors", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `vendors/${id}`);
    }
  };

  const filteredVendors = vendors.filter(v => 
    v.name.toLowerCase().includes(search.toLowerCase()) || 
    v.contactName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Vendors</h1>
          <p className="text-gray-500 font-bold tracking-tight mt-1">Manage your asset suppliers and service providers.</p>
        </div>
        <button 
          onClick={() => {
            setEditingVendor(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-8 py-4 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 active:scale-95 cursor-pointer"
        >
          <Plus size={20} />
          Add Vendor
        </button>
      </div>

      <div className="flex items-center gap-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
        <Search className="text-gray-400" size={22} />
        <input
          type="text"
          placeholder="Search by vendor name or contact person..."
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
          {filteredVendors.map((vendor, index) => (
            <div
              key={vendor.id}
            >
              <Card className="p-8 border-none shadow-sm bg-white rounded-[40px] hover:shadow-xl hover:shadow-mainetti-950/5 transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-all">
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => {
                        setEditingVendor(vendor);
                        setIsModalOpen(true);
                      }}
                      className="p-2 bg-mainetti-50 text-mainetti-800 rounded-xl hover:bg-mainetti-100 transition-colors cursor-pointer"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(vendor.id)}
                      className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-8">
                  <div className="w-16 h-16 bg-gray-50 rounded-[24px] flex items-center justify-center text-gray-400 group-hover:bg-mainetti-50 group-hover:text-mainetti-800 transition-colors">
                    <Building2 size={32} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-gray-900 tracking-tight">{vendor.name}</h3>
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-400 mt-1">
                      <User size={14} />
                      <span>{vendor.contactName || "No contact person"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3 text-sm font-bold text-gray-600">
                    <Mail size={16} className="text-gray-300" />
                    <span className="truncate">{vendor.email || "No email"}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-bold text-gray-600">
                    <Phone size={16} className="text-gray-300" />
                    <span>{vendor.phone || "No phone"}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-bold text-gray-600">
                    <Globe size={16} className="text-gray-300" />
                    <span className="truncate">{vendor.website || "No website"}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                  <div className="flex items-center gap-2 px-4 py-2 bg-mainetti-50 text-mainetti-800 rounded-xl text-[10px] font-black uppercase tracking-widest">
                    <Package size={14} />
                    <span>{vendor._count.assets} Assets</span>
                  </div>
                  <div className="text-[10px] font-black text-gray-300 uppercase tracking-widest">
                    ID: {vendor.id.slice(0, 8)}
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredVendors.length === 0 && (
        <div className="py-32 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-[32px] flex items-center justify-center text-gray-300 mx-auto mb-6">
            <Building2 size={40} />
          </div>
          <h3 className="text-xl font-black text-gray-900 tracking-tight">No vendors found</h3>
          <p className="text-gray-400 font-bold mt-2">Add your first supplier to start managing your supply chain.</p>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingVendor ? "Edit Vendor" : "Add New Vendor"}
      >
        <VendorForm 
          initialData={editingVendor}
          onSuccess={() => {
            setIsModalOpen(false);
          }}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
