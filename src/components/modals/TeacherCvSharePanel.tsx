import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Send,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { Teacher } from "../../types";
import {
  INBOX_OPENED_GUIDANCE,
  MESSENGER_INBOX_BASE_URL,
  buildMessengerInboxUrl,
  canNativeShareSampleFiles,
  copyTextToClipboard,
  downloadTeacherPhoto,
  formatTeacherCvForFacebook,
  isFacebookInAppBrowser,
  launchDirectMessengerInbox,
  shareTeacherPhotosViaNativeSheet,
} from "../../lib/cvFacebookShare";

interface TeacherCvSharePanelProps {
  teacher: Partial<Teacher>;
  isUpdate?: boolean;
  profilePhotoFile?: File | null;
  idCardPhotoFile?: File | null;
  compact?: boolean;
  onClose?: () => void;
  closeLabel?: string;
}

interface AttachedPhotoItem {
  key: "profile" | "idcard";
  label: string;
  filename: string;
  previewSrc: string;
  source: File | string;
}

export const TeacherCvSharePanel: React.FC<TeacherCvSharePanelProps> = ({
  teacher,
  isUpdate = false,
  profilePhotoFile = null,
  idCardPhotoFile = null,
  compact = false,
  onClose,
  closeLabel = "সম্পন্ন / বন্ধ করুন",
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [downloadedPhotos, setDownloadedPhotos] = useState<Record<string, boolean>>({});
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [isSharingNative, setIsSharingNative] = useState(false);
  const [inboxOpenedUrl, setInboxOpenedUrl] = useState<string | null>(null);

  const isInAppFb = useMemo(() => isFacebookInAppBrowser(), []);
  const supportsNativeFileShare = useMemo(() => canNativeShareSampleFiles(), []);
  const formattedCv = useMemo(
    () => formatTeacherCvForFacebook(teacher, isUpdate),
    [teacher, isUpdate]
  );

  const { url: directMessengerUrl } = useMemo(
    () => buildMessengerInboxUrl(formattedCv),
    [formattedCv]
  );

  const attachedPhotos = useMemo<AttachedPhotoItem[]>(() => {
    const items: AttachedPhotoItem[] = [];
    if (profilePhotoFile || teacher.photoUrl) {
      items.push({
        key: "profile",
        label: "প্রোফাইল ছবি",
        filename: "teacher-profile-photo.jpg",
        previewSrc: teacher.photoUrl || "",
        source: profilePhotoFile || teacher.photoUrl || "",
      });
    }
    if (idCardPhotoFile || teacher.studentIdUrl) {
      items.push({
        key: "idcard",
        label: "স্টুডেন্ট আইডি কার্ড",
        filename: "teacher-student-id.jpg",
        previewSrc: teacher.studentIdUrl || "",
        source: idCardPhotoFile || teacher.studentIdUrl || "",
      });
    }
    return items;
  }, [profilePhotoFile, idCardPhotoFile, teacher.photoUrl, teacher.studentIdUrl]);

  const handleCopyOnly = async () => {
    const ok = await copyTextToClipboard(formattedCv);
    if (ok) {
      setIsCopied(true);
      toast.success("আপনার ফরম্যাটেড সিভি কপি হয়েছে!");
      setTimeout(() => setIsCopied(false), 2500);
    } else {
      toast.error("কপি করা যায়নি, অনুগ্রহ করে টেক্সটটি সিলেক্ট করে কপি করুন।");
    }
  };

  const handleDownloadSinglePhoto = async (photo: AttachedPhotoItem) => {
    setDownloadingKey(photo.key);
    try {
      const ok = await downloadTeacherPhoto(photo.source, photo.filename);
      if (ok) {
        setDownloadedPhotos((prev) => ({ ...prev, [photo.key]: true }));
        toast.success(`${photo.label} ডাউনলোড হয়েছে!`);
      } else {
        toast.error(`${photo.label} ডাউনলোড করা যায়নি।`);
      }
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadAllPhotos = async () => {
    if (attachedPhotos.length === 0) return;
    setIsDownloadingAll(true);
    try {
      let successCount = 0;
      for (let i = 0; i < attachedPhotos.length; i++) {
        const photo = attachedPhotos[i];
        const ok = await downloadTeacherPhoto(photo.source, photo.filename);
        if (ok) {
          successCount += 1;
          setDownloadedPhotos((prev) => ({ ...prev, [photo.key]: true }));
        }
        if (i < attachedPhotos.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 260));
        }
      }
      if (successCount > 0) {
        toast.success(
          `${successCount}টি ছবি ডাউনলোড হয়েছে! মেসেঞ্জার ইনবক্সে গিয়ে গ্যালারি থেকে অ্যাটাচ করুন।`
        );
      } else {
        toast.error("ছবি ডাউনলোড করা যায়নি।");
      }
    } finally {
      setIsDownloadingAll(false);
    }
  };

  const handleOpenDirectInbox = async () => {
    const { inboxUrl, wasTruncated, clipboardPromise } =
      launchDirectMessengerInbox(formattedCv);
    setInboxOpenedUrl(inboxUrl);

    const copied = await clipboardPromise;
    if (copied) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    }

    if (wasTruncated) {
      toast.info(
        "সিভি বড় হওয়ায় ইনবক্সে সংক্ষিপ্ত অংশ বসেছে; পূর্ণ সিভি ক্লিপবোর্ডে কপি করা হয়েছে।"
      );
    } else if (attachedPhotos.length > 0) {
      toast.success(
        "মেসেঞ্জার ইনবক্স ওপেন হয়েছে! ডাউনলোড করা ছবি অ্যাটাচ করে সেন্ড করুন।"
      );
    } else {
      toast.success("মেসেঞ্জার ইনবক্স ওপেন হয়েছে! টেক্সটটি সেন্ড করুন।");
    }
  };

  const handleNativePhotoShare = async () => {
    setIsSharingNative(true);
    try {
      const copied = await copyTextToClipboard(formattedCv);
      if (copied) {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 3000);
      }
      const outcome = await shareTeacherPhotosViaNativeSheet({
        teacher,
        formattedCv,
        profilePhotoFile,
        idCardPhotoFile,
      });
      if (outcome === "shared") {
        toast.success("শেয়ার মেনু ওপেন হয়েছে! Messenger নির্বাচন করে পাঠান।");
      } else if (outcome === "unsupported") {
        toast.info(
          "এই ব্রাউজারে ফাইল শেয়ার সাপোর্ট করছে না; ছবি ডাউনলোড করে ইনবক্সে অ্যাটাচ করুন।"
        );
      }
    } finally {
      setIsSharingNative(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Submission Success Header */}
      {!compact && (
        <div className="flex items-start gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div className="min-w-0">
            <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {isUpdate
                ? "আপনার সিভির তথ্য সফলভাবে আপডেট হয়েছে"
                : "আপনার সিভি সফলভাবে জমা হয়েছে"}
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              নিচের বাটনে ক্লিক করলে সরাসরি আমাদের পেজের মেসেঞ্জার ইনবক্স ওপেন হবে এবং সিভির টেক্সট সেখানে প্রি-ফিল হয়ে যাবে।
            </p>
          </div>
        </div>
      )}

      {/* Facebook In-App Browser Warning Banner */}
      {isInAppFb && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100 flex items-start gap-2.5"
        >
          <AlertTriangle
            size={18}
            className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
          />
          <div className="text-xs leading-relaxed space-y-1">
            <p className="font-bold">
              আপনি ফেসবুক ইন-অ্যাপ ব্রাউজার থেকে সাইটটি খুলেছেন
            </p>
            <p className="text-amber-900/90 dark:text-amber-200/90">
              সরাসরি মেসেঞ্জার ইনবক্স ওপেন করতে ও ছবি ডাউনলোড করতে উপরের ডান পাশের মেনু (⋮) থেকে{" "}
              <span className="font-bold">
                &quot;Open in Chrome / External Browser&quot;
              </span>{" "}
              নির্বাচন করুন।
            </p>
          </div>
        </div>
      )}

      {/* One-Tap Photo Download Section (0, 1, or 2 Photos) */}
      {attachedPhotos.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <ImageIcon
                size={14}
                className="text-emerald-600 dark:text-emerald-400 shrink-0"
              />
              <span>
                সংযুক্ত ছবি ({attachedPhotos.length}টি) — ইনবক্সে অ্যাটাচ করতে ডাউনলোড করুন
              </span>
            </span>

            {attachedPhotos.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAllPhotos}
                disabled={isDownloadingAll}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-slate-700 text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {isDownloadingAll ? (
                  <Loader2 size={13} className="animate-spin shrink-0" />
                ) : (
                  <Download size={13} className="shrink-0" />
                )}
                <span>সব ছবি ডাউনলোড করুন</span>
              </button>
            )}
          </div>

          <div
            className={
              attachedPhotos.length === 1
                ? "grid grid-cols-1 gap-3"
                : "grid grid-cols-1 sm:grid-cols-2 gap-3"
            }
          >
            {attachedPhotos.map((photo) => {
              const isDone = Boolean(downloadedPhotos[photo.key]);
              const isBusy = downloadingKey === photo.key;
              return (
                <div
                  key={photo.key}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#030712] overflow-hidden flex flex-col"
                >
                  {photo.previewSrc && (
                    <div className="h-24 w-full bg-slate-100 dark:bg-slate-900">
                      <img
                        src={photo.previewSrc}
                        alt={photo.label}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {photo.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadSinglePhoto(photo)}
                      disabled={isBusy || isDownloadingAll}
                      className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isDone
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                          : "bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 size={13} className="animate-spin shrink-0" />
                      ) : isDone ? (
                        <Check size={13} className="shrink-0" />
                      ) : (
                        <Download size={13} className="shrink-0" />
                      )}
                      <span>{isDone ? "ডাউনলোড হয়েছে" : "ডাউনলোড"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
          <ImageIcon
            size={14}
            className="text-emerald-600 dark:text-emerald-400 shrink-0"
          />
          <span>কোনো ছবি সংযুক্ত করা হয়নি — শুধু টেক্সট সিভি সরাসরি ইনবক্সে বসবে।</span>
        </div>
      )}

      {/* Formatted Bengali Text CV Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            ফরম্যাটেড সিভি প্রিভিউ (ইনবক্সে অটো-ফিল হবে)
          </span>
          <button
            type="button"
            onClick={handleCopyOnly}
            className="min-h-[36px] px-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isCopied ? <Check size={13} /> : <Copy size={13} />}
            <span>{isCopied ? "কপি হয়েছে" : "ব্যাকআপ কপি"}</span>
          </button>
        </div>

        <pre className="w-full max-h-52 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#030712] p-3.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200 font-sans">
          {formattedCv}
        </pre>
      </div>

      {/* Direct Messenger Inbox Guidance Banner */}
      {inboxOpenedUrl && (
        <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 text-xs text-emerald-950 dark:text-emerald-100 space-y-2 leading-relaxed">
          <p className="font-semibold">{INBOX_OPENED_GUIDANCE}</p>
          {attachedPhotos.length > 0 && (
            <p className="text-emerald-900/90 dark:text-emerald-200/90">
              ছবি পাঠাতে মেসেঞ্জার চ্যাটের গ্যালারি আইকনে ক্লিক করে ডাউনলোড করা{" "}
              {attachedPhotos.map((p) => p.label).join(" ও ")} সিলেক্ট করে সেন্ড করুন।
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <a
              href={inboxOpenedUrl || directMessengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400 underline underline-offset-4"
            >
              <span>আবার মেসেঞ্জার ইনবক্স ওপেন করুন</span>
              <ExternalLink size={13} />
            </a>
            <a
              href={MESSENGER_INBOX_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:underline"
            >
              <MessageCircle size={12} />
              <span>m.me/teacherscorner0</span>
            </a>
          </div>
        </div>
      )}

      {/* Primary & Secondary Actions */}
      <div className="pt-1 flex flex-col gap-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleOpenDirectInbox}
            className="flex-1 min-h-[48px] px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_-8px_rgba(16,185,129,0.5)] whitespace-nowrap"
          >
            <Send size={16} className="shrink-0" />
            <span>Send CV to Facebook Page</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {closeLabel}
            </button>
          )}
        </div>

        {attachedPhotos.length > 0 && supportsNativeFileShare && (
          <button
            type="button"
            onClick={handleNativePhotoShare}
            disabled={isSharingNative}
            className="w-full min-h-[44px] px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {isSharingNative ? (
              <Loader2 size={14} className="animate-spin shrink-0" />
            ) : (
              <Share2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>বিকল্প: মোবাইলের শেয়ার মেনু দিয়ে ছবি পাঠান</span>
          </button>
        )}
      </div>
    </div>
  );
};
