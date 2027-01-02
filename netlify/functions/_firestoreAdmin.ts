import crypto from "crypto";

/**
 * Minimal Firestore REST client authenticated with a Firebase service
 * account. Used only by server-side functions so privileged reads/writes
 * never depend on permissive client-facing Firestore rules.
 *
 * Configure ONE of:
 *   FIREBASE_SERVICE_ACCOUNT_JSON  - full service-account JSON as a string
 *   FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
 * Optionally:
 *   FIRESTORE_DATABASE_ID          - defaults to the app's named database
 */

const DEFAULT_DATABASE_ID = "ai-studio-d3bf5a45-c218-48bb-b98d-e0fe74d9b20b";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/datastore";

interface ServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

const globalState = globalThis as unknown as {
  __tcFirestoreToken?: { value: string; expiresAt: number };
};

function loadServiceAccount(): ServiceAccount | null {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const projectId = String(parsed.project_id || "").trim();
      const clientEmail = String(parsed.client_email || "").trim();
      const privateKey = String(parsed.private_key || "").replace(/\\n/g, "\n");
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch {
      return null;
    }
    return null;
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

export function isFirestoreAdminConfigured(): boolean {
  return loadServiceAccount() !== null;
}

function base64Url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const cached = globalState.__tcFirestoreToken;
  if (cached && Date.now() < cached.expiresAt - 60_000) {
    return cached.value;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: account.clientEmail,
      sub: account.clientEmail,
      aud: TOKEN_URL,
      scope: SCOPE,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const unsigned = `${header}.${claims}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = signer.sign(account.privateKey).toString("base64url");
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Firestore admin auth failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error("Firestore admin auth returned no token");
  }
  globalState.__tcFirestoreToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return data.access_token;
}

// --- Firestore REST value encoding/decoding ---

type FirestoreValue = Record<string, unknown>;

export function encodeValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }
  if (typeof value === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = encodeValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function decodeValue(value: FirestoreValue): unknown {
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("stringValue" in value) return value.stringValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) {
    const arr = value.arrayValue as { values?: FirestoreValue[] };
    return (arr.values || []).map(decodeValue);
  }
  if ("mapValue" in value) {
    const map = value.mapValue as { fields?: Record<string, FirestoreValue> };
    return decodeFields(map.fields || {});
  }
  return null;
}

function decodeFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v);
  }
  return out;
}

function encodeFields(data: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) fields[k] = encodeValue(v);
  }
  return fields;
}

// --- Document operations ---

async function firestoreRequest(
  method: string,
  documentPath: string,
  query: Record<string, string | string[]> = {},
  body?: Record<string, unknown>
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const account = loadServiceAccount();
  if (!account) {
    throw new Error("Firestore admin credentials are not configured");
  }
  const databaseId = (process.env.FIRESTORE_DATABASE_ID || "").trim() || DEFAULT_DATABASE_ID;
  const token = await getAccessToken(account);

  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(account.projectId)}` +
      `/databases/${encodeURIComponent(databaseId)}/documents/${documentPath}`
  );
  for (const [k, v] of Object.entries(query)) {
    if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k, item));
    else url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });

  if (res.status === 404) return { status: 404, data: null };
  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(`Firestore admin request failed (${res.status})`);
  }
  return { status: res.status, data };
}

export async function adminGetDocument(
  documentPath: string
): Promise<Record<string, unknown> | null> {
  const { status, data } = await firestoreRequest("GET", documentPath);
  if (status === 404 || !data) return null;
  return decodeFields((data.fields as Record<string, FirestoreValue>) || {});
}

export async function adminCreateDocument(
  collectionPath: string,
  documentId: string,
  data: Record<string, unknown>
): Promise<void> {
  await firestoreRequest("POST", collectionPath, { documentId }, { fields: encodeFields(data) });
}

/** Creates the document if missing, otherwise patches only the given fields. */
export async function adminUpsertDocument(
  documentPath: string,
  data: Record<string, unknown>
): Promise<void> {
  const fields = Object.keys(data).filter((k) => data[k] !== undefined);
  await firestoreRequest(
    "PATCH",
    documentPath,
    { "updateMask.fieldPaths": fields },
    { fields: encodeFields(data) }
  );
}
