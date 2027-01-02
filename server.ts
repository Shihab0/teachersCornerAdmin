import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";
import {
  createOtpChallenge,
  generateServerOtp,
  normalizeBdPhone,
  verifyOtpChallenge,
} from "./netlify/functions/_otpCrypto";
import teacherProfileHandler from "./netlify/functions/teacher-profile";

dotenv.config();

const ALLOWED_SMS_HOSTS = new Set(["bulksmsbd.net", "www.bulksmsbd.net"]);
const DEFAULT_SMS_API_URL = "https://bulksmsbd.net/api/smsapi";
const FALLBACK_PUBLIC_ORIGIN = "https://teacherscornerbd.com";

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

function resolveSafeBaseUrl(
  protoHeader: unknown,
  hostHeader: unknown,
  fallbackProto = "https"
): string {
  const rawProto =
    typeof protoHeader === "string"
      ? protoHeader.split(",")[0].trim().toLowerCase()
      : fallbackProto;
  const safeProto = rawProto === "http" || rawProto === "https" ? rawProto : "https";

  const rawHost =
    typeof hostHeader === "string" ? hostHeader.split(",")[0].trim() : "";

  if (
    rawHost &&
    rawHost.length <= 253 &&
    /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) &&
    !rawHost.includes("..")
  ) {
    return `${safeProto}://${rawHost}`;
  }

  const configuredUrl = (process.env.APP_URL || "").trim();
  if (configuredUrl) {
    try {
      const parsed = new URL(configuredUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall through to default origin
    }
  }

  return FALLBACK_PUBLIC_ORIGIN;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || "unknown").slice(0, 64);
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

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
  });

  // Teacher CV payloads can include base64 photos, so this route gets a
  // larger limit than the OTP endpoints.
  app.use("/api/teacher-profile", express.json({ limit: "3mb" }));
  app.use(express.json({ limit: "16kb" }));

  app.post("/api/teacher-profile", async (req, res) => {
    try {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === "string") headers.set(key, value);
      }
      headers.set("content-type", "application/json");
      const response = await teacherProfileHandler(
        new Request("http://localhost/api/teacher-profile", {
          method: "POST",
          headers,
          body: JSON.stringify(req.body ?? {}),
        })
      );
      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.send(await response.text());
    } catch {
      res.status(500).json({ success: false, error: "সার্ভার ত্রুটি হয়েছে।" });
    }
  });

  // BulkSMSBD Server-Side OTP Dispatch Endpoint (No Sandbox/Client Bypass)
  app.post("/api/otp/send", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const { phone } = req.body as { phone?: unknown };
      const rawPhone = typeof phone === "string" ? phone : "";
      const localPhone = normalizeBdPhone(rawPhone);

      if (!/^01[3-9]\d{8}$/.test(localPhone)) {
        res.status(400).json({ success: false, error: "সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন।" });
        return;
      }

      const apiKey = (process.env.SMS_API_KEY || "").trim();
      const senderId = (process.env.SMS_SENDER_ID || "").trim();

      if (!apiKey || !senderId) {
        res.status(503).json({
          success: false,
          error:
            "SMS গেটওয়ে কনফিগার করা নেই। অনুগ্রহ করে অ্যাডমিনকে Settings → Secrets-এ SMS_API_KEY এবং SMS_SENDER_ID সেট করতে বলুন।",
          code: "SMS_NOT_CONFIGURED",
        });
        return;
      }

      const rateError = checkOtpRateLimit(getClientIp(req), localPhone);
      if (rateError) {
        res.status(429).json({ success: false, error: rateError });
        return;
      }

      // Generate 4-digit OTP strictly on the server (never accepted from or returned to client)
      const otp = generateServerOtp();
      const intlPhone = `88${localPhone}`;
      // Strict BulkSMSBD required format: (Your {Brand/Company Name} OTP is XXXX)
      const smsMessage = `Your Teachers Corner OTP is ${otp}`;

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
        const { challengeToken, expiresAt } = createOtpChallenge(localPhone, otp);
        res.json({
          success: true,
          challengeToken,
          expiresAt,
          message: `${localPhone} নম্বরে ৪-ডিজিটের OTP পাঠানো হয়েছে।`,
        });
        return;
      }

      const ipMatch = gatewayNote.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
      const serverIp = ipMatch ? ipMatch[0] : "";
      const errorMessage =
        gatewayCode === 1032
          ? `SMS পাঠানো যায়নি: BulkSMSBD প্যানেলে সার্ভার IP${serverIp ? ` (${serverIp})` : ""} Whitelist করা নেই। bulksmsbd.net-এর Phonebook → IP White List থেকে Source IP Checking বন্ধ করুন অথবা IP যোগ করুন।`
          : gatewayNote
            ? `SMS পাঠানো যায়নি (BulkSMSBD কোড ${gatewayCode}): ${gatewayNote}`
            : "SMS গেটওয়ে থেকে সঠিক সাড়া পাওয়া যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।";

      res.status(502).json({
        success: false,
        error: errorMessage,
        code: gatewayCode ? `BULKSMS_${gatewayCode}` : "SMS_GATEWAY_ERROR",
        serverIp: serverIp || undefined,
      });
    } catch {
      res.status(500).json({
        success: false,
        error: "ওটিপি পাঠাতে সার্ভার ত্রুটি হয়েছে। আবার চেষ্টা করুন।",
      });
    }
  });

  // Server-Side OTP Verification Endpoint
  app.post("/api/otp/verify", (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const { phone, code, challengeToken } = req.body as {
        phone?: unknown;
        code?: unknown;
        challengeToken?: unknown;
      };
      const localPhone = normalizeBdPhone(typeof phone === "string" ? phone : "");
      const rawCode = typeof code === "string" ? code.trim() : "";
      const rawToken = typeof challengeToken === "string" ? challengeToken.trim() : "";

      if (!/^01[3-9]\d{8}$/.test(localPhone)) {
        res.status(400).json({ success: false, error: "সঠিক মোবাইল নম্বর দিন।" });
        return;
      }
      if (!/^\d{4,6}$/.test(rawCode)) {
        res.status(400).json({ success: false, error: "৪-ডিজিটের সঠিক OTP কোড দিন।" });
        return;
      }
      if (!rawToken) {
        res.status(400).json({ success: false, error: "প্রথমে আপনার নম্বরে OTP পাঠান।" });
        return;
      }

      const result = verifyOtpChallenge(localPhone, rawCode, rawToken);
      if ("error" in result) {
        res.status(result.status).json({ success: false, error: result.error });
        return;
      }

      res.json({
        success: true,
        verifiedToken: result.verifiedToken,
        expiresAt: result.expiresAt,
        message: "OTP সফলভাবে ভেরিফাই হয়েছে।",
      });
    } catch {
      res.status(500).json({
        success: false,
        error: "OTP যাচাই করতে সার্ভার ত্রুটি হয়েছে।",
      });
    }
  });

  app.get("/sitemap.xml", async (req, res) => {
    const baseUrl = resolveSafeBaseUrl(
      req.headers["x-forwarded-proto"],
      req.headers["x-forwarded-host"] || req.headers.host,
      req.protocol || "https"
    );
    const today = new Date().toISOString().split("T")[0];

    const fallbackSlugs = [
      "kishoreganj-e-bhalo-home-tutor-khujben-kivabe",
      "kishoreganj-tuition-salary-demo-class-guide",
      "kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay",
    ];

    let blogRoutes: Array<{ path: string; lastmod: string; changefreq: string; priority: string }> = [];
    try {
      const firestoreRes = await fetch(
        "https://firestore.googleapis.com/v1/projects/gen-lang-client-0924275377/databases/ai-studio-d3bf5a45-c218-48bb-b98d-e0fe74d9b20b/documents/artifacts/tc-admin-panel/public/data:runQuery",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(2000),
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: "tc_blog_posts" }],
              where: {
                fieldFilter: {
                  field: { fieldPath: "status" },
                  op: "EQUAL",
                  value: { stringValue: "Published" },
                },
              },
              limit: 100,
            },
          }),
        }
      );

      if (firestoreRes.ok) {
        const rows = (await firestoreRes.json()) as Array<{
          document?: {
            fields?: {
              slug?: { stringValue?: string };
              status?: { stringValue?: string };
              updatedAt?: { integerValue?: string; doubleValue?: number };
            };
          };
        }>;
        const seen = new Set<string>();
        for (const row of rows) {
          const fields = row.document?.fields;
          const slug = fields?.slug?.stringValue?.trim();
          if (!slug || fields?.status?.stringValue !== "Published" || seen.has(slug)) continue;
          seen.add(slug);
          const rawUpdated = Number(fields?.updatedAt?.integerValue ?? fields?.updatedAt?.doubleValue ?? 0);
          blogRoutes.push({
            path: `/blog/${encodeURIComponent(slug)}`,
            lastmod:
              Number.isFinite(rawUpdated) && rawUpdated > 0
                ? new Date(rawUpdated).toISOString().split("T")[0]
                : today,
            changefreq: "weekly",
            priority: "0.8",
          });
        }
      }
    } catch {
      // Fallback below
    }

    if (blogRoutes.length === 0) {
      blogRoutes = fallbackSlugs.map((slug) => ({
        path: `/blog/${slug}`,
        lastmod: today,
        changefreq: "weekly",
        priority: "0.8",
      }));
    }

    const routes = [
      { path: "/", lastmod: today, changefreq: "daily", priority: "1.0" },
      { path: "/blog", lastmod: today, changefreq: "daily", priority: "0.9" },
      { path: "/about", lastmod: today, changefreq: "monthly", priority: "0.8" },
      { path: "/contact", lastmod: today, changefreq: "monthly", priority: "0.8" },
      { path: "/privacy-policy", lastmod: today, changefreq: "yearly", priority: "0.5" },
      { path: "/terms", lastmod: today, changefreq: "yearly", priority: "0.5" },
      ...blogRoutes,
    ];

    const escapeXml = (val: string) =>
      val
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${escapeXml(`${baseUrl}${r.path}`)}</loc>
    <lastmod>${r.lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
