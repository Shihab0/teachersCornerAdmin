import React, { Suspense, useState } from "react";
import { toast } from "sonner";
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
  Menu,
  X,
  BookOpen,
} from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";
import { collection, addDoc, doc, updateDoc } from "firebase/firestore";
import { db, appId, handleFirestoreError, OperationType } from "../../lib/firebase";
import { TeacherPreviewList } from "../public/TeacherPreviewList";
import { WhatsAppFloatingButton } from "../public/WhatsAppFloatingButton";
import type { PublicRoute } from "../public/PublicInfoPages";

const TeacherModal = React.lazy(() =>
  import("../modals/TeacherModal").then((m) => ({ default: m.TeacherModal }))
);
const GuardianModal = React.lazy(() =>
  import("../modals/GuardianModal").then((m) => ({ default: m.GuardianModal }))
);
const TeacherStatusModal = React.lazy(() =>
  import("../modals/TeacherStatusModal").then((m) => ({
    default: m.TeacherStatusModal,
  }))
);
const PublicInfoPages = React.lazy(() =>
  import("../public/PublicInfoPages").then((m) => ({
    default: m.PublicInfoPages,
  }))
);
const FeaturedBlogSection = React.lazy(() =>
  import("../blog/BlogViews").then((m) => ({
    default: m.FeaturedBlogSection,
  }))
);
const BlogArchivePage = React.lazy(() =>
  import("../blog/BlogViews").then((m) => ({
    default: m.BlogArchivePage,
  }))
);
const BlogPostReaderPage = React.lazy(() =>
  import("../blog/BlogViews").then((m) => ({
    default: m.BlogPostReaderPage,
  }))
);

type AppPublicRoute =
  | { type: "home" | "about" | "contact" | "privacy-policy" | "terms" | "blog" }
  | { type: "blog-post"; slug: string };

const STATIC_ROUTE_SEO_META: Record<
  Exclude<AppPublicRoute["type"], "blog-post">,
  { title: string; description: string; path: string }
> = {
  home: {
    title: "Teacher's Corner – Kishoreganj Home Tuition & Tutors",
    description:
      "Find verified home tutors in Kishoreganj for Class 1–12, HSC & admission. Request a tutor or apply as a teacher with Teacher's Corner Kishoreganj.",
    path: "/",
  },
  about: {
    title: "About Us | Teacher's Corner Kishoreganj Tuition Media",
    description:
      "কিশোরগঞ্জের বিশ্বস্ত হোম টিউশন মিডিয়া Teacher's Corner সম্পর্কে জানুন — আমাদের শিক্ষক যাচাইকরণ প্রক্রিয়া ও সেবার মান।",
    path: "/about",
  },
  contact: {
    title: "Contact Us | Teacher's Corner Kishoreganj",
    description:
      "টিউটর রিকোয়েস্ট, সিভি আপডেট বা যেকোনো প্রশ্নে Teacher's Corner কিশোরগঞ্জের সাথে সরাসরি কল, WhatsApp বা অনলাইন ফরমে যোগাযোগ করুন।",
    path: "/contact",
  },
  "privacy-policy": {
    title: "Privacy Policy | Teacher's Corner Kishoreganj",
    description:
      "Teacher's Corner কিশোরগঞ্জের অভিভাবক ও শিক্ষকদের তথ্যের গোপনীয়তা, OTP নিরাপত্তা ও তথ্য সুরক্ষা নীতিমালা।",
    path: "/privacy-policy",
  },
  terms: {
    title: "Terms & Conditions | Teacher's Corner Kishoreganj",
    description:
      "Teacher's Corner কিশোরগঞ্জের ডেমো ক্লাস, পেমেন্ট ও কমিশন শর্তাবলি এবং টিউটর মিডিয়া নীতিমালা।",
    path: "/terms",
  },
  blog: {
    title: "টিউশন গাইড ও ব্লগ | Teacher's Corner Kishoreganj",
    description:
      "কিশোরগঞ্জে গৃহশিক্ষক নির্বাচন, টিউশন বেতন কাঠামো, ডেমো ক্লাস নিয়ম ও পরীক্ষার প্রস্তুতি বিষয়ক বাস্তবভিত্তিক বাংলা ব্লগ।",
    path: "/blog",
  },
};

