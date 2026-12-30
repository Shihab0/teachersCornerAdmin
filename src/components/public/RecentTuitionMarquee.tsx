import React, { useMemo } from "react";
import { CheckCircle2, Clock, Sparkles, UserCheck } from "lucide-react";
import { Deal } from "../../types";

interface RecentTuitionMarqueeProps {
  deals: Deal[];
}

type MarqueeStatus = "Processing" | "Shortlisted" | "Confirmed" | "Running";

interface MarqueeEntry {
  key: string;
  name: string;
  status: MarqueeStatus;
  location?: string;
  tuitionId?: string;
  sortTime: number;
}

const EXCLUDED_NAMES = new Set([
  "এখনো সিলেক্ট হয়নি",
  "এখনো সিলেক্ট হয়নি",
  "n/a",
  "-",
]);

const STATUS_META: Record<
  MarqueeStatus,
  {
    label: string;
    textClass: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  Processing: {
    label: "প্রসেসিং",
    textClass: "text-sky-700 dark:text-sky-400",
    Icon: Clock,
  },
  Shortlisted: {
    label: "শর্টলিস্টেড",
    textClass: "text-amber-700 dark:text-amber-400",
    Icon: UserCheck,
  },
  Confirmed: {
    label: "কনফার্মড",
    textClass: "text-emerald-700 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
  Running: {
    label: "রানিং",
    textClass: "text-emerald-700 dark:text-emerald-400",
    Icon: Sparkles,
  },
};

const isValidDisplayName = (raw?: string): string | null => {
  const cleaned = (raw || "").trim();
  if (!cleaned || EXCLUDED_NAMES.has(cleaned.toLowerCase())) return null;
  return cleaned;
};

export const RecentTuitionMarquee: React.FC<RecentTuitionMarqueeProps> = ({ deals }) => {
  const trackItems = useMemo(() => {
    const sortedDeals = [...(deals || [])].sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );

    const activeEntries: MarqueeEntry[] = [];
    const confirmedEntries: MarqueeEntry[] = [];

    for (const deal of sortedDeals) {
      if (deal.tuitionStatus === "Rejected" || deal.tuitionStatus === "Cancelled") {
        continue;
      }

      const sortTime = deal.updatedAt || deal.createdAt || 0;
      const tutorName = isValidDisplayName(deal.tutorName);
      let hasShortlistEntry = false;

      if (deal.isShortlisted && Array.isArray(deal.shortlistedNames)) {
        const seenShortlist = new Set<string>();
        for (let idx = 0; idx < deal.shortlistedNames.length; idx++) {
          const name = isValidDisplayName(deal.shortlistedNames[idx]);
          if (!name) continue;
          const lower = name.toLowerCase();
          if (seenShortlist.has(lower)) continue;
          seenShortlist.add(lower);
          hasShortlistEntry = true;

          activeEntries.push({
            key: `${deal.id}-sl-${idx}`,
            name,
            status: "Shortlisted",
            location: deal.location,
            tuitionId: deal.tuitionId,
            sortTime,
          });
        }
      }

      if (tutorName) {
        const status: MarqueeStatus =
          deal.tuitionStatus === "Confirmed"
            ? "Confirmed"
            : deal.tuitionStatus === "Running"
              ? "Running"
              : "Processing";

        const entry: MarqueeEntry = {
          key: `${deal.id}-main`,
          name: tutorName,
          status,
          location: deal.location,
          tuitionId: deal.tuitionId,
          sortTime,
        };

        if (status === "Processing") {
          activeEntries.push(entry);
        } else {
          confirmedEntries.push(entry);
        }
      } else if (deal.tuitionStatus === "Processing" && !hasShortlistEntry) {
        activeEntries.push({
          key: `${deal.id}-pending`,
          name: "টিউটর খোঁজা হচ্ছে",
          status: "Processing",
          location: deal.location,
          tuitionId: deal.tuitionId,
          sortTime,
        });
      }
    }

    const pickedActive = activeEntries.slice(0, 10);
    const remainingSlots = Math.max(0, 10 - pickedActive.length);
    const pickedConfirmed = confirmedEntries.slice(0, remainingSlots);
    const recentEntries = [...pickedActive, ...pickedConfirmed].sort(
      (a, b) => b.sortTime - a.sortTime
    );

    if (recentEntries.length === 0) return [];

    // Ensure enough items for a smooth, gapless -50% infinite marquee loop when < 8 entries exist
    const repeated: MarqueeEntry[] = [];
    const minCount = 8;
    while (repeated.length < Math.max(recentEntries.length, minCount)) {
      repeated.push(...recentEntries);
      if (repeated.length >= 20) break;
    }

    return repeated;
  }, [deals]);

  if (trackItems.length === 0) return null;

  const renderEntry = (
    entry: MarqueeEntry,
    keyPrefix: string,
    index: number,
    ariaHidden?: boolean
  ) => {
    const meta = STATUS_META[entry.status] || STATUS_META.Processing;
    const StatusIcon = meta.Icon;

    return (
      <div
        key={`${keyPrefix}-${entry.key}-${index}`}
        aria-hidden={ariaHidden}
        className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-800/90 flex items-center gap-3 shrink-0"
      >
        <StatusIcon size={14} className={`${meta.textClass} shrink-0`} />
        <div className="flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap">
          <span className="font-bold text-slate-900 dark:text-white">{entry.name}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className={`font-semibold text-xs ${meta.textClass}`}>{meta.label}</span>
          {entry.location && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {entry.location}
              </span>
            </>
          )}
          {entry.tuitionId && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {entry.tuitionId}
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      id="recent-tuitions"
      aria-label="সাম্প্রতিক টিউশন যারা পেয়েছে"
      className="py-5 sm:py-6 px-4 sm:px-6 bg-slate-50/80 dark:bg-[#060b16] border-b border-slate-200/80 dark:border-slate-800/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            সাম্প্রতিক টিউশন যারা পেয়েছে
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            প্রসেসিং · শর্টলিস্টেড · কনফার্মড
          </span>
        </div>

        <div className="relative overflow-hidden group py-0.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-10 bg-gradient-to-r from-[#f8fafc] dark:from-[#060b16] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-10 bg-gradient-to-l from-[#f8fafc] dark:from-[#060b16] to-transparent"
          />

          <div className="animate-tc-marquee gap-3">
            {trackItems.map((entry, idx) => renderEntry(entry, "a", idx))}
            {trackItems.map((entry, idx) => renderEntry(entry, "b", idx, true))}
          </div>
        </div>
      </div>
    </section>
  );
};
