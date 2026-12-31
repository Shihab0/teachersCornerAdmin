import React, { Suspense, useState, useEffect, ChangeEvent, FormEvent } from "react";
import { doc, addDoc, updateDoc, deleteDoc, collection, getDocs, getDoc, setDoc } from "firebase/firestore";
import { db, appId, handleFirestoreError, OperationType } from "./lib/firebase";
import { Toaster, toast } from "sonner";
import { cn } from "./lib/utils";
import { updateAreaStat } from "./lib/areaUtils";
import { Deal, Teacher, TuitionRequest } from "./types";
import { Login } from "./components/auth/Login";
import { Loader2 } from "lucide-react";
import { useStore } from "./store/useStore";
import { AUTH_HINT_KEY, useAuth } from "./hooks/useAuth";
import { useTuitionDeals } from "./hooks/useTuitionDeals";
import { useExpenses } from "./hooks/useExpenses";
import { useTeachers } from "./hooks/useTeachers";
import { useTuitionRequests } from "./hooks/useTuitionRequests";
import { COLLECTIONS } from "./constants";

const Header = React.lazy(() =>
  import("./components/layout/Header").then((m) => ({ default: m.Header }))
);
const Footer = React.lazy(() =>
  import("./components/layout/Footer").then((m) => ({ default: m.Footer }))
);
const Dashboard = React.lazy(() =>
  import("./components/dashboard/Dashboard").then((m) => ({ default: m.Dashboard }))
);
const AddDeal = React.lazy(() =>
  import("./components/add/AddDeal").then((m) => ({ default: m.AddDeal }))
);
const Revenue = React.lazy(() =>
  import("./components/revenue/Revenue").then((m) => ({ default: m.Revenue }))
);
const Stats = React.lazy(() =>
  import("./components/stats/Stats").then((m) => ({ default: m.Stats }))
);
const TeacherList = React.lazy(() =>
  import("./components/teachers/TeacherList").then((m) => ({ default: m.TeacherList }))
);
const RequestsList = React.lazy(() =>
  import("./components/admin/RequestsList").then((m) => ({ default: m.RequestsList }))
);
const PendingTeachersList = React.lazy(() =>
  import("./components/admin/PendingTeachersList").then((m) => ({
    default: m.PendingTeachersList,
  }))
);
const BlogManager = React.lazy(() =>
  import("./components/admin/BlogManager").then((m) => ({
    default: m.BlogManager,
  }))
);
const HistoryModal = React.lazy(() =>
  import("./components/modals/HistoryModal").then((m) => ({ default: m.HistoryModal }))
);
const ConfirmDialog = React.lazy(() =>
  import("./components/modals/ConfirmDialog").then((m) => ({ default: m.ConfirmDialog }))
);
const PaymentModal = React.lazy(() =>
  import("./components/modals/PaymentModal").then((m) => ({ default: m.PaymentModal }))
);
const TeacherModal = React.lazy(() =>
  import("./components/modals/TeacherModal").then((m) => ({ default: m.TeacherModal }))
);

const AdminViewFallback = () => (
  <div className="flex-1 flex items-center justify-center py-20">
    <div className="text-center">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto mb-2" />
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        লোড হচ্ছে...
      </p>
    </div>
  </div>
);