function resolvePublicRoute(pathname: string): AppPublicRoute {
  const trimmed = pathname.replace(/\/+$/, "") || "/";
  const lower = trimmed.toLowerCase();
  if (lower === "/about" || lower === "/about-us") return { type: "about" };
  if (lower === "/contact" || lower === "/contact-us") return { type: "contact" };
  if (lower === "/privacy" || lower === "/privacy-policy") return { type: "privacy-policy" };
  if (lower === "/terms" || lower === "/terms-and-conditions") return { type: "terms" };
  if (lower === "/blog") return { type: "blog" };
  if (lower.startsWith("/blog/")) {
    const rawSlug = trimmed.slice("/blog/".length).split("/")[0] || "";
    try {
      const slug = decodeURIComponent(rawSlug).trim();
      if (slug) return { type: "blog-post", slug };
    } catch {
      if (rawSlug.trim()) return { type: "blog-post", slug: rawSlug.trim() };
    }
    return { type: "blog" };
  }
  return { type: "home" };
}

const ModalLoadingFallback = () => (
  <div className="fixed inset-0 z-[100] bg-slate-950/40 backdrop-blur-xs flex items-center justify-center">
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-xl border border-slate-200 dark:border-slate-800">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
    </div>
  </div>
);

const PageLoadingFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
  </div>
);
import {
  WhyChooseUsBento,
  SuccessStoriesSection,
  TestimonialsAndFaqSection,
  KishoreganjAreaSeoDirectory,
} from "../public/LandingTrustSections";
import { usePublicTeachers } from "../../hooks/usePublicTeachers";
import { useAreaStats } from "../../hooks/useAreaStats";
import { useBlogPostBySlug, useBlogPosts } from "../../hooks/useBlogPosts";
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
  isAdminLoggedIn?: boolean;
  onReturnToAdmin?: () => void;
}

