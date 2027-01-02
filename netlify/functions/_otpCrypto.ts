import crypto from "crypto";

export const OTP_VALIDITY_MS = 5 * 60 * 1000;
export const VERIFIED_TOKEN_VALIDITY_MS = 30 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 3;

const globalState = globalThis as unknown as {
  __tcOtpAttempts?: Map<string, number>;
  __tcOtpConsumed?: Map<string, number>;
};

export function isOtpSigningConfigured(): boolean {
  return (process.env.OTP_SIGNING_SECRET || "").trim().length >= 32;
}

function getSigningSecret(): string {
  const configured = (process.env.OTP_SIGNING_SECRET || "").trim();
  if (configured.length < 32) {
    // Fail closed: a per-instance random secret would make challenges
    // unverifiable across serverless instances and silently weaken OTP.
    throw new Error("OTP_SIGNING_SECRET is not configured");
  }
  return configured;
}

function getAttemptMap(): Map<string, number> {
  if (!globalState.__tcOtpAttempts) {
    globalState.__tcOtpAttempts = new Map<string, number>();
  }
  return globalState.__tcOtpAttempts;
}

function getConsumedMap(): Map<string, number> {
  if (!globalState.__tcOtpConsumed) {
    globalState.__tcOtpConsumed = new Map<string, number>();
  }
  return globalState.__tcOtpConsumed;
}

function cleanupExpired(now: number): void {
  const consumed = getConsumedMap();
  if (consumed.size > 500) {
    for (const [k, exp] of consumed.entries()) {
      if (now > exp) consumed.delete(k);
    }
  }
  const attempts = getAttemptMap();
  if (attempts.size > 1000) {
    attempts.clear();
  }
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signData(data: string): string {
  return crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeBdPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith("1")) return `0${digits}`;
  return digits;
}

