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

async function postTeacherProfileEndpoint(
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const { response, data } = await postOtpEndpoint(
    "/api/teacher-profile",
    "/.netlify/functions/teacher-profile",
    body
  );
  if (!response.ok || !data.success) {
    throw new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "সার্ভার ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
    );
  }
  return data;
}

/** Registers a new teacher CV through the server (status forced to Pending). */
export async function registerTeacherProfile(
  teacherData: Record<string, unknown>
): Promise<string> {
  const data = await postTeacherProfileEndpoint({ action: "register", teacherData });
  return typeof data.teacherId === "string" ? data.teacherId : "";
}

/**
 * Fetches the full profile through the server, which verifies the OTP
 * token and that the profile belongs to the verified phone number.
 */
export async function fetchFullTeacherProfile(
  teacherId: string,
  phone: string,
  verifiedToken: string
): Promise<Teacher | null> {
  const data = await postTeacherProfileEndpoint({
    action: "get",
    teacherId,
    phone: normalizeBdPhone(phone),
    verifiedToken,
  });
  return (data.teacher as Teacher) || null;
}

/** Updates a CV through the server; OTP token is verified server-side. */
export async function updateTeacherProfile(params: {
  teacherId: string;
  phone: string;
  verifiedToken: string;
  teacherData: Record<string, unknown>;
}): Promise<void> {
  await postTeacherProfileEndpoint({
    action: "update",
    teacherId: params.teacherId,
    phone: normalizeBdPhone(params.phone),
    verifiedToken: params.verifiedToken,
    teacherData: params.teacherData,
  });
}
