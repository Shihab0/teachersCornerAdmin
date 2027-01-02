import { isOtpSigningConfigured, normalizeBdPhone, verifyOtpChallenge } from "./_otpCrypto";

const MAX_BODY_CHARS = 16 * 1024;

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  if (!isOtpSigningConfigured()) {
    return jsonResponse(
      { success: false, error: "সার্ভার কনফিগারেশন সম্পূর্ণ নয়। অনুগ্রহ করে অ্যাডমিনকে জানান।" },
      503
    );
  }

  try {
    const rawText = await req.text();
    if (rawText.length > MAX_BODY_CHARS) {
      return jsonResponse({ error: "অনুরোধের আকার অনেক বড়।" }, 413);
    }

    let body: { phone?: unknown; code?: unknown; challengeToken?: unknown } = {};
    try {
      body = rawText ? JSON.parse(rawText) : {};
    } catch {
      return jsonResponse({ error: "অবৈধ JSON ডেটা।" }, 400);
    }

    const phone = normalizeBdPhone(typeof body.phone === "string" ? body.phone : "");
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const challengeToken = typeof body.challengeToken === "string" ? body.challengeToken.trim() : "";

    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return jsonResponse({ error: "সঠিক মোবাইল নম্বর দিন।" }, 400);
    }
    if (!/^\d{4,6}$/.test(code)) {
      return jsonResponse({ error: "৪-ডিজিটের সঠিক OTP কোড দিন।" }, 400);
    }
    if (!challengeToken) {
      return jsonResponse({ error: "প্রথমে আপনার নম্বরে OTP পাঠান।" }, 400);
    }

    const result = verifyOtpChallenge(phone, code, challengeToken);
    if ("error" in result) {
      return jsonResponse({ success: false, error: result.error }, result.status);
    }

    return jsonResponse({
      success: true,
      verifiedToken: result.verifiedToken,
      expiresAt: result.expiresAt,
      message: "OTP সফলভাবে ভেরিফাই হয়েছে।",
    });
  } catch {
    return jsonResponse(
      { success: false, error: "OTP যাচাই করতে সার্ভার ত্রুটি হয়েছে।" },
      500
    );
  }
};
