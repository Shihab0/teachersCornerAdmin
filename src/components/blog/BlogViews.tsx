import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Heart,
  MessageCircle,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BlogPost } from "../../types";
import {
  BLOG_CATEGORIES,
  formatBengaliDate,
  resolveBlogCoverImage,
} from "../../lib/blogContent";
import { RichArticleBody } from "./RichArticleBody";

interface BlogCardProps {
  post: BlogPost;
  onSelect: (slug: string) => void;
}

const BlogPostCard: React.FC<BlogCardProps> = ({ post, onSelect }) => {
  const coverSrc = resolveBlogCoverImage(post);
  const [imgError, setImgError] = useState(false);

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3 }}
      onClick={() => onSelect(post.slug)}
      className="group rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0b1120]/90 overflow-hidden flex flex-col justify-between hover:border-emerald-500/45 dark:hover:border-emerald-400/45 transition-colors cursor-pointer"
    >
      <div>
        <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
          {!imgError ? (
            <img
              src={coverSrc}
              alt={post.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-emerald-600">
              <BookOpen size={28} />
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-3 font-editorial">
          {/* Zero-pill metadata */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {post.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {post.readTimeMinutes || 3} মিনিট পড়া
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Eye size={12} className="text-emerald-600 dark:text-emerald-400" />
              {(post.viewCount ?? 0).toLocaleString()} ভিউ
            </span>
          </div>

          <h3 className="font-editorial text-[17px] sm:text-[19px] font-bold tracking-normal text-slate-900 dark:text-white leading-[1.48] line-clamp-2 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
            {post.title}
          </h3>

          <p className="font-editorial text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-300/90 leading-[1.78] tracking-normal line-clamp-3">
            {post.excerpt}
          </p>
        </div>
      </div>

      <div className="px-5 sm:px-6 pb-5 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-editorial">
        <span>{formatBengaliDate(post.publishedAt || post.createdAt)}</span>
        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
          <span>পড়ুন</span>
          <ArrowRight size={13} />
        </span>
      </div>
    </motion.article>
  );
};

interface FeaturedBlogSectionProps {
  posts: BlogPost[];
  onOpenBlogIndex: () => void;
  onOpenPost: (slug: string) => void;
}

export const FeaturedBlogSection: React.FC<FeaturedBlogSectionProps> = ({
  posts,
  onOpenBlogIndex,
  onOpenPost,
}) => {
  const sliderRef = useRef<HTMLDivElement>(null);

  if (!posts || posts.length === 0) return null;
  const topThree = posts.slice(0, 3);

  const scrollSlider = (direction: -1 | 1) => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section
      id="blog"
      className="py-16 md:py-24 px-4 sm:px-6 bg-white dark:bg-[#030712] overflow-x-clip transition-colors"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-10">
          <div className="max-w-2xl font-editorial">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-normal mb-2">
              টিউশন ও পড়াশোনার গাইড
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-[34px] font-bold text-slate-900 dark:text-white tracking-normal leading-[1.36] text-balance">
              অভিভাবক ও শিক্ষকদের জন্য দরকারি পরামর্শ
            </h2>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            {topThree.length > 1 && (
              <div className="flex md:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollSlider(-1)}
                  aria-label="পূর্ববর্তী গাইড"
                  className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex items-center justify-center hover:border-emerald-500/50 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlider(1)}
                  aria-label="পরবর্তী গাইড"
                  className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex items-center justify-center hover:border-emerald-500/50 transition-colors cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenBlogIndex}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>সবগুলো গাইড দেখুন</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div
          ref={sliderRef}
          className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0 no-scrollbar"
        >
          {topThree.map((post) => (
            <div
              key={post.id}
              className="w-[82vw] max-w-[330px] sm:w-[320px] md:w-auto md:max-w-none shrink-0 md:shrink snap-start flex [&>article]:w-full"
            >
              <BlogPostCard post={post} onSelect={onOpenPost} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

interface BlogArchivePageProps {
  posts: BlogPost[];
  onBackHome: () => void;
  onOpenPost: (slug: string) => void;
}

export const BlogArchivePage: React.FC<BlogArchivePageProps> = ({
  posts,
  onBackHome,
  onOpenPost,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>(BLOG_CATEGORIES);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== "all" && post.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.keywords.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, selectedCategory]);

  return (
    <main className="py-10 sm:py-16 px-4 sm:px-6 bg-[#fdfdfd] dark:bg-[#030712] min-h-[75vh] transition-colors">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer py-1.5"
          >
            <ArrowLeft size={16} />
            <span>হোমপেজে ফিরে যান</span>
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            মোট {filteredPosts.length}টি আর্টিকেল
          </span>
        </div>

        <header className="max-w-3xl space-y-3.5 font-editorial">
          <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 tracking-normal">
            Teacher&apos;s Corner টিউশন গাইড · কিশোরগঞ্জ
          </p>
          <h1 className="font-editorial text-2xl sm:text-4xl md:text-[42px] font-bold text-slate-900 dark:text-white tracking-normal text-balance leading-[1.34]">
            টিউটর নির্বাচন, বেতন কাঠামো ও পড়াশোনার পরামর্শ
          </h1>
          <p className="font-editorial text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-[1.8] tracking-normal">
            কিশোরগঞ্জের অভিভাবক ও শিক্ষকদের জন্য নিয়মিত প্রকাশিত বাস্তবভিত্তিক গাইডলাইন ও টিপস।
          </p>
        </header>

        {/* Search & Category Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 w-full lg:w-auto overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              সবগুলো
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="আর্টিকেল বা বিষয় খুঁজুন..."
              aria-label="ব্লগ আর্টিকেল খুঁজুন"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="সার্চ মুছুন"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
            <p className="text-base font-bold text-slate-800 dark:text-slate-200">
              আপনার খোঁজা অনুযায়ী কোনো আর্টিকেল পাওয়া যায়নি
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              অন্য ক্যাটাগরি বা সহজ কীওয়ার্ড দিয়ে চেষ্টা করে দেখুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              সব আর্টিকেল দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => (
              <BlogPostCard key={post.id} post={post} onSelect={onOpenPost} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

interface BlogPostReaderPageProps {
  slug: string;
  posts: BlogPost[];
  directPost?: BlogPost | null;
  isLoading?: boolean;
  onBackHome: () => void;
  onOpenBlogIndex: () => void;
  onOpenPost: (slug: string) => void;
  onRecordView?: (post: BlogPost) => void;
  onRequestTutor: () => void;
  onJoinTeacher: () => void;
}

export const BlogPostReaderPage: React.FC<BlogPostReaderPageProps> = ({
  slug,
  posts,
  directPost = null,
  isLoading = false,
  onBackHome,
  onOpenBlogIndex,
  onOpenPost,
  onRecordView,
  onRequestTutor,
  onJoinTeacher,
}) => {
  const [readProgress, setReadProgress] = useState(0);
  const onRecordViewRef = useRef(onRecordView);
  onRecordViewRef.current = onRecordView;

  const post = useMemo(() => {
    const lower = slug.toLowerCase();
    const listMatch =
      posts.find((p) => p.slug === slug) ||
      posts.find((p) => p.slug.toLowerCase() === lower);
    if (listMatch && !listMatch.isStarter) return listMatch;
    if (directPost && directPost.slug.toLowerCase() === lower) return directPost;
    return listMatch || directPost || undefined;
  }, [posts, slug, directPost]);

  const postId = post?.id;
  const postStatus = post?.status;
  const postIsStarter = Boolean(post?.isStarter);

  useEffect(() => {
    if (!postId || postStatus !== "Published") return;
    onRecordViewRef.current?.({
      id: postId,
      status: postStatus,
      isStarter: postIsStarter,
    } as BlogPost);
  }, [postId, postStatus, postIsStarter]);

  const relatedPosts = useMemo(
    () =>
      posts
        .filter((p) => p.slug.toLowerCase() !== slug.toLowerCase())
        .slice(0, 2),
    [posts, slug]
  );

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      setReadProgress(pct);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [slug]);

  // Sync dynamic SEO meta tags & Schema.org BlogPosting JSON-LD
  useEffect(() => {
    if (!post) return;
    const seoTitle = post.seoTitle || `${post.title} | Teacher's Corner`;
    const metaDesc = post.metaDescription || post.excerpt;
    const fullUrl = `${window.location.origin}/blog/${post.slug}`;
    const coverImg = resolveBlogCoverImage(post);
    const absoluteCover = coverImg.startsWith("http")
      ? coverImg
      : `${window.location.origin}${coverImg.startsWith("/") ? "" : "/"}${coverImg}`;

    document.title = seoTitle;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", metaDesc);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", seoTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", metaDesc);
    const ogUrl = document.getElementById("og-url-meta");
    if (ogUrl) ogUrl.setAttribute("content", fullUrl);
    const canonical = document.getElementById("canonical-link");
    if (canonical) canonical.setAttribute("href", fullUrl);
    if (!coverImg.startsWith("data:")) {
      const ogImage = document.getElementById("og-image-meta");
      const twImage = document.getElementById("twitter-image-meta");
      if (ogImage) ogImage.setAttribute("content", absoluteCover);
      if (twImage) twImage.setAttribute("content", absoluteCover);
    }

    const schemaId = "tc-blog-post-schema";
    let scriptEl = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = schemaId;
      scriptEl.type = "application/ld+json";
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: metaDesc,
      keywords: post.keywords,
      author: {
        "@type": "Organization",
        name: post.authorName || "Teacher's Corner",
      },
      publisher: {
        "@type": "Organization",
        name: "Teacher's Corner Kishoreganj",
        url: window.location.origin,
      },
      mainEntityOfPage: fullUrl,
      datePublished: new Date(post.publishedAt || post.createdAt).toISOString(),
      dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
    });

    return () => {
      const existing = document.getElementById(schemaId);
      if (existing) existing.remove();
    };
  }, [post]);

  if (!post && isLoading) {
    return (
      <main className="py-8 sm:py-16 px-4 sm:px-6 bg-[#fdfdfd] dark:bg-[#030712] min-h-[75vh] transition-colors font-editorial">
        <div className="max-w-4xl mx-auto space-y-8 sm:space-y-10 animate-pulse">
          <div className="max-w-[740px] mx-auto flex items-center justify-between pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="h-4 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-8 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="max-w-[740px] mx-auto space-y-4">
            <div className="h-4 w-56 rounded-lg bg-emerald-100 dark:bg-emerald-950/60" />
            <div className="h-9 sm:h-11 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-9 sm:h-11 w-4/5 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
          </div>

          <div className="max-w-4xl mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />

          <div className="max-w-[740px] mx-auto space-y-4 pt-2">
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-10/12 rounded bg-slate-200 dark:bg-slate-800" />
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 pt-2">
              আর্টিকেল লোড হচ্ছে...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="py-16 px-4 sm:px-6 bg-[#fdfdfd] dark:bg-[#030712] min-h-[70vh]">
        <div className="max-w-3xl mx-auto text-center space-y-5 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            আর্টিকেলটি খুঁজে পাওয়া যায়নি
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            সম্ভবত লিংকটি পরিবর্তিত হয়েছে বা পোস্টটি এখনো প্রকাশিত হয়নি।
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onOpenBlogIndex}
              className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              সব ব্লগ দেখুন
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
            >
              হোমপেজ
            </button>
          </div>
        </div>
      </main>
    );
  }

  const shareUrl = `${window.location.origin}/blog/${post.slug}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${post.title}\n${shareUrl}`
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("আর্টিকেলের লিংক কপি হয়েছে!");
    } catch {
      toast.error("লিংক কপি করা যায়নি।");
    }
  };

  return (
    <main className="py-8 sm:py-16 px-4 sm:px-6 bg-[#fdfdfd] dark:bg-[#030712] min-h-[75vh] transition-colors font-editorial">
      {/* Subtle Top Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 h-[3px] bg-emerald-600 dark:bg-emerald-400 z-50 transition-[width] duration-150 pointer-events-none"
        style={{ width: `${readProgress}%` }}
      />

      <article className="max-w-4xl mx-auto space-y-8 sm:space-y-12">
        {/* Top Breadcrumb & Share Controls */}
        <div className="max-w-[740px] mx-auto flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm font-bold">
            <button
              type="button"
              onClick={onOpenBlogIndex}
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>সব গাইড</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <button
              type="button"
              onClick={onBackHome}
              className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              হোমপেজ
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-xs font-bold transition-colors whitespace-nowrap"
            >
              <MessageCircle size={14} />
              <span>WhatsApp শেয়ার</span>
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Copy size={14} />
              <span>লিংক কপি</span>
            </button>
          </div>
        </div>

        {/* Centered Editorial Article Header */}
        <header className="max-w-[740px] mx-auto space-y-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {post.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {post.readTimeMinutes || 3} মিনিট পড়া
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatBengaliDate(post.publishedAt || post.createdAt)}</span>
            {post.authorName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{post.authorName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-slate-600 dark:text-slate-300">
              <Eye size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>{(post.viewCount ?? 0).toLocaleString()} বার দেখা হয়েছে</span>
            </span>
          </div>

          <h1 className="font-editorial text-[26px] sm:text-[34px] md:text-[40px] font-bold text-slate-950 dark:text-white tracking-normal text-balance leading-[1.36]">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="font-editorial text-[16.5px] sm:text-[19px] text-slate-600 dark:text-slate-300 leading-[1.85] tracking-normal font-normal pb-2">
              {post.excerpt}
            </p>
          )}
        </header>

        {/* Cover Image */}
        <div className="max-w-4xl mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
          <img
            src={resolveBlogCoverImage(post)}
            alt={post.title}
            className="w-full h-full object-cover"
            decoding="async"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Safe Formatted Article Content */}
        <div className="max-w-[740px] mx-auto pt-2 sm:pt-4">
          <RichArticleBody content={post.content} />
        </div>

        {/* Bottom Share & Conversion Callout */}
        <section className="max-w-[740px] mx-auto mt-12 p-6 sm:p-8 rounded-2xl bg-slate-50/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl font-editorial">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Teacher&apos;s Corner কিশোরগঞ্জ
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold tracking-normal leading-[1.4] text-slate-900 dark:text-white">
              কিশোরগঞ্জে যাচাইকৃত গৃহশিক্ষক বা টিউশন খুঁজছেন?
            </h2>
            <p className="font-editorial text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-[1.8]">
              অভিভাবকরা সম্পূর্ণ ফ্রি-তে টিউটর রিকোয়েস্ট করতে পারবেন এবং শিক্ষকরা ১ মিনিটেই সিভি জমা দিতে পারবেন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRequestTutor}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Heart size={15} />
              <span>টিউটর প্রয়োজন</span>
            </button>
            <button
              type="button"
              onClick={onJoinTeacher}
              className="px-5 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 hover:border-slate-300 rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Users size={15} />
              <span>শিক্ষক হিসেবে যোগ দিন</span>
            </button>
          </div>
        </section>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="max-w-4xl mx-auto pt-10 border-t border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold tracking-normal text-slate-900 dark:text-white">
                আরও পড়ুন
              </h2>
              <button
                type="button"
                onClick={onOpenBlogIndex}
                className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 cursor-pointer"
              >
                সব আর্টিকেল
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedPosts.map((rel) => (
                <BlogPostCard key={rel.id} post={rel} onSelect={onOpenPost} />
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
};