export function computeOtpMac(phone: string, otp: string, nonce: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${phone}:${nonce}:${otp}`)
    .digest("hex");
}

export function generateServerOtp(): string {
  return String(crypto.randomInt(1000, 10000));
}

export function createOtpChallenge(phone: string, otp: string): {
  challengeToken: string;
  expiresAt: number;
} {
  const now = Date.now();
  cleanupExpired(now);
  const nonce = crypto.randomBytes(16).toString("hex");
  const expiresAt = now + OTP_VALIDITY_MS;
  const otpMac = computeOtpMac(phone, otp, nonce);
  const payload = JSON.stringify({
    v: 1,
    typ: "otp_challenge",
    phone,
    nonce,
    otpMac,
    expiresAt,
  });
  const encoded = base64UrlEncode(payload);
  const sig = signData(encoded);
  return { challengeToken: `${encoded}.${sig}`, expiresAt };
}

export function verifyOtpChallenge(
  phone: string,
  code: string,
  challengeToken: string
): { ok: true; verifiedToken: string; expiresAt: number } | { ok: false; status: number; error: string } {
  const now = Date.now();
  cleanupExpired(now);

  const parts = challengeToken.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, status: 400, error: "ভেরিফিকেশন টোকেন সঠিক নয়। নতুন OTP পাঠান।" };
  }

  const [encoded, providedSig] = parts;
  const expectedSig = signData(encoded);
  if (!safeEqual(providedSig, expectedSig)) {
    return { ok: false, status: 401, error: "ভেরিফিকেশন সেশন অবৈধ। নতুন OTP পাঠান।" };
  }

  let payload: {
    typ?: string;
    phone?: string;
    nonce?: string;
    otpMac?: string;
    expiresAt?: number;
  };
  try {
    payload = JSON.parse(base64UrlDecode(encoded));
  } catch {
    return { ok: false, status: 400, error: "ভেরিফিকেশন ডেটা পড়া যায়নি। নতুন OTP পাঠান।" };
  }

  if (
    payload.typ !== "otp_challenge" ||
    !payload.phone ||
    !payload.nonce ||
    !payload.otpMac ||
    typeof payload.expiresAt !== "number"
  ) {
    return { ok: false, status: 400, error: "ভেরিফিকেশন টোকেন অসম্পূর্ণ। নতুন OTP পাঠান।" };
  }

  if (payload.phone !== phone) {
    return { ok: false, status: 403, error: "এই OTP কোডটি এই মোবাইল নম্বরের জন্য নয়।" };
  }

  const consumed = getConsumedMap();
  if (consumed.has(payload.nonce)) {
    return { ok: false, status: 409, error: "এই OTP কোডটি আগেই ব্যবহার করা হয়েছে। নতুন OTP পাঠান।" };
  }

  if (now > payload.expiresAt) {
    return { ok: false, status: 410, error: "OTP-এর মেয়াদ (৫ মিনিট) শেষ হয়ে গেছে। নতুন OTP পাঠান।" };
  }

  const attempts = getAttemptMap();
  const currentAttempts = attempts.get(payload.nonce) || 0;
  if (currentAttempts >= MAX_OTP_ATTEMPTS) {
    return { ok: false, status: 429, error: "৩ বার ভুল কোড দেওয়ায় এই OTP বাতিল হয়েছে। নতুন OTP পাঠান।" };
  }

  const candidateMac = computeOtpMac(phone, code, payload.nonce);
  if (!safeEqual(candidateMac, payload.otpMac)) {
    const nextAttempts = currentAttempts + 1;
    attempts.set(payload.nonce, nextAttempts);
    const left = MAX_OTP_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      status: 401,
      error:
        left > 0
          ? `ভুল OTP কোড! আপনার আরও ${left} বার চেষ্টা বাকি আছে।`
          : "৩ বার ভুল কোড দেওয়ায় এই OTP বাতিল হয়েছে। নতুন OTP পাঠান।",
    };
  }

  consumed.set(payload.nonce, payload.expiresAt);
  attempts.delete(payload.nonce);

  const verifiedExpiresAt = now + VERIFIED_TOKEN_VALIDITY_MS;
  const verifiedPayload = base64UrlEncode(
    JSON.stringify({
      v: 1,
      typ: "otp_verified",
      phone,
      verifiedAt: now,
      expiresAt: verifiedExpiresAt,
    })
  );
  const verifiedSig = signData(verifiedPayload);
  return {
    ok: true,
    verifiedToken: `${verifiedPayload}.${verifiedSig}`,
    expiresAt: verifiedExpiresAt,
  };
}

/**
 * Verifies a token issued by verifyOtpChallenge. Server-side endpoints that
 * act on a teacher's behalf must call this instead of trusting the client.
 */
export function verifyVerifiedToken(
  phone: string,
  verifiedToken: string
): { ok: true } | { ok: false; status: number; error: string } {
  const parts = (verifiedToken || "").split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, status: 401, error: "OTP ভেরিফিকেশন প্রয়োজন। আবার OTP দিয়ে যাচাই করুন।" };
  }
  const [encoded, providedSig] = parts;
  if (!safeEqual(providedSig, signData(encoded))) {
    return { ok: false, status: 401, error: "ভেরিফিকেশন সেশন অবৈধ। আবার OTP দিয়ে যাচাই করুন।" };
  }
  let payload: { typ?: string; phone?: string; expiresAt?: number };
  try {
    payload = JSON.parse(base64UrlDecode(encoded));
  } catch {
    return { ok: false, status: 401, error: "ভেরিফিকেশন ডেটা পড়া যায়নি। আবার OTP দিয়ে যাচাই করুন।" };
  }
  if (payload.typ !== "otp_verified" || typeof payload.expiresAt !== "number") {
    return { ok: false, status: 401, error: "ভেরিফিকেশন টোকেন অসম্পূর্ণ। আবার OTP দিয়ে যাচাই করুন।" };
  }
  if (payload.phone !== phone) {
    return { ok: false, status: 403, error: "এই ভেরিফিকেশন এই মোবাইল নম্বরের জন্য নয়।" };
  }
  if (Date.now() > payload.expiresAt) {
    return { ok: false, status: 410, error: "ভেরিফিকেশনের মেয়াদ শেষ হয়ে গেছে। আবার OTP দিয়ে যাচাই করুন।" };
  }
  return { ok: true };
}
