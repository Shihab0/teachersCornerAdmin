import React, { useState, useMemo } from "react";
import { TuitionRequest } from "../../types";
import { Search, Filter, Phone, MapPin, BookOpen, Clock, Calendar, User, CheckCircle2, XCircle, Trash2, Loader2, CheckSquare, Square, Plus, ArrowUpDown } from "lucide-react";
import { Icon } from "../ui/Icon";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { Skeleton } from "../ui/Skeleton";
import { ConfirmDialog } from "../modals/ConfirmDialog";
import { ManualRequestModal } from "../modals/ManualRequestModal";
import { cn } from "../../lib/utils";

interface RequestsListProps {
  requests: TuitionRequest[];
  onUpdateStatus: (id: string, status: "Approved" | "Rejected") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAddRequest: (request: Omit<TuitionRequest, "id" | "createdAt">) => Promise<void>;
  isLoading?: boolean;
}

export const RequestsList: React.FC<RequestsListProps> = ({ requests, onUpdateStatus, onDelete, onAddRequest, isLoading }) => {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"All" | "Pending" | "Approved" | "Rejected">("All");
  const [sortBy, setSortBy] = useState<"recent" | "oldest">("recent");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  const filteredRequests = useMemo(() => {
    const filtered = requests.filter(r => {
      const matchesSearch = (r.guardianName?.toLowerCase() || "").includes(search.toLowerCase()) || 
                           (r.studentClass?.toLowerCase() || "").includes(search.toLowerCase()) ||
                           (r.guardianPhone || "").includes(search) ||
                           (r.area?.toLowerCase() || "").includes(search.toLowerCase()) ||
                           (r.subjects?.toLowerCase() || "").includes(search.toLowerCase());
      const matchesStatus = filterStatus === "All" || r.status === filterStatus;
      return matchesSearch && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortBy === "recent" ? dateB - dateA : dateA - dateB;
    });
  }, [requests, search, filterStatus, sortBy]);

  const handleStatusChange = async (id: string, status: "Approved" | "Rejected") => {
    setProcessingId(id);
    try {
      await onUpdateStatus(id, status);
      toast.success(`অনুরোধ ${status === "Approved" ? "অনুমোদন" : "প্রত্যাখ্যান"} করা হয়েছে`);
    } catch (error) {
      toast.error("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setProcessingId(null);
    }
  };

  const handleBulkAction = async (status: "Approved" | "Rejected") => {
    if (selectedIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      await Promise.all(selectedIds.map(id => onUpdateStatus(id, status)));
      toast.success(`${selectedIds.length}টি অনুরোধ ${status === "Approved" ? "অনুমোদন" : "প্রত্যাখ্যান"} করা হয়েছে`);
      setSelectedIds([]);
    } catch (error) {
      toast.error("বাল্ক আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRequests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRequests.map(r => r.id));
    }
  };

  const handleDelete = async (id: string) => {
    setProcessingId(id);
    try {
      await onDelete(id);
      toast.success("অনুরোধ ডিলিট করা হয়েছে");
    } catch (error) {
      toast.error("ডিলিট করতে সমস্যা হয়েছে");
    } finally {
      setProcessingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-10 pb-12 pt-4 sm:pt-6 px-3 sm:px-6 lg:px-10 max-w-6xl mx-auto fade-in transition-colors overflow-x-clip">
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 md:p-12 rounded-3xl sm:rounded-[44px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden relative group">
        <div className="hidden sm:block absolute -right-16 -top-16 text-[14vw] font-black text-slate-50 dark:text-slate-800/10 select-none pointer-events-none tracking-tighter leading-none uppercase italic transform -rotate-12 group-hover:scale-105 transition-transform duration-1000">
          REQUEST
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-8">
          <div className="min-w-0">
            <h2 className="text-3xl sm:text-5xl md:text-7xl font-black text-slate-950 dark:text-white tracking-tight uppercase leading-[0.9] sm:leading-[0.85] transform -skew-x-3 [word-spacing:0.12em]">
              TUITION <br />
              <span className="text-emerald-600 dark:text-emerald-400 italic lowercase tracking-normal text-2xl sm:text-4xl md:text-5xl">
                &amp; REQUESTS
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold mt-2 sm:mt-3">
              মোট {filteredRequests.length}টি টিউটর রিকোয়েস্ট
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 sm:gap-5 shrink-0">
            <button
              onClick={() => setIsManualModalOpen(true)}
              className="w-full sm:w-auto group flex items-center justify-center gap-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 px-5 sm:px-7 py-3.5 sm:py-4 rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-950/15 dark:shadow-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <span className="text-xs font-black uppercase tracking-wider">ম্যানুয়াল এন্ট্রি</span>
              <div className="w-7 h-7 bg-white/10 dark:bg-slate-950/10 rounded-full flex items-center justify-center group-hover:rotate-90 transition-transform">
                <Plus size={16} />
              </div>
            </button>
            <div className="hidden md:block text-[10px] font-black text-slate-400 uppercase tracking-[0.35em] opacity-50">
              PENDING APPROVALS {new Date().getFullYear()}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        <div className="relative group">
          <Icon
            icon={Search}
            size={18}
            className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors"
          />
          <input
            type="text"
            placeholder="নাম, ক্লাস, ফোন বা এলাকা দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 sm:pl-14 pr-4 sm:pr-6 py-3.5 sm:py-5 bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white font-bold text-sm sm:text-base transition-all placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
            {["All", "Pending", "Approved", "Rejected"].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status as any)}
                className={cn(
                  "px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs font-black tracking-wide transition-all border whitespace-nowrap shrink-0 cursor-pointer",
                  filterStatus === status
                    ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-slate-950 dark:border-white shadow-md"
                    : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 hover:text-emerald-500"
                )}
              >
                {status === "All"
                  ? "সবগুলো"
                  : status === "Pending"
                    ? "পেন্ডিং"
                    : status === "Approved"
                      ? "অনুমোদিত"
                      : "প্রত্যাখ্যাত"}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-3">
            <button
              onClick={() => setSortBy(sortBy === "recent" ? "oldest" : "recent")}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-5 py-2.5 sm:py-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl text-xs font-black text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-500 transition-all shadow-xs cursor-pointer"
            >
              <ArrowUpDown size={15} className={sortBy === "recent" ? "text-emerald-500" : "text-amber-500"} />
              <span>{sortBy === "recent" ? "সাম্প্রতিক আগে" : "পুরাতন আগে"}</span>
            </button>

            <button
              onClick={toggleSelectAll}
              className={cn(
                "px-3.5 py-2.5 sm:p-3 rounded-xl sm:rounded-2xl border transition-all active:scale-95 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0",
                selectedIds.length === filteredRequests.length && filteredRequests.length > 0
                  ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/20"
                  : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-500 hover:border-emerald-500 hover:text-emerald-500"
              )}
              title="সবগুলো সিলেক্ট করুন"
            >
              <CheckSquare size={18} />
              <span className="sm:hidden">সব সিলেক্ট</span>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-md"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between gap-2 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
                    <CheckSquare size={18} />
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-800 dark:text-white truncate">
                    {selectedIds.length} নির্বাচিত
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    onClick={() => handleBulkAction("Approved")}
                    disabled={isBulkProcessing}
                    className="px-3 sm:px-4 py-2 bg-emerald-500 text-white rounded-xl text-[11px] sm:text-xs font-black tracking-wide hover:bg-emerald-600 transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isBulkProcessing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                    Approve
                  </button>
                  <button
                    onClick={() => handleBulkAction("Rejected")}
                    disabled={isBulkProcessing}
                    className="px-3 sm:px-4 py-2 bg-rose-500 text-white rounded-xl text-[11px] sm:text-xs font-black tracking-wide hover:bg-rose-600 transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isBulkProcessing ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                    Reject
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-3xl sm:rounded-[36px] p-5 sm:p-8 border border-slate-100 dark:border-slate-800 space-y-5"
            >
              <div className="flex justify-between gap-4">
                <div className="space-y-3">
                  <Skeleton className="h-6 w-40 rounded-xl" />
                  <Skeleton className="h-4 w-28 rounded-lg" />
                </div>
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Skeleton className="h-6 w-full rounded-lg" />
                <Skeleton className="h-6 w-full rounded-lg" />
                <Skeleton className="h-6 w-full rounded-lg hidden sm:block" />
              </div>
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ))
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredRequests.map((request) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                key={request.id}
                className={cn(
                  "bg-white dark:bg-slate-900 rounded-3xl sm:rounded-[36px] border overflow-hidden transition-all duration-300 group hover:shadow-xl hover:shadow-slate-200/40 dark:hover:shadow-none",
                  selectedIds.includes(request.id)
                    ? "border-emerald-500 ring-4 ring-emerald-500/10"
                    : "border-slate-200/70 dark:border-slate-800/80"
                )}
              >
                <div className="p-4 sm:p-6 md:p-8">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
                    <div className="flex items-start gap-3.5 sm:gap-5 min-w-0">
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl sm:rounded-3xl flex items-center justify-center text-slate-400">
                          <User size={24} className="sm:w-8 sm:h-8" />
                        </div>
                        <button
                          onClick={() => toggleSelect(request.id)}
                          aria-label="রিকোয়েস্ট সিলেক্ট করুন"
                          className={cn(
                            "absolute -top-2 -right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center transition-all shadow-md cursor-pointer",
                            selectedIds.includes(request.id)
                              ? "bg-emerald-500 text-white scale-105"
                              : "bg-slate-100 dark:bg-slate-800 text-transparent"
                          )}
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      </div>

                      <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                          <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight break-words">
                            {request.guardianName}
                          </h3>
                          <span
                            className={cn(
                              "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                              request.status === "Pending"
                                ? "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/50"
                                : request.status === "Approved"
                                  ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50"
                                  : "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800/50"
                            )}
                          >
                            {request.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MapPin size={14} className="text-emerald-500 shrink-0" />
                            <span className="font-bold truncate">{request.area}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Calendar size={14} className="text-emerald-500 shrink-0" />
                            <span className="font-bold">
                              {new Date(request.createdAt).toLocaleDateString("bn-BD")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1 lg:pt-0">
                      <a
                        href={`tel:${request.guardianPhone}`}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-3 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl sm:rounded-2xl text-xs font-black font-mono tabular-nums hover:bg-emerald-500 hover:text-white transition-all group/phone whitespace-nowrap"
                      >
                        <Phone size={15} className="text-emerald-500 group-hover/phone:text-white shrink-0" />
                        <span>{request.guardianPhone}</span>
                      </a>

                      <div className="flex items-center gap-2 shrink-0">
                        {request.status === "Pending" && (
                          <>
                            <button
                              onClick={() => handleStatusChange(request.id, "Approved")}
                              disabled={processingId === request.id}
                              className="p-2.5 sm:p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl sm:rounded-2xl hover:bg-emerald-600 hover:text-white transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                              title="Approve"
                            >
                              {processingId === request.id ? (
                                <Loader2 size={20} className="animate-spin" />
                              ) : (
                                <CheckCircle2 size={20} />
                              )}
                            </button>
                            <button
                              onClick={() => handleStatusChange(request.id, "Rejected")}
                              disabled={processingId === request.id}
                              className="p-2.5 sm:p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl sm:rounded-2xl hover:bg-rose-600 hover:text-white transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                              title="Reject"
                            >
                              {processingId === request.id ? (
                                <Loader2 size={20} className="animate-spin" />
                              ) : (
                                <XCircle size={20} />
                              )}
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setConfirmDeleteId(request.id)}
                          disabled={processingId === request.id}
                          className="p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl sm:rounded-2xl hover:bg-rose-600 hover:text-white transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6 pt-4 sm:pt-6 border-t border-slate-100 dark:border-slate-800/60">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-emerald-500 shrink-0">
                        <BookOpen size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          শ্রেণী
                        </p>
                        <p className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 truncate">
                          {request.studentClass}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-emerald-500 shrink-0">
                        <Clock size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          সপ্তাহে দিন
                        </p>
                        <p className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 truncate">
                          {request.daysPerWeek || "আলোচনা সাপেক্ষে"}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-emerald-500 shrink-0">
                        <Filter size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          স্ট্যাটাস
                        </p>
                        <p className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 truncate">
                          {request.status}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-5 p-3.5 sm:p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800/60">
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                      বিষয়সমূহ
                    </p>
                    <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                      {request.subjects}
                    </p>
                  </div>

                  {request.details && (
                    <div className="mt-3 p-3.5 sm:p-5 bg-amber-50/40 dark:bg-amber-900/10 rounded-2xl border border-amber-100/70 dark:border-amber-900/20">
                      <p className="text-[10px] font-black text-amber-600/80 dark:text-amber-400/70 uppercase tracking-wider mb-1.5 italic">
                        বিস্তারিত নোট
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                        &ldquo;{request.details}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {!isLoading && filteredRequests.length === 0 && (
          <div className="text-center py-14 sm:py-20 px-4 bg-white dark:bg-slate-900 rounded-3xl sm:rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-50 dark:bg-slate-800 rounded-2xl sm:rounded-3xl flex items-center justify-center mx-auto mb-5 text-slate-300 dark:text-slate-700">
              <Search size={32} />
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
              কোনো রিকোয়েস্ট পাওয়া যায়নি!
            </h3>
            <p className="text-slate-400 dark:text-slate-500 font-bold text-xs">
              অন্য কোনো কি-ওয়ার্ড দিয়ে চেষ্টা করুন
            </p>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!confirmDeleteId}
        title="অনুরোধ ডিলিট"
        message="আপনি কি নিশ্চিতভাবে এই অনুরোধটি ডিলিট করতে চান? এই কাজটি আর ফিরিয়ে আনা যাবে না।"
        onConfirm={() => confirmDeleteId && handleDelete(confirmDeleteId)}
        onCancel={() => setConfirmDeleteId(null)}
        isDanger={true}
      />

      <ManualRequestModal 
        isOpen={isManualModalOpen} 
        onClose={() => setIsManualModalOpen(false)} 
        onSave={onAddRequest} 
      />
    </div>
  );
};
