import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  MapPin,
  BookOpen,
  User,
  Loader2,
  X,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { COLLECTIONS } from "../../constants";
import { Deal } from "../../types";

interface TuitionCodeCheckerProps {
  deals: Deal[];
}

interface PublicLookupResult {
  id: string;
  tuitionId: string;
  tuitionStatus: Deal["tuitionStatus"];
  location: string;
  studentClass: string;
  tutorName: string;
  isShortlisted?: boolean;
  shortlistedNames: string[];
}

const EXCLUDED_NAMES = new Set([
  "এখনো সিলেক্ট হয়নি",
  "এখনো সিলেক্ট হয়নি",
  "n/a",
  "-",
]);

const BENGALI_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function toAsciiDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] || d);
}

function buildTuitionCodeCandidates(raw: string): string[] {
  const cleaned = toAsciiDigits(raw).trim().toUpperCase().replace(/\s+/g, " ");
  if (!cleaned) return [];

  const compact = cleaned.replace(/\s+/g, "");
  const candidates = new Set<string>();
  candidates.add(cleaned);
  candidates.add(compact);

  const digitsOnly = compact.replace(/^TC[-_/\s]*/i, "");
  if (digitsOnly) {
    candidates.add(`TC-${digitsOnly}`);
    candidates.add(`tc-${digitsOnly}`);
    candidates.add(digitsOnly);
  }

  return Array.from(candidates).slice(0, 10);
}

function getCleanFullName(raw?: string): string | null {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned || EXCLUDED_NAMES.has(cleaned.toLowerCase())) return null;
  return cleaned;
}

