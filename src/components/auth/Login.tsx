import React, { useState } from "react";
import { Toaster, toast } from "sonner";
import { cn } from "../../lib/utils";
import {
  LogIn,
  GraduationCap,
  Loader2,
  MapPin,
  Users,
  Star,
  ArrowRight,
  Heart,
  CheckCircle2,
  Moon,
  Sun,
  Smartphone,
  Search,
  ShieldCheck,
  Phone,
} from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";
import { collection, addDoc, doc, updateDoc } from "firebase/firestore";
import { db, appId, handleFirestoreError, OperationType } from "../../lib/firebase";
import { TeacherModal } from "../modals/TeacherModal";
import { GuardianModal } from "../modals/GuardianModal";
import { TeacherStatusModal } from "../modals/TeacherStatusModal";
import { TeacherPreviewList } from "../public/TeacherPreviewList";
import {
  WhyChooseUsBento,
  SuccessStoriesSection,
  TestimonialsAndFaqSection,
  KishoreganjAreaSeoDirectory,
} from "../public/LandingTrustSections";
import { usePublicTeachers } from "../../hooks/usePublicTeachers";
import { useAreaStats } from "../../hooks/useAreaStats";
import { Deal } from "../../types";
import heroMentoringImg from "../../assets/images/hero_tuition_mentoring_1795926171942.jpg";
import kishoreganjCampusImg from "../../assets/images/kishoreganj_campus_trust_1795926171507.jpg";

