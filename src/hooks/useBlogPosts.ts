import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { COLLECTIONS } from "../constants";
import { appId, db, handleFirestoreError, OperationType } from "../lib/firebase";
import { BlogPost } from "../types";
import {
  estimateReadTime,
  generateSlug,
  sanitizeBlogUrl,
  STARTER_BLOG_POSTS,
} from "../lib/blogContent";

const STARTER_VIEWS_STORAGE_KEY = "tc_starter_blog_views";
const VIEWED_SESSION_PREFIX = "tc_blog_viewed_";
const SLUG_CACHE_PREFIX = "tc_blog_slug_v1_";
const STARTER_VIEWS_EVENT = "tc-starter-views-updated";
const viewedInMemory = new Set<string>();

type FirestoreRestValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
};

type FirestoreRestRow = {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreRestValue>;
  };
};

function getRestString(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string
): string {
  return fields?.[key]?.stringValue ?? "";
}

function getRestNumber(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string
): number | undefined {
  const f = fields?.[key];
  if (!f) return undefined;
  if (typeof f.doubleValue === "number" && Number.isFinite(f.doubleValue)) {
    return f.doubleValue;
  }
  if (typeof f.integerValue === "string") {
    const n = Number(f.integerValue);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function decodeRestBlogDocument(row: FirestoreRestRow): BlogPost | null {
  const doc = row.document;
  if (!doc?.name || !doc.fields) return null;
  const id = doc.name.split("/").pop()?.trim() || "";
  if (!id) return null;

  const fields = doc.fields;
  const status = getRestString(fields, "status");
  if (status !== "Published" && status !== "Draft") return null;

  const title = getRestString(fields, "title");
  const slug = getRestString(fields, "slug");
  const content = getRestString(fields, "content");
  if (!title || !slug || !content) return null;

  return {
    id,
    title,
    slug,
    excerpt: getRestString(fields, "excerpt"),
    content,
    category: getRestString(fields, "category") || "অভিভাবক গাইড",
    coverImage: getRestString(fields, "coverImage"),
    authorName: getRestString(fields, "authorName") || "Teacher's Corner Editorial",
    readTimeMinutes: getRestNumber(fields, "readTimeMinutes") || estimateReadTime(content),
    status,
    seoTitle: getRestString(fields, "seoTitle") || title,
    metaDescription: getRestString(fields, "metaDescription"),
    keywords: getRestString(fields, "keywords"),
    viewCount: getRestNumber(fields, "viewCount") ?? 0,
    createdAt: getRestNumber(fields, "createdAt") || Date.now(),
    updatedAt: getRestNumber(fields, "updatedAt") || Date.now(),
    publishedAt: getRestNumber(fields, "publishedAt"),
  };
}

async function fetchPublishedBlogBySlugViaRest(slug: string): Promise<BlogPost | null> {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/artifacts/${appId}/public/data:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(6000),
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "tc_blog_posts" }],
        where: {
          compositeFilter: {
            op: "AND",
            filters: [
              {
                fieldFilter: {
                  field: { fieldPath: "status" },
                  op: "EQUAL",
                  value: { stringValue: "Published" },
                },
              },
              {
                fieldFilter: {
                  field: { fieldPath: "slug" },
                  op: "EQUAL",
                  value: { stringValue: slug },
                },
              },
            ],
          },
        },
        limit: 1,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Firestore REST runQuery failed (${res.status})`);
  }

  const rows = (await res.json()) as FirestoreRestRow[];
  for (const row of rows) {
    const parsed = decodeRestBlogDocument(row);
    if (parsed && parsed.status === "Published") {
      return parsed;
    }
  }
  return null;
}

function readPreloadedSlugPost(slug: string | null): BlogPost | null {
  if (!slug || typeof window === "undefined") return null;
  try {
    const preloaded = (window as unknown as { __TC_PRELOADED_BLOG_POST__?: BlogPost })
      .__TC_PRELOADED_BLOG_POST__;
    if (
      preloaded &&
      preloaded.id &&
      preloaded.slug &&
      preloaded.content &&
      preloaded.slug.toLowerCase() === slug.trim().toLowerCase()
    ) {
      return preloaded;
    }
    return null;
  } catch {
    return null;
  }
}

function readCachedSlugPost(slug: string | null): BlogPost | null {
  const preloaded = readPreloadedSlugPost(slug);
  if (preloaded) return preloaded;
  if (!slug) return null;
  try {
    const raw = window.localStorage.getItem(`${SLUG_CACHE_PREFIX}${slug.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BlogPost;
    if (parsed && parsed.id && parsed.slug && parsed.content) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedSlugPost(post: BlogPost) {
  if (!post?.slug || post.isStarter) return;
  try {
    const cacheCopy: BlogPost =
      post.coverImage && post.coverImage.startsWith("data:") && post.coverImage.length > 120000
        ? { ...post, coverImage: "" }
        : post;
    window.localStorage.setItem(
      `${SLUG_CACHE_PREFIX}${post.slug.toLowerCase()}`,
      JSON.stringify(cacheCopy)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function readStarterViews(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STARTER_VIEWS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const safe: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
        safe[key] = Math.floor(val);
      }
    }
    return safe;
  } catch {
    return {};
  }
}

function incrementStarterView(postId: string) {
  try {
    const current = readStarterViews();
    current[postId] = (current[postId] || 0) + 1;
    window.localStorage.setItem(STARTER_VIEWS_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(STARTER_VIEWS_EVENT));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function hasViewedInSession(postId: string): boolean {
  if (viewedInMemory.has(postId)) return true;
  try {
    return window.sessionStorage.getItem(`${VIEWED_SESSION_PREFIX}${postId}`) === "1";
  } catch {
    return false;
  }
}

function markViewedInSession(postId: string) {
  viewedInMemory.add(postId);
  try {
    window.sessionStorage.setItem(`${VIEWED_SESSION_PREFIX}${postId}`, "1");
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export const useBlogPostBySlug = (
  slug: string | null,
  loadedPosts: BlogPost[]
) => {
  const normalizedSlug = slug ? slug.trim().toLowerCase() : "";

  const matchedFromList = useMemo(() => {
    if (!slug) return null;
    return (
      loadedPosts.find((p) => p.slug === slug) ||
      loadedPosts.find((p) => p.slug.toLowerCase() === normalizedSlug) ||
      null
    );
  }, [loadedPosts, slug, normalizedSlug]);

  const [directPost, setDirectPost] = useState<BlogPost | null>(() =>
    readCachedSlugPost(slug)
  );
  const [fetching, setFetching] = useState<boolean>(
    () => Boolean(slug && !matchedFromList && !readCachedSlugPost(slug))
  );

  useEffect(() => {
    if (!slug) {
      setDirectPost(null);
      setFetching(false);
      return;
    }

    const cached = readCachedSlugPost(slug);
    if (cached) {
      setDirectPost(cached);
    } else {
      setDirectPost(null);
    }

    let cancelled = false;
    setFetching(!matchedFromList && !cached);

    const resolveSlug = async () => {
      const candidates: string[] = [slug];
      if (normalizedSlug && normalizedSlug !== slug) {
        candidates.push(normalizedSlug);
      }

      const fetchViaRest = async (): Promise<BlogPost | null> => {
        for (const candidate of candidates) {
          const res = await fetchPublishedBlogBySlugViaRest(candidate);
          if (res) return res;
        }
        return null;
      };

      const fetchViaSdk = async (): Promise<BlogPost | null> => {
        const colRef = collection(db, COLLECTIONS.BLOG_POSTS);
        for (const candidate of candidates) {
          const snap = await getDocs(
            query(
              colRef,
              where("status", "==", "Published"),
              where("slug", "==", candidate),
              limit(1)
            )
          );
          if (!snap.empty) {
            const d = snap.docs[0];
            return { id: d.id, ...d.data() } as BlogPost;
          }
        }
        return null;
      };

      let found: BlogPost | null = null;

      try {
        const restPromise = fetchViaRest().catch(() => null);
        const sdkPromise = fetchViaSdk().catch(() => null);

        // Apply whichever single-document lookup returns a post first
        const firstNonNull = await new Promise<BlogPost | null>((resolve) => {
          let pending = 2;
          let settled = false;

          const finish = (val: BlogPost | null) => {
            pending -= 1;
            if (!settled && val) {
              settled = true;
              resolve(val);
            } else if (!settled && pending === 0) {
              settled = true;
              resolve(null);
            }
          };

          restPromise.then(finish);
          sdkPromise.then(finish);
        });

        found = firstNonNull;
      } catch {
        // Ignore lookup error and rely on fallback state
      }

      if (cancelled) return;

      if (found) {
        writeCachedSlugPost(found);
        setDirectPost(found);
      }
      setFetching(false);
    };

    resolveSlug();

    return () => {
      cancelled = true;
    };
  }, [slug, normalizedSlug]);

  const effectivePost = useMemo(() => {
    if (matchedFromList && !matchedFromList.isStarter) {
      return matchedFromList;
    }
    if (directPost) return directPost;
    return matchedFromList;
  }, [matchedFromList, directPost]);

  const isLoading = Boolean(slug && !effectivePost && fetching);

  return {
    post: effectivePost,
    isLoading,
  };
};

export const useBlogPosts = (includeDrafts = false, enabled = true) => {
  const [firestorePosts, setFirestorePosts] = useState<BlogPost[]>([]);
  const [starterViews, setStarterViews] = useState<Record<string, number>>(() =>
    readStarterViews()
  );
  const [loading, setLoading] = useState(enabled);
  const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false);

  useEffect(() => {
    const syncStarterViews = () => setStarterViews(readStarterViews());
    window.addEventListener(STARTER_VIEWS_EVENT, syncStarterViews);
    window.addEventListener("storage", syncStarterViews);
    return () => {
      window.removeEventListener(STARTER_VIEWS_EVENT, syncStarterViews);
      window.removeEventListener("storage", syncStarterViews);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const colRef = collection(db, COLLECTIONS.BLOG_POSTS);
    const q = includeDrafts
      ? query(colRef)
      : query(colRef, where("status", "==", "Published"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(
          (d) => ({ id: d.id, ...d.data() } as BlogPost)
        );
        docs.sort((a, b) => {
          const timeA = a.publishedAt || a.updatedAt || a.createdAt || 0;
          const timeB = b.publishedAt || b.updatedAt || b.createdAt || 0;
          return timeB - timeA;
        });
        setFirestorePosts(docs);
        setHasLoadedFromServer(true);
        setLoading(false);
      },
      (err) => {
        setHasLoadedFromServer(true);
        setLoading(false);
        if (includeDrafts) {
          handleFirestoreError(err, OperationType.LIST, COLLECTIONS.BLOG_POSTS);
        } else {
          console.warn("Blog posts listener fallback:", err);
        }
      }
    );

    return () => unsubscribe();
  }, [includeDrafts, enabled]);

  const starterPostsWithViews = useMemo(
    () =>
      STARTER_BLOG_POSTS.map((post) => ({
        ...post,
        viewCount: starterViews[post.id] ?? post.viewCount ?? 0,
      })),
    [starterViews]
  );

  // Show starter SEO articles until the Firestore blog collection has posts
  const posts = useMemo(() => {
    if (firestorePosts.length > 0) return firestorePosts;
    if (!hasLoadedFromServer) return starterPostsWithViews;
    return includeDrafts ? [] : starterPostsWithViews;
  }, [firestorePosts, hasLoadedFromServer, includeDrafts, starterPostsWithViews]);

  const recordBlogView = useCallback(
    async (post: Pick<BlogPost, "id" | "status" | "isStarter">) => {
      if (!post?.id || post.status !== "Published") return;
      if (hasViewedInSession(post.id)) return;
      markViewedInSession(post.id);

      if (post.isStarter || post.id.startsWith("starter-")) {
        incrementStarterView(post.id);
        return;
      }

      const targetPath = `${COLLECTIONS.BLOG_POSTS}/${post.id}`;
      try {
        await updateDoc(doc(db, COLLECTIONS.BLOG_POSTS, post.id), {
          viewCount: increment(1),
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (
          msg.toLowerCase().includes("permission") ||
          msg.toLowerCase().includes("insufficient")
        ) {
          handleFirestoreError(error, OperationType.UPDATE, targetPath);
        } else {
          console.warn("Blog view increment skipped:", error);
        }
      }
    },
    []
  );

  const saveBlogPost = async (
    input: Partial<BlogPost> & { title: string; content: string; status: "Draft" | "Published" },
    existingId?: string
  ) => {
    const now = Date.now();
    const safeSlug = generateSlug(input.slug || input.title).slice(0, 200);
    const safeCover = sanitizeBlogUrl(input.coverImage || "", true).slice(0, 350000);
    const title = input.title.trim().slice(0, 250);
    const content = input.content.trim().slice(0, 60000);
    const excerpt = (input.excerpt || content.replace(/[#>*_-]/g, "").slice(0, 180))
      .trim()
      .slice(0, 600);

    const payload = {
      title,
      slug: safeSlug,
      excerpt,
      content,
      category: (input.category || "অভিভাবক গাইড").trim().slice(0, 100),
      coverImage: safeCover,
      authorName: (input.authorName || "Teacher's Corner Editorial").trim().slice(0, 120),
      readTimeMinutes: estimateReadTime(content),
      status: input.status,
      seoTitle: (input.seoTitle || title).trim().slice(0, 200),
      metaDescription: (input.metaDescription || excerpt).trim().slice(0, 400),
      keywords: (input.keywords || "").trim().slice(0, 500),
      updatedAt: now,
      ...(input.status === "Published"
        ? { publishedAt: input.publishedAt || now }
        : {}),
    };

    try {
      if (existingId && !existingId.startsWith("starter-")) {
        await updateDoc(doc(db, COLLECTIONS.BLOG_POSTS, existingId), payload);
        return existingId;
      } else {
        const ref = await addDoc(collection(db, COLLECTIONS.BLOG_POSTS), {
          ...payload,
          viewCount: 0,
          createdAt: now,
        });
        return ref.id;
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        COLLECTIONS.BLOG_POSTS
      );
      throw error;
    }
  };

  const deleteBlogPost = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.BLOG_POSTS, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, COLLECTIONS.BLOG_POSTS);
      throw error;
    }
  };

  const seedStarterPosts = async () => {
    const colRef = collection(db, COLLECTIONS.BLOG_POSTS);
    const localViews = readStarterViews();
    try {
      for (const starter of STARTER_BLOG_POSTS) {
        const { id, isStarter: _starter, ...rest } = starter;
        const isExternalOrData =
          rest.coverImage.startsWith("http") || rest.coverImage.startsWith("data:");
        const initialViews = Math.max(0, Math.floor(localViews[id] || 0));
        await addDoc(colRef, {
          ...rest,
          viewCount: initialViews,
          coverImage: isExternalOrData ? sanitizeBlogUrl(rest.coverImage, true) : "",
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.BLOG_POSTS);
      throw error;
    }
  };

  return {
    posts,
    firestoreCount: firestorePosts.length,
    loading,
    hasLoadedFromServer,
    recordBlogView,
    saveBlogPost,
    deleteBlogPost,
    seedStarterPosts,
  };
};
