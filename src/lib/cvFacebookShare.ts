import { Teacher } from "../types";

export const FACEBOOK_PAGE_USERNAME = "teacherscorner0";
export const FACEBOOK_PAGE_URL = `https://www.facebook.com/${FACEBOOK_PAGE_USERNAME}`;
export const MESSENGER_INBOX_BASE_URL = `https://m.me/${FACEBOOK_PAGE_USERNAME}`;

export const INBOX_OPENED_GUIDANCE =
  "আমাদের ফেসবুক পেজের মেসেঞ্জার ইনবক্স ওপেন হয়েছে! ইনবক্সে টেক্সট সরাসরি বসে থাকলে সেন্ড করুন; কোনো ডিভাইসে না বসলে পেস্ট (Paste) করুন (টেক্সট ব্যাকআপ হিসেবে কপি হয়েছে)।";

const MAX_ENCODED_TEXT_LENGTH = 4500;

export function isFacebookInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /\b(FBAN|FBAV|FB_IAB)\b/i.test(ua);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    if (typeof document !== "undefined") {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    // Ignore clipboard fallback error
  }

  return false;
}

export function openUrlInNewTab(url: string): void {
  if (typeof document === "undefined") return;
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function buildMessengerInboxUrl(formattedCv: string): {
  url: string;
  wasTruncated: boolean;
} {
  const fullEncoded = encodeURIComponent(formattedCv);
  if (fullEncoded.length <= MAX_ENCODED_TEXT_LENGTH) {
    return {
      url: `${MESSENGER_INBOX_BASE_URL}?text=${fullEncoded}`,
      wasTruncated: false,
    };
  }

  const suffix = "\n...(বাকি অংশ পেস্ট করুন)";
  let low = 0;
  let high = formattedCv.length;
  let best = "";

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = formattedCv.slice(0, mid).trimEnd() + suffix;
    if (encodeURIComponent(candidate).length <= MAX_ENCODED_TEXT_LENGTH) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return {
    url: `${MESSENGER_INBOX_BASE_URL}?text=${encodeURIComponent(best || suffix)}`,
    wasTruncated: true,
  };
}

export function formatTeacherCvForFacebook(
  teacher: Partial<Teacher>,
  isUpdate = false
): string {
  const lines: string[] = [];
  lines.push(
    isUpdate
      ? "📋 টিচার'স কর্নার — শিক্ষক সিভি (আপডেটেড)"
      : "📋 টিচার'স কর্নার — নতুন শিক্ষক সিভি"
  );
  lines.push("━━━━━━━━━━━━━━━━━━━━━━");

  if (teacher.name) lines.push(`নাম: ${teacher.name.trim()}`);
  if (teacher.phone) lines.push(`ফোন: ${teacher.phone.trim()}`);
  if (teacher.gender) {
    lines.push(
      `লিঙ্গ: ${
        teacher.gender === "Female"
          ? "মহিলা"
          : teacher.gender === "Male"
            ? "পুরুষ"
            : teacher.gender
      }`
    );
  }
  if (teacher.collegeName) {
    lines.push(`কলেজ/প্রতিষ্ঠান: ${teacher.collegeName.trim()}`);
  }
  if (teacher.presentAddress) {
    lines.push(`বর্তমান ঠিকানা: ${teacher.presentAddress.trim()}`);
  }
  if (teacher.permanentAddress) {
    lines.push(`স্থায়ী ঠিকানা: ${teacher.permanentAddress.trim()}`);
  }

  const eduLines: string[] = [];
  const ssc = teacher.education?.ssc;
  if (ssc && (ssc.year || ssc.group || ssc.gpa)) {
    const parts = [
      ssc.year && `সাল: ${ssc.year}`,
      ssc.group && ssc.group,
      ssc.gpa && `GPA: ${ssc.gpa}`,
    ].filter(Boolean);
    if (parts.length > 0) eduLines.push(`• SSC: ${parts.join(" | ")}`);
  }

  const hsc = teacher.education?.hsc;
  if (hsc && (hsc.year || hsc.group || hsc.gpa)) {
    const parts = [
      hsc.year && `সাল: ${hsc.year}`,
      hsc.group && hsc.group,
      hsc.gpa && `GPA: ${hsc.gpa}`,
    ].filter(Boolean);
    if (parts.length > 0) eduLines.push(`• HSC: ${parts.join(" | ")}`);
  }

  const honours = teacher.education?.honours;
  if (
    honours &&
    (honours.subject || honours.studyYear || honours.year || honours.gpa)
  ) {
    const parts = [
      honours.subject && `বিষয়: ${honours.subject}`,
      honours.studyYear && honours.studyYear,
      honours.year && `সাল: ${honours.year}`,
      honours.gpa && `GPA/CGPA: ${honours.gpa}`,
    ].filter(Boolean);
    if (parts.length > 0) eduLines.push(`• Honours: ${parts.join(" | ")}`);
  }

  if (eduLines.length > 0) {
    lines.push("");
    lines.push("🎓 শিক্ষাগত যোগ্যতা:");
    lines.push(...eduLines);
  }

  const teachingLines: string[] = [];
  if (teacher.experience) {
    teachingLines.push(`অভিজ্ঞতা: ${teacher.experience.trim()}`);
  }
  if (teacher.interestedSubjectsAndClasses) {
    teachingLines.push(
      `আগ্রহী শ্রেণি ও বিষয়: ${teacher.interestedSubjectsAndClasses.trim()}`
    );
  }

  const specialTags: string[] = [];
  if (teacher.isMedical) {
    specialTags.push(
      teacher.medicalInstitution?.trim()
        ? `Medical (${teacher.medicalInstitution.trim()})`
        : "Medical"
    );
  }
  if (teacher.isPublicUniversity) {
    specialTags.push(
      teacher.publicUniversityName?.trim()
        ? `Public University (${teacher.publicUniversityName.trim()})`
        : "Public University"
    );
  }
  if (teacher.canTeachHSC) {
    specialTags.push(
      teacher.hscSubject?.trim()
        ? `HSC পড়াতে সক্ষম (${teacher.hscSubject.trim()})`
        : "HSC পড়াতে সক্ষম"
    );
  }
  if (specialTags.length > 0) {
    teachingLines.push(`স্পেশাল ক্যাটাগরি: ${specialTags.join(", ")}`);
  }

  if (teachingLines.length > 0) {
    lines.push("");
    lines.push("📚 টিউশন তথ্য:");
    lines.push(...teachingLines);
  }

  if (teacher.facebookLink) {
    lines.push("");
    lines.push(`ফেসবুক প্রোফাইল: ${teacher.facebookLink.trim()}`);
  }

  return lines.join("\n");
}

const MAX_SHARE_IMAGE_BYTES = 950 * 1024; // Keep well under 1 MB for instant downloads & sharing

async function compressBlobToJpegFile(
  blob: Blob,
  filename: string,
  maxDimension = 960
): Promise<File | null> {
  try {
    if (blob.size <= MAX_SHARE_IMAGE_BYTES && blob.type === "image/jpeg") {
      return new File([blob], filename, { type: "image/jpeg" });
    }

    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image decode failed"));
        img.src = objectUrl;
      });

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height >= width && height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, width, height);

      const compressedBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.82)
      );
      if (!compressedBlob) return null;
      return new File([compressedBlob], filename, { type: "image/jpeg" });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export async function processUploadedImageForFormAndShare(
  file: File,
  shareFilename: string
): Promise<{ dataUrl: string; shareFile: File | null }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = objectUrl;
    });

    const MAX_DIM = 600;
    let width = img.width;
    let height = img.height;
    if (width > height) {
      if (width > MAX_DIM) {
        height = Math.round(height * (MAX_DIM / width));
        width = MAX_DIM;
      }
    } else if (height > MAX_DIM) {
      width = Math.round(width * (MAX_DIM / height));
      height = MAX_DIM;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    const shareBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.78)
    );
    const shareFile = shareBlob
      ? new File([shareBlob], shareFilename, { type: "image/jpeg" })
      : null;

    return { dataUrl, shareFile };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function resolveOptionalShareFile(
  source: File | string | null | undefined,
  filename: string
): Promise<File | null> {
  if (!source) return null;

  if (source instanceof File) {
    if (source.size <= MAX_SHARE_IMAGE_BYTES && source.type === "image/jpeg") {
      return source;
    }
    return compressBlobToJpegFile(source, filename);
  }

  if (typeof source === "string" && source.trim()) {
    try {
      const response = await fetch(source);
      if (!response.ok) return null;
      const blob = await response.blob();
      if (!blob.type.startsWith("image/") && !source.startsWith("data:image/")) {
        return null;
      }
      return compressBlobToJpegFile(blob, filename);
    } catch {
      return null;
    }
  }

  return null;
}

