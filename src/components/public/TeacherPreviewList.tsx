import React, { useMemo, useState } from "react";
import { GraduationCap, Star, ShieldCheck, ArrowRight } from "lucide-react";
import { Teacher } from "../../types";
import { resolveTeacherGender } from "../../lib/utils";
import { FemaleAvatarPlaceholder, MaleAvatarPlaceholder } from "../ui/AvatarPlaceholder";

interface TeacherPreviewCardProps {
  teacher: Teacher;
}

const TeacherPreviewCard: React.FC<TeacherPreviewCardProps> = ({ teacher }) => {
  const gender = resolveTeacherGender(teacher);
  const isFemale = gender === "Female";
  const displayRating = teacher.rating ? Number(teacher.rating).toFixed(1) : "5.0";
  const honoursSubject = teacher.education?.honours?.subject;
  const collegeName = teacher.collegeName || "কিশোরগঞ্জ";

  return (
    <article className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition-colors duration-200 flex flex-col justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
          {isFemale ? (
            <FemaleAvatarPlaceholder className="w-full h-full object-cover" />
          ) : teacher.photoUrl ? (
            <img
              src={teacher.photoUrl}
              alt={teacher.name || "যাচাইকৃত শিক্ষক"}
              className="w-full h-full object-cover"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : (
            <MaleAvatarPlaceholder className="w-full h-full object-cover" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {teacher.name || "শিক্ষক"}
            </h3>
            <ShieldCheck
              size={14}
              className="text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-label="যাচাইকৃত প্রোফাইল"
            />
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
            <GraduationCap size={12} className="text-slate-400 shrink-0" />
            <span className="truncate">{collegeName}</span>
          </p>
        </div>
      </div>

      {/* Zero-Pill Metadata Footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate font-medium">
          {honoursSubject ? honoursSubject : "সাধারণ বিষয়সমূহ"}
          {teacher.experience ? ` · ${teacher.experience}` : ""}
        </span>

        <span className="inline-flex items-center gap-1 shrink-0 font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
          <Star size={12} className="fill-amber-400 text-amber-500" />
          {displayRating}
        </span>
      </div>
    </article>
  );
};

interface TeacherPreviewListProps {
  teachers: Teacher[];
  onRequestTutor?: () => void;
}

type FilterKey = "all" | "male" | "female";

export const TeacherPreviewList: React.FC<TeacherPreviewListProps> = ({
  teachers,
  onRequestTutor,
}) => {
  const [genderFilter, setGenderFilter] = useState<FilterKey>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  const availableSubjects = useMemo(() => {
    const counts = new Map<string, number>();
    teachers.forEach((t) => {
      const subj = t.education?.honours?.subject?.trim();
      if (subj) {
        counts.set(subj, (counts.get(subj) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([subj]) => subj);
  }, [teachers]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const gender = resolveTeacherGender(t);
      if (genderFilter === "male" && gender !== "Male") return false;
      if (genderFilter === "female" && gender !== "Female") return false;
      if (subjectFilter !== "all") {
        const subj = t.education?.honours?.subject?.trim() || "";
        if (subj !== subjectFilter) return false;
      }
      return true;
    });
  }, [teachers, genderFilter, subjectFilter]);

  if (!teachers || teachers.length === 0) {
    return null;
  }

  return (
    <section
      id="tutors"
      className="py-16 md:py-24 px-4 sm:px-6 bg-slate-50/70 dark:bg-slate-900/30 border-y border-slate-200/70 dark:border-slate-800/70 transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        {/* Editorial Section Header + Segmented Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide mb-2">
              সেরা টিউটর পুল · যাচাইকৃত প্রোফাইল
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              আমাদের যাচাইকৃত শিক্ষকবৃন্দ
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
              কিশোরগঞ্জের বিভিন্ন কলেজ ও বিশ্ববিদ্যালয়ের অভিজ্ঞ ও যাচাইকৃত গৃহশিক্ষকদের সাম্প্রতিক তালিকা।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Gender Filter Tabs */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/90 rounded-xl"
              role="group"
              aria-label="শিক্ষক ফিল্টার"
            >
              {[
                { id: "all" as FilterKey, label: "সকল শিক্ষক" },
                { id: "male" as FilterKey, label: "পুরুষ শিক্ষক" },
                { id: "female" as FilterKey, label: "মহিলা শিক্ষক" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenderFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    genderFilter === tab.id
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Subject Filter Tabs (only if subjects exist) */}
            {availableSubjects.length > 0 && (
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/90 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSubjectFilter("all")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subjectFilter === "all"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  সব বিষয়
                </button>
                {availableSubjects.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubjectFilter(subj)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[140px] truncate cursor-pointer ${
                      subjectFilter === subj
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Teacher Grid or Empty Filter State */}
        {filteredTeachers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredTeachers.map((teacher) => (
              <TeacherPreviewCard key={teacher.id} teacher={teacher} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              নির্বাচিত ফিল্টারে এই মুহূর্তে কোনো শিক্ষক তালিকাভুক্ত নেই।
            </p>
            <button
              type="button"
              onClick={() => {
                setGenderFilter("all");
                setSubjectFilter("all");
              }}
              className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
            >
              সব শিক্ষক দেখুন
            </button>
          </div>
        )}

        {/* Contextual Action Link */}
        {onRequestTutor && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200/80 dark:border-slate-800">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              আপনার এলাকার ও ক্লাসের উপযোগী নির্দিষ্ট বিষয়ের শিক্ষক পেতে সরাসরি রিকোয়েস্ট করতে পারেন।
            </p>
            <button
              type="button"
              onClick={onRequestTutor}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>আপনার পছন্দের টিউটর খুঁজুন</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