export const Login = ({
  onLogin,
  onInstall,
  deals = [],
  teachers = [],
  isDarkMode,
  toggleDarkMode,
  isAdminLoggedIn = false,
  onReturnToAdmin,
}: LoginProps) => {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showTeacherStatusModal, setShowTeacherStatusModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<any | null>(null);
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const [heroImgError, setHeroImgError] = useState(false);
  const [campusImgError, setCampusImgError] = useState(false);
  const [currentRoute, setCurrentRoute] = useState<AppPublicRoute>(() =>
    resolvePublicRoute(window.location.pathname)
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHomeRoute = currentRoute.type === "home";
  const activeBlogSlug = currentRoute.type === "blog-post" ? currentRoute.slug : null;
  const [slugPostResolved, setSlugPostResolved] = useState(false);
  const shouldLoadFullBlogList =
    isHomeRoute || currentRoute.type === "blog" || slugPostResolved;

  const previewTeachers = usePublicTeachers(isHomeRoute);
  const { stats: areaStats } = useAreaStats(true, isHomeRoute);
  const {
    posts: publishedPosts,
    recordBlogView,
  } = useBlogPosts(false, shouldLoadFullBlogList);
  const { post: activeBlogPost, isLoading: isActiveBlogLoading } =
    useBlogPostBySlug(activeBlogSlug, publishedPosts);

  const hasActiveBlogPost = Boolean(activeBlogPost);
  React.useEffect(() => {
    if (!activeBlogSlug) {
      setSlugPostResolved(false);
      return;
    }
    if (hasActiveBlogPost) {
      setSlugPostResolved(true);
    }
  }, [activeBlogSlug, hasActiveBlogPost]);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handlePopState = () => {
      setCurrentRoute(resolvePublicRoute(window.location.pathname));
      setMobileMenuOpen(false);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  React.useEffect(() => {
    if (currentRoute.type === "blog-post") return;
    const meta = STATIC_ROUTE_SEO_META[currentRoute.type];
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", meta.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", meta.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", meta.description);
    const fullUrl = `${window.location.origin}${meta.path}`;
    const canonical = document.getElementById("canonical-link");
    if (canonical) canonical.setAttribute("href", fullUrl);
    const ogUrl = document.getElementById("og-url-meta");
    if (ogUrl) ogUrl.setAttribute("content", fullUrl);
  }, [currentRoute]);

  const navigateTo = (path: string, hash?: string) => {
    setMobileMenuOpen(false);
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setCurrentRoute(resolvePublicRoute(path));
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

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
        "min-h-screen w-full bg-[#fdfdfd] dark:bg-[#020617] text-slate-900 dark:text-slate-100 selection:bg-emerald-500/20 font-sans overflow-x-clip transition-colors duration-200",
        isDarkMode && "dark"
      )}
    >

      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-rose-600 text-white py-1 text-center text-xs font-semibold">
          অফলাইন: আপনার ইন্টারনেট সংযোগ চেক করুন
        </div>
      )}

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 left-0 right-0 z-50 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo("/");
            }}
            className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-w-0 group"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-600 rounded-lg flex items-center justify-center shrink-0">
              <GraduationCap className="text-white w-4 h-4" />
            </span>
            <span className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight font-display">
              Teacher&apos;s <span className="text-emerald-600">CORNER</span>
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Anchor Navigation */}
          <nav
            aria-label="প্রধান মেনু"
            className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300"
          >
            <a
              href="/#why-us"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", "why-us");
              }}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              কেন আমরা
            </a>
            <a
              href="/#tutors"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", "tutors");
              }}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              শিক্ষকবৃন্দ
            </a>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/blog");
              }}
              className={cn(
                "hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
                (currentRoute.type === "blog" || currentRoute.type === "blog-post") &&
                  "text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
              )}
            >
              টিউশন গাইড
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/about");
              }}
              className={cn(
                "hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
                currentRoute.type === "about" && "text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
              )}
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/contact");
              }}
              className={cn(
                "hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
                currentRoute.type === "contact" && "text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
              )}
            >
              Contact Us
            </a>
          </nav>

          {/* Zone 3: Primary CTA + Theme + Mobile Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label={isDarkMode ? "Light Mode" : "Dark Mode"}
              title={isDarkMode ? "Light Mode" : "Dark Mode"}
            >
              {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShowGuardianModal(true);
              }}
              className="px-2.5 sm:px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] sm:text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className="hidden min-[380px]:inline-block w-3.5 h-3.5" />
              <span>টিউটর প্রয়োজন</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
              className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>

        {/* Mobile Hamburger Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="মোবাইল মেনু"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-1"
          >
            <a
              href="/#why-us"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", "why-us");
              }}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              কেন আমরা
            </a>
            <a
              href="/#tutors"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", "tutors");
              }}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              শিক্ষকবৃন্দ
            </a>
            <a
              href="/#areas"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", "areas");
              }}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              এলাকা
            </a>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/blog");
              }}
              className={cn(
                "block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-900",
                currentRoute.type === "blog" || currentRoute.type === "blog-post"
                  ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40"
                  : "text-slate-700 dark:text-slate-200"
              )}
            >
              টিউশন গাইড
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/about");
              }}
              className={cn(
                "block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-900",
                currentRoute.type === "about"
                  ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40"
                  : "text-slate-700 dark:text-slate-200"
              )}
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/contact");
              }}
              className={cn(
                "block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-900",
                currentRoute.type === "contact"
                  ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40"
                  : "text-slate-700 dark:text-slate-200"
              )}
            >
              Contact Us
            </a>

            <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEditingTeacher(null);
                  setShowTeacherModal(true);
                }}
                className="flex-1 min-w-[140px] px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users size={14} />
                <span>শিক্ষক যোগ দিন</span>
              </button>
              {onInstall && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onInstall();
                  }}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Smartphone size={14} />
                  <span>অ্যাপ ইনস্টল</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      {currentRoute.type === "blog" ? (
        <Suspense fallback={<PageLoadingFallback />}>
          <BlogArchivePage
            posts={publishedPosts}
            onBackHome={() => navigateTo("/")}
            onOpenPost={(slug) => navigateTo(`/blog/${slug}`)}
          />
        </Suspense>
      ) : currentRoute.type === "blog-post" ? (
        <Suspense fallback={<PageLoadingFallback />}>
          <BlogPostReaderPage
            slug={currentRoute.slug}
            posts={publishedPosts}
            directPost={activeBlogPost}
            isLoading={isActiveBlogLoading}
            onBackHome={() => navigateTo("/")}
            onOpenBlogIndex={() => navigateTo("/blog")}
            onOpenPost={(slug) => navigateTo(`/blog/${slug}`)}
            onRecordView={recordBlogView}
            onRequestTutor={() => setShowGuardianModal(true)}
            onJoinTeacher={() => {
              setEditingTeacher(null);
              setShowTeacherModal(true);
            }}
          />
        </Suspense>
      ) : currentRoute.type !== "home" ? (
        <Suspense fallback={<PageLoadingFallback />}>
          <PublicInfoPages
            route={`/${currentRoute.type}` as Exclude<PublicRoute, "/">}
            onNavigate={(r) => navigateTo(r)}
            onRequestTutor={() => setShowGuardianModal(true)}
            onJoinTeacher={() => {
              setEditingTeacher(null);
              setShowTeacherModal(true);
            }}
            totalDealsCount={totalDealsCount}
            totalTeachersCount={totalTeachersCount}
          />
        </Suspense>
      ) : (
        <>
          {/* Editorial Hero Section - Balanced 2-Column Split */}
          <section className="pt-8 pb-10 sm:pt-14 sm:pb-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Focused Actions */}
            <div className="lg:col-span-7 flex flex-col justify-center py-1 sm:py-2 min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-3 sm:mb-4">
                কিশোরগঞ্জের বিশ্বস্ত টিউশন মিডিয়া · যাচাইকৃত গৃহশিক্ষক সেবা
              </p>

              <h1 className="text-[clamp(1.85rem,4vw,3.75rem)] font-extrabold text-slate-900 dark:text-white leading-[1.16] tracking-tight text-balance mb-4 sm:mb-5">
                আপনার সন্তানের জন্য{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  যোগ্য ও যাচাইকৃত
                </span>{" "}
                গৃহশিক্ষক খুঁজুন
              </h1>

              <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed mb-6 sm:mb-8">
                কিশোরগঞ্জের মেডিক্যাল, সরকারি গুরুদয়াল কলেজ ও পাবলিক বিশ্ববিদ্যালয়ের মেধাবী শিক্ষকদের সাথে সরাসরি সংযোগ। শ্রেণি ও বিষয় অনুযায়ী সেরা শিক্ষক পেতে আজই রিকোয়েস্ট করুন।
              </p>

              {/* Focused Action Hierarchy: 1 Primary CTA + Clean Secondary Controls */}
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowGuardianModal(true)}
                  className="w-full sm:w-auto px-6 sm:px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="w-full sm:w-auto px-5 sm:px-6 py-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-slate-500" />
                  <span>শিক্ষক হিসেবে যোগ দিন</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTeacherStatusModal(true)}
                  className="w-full sm:w-auto px-5 py-3.5 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>সিভি স্ট্যাটাস ও আপডেট</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo("/blog")}
                  className="w-full sm:w-auto px-5 py-3.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-500/60 hover:text-emerald-700 dark:hover:text-emerald-400 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>টিউশন গাইড</span>
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  যাচাইকৃত পরিচয় ও অ্যাকাডেমিক তথ্য
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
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
            <div className="lg:col-span-5 min-w-0">
              <div className="relative h-full min-h-[240px] sm:min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                {!heroImgError ? (
                  <img
                    src={heroMentoringImg}
                    alt="অভিজ্ঞ গৃহশিক্ষক ও শিক্ষার্থীর পাঠদানের দৃশ্য"
                    className="w-full h-full object-cover"
                    fetchPriority="high"
                    decoding="async"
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

                <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 p-3.5 sm:p-4 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-white flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs text-emerald-300 font-semibold">
                      অভিভাবকদের আস্থা
                    </div>
                    <div className="text-xs sm:text-sm font-bold mt-0.5 tabular-nums truncate">
                      {totalDealsCount}+ সফল টিউশন সম্পন্ন
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 text-amber-400">
                      <Star size={14} fill="currentColor" />
                      <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-white">
                        ৫.০/৫
                      </span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-300">গড় রেটিং</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Key Metrics Strip */}
          <div className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 min-w-0"
              >
                <div className="text-xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {metric.value}
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {metric.label}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {metric.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Latest Tuition Guide Strip right under Hero */}
      {publishedPosts.length > 0 && (
        <div className="border-y border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 px-4 sm:px-6 py-3 transition-colors">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6">
            <a
              href={`/blog/${publishedPosts[0].slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(`/blog/${publishedPosts[0].slug}`);
              }}
              className="min-w-0 flex items-center gap-2 text-xs sm:text-sm group"
            >
              <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                নতুন গাইড
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 shrink-0">
                ·
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                {publishedPosts[0].title}
              </span>
              <ArrowRight
                size={14}
                className="text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform"
              />
            </a>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/blog");
              }}
              className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              সব টিউশন গাইড দেখুন
            </a>
          </div>
        </div>
      )}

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
                    loading="lazy"
                    decoding="async"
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

      {/* Top 3 Featured Blog Articles */}
      <Suspense fallback={null}>
        <FeaturedBlogSection
          posts={publishedPosts}
          onOpenBlogIndex={() => navigateTo("/blog")}
          onOpenPost={(slug) => navigateTo(`/blog/${slug}`)}
        />
      </Suspense>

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
        </>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="py-12 px-4 sm:px-6 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/");
              }}
              className="inline-flex items-center gap-2.5 self-start md:self-auto"
            >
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
            </a>

            <nav
              aria-label="ফুটার তথ্য ও নীতিমালা"
              className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400"
            >
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("/blog");
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                টিউশন গাইড
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("/about");
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                About Us
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("/contact");
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Contact Us
              </a>
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("/privacy-policy");
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Privacy Policy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("/terms");
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Terms &amp; Conditions
              </a>
            </nav>
          </div>

          <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
              <a
                href="tel:+8801611536951"
                className="inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-mono tabular-nums"
              >
                <Phone size={13} />
                01611-536951
              </a>
              <a
                href="https://facebook.com/teacherscorner0"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline underline-offset-4"
              >
                Facebook Group
              </a>
              <button
                type="button"
                onClick={isAdminLoggedIn && onReturnToAdmin ? onReturnToAdmin : handleLogin}
                disabled={isLoggingIn}
                className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isLoggingIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>{isAdminLoggedIn && onReturnToAdmin ? "Admin Panel" : "Admin Login"}</span>
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              © {new Date().getFullYear()} Teacher&apos;s Corner · কিশোরগঞ্জ হোম টিউশন মিডিয়া
            </div>
          </div>
        </div>
      </footer>

      <WhatsAppFloatingButton
        className={
          isAdminLoggedIn && onReturnToAdmin
            ? "bottom-16 right-4 sm:bottom-16 sm:right-6"
            : "bottom-5 right-5 sm:bottom-6 sm:right-6"
        }
      />

      {isAdminLoggedIn && onReturnToAdmin && (
        <button
          type="button"
          onClick={onReturnToAdmin}
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-lg border border-slate-700/40 dark:border-slate-200 hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>এডমিন প্যানেলে ফিরুন</span>
        </button>
      )}

      {showGuardianModal && (
        <Suspense fallback={<ModalLoadingFallback />}>
          <GuardianModal
            isOpen={showGuardianModal}
            onClose={() => setShowGuardianModal(false)}
            onSubmit={handleGuardianSubmit}
          />
        </Suspense>
      )}

      {showTeacherModal && (
        <Suspense fallback={<ModalLoadingFallback />}>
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
        </Suspense>
      )}

      {showTeacherStatusModal && (
        <Suspense fallback={<ModalLoadingFallback />}>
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
        </Suspense>
      )}
    </div>
  );
};