export async function downloadTeacherPhoto(
  source: File | string | null | undefined,
  filename: string
): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const file = await resolveOptionalShareFile(source, filename);
  if (!file) return false;

  const objectUrl = URL.createObjectURL(file);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return true;
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

export function canNativeShareSampleFiles(): boolean {
  if (typeof navigator === "undefined") return false;
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    const probeFile = new File(["tc"], "probe.jpg", { type: "image/jpeg" });
    return navigator.canShare({ files: [probeFile] });
  } catch {
    return false;
  }
}

export async function shareTeacherPhotosViaNativeSheet(params: {
  teacher: Partial<Teacher>;
  formattedCv: string;
  profilePhotoFile?: File | null;
  idCardPhotoFile?: File | null;
}): Promise<"shared" | "cancelled" | "unsupported"> {
  const { teacher, formattedCv, profilePhotoFile, idCardPhotoFile } = params;

  const [resolvedProfile, resolvedIdCard] = await Promise.all([
    resolveOptionalShareFile(
      profilePhotoFile || teacher.photoUrl,
      "teacher-profile-photo.jpg"
    ),
    resolveOptionalShareFile(
      idCardPhotoFile || teacher.studentIdUrl,
      "teacher-student-id.jpg"
    ),
  ]);

  const filesToShare: File[] = [];
  if (resolvedProfile) filesToShare.push(resolvedProfile);
  if (resolvedIdCard) filesToShare.push(resolvedIdCard);

  if (
    filesToShare.length === 0 ||
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    !navigator.canShare({ files: filesToShare })
  ) {
    return "unsupported";
  }

  const shareTitle = `${teacher.name ? `${teacher.name} — ` : ""}Teacher's Corner CV`;
  try {
    await navigator.share({
      title: shareTitle,
      text: formattedCv,
      files: filesToShare,
    });
    return "shared";
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}

export function launchDirectMessengerInbox(formattedCv: string): {
  inboxUrl: string;
  wasTruncated: boolean;
  clipboardPromise: Promise<boolean>;
} {
  // Start clipboard backup immediately while keeping synchronous click gesture for opening m.me
  const clipboardPromise = copyTextToClipboard(formattedCv);
  const { url, wasTruncated } = buildMessengerInboxUrl(formattedCv);
  openUrlInNewTab(url);

  return {
    inboxUrl: url,
    wasTruncated,
    clipboardPromise,
  };
}
