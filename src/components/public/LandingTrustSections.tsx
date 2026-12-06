import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Quote,
  BookOpen,
  ArrowRight,
  Send,
  UserCheck,
  Sparkles,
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
      className="py-14 md:py-20 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mb-8 sm:mb-10"
        >
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
            কেন টিচার্স কর্নার
          </p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            যাচাইকৃত শিক্ষক ও সহজ ম্যাচিং
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* 01. Verified Teacher Profiles */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 overflow-hidden grid grid-cols-1 md:grid-cols-2"
          >
            <div className="p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                  01. যাচাইকৃত প্রোফাইল
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug mb-2">
                  অ্যাকাডেমিক ও পরিচয় যাচাই
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  মেডিক্যাল, গুরুদয়াল ও বিশ্ববিদ্যালয়ের শিক্ষার্থীদের তথ্য যাচাই করে অনুমোদন দেওয়া হয়।
                </p>
              </div>

              <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>এসএসসি · এইচএসসি · অনার্স</span>
                <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              </div>
            </div>

            <div className="relative min-h-[200px] md:min-h-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              {!imgError ? (
                <img
                  src={studyEnvironmentImg}
                  alt="পাঠ্যবই ও পড়ার রুটিনসহ পড়াশোনার প্রস্তুতি"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                  <BookOpen size={28} className="text-emerald-600 mb-2" />
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    যত্নশীল পাঠদান
                  </span>
                </div>
              )}
            </div>
          </motion.div>

          {/* 02. Demo Class Assurance */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.3, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -2 }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 sm:p-7 flex flex-col justify-between gap-5"
          >
            <div>
              <p className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                02. ডেমো ক্লাস
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2">
                ক্লাস দেখে চূড়ান্ত সিদ্ধান্ত
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                শুরুর আগে ১–২টি ট্রায়াল ক্লাস দেখে শিক্ষকের মান যাচাইয়ের সুযোগ।
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestTutor}
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer self-start group"
            >
              <span>ডেমো ক্লাস রিকোয়েস্ট</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </motion.div>

          {/* 03. Clean 3-Step Flow */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.3, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-5 sm:p-7"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
              {[
                {
                  step: "০১",
                  icon: Send,
                  title: "চাহিদা জানান",
                  note: "শ্রেণি, বিষয় ও এলাকা দিন।",
                },
                {
                  step: "০২",
                  icon: UserCheck,
                  title: "শিক্ষক বাছাই",
                  note: "সেরা প্রোফাইল ম্যাচিং করা হয়।",
                },
                {
                  step: "০৩",
                  icon: Sparkles,
                  title: "ডেমো ও শুরু",
                  note: "ট্রায়াল ক্লাস শেষে নিয়মিত পড়া।",
                },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <item.icon size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                        ধাপ {item.step}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {item.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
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
      className="py-14 md:py-20 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-xl mb-8"
        >
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
            সাম্প্রতিক সাফল্য
          </p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            সর্বশেষ সফল টিউশন
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recentDeals.map((deal, idx) => (
              <motion.div
                key={deal.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.28, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -2 }}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 hover:border-emerald-500/40 transition-colors flex flex-col justify-between gap-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span className="font-mono tabular-nums font-bold">
                      ID: {deal.tuitionId}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 size={13} />
                      সম্পন্ন
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {deal.tutorName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
                    {deal.studentClass || "নির্ধারিত"}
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
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center lg:justify-end"
          >
            <TuitionUpdatePost deals={deals} hideDownload={true} />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const GUARDIAN_TESTIMONIALS = [
  {
    name: "মোঃ কামরুল ইসলাম",
    role: "অভিভাবক · খরমপট্টি",
    quote:
      "দশম শ্রেণির গণিত ও পদার্থবিজ্ঞানের জন্য আবেদন করার পরদিনই মেডিক্যালের চমৎকার টিউটরের ডেমো ক্লাস পাই।",
  },
  {
    name: "সাবিনা ইয়াসমিন",
    role: "অভিভাবক · গাইটাল",
    quote:
      "মেয়ের পড়াশোনার জন্য যাচাইকৃত মহিলা টিউটর পেয়ে আমরা পুরোপুরি নিশ্চিন্ত হয়েছি।",
  },
  {
    name: "রাফিউজ্জামান তানভীর",
    role: "টিউটর · গুরুদয়াল কলেজ",
    quote:
      "মোবাইল নম্বর ও OTP ভেরিফিকেশনেই ড্যাশবোর্ড থেকে সিভির তথ্য সহজেই আপডেট করতে পারি।",
  },
];

const FAQ_ITEMS = [
  {
    q: "অভিভাবকদের কি কোনো ফি দিতে হয়?",
    a: "না, অভিভাবকদের জন্য টিউটর রিকোয়েস্ট ও খোঁজা সম্পূর্ণ ফ্রি। মাসিক সম্মানী আলোচনা সাপেক্ষে ঠিক হয়।",
  },
  {
    q: "ডেমো ক্লাসের সুযোগ আছে কি?",
    a: "হ্যাঁ, চূড়ান্ত করার আগে ১–২টি ডেমো ক্লাস দেখে শিক্ষকের পড়ানোর ধরন যাচাই করতে পারবেন।",
  },
  {
    q: "কিশোরগঞ্জের কোন এলাকায় সেবা পাওয়া যায়?",
    a: "খরমপট্টি, গাইটাল, নগুয়া, বত্রিশ, আলোর মেলা, স্টেশন রোড, উকিলপাড়াসহ পুরো কিশোরগঞ্জ সদরে।",
  },
  {
    q: "জমা দেওয়া সিভি আপডেট করব কীভাবে?",
    a: "'সিভি স্ট্যাটাস ও আপডেট'-এ মোবাইল নম্বর ও OTP দিয়ে নিজেই ড্যাশবোর্ড থেকে তথ্য আপডেট করা যায়।",
  },
  {
    q: "প্রতিবার লগইনে কি OTP লাগবে?",
    a: "না, প্রথমবার ভেরিফাই করে ৪-ডিজিটের পিন সেট করলে পরবর্তীতে পিন দিয়েই প্রবেশ করা যায়।",
  },
];

export const TestimonialsAndFaqSection: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="py-14 md:py-20 px-4 sm:px-6 bg-white dark:bg-[#020617] transition-colors"
    >
      <div className="max-w-7xl mx-auto space-y-16">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl mb-8"
          >
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
              অভিজ্ঞতা ও মতামত
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              অভিভাবক ও শিক্ষকদের কথা
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {GUARDIAN_TESTIMONIALS.map((item, idx) => (
              <motion.figure
                key={item.name}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.28, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -2 }}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <Quote size={17} className="text-emerald-600 dark:text-emerald-400" />
                  <blockquote className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>
                <figcaption className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.role}
                  </div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-10 border-t border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
              সাধারণ জিজ্ঞাসা
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              সচরাচর জিজ্ঞাসিত প্রশ্ন
            </h2>
          </div>

          <div className="lg:col-span-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-3.5">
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
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pt-2 pb-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-6">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
  { bn: "খরমপট্টি", en: "Khorompotti" },
  { bn: "গাইটাল", en: "Gaital" },
  { bn: "নগুয়া", en: "Nagua" },
  { bn: "বত্রিশ", en: "Botrish" },
  { bn: "আলোর মেলা", en: "Alor Mela" },
  { bn: "স্টেশন রোড", en: "Station Road" },
  { bn: "উকিলপাড়া ও শোলাকিয়া", en: "Ukilpara & Sholakia" },
  { bn: "মেডিক্যাল ও গুরুদয়াল", en: "SSMC & Gurudayal" },
];

const TUITION_PROGRAMS = [
  {
    title: "Class 1–8 · বাংলা ও ইংরেজি মাধ্যম",
    detail: "সব বিষয়, ইংরেজি ও বেসিক গণিত।",
  },
  {
    title: "SSC & HSC · বিজ্ঞান ও বাণিজ্য",
    detail: "Physics, Chemistry, Math, Biology ও Accounting.",
  },
  {
    title: "Admission & Cadet Coaching",
    detail: "ক্যাডেট, মেডিক্যাল ও বিশ্ববিদ্যালয় প্রস্তুতি।",
  },
];

export const KishoreganjAreaSeoDirectory: React.FC<{
  onRequestTutor: () => void;
}> = ({ onRequestTutor }) => {
  const [showAreas, setShowAreas] = useState(false);

  return (
    <div className="mt-8 pt-7 border-t border-slate-200/80 dark:border-slate-800 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TUITION_PROGRAMS.map((prog, idx) => (
          <motion.div
            key={prog.title}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.25, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800"
          >
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {prog.title}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {prog.detail}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowAreas((prev) => !prev)}
          aria-expanded={showAreas}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <span>{showAreas ? "এলাকার তালিকা লুকান" : "কিশোরগঞ্জের সব এলাকা দেখুন"}</span>
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${showAreas ? "rotate-180" : ""}`}
          />
        </button>

        <button
          type="button"
          onClick={onRequestTutor}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer group"
        >
          <span>আপনার এলাকার টিউটর খুঁজুন</span>
          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showAreas && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {KISHOREGANJ_AREAS.map((area) => (
                <div
                  key={area.en}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs"
                >
                  <div className="font-bold text-slate-900 dark:text-white truncate">
                    {area.bn}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {area.en}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
