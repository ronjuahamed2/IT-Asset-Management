"use client";

import { useState, useEffect } from "react";
import { 
  Users, 
  Plus, 
  Search, 
  Mail,
  Building2,
  MoreVertical,
  Edit,
  Trash2,
  FileSpreadsheet
} from "lucide-react";
import Link from "next/link";
import Card from "@/components/Card";
import Modal from "@/components/Modal";
import EmployeeForm from "@/components/EmployeeForm";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";

interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  sisterConcern?: string;
  department: string;
  location?: string;
  status: string;
  joiningDate?: string;
  assets: any[];
}

import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function EmployeeList() {
  const { user } = useAuth();
  const { activeSisterConcern, setActiveSisterConcern } = useSettings();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "employees"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        assets: doc.data().assets || []
      } as any));
      setEmployees(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "employees");
      } catch {
        // Prevent fatal crash
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this employee?")) return;
    try {
      await deleteDoc(doc(db, "employees", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `employees/${id}`);
    }
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setIsModalOpen(true);
  };

  const filteredEmployees = employees.filter(e => {
    const q = search.toLowerCase();
    const matchesSearch = 
      e.name.toLowerCase().includes(q) || 
      e.email.toLowerCase().includes(q) ||
      e.employeeId.toLowerCase().includes(q) ||
      e.designation?.toLowerCase().includes(q) ||
      e.sisterConcern?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q);

    const matchesSisterConcern = 
      activeSisterConcern === "All" ||
      !e.sisterConcern ||
      e.sisterConcern === activeSisterConcern ||
      e.location?.toLowerCase().includes(activeSisterConcern.toLowerCase());

    return matchesSearch && matchesSisterConcern;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Employees Directory</h2>
          <p className="text-gray-500">Manage staff, departments, and hardware assignments.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/sheets"
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-semibold hover:bg-emerald-100 transition-all shadow-xs"
            title="Export or sync staff list with Google Sheets"
          >
            <FileSpreadsheet size={18} />
            <span>Google Sheets</span>
          </Link>
          <button 
            onClick={() => {
              setEditingEmployee(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-mainetti-800 text-white rounded-xl font-semibold hover:bg-mainetti-900 transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <Plus size={20} />
            <span>Add Employee</span>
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEmployee(null);
        }}
        title={editingEmployee ? "Edit Employee" : "Add New Employee"}
      >
        <EmployeeForm 
          initialData={editingEmployee}
          employeeId={editingEmployee?.id}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingEmployee(null);
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingEmployee(null);
          }}
        />
      </Modal>

      <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <Search className="text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search by name, email, ID, company, or designation..."
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Employee List Table */}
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
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Employee Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">ID & Designation</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Department</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Assets</th>
                  <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-mainetti-50 text-mainetti-800 rounded-xl flex items-center justify-center font-bold text-sm group-hover:bg-mainetti-100 transition-colors">
                          {employee.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{employee.name}</p>
                          <div className="flex items-center gap-1 text-[10px] text-gray-400 font-medium">
                            <Mail size={10} />
                            <span>{employee.email}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-gray-900">{employee.employeeId}</span>
                          {employee.sisterConcern && (
                            <span className="px-1.5 py-0.5 bg-gray-100 text-mainetti-900 text-[9px] font-bold rounded-md border border-gray-200">
                              {employee.sisterConcern}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 font-medium">{employee.designation || "N/A"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                        <Building2 size={14} className="text-gray-400" />
                        <span>{employee.department}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                        employee.status === "Active" ? "bg-green-50 text-green-600" : 
                        employee.status === "On Leave" ? "bg-orange-50 text-orange-600" : 
                        "bg-gray-50 text-gray-400"
                      )}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                        <Users size={14} className="text-gray-400" />
                        <span>{employee.assets.length} Assets</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => handleEdit(employee)}
                          className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(employee.id)}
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
          {!loading && filteredEmployees.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-medium">
              No employees found matching your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