function getUniqueNames(names: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const clean = getCleanFullName(raw);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function mapDealToResult(data: Partial<Deal> & { id: string }): PublicLookupResult {
  const isClosed =
    data.tuitionStatus === "Rejected" || data.tuitionStatus === "Cancelled";
  const shortlistArray =
    !isClosed && Array.isArray(data.shortlistedNames)
      ? getUniqueNames(data.shortlistedNames)
      : [];

  return {
    id: data.id,
    tuitionId: (data.tuitionId || "").trim(),
    tuitionStatus: data.tuitionStatus || "Processing",
    location: (data.location || "").trim(),
    studentClass: (data.studentClass || "").trim(),
    // Strictly never store or display tutor names for closed/rejected/cancelled deals
    tutorName: isClosed ? "" : (getCleanFullName(data.tutorName) || ""),
    isShortlisted: isClosed ? false : Boolean(data.isShortlisted),
    shortlistedNames: shortlistArray,
  };
}

export const TuitionCodeChecker: React.FC<TuitionCodeCheckerProps> = ({
  deals,
}) => {
  const [codeInput, setCodeInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [result, setResult] = useState<PublicLookupResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSearchedCode, setLastSearchedCode] = useState("");

  const handleClear = () => {
    setCodeInput("");
    setHasSearched(false);
    setResult(null);
    setErrorMsg(null);
    setLastSearchedCode("");
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setErrorMsg("অনুগ্রহ করে একটি টিউশন কোড লিখুন (যেমন: TC-302)।");
      setHasSearched(false);
      setResult(null);
      return;
    }

    const candidates = buildTuitionCodeCandidates(trimmed);
    if (candidates.length === 0) return;

    setIsSearching(true);
    setErrorMsg(null);
    setHasSearched(false);
    setResult(null);
    setLastSearchedCode(toAsciiDigits(trimmed).toUpperCase());

    try {
      const candidateSet = new Set(candidates.map((c) => c.toUpperCase()));
      const localMatch = (deals || []).find((d) =>
        candidateSet.has((d.tuitionId || "").trim().toUpperCase())
      );

      if (localMatch) {
        setResult(mapDealToResult(localMatch));
        setHasSearched(true);
        return;
      }

      const publicRef = collection(db, COLLECTIONS.DEALS_PUBLIC);
      const q = query(publicRef, where("tuitionId", "in", candidates), limit(3));
      const snap = await getDocs(q);

      if (!snap.empty) {
        const docSnap = snap.docs[0];
        setResult(
          mapDealToResult({
            id: docSnap.id,
            ...(docSnap.data() as Partial<Deal>),
          })
        );
      } else {
        setResult(null);
      }
      setHasSearched(true);
    } catch {
      setErrorMsg("স্ট্যাটাস যাচাই করতে সাময়িক সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।");
    } finally {
      setIsSearching(false);
    }
  };

  const renderResultCard = (item: PublicLookupResult) => {
    const isClosed =
      item.tuitionStatus === "Rejected" || item.tuitionStatus === "Cancelled";
    const isAssigned =
      item.tuitionStatus === "Confirmed" || item.tuitionStatus === "Running";

    const mainTutorName = isClosed ? null : getCleanFullName(item.tutorName);
    const shortlistNames =
      !isClosed && item.isShortlisted ? item.shortlistedNames : [];
    const displayNames = isClosed
      ? []
      : getUniqueNames([mainTutorName || undefined, ...shortlistNames]);
    const hasAnyName = displayNames.length > 0;
    const isShortlistedOnly =
      !isAssigned && !isClosed && !mainTutorName && shortlistNames.length > 0;
    const isProcessingWithName =
      !isAssigned && !isClosed && Boolean(mainTutorName);

    const statusConfig = isAssigned
      ? {
          Icon: CheckCircle2,
          title: "টিউশনটি দেওয়া হয়েছে",
          sub: item.tuitionStatus === "Running" ? "চলমান" : "কনফার্মড",
          accentText: "text-emerald-700 dark:text-emerald-400",
          accentBorder: "border-emerald-200 dark:border-emerald-500/30",
          accentBg: "bg-emerald-50/70 dark:bg-emerald-500/10",
        }
      : isClosed
        ? {
            Icon: XCircle,
            title: "টিউশনটি বন্ধ হয়েছে",
            sub: "Update Closed",
            accentText: "text-rose-700 dark:text-rose-400",
            accentBorder: "border-rose-200 dark:border-rose-500/30",
            accentBg: "bg-rose-50/70 dark:bg-rose-500/10",
          }
        : isShortlistedOnly
          ? {
              Icon: UserCheck,
              title: "টিউশনটি শর্টলিস্টেড",
              sub: `শর্টলিস্ট (${shortlistNames.length})`,
              accentText: "text-amber-700 dark:text-amber-400",
              accentBorder: "border-amber-200 dark:border-amber-500/30",
              accentBg: "bg-amber-50/70 dark:bg-amber-500/10",
            }
          : isProcessingWithName
            ? {
                Icon: Clock,
                title: "টিউশনটি প্রসেসিংয়ে আছে",
                sub:
                  shortlistNames.length > 0
                    ? `প্রসেসিং · শর্টলিস্ট (${shortlistNames.length})`
                    : "প্রসেসিং",
                accentText: "text-indigo-700 dark:text-indigo-400",
                accentBorder: "border-indigo-200 dark:border-indigo-500/30",
                accentBg: "bg-indigo-50/70 dark:bg-indigo-500/10",
              }
            : {
                Icon: Clock,
                title: "টিউশনটি এখনো খালি আছে",
                sub: "খালি আছে",
                accentText: "text-sky-700 dark:text-sky-400",
                accentBorder: "border-sky-200 dark:border-sky-500/30",
                accentBg: "bg-sky-50/70 dark:bg-sky-500/10",
              };

    const StatusIcon = statusConfig.Icon;

    return (
      <motion.div
        key={item.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`mt-4 rounded-xl border ${statusConfig.accentBorder} ${statusConfig.accentBg} px-4 py-3.5 sm:px-5 sm:py-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <StatusIcon
              size={20}
              className={`${statusConfig.accentText} shrink-0 mt-0.5`}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={`text-sm sm:text-base font-bold ${statusConfig.accentText}`}>
                  {statusConfig.title}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-wider">
                  {item.tuitionId}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {item.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    <span>{item.location}</span>
                  </span>
                )}
                {item.location && item.studentClass && (
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                )}
                {item.studentClass && (
                  <span className="inline-flex items-center gap-1">
                    <BookOpen size={13} className="text-slate-400 shrink-0" />
                    <span>{item.studentClass}</span>
                  </span>
                )}
                {(item.location || item.studentClass) && (
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                )}
                <span className="inline-flex items-center gap-1 min-w-0">
                  <User size={13} className="text-slate-400 shrink-0" />
                  {isClosed ? (
                    <span className="font-semibold italic text-rose-700 dark:text-rose-300">
                      Update Closed
                    </span>
                  ) : hasAnyName ? (
                    <span className="font-semibold text-slate-900 dark:text-white break-words">
                      {displayNames.join(", ")}
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-400">
                      {isAssigned ? "নির্ধারিত হয়েছে" : "টিউটর খোঁজা হচ্ছে"}
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          <span
            className={`text-xs font-bold ${statusConfig.accentText} sm:text-right shrink-0 pl-8 sm:pl-0`}
          >
            {statusConfig.sub}
          </span>
        </div>
      </motion.div>
    );
  };

  return (
    <section
      id="check-tuition"
      aria-label="টিউশন কোড স্ট্যাটাস চেকার"
      className="px-4 sm:px-6 py-7 sm:py-9 bg-slate-50/80 dark:bg-[#060b16] border-b border-slate-200/80 dark:border-slate-800/80 transition-colors"
    >
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-4 sm:p-6"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                টিউশন কোড দিয়ে স্ট্যাটাস দেখুন
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                টিউশনটি কাউকে দেওয়া হয়েছে নাকি এখনো খালি আছে তা সাথে সাথে যাচাই করুন।
              </p>
            </div>

            <form
              onSubmit={handleCheck}
              className="flex items-stretch gap-2 w-full md:w-auto md:min-w-[340px]"
            >
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="যেমন: TC-302 বা 302"
                  aria-label="টিউশন কোড"
                  maxLength={32}
                  autoComplete="off"
                  className="w-full min-h-[44px] pl-9 pr-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#060b16] text-sm font-mono uppercase tracking-wider text-slate-900 dark:text-white placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors"
                />
                {codeInput && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="মুছে ফেলুন"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSearching}
                className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {isSearching ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>খুঁজছি...</span>
                  </>
                ) : (
                  <span>দেখুন</span>
                )}
              </button>
            </form>
          </div>

          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300"
              >
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            {!errorMsg && hasSearched && result && renderResultCard(result)}

            {!errorMsg && hasSearched && !result && (
              <motion.div
                key="not-found"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 px-4 py-3.5 flex items-start gap-2.5"
              >
                <AlertCircle
                  size={17}
                  className="text-slate-500 dark:text-slate-400 shrink-0 mt-0.5"
                />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    “{lastSearchedCode}” কোডের কোনো টিউশন পাওয়া যায়নি।
                  </p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                    কোডটি সঠিক কিনা যাচাই করুন (যেমন: TC-302 অথবা শুধু 302)।
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};
