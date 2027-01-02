import { doc, getDoc } from "firebase/firestore";
import { db, appId } from "./firebase";
import { Teacher } from "../types";

export const OTP_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_VALIDITY_MS = 5 * 60 * 1000; // 5 minutes

export function normalizeBdPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return digits.slice(2);
  }
  if (digits.length === 10 && digits.startsWith("1")) {
    return `0${digits}`;
  }
  return digits;
}

async function postOtpEndpoint(
  primaryPath: string,
  fallbackPath: string,
  body: Record<string, unknown>
): Promise<{ response: Response; data: Record<string, unknown> }> {
  let response = await fetch(primaryPath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  let contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    response = await fetch(fallbackPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    contentType = response.headers.get("content-type") || "";
  }

  if (!contentType.includes("application/json")) {
    throw new Error("সার্ভার OTP এন্ডপয়েন্ট পাওয়া যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।");
  }

  const data = (await response.json()) as Record<string, unknown>;
  return { response, data };
}

export async function requestTeacherOtp(phone: string): Promise<{
  success: true;
  challengeToken: string;
  expiresAt: number;
  message: string;
}> {
  const cleanPhone = normalizeBdPhone(phone);
  if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
    throw new Error("সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন।");
  }

  const { response, data } = await postOtpEndpoint(
    "/api/otp/send",
    "/.netlify/functions/send-otp",
    { phone: cleanPhone }
  );

  if (!response.ok || !data.success || typeof data.challengeToken !== "string") {
    throw new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "SMS পাঠানো যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"
    );
  }

  return {
    success: true,
    challengeToken: data.challengeToken,
    expiresAt: typeof data.expiresAt === "number" ? data.expiresAt : Date.now() + OTP_VALIDITY_MS,
    message:
      typeof data.message === "string" && data.message
        ? data.message
        : `${cleanPhone} নম্বরে ৪-ডিজিটের OTP পাঠানো হয়েছে।`,
  };
}

export async function verifyTeacherOtpCode(
  phone: string,
  code: string,
  challengeToken: string
): Promise<{
  success: true;
  verifiedToken: string;
  expiresAt: number;
  message: string;
}> {
  const cleanPhone = normalizeBdPhone(phone);
  const cleanCode = code.trim();

  if (!/^\d{4,6}$/.test(cleanCode)) {
    throw new Error("৪-ডিজিটের সঠিক OTP কোড দিন।");
  }
  if (!challengeToken) {
    throw new Error("প্রথমে আপনার নম্বরে OTP পাঠান।");
  }

  const { response, data } = await postOtpEndpoint(
    "/api/otp/verify",
    "/.netlify/functions/verify-otp",
    { phone: cleanPhone, code: cleanCode, challengeToken }
  );

  if (!response.ok || !data.success || typeof data.verifiedToken !== "string") {
    throw new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "OTP সঠিক নয়। আবার চেষ্টা করুন।"
    );
  }

  return {
    success: true,
    verifiedToken: data.verifiedToken,
    expiresAt: typeof data.expiresAt === "number" ? data.expiresAt : Date.now() + 30 * 60 * 1000,
    message:
      typeof data.message === "string" && data.message
        ? data.message
        : "OTP সফলভাবে ভেরিফাই হয়েছে।",
  };
}

export async function fetchFullTeacherProfile(teacherId: string): Promise<Teacher | null> {
  const teacherRef = doc(db, "artifacts", appId, "public", "data", "tc_teachers", teacherId);
  const snap = await getDoc(teacherRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Teacher;
}
