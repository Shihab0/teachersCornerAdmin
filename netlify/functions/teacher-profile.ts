import crypto from "crypto";
import {
  isOtpSigningConfigured,
  normalizeBdPhone,
  verifyVerifiedToken,
} from "./_otpCrypto";
import {
  adminCreateDocument,
  adminGetDocument,
  adminUpsertDocument,
  isFirestoreAdminConfigured,
} from "./_firestoreAdmin";

/**
 * Server-side teacher profile endpoint.
 *
 * Registration, OTP-verified profile reads and OTP-verified CV updates run
 * here with privileged Firestore access, so client-facing Firestore rules
 * can deny unauthenticated teacher reads/writes entirely. The OTP
 * verifiedToken is checked on the server for get/update; the client UI
 * state alone is never trusted.
 */

const APP_ID = "tc-admin-panel";
const TEACHERS_COLLECTION = `artifacts/${APP_ID}/public/data/tc_teachers`;
const PUBLIC_STATUS_COLLECTION = `artifacts/${APP_ID}/public/data/tc_teacher_public_status`;
const MAX_BODY_CHARS = 2_500_000;

// Best-effort registration abuse mitigation (per warm instance).
const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const MAX_REGISTRATIONS_PER_IP_WINDOW = 10;
const registerHits = new Map<string, number[]>();

const STRING_FIELDS: Record<string, number> = {
  name: 200,
  gender: 10,
  photoUrl: 500_000,
  collegeName: 200,
  presentAddress: 250,
  permanentAddress: 300,
  experience: 500,
  interestedSubjectsAndClasses: 1000,
  medicalInstitution: 200,
  publicUniversityName: 200,
  hscSubject: 300,
  facebookLink: 500,
  studentIdUrl: 500_000,
};
const BOOLEAN_FIELDS = ["hasCurrentTuition", "isMedical", "isPublicUniversity", "canTeachHSC"];
const EDUCATION_SHAPE: Record<string, string[]> = {
  ssc: ["year", "group", "gpa"],
  hsc: ["year", "group", "gpa"],
  honours: ["year", "subject", "studyYear", "gpa"],
};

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

function sanitizeEducation(raw: unknown): Record<string, Record<string, string>> {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, Record<string, string>> = {};
  for (const [section, keys] of Object.entries(EDUCATION_SHAPE)) {
    const sectionRaw = (source[section] && typeof source[section] === "object"
      ? source[section]
      : {}) as Record<string, unknown>;
    out[section] = {};
    for (const key of keys) {
      const value = sectionRaw[key];
      out[section][key] = typeof value === "string" ? value.slice(0, 100) : "";
    }
  }
  return out;
}

/** Whitelists and validates teacher fields. Returns null on invalid input. */
function sanitizeTeacherData(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [field, maxLength] of Object.entries(STRING_FIELDS)) {
    const value = source[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== "string" || value.length > maxLength) return null;
    out[field] = value;
  }
  if (out.gender !== undefined && !["", "Male", "Female"].includes(out.gender as string)) {
    return null;
  }
  const facebookLink = out.facebookLink as string | undefined;
  if (facebookLink && !/^https?:\/\//.test(facebookLink)) return null;

  for (const field of BOOLEAN_FIELDS) {
    const value = source[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== "boolean") return null;
    out[field] = value;
  }
  out.education = sanitizeEducation(source.education);

  const name = typeof out.name === "string" ? out.name.trim() : "";
  if (!name) return null;
  out.name = name;
  return out;
}

async function syncPublicStatus(
  teacherId: string,
  phone: string,
  entry: { name: string; collegeName: string; status: string; adminMessage: string; photoUrl: string }
): Promise<void> {
  const docPath = `${PUBLIC_STATUS_COLLECTION}/${phone}`;
  const existing = await adminGetDocument(docPath);
  const existingApps = Array.isArray(existing?.applications)
    ? (existing.applications as Record<string, unknown>[])
    : [];
  const sanitizedEntry = { id: teacherId, ...entry };
  const idx = existingApps.findIndex((a) => a && a.id === teacherId);
  const nextApps =
    idx >= 0
      ? existingApps.map((a, i) => (i === idx ? { ...a, ...sanitizedEntry } : a))
      : [...existingApps, sanitizedEntry];
  await adminUpsertDocument(docPath, {
    phone,
    applications: nextApps.slice(-20),
  });
}

function checkRegisterRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (registerHits.get(ip) || []).filter((ts) => now - ts < REGISTER_WINDOW_MS);
  if (recent.length >= MAX_REGISTRATIONS_PER_IP_WINDOW) return false;
  registerHits.set(ip, [...recent, now]);
  return true;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  if (!isOtpSigningConfigured() || !isFirestoreAdminConfigured()) {
    return jsonResponse(
      { success: false, error: "সার্ভার কনফিগারেশন সম্পূর্ণ নয়। অনুগ্রহ করে অ্যাডমিনকে জানান।" },
      503
    );
  }

  try {
    const rawText = await req.text();
    if (rawText.length > MAX_BODY_CHARS) {
      return jsonResponse({ success: false, error: "অনুরোধের আকার অনেক বড়।" }, 413);
    }
    let body: Record<string, unknown> = {};
    try {
      body = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      return jsonResponse({ success: false, error: "অবৈধ JSON ডেটা।" }, 400);
    }

    const action = typeof body.action === "string" ? body.action : "";

    if (action === "register") {
      const clientIp = (
        req.headers.get("x-nf-client-connection-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0] ||
        "unknown"
      )
        .trim()
        .slice(0, 64);
      if (!checkRegisterRateLimit(clientIp)) {
        return jsonResponse(
          { success: false, error: "অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।" },
          429
        );
      }

      const teacherData = sanitizeTeacherData(body.teacherData);
      const rawPhone =
        body.teacherData && typeof body.teacherData === "object"
          ? (body.teacherData as Record<string, unknown>).phone
          : "";
      const phone = normalizeBdPhone(typeof rawPhone === "string" ? rawPhone : "");
      if (!teacherData || !/^01[3-9]\d{8}$/.test(phone)) {
        return jsonResponse(
          { success: false, error: "সিভির তথ্য সঠিক নয়। নাম ও সঠিক ১১-ডিজিটের মোবাইল নম্বর দিন।" },
          400
        );
      }

      const now = Date.now();
      const teacherId = crypto.randomBytes(15).toString("base64url");
      const record: Record<string, unknown> = {
        ...teacherData,
        phone,
        status: "Pending",
        rating: 5.0,
        createdAt: now,
        updatedAt: now,
      };
      await adminCreateDocument(TEACHERS_COLLECTION, teacherId, record);
      await syncPublicStatus(teacherId, phone, {
        name: String(record.name || ""),
        collegeName: String(record.collegeName || ""),
        status: "Pending",
        adminMessage: "",
        photoUrl: String(record.photoUrl || ""),
      });
      return jsonResponse({ success: true, teacherId });
    }

    if (action === "get" || action === "update") {
      const phone = normalizeBdPhone(typeof body.phone === "string" ? body.phone : "");
      const teacherId = typeof body.teacherId === "string" ? body.teacherId.trim() : "";
      const verifiedToken = typeof body.verifiedToken === "string" ? body.verifiedToken : "";
      if (!/^01[3-9]\d{8}$/.test(phone) || !/^[a-zA-Z0-9_-]{1,128}$/.test(teacherId)) {
        return jsonResponse({ success: false, error: "অবৈধ অনুরোধ।" }, 400);
      }

      const verification = verifyVerifiedToken(phone, verifiedToken);
      if (verification.ok === false) {
        return jsonResponse({ success: false, error: verification.error }, verification.status);
      }

      const docPath = `${TEACHERS_COLLECTION}/${teacherId}`;
      const existing = await adminGetDocument(docPath);
      if (!existing) {
        return jsonResponse({ success: false, error: "শিক্ষকের তথ্য পাওয়া যায়নি।" }, 404);
      }
      const existingPhone = normalizeBdPhone(
        typeof existing.phone === "string" ? existing.phone : ""
      );
      if (existingPhone !== phone) {
        return jsonResponse(
          { success: false, error: "এই প্রোফাইল এই মোবাইল নম্বরের নয়।" },
          403
        );
      }

      if (action === "get") {
        const { internalNote: _internalNote, ...profile } = existing;
        return jsonResponse({ success: true, teacher: { id: teacherId, ...profile } });
      }

      const teacherData = sanitizeTeacherData(body.teacherData);
      if (!teacherData) {
        return jsonResponse({ success: false, error: "সিভির তথ্য সঠিক নয়।" }, 400);
      }
      const now = Date.now();
      // Phone, rating, createdAt, adminMessage and internalNote are never
      // client-controlled; an update always returns the CV to Pending.
      const updates: Record<string, unknown> = {
        ...teacherData,
        phone: existingPhone,
        status: "Pending",
        updatedAt: now,
      };
      await adminUpsertDocument(docPath, updates);
      await syncPublicStatus(teacherId, phone, {
        name: String(updates.name || existing.name || ""),
        collegeName: String(updates.collegeName ?? existing.collegeName ?? ""),
        status: "Pending",
        adminMessage: typeof existing.adminMessage === "string" ? existing.adminMessage : "",
        photoUrl: String(updates.photoUrl ?? existing.photoUrl ?? ""),
      });
      return jsonResponse({ success: true, teacherId });
    }

    return jsonResponse({ success: false, error: "অজানা অনুরোধ।" }, 400);
  } catch {
    return jsonResponse(
      { success: false, error: "সার্ভার ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      500
    );
  }
};
