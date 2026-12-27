import { doc, getDoc, setDoc, getDocs, collection, query, where } from "firebase/firestore";
import { db, auth, appId } from "./firebase";
import { Teacher } from "../types";
import { normalizePhoneVariations } from "./utils";

const BENGALI_TO_ASCII_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export const toAsciiPhone = (rawPhone: string): string =>
  (rawPhone || "")
    .replace(/[০-৯]/g, (d) => BENGALI_TO_ASCII_DIGITS[d] ?? d)
    .trim();

/**
 * Produces a Firestore-rule-safe document ID (`^[a-zA-Z0-9_\-+.]+$`, length 1..20)
 * for `tc_teacher_public_status/{phone}` so whitespace/punctuation in legacy numbers
 * never triggers `isValidId(phone)` permission denials.
 */
export const sanitizePublicStatusDocId = (rawPhone: string): string => {
  const ascii = toAsciiPhone(rawPhone);
  if (!ascii) return "";

  const digits = ascii.replace(/\D/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  if (digits.startsWith("01") && digits.length === 11) {
    return digits;
  }
  if (digits.startsWith("1") && digits.length === 10) {
    return `0${digits}`;
  }

  return ascii.replace(/[^a-zA-Z0-9_\-+.]/g, "").slice(0, 20);
};

export const syncTeacherPublicStatus = async (phone: string) => {
  const trimmedPhone = (phone || "").trim();
  const docId = sanitizePublicStatusDocId(trimmedPhone);
  if (!trimmedPhone || !docId) return;

  await auth.authStateReady();
  if (!auth.currentUser) {
    return;
  }

  const asciiPhone = toAsciiPhone(trimmedPhone);
  const variationSet = new Set<string>([trimmedPhone]);
  if (asciiPhone) {
    for (const v of normalizePhoneVariations(asciiPhone)) {
      if (v) variationSet.add(v);
    }
  }
  const variations = Array.from(variationSet).slice(0, 10);

  // Find ALL applications for this phone number in tc_teachers (used by Admin)
  const q =
    variations.length === 1
      ? query(
          collection(db, "artifacts", appId, "public", "data", "tc_teachers"),
          where("phone", "==", variations[0])
        )
      : query(
          collection(db, "artifacts", appId, "public", "data", "tc_teachers"),
          where("phone", "in", variations)
        );

  const querySnapshot = await getDocs(q);

  const publicDocRef = doc(
    db,
    "artifacts",
    appId,
    "public",
    "data",
    "tc_teacher_public_status",
    docId
  );

  if (querySnapshot.empty) {
    await setDoc(publicDocRef, { phone: docId, applications: [] });
    return;
  }

  const applications = querySnapshot.docs.slice(0, 20).map((d) => {
    const data = d.data() as Teacher;
    return {
      id: d.id,
      name: data.name || "",
      collegeName: data.collegeName || "",
      status: data.status || "Pending",
      adminMessage: data.adminMessage || "",
      photoUrl: data.photoUrl || "",
    };
  });

  await setDoc(publicDocRef, { phone: docId, applications });
};

/**
 * Safely updates or inserts a single teacher's entry inside tc_teacher_public_status/{phone}
 * Used when a teacher registers or updates their CV via OTP/Dashboard on the public page.
 */
export const upsertPublicTeacherStatusEntry = async (
  phone: string,
  entry: {
    id: string;
    name: string;
    collegeName: string;
    status: "Pending" | "Approved" | "Rejected";
    adminMessage?: string;
    photoUrl?: string;
  }
) => {
  const cleanPhone = sanitizePublicStatusDocId(phone);
  if (!cleanPhone) return;

  const publicDocRef = doc(
    db,
    "artifacts",
    appId,
    "public",
    "data",
    "tc_teacher_public_status",
    cleanPhone
  );
  const publicSnap = await getDoc(publicDocRef);

  const sanitizedEntry = {
    id: entry.id,
    name: entry.name || "",
    collegeName: entry.collegeName || "",
    status: entry.status,
    adminMessage: entry.adminMessage || "",
    photoUrl: entry.photoUrl || "",
  };

  if (publicSnap.exists()) {
    const existingApps: any[] = Array.isArray(publicSnap.data().applications)
      ? publicSnap.data().applications
      : [];
    const idx = existingApps.findIndex((a) => a.id === entry.id);
    let nextApps: any[];
    if (idx >= 0) {
      nextApps = [...existingApps];
      nextApps[idx] = {
        ...existingApps[idx],
        ...sanitizedEntry,
      };
    } else {
      nextApps = [...existingApps, sanitizedEntry];
    }
    await setDoc(publicDocRef, {
      phone: cleanPhone,
      applications: nextApps.slice(-20),
    });
  } else {
    await setDoc(publicDocRef, {
      phone: cleanPhone,
      applications: [sanitizedEntry],
    });
  }
};
