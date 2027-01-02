import React, { Suspense, useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useInView, useReducedMotion } from "motion/react";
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
import { SpotlightCard } from "../public/SpotlightCard";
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
const WhyChooseUsBento = React.lazy(() =>
  import("../public/LandingTrustSections").then((m) => ({
    default: m.WhyChooseUsBento,
  }))
);
const SuccessStoriesSection = React.lazy(() =>
  import("../public/LandingTrustSections").then((m) => ({
    default: m.SuccessStoriesSection,
  }))
);
const TestimonialsAndFaqSection = React.lazy(() =>
  import("../public/LandingTrustSections").then((m) => ({
    default: m.TestimonialsAndFaqSection,
  }))
);
const KishoreganjAreaSeoDirectory = React.lazy(() =>
  import("../public/LandingTrustSections").then((m) => ({
    default: m.KishoreganjAreaSeoDirectory,
  }))
);
import { usePublicTeachers } from "../../hooks/usePublicTeachers";
import { useAreaStats } from "../../hooks/useAreaStats";
import { useBlogPostBySlug, useBlogPosts } from "../../hooks/useBlogPosts";
import { useStore } from "../../store/useStore";
import { Deal } from "../../types";
import { RecentTuitionMarquee } from "../public/RecentTuitionMarquee";
import { TuitionCodeChecker } from "../public/TuitionCodeChecker";
import kishoreganjCampusImg from "../../assets/images/kishoreganj_campus_trust.webp";
const heroMentoringImg = "/images/hero-mentoring.webp";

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

const FALLBACK_MARQUEE_AREAS = [
  { area: "খরমপট্টি", count: 180 },
  { area: "গাইটাল", count: 165 },
  { area: "নগুয়া", count: 140 },
  { area: "বত্রিশ", count: 135 },
  { area: "আলোর মেলা", count: 120 },
  { area: "স্টেশন রোড", count: 110 },
  { area: "উকিলপাড়া", count: 95 },
  { area: "শোলাকিয়া", count: 90 },
];