interface LoginProps {
  user: FirebaseUser | null;
  onLogin: () => Promise<void>;
  onLogout: () => void;
  onInstall: () => void;
  deals?: Deal[];
  teachers?: any[];
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

export const Login = ({
  onLogin,
  onInstall,
  deals = [],
  teachers = [],
  isDarkMode,
  toggleDarkMode,
}: LoginProps) => {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showTeacherStatusModal, setShowTeacherStatusModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<any | null>(null);
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const [heroImgError, setHeroImgError] = useState(false);
  const [campusImgError, setCampusImgError] = useState(false);

  const previewTeachers = usePublicTeachers();
  const { stats: areaStats } = useAreaStats();

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleTeacherSubmit = async (teacherData: any) => {
    const path = `artifacts/${appId}/public/data/tc_teachers`;
    try {
      const { upsertPublicTeacherStatusEntry } = await import(
        "../../lib/syncTeacherPublicStatus"
      );
      if (editingTeacher && editingTeacher.id) {
        const teacherDocRef = doc(
          db,
          "artifacts",
          appId,
          "public",
          "data",
          "tc_teachers",
          editingTeacher.id
        );
        const targetPhone = teacherData.phone || editingTeacher.phone;
        await updateDoc(teacherDocRef, {
          ...teacherData,
          phone: targetPhone,
          status: "Pending",
          updatedAt: Date.now(),
        });
        if (targetPhone) {
          await upsertPublicTeacherStatusEntry(targetPhone, {
            id: editingTeacher.id,
            name: teacherData.name || editingTeacher.name || "",
            collegeName:
              teacherData.collegeName || editingTeacher.collegeName || "",
            status: "Pending",
            adminMessage: editingTeacher.adminMessage || "",
            photoUrl: teacherData.photoUrl ?? editingTeacher.photoUrl ?? "",
          });
        }
        toast.success(
          "আপনার সিভির তথ্য সফলভাবে আপডেট করা হয়েছে এবং পুনরায় এডমিন পর্যালোচনায় (Pending) পাঠানো হয়েছে!"
        );
        setEditingTeacher(null);
      } else {
        const payload = {
          ...teacherData,
          status: "Pending",
          createdAt: Date.now(),
          rating: 5.0,
        };
        const newDocRef = await addDoc(
          collection(db, "artifacts", appId, "public", "data", "tc_teachers"),
          payload
        );
        if (teacherData.phone) {
          await upsertPublicTeacherStatusEntry(teacherData.phone, {
            id: newDocRef.id,
            name: teacherData.name || "",
            collegeName: teacherData.collegeName || "",
            status: "Pending",
            adminMessage: "",
            photoUrl: teacherData.photoUrl || "",
          });
        }
        toast.success(
          "আপনার সিভি সফলভাবে জমা হয়েছে! আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।"
        );
      }
    } catch (error) {
      handleFirestoreError(
        error,
        editingTeacher ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
      toast.error("সিভি জমা বা আপডেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      throw error;
    }
  };

  const handleGuardianSubmit = async (guardianData: any) => {
    const path = `artifacts/${appId}/public/data/tc_tuition_requests`;
    try {
      const payload = {
        ...guardianData,
        status: "Pending",
        createdAt: Date.now(),
      };
      await addDoc(
        collection(
          db,
          "artifacts",
          appId,
          "public",
          "data",
          "tc_tuition_requests"
        ),
        payload
      );
      toast.success(
        "আপনার রিকোয়েস্ট সফলভাবে জমা হয়েছে! আমরা শীঘ্রই যোগাযোগ করব।"
      );
    } catch (error) {
      handleFirestoreError(error, "CREATE", path);
      toast.error("অনুরোধ জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      throw error;
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      await onLogin();
    } catch (error) {
      console.error("Login error:", error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const totalDealsCount = 1300 + deals.length;
  const totalTeachersCount = 1000 + teachers.length;
  const totalAreasCount = areaStats.length > 0 ? areaStats.length : 12;

  return (
    <div
      className={cn(
        "min-h-screen bg-[#fdfdfd] dark:bg-[#020617] text-slate-900 dark:text-slate-100 selection:bg-emerald-500/20 font-sans overflow-x-hidden transition-colors duration-200",
        isDarkMode && "dark"
      )}
    >
      <Toaster position="top-center" richColors />

      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-rose-600 text-white py-1 text-center text-xs font-semibold">
          অফলাইন: আপনার ইন্টারনেট সংযোগ চেক করুন
        </div>
      )}

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 left-0 right-0 z-50 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center shrink-0">
              <GraduationCap className="text-white w-4 h-4" />
            </span>
            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight font-display">
              Teacher&apos;s <span className="text-emerald-600">CORNER</span>
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Anchor Navigation */}
          <nav
            aria-label="প্রধান মেনু"
            className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300"
          >
            <a
              href="#why-us"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              কেন আমরা
            </a>
            <a
              href="#tutors"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              শিক্ষকবৃন্দ
            </a>
            {deals.length > 0 && (
              <a
                href="#success"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                সাফল্য
              </a>
            )}
            <a
              href="#areas"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              এলাকা
            </a>
            <a
              href="#faq"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              প্রশ্নোত্তর
            </a>
          </nav>

          {/* Zone 3: Theme, Optional Install, and Admin Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onInstall && (
              <button
                type="button"
                onClick={onInstall}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone size={14} />
                <span>অ্যাপ ইনস্টল</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="w-9 h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label={isDarkMode ? "Light Mode" : "Dark Mode"}
              title={isDarkMode ? "Light Mode" : "Dark Mode"}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoggingIn ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero Section - Balanced 2-Column Split */}
      <section className="pt-10 pb-12 sm:pt-14 sm:pb-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Focused Actions */}
            <div className="lg:col-span-7 flex flex-col justify-center py-2">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-4">
                কিশোরগঞ্জের বিশ্বস্ত টিউশন মিডিয়া · যাচাইকৃত গৃহশিক্ষক সেবা
              </p>

              <h1 className="text-[clamp(2.25rem,4vw,3.75rem)] font-extrabold text-slate-900 dark:text-white leading-[1.15] tracking-tight text-balance mb-5">
                আপনার সন্তানের জন্য{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  যোগ্য ও যাচাইকৃত
                </span>{" "}
                গৃহশিক্ষক খুঁজুন
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed mb-8">
                কিশোরগঞ্জের মেডিক্যাল, সরকারি গুরুদয়াল কলেজ ও পাবলিক বিশ্ববিদ্যালয়ের মেধাবী শিক্ষকদের সাথে সরাসরি সংযোগ। শ্রেণি ও বিষয় অনুযায়ী সেরা শিক্ষক পেতে আজই রিকোয়েস্ট করুন।
              </p>

              {/* Focused Action Hierarchy: 1 Primary CTA + Clean Secondary Controls */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowGuardianModal(true)}
                  className="px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Heart className="w-4 h-4" />
                  <span>টিউটর প্রয়োজন</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingTeacher(null);
                    setShowTeacherModal(true);
                  }}
                  className="px-6 py-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-slate-500" />
                  <span>শিক্ষক হিসেবে যোগ দিন</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTeacherStatusModal(true)}
                  className="px-5 py-3.5 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>সিভি স্ট্যাটাস ও আপডেট</span>
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                  যাচাইকৃত পরিচয় ও অ্যাকাডেমিক তথ্য
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                  ১–২টি ডেমো ক্লাস দেখার সুযোগ
                </span>
                {onInstall && (
                  <button
                    type="button"
                    onClick={onInstall}
                    className="sm:hidden inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-4 cursor-pointer"
                  >
                    <Smartphone size={13} />
                    অ্যাপ ইনস্টল করুন
                  </button>
                )}
              </div>
            </div>

            {/* Right Editorial Hero Visual */}
            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                {!heroImgError ? (
                  <img
                    src={heroMentoringImg}
                    alt="অভিজ্ঞ গৃহশিক্ষক ও শিক্ষার্থীর পাঠদানের দৃশ্য"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                    <GraduationCap size={40} className="text-emerald-600 mb-3" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      কিশোরগঞ্জ টিউটর ও অভিভাবক সংযোগ
                    </p>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-white flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-emerald-300 font-semibold">
                      অভিভাবকদের আস্থা
                    </div>
                    <div className="text-sm font-bold mt-0.5 tabular-nums">
                      {totalDealsCount}+ সফল টিউশন সম্পন্ন
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 text-amber-400">
                      <Star size={14} fill="currentColor" />
                      <span className="text-sm font-mono tabular-nums font-bold text-white">
                        ৫.০/৫
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">গড় রেটিং</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Key Metrics Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "সফল টিউশন",
                value: `${totalDealsCount}+`,
                note: "কিশোরগঞ্জে সম্পন্ন",
              },
              {
                label: "নিবন্ধিত শিক্ষক",
                value: `${totalTeachersCount}+`,
                note: "কলেজ ও বিশ্ববিদ্যালয়",
              },
              {
                label: "কভারেজ এলাকা",
                value: `${totalAreasCount}+`,
                note: "কিশোরগঞ্জ ও আশেপাশে",
              },
              {
                label: "গড় সন্তুষ্টি",
                value: "৫.০/৫",
                note: "অভিভাবক ফিডব্যাক",
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800"
              >
                <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {metric.value}
                </div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {metric.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {metric.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us Bento Grid & 3-Step Flow */}
      <WhyChooseUsBento onRequestTutor={() => setShowGuardianModal(true)} />

      {/* Public Verified Teachers Directory with Interactive Filters */}
      <TeacherPreviewList
        teachers={previewTeachers}
        onRequestTutor={() => setShowGuardianModal(true)}
      />

      {/* Latest Success Stories */}
      <SuccessStoriesSection deals={deals} />

      {/* Kishoreganj Area Coverage & Bilingual SEO Directory */}
      <section
        id="areas"
        className="py-16 md:py-24 px-4 sm:px-6 bg-slate-50/70 dark:bg-slate-900/30 border-y border-slate-200/70 dark:border-slate-800/70 transition-colors"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
                এলাকাভিত্তিক টিউশন কভারেজ
              </p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
                কিশোরগঞ্জের কোন এলাকায় আমাদের সেবা সবচেয়ে বেশি
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 max-w-2xl">
                এলাকার দূরত্ব কম হলে শিক্ষক নিয়মিত ও সময়মতো উপস্থিত থাকতে পারেন—তাই আমরা নিকটবর্তী এলাকাভিত্তিক ম্যাচিংকে অগ্রাধিকার দেই।
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
                {!campusImgError ? (
                  <img
                    src={kishoreganjCampusImg}
                    alt="কিশোরগঞ্জের শিক্ষাপ্রতিষ্ঠান ও একাডেমিক পরিবেশ"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setCampusImgError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                    <MapPin size={24} className="text-emerald-600 mr-2" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      কিশোরগঞ্জ জুড়ে টিউটর নেটওয়ার্ক
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {areaStats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {areaStats.map((stat) => (
                <div
                  key={stat.area}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {stat.area}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      সম্পন্ন টিউশন
                    </div>
                  </div>
                  <span className="text-xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    {stat.count}+
                  </span>
                </div>
              ))}
            </div>
          )}

          <KishoreganjAreaSeoDirectory onRequestTutor={() => setShowGuardianModal(true)} />
        </div>
      </section>

      {/* Testimonials & Interactive FAQ Accordion */}
      <TestimonialsAndFaqSection />

      {/* Dual Conversion Action Strip */}
      <section className="py-16 md:py-20 px-4 sm:px-6 bg-slate-50/70 dark:bg-slate-900/30 border-t border-slate-200/70 dark:border-slate-800/70 transition-colors">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-7 sm:p-9 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                  অভিভাবকদের জন্য
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                  সন্তানের জন্য সঠিক গৃহশিক্ষক খুঁজে নিন
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  মাত্র ১ মিনিটে শিক্ষার্থীর শ্রেণি, বিষয় ও এলাকা জানিয়ে রিকোয়েস্ট পাঠান—আমরা উপযুক্ত শিক্ষকের সাথে যোগাযোগ করিয়ে দেব।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuardianModal(true)}
                className="self-start px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>টিউটর রিকোয়েস্ট করুন</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="p-7 sm:p-9 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  শিক্ষকদের জন্য
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                  সিভি জমা দিন অথবা প্রোফাইল আপডেট করুন
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  কিশোরগঞ্জে টিউশন করাতে চাইলে আপনার তথ্যসহ সিভি জমা দিন। আগে থেকেই নিবন্ধিত হলে OTP বা পিন দিয়ে নিজেই তথ্য আপডেট করুন।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTeacher(null);
                    setShowTeacherModal(true);
                  }}
                  className="px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>নতুন সিভি জমা দিন</span>
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowTeacherStatusModal(true)}
                  className="px-5 py-3 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                >
                  সিভি স্ট্যাটাস ও আপডেট
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="py-12 px-4 sm:px-6 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center shrink-0">
              <GraduationCap className="text-white w-4 h-4" />
            </span>
            <div>
              <div className="text-base font-black text-slate-900 dark:text-white tracking-tight font-display">
                Teacher&apos;s <span className="text-emerald-600">CORNER</span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                কিশোরগঞ্জ, বাংলাদেশ
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
            <a
              href="tel:+8801611536951"
              className="inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-mono tabular-nums"
            >
              <Phone size={13} />
              01611-536951
            </a>
            <a
              href="tel:+8801609775933"
              className="inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-mono tabular-nums"
            >
              <Phone size={13} />
              01609-775933
            </a>
            <a
              href="https://facebook.com/teacherscorner0"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline underline-offset-4"
            >
              Facebook Group
            </a>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} Teacher&apos;s Corner
          </div>
        </div>
      </footer>

      <GuardianModal
        isOpen={showGuardianModal}
        onClose={() => setShowGuardianModal(false)}
        onSubmit={handleGuardianSubmit}
      />

      <TeacherModal
        isOpen={showTeacherModal}
        onClose={() => {
          setShowTeacherModal(false);
          setEditingTeacher(null);
        }}
        onAdd={handleTeacherSubmit}
        title={
          editingTeacher
            ? "সিভির তথ্য পরিবর্তন ও আপডেট করুন"
            : "শিক্ষক হিসেবে যোগ দিন"
        }
        buttonText={editingTeacher ? "আপডেট করুন" : "সিভি জমা দিন"}
        initialData={editingTeacher || undefined}
      />

      <TeacherStatusModal
        isOpen={showTeacherStatusModal}
        onClose={() => setShowTeacherStatusModal(false)}
        onEditTeacher={(teacher) => {
          setEditingTeacher(teacher);
          setShowTeacherModal(true);
        }}
        onOpenNewTeacherModal={() => {
          setEditingTeacher(null);
          setShowTeacherModal(true);
        }}
      />
    </div>
  );
};
