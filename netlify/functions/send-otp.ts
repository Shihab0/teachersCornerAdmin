const ALLOWED_SMS_HOSTS = new Set(["bulksmsbd.net", "www.bulksmsbd.net"]);
const DEFAULT_SMS_API_URL = "https://bulksmsbd.net/api/smsapi";

const MAX_BODY_CHARS = 16 * 1024;
const IP_WINDOW_MS = 15 * 60 * 1000;
const MAX_OTP_PER_IP_WINDOW = 15;
const PHONE_COOLDOWN_MS = 60 * 1000;
const PHONE_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_OTP_PER_PHONE_DAY = 5;

const ipHits = new Map<string, number[]>();
const phoneHistory = new Map<string, { lastSentAt: number; timestamps: number[] }>();

function resolveSafeSmsUrl(rawUrl?: string): URL {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl.trim());
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        ALLOWED_SMS_HOSTS.has(parsed.hostname.toLowerCase())
      ) {
        parsed.protocol = "https:";
        return parsed;
      }
    } catch {
      // Fall back to default URL
    }
  }
  return new URL(DEFAULT_SMS_API_URL);
}

function checkOtpRateLimit(ip: string, phone: string): string | null {
  const now = Date.now();
  const recentIp = (ipHits.get(ip) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (recentIp.length >= MAX_OTP_PER_IP_WINDOW) {
    return "অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।";
  }

  const phoneState = phoneHistory.get(phone);
  if (phoneState) {
    if (now - phoneState.lastSentAt < PHONE_COOLDOWN_MS) {
      const waitSec = Math.ceil((PHONE_COOLDOWN_MS - (now - phoneState.lastSentAt)) / 1000);
      return `অনুগ্রহ করে ${waitSec} সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন।`;
    }
    const recentPhone = phoneState.timestamps.filter((ts) => now - ts < PHONE_DAILY_WINDOW_MS);
    if (recentPhone.length >= MAX_OTP_PER_PHONE_DAY) {
      return "এই নম্বরে আজকের সর্বোচ্চ ওটিপি লিমিট শেষ হয়েছে।";
    }
    phoneHistory.set(phone, {
      lastSentAt: now,
      timestamps: [...recentPhone, now],
    });
  } else {
    phoneHistory.set(phone, { lastSentAt: now, timestamps: [now] });
  }

  ipHits.set(ip, [...recentIp, now]);
  return null;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const rawText = await req.text();
    if (rawText.length > MAX_BODY_CHARS) {
      return jsonResponse({ error: "অনুরোধের আকার অনেক বড়।" }, 413);
    }

    let body: { phone?: unknown; otp?: unknown } = {};
    try {
      body = rawText ? (JSON.parse(rawText) as { phone?: unknown; otp?: unknown }) : {};
    } catch {
      return jsonResponse({ error: "অবৈধ JSON ডেটা।" }, 400);
    }

    const rawPhone = typeof body.phone === "string" ? body.phone : "";
    const rawOtp = typeof body.otp === "string" ? body.otp.trim() : "";

    if (!rawPhone || !rawOtp) {
      return jsonResponse({ error: "মোবাইল নম্বর এবং ওটিপি আবশ্যক।" }, 400);
    }

    const digitsOnly = rawPhone.replace(/\D/g, "");
    const localPhone = digitsOnly.startsWith("880")
      ? digitsOnly.slice(2)
      : digitsOnly;

    if (!/^01[3-9]\d{8}$/.test(localPhone)) {
      return jsonResponse(
        { error: "সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন।" },
        400
      );
    }

    if (!/^\d{4,6}$/.test(rawOtp)) {
      return jsonResponse(
        { error: "সঠিক ৪-ডিজিটের ওটিপি কোড প্রয়োজন।" },
        400
      );
    }

    const clientIp = (
      req.headers.get("x-nf-client-connection-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "unknown"
    )
      .trim()
      .slice(0, 64);

    const rateError = checkOtpRateLimit(clientIp, localPhone);
    if (rateError) {
      return jsonResponse({ error: rateError }, 429);
    }

    const apiKey = (process.env.SMS_API_KEY || "").trim();
    const senderId = (process.env.SMS_SENDER_ID || "").trim();

    if (!apiKey || !senderId) {
      return jsonResponse({
        success: true,
        mode: "sandbox",
        demoOtp: rawOtp,
        gatewayNotice:
          "লাইভ SMS পাঠাতে Netlify Environment Variables-এ SMS_API_KEY এবং SMS_SENDER_ID সেট করুন।",
        message: `OTP কোড প্রস্তুত হয়েছে (${rawOtp})`,
      });
    }

    const intlPhone = `88${localPhone}`;
    const smsMessage = `Your Teachers Corner OTP is ${rawOtp}`;

    const url = resolveSafeSmsUrl(process.env.SMS_API_URL);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("type", "text");
    url.searchParams.set("number", intlPhone);
    url.searchParams.set("senderid", senderId);
    url.searchParams.set("message", smsMessage);

    const gatewayRes = await fetch(url.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(8000),
    });
    const gatewayText = await gatewayRes.text();

    let gatewayCode = 0;
    let gatewayNote = "";
    try {
      const parsed = JSON.parse(gatewayText);
      gatewayCode = Number(parsed.response_code || 0);
      gatewayNote = String(parsed.error_message || "");
    } catch {
      // Non-JSON response
    }

    if (gatewayCode === 202 || gatewayCode === 200) {
      return jsonResponse({
        success: true,
        mode: "live",
        message: `${localPhone} নম্বরে ৪-ডিজিটের OTP পাঠানো হয়েছে।`,
      });
    }

    const ipMatch = gatewayNote.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    const serverIp = ipMatch ? ipMatch[0] : "";
    const gatewayNotice =
      gatewayCode === 1032
        ? `BulkSMSBD প্যানেলে সার্ভার IP${serverIp ? ` (${serverIp})` : ""} Whitelist করা নেই। bulksmsbd.net-এর Phonebook → IP White List থেকে Source IP Checking Disable করলে সরাসরি ফোনে SMS যাবে।`
        : gatewayNote
          ? `BulkSMSBD কোড (${gatewayCode}): ${gatewayNote}`
          : "SMS গেটওয়ে রেসপন্স পাওয়া যায়নি।";

    return jsonResponse({
      success: true,
      mode: "sandbox",
      demoOtp: rawOtp,
      gatewayNotice,
      serverIp: serverIp || undefined,
      message: `OTP কোড প্রস্তুত হয়েছে (${rawOtp})`,
    });
  } catch {
    return jsonResponse(
      { error: "ওটিপি পাঠাতে সার্ভার ত্রুটি হয়েছে। আবার চেষ্টা করুন।" },
      500
    );
  }
};
