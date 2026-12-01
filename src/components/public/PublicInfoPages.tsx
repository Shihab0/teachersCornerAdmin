import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { addDoc, collection } from "firebase/firestore";
import { toast } from "sonner";
import { appId, db, handleFirestoreError, OperationType } from "../../lib/firebase";

export type PublicRoute =
  | "/"
  | "/about"
  | "/contact"
  | "/privacy-policy"
  | "/terms";

interface PublicInfoPagesProps {
  route: Exclude<PublicRoute, "/">;
  onNavigate: (route: PublicRoute) => void;
  onRequestTutor: () => void;
  onJoinTeacher: () => void;
  totalDealsCount: number;
  totalTeachersCount: number;
}

const PAGE_TABS: { route: PublicRoute; label: string }[] = [
  { route: "/about", label: "About Us" },
  { route: "/contact", label: "Contact Us" },
  { route: "/privacy-policy", label: "Privacy Policy" },
  { route: "/terms", label: "Terms & Conditions" },
];

export const PublicInfoPages: React.FC<PublicInfoPagesProps> = ({
  route,
  onNavigate,
  onRequestTutor,
  onJoinTeacher,
  totalDealsCount,
  totalTeachersCount,
}) => {
  return (
    <main className="py-10 sm:py-16 px-4 sm:px-6 bg-[#fdfdfd] dark:bg-[#020617] min-h-[70vh] transition-colors">
      <div className="max-w-5xl mx-auto">
        {/* Clean Breadcrumb & Sub-page Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-10 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer py-1.5"
          >
            <ArrowLeft size={16} />
            <span>হোমপেজে ফিরে যান</span>
          </button>

          <nav
            aria-label="তথ্য ও নীতিমালা মেনু"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800"
          >
            {PAGE_TABS.map((tab) => {
              const active = route === tab.route;
              return (
                <button
                  key={tab.route}
                  type="button"
                  onClick={() => onNavigate(tab.route)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {route === "/about" && (
          <AboutUsContent
            onRequestTutor={onRequestTutor}
            onJoinTeacher={onJoinTeacher}
            onNavigate={onNavigate}
            totalDealsCount={totalDealsCount}
            totalTeachersCount={totalTeachersCount}
          />
        )}

        {route === "/contact" && <ContactUsContent onNavigate={onNavigate} />}

        {route === "/privacy-policy" && <PrivacyPolicyContent onNavigate={onNavigate} />}

        {route === "/terms" && <TermsAndConditionsContent onNavigate={onNavigate} />}
      </div>
    </main>
  );
};

const AboutUsContent: React.FC<{
  onRequestTutor: () => void;
  onJoinTeacher: () => void;
  onNavigate: (route: PublicRoute) => void;
  totalDealsCount: number;
  totalTeachersCount: number;
}> = ({
  onRequestTutor,
  onJoinTeacher,
  onNavigate,
  totalDealsCount,
  totalTeachersCount,
}) => {
  return (
    <article className="space-y-12">
      <header className="space-y-4 max-w-3xl">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
          About Us · আমাদের সম্পর্কে · কিশোরগঞ্জ টিউশন মিডিয়া
        </p>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance leading-[1.18]">
          কিশোরগঞ্জের অভিভাবক ও মেধাবী শিক্ষকদের বিশ্বস্ত সেতুবন্ধন
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
          Teacher&apos;s Corner কিশোরগঞ্জভিত্তিক একটি নির্ভরযোগ্য ও যাচাইকৃত হোম টিউশন মিডিয়া (Home Tuition Platform)। আমাদের লক্ষ্য হলো—প্রতিটি শিক্ষার্থীর শ্রেণি, বিষয় ও মেধার চাহিদা অনুযায়ী সঠিক ও দায়িত্বশীল গৃহশিক্ষক পৌঁছে দেওয়া এবং একই সাথে বিশ্ববিদ্যালয়, মেডিক্যাল ও কলেজের মেধাবী শিক্ষার্থীদের জন্য সম্মানজনক টিউশন নিশ্চিত করা।
        </p>
      </header>

      {/* Key Verifiable Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalDealsCount}+
          </div>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
            সফল টিউশন সম্পন্ন
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            কিশোরগঞ্জ সদর ও আশপাশের এলাকায়
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalTeachersCount}+
          </div>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
            নিবন্ধিত ও যাচাইকৃত শিক্ষক
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            মেডিক্যাল, গুরুদয়াল ও পাবলিক বিশ্ববিদ্যালয়
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-3xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            ১–২টি
          </div>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
            ডেমো ক্লাসের নিশ্চয়তা
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            পড়ানোর মান দেখে চূড়ান্ত সিদ্ধান্ত
          </p>
        </div>
      </section>

      {/* How We Work */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-7 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck size={20} />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              শিক্ষক যাচাইকরণ (Verification Process)
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            আমরা কোনো অপরিচিত বা যাচাইবিহীন প্রোফাইল অনুমোদন করি না। একজন শিক্ষক সিভি জমা দেওয়ার পর আমাদের এডমিন টিম তার বর্তমান শিক্ষাপ্রতিষ্ঠান (যেমন: শহীদ সৈয়দ নজরুল ইসলাম মেডিক্যাল কলেজ, সরকারি গুরুদয়াল কলেজ বা অন্যান্য বিশ্ববিদ্যালয়), এসএসসি/এইচএসসি ফলাফল এবং যোগাযোগের নম্বর যাচাই করে তবেই অনুমোদন দেয়।
          </p>
        </div>

        <div className="p-7 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
            <MapPin size={20} />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              এলাকাভিত্তিক ম্যাচিং (Local Matching)
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            খরমপট্টি, গাইটাল, নগুয়া, বত্রিশ, আলোর মেলা, স্টেশন রোড, উকিলপাড়া, চরশোলাকিয়া ও আশপাশের এলাকাগুলোতে শিক্ষার্থীর বাসার কাছাকাছি অবস্থানরত শিক্ষক নির্বাচন করা হয়—যাতে যাতায়াত সহজ হয় এবং শিক্ষক নিয়মিত ও সময়মতো ক্লাস নিতে পারেন।
          </p>
        </div>
      </section>

      {/* Core Values */}
      <section className="p-7 sm:p-9 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          আমাদের কাজের মূলনীতি
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              01. স্বচ্ছতা (Transparency)
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              অভিভাবকের জন্য ফ্রি রিকোয়েস্ট
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              অভিভাবকরা কোনো চার্জ ছাড়াই টিউটরের চাহিদা জানাতে এবং ডেমো ক্লাস নিতে পারেন।
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              02. নিরাপত্তা (Privacy)
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              তথ্যের পূর্ণ গোপনীয়তা
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              অভিভাবক ও শিক্ষকদের ব্যক্তিগত মোবাইল নম্বর পাবলিক ওয়েবসাইটে প্রকাশ করা হয় না।
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              03. দায়বদ্ধতা (Support)
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              শুরু থেকে শেষ পর্যন্ত সাপোর্ট
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              টিউশন শুরুর পর কোনো সমন্বয় প্রয়োজন হলে আমাদের হেল্পলাইনে সরাসরি সমাধান পাওয়া যায়।
            </p>
          </div>
        </div>
      </section>

      {/* Action Footer Strip */}
      <section className="p-7 sm:p-8 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            আজই আপনার টিউশন যাত্রা শুরু করুন
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            সরাসরি টিউটর রিকোয়েস্ট করুন, শিক্ষক হিসেবে সিভি দিন অথবা আমাদের সাথে কথা বলুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRequestTutor}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Heart size={15} />
            <span>টিউটর প্রয়োজন</span>
          </button>
          <button
            type="button"
            onClick={onJoinTeacher}
            className="px-5 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 hover:border-slate-300 rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Users size={15} />
            <span>শিক্ষক হিসেবে যোগ দিন</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/contact")}
            className="px-4 py-3 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>যোগাযোগ করুন</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </article>
  );
};