export default function App() {
  const {
    user, isAdmin, authLoading, activeTab, isDarkMode, 
    deals, publicDeals, expenses, teachers, tuitionRequests, isLoading,
    setActiveTab, toggleDarkMode, setIsLoading,
    filterTuitionStatus, setFilterTuitionStatus,
    filterCommissionStatus, setFilterCommissionStatus,
    revYear, setRevYear,
    revMonth, setRevMonth,
    searchQuery, setSearchQuery,
    isProcessing, setIsProcessing,
    paymentModalDealId, setPaymentModalDealId,
    historyModalData, setHistoryModalData,
    isTeacherModalOpen, setIsTeacherModalOpen
  } = useStore();

  const { handleLogin, handleLogout } = useAuth();
  useTuitionDeals();
  useExpenses();
  useTeachers();
  useTuitionRequests();

  // App Install & Public Preview States
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [previewPublicSite, setPreviewPublicSite] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      setPreviewPublicSite(false);
    }
  }, [isAdmin]);

  // UI States
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    isDanger: boolean;
    confirmText?: string;
    cancelText?: string;
    showCancel?: boolean;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    onCancel: () => {},
    isDanger: true,
  });

  // Form States
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    tuitionId: "",
    tutorName: "",
    tutorPhone: "",
    guardianPhone: "",
    studentClass: "",
    subjects: "",
    weeklyDays: "",
    salary: "",
    location: "",
    tutorGender: "Any" as "Male" | "Female" | "Any",
    details: "",
    referrerName: "",
    adminName: "",
    selectionDate: "",
    confirmDate: "",
    commission: "",
    paidAmount: "0",
    tuitionStatus: "Processing",
    commissionStatus: "Pending",
    isTutorNotSelected: false,
    isShortlisted: false,
    shortlistedCandidates: [{ name: "", phone: "" }],
  });
  const [idError, setIdError] = useState("");

  // Sync dark mode class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  // PWA Prompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const handleClearAllData = async () => {
    setConfirmDialog({
      isOpen: true,
      title: "সব ডাটা মুছে ফেলুন",
      message: "আপনি কি নিশ্চিত যে আপনি সব ডাটা মুছে ফেলতে চান? এটি বর্তমান সব ডাটা স্থায়ীভাবে মুছে ফেলবে।",
      isDanger: true,
      onCancel: () => setConfirmDialog(prev => ({ ...prev, isOpen: false })),
      onConfirm: async () => {
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        setIsLoading(true);
        try {
          const tCol = collection(db, COLLECTIONS.TEACHERS);
          const dCol = collection(db, COLLECTIONS.DEALS);
          const eCol = collection(db, COLLECTIONS.EXPENSES);
          const rCol = collection(db, COLLECTIONS.REQUESTS);
          
          const [tSnap, dSnap, eSnap, rSnap] = await Promise.all([
            getDocs(tCol),
            getDocs(dCol),
            getDocs(eCol),
            getDocs(rCol)
          ]);
          
          const deletePromises = [
            ...tSnap.docs.map(d => deleteDoc(d.ref)),
            ...dSnap.docs.map(d => deleteDoc(d.ref)),
            ...eSnap.docs.map(d => deleteDoc(d.ref)),
            ...rSnap.docs.map(d => deleteDoc(d.ref))
          ];
          
          await Promise.all(deletePromises);
          toast.success("সব ডাটা সফলভাবে মুছে ফেলা হয়েছে");
        } catch (e) {
          handleFirestoreError(e, "write", "clear_all_data");
          toast.error("ডাটা মুছতে সমস্যা হয়েছে। কনসোল চেক করুন।");
        } finally {
          setIsLoading(false);
        }
      }
    });
  };

  const handleInstallClick = async () => {
    requestConfirm(
      "অ্যাপ ইনস্টল করার নিয়ম",
      `অ্যান্ড্রয়েড ফোনে (Google Chrome ব্যবহার করে):
১. আপনার ফোনের Chrome ব্রাউজারে অ্যাপটি ওপেন করুন।
২. ব্রাউজারের উপরে ডানদিকের কোণায় তিনটি ডট (⋮) আইকনে ক্লিক করুন।
৩. নিচের দিকে গিয়ে 'Install app' অথবা 'Add to Home Screen' অপশনটি খুঁজে পাবেন, সেখানে ক্লিক করুন।
৪. একটি পপ-আপ আসবে, সেখানে 'Install' বাটনে ক্লিক করলেই অ্যাপটি আপনার ফোনের হোম স্ক্রিনে চলে আসবে।`,
      async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === "accepted") setDeferredPrompt(null);
        }
      },
      false,
      "ঠিক আছে",
      "",
      false
    );
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const requestConfirm = (
    title: string, 
    message: string, 
    onConfirm: () => void, 
    isDanger = true,
    confirmText = "নিশ্চিত",
    cancelText = "বাতিল",
    showCancel = true
  ) => {
    setConfirmDialog({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      },
      onCancel: () => setConfirmDialog(prev => ({ ...prev, isOpen: false })),
      isDanger,
      confirmText,
      cancelText,
      showCancel,
    });
  };

  const handleAddDeal = async (e: FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    const rawId = formData.tuitionId.trim();
    const finalTuitionId = rawId.startsWith("TC-") ? rawId : `TC-${rawId}`;

    const isDuplicate = deals.some((d) => d.tuitionId === finalTuitionId && d.id !== editId);
    if (isDuplicate) {
      setIdError("এই আইডিটি আগেই ব্যবহার করা হয়েছে!");
      setIsProcessing(false);
      return;
    }
    setIdError("");

    const cleanedShortlisted = formData.isShortlisted
      ? (formData.shortlistedCandidates || [])
          .map((c: { name?: string; phone?: string }) => ({
            name: (c.name || "").trim(),
            phone: (c.phone || "").trim(),
          }))
          .filter((c: { name: string; phone: string }) => c.name || c.phone)
      : [];
    const shortlistedNames = cleanedShortlisted
      .map((c: { name: string }) => c.name)
      .filter((name: string) => Boolean(name));

    const payload = {
      ...formData,
      tuitionId: finalTuitionId,
      tutorName: formData.isTutorNotSelected ? "এখনো সিলেক্ট হয়নি" : formData.tutorName,
      tutorPhone: formData.isTutorNotSelected ? "" : formData.tutorPhone,
      commission: Number(formData.commission),
      paidAmount: Number(formData.paidAmount || 0),
      isShortlisted: Boolean(formData.isShortlisted),
      shortlistedCandidates: cleanedShortlisted,
      shortlistedNames,
      updatedAt: Date.now(),
    };

    try {
      const colRef = collection(db, COLLECTIONS.DEALS);
      let targetId: string | undefined;
      if (isEditing && editId) {
        const old = deals.find((d) => d.id === editId);
        
        // Detailed history logging
        const changes: string[] = [];
        if (old) {
          if (old.tuitionId !== payload.tuitionId) changes.push(`আইডি: ${old.tuitionId} -> ${payload.tuitionId}`);
          if (old.tutorName !== payload.tutorName) changes.push(`টিউটর: ${old.tutorName} -> ${payload.tutorName}`);
          if (old.studentClass !== payload.studentClass) changes.push(`ক্লাস: ${old.studentClass} -> ${payload.studentClass}`);
          if (old.subjects !== payload.subjects) changes.push(`বিষয়: ${old.subjects} -> ${payload.subjects}`);
          if (old.salary !== payload.salary) changes.push(`স্যালারি: ${old.salary} -> ${payload.salary}`);
          if (old.location !== payload.location) changes.push(`লোকেশন: ${old.location} -> ${payload.location}`);
          if (old.commission !== payload.commission) changes.push(`কমিশন: ${old.commission} -> ${payload.commission}`);
          if (old.paidAmount !== payload.paidAmount) changes.push(`আদায়: ${old.paidAmount} -> ${payload.paidAmount}`);
          if (old.tuitionStatus !== payload.tuitionStatus) changes.push(`স্ট্যাটাস: ${old.tuitionStatus} -> ${payload.tuitionStatus}`);
        }

        const history = [
          ...(old?.history || []),
          { 
            date: new Date().toISOString(), 
            log: changes.length > 0 ? `আপডেট: ${changes.join(", ")}` : "তথ্য আপডেট করা হয়েছে (কোনো পরিবর্তন নেই)" 
          },
        ];
        await updateDoc(doc(colRef, editId), { ...payload, history });
        toast.success("টিউশন সফলভাবে আপডেট করা হয়েছে!");
        targetId = editId;
      } else {
        const newDocRef = await addDoc(colRef, {
          ...payload,
          collectedBy: null,
          createdAt: Date.now(),
          history: [{ date: new Date().toISOString(), log: "নতুন এন্ট্রি তৈরি করা হয়েছে" }],
        });
        targetId = newDocRef.id;
        toast.success("নতুন টিউশন সফলভাবে যোগ করা হয়েছে!");
      }

      // Sync public deal (keep Processing/Confirmed/Running for marquee & success stories; never include phone numbers)
      if (targetId) {
        const publicRef = doc(db, COLLECTIONS.DEALS_PUBLIC, targetId);
        const isPublicStatus =
          payload.tuitionStatus === "Processing" ||
          payload.tuitionStatus === "Confirmed" ||
          payload.tuitionStatus === "Running";
        if (isPublicStatus) {
          const existingCreatedAt = isEditing && editId ? deals.find((d) => d.id === editId)?.createdAt : undefined;
          await setDoc(publicRef, {
            tuitionId: payload.tuitionId || "",
            tutorName: payload.tutorName || "",
            studentClass: payload.studentClass || "",
            subjects: payload.subjects || payload.details || "",
            location: payload.location || "",
            tuitionStatus: payload.tuitionStatus || "Processing",
            isShortlisted: Boolean(payload.isShortlisted),
            shortlistedNames: payload.shortlistedNames || [],
            selectionDate: payload.selectionDate || "",
            createdAt: existingCreatedAt || Date.now(),
            updatedAt: Date.now()
          });
        } else {
          await deleteDoc(publicRef).catch(() => {});
        }
      }

      // Update area stats
      if (isEditing && editId) {
        const old = deals.find((d) => d.id === editId);
        if (old && old.location !== payload.location) {
          if (old.location) await updateAreaStat(old.location, -1);
          if (payload.location) await updateAreaStat(payload.location, 1);
        }
      } else {
        if (payload.location) {
          await updateAreaStat(payload.location, 1);
        }
      }

      setFormData({
        tuitionId: "",
        tutorName: "",
        tutorPhone: "",
        guardianPhone: "",
        studentClass: "",
        subjects: "",
        weeklyDays: "",
        salary: "",
        location: "",
        tutorGender: "Any",
        details: "",
        referrerName: "",
        adminName: "",
        selectionDate: "",
        confirmDate: "",
        commission: "",
        paidAmount: "0",
        tuitionStatus: "Processing",
        commissionStatus: "Pending",
        isTutorNotSelected: false,
        isShortlisted: false,
        shortlistedCandidates: [{ name: "", phone: "" }],
      });
      setIsEditing(false);
      setEditId(null);
      setActiveTab("dashboard");
    } catch (err) {
      handleFirestoreError(err, isEditing ? OperationType.UPDATE : OperationType.CREATE, COLLECTIONS.DEALS);
      toast.error("তথ্য সেভ করতে সমস্যা হয়েছে।");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEditClick = (deal: Deal) => {
    setFormData({
      tuitionId: deal.tuitionId ? deal.tuitionId.replace("TC-", "") : "",
      tutorName: deal.tutorName === "এখনো সিলেক্ট হয়নি" ? "" : deal.tutorName || "",
      tutorPhone: deal.tutorPhone || "",
      guardianPhone: deal.guardianPhone || "",
      studentClass: deal.studentClass || "",
      subjects: deal.subjects || "",
      weeklyDays: deal.weeklyDays || "",
      salary: deal.salary || "",
      location: deal.location || "",
      tutorGender: deal.tutorGender || "Any",
      details: deal.details || "",
      referrerName: deal.referrerName || "",
      adminName: deal.adminName || "",
      selectionDate: deal.selectionDate || "",
      confirmDate: deal.confirmDate || "",
      commission: deal.commission.toString() || "",
      paidAmount: (deal.paidAmount || 0).toString(),
      tuitionStatus: deal.tuitionStatus || "Processing",
      commissionStatus: deal.commissionStatus || "Pending",
      isTutorNotSelected: deal.tutorName === "এখনো সিলেক্ট হয়নি",
      isShortlisted: Boolean(deal.isShortlisted),
      shortlistedCandidates:
        deal.shortlistedCandidates && deal.shortlistedCandidates.length > 0
          ? deal.shortlistedCandidates.map((c) => ({ name: c.name || "", phone: c.phone || "" }))
          : [{ name: "", phone: "" }],
    });
    setIdError("");
    setIsEditing(true);
    setEditId(deal.id);
    setActiveTab("add");
  };

  const changeTuitionStatus = async (id: string, newStatus: any) => {
    try {
      const deal = deals.find(d => d.id === id);
      const updates: any = { 
        tuitionStatus: newStatus,
        updatedAt: Date.now(),
        history: [
          ...(deal?.history || []),
          { date: new Date().toISOString(), log: `টিউশন স্ট্যাটাস পরিবর্তন: ${newStatus}` }
        ]
      };
      if (newStatus === "Rejected") {
        updates.commissionStatus = "Rejected";
      }
      await updateDoc(doc(db, COLLECTIONS.DEALS, id), updates);

      // Sync public deal
      const publicRef = doc(db, COLLECTIONS.DEALS_PUBLIC, id);
      const isPublicStatus =
        newStatus === "Processing" ||
        newStatus === "Confirmed" ||
        newStatus === "Running";
      if (isPublicStatus) {
        if (deal) {
          const publicShortlistedNames = deal.isShortlisted
            ? (deal.shortlistedNames && deal.shortlistedNames.length > 0
                ? deal.shortlistedNames
                : (deal.shortlistedCandidates || [])
                    .map((c) => (c.name || "").trim())
                    .filter(Boolean))
            : [];
          await setDoc(publicRef, {
            tuitionId: deal.tuitionId || "",
            tutorName: deal.tutorName || "",
            studentClass: deal.studentClass || "",
            subjects: deal.subjects || deal.details || "",
            location: deal.location || "",
            tuitionStatus: newStatus,
            isShortlisted: Boolean(deal.isShortlisted),
            shortlistedNames: publicShortlistedNames,
            selectionDate: deal.selectionDate || "",
            createdAt: deal.createdAt || deal.updatedAt || Date.now(),
            updatedAt: Date.now()
          }, { merge: true });
        }
      } else {
        await deleteDoc(publicRef).catch(() => {});
      }
    } catch (err) {
      toast.error("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।");
      handleFirestoreError(err, OperationType.UPDATE, `${COLLECTIONS.DEALS}/${id}`);
    }
  };

  const deleteDeal = (id: string) => {
    requestConfirm("নিশ্চিত ডিলিট?", "এই রেকর্ডটি চিরতরে মুছে যাবে।", async () => {
      try {
        const dealToDelete = deals.find(d => d.id === id);
        await deleteDoc(doc(db, COLLECTIONS.DEALS, id));
        await deleteDoc(doc(db, COLLECTIONS.DEALS_PUBLIC, id)).catch(() => {});
        if (dealToDelete?.location) {
          await updateAreaStat(dealToDelete.location, -1);
        }
      } catch (err) {
        toast.error("ডিলিট করতে সমস্যা হয়েছে।");
        handleFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.DEALS}/${id}`);
      }
    });
  };

  const handleDeleteFromEdit = () => {
    if (!editId) return;
    requestConfirm("নিশ্চিত ডিলিট?", "এই রেকর্ডটি চিরতরে মুছে যাবে।", async () => {
      try {
        const dealToDelete = deals.find(d => d.id === editId);
        await deleteDoc(doc(db, COLLECTIONS.DEALS, editId));
        await deleteDoc(doc(db, COLLECTIONS.DEALS_PUBLIC, editId)).catch(() => {});
        if (dealToDelete?.location) {
          await updateAreaStat(dealToDelete.location, -1);
        }
        setIsEditing(false);
        setEditId(null);
        setIdError("");
        setActiveTab("dashboard");
      } catch (err) {
        toast.error("ডিলিট করতে সমস্যা হয়েছে।");
        handleFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.DEALS}/${editId}`);
      }
    });
  };

  const processPayment = async (collector: string, amount: number) => {
    if (!paymentModalDealId) return;
    const deal = deals.find((d) => d.id === paymentModalDealId);
    if (!deal) return;

    const newPaidAmount = (deal.paidAmount || 0) + amount;
    const isFullyPaid = newPaidAmount >= deal.commission;

    const history = [
      ...(deal.history || []),
      { 
        date: new Date().toISOString(), 
        log: `৳${amount} আদায় করেছেন ${collector}. মোট আদায়: ৳${newPaidAmount}${!isFullyPaid ? `, বাকি: ৳${deal.commission - newPaidAmount}` : ''}` 
      },
    ];

    try {
      await updateDoc(doc(db, COLLECTIONS.DEALS, deal.id), {
        commissionStatus: isFullyPaid ? "Paid" : "Partial",
        paidAmount: newPaidAmount,
        collectedBy: collector,
        history,
      });
      setPaymentModalDealId(null);
    } catch (err) {
      toast.error("পেমেন্ট আপডেট করতে সমস্যা হয়েছে।");
      handleFirestoreError(err, OperationType.UPDATE, `${COLLECTIONS.DEALS}/${deal.id}`);
    }
  };

  const handleUndoPayment = (deal: Deal) => {
    requestConfirm(
      "পেমেন্ট বাতিল (Undo)?",
      "পেমেন্ট স্ট্যাটাস পুনরায় পেন্ডিং করা হবে।",
      async () => {
        const history = [
          ...(deal.history || []),
          { date: new Date().toISOString(), log: "পেমেন্ট বাতিল (Undo) করা হয়েছে" },
        ];
        try {
          await updateDoc(doc(db, COLLECTIONS.DEALS, deal.id), {
            commissionStatus: "Pending",
            paidAmount: 0,
            collectedBy: null,
            history,
          });
        } catch (err) {
          toast.error("পেমেন্ট বাতিল করতে সমস্যা হয়েছে।");
          handleFirestoreError(err, OperationType.UPDATE, `${COLLECTIONS.DEALS}/${deal.id}`);
        }
      },
      false
    );
  };

  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);

  const handleAddTeacher = async (teacherData: Partial<Teacher>) => {
    try {
      const teacherRef = collection(db, COLLECTIONS.TEACHERS);
      if (editingTeacher) {
        const newStatus = isAdmin ? (teacherData.status || editingTeacher.status || "Approved") : "Pending";
        const targetPhone = teacherData.phone || editingTeacher.phone;
        await updateDoc(doc(teacherRef, editingTeacher.id), { 
          ...teacherData, 
          phone: targetPhone,
          status: newStatus,
          updatedAt: Date.now() 
        });
        if (!isAdmin) {
          if (targetPhone) {
            const { upsertPublicTeacherStatusEntry } = await import("./lib/syncTeacherPublicStatus");
            await upsertPublicTeacherStatusEntry(targetPhone, {
              id: editingTeacher.id,
              name: teacherData.name || editingTeacher.name || "",
              collegeName: teacherData.collegeName || editingTeacher.collegeName || "",
              status: "Pending",
              adminMessage: editingTeacher.adminMessage || "",
              photoUrl: teacherData.photoUrl ?? editingTeacher.photoUrl ?? "",
            });
          }
          toast.success("শিক্ষকের সিভির তথ্য আপডেট করা হয়েছে এবং পুনরায় এডমিন পর্যালোচনায় (Admin Review) পাঠানো হয়েছে");
        } else {
          toast.success("শিক্ষকের তথ্য সফলভাবে আপডেট করা হয়েছে");
        }
      } else {
        const initialStatus = isAdmin ? "Approved" : "Pending";
        const newDocRef = await addDoc(teacherRef, { ...teacherData, status: initialStatus, createdAt: Date.now() });
        
        // Ensure public status is updated for non-admins who can't run sync
        if (!isAdmin && teacherData.phone) {
          const { upsertPublicTeacherStatusEntry } = await import("./lib/syncTeacherPublicStatus");
          await upsertPublicTeacherStatusEntry(teacherData.phone, {
            id: newDocRef.id,
            name: teacherData.name || "",
            collegeName: teacherData.collegeName || "",
            status: initialStatus,
            adminMessage: "",
            photoUrl: teacherData.photoUrl || "",
          });
        }
        
        toast.success(isAdmin ? "শিক্ষক সফলভাবে যুক্ত করা হয়েছে" : "আপনার সিভি সফলভাবে জমা হয়েছে এবং এডমিন পর্যালোচনায় পাঠানো হয়েছে");
      }
      
      if (isAdmin && teacherData.phone) {
        const previousPhone = editingTeacher?.phone;
        import("./lib/syncTeacherPublicStatus")
          .then(async (m) => {
            await m.syncTeacherPublicStatus(teacherData.phone!);
            if (previousPhone && previousPhone !== teacherData.phone) {
              await m.syncTeacherPublicStatus(previousPhone);
            }
          })
          .catch(err => console.error("Public status sync failed:", err));
      }
      
      setEditingTeacher(null);
    } catch (error) {
      toast.error("তথ্য সেভ করতে সমস্যা হয়েছে");
      handleFirestoreError(
        error,
        editingTeacher ? OperationType.UPDATE : OperationType.CREATE,
        COLLECTIONS.TEACHERS
      );
    }
  };

  const handleEditTeacherClick = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setIsTeacherModalOpen(true);
  };

  const handleAddManualTuitionRequest = async (request: Omit<TuitionRequest, "id" | "createdAt">) => {
    try {
      await addDoc(collection(db, COLLECTIONS.REQUESTS), {
        ...request,
        createdAt: Date.now(),
      });
      toast.success("রিকোয়েস্ট সফলভাবে যোগ করা হয়েছে!");
    } catch (error) {
      toast.error("রিকোয়েস্ট যোগ করতে সমস্যা হয়েছে");
      handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.REQUESTS);
    }
  };

  const handleUpdateTuitionRequestStatus = async (id: string, status: "Approved" | "Rejected") => {
    try {
      await updateDoc(doc(db, COLLECTIONS.REQUESTS, id), { status, updatedAt: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTIONS.REQUESTS}/${id}`);
    }
  };

  const handleDeleteTuitionRequest = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.REQUESTS, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.REQUESTS}/${id}`);
    }
  };

  const handleUpdateTeacherStatus = async (id: string, status: "Approved" | "Rejected") => {
    try {
      await updateDoc(doc(db, COLLECTIONS.TEACHERS, id), { status, updatedAt: Date.now() });
      const t = teachers.find(t => t.id === id);
      if (t?.phone) {
        import("./lib/syncTeacherPublicStatus")
          .then(m => m.syncTeacherPublicStatus(t.phone))
          .catch(err => console.error("Public status sync failed:", err));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTIONS.TEACHERS}/${id}`);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    try {
      const t = teachers.find(t => t.id === id);
      await deleteDoc(doc(db, COLLECTIONS.TEACHERS, id));
      if (t?.phone) {
        import("./lib/syncTeacherPublicStatus")
          .then(m => m.syncTeacherPublicStatus(t.phone))
          .catch(err => console.error("Public status sync failed:", err));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.TEACHERS}/${id}`);
    }
  };

  const hasAdminHint = typeof window !== "undefined" && localStorage.getItem(AUTH_HINT_KEY) === "1";

  if ((authLoading && hasAdminHint) || (isAdmin && isLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-emerald-200 font-black text-sm uppercase tracking-widest animate-pulse">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  const showAdminShell = isAdmin && !previewPublicSite;

  return (
    <div
      className={cn(
        showAdminShell
          ? "flex flex-col h-screen max-w-screen-xl mx-auto bg-gray-50 dark:bg-slate-950 overflow-hidden shadow-2xl transition-colors duration-500"
          : "min-h-screen w-full bg-[#fdfdfd] dark:bg-[#030712] transition-colors duration-300",
        isDarkMode && "dark"
      )}
    >
      <Toaster position="top-center" richColors />
      
      {!showAdminShell ? (
        <Login 
          user={user} 
          onLogin={handleLogin} 
          onLogout={handleLogout} 
          onInstall={handleInstallClick}
          deals={publicDeals} 
          teachers={teachers}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          isAdminLoggedIn={isAdmin}
          onReturnToAdmin={() => setPreviewPublicSite(false)}
        />
      ) : (
        <Suspense fallback={<AdminViewFallback />}>
          <Header 
            onLogout={handleLogout} 
            onInstall={handleInstallClick}
            onViewPublicSite={() => {
              if (window.location.pathname !== "/") {
                window.history.pushState({}, "", "/");
              }
              setPreviewPublicSite(true);
            }}
          />
          
          <main className="flex-1 overflow-y-auto pb-24 no-scrollbar">
            <Suspense fallback={<AdminViewFallback />}>
              {activeTab === "dashboard" && (
                <Dashboard 
                  onEdit={handleEditClick} 
                  onDelete={deleteDeal} 
                  onStatusChange={changeTuitionStatus} 
                  onHistoryClick={(data) => setHistoryModalData(data)}
                  onPayment={(id) => setPaymentModalDealId(id)} 
                  onUndoPayment={handleUndoPayment}
                />
              )}
              {activeTab === "add" && (
                <AddDeal 
                  formData={formData} 
                  onInputChange={handleInputChange} 
                  onSubmit={handleAddDeal} 
                  isEditing={isEditing} 
                  idError={idError} 
                  onCancel={() => { setIsEditing(false); setEditId(null); setActiveTab("dashboard"); }} 
                  onDelete={handleDeleteFromEdit}
                  setFormData={setFormData}
                  setIdError={setIdError}
                />
              )}
              {activeTab === "revenue" && (
                <Revenue 
                  onHistoryClick={(data) => setHistoryModalData(data)}
                />
              )}
              {activeTab === "stats" && (
                <Stats 
                  deals={deals} 
                  teachers={teachers} 
                />
              )}
              {activeTab === "teachers" && (
                <TeacherList 
                  teachers={teachers} 
                  onAddTeacher={() => { setEditingTeacher(null); setIsTeacherModalOpen(true); }} 
                  onEditTeacher={isAdmin ? handleEditTeacherClick : undefined}
                  onUpdateStatus={isAdmin ? handleUpdateTeacherStatus : undefined}
                  onDelete={isAdmin ? handleDeleteTeacher : undefined}
                />
              )}
              {activeTab === "admin_requests" && (
                <RequestsList 
                  requests={tuitionRequests} 
                  onUpdateStatus={handleUpdateTuitionRequestStatus} 
                  onDelete={handleDeleteTuitionRequest} 
                  onAddRequest={handleAddManualTuitionRequest}
                />
              )}
              {activeTab === "admin_pending_teachers" && (
                <PendingTeachersList 
                  teachers={teachers} 
                  onUpdateStatus={handleUpdateTeacherStatus} 
                  onDelete={handleDeleteTeacher} 
                />
              )}
              {activeTab === "admin_blog" && <BlogManager />}
            </Suspense>
          </main>

          <Footer 
            isEditing={isEditing} 
            onEntryClick={() => setActiveTab("add")} 
            onInstall={handleInstallClick} 
          />
        </Suspense>
      )}

      {paymentModalDealId && (
        <Suspense fallback={null}>
          <PaymentModal onConfirm={processPayment} />
        </Suspense>
      )}
      {historyModalData && (
        <Suspense fallback={null}>
          <HistoryModal />
        </Suspense>
      )}
      {confirmDialog.isOpen && (
        <Suspense fallback={null}>
          <ConfirmDialog {...confirmDialog} />
        </Suspense>
      )}
      {isTeacherModalOpen && (
        <Suspense fallback={null}>
          <TeacherModal 
            onAdd={handleAddTeacher} 
            isOpen={isTeacherModalOpen}
            onClose={() => { setIsTeacherModalOpen(false); setEditingTeacher(null); }}
            initialData={editingTeacher || undefined}
          />
        </Suspense>
      )}
    </div>
  );
}
