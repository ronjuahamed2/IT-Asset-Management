"use client";

import { useState, useEffect } from "react";
import { 
  UserPlus, 
  Search, 
  Shield, 
  Mail, 
  Pencil, 
  Trash2,
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  User as UserIcon,
  Key,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Lock,
  AlertTriangle,
  Loader2,
  ShieldAlert
} from "lucide-react";
import Modal from "@/components/Modal";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface UserItem {
  id: string;
  name: string;
  username?: string;
  email: string;
  password?: string;
  role: string;
  permissions: string;
  status: string;
  twoFactorEnabled?: boolean;
  createdAt: any;
}

export default function UserManagement() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    role: "User",
    status: "Active",
    permissions: [] as string[],
  });

  const parsePermissions = (raw: any): string[] => {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return raw.trim() ? [raw.trim()] : [];
      }
    }
    return [];
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "users"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        permissions: JSON.stringify(parsePermissions(d.data().permissions))
      } as any));
      setUsers(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "users");
      } catch {
        // Prevent fatal crash
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const generateRandomPassword = () => {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let rand = "";
    for (let i = 0; i < 4; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const generated = `Mainetti@${rand}`;
    setFormData(prev => ({ ...prev, password: generated }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const cleanUsername = (formData.username || formData.email.split("@")[0] || "user").toLowerCase().trim();
      const userData: Record<string, any> = {
        name: formData.name.trim(),
        username: cleanUsername,
        email: formData.email.toLowerCase().trim(),
        role: formData.role,
        status: formData.status,
        permissions: JSON.stringify(formData.permissions),
        updatedAt: serverTimestamp(),
      };

      if (formData.password.trim()) {
        userData.password = formData.password.trim();
      } else if (!editingUser) {
        userData.password = "admin123456";
      }

      if (editingUser) {
        await updateDoc(doc(db, "users", editingUser.id), userData);
      } else {
        await addDoc(collection(db, "users"), {
          ...userData,
          createdAt: serverTimestamp(),
        });
      }

      setIsModalOpen(false);
      setEditingUser(null);
      setFormData({ name: "", username: "", email: "", password: "", role: "User", status: "Active", permissions: [] });
    } catch (error: any) {
      try {
        handleFirestoreError(error, editingUser ? OperationType.UPDATE : OperationType.CREATE, editingUser ? `users/${editingUser.id}` : "users");
      } catch {
        // Prevent fatal crash
      }
    }
  };

  const [userToDelete, setUserToDelete] = useState<UserItem | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [deleteUserWarning, setDeleteUserWarning] = useState<string | null>(null);

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingUser(true);
    try {
      await deleteDoc(doc(db, "users", userToDelete.id));
      setUserToDelete(null);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `users/${userToDelete.id}`);
      } catch {}
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleDelete = (id: string, userItem: UserItem) => {
    if (userItem.username === "admin" || userItem.email === "ronjuahamed24@gmail.com") {
      setDeleteUserWarning("Super Admin account (admin) is protected and cannot be deleted.");
      setTimeout(() => setDeleteUserWarning(null), 4000);
      return;
    }
    setUserToDelete(userItem);
  };

  const handleEdit = (userItem: UserItem) => {
    setEditingUser(userItem);
    setFormData({
      name: userItem.name,
      username: userItem.username || userItem.email?.split("@")[0] || "",
      email: userItem.email,
      password: userItem.password || "",
      role: userItem.role,
      status: userItem.status,
      permissions: parsePermissions(userItem.permissions),
    });
    setIsModalOpen(true);
  };

  const copyCredentials = (userItem: UserItem) => {
    const brandName = settings.companyName || "Mainetti IT";
    const text = `${brandName} Portal Login:\nUsername: ${userItem.username || userItem.email}\nPassword: ${userItem.password || "admin123456"}\nURL: ${window.location.origin}`;
    navigator.clipboard.writeText(text);
    setCopiedId(userItem.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const togglePasswordVisibility = (userId: string) => {
    setShowPasswordMap(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const permissionOptions = [
    "Manage Assets",
    "Manage Software",
    "Manage Employees",
    "View Reports",
    "Manage Users",
    "System Settings"
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            placeholder="Search by name, username, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-xs font-semibold focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all shadow-xs"
          />
        </div>
        <button 
          onClick={() => {
            setEditingUser(null);
            setFormData({ name: "", username: "", email: "", password: "", role: "User", status: "Active", permissions: ["Manage Assets", "View Reports"] });
            generateRandomPassword();
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-mainetti-800 text-white rounded-2xl font-bold text-xs uppercase tracking-wider hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 active:scale-95 cursor-pointer"
        >
          <UserPlus size={16} />
          <span>Add User Account</span>
        </button>
      </div>

      {/* User List Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100">
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">User Details</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">Username</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">Password</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">2FA</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-gray-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((item) => {
                  const isVisible = showPasswordMap[item.id];
                  const isCopied = copiedId === item.id;
                  const isSuperAdmin = item.username === "admin" || item.email === "ronjuahamed24@gmail.com";

                  return (
                    <tr key={item.id} className="hover:bg-gray-50/60 transition-colors group">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-mainetti-50 text-mainetti-800 rounded-xl flex items-center justify-center font-black text-xs shrink-0">
                            {item.name ? item.name.charAt(0).toUpperCase() : "U"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate flex items-center gap-1.5">
                              <span>{item.name}</span>
                              {isSuperAdmin && (
                                <span className="text-[9px] bg-rose-100 text-rose-800 font-black px-1.5 py-0.2 rounded uppercase">
                                  Primary Admin
                                </span>
                              )}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-gray-400">
                              <Mail size={11} />
                              <span className="truncate">{item.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="font-mono text-gray-800 font-bold bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200 text-[11px]">
                          {item.username || item.email?.split("@")[0] || "user"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-gray-700 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200">
                            {isVisible ? (item.password || "admin123456") : "••••••••"}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(item.id)}
                            className="p-1 text-gray-400 hover:text-gray-700 rounded-md transition-colors"
                            title={isVisible ? "Hide Password" : "Show Password"}
                          >
                            {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.role === 'Admin' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                          item.role === 'Manager' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          <Shield size={11} />
                          {item.role}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.twoFactorEnabled
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-gray-100 text-gray-500"
                        }`}>
                          {item.twoFactorEnabled ? "Active" : "Off"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.status === 'Active' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button 
                            type="button"
                            onClick={() => copyCredentials(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-gray-50 hover:bg-mainetti-50 border border-gray-200 hover:border-mainetti-200 text-gray-700 hover:text-mainetti-800 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                            title="Copy Login Credentials to Clipboard"
                          >
                            {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                            <span>{isCopied ? "Copied!" : "Share"}</span>
                          </button>

                          <button 
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="p-1.5 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit User"
                          >
                            <Pencil size={15} />
                          </button>

                          {!isSuperAdmin && (
                            <button 
                              type="button"
                              onClick={() => handleDelete(item.id, item)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit User Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? "Edit User Account" : "Create New User Account"}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Full Name</label>
              <input 
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
                placeholder="e.g. John Doe"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Username (For Login)</label>
              <input 
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
                placeholder="e.g. jdoe or it_support"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Corporate Email</label>
              <input 
                type="email"
                required
                value={formData.email}
                onChange={(e) => {
                  const em = e.target.value;
                  setFormData(prev => ({ 
                    ...prev, 
                    email: em,
                    username: prev.username ? prev.username : em.split("@")[0].toLowerCase() 
                  }));
                }}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
                placeholder="john@mainetti.com"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={generateRandomPassword}
                  className="text-[10px] font-bold text-mainetti-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles size={11} />
                  <span>Generate</span>
                </button>
              </div>
              <input 
                type="text"
                required={!editingUser}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
                placeholder={editingUser ? "Leave blank to keep existing password" : "Enter password"}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Role</label>
              <select 
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              >
                <option value="Admin">Admin (Full Control)</option>
                <option value="Manager">Manager (Supervisory)</option>
                <option value="User">User (Standard Access)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Account Status</label>
              <select 
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              >
                <option value="Active">Active (Can Log In)</option>
                <option value="Inactive">Inactive (Login Blocked)</option>
              </select>
            </div>
          </div>

          {editingUser?.twoFactorEnabled && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-amber-950">Two-Factor Authentication (2FA) is Active</p>
                <p className="text-[11px] text-amber-800">Reset if user lost their Authenticator device.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await updateDoc(doc(db, "users", editingUser.id), {
                    twoFactorEnabled: false,
                    twoFactorSecret: "",
                    twoFactorBackupCodes: [],
                    updatedAt: serverTimestamp(),
                  });
                  setEditingUser({ ...editingUser, twoFactorEnabled: false });
                }}
                className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
              >
                Reset 2FA
              </button>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Allowed Permissions</label>
            <div className="grid grid-cols-2 gap-2">
              {permissionOptions.map(permission => (
                <label key={permission} className="flex items-center gap-2.5 p-2.5 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 text-xs font-bold text-gray-700 transition-colors">
                  <input 
                    type="checkbox"
                    checked={formData.permissions.includes(permission)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({ ...formData, permissions: [...formData.permissions, permission] });
                      } else {
                        setFormData({ ...formData, permissions: formData.permissions.filter(p => p !== permission) });
                      }
                    }}
                    className="w-4 h-4 text-mainetti-800 rounded focus:ring-mainetti-800"
                  />
                  <span>{permission}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 flex gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/20 cursor-pointer"
            >
              {editingUser ? "Save Changes" : "Create Account"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete User Confirmation Modal (Safe in Iframe) */}
      <Modal
        isOpen={!!userToDelete}
        onClose={() => !isDeletingUser && setUserToDelete(null)}
        title="Delete User Account"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 text-red-800 rounded-2xl flex items-start gap-3 border border-red-100">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div className="text-xs space-y-1">
              <p className="font-bold">Are you sure you want to delete this user?</p>
              <p className="text-red-700">
                User <strong>{userToDelete?.name}</strong> (Username: {userToDelete?.username || userToDelete?.email}) will lose access to the system.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              onClick={() => setUserToDelete(null)}
              disabled={isDeletingUser}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteUser}
              disabled={isDeletingUser}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors flex items-center gap-2 cursor-pointer shadow-sm shadow-red-900/20 disabled:opacity-50"
            >
              {isDeletingUser && <Loader2 size={14} className="animate-spin" />}
              <span>{isDeletingUser ? "Deleting..." : "Yes, Delete User"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Protected Super Admin Notice */}
      {deleteUserWarning && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-rose-900 text-white rounded-2xl shadow-2xl border border-rose-700 flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-bottom-2">
          <ShieldAlert size={18} className="text-rose-300 shrink-0" />
          <span>{deleteUserWarning}</span>
        </div>
      )}
    </div>
  );
}