const AnimatedCountUp: React.FC<{ target: number; suffix?: string }> = ({
  target,
  suffix = "+",
}) => {
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [displayValue, setDisplayValue] = useState<number>(
    shouldReduceMotion ? target : 0
  );

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(target);
      return;
    }
    if (!isInView) return;

    let rafId = 0;
    const duration = 750;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, isInView, shouldReduceMotion]);

  return (
    <span ref={ref}>
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
};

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

  const authLoading = useStore((s) => s.authLoading);
  const isHomeRoute = currentRoute.type === "home";
  const activeBlogSlug = currentRoute.type === "blog-post" ? currentRoute.slug : null;
  const [slugPostResolved, setSlugPostResolved] = useState(false);
  const shouldLoadFullBlogList =
    isHomeRoute || currentRoute.type === "blog" || slugPostResolved;

  const previewTeachers = usePublicTeachers(isHomeRoute && !authLoading);
  const { stats: areaStats } = useAreaStats(true, isHomeRoute && !authLoading);
  const {
    posts: publishedPosts,
    recordBlogView,
  } = useBlogPosts(false, shouldLoadFullBlogList && !authLoading);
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
    <MotionConfig reducedMotion="user">
    <div
      className={cn(
        "min-h-screen w-full bg-[#f8fafc] dark:bg-[#030712] text-slate-900 dark:text-slate-100 selection:bg-emerald-500/25 font-sans overflow-x-clip transition-colors duration-200",
        isDarkMode && "dark"
      )}
    >

      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-rose-600 text-white py-1 text-center text-xs font-semibold">
          অফলাইন: আপনার ইন্টারনেট সংযোগ চেক করুন
        </div>
      )}

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 left-0 right-0 z-50 bg-white/95 dark:bg-[#030712]/94 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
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
            <a
              href="tel:+8801611536951"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="কল করুন: 01611536951"
              title="01611536951"
              className="px-2.5 sm:px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] sm:text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>কল করুন</span>
            </a>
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
          {/* Editorial Hero Section - Balanced 2-Column Split with Midnight Emerald Aura */}
          <section className="relative overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-16 px-4 sm:px-6">
        <div aria-hidden="true" className="tc-hero-aura pointer-events-none absolute inset-0" />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Focused Actions (Immediate paint for fast FCP/LCP) */}
            <div className="lg:col-span-7 flex flex-col justify-center py-1 sm:py-2 min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2.5 sm:mb-3">
                কিশোরগঞ্জ হোম টিউশন মিডিয়া
              </p>

              <h1 className="text-[clamp(1.9rem,4.05vw,3.6rem)] font-bold text-slate-900 dark:text-white leading-[1.2] tracking-tight text-balance mb-3.5 sm:mb-4">
                আপনার সন্তানের জন্য{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  যোগ্য ও যাচাইকৃত
                </span>{" "}
                গৃহশিক্ষক খুঁজুন
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 max-w-xl leading-relaxed mb-6">
                কিশোরগঞ্জের মেডিক্যাল, সরকারি গুরুদয়াল কলেজ ও পাবলিক বিশ্ববিদ্যালয়ের মেধাবী শিক্ষকদের সাথে সরাসরি সংযোগ। শ্রেণি ও বিষয় অনুযায়ী সেরা শিক্ষক পেতে আজই রিকোয়েস্ট করুন।
              </p>

              {/* Focused Action Hierarchy: 2 Primary Buttons + Clear Clickable Secondary Buttons */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => setShowGuardianModal(true)}
                    className="px-6 sm:px-7 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_28px_-8px_rgba(16,185,129,0.5)]"
                  >
                    <Heart className="w-4 h-4" />
                    <span>টিউটর প্রয়োজন</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => {
                      setEditingTeacher(null);
                      setShowTeacherModal(true);
                    }}
                    className="px-5 sm:px-6 py-3.5 bg-white dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-400/50 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <Users className="w-4 h-4 text-slate-500 dark:text-emerald-400" />
                    <span>শিক্ষক হিসেবে যোগ দিন</span>
                  </motion.button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => setShowTeacherStatusModal(true)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 bg-white dark:bg-[#0b1120]/90 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-500/50 rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-2xs group"
                  >
                    <Search className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>সিভি স্ট্যাটাস ও আপডেট</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => navigateTo("/blog")}
                    className="flex-1 sm:flex-initial px-4 py-2.5 bg-white dark:bg-[#0b1120]/90 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-500/50 rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-2xs group"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>টিউশন গাইড</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </motion.button>

                  {onInstall && (
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      onClick={onInstall}
                      className="sm:hidden w-full px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Smartphone size={13} />
                      <span>অ্যাপ ইনস্টল করুন</span>
                    </motion.button>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800/90 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  পরিচয় ও তথ্য যাচাইকৃত
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ১–২টি ডেমো ক্লাস
                </span>
              </div>
            </div>

            {/* Right Editorial Hero Visual (Immediate paint for fast LCP) */}
            <div className="lg:col-span-5 min-w-0">
              <div className="relative h-full min-h-[240px] sm:min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-emerald-500/20 bg-slate-100 dark:bg-[#0b1120] shadow-[0_24px_60px_-24px_rgba(16,185,129,0.22)] group">
                {!heroImgError ? (
                  <img
                    src={heroMentoringImg}
                    alt="অভিজ্ঞ গৃহশিক্ষক ও শিক্ষার্থীর পাঠদানের দৃশ্য"
                    width={720}
                    height={964}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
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

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

                <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 p-3.5 sm:p-4 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-white flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs text-emerald-300 font-semibold">
                      অভিভাবকদের আস্থা
                    </div>
                    <div className="text-xs sm:text-sm font-bold mt-0.5 tabular-nums truncate">
                      {totalDealsCount}+ সফল টিউশন
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 text-amber-400">
                      <Star size={14} fill="currentColor" />
                      <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-white">
                        ৫.০/৫
                      </span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-300">রেটিং</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Animated Metrics Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "সফল টিউশন",
                target: totalDealsCount,
                suffix: "+",
              },
              {
                label: "নিবন্ধিত শিক্ষক",
                target: totalTeachersCount,
                suffix: "+",
              },
              {
                label: "কভারেজ এলাকা",
                target: totalAreasCount,
                suffix: "+",
              },
              {
                label: "গড় সন্তুষ্টি",
                staticValue: "৫.০/৫",
              },
            ].map((metric, idx) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.08 + idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              >
                <SpotlightCard className="p-4 sm:p-5 h-full min-w-0">
                  <div className="text-xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {metric.staticValue ? (
                      metric.staticValue
                    ) : (
                      <AnimatedCountUp
                        target={metric.target ?? 0}
                        suffix={metric.suffix}
                      />
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mt-1">
                    {metric.label}
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Latest Tuition Guide Strip right under Hero */}
      {publishedPosts.length > 0 && (
        <div className="border-y border-slate-200/80 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#080d1a] px-4 sm:px-6 py-3 transition-colors">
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

      {/* Recent Tuition Entries, Processing & Shortlisted Marquee */}
      <RecentTuitionMarquee deals={deals} />

      {/* Public Tuition Code Status Checker */}
      <TuitionCodeChecker deals={deals} />

      {/* Why Choose Us Bento Grid & 3-Step Flow */}
      <Suspense fallback={null}>
        <WhyChooseUsBento onRequestTutor={() => setShowGuardianModal(true)} />
      </Suspense>

      {/* Public Verified Teachers Directory with Interactive Filters */}
      <TeacherPreviewList
        teachers={previewTeachers}
        onRequestTutor={() => setShowGuardianModal(true)}
      />

      {/* Latest Success Stories */}
      <Suspense fallback={null}>
        <SuccessStoriesSection deals={deals} />
      </Suspense>

      {/* Kishoreganj Area Coverage & Smooth Marquee */}
      <section
        id="areas"
        className="py-16 md:py-22 px-4 sm:px-6 bg-slate-50/70 dark:bg-[#060b16] border-y border-slate-200/70 dark:border-slate-800/80 transition-colors"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center mb-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
                এলাকাভিত্তিক কভারেজ
              </p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
                কিশোরগঞ্জ জুড়ে টিউটর নেটওয়ার্ক
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-lg">
                বাসার নিকটবর্তী এলাকার শিক্ষক ম্যাচিংয়ে আমরা অগ্রাধিকার দেই।
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.32, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-[#0b1120]">
                {!campusImgError ? (
                  <img
                    src={kishoreganjCampusImg}
                    alt="কিশোরগঞ্জের শিক্ষাপ্রতিষ্ঠান ও একাডেমিক পরিবেশ"
                    width={800}
                    height={597}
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
            </motion.div>
          </div>

          {/* Smooth Infinite Area Marquee Strip */}
          {(() => {
            const marqueeAreas =
              areaStats.length > 0 ? areaStats : FALLBACK_MARQUEE_AREAS;
            return (
              <div className="relative overflow-hidden group py-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-10 bg-gradient-to-r from-[#f8fafc] dark:from-[#060b16] to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-10 bg-gradient-to-l from-[#f8fafc] dark:from-[#060b16] to-transparent" />
                <div className="animate-tc-marquee gap-3">
                  {marqueeAreas.map((stat) => (
                    <div
                      key={`a-${stat.area}`}
                      className="px-4 py-3 rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-800/90 flex items-center gap-3 shrink-0"
                    >
                      <MapPin
                        size={14}
                        className="text-emerald-600 dark:text-emerald-400 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {stat.area}
                      </span>
                      <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                        {stat.count}+
                      </span>
                    </div>
                  ))}
                  {marqueeAreas.map((stat) => (
                    <div
                      key={`b-${stat.area}`}
                      aria-hidden="true"
                      className="px-4 py-3 rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-800/90 flex items-center gap-3 shrink-0"
                    >
                      <MapPin
                        size={14}
                        className="text-emerald-600 dark:text-emerald-400 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {stat.area}
                      </span>
                      <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                        {stat.count}+
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <Suspense fallback={null}>
            <KishoreganjAreaSeoDirectory onRequestTutor={() => setShowGuardianModal(true)} />
          </Suspense>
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
      <Suspense fallback={null}>
        <TestimonialsAndFaqSection />
      </Suspense>

      {/* Dual Conversion Action Strip */}
      <section className="py-14 md:py-18 px-4 sm:px-6 bg-slate-50/70 dark:bg-[#060b16] border-t border-slate-200/70 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard className="h-full p-6 sm:p-8">
                <div className="h-full flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                      অভিভাবকদের জন্য
                    </p>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
                      সঠিক গৃহশিক্ষক খুঁজে নিন
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      শ্রেণি, বিষয় ও এলাকা জানিয়ে ১ মিনিটে রিকোয়েস্ট পাঠান।
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowGuardianModal(true)}
                    className="self-start px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_10px_24px_-8px_rgba(16,185,129,0.45)]"
                  >
                    <span>টিউটর রিকোয়েস্ট করুন</span>
                    <ArrowRight size={16} />
                  </motion.button>
                </div>
              </SpotlightCard>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.28, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard className="h-full p-6 sm:p-8">
                <div className="h-full flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      শিক্ষকদের জন্য
                    </p>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
                      সিভি জমা বা প্রোফাইল আপডেট
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      নতুন আবেদন করুন অথবা OTP ও পিন দিয়ে তথ্য আপডেট করুন।
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setEditingTeacher(null);
                        setShowTeacherModal(true);
                      }}
                      className="px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>নতুন সিভি জমা দিন</span>
                      <ArrowRight size={16} />
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => setShowTeacherStatusModal(true)}
                      className="px-5 py-3 bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                    >
                      সিভি স্ট্যাটাস ও আপডেট
                    </button>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          </div>
        </div>
      </section>
        </>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="py-12 px-4 sm:px-6 bg-white dark:bg-[#030712] border-t border-slate-200 dark:border-slate-800/80 transition-colors">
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
            showShareConfirmationOnSubmit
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
    </MotionConfig>
  );
};
