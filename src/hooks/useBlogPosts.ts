import { useEffect, useState, useMemo } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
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

export const useBlogPosts = (includeDrafts = false) => {
  const [firestorePosts, setFirestorePosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false);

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

  // Show starter SEO articles until the Firestore blog collection has posts
  const posts = useMemo(() => {
    if (firestorePosts.length > 0) return firestorePosts;
    if (!hasLoadedFromServer) return STARTER_BLOG_POSTS;
    return includeDrafts ? [] : STARTER_BLOG_POSTS;
  }, [firestorePosts, hasLoadedFromServer, includeDrafts]);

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
    try {
      for (const starter of STARTER_BLOG_POSTS) {
        const { id: _id, isStarter: _starter, ...rest } = starter;
        const isExternalOrData =
          rest.coverImage.startsWith("http") || rest.coverImage.startsWith("data:");
        await addDoc(colRef, {
          ...rest,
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
    saveBlogPost,
    deleteBlogPost,
    seedStarterPosts,
  };
};