const ContactUsContent: React.FC<{
  onNavigate: (route: PublicRoute) => void;
}> = ({ onNavigate }) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("অভিভাবক জিজ্ঞাসা (Guardian Inquiry)");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const digitsPhone = phone.replace(/\D/g, "");
    const localPhone = digitsPhone.startsWith("880")
      ? digitsPhone.slice(2)
      : digitsPhone;
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      toast.error("অনুগ্রহ করে আপনার নাম লিখুন।");
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(localPhone)) {
      toast.error("সঠিক ১১-ডিজিটের মোবাইল নম্বর দিন (০১ দিয়ে শুরু)।");
      return;
    }
    if (!trimmedMessage) {
      toast.error("অনুগ্রহ করে আপনার বার্তা বা জিজ্ঞাসা লিখুন।");
      return;
    }

    setIsSubmitting(true);
    const path = `artifacts/${appId}/public/data/tc_tuition_requests`;
    try {
      await addDoc(
        collection(db, "artifacts", appId, "public", "data", "tc_tuition_requests"),
        {
          guardianName: trimmedName,
          guardianPhone: localPhone,
          studentClass: "Contact Us Inquiry",
          subjects: topic,
          area: "Kishoreganj Contact",
          details: `[Contact Form - ${topic}] ${trimmedMessage}`.slice(0, 950),
          status: "Pending",
          createdAt: Date.now(),
        }
      );
      setSubmitted(true);
      setName("");
      setPhone("");
      setMessage("");
      toast.success("আপনার বার্তা সফলভাবে পাঠানো হয়েছে! আমরা শীঘ্রই যোগাযোগ করব।");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      toast.error("বার্তা পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে ফোনে বা WhatsApp-এ যোগাযোগ করুন।");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <article className="space-y-12">
      <header className="space-y-4 max-w-3xl">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
          Contact Us · যোগাযোগ ও সাপোর্ট · কিশোরগঞ্জ
        </p>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance leading-[1.18]">
          আমাদের সাথে সরাসরি যোগাযোগ করুন
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
          টিউটর রিকোয়েস্ট, সিভি অনুমোদন, ডেমো ক্লাস কিংবা মিডিয়া নীতিমালা সংক্রান্ত যেকোনো প্রশ্নে সরাসরি কল করুন, WhatsApp-এ মেসেজ দিন অথবা নিচের ফরমটি পূরণ করুন।
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Direct Channels */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                সরাসরি হেল্পলাইন (Hotline &amp; WhatsApp)
              </p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                01611-536951
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                অভিভাবক ও শিক্ষক সাপোর্ট নম্বর
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="tel:+8801611536951"
                className="flex-1 min-w-[130px] px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Phone size={15} />
                <span>সরাসরি কল করুন</span>
              </a>
              <a
                href="https://wa.me/8801611536951"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[130px] px-4 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 rounded-xl font-bold text-xs sm:text-sm transition-opacity inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageCircle size={15} />
                <span>WhatsApp মেসেজ</span>
              </a>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  কার্যক্রমের এলাকা (Service Area)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  কিশোরগঞ্জ সদর (খরমপট্টি, গাইটাল, নগুয়া, বত্রিশ, আলোর মেলা, স্টেশন রোড, উকিলপাড়া, শোলাকিয়া) এবং সংলগ্ন সকল এলাকা।
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-start gap-3">
              <Clock size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  সাপোর্ট সময়সূচি (Support Hours)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  প্রতিদিন সকাল ৯:০০ – রাত ১০:০০ টা পর্যন্ত (অনলাইন ফরম ২৪ ঘণ্টা খোলা)।
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-start gap-3">
              <GraduationCap size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  অফিশিয়াল ফেসবুক গ্রুপ
                </h2>
                <a
                  href="https://facebook.com/teacherscorner0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 mt-1 inline-block"
                >
                  facebook.com/teacherscorner0
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Direct Inquiry Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-1">
            সরাসরি বার্তা পাঠান (Send Message)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6">
            আপনার প্রশ্ন বা পরামর্শ লিখে পাঠালে আমাদের এডমিন টিম দ্রুত আপনার নম্বরে যোগাযোগ করবে।
          </p>

          {submitted ? (
            <div className="py-10 px-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                আপনার বার্তা পৌঁছে গেছে!
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                ধন্যবাদ। আমাদের এডমিন টিম আপনার বার্তা পর্যালোচনা করে শীঘ্রই প্রদত্ত মোবাইল নম্বরে যোগাযোগ করবে।
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                আরেকটি বার্তা পাঠান
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    আপনার নাম *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="যেমন: মোঃ রফিকুল ইসলাম"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    মোবাইল নম্বর (১১ ডিজিট) *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-topic"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  যোগাযোগের বিষয় (Topic)
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="অভিভাবক জিজ্ঞাসা (Guardian Inquiry)">
                    অভিভাবক জিজ্ঞাসা (Guardian Inquiry)
                  </option>
                  <option value="টিউটর ও সিভি সাপোর্ট (Tutor Support)">
                    টিউটর ও সিভি সাপোর্ট (Tutor Support)
                  </option>
                  <option value="টিউশন ফি ও নীতিমালা (Policy & Fee)">
                    টিউশন ফি ও নীতিমালা (Policy &amp; Fee)
                  </option>
                  <option value="অভিযোগ বা পরামর্শ (Feedback)">
                    অভিযোগ বা পরামর্শ (Feedback)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  বিস্তারিত বার্তা *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  maxLength={850}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="আপনার এলাকা, প্রশ্ন বা প্রয়োজনীয় তথ্য সংক্ষেপে লিখুন..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("/privacy-policy")}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-4 cursor-pointer"
                >
                  আপনার তথ্য Privacy Policy অনুযায়ী সুরক্ষিত থাকবে
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                  <span>{isSubmitting ? "পাঠানো হচ্ছে..." : "বার্তা পাঠান"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </article>
  );
};

const PrivacyPolicyContent: React.FC<{
  onNavigate: (route: PublicRoute) => void;
}> = ({ onNavigate }) => {
  const sections = [
    {
      num: "01",
      title: "আমরা কী কী তথ্য সংগ্রহ করি (Information We Collect)",
      points: [
        "অভিভাবকদের ক্ষেত্রে: নাম, মোবাইল নম্বর, বাসার এলাকা, শিক্ষার্থীর শ্রেণি, বিষয় এবং টিউশন সংক্রান্ত প্রয়োজনীয় চাহিদা।",
        "শিক্ষকদের ক্ষেত্রে: পূর্ণ নাম, মোবাইল নম্বর, বর্তমান শিক্ষাপ্রতিষ্ঠান/বিভাগ, এসএসসি ও এইচএসসি অ্যাকাডেমিক তথ্য, পছন্দের এলাকা, অভিজ্ঞতা ও প্রোফাইল ছবি।",
        "যোগাযোগ ফরমের ক্ষেত্রে: আপনি স্বেচ্ছায় প্রদত্ত নাম, মোবাইল নম্বর ও জিজ্ঞাসার বিবরণ।",
      ],
    },
    {
      num: "02",
      title: "তথ্যের ব্যবহার ও পাবলিক গোপনীয়তা (How We Use & Protect Data)",
      points: [
        "সংগ্রহ করা তথ্য কেবলমাত্র উপযুক্ত গৃহশিক্ষক ও অভিভাবকের মধ্যে নিরাপদ সংযোগ স্থাপন (Tuition Matching) ও সেবা প্রদানের কাজে ব্যবহৃত হয়।",
        "অভিভাবকদের ব্যক্তিগত মোবাইল নম্বর ও ঠিকানা কখনোই পাবলিক ওয়েবসাইটে প্রকাশ করা হয় না।",
        "শিক্ষকদের ব্যক্তিগত মোবাইল নম্বর পাবলিক ডিরেক্টরিতে দেখানো হয় না; এবং মহিলা শিক্ষকদের নিরাপত্তার স্বার্থে পাবলিক তালিকায় তাদের ব্যক্তিগত ছবি গোপন রাখা হয়।",
        "আমরা কখনোই ব্যবহারকারীদের ব্যক্তিগত তথ্য বা ফোন নম্বর তৃতীয় কোনো মার্কেটিং বা বাণিজ্যিক প্রতিষ্ঠানের কাছে বিক্রি বা শেয়ার করি না।",
      ],
    },
    {
      num: "03",
      title: "OTP ভেরিফিকেশন ও অ্যাকাউন্ট নিরাপত্তা (OTP & PIN Security)",
      points: [
        "শিক্ষকরা নিজের সিভি (CV) স্ট্যাটাস দেখতে বা তথ্য পরিবর্তন করতে চাইলে ৪-ডিজিটের SMS OTP যাচাইকরণের মাধ্যমে নিরাপদে ড্যাশবোর্ডে প্রবেশ করতে পারেন।",
        "OTP ছাড়া দ্রুত লগইনের জন্য ব্যবহৃত ৪-ডিজিটের ড্যাশবোর্ড পিন (PIN) কেবল আপনার নিজস্ব সিভি অ্যাক্সেসের জন্য সংরক্ষিত থাকে।",
      ],
    },
    {
      num: "04",
      title: "কুকিজ ও ব্রাউজার স্টোরেজ (Cookies & Local Storage)",
      points: [
        "ওয়েবসাইটের Dark/Light মোড পছন্দ মনে রাখা এবং দ্রুত পেজ লোড করার জন্য সীমিত ব্রাউজার Local Storage ব্যবহার করা হয়। এতে কোনো সংবেদনশীল ব্যক্তিগত তথ্য সংরক্ষণ করা হয় না।",
      ],
    },
    {
      num: "05",
      title: "তথ্য সংশোধন ও মুছে ফেলার অধিকার (Your Rights)",
      points: [
        "নিবন্ধিত শিক্ষকরা যেকোনো সময় হোমপেজের 'সিভি স্ট্যাটাস ও আপডেট' অপশন থেকে নিজের প্রোফাইলের তথ্য হালনাগাদ করতে পারবেন।",
        "কোনো অভিভাবক বা শিক্ষক তার প্রোফাইল বা অনুরোধের তথ্য স্থায়ীভাবে মুছে ফেলতে চাইলে আমাদের Contact Us পেজ অথবা 01611-536951 নম্বরে যোগাযোগ করে অনুরোধ করতে পারবেন।",
      ],
    },
  ];

  return (
    <article className="space-y-10 max-w-4xl">
      <header className="space-y-4">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
          Privacy Policy · তথ্য সুরক্ষা নীতি · সর্বশেষ হালনাগাদ ২০২৬
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance leading-[1.2]">
          ব্যবহারকারীর তথ্যের গোপনীয়তা ও সুরক্ষা নীতিমালা
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Teacher&apos;s Corner কিশোরগঞ্জে অভিভাবক, শিক্ষার্থী ও শিক্ষকদের ব্যক্তিগত তথ্যের নিরাপত্তা ও গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। এই Privacy Policy-তে আমরা কীভাবে আপনার তথ্য সংগ্রহ, সংরক্ষণ ও সুরক্ষিত রাখি তা স্পষ্টভাবে উল্লেখ করা হলো।
        </p>
      </header>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {sections.map((section) => (
          <section key={section.num} className="py-7 space-y-3">
            <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {section.num}.
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {section.title}
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
              {section.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          তথ্য সুরক্ষা সংক্রান্ত যেকোনো প্রশ্নে আমাদের সাথে সরাসরি কথা বলুন।
        </p>
        <button
          type="button"
          onClick={() => onNavigate("/contact")}
          className="px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-xs sm:text-sm hover:opacity-90 transition-opacity whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Contact Us পেজে যান
        </button>
      </footer>
    </article>
  );
};

const TermsAndConditionsContent: React.FC<{
  onNavigate: (route: PublicRoute) => void;
}> = ({ onNavigate }) => {
  const sections = [
    {
      num: "01",
      title: "সেবার পরিধি (Scope of Service)",
      points: [
        "Teacher's Corner কিশোরগঞ্জ একটি স্থানীয় টিউশন ম্যাচিং মিডিয়া (Tuition Media), যা অভিভাবক ও যাচাইকৃত শিক্ষকদের মধ্যে যোগাযোগ স্থাপন করে দেয়।",
        "অভিভাবক ও শিক্ষকদের প্রদত্ত তথ্যের ভিত্তিতে আমরা উপযুক্ত ম্যাচিং করে দিই, তবে উভয় পক্ষের ব্যক্তিগত আচরণ ও সরাসরি সম্মানী লেনদেনে নিজ নিজ দায়িত্বশীলতা প্রযোজ্য হবে।",
      ],
    },
    {
      num: "02",
      title: "অভিভাবকদের জন্য নিয়মাবলি ও ডেমো ক্লাস (Guardians & Demo Class Policy)",
      points: [
        "অভিভাবকদের জন্য টিউটর রিকোয়েস্ট করা ও উপযুক্ত শিক্ষকের তথ্য পাওয়া সম্পূর্ণ ফ্রি—কোনো অগ্রিম বা সার্ভিস চার্জ প্রযোজ্য নয়।",
        "টিউশন চূড়ান্ত করার আগে অভিভাবক ১–২টি ডেমো ক্লাস (Trial/Demo Class) দেখে শিক্ষকের পড়ানোর মান ও আচরণ যাচাই করে নিতে পারবেন।",
        "ডেমো ক্লাস পছন্দ হলে শিক্ষকের সাথে আলোচনা করে মাসিক সম্মানী (Monthly Salary), সপ্তাহে পড়ানোর দিন ও সময় চূড়ান্ত করতে হবে।",
        "কোনো কারণে ডেমো ক্লাসে শিক্ষক পছন্দ না হলে আমাদের জানালে বিকল্প যোগ্য শিক্ষক প্রদানের চেষ্টা করা হবে।",
      ],
    },
    {
      num: "03",
      title: "শিক্ষকদের জন্য টিউশন মিডিয়া ও পেমেন্ট নীতিমালা (Tutor Media & Commission Policy)",
      points: [
        "টিউশন কনফার্ম হওয়ার পর টিউশন মিডিয়ার পূর্বনির্ধারিত শর্ত অনুযায়ী প্রথম মাসের সম্মানী থেকে নির্ধারিত মিডিয়া ফি/কমিশন (সাধারণত প্রথম মাসের সম্মানীর নির্ধারিত অংশ) পরিশোধ করতে হবে।",
        "অভিভাবকের কাছ থেকে পাওয়া টিউশন নিশ্চিত হওয়ার পর এডমিনের অনুমতি ব্যতীত ব্যক্তিগতভাবে টিউশনের শর্ত গোপন করা বা মিডিয়া ফি এড়িয়ে যাওয়া নীতিমালার পরিপন্থী।",
        "কোনো যৌক্তিক কারণে অভিভাবক টিউশন শুরু হওয়ার প্রথম কয়েক দিনের মধ্যেই বন্ধ করে দিলে, উভয় পক্ষের সাথে কথা বলে ন্যায়সঙ্গত সমন্বয় করা হবে।",
        "শিক্ষকদের নিয়মিত সময়মতো উপস্থিত থাকা, শালীন পোশাক ও অভিভাবকের সাথে পেশাদার আচরণ বজায় রাখা বাধ্যতামূলক।",
      ],
    },
    {
      num: "04",
      title: "তথ্যের সত্যতা ও প্রোফাইল বাতিলকরণ (Verification & Account Action)",
      points: [
        "সিভি জমা দেওয়ার সময় নাম, শিক্ষাপ্রতিষ্ঠান, বিভাগ ও ফলাফলের সঠিক তথ্য প্রদান করতে হবে।",
        "কোনো শিক্ষক বা ব্যবহারকারী ভুয়া পরিচয়, ভুল অ্যাকাডেমিক তথ্য বা অসদাচরণের সাথে জড়িত প্রমাণিত হলে Teacher's Corner কোনো পূর্ব নোটিশ ছাড়াই তার প্রোফাইল বাতিল বা ব্লক করার অধিকার সংরক্ষণ করে।",
      ],
    },
    {
      num: "05",
      title: "শর্তাবলি পরিবর্তন (Updates to Terms)",
      points: [
        "সেবার মানোন্নয়নের প্রয়োজনে Teacher's Corner যেকোনো সময় এই শর্তাবলি হালনাগাদ করতে পারে। হালনাগাদকৃত শর্তাবলি এই পেজে প্রকাশের সাথে সাথে কার্যকর হিসেবে গণ্য হবে।",
      ],
    },
  ];

  return (
    <article className="space-y-10 max-w-4xl">
      <header className="space-y-4">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
          Terms &amp; Conditions · ব্যবহারের শর্তাবলি · টিউশন মিডিয়া নীতিমালা
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance leading-[1.2]">
          Teacher&apos;s Corner সেবা ও টিউশন মিডিয়া শর্তাবলি
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          আমাদের ওয়েবসাইট ও টিউশন মিডিয়া সেবা ব্যবহার করার মাধ্যমে অভিভাবক ও শিক্ষক উভয় পক্ষ নিচের স্বচ্ছ নীতিমালা ও শর্তাবলিতে সম্মতি প্রদান করছেন বলে গণ্য হবে।
        </p>
      </header>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {sections.map((section) => (
          <section key={section.num} className="py-7 space-y-3">
            <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {section.num}.
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {section.title}
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
              {section.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          মিডিয়া ফি বা শর্তাবলি সম্পর্কে বিস্তারিত জানতে সরাসরি যোগাযোগ করুন।
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("/privacy-policy")}
            className="px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-4 cursor-pointer"
          >
            Privacy Policy পড়ুন
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/contact")}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            যোগাযোগ করুন
          </button>
        </div>
      </footer>
    </article>
  );
};
