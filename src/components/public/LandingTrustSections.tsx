import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Quote,
  BookOpen,
  ArrowRight,
  GraduationCap,
} from "lucide-react";
import { Deal } from "../../types";
import { TuitionUpdatePost } from "../stats/TuitionUpdatePost";
import studyEnvironmentImg from "../../assets/images/study_environment_bento_1795926172555.jpg";

export const WhyChooseUsBento: React.FC<{ onRequestTutor: () => void }> = ({
  onRequestTutor,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="why-us"
      className="py-16 md:py-24 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
              কেন আমাদের পছন্দ করবেন
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              সঠিক শিক্ষক বাছাইয়ে পরিচ্ছন্ন ও যাচাইকৃত মাধ্যম
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-md">
            আমরা শুধু টিউটর খুঁজে দেই না—শিক্ষার্থীর শ্রেণি, বিষয় এবং এলাকার সাথে সামঞ্জস্য রেখে যাচাইকৃত শিক্ষক নিশ্চিত করি।
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 01. Marquee Wide Card */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                  01. যাচাইকৃত শিক্ষক প্রোফাইল
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug mb-3">
                  প্রতিটি শিক্ষকের অ্যাকাডেমিক ও পরিচয় যাচাই
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  কিশোরগঞ্জের মেডিক্যাল, সরকারি গুরুদয়াল কলেজ ও পাবলিক বিশ্ববিদ্যালয়ের শিক্ষার্থীদের শিক্ষাজীবন ও পরিচয়পত্র যাচাই করেই প্যানেলে অনুমোদন দেওয়া হয়।
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>এসএসসি · এইচএসসি · অনার্স/মেডিক্যাল তথ্য যাচাই</span>
                <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              </div>
            </div>

            <div className="relative min-h-[220px] md:min-h-full bg-slate-200 dark:bg-slate-800">
              {!imgError ? (
                <img
                  src={studyEnvironmentImg}
                  alt="পাঠ্যবই ও পড়ার রুটিনসহ পড়াশোনার প্রস্তুতি"
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                  <BookOpen size={28} className="text-emerald-600 mb-2" />
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    পরিকল্পিত ও যত্নশীল পাঠদান
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 02. Demo Class Assurance */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                02. ডেমো ক্লাস সুবিধা
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-3">
                ক্লাস দেখে চূড়ান্ত সিদ্ধান্ত
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                টিউশন শুরুর আগে ১–২টি ট্রায়াল ক্লাসের মাধ্যমে শিক্ষকের পড়ানোর ধরন যাচাই করে নেওয়ার সুযোগ রয়েছে।
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestTutor}
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer self-start"
            >
              <span>ডেমো ক্লাসের জন্য রিকোয়েস্ট করুন</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* 03. Local Kishoreganj Matching */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                03. এলাকাভিত্তিক দ্রুত ম্যাচিং
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                কিশোরগঞ্জের প্রতিটি এলাকায় কভারেজ
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                খরমপট্টি, গাইটাল, বত্রিশ, নগুয়া, আলোর মেলা ও স্টেশন রোডসহ কিশোরগঞ্জের সকল এলাকায় কাছাকাছি শিক্ষক পাওয়া যায়।
              </p>
            </div>
          </div>

          {/* 04. Direct Self-Service OTP Panel & Tips */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-6 sm:p-8">
            <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              04. অভিভাবকদের জন্য ৩ ধাপের সহজ প্রক্রিয়া
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-5">
              যেভাবে কয়েক ঘণ্টার মধ্যেই উপযুক্ত শিক্ষক পাবেন
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-200/80 dark:border-slate-800">
              <div>
                <span className="text-xs font-mono tabular-nums font-bold text-slate-400">
                  ধাপ ০১
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  চাহিদা জমা দিন
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  শ্রেণি, বিষয়, এলাকা ও সুবিধাজনক সময় জানিয়ে সহজ ফরমটি পূরণ করুন।
                </p>
              </div>

              <div>
                <span className="text-xs font-mono tabular-nums font-bold text-slate-400">
                  ধাপ ০২
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  যোগ্য টিউটর নির্বাচন
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  আমাদের টিম আপনার চাহিদার সাথে মিল রেখে সেরা শিক্ষকদের প্রোফাইল যাচাই করে যোগাযোগ করবে।
                </p>
              </div>

              <div>
                <span className="text-xs font-mono tabular-nums font-bold text-slate-400">
                  ধাপ ০৩
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  ডেমো ক্লাস ও শুরু
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  সরাসরি শিক্ষকের সাথে কথা বলে ডেমো ক্লাসের পর নিয়মিত পাঠদান শুরু করুন।
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const SuccessStoriesSection: React.FC<{ deals: Deal[] }> = ({ deals }) => {
  if (!deals || deals.length === 0) return null;

  const recentDeals = deals.slice(0, 4);

  return (
    <section
      id="success"
      className="py-16 md:py-24 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
              সাম্প্রতিক সাফল্য · লাইভ টিউশন রেকর্ড
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              সর্বশেষ সফল টিউশন ম্যাচিং
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            আমাদের মাধ্যমে সাম্প্রতিক সময়ে যে টিউশনগুলো সফলভাবে শুরু হয়েছে তার বাস্তব চিত্র।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Structured Editorial Success Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recentDeals.map((deal) => (
              <div
                key={deal.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span className="font-mono tabular-nums font-bold">
                      ID: {deal.tuitionId}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 size={13} />
                      সফল ম্যাচিং
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {deal.tutorName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
                    শ্রেণি: {deal.studentClass || "নির্ধারিত"}
                    {deal.subjects ? ` · ${deal.subjects}` : ""}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">{deal.location || "কিশোরগঞ্জ"}</span>
                  </span>
                  {deal.confirmDate && (
                    <span className="font-mono tabular-nums shrink-0">
                      {deal.confirmDate}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Live Tuition Update Poster Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <TuitionUpdatePost deals={deals} hideDownload={true} />
          </div>
        </div>
      </div>
    </section>
  );
};

const GUARDIAN_TESTIMONIALS = [
  {
    name: "মোঃ কামরুল ইসলাম",
    role: "অভিভাবক · খরমপট্টি, কিশোরগঞ্জ",
    quote:
      "দশম শ্রেণির গণিত ও পদার্থবিজ্ঞানের জন্য অভিজ্ঞ শিক্ষক খুঁজছিলাম। এখানে আবেদন করার পরদিনই মেডিক্যালের একজন চমৎকার শিক্ষকের ডেমো ক্লাস পাই, এখন ছেলে নিয়মিত ভালো করছে।",
  },
  {
    name: "সাবিনা ইয়াসমিন",
    role: "অভিভাবক · গাইটাল, কিশোরগঞ্জ",
    quote:
      "মেয়ের পড়াশোনার জন্য নির্ভরযোগ্য মহিলা টিউটর পাওয়া কঠিন ছিল। Teacher's CORNER-এর মাধ্যমে যাচাইকৃত একজন শিক্ষিকা পেয়ে আমরা পুরোপুরি নিশ্চিন্ত।",
  },
  {
    name: "রাফিউজ্জামান তানভীর",
    role: "টিউটর · সরকারি গুরুদয়াল কলেজ",
    quote:
      "আগে সিভির কোনো তথ্য আপডেট করতে হলে এডমিনকে কল করতে হতো। এখন মোবাইল নম্বর ও OTP ভেরিফিকেশনের মাধ্যমে নিজেই ড্যাশবোর্ড থেকে তথ্য আপডেট করতে পারি।",
  },
];

const FAQ_ITEMS = [
  {
    q: "টিউটর পেতে অভিভাবকদের কি কোনো চার্জ বা ফি দিতে হয়?",
    a: "না, অভিভাবকদের জন্য টিউটর রিকোয়েস্ট করা ও পছন্দের শিক্ষক খুঁজে পাওয়া সম্পূর্ণ ফ্রি। শিক্ষকের মাসিক সম্মানী আলোচনা সাপেক্ষে নির্ধারিত হয়।",
  },
  {
    q: "টিউশন শুরু করার আগে কি ডেমো ক্লাস নেওয়ার সুযোগ আছে?",
    a: "হ্যাঁ, চূড়ান্ত করার আগে শিক্ষার্থী ও অভিভাবক ১–২টি ডেমো ক্লাস দেখে শিক্ষকের পড়ানোর ধরন যাচাই করে নিতে পারবেন।",
  },
  {
    q: "কিশোরগঞ্জের কোন কোন এলাকায় টিউটর সেবা পাওয়া যায়?",
    a: "কিশোরগঞ্জ সদর (খরমপট্টি, গাইটাল, নগুয়া, বত্রিশ, আলোর মেলা, স্টেশন রোড, উকিলপাড়া) সহ নিকটবর্তী সকল এলাকাতেই আমাদের শিক্ষক পুল সক্রিয় রয়েছে।",
  },
  {
    q: "শিক্ষক হিসেবে সিভি জমা দেওয়ার পর তথ্য পরিবর্তন করব কীভাবে?",
    a: "হোম পেজের 'সিভি স্ট্যাটাস ও আপডেট' বাটনে ক্লিক করে আপনার মোবাইল নম্বর দিয়ে সার্চ করুন। এরপর 'Need Update' বাটনে ক্লিক করে OTP যাচাই করে নিলেই ড্যাশবোর্ড থেকে সিভি আপডেট করতে পারবেন।",
  },
  {
    q: "একবার OTP ভেরিফাই করলে কি প্রতিবার OTP লাগবে?",
    a: "না। প্রথমবার OTP দিয়ে ভেরিফাই করার পর আপনি একটি ৪-ডিজিটের ড্যাশবোর্ড পিন সেট করতে পারবেন—পরবর্তীতে সেই পিন দিয়েই OTP ছাড়াই লগইন করা যাবে।",
  },
];

export const TestimonialsAndFaqSection: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="py-16 md:py-24 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto space-y-20">
        {/* Testimonials Grid */}
        <div>
          <div className="max-w-xl mb-10">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
              অভিভাবক ও শিক্ষকদের মতামত
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              আমাদের সেবা নিয়ে বাস্তব অভিজ্ঞতা
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {GUARDIAN_TESTIMONIALS.map((item) => (
              <figure
                key={item.name}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <Quote size={18} className="text-emerald-600 dark:text-emerald-400" />
                  <blockquote className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>
                <figcaption className="pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.role}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        {/* Interactive FAQ Accordion */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-10 border-t border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
              সাধারণ জিজ্ঞাসা (FAQ)
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              সচরাচর জিজ্ঞাসিত প্রশ্ন ও উত্তর
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              টিউটর নির্বাচন, ডেমো ক্লাস বা সিভি আপডেট সংক্রান্ত সাধারণ প্রশ্নগুলোর উত্তর এখানেই পাবেন।
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer group"
                  >
                    <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                      {item.q}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-emerald-600 dark:text-emerald-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-6">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

const KISHOREGANJ_AREAS = [
  { bn: "খরমপট্টি", en: "Khorompotti", note: "সদর ও মূল আবাসিক এলাকা" },
  { bn: "গাইটাল", en: "Gaital", note: "শিক্ষক পাড়া ও আবাসিক এলাকা" },
  { bn: "নগুয়া", en: "Nagua", note: "নগুয়া বটতলা ও সংলগ্ন এলাকা" },
  { bn: "বত্রিশ", en: "Botrish", note: "মণিপুরঘাট ও বত্রিশ রোড" },
  { bn: "আলোর মেলা", en: "Alor Mela", note: "কলেজ ও স্কুল সংলগ্ন এলাকা" },
  { bn: "স্টেশন রোড", en: "Station Road", note: "কিশোরগঞ্জ রেলওয়ে স্টেশন" },
  { bn: "উকিলপাড়া ও চরশোলাকিয়া", en: "Ukilpara & Sholakia", note: "শহরের কেন্দ্রস্থল" },
  { bn: "মেডিক্যাল ও গুরুদয়াল এলাকা", en: "SSMC & Gurudayal", note: "ক্যাম্পাস সংলগ্ন এলাকা" },
];

const TUITION_PROGRAMS = [
  {
    title: "Class 1–8 · বাংলা ও ইংরেজি মাধ্যম",
    detail: "সব বিষয়, ইংরেজি গ্রামার, বেসিক গণিত ও নিয়মিত স্কুল পরীক্ষার প্রস্তুতি।",
  },
  {
    title: "SSC & HSC · বিজ্ঞান ও বাণিজ্য",
    detail: "Physics, Chemistry, Higher Math, Biology, Accounting ও Finance-এর বিষয়ভিত্তিক টিউটর।",
  },
  {
    title: "Admission & Cadet Coaching",
    detail: "ক্যাডেট কলেজ, মেডিক্যাল ও বিশ্ববিদ্যালয় ভর্তি প্রস্তুতির অভিজ্ঞ মেন্টর।",
  },
];

export const KishoreganjAreaSeoDirectory: React.FC<{
  onRequestTutor: () => void;
}> = ({ onRequestTutor }) => {
  return (
    <div className="mt-10 pt-10 border-t border-slate-200/80 dark:border-slate-800 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
            Kishoreganj Tuition Directory · এলাকা ও বিষয়ভিত্তিক সেবা
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            Home Tutor in Kishoreganj — বাংলা ও ইংরেজি মাধ্যম
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            কিশোরগঞ্জ শহরের যেকোনো প্রান্তে আপনার সন্তানের শ্রেণি ও বিষয় অনুযায়ী যাচাইকৃত গৃহশিক্ষক পেতে আমাদের টিউশন ডিরেক্টরি থেকে অনুরোধ পাঠাতে পারেন।
          </p>
          <button
            type="button"
            onClick={onRequestTutor}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer pt-1"
          >
            <span>আপনার এলাকার টিউটর খুঁজুন</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {KISHOREGANJ_AREAS.map((area) => (
            <div
              key={area.en}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {area.bn} · <span className="font-semibold text-slate-500 dark:text-slate-400">{area.en}</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {area.note}
                </div>
              </div>
              <MapPin size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* Subject & Class Coverage Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 dark:border-slate-800">
        {TUITION_PROGRAMS.map((prog) => (
          <div
            key={prog.title}
            className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800"
          >
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {prog.title}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              {prog.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

