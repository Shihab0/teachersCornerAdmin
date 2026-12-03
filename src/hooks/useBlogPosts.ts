import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { COLLECTIONS } from "../constants";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { BlogPost } from "../types";
import {
  estimateReadTime,
  generateSlug,
  sanitizeBlogUrl,
  STARTER_BLOG_POSTS,
} from "../lib/blogContent";

const STARTER_VIEWS_STORAGE_KEY = "tc_starter_blog_views";
const VIEWED_SESSION_PREFIX = "tc_blog_viewed_";
const STARTER_VIEWS_EVENT = "tc-starter-views-updated";
const viewedInMemory = new Set<string>();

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

export const useBlogPosts = (includeDrafts = false) => {
  const [firestorePosts, setFirestorePosts] = useState<BlogPost[]>([]);
  const [starterViews, setStarterViews] = useState<Record<string, number>>(() =>
    readStarterViews()
  );
  const [loading, setLoading] = useState(true);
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
  }, [includeDrafts]);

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
    recordBlogView,
    saveBlogPost,
    deleteBlogPost,
    seedStarterPosts,
  };
};
