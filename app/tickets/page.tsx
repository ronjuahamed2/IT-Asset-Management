"use client";

import { useState, useEffect } from "react";
import { 
  Ticket, 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle,
  MessageSquare, 
  UserCheck, 
  Monitor, 
  Send, 
  X, 
  ChevronRight, 
  Trash2, 
  Edit, 
  Tag, 
  FileText,
  ShieldAlert,
  Loader2,
  RefreshCw,
  User,
  Check,
  Building,
  Sparkles
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp, 
  getDocs 
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface TicketItem {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: "Hardware" | "Software" | "Network" | "Access" | "Maintenance" | "General";
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "Open" | "In Progress" | "On Hold" | "Resolved" | "Closed";
  requesterName: string;
  requesterEmail?: string;
  assignedTo?: string;
  assetId?: string;
  assetName?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

interface TicketComment {
  id: string;
  authorName: string;
  authorEmail?: string;
  message: string;
  isInternal: boolean;
  createdAt: string;
}

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  department?: string;
}

export default function TicketingSystemPage() {
  const { formatDate } = useSettings();
  const { user, isAdmin } = useAuth();
  
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [selectedPriority, setSelectedPriority] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  
  // Active Ticket Details Modal State
  const [activeTicket, setActiveTicket] = useState<TicketItem | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  
  // Resolution Dialog State
  const [resolutionInput, setResolutionInput] = useState("");
  const [showResolutionBox, setShowResolutionBox] = useState(false);

  // New Ticket Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [newTicketForm, setNewTicketForm] = useState({
    title: "",
    description: "",
    category: "Hardware" as TicketItem["category"],
    priority: "Medium" as TicketItem["priority"],
    requesterName: user?.displayName || "",
    requesterEmail: user?.email || "",
    assignedTo: "",
    assetId: "",
  });

  // Realtime subscription to tickets, assets, employees
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const qTickets = query(collection(db, "tickets"), orderBy("createdAt", "desc"));
    const unsubscribeTickets = onSnapshot(qTickets, (snapshot) => {
      const data = snapshot.docs.map(docSnap => {
        const tData = docSnap.data();
        return {
          id: docSnap.id,
          ...tData,
          createdAt: tData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          updatedAt: tData.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        } as TicketItem;
      });
      setTickets(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "tickets");
      setLoading(false);
    });

    const qAssets = query(collection(db, "assets"), orderBy("name", "asc"));
    const unsubscribeAssets = onSnapshot(qAssets, (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Asset));
      setAssets(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "assets");
    });

    const qEmployees = query(collection(db, "employees"), orderBy("name", "asc"));
    const unsubscribeEmployees = onSnapshot(qEmployees, (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Employee));
      setEmployees(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "employees");
    });

    return () => {
      unsubscribeTickets();
      unsubscribeAssets();
      unsubscribeEmployees();
    };
  }, [user]);

  // Realtime comments subscription when activeTicket changes
  useEffect(() => {
    if (!activeTicket || !user) return;

    setLoadingComments(true);
    const commentsRef = collection(db, "tickets", activeTicket.id, "comments");
    const qComments = query(commentsRef, orderBy("createdAt", "asc"));

    const unsubscribeComments = onSnapshot(qComments, (snapshot) => {
      const commentData = snapshot.docs.map(docSnap => {
        const cData = docSnap.data();
        return {
          id: docSnap.id,
          ...cData,
          createdAt: cData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
        } as TicketComment;
      });
      setComments(commentData);
      setLoadingComments(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `tickets/${activeTicket.id}/comments`);
      setLoadingComments(false);
    });

    return () => unsubscribeComments();
  }, [activeTicket, user]);

  // Helper to generate next ticket number
  const generateTicketNumber = () => {
    const nextNum = tickets.length + 1001;
    return `TICK-${nextNum}`;
  };

  // Handle create ticket submission
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketForm.title.trim() || !newTicketForm.description.trim()) return;

    setSubmittingTicket(true);
    try {
      const selectedAsset = assets.find(a => a.id === newTicketForm.assetId);
      const ticketNum = generateTicketNumber();

      const ticketPayload = {
        ticketNumber: ticketNum,
        title: newTicketForm.title.trim(),
        description: newTicketForm.description.trim(),
        category: newTicketForm.category,
        priority: newTicketForm.priority,
        status: "Open",
        requesterName: newTicketForm.requesterName.trim() || user?.displayName || "Anonymous User",
        requesterEmail: newTicketForm.requesterEmail.trim() || user?.email || "",
        assignedTo: newTicketForm.assignedTo || "Unassigned",
        assetId: newTicketForm.assetId || "",
        assetName: selectedAsset ? selectedAsset.name : "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "tickets"), ticketPayload);

      // Add an initial comment logging creation
      await addDoc(collection(db, "tickets", docRef.id, "comments"), {
        authorName: "System Automation",
        authorEmail: "system@internal",
        message: `Ticket ${ticketNum} opened by ${ticketPayload.requesterName}. Priority set to ${ticketPayload.priority}.`,
        isInternal: true,
        createdAt: serverTimestamp(),
      });

      setIsCreateModalOpen(false);
      setNewTicketForm({
        title: "",
        description: "",
        category: "Hardware",
        priority: "Medium",
        requesterName: user?.displayName || "",
        requesterEmail: user?.email || "",
        assignedTo: "",
        assetId: "",
      });
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, "tickets");
    } finally {
      setSubmittingTicket(false);
    }
  };

  // Handle status update
  const handleStatusChange = async (ticketId: string, newStatus: TicketItem["status"], resolutionText?: string) => {
    try {
      const updateData: any = {
        status: newStatus,
        updatedAt: serverTimestamp(),
      };
      if (resolutionText) {
        updateData.resolutionNotes = resolutionText;
      }

      await updateDoc(doc(db, "tickets", ticketId), updateData);

      // Add system update log comment
      await addDoc(collection(db, "tickets", ticketId, "comments"), {
        authorName: user?.displayName || "Support Staff",
        authorEmail: user?.email || "",
        message: `Ticket status updated to "${newStatus}"${resolutionText ? `: ${resolutionText}` : "."}`,
        isInternal: false,
        createdAt: serverTimestamp(),
      });

      if (activeTicket && activeTicket.id === ticketId) {
        setActiveTicket(prev => prev ? { ...prev, status: newStatus, resolutionNotes: resolutionText || prev.resolutionNotes } : null);
      }
      setShowResolutionBox(false);
      setResolutionInput("");
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `tickets/${ticketId}`);
    }
  };

  // Handle priority update
  const handlePriorityChange = async (ticketId: string, newPriority: TicketItem["priority"]) => {
    try {
      await updateDoc(doc(db, "tickets", ticketId), {
        priority: newPriority,
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, "tickets", ticketId, "comments"), {
        authorName: user?.displayName || "Support Staff",
        authorEmail: user?.email || "",
        message: `Priority updated to ${newPriority}.`,
        isInternal: true,
        createdAt: serverTimestamp(),
      });

      if (activeTicket && activeTicket.id === ticketId) {
        setActiveTicket(prev => prev ? { ...prev, priority: newPriority } : null);
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `tickets/${ticketId}`);
    }
  };

  // Handle assignee change
  const handleAssigneeChange = async (ticketId: string, assignee: string) => {
    try {
      await updateDoc(doc(db, "tickets", ticketId), {
        assignedTo: assignee,
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, "tickets", ticketId, "comments"), {
        authorName: user?.displayName || "Support Staff",
        authorEmail: user?.email || "",
        message: `Ticket assigned to ${assignee || "Unassigned"}.`,
        isInternal: true,
        createdAt: serverTimestamp(),
      });

      if (activeTicket && activeTicket.id === ticketId) {
        setActiveTicket(prev => prev ? { ...prev, assignedTo: assignee } : null);
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `tickets/${ticketId}`);
    }
  };

  // Handle post comment
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !newComment.trim()) return;

    setSubmittingComment(true);
    try {
      await addDoc(collection(db, "tickets", activeTicket.id, "comments"), {
        authorName: user?.displayName || "IT Representative",
        authorEmail: user?.email || "",
        message: newComment.trim(),
        isInternal: isInternalComment,
        createdAt: serverTimestamp(),
      });

      // Update ticket updatedAt
      await updateDoc(doc(db, "tickets", activeTicket.id), {
        updatedAt: serverTimestamp()
      });

      setNewComment("");
      setIsInternalComment(false);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, `tickets/${activeTicket.id}/comments`);
    } finally {
      setSubmittingComment(false);
    }
  };

  // Handle Delete Ticket
  const handleDeleteTicket = async (ticketId: string) => {
    if (!confirm("Are you sure you want to permanently delete this ticket?")) return;
    try {
      await deleteDoc(doc(db, "tickets", ticketId));
      if (activeTicket?.id === ticketId) {
        setActiveTicket(null);
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `tickets/${ticketId}`);
    }
  };

  // Filter tickets
  const filteredTickets = tickets.filter(t => {
    const matchesSearch = 
      t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.requesterName.toLowerCase().includes(search.toLowerCase()) ||
      (t.assetName && t.assetName.toLowerCase().includes(search.toLowerCase())) ||
      t.description.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = selectedStatus === "All" || t.status === selectedStatus;
    const matchesPriority = selectedPriority === "All" || t.priority === selectedPriority;
    const matchesCategory = selectedCategory === "All" || t.category === selectedCategory;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  // Calculate statistics
  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === "Open").length,
    inProgress: tickets.filter(t => t.status === "In Progress").length,
    resolved: tickets.filter(t => t.status === "Resolved" || t.status === "Closed").length,
    urgent: tickets.filter(t => t.priority === "Urgent" && t.status !== "Closed" && t.status !== "Resolved").length,
  };

  // Badge helper styles
  const getPriorityBadgeStyle = (priority: TicketItem["priority"]) => {
    switch (priority) {
      case "Urgent": return "bg-red-50 text-red-700 border-red-200";
      case "High": return "bg-amber-50 text-amber-700 border-amber-200";
      case "Medium": return "bg-mainetti-50 text-mainetti-800 border-mainetti-200";
      case "Low": return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getStatusBadgeVariant = (status: TicketItem["status"]): 'success' | 'warning' | 'danger' | 'info' => {
    switch (status) {
      case "Open": return "warning";
      case "In Progress": return "info";
      case "On Hold": return "danger";
      case "Resolved": return "success";
      case "Closed": return "info";
      default: return "info";
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-gradient-to-r from-[#450719] via-[#70132E] to-[#851435] p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-8">
          <Ticket size={240} />
        </div>
        
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/20 rounded-full text-xs font-semibold text-rose-100 backdrop-blur-md">
            <Sparkles size={14} /> Mainetti IT Service Desk & Support Center
          </div>
          <h1 className="text-3xl font-black tracking-tight">Mainetti IT Ticketing System</h1>
          <p className="text-rose-100/90 text-sm max-w-xl font-medium">
            Manage, assign, and resolve IT service requests, technical incidents, and equipment tickets for Mainetti staff.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="px-6 py-3.5 bg-white hover:bg-rose-50 text-mainetti-900 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-mainetti-950/25 flex items-center gap-2.5 transform active:scale-95 cursor-pointer"
          >
            <Plus size={18} /> New Ticket
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-5 border-none shadow-sm bg-white rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-mainetti-50 text-mainetti-800 rounded-xl">
            <Ticket size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Tickets</p>
            <p className="text-2xl font-black text-gray-900">{stats.total}</p>
          </div>
        </Card>

        <Card className="p-5 border-none shadow-sm bg-white rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Open</p>
            <p className="text-2xl font-black text-amber-600">{stats.open}</p>
          </div>
        </Card>

        <Card className="p-5 border-none shadow-sm bg-white rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <RefreshCw size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">In Progress</p>
            <p className="text-2xl font-black text-sky-600">{stats.inProgress}</p>
          </div>
        </Card>

        <Card className="p-5 border-none shadow-sm bg-white rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Resolved</p>
            <p className="text-2xl font-black text-emerald-600">{stats.resolved}</p>
          </div>
        </Card>

        <Card className="p-5 border-none shadow-sm bg-white rounded-2xl flex items-center gap-4 col-span-2 md:col-span-1">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <ShieldAlert size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Urgent Action</p>
            <p className="text-2xl font-black text-red-600">{stats.urgent}</p>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-6 border-none shadow-sm bg-white rounded-3xl space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search ticket #, title, requester or asset..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-transparent rounded-2xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-mainetti-200 focus:border-mainetti-400 outline-none transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Status Select */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>

            {/* Priority Select */}
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
            >
              <option value="All">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Category Select */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
            >
              <option value="All">All Categories</option>
              <option value="Hardware">Hardware</option>
              <option value="Software">Software</option>
              <option value="Network">Network</option>
              <option value="Access">Access</option>
              <option value="Maintenance">Maintenance</option>
              <option value="General">General</option>
            </select>

            {(selectedStatus !== "All" || selectedPriority !== "All" || selectedCategory !== "All" || search) && (
              <button
                onClick={() => {
                  setSearch("");
                  setSelectedStatus("All");
                  setSelectedPriority("All");
                  setSelectedCategory("All");
                }}
                className="px-3 py-2 text-xs font-bold text-mainetti-800 hover:text-mainetti-950 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Tickets List */}
      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 size={36} className="animate-spin mb-3 text-mainetti-800" />
            <p className="text-sm font-semibold">Loading ticketing system queue...</p>
          </div>
        ) : filteredTickets.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {filteredTickets.map((ticket) => (
              <div 
                key={ticket.id}
                onClick={() => setActiveTicket(ticket)}
                className="p-6 hover:bg-mainetti-50/20 transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black tracking-wider text-mainetti-800 bg-mainetti-50 px-2.5 py-1 rounded-lg border border-mainetti-200">
                      {ticket.ticketNumber}
                    </span>

                    <span className={cn("text-[11px] font-bold px-2.5 py-0.5 rounded-full border", getPriorityBadgeStyle(ticket.priority))}>
                      {ticket.priority} Priority
                    </span>

                    <Badge variant={getStatusBadgeVariant(ticket.status)}>
                      {ticket.status}
                    </Badge>

                    <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Tag size={12} /> {ticket.category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-gray-900 group-hover:text-mainetti-800 transition-colors line-clamp-1">
                    {ticket.title}
                  </h3>

                  <p className="text-xs text-gray-500 line-clamp-2">
                    {ticket.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1 font-medium">
                    <span className="flex items-center gap-1.5 text-gray-600 font-semibold">
                      <User size={14} className="text-gray-400" /> Requester: {ticket.requesterName}
                    </span>

                    {ticket.assetName && (
                      <span className="flex items-center gap-1.5 text-mainetti-800 bg-mainetti-50 px-2 py-0.5 rounded-md font-semibold">
                        <Monitor size={14} /> Asset: {ticket.assetName}
                      </span>
                    )}

                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {formatDate(ticket.createdAt)}
                    </span>

                    {ticket.assignedTo && ticket.assignedTo !== "Unassigned" && (
                      <span className="flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
                        <UserCheck size={14} /> Agent: {ticket.assignedTo}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveTicket(ticket);
                    }}
                    className="px-4 py-2 bg-gray-100 hover:bg-mainetti-50 hover:text-mainetti-800 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    View Details <ChevronRight size={14} />
                  </button>

                  {isAdmin && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTicket(ticket.id);
                      }}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      title="Delete Ticket"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4">
            <Ticket size={48} className="mx-auto text-gray-300 mb-3" />
            <h3 className="text-base font-bold text-gray-800">No tickets found</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto mt-1 mb-6">
              There are no service tickets matching your search query or filter selection.
            </p>
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/25 inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus size={16} /> Create New Ticket
            </button>
          </div>
        )}
      </Card>

      {/* Ticket Details & Discussion Thread Modal */}
      {activeTicket && (
        <Modal 
          isOpen={!!activeTicket} 
          onClose={() => setActiveTicket(null)}
          title={`Ticket ${activeTicket.ticketNumber}`}
        >
          <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2">
            {/* Header info */}
            <div className="bg-slate-50 p-5 rounded-2xl space-y-4 border border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge variant={getStatusBadgeVariant(activeTicket.status)}>
                    {activeTicket.status}
                  </Badge>
                  <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full border", getPriorityBadgeStyle(activeTicket.priority))}>
                    {activeTicket.priority} Priority
                  </span>
                  <span className="text-xs font-semibold text-gray-600 bg-white px-2.5 py-1 rounded-lg border border-gray-200">
                    Category: {activeTicket.category}
                  </span>
                </div>

                <div className="text-xs text-gray-400 font-medium">
                  Created {formatDate(activeTicket.createdAt)}
                </div>
              </div>

              <h2 className="text-xl font-black text-gray-900">{activeTicket.title}</h2>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-white p-4 rounded-xl border border-gray-100">
                {activeTicket.description}
              </p>

              {/* Requester & Asset Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-gray-200/60">
                <div>
                  <span className="text-gray-400 font-medium block">Requester Name</span>
                  <span className="font-bold text-gray-800">{activeTicket.requesterName} ({activeTicket.requesterEmail || "No email"})</span>
                </div>

                <div>
                  <span className="text-gray-400 font-medium block">Associated Asset</span>
                  <span className="font-bold text-indigo-600">{activeTicket.assetName || "None linked"}</span>
                </div>
              </div>

              {/* Management Controls */}
              <div className="pt-3 border-t border-gray-200/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Status Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-600">Update Status:</span>
                    <select
                      value={activeTicket.status}
                      onChange={(e) => {
                        const val = e.target.value as TicketItem["status"];
                        if (val === "Resolved" || val === "Closed") {
                          setShowResolutionBox(true);
                        } else {
                          handleStatusChange(activeTicket.id, val);
                        }
                      }}
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  {/* Priority Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-600">Priority:</span>
                    <select
                      value={activeTicket.priority}
                      onChange={(e) => handlePriorityChange(activeTicket.id, e.target.value as TicketItem["priority"])}
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>

                  {/* Assignee Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-600">Assign Agent:</span>
                    <select
                      value={activeTicket.assignedTo || "Unassigned"}
                      onChange={(e) => handleAssigneeChange(activeTicket.id, e.target.value)}
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-mainetti-200"
                    >
                      <option value="Unassigned">Unassigned</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.name}>{emp.name} ({emp.department || "IT"})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Resolution input box if completing */}
                {showResolutionBox && (
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2">
                    <label className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 size={16} className="text-emerald-600" /> Resolution Notes / Solution Summary
                    </label>
                    <textarea 
                      rows={2}
                      value={resolutionInput}
                      onChange={(e) => setResolutionInput(e.target.value)}
                      placeholder="Describe how this issue was resolved..."
                      className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs font-medium focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        type="button" 
                        onClick={() => setShowResolutionBox(false)}
                        className="px-3 py-1 text-xs font-bold text-gray-500 hover:text-gray-700"
                      >
                        Cancel
                      </button>
                      <button 
                        type="button" 
                        onClick={() => handleStatusChange(activeTicket.id, "Resolved", resolutionInput)}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                      >
                        Save & Mark Resolved
                      </button>
                    </div>
                  </div>
                )}

                {/* Saved resolution notes */}
                {activeTicket.resolutionNotes && (
                  <div className="bg-emerald-50/70 border border-emerald-100 p-3 rounded-xl text-xs text-emerald-900 space-y-1">
                    <span className="font-bold flex items-center gap-1 text-emerald-800">
                      <CheckCircle2 size={14} /> Resolution Record:
                    </span>
                    <p className="font-medium pl-5">{activeTicket.resolutionNotes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Conversation Thread */}
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <MessageSquare size={16} className="text-mainetti-800" /> Activity & Discussion ({comments.length})
              </h3>

              {loadingComments ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  <Loader2 size={24} className="animate-spin mx-auto mb-2 text-mainetti-800" />
                  Loading activity thread...
                </div>
              ) : comments.length > 0 ? (
                <div className="space-y-3">
                  {comments.map((comment) => (
                    <div 
                      key={comment.id}
                      className={cn(
                        "p-4 rounded-2xl text-xs space-y-1 border transition-all",
                        comment.isInternal 
                          ? "bg-amber-50/80 border-amber-200/80 text-amber-950" 
                          : "bg-white border-gray-100 text-gray-800 shadow-sm"
                      )}
                    >
                      <div className="flex items-center justify-between font-bold text-gray-900">
                        <span className="flex items-center gap-1.5">
                          {comment.authorName}
                          {comment.isInternal && (
                            <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase">
                              Internal Note
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-normal text-gray-400">
                          {formatDate(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium leading-relaxed whitespace-pre-wrap">
                        {comment.message}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 py-4 text-center bg-gray-50 rounded-xl">
                  No activity comments yet. Start the conversation below.
                </p>
              )}

              {/* Comment Input Box */}
              <form onSubmit={handlePostComment} className="space-y-3 pt-2">
                <textarea 
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Type a public reply or internal team note..."
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-mainetti-200 focus:border-mainetti-400 outline-none transition-all"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-gray-600">
                    <input 
                      type="checkbox"
                      checked={isInternalComment}
                      onChange={(e) => setIsInternalComment(e.target.checked)}
                      className="w-4 h-4 rounded text-mainetti-800 focus:ring-mainetti-700 border-gray-300"
                    />
                    Mark as Internal Team Note (visible only to agents)
                  </label>

                  <button
                    type="submit"
                    disabled={submittingComment || !newComment.trim()}
                    className="px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-mainetti-950/25 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {submittingComment ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Send size={14} />
                    )}
                    Post Response
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Modal>
      )}

      {/* New Ticket Modal */}
      {isCreateModalOpen && (
        <Modal 
          isOpen={isCreateModalOpen} 
          onClose={() => setIsCreateModalOpen(false)}
          title="Open New Support Ticket"
        >
          <form onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Ticket Title / Subject *
              </label>
              <input 
                type="text" 
                required
                value={newTicketForm.title}
                onChange={(e) => setNewTicketForm(p => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Laptop screen flickering or VPN login failure"
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-mainetti-200 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={newTicketForm.category}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, category: e.target.value as TicketItem["category"] }))}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white outline-none"
                >
                  <option value="Hardware">Hardware</option>
                  <option value="Software">Software</option>
                  <option value="Network">Network</option>
                  <option value="Access">Access / Account</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="General">General Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Priority Level *
                </label>
                <select
                  value={newTicketForm.priority}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, priority: e.target.value as TicketItem["priority"] }))}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white outline-none"
                >
                  <option value="Low">Low (General question)</option>
                  <option value="Medium">Medium (Standard request)</option>
                  <option value="High">High (Work impacted)</option>
                  <option value="Urgent">Urgent (Critical blocker)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Requester Name *
                </label>
                <input 
                  type="text" 
                  required
                  value={newTicketForm.requesterName}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, requesterName: e.target.value }))}
                  placeholder="Employee name"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Requester Email
                </label>
                <input 
                  type="email" 
                  value={newTicketForm.requesterEmail}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, requesterEmail: e.target.value }))}
                  placeholder="user@company.com"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Associated IT Asset (Optional)
                </label>
                <select
                  value={newTicketForm.assetId}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, assetId: e.target.value }))}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white outline-none"
                >
                  <option value="">-- None / General --</option>
                  {assets.map(asset => (
                    <option key={asset.id} value={asset.id}>{asset.name} ({asset.serialNumber})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Assign To Agent (Optional)
                </label>
                <select
                  value={newTicketForm.assignedTo}
                  onChange={(e) => setNewTicketForm(p => ({ ...p, assignedTo: e.target.value }))}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white outline-none"
                >
                  <option value="">Unassigned</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.name}>{emp.name} ({emp.department || "Staff"})</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Issue Description *
              </label>
              <textarea 
                rows={4}
                required
                value={newTicketForm.description}
                onChange={(e) => setNewTicketForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Provide detailed information regarding the technical issue or service request..."
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button 
                type="button" 
                onClick={() => setIsCreateModalOpen(false)}
                className="px-5 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={submittingTicket || !newTicketForm.title.trim() || !newTicketForm.description.trim()}
                className="px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/25 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {submittingTicket ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                Submit Ticket
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
