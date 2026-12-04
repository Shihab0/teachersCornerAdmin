import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bold,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Globe,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Plus,
  Quote,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useBlogPosts } from "../../hooks/useBlogPosts";
import {
  BLOG_CATEGORIES,
  compressCoverImage,
  estimateReadTime,
  formatBengaliDate,
  generateSlug,
  resolveBlogCoverImage,
  sanitizeBlogUrl,
  STARTER_BLOG_POSTS,
} from "../../lib/blogContent";
import { BlogPost, BlogStatus } from "../../types";
import { RichArticleBody } from "../blog/RichArticleBody";
import { ConfirmDialog } from "../modals/ConfirmDialog";

interface EditorFormState {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  authorName: string;
  status: BlogStatus;
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  publishedAt?: number;
}

const EMPTY_FORM: EditorFormState = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: BLOG_CATEGORIES[0],
  coverImage: "",
  authorName: "Teacher's Corner Editorial",
  status: "Draft",
  seoTitle: "",
  metaDescription: "",
  keywords: "",
};

export const BlogManager: React.FC = () => {
  const {
    posts: firestorePosts,
    firestoreCount,
    loading,
    saveBlogPost,
    deleteBlogPost,
    seedStarterPosts,
  } = useBlogPosts(true);

  const [mode, setMode] = useState<"list" | "editor">("list");
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [form, setForm] = useState<EditorFormState>(EMPTY_FORM);
  const [slugLocked, setSlugLocked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | BlogStatus>("All");
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);

  // Inline link insertion state (replaces window.prompt)
  const [showLinkBox, setShowLinkBox] = useState(false);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("https://");

  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayPosts = useMemo(() => {
    const source = firestoreCount > 0 ? firestorePosts : STARTER_BLOG_POSTS;
    const q = search.trim().toLowerCase();
    return source.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [firestorePosts, firestoreCount, search, statusFilter]);

  const counts = useMemo(() => {
    const source = firestoreCount > 0 ? firestorePosts : STARTER_BLOG_POSTS;
    return {
      total: source.length,
      published: source.filter((p) => p.status === "Published").length,
      draft: source.filter((p) => p.status === "Draft").length,
      totalViews: source.reduce((sum, p) => sum + (p.viewCount || 0), 0),
    };
  }, [firestorePosts, firestoreCount]);

  const openNewEditor = () => {
    setForm(EMPTY_FORM);
    setSlugLocked(false);
    setEditorTab("write");
    setShowLinkBox(false);
    setMode("editor");
  };

  const openEditEditor = (post: BlogPost, startPreview = false) => {
    setForm({
      id: post.isStarter ? undefined : post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category || BLOG_CATEGORIES[0],
      coverImage: post.coverImage || "",
      authorName: post.authorName || "Teacher's Corner Editorial",
      status: post.status,
      seoTitle: post.seoTitle || post.title,
      metaDescription: post.metaDescription || post.excerpt,
      keywords: post.keywords || "",
      publishedAt: post.publishedAt,
    });
    setSlugLocked(true);
    setEditorTab(startPreview ? "preview" : "write");
    setShowLinkBox(false);
    setMode("editor");
  };

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: !slugLocked ? generateSlug(val) : prev.slug,
    }));
  };

  const insertFormatting = (
    prefix: string,
    suffix = "",
    placeholder = "টেক্সট"
  ) => {
    const textarea = contentTextareaRef.current;
    if (!textarea) {
      setForm((prev) => ({
        ...prev,
        content: `${prev.content}${prev.content ? "\n" : ""}${prefix}${placeholder}${suffix}`,
      }));
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = form.content.slice(start, end) || placeholder;
    const before = form.content.slice(0, start);
    const after = form.content.slice(end);
    const updated = `${before}${prefix}${selected}${suffix}${after}`;

    setForm((prev) => ({ ...prev, content: updated }));

    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handleInsertLink = () => {
    const safeUrl = sanitizeBlogUrl(linkUrl, false);
    if (!safeUrl) {
      toast.error("সঠিক https:// বা / দিয়ে শুরু হওয়া লিংক দিন।");
      return;
    }
    const label = linkLabel.trim() || "বিস্তারিত দেখুন";
    insertFormatting(`[${label}](`, ")", safeUrl);
    setShowLinkBox(false);
    setLinkLabel("");
    setLinkUrl("https://");
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("অনুগ্রহ করে একটি ইমেজ ফাইল (JPG/PNG/WebP) সিলেক্ট করুন।");
      return;
    }
    setIsCompressing(true);
    try {
      const compressed = await compressCoverImage(file);
      setForm((prev) => ({ ...prev, coverImage: compressed }));
      toast.success("কভার ছবি কমপ্রেস হয়ে যুক্ত হয়েছে!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "ছবি আপলোড করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsCompressing(false);
      e.target.value = "";
    }
  };

  const handleSave = async (targetStatus: BlogStatus) => {
    if (!form.title.trim()) {
      toast.error("আর্টিকেলের শিরোনাম (Title) লিখুন।");
      return;
    }
    if (!form.content.trim()) {
      toast.error("আর্টিকেলের মূল লেখা (Content) লিখুন।");
      return;
    }

    setIsSaving(true);
    try {
      const cleanCover = form.coverImage.startsWith("/src/")
        ? ""
        : sanitizeBlogUrl(form.coverImage, true);

      await saveBlogPost(
        {
          ...form,
          coverImage: cleanCover,
          status: targetStatus,
        },
        form.id
      );

      toast.success(
        targetStatus === "Published"
          ? "ব্লগ পোস্ট সফলভাবে পাবলিশ হয়েছে!"
          : "ব্লগ পোস্ট ড্রাফট হিসেবে সেভ হয়েছে।"
      );
      setMode("list");
    } catch {
      toast.error("পোস্ট সেভ করতে সমস্যা হয়েছে।");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPost) => {
    if (post.isStarter) {
      toast.info("প্রথমে '৩টি SEO পোস্ট ইমপোর্ট করুন' বাটনে ক্লিক করে ডাটাবেসে আনুন।");
      return;
    }
    const nextStatus: BlogStatus =
      post.status === "Published" ? "Draft" : "Published";
    try {
      await saveBlogPost({ ...post, status: nextStatus }, post.id);
      toast.success(
        nextStatus === "Published"
          ? "পোস্ট পাবলিশ করা হয়েছে!"
          : "পোস্ট ড্রাফটে নেওয়া হয়েছে।"
      );
    } catch {
      toast.error("স্ট্যাটাস পরিবর্তন করতে সমস্যা হয়েছে।");
    }
  };

  const handleSeedStarters = async () => {
    setIsSeeding(true);
    try {
      await seedStarterPosts();
      toast.success("৩টি SEO-রেডি ব্লগ পোস্ট আপনার ডাটাবেসে যুক্ত হয়েছে!");
    } catch {
      toast.error("ইমপোর্ট করতে সমস্যা হয়েছে।");
    } finally {
      setIsSeeding(false);
    }
  };

  if (mode === "editor") {
    const previewPost: BlogPost = {
      id: form.id || "preview",
      title: form.title || "শিরোনামহীন ব্লগ পোস্ট",
      slug: form.slug || "untitled-post",
      excerpt: form.excerpt,
      content: form.content || "এখানে আপনার আর্টিকেলের লেখা দেখা যাবে...",
      category: form.category,
      coverImage: form.coverImage,
      authorName: form.authorName,
      readTimeMinutes: estimateReadTime(form.content),
      status: form.status,
      seoTitle: form.seoTitle || form.title,
      metaDescription: form.metaDescription || form.excerpt,
      keywords: form.keywords,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      publishedAt: form.publishedAt || Date.now(),
    };

    const seoTitleDisplay = (form.seoTitle || form.title || "Article Title").slice(
      0,
      70
    );
    const metaDescDisplay = (
      form.metaDescription ||
      form.excerpt ||
      "এখানে আপনার আর্টিকেলের সংক্ষিপ্ত SEO বিবরণ Google সার্চ রেজাল্টে দেখা যাবে।"
    ).slice(0, 165);

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6 fade-in">
        {/* Top Editor Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode("list")}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>তালিকায় ফিরুন</span>
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditorTab("write")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  editorTab === "write"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Edit3 size={13} />
                <span>লিখুন</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab("preview")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  editorTab === "preview"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Eye size={13} />
                <span>প্রিভিউ</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave("Draft")}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Save size={14} />
              <span>ড্রাফট সেভ</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave("Published")}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Globe size={14} />
              )}
              <span>পাবলিশ করুন</span>
            </button>
          </div>
        </div>

        {editorTab === "preview" ? (
          <div className="p-6 sm:p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-8 max-w-4xl mx-auto font-editorial">
            <div className="max-w-[740px] mx-auto space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {previewPost.category}
                </span>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  {previewPost.readTimeMinutes} মিনিট পড়া
                </span>
                <span>·</span>
                <span>{previewPost.authorName}</span>
              </div>

              <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-normal text-slate-950 dark:text-white leading-[1.36]">
                {previewPost.title}
              </h1>

              {previewPost.excerpt && (
                <p className="font-editorial text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-[1.85] tracking-normal font-normal">
                  {previewPost.excerpt}
                </p>
              )}
            </div>

            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              <img
                src={resolveBlogCoverImage(previewPost)}
                alt={previewPost.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="max-w-[740px] mx-auto pt-2">
              <RichArticleBody content={previewPost.content} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Editor Column */}
            <div className="lg:col-span-8 space-y-5">
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    আর্টিকেলের শিরোনাম (Title) *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="যেমন: কিশোরগঞ্জে এসএসসি ও এইচএসসি বিজ্ঞানের সেরা টিউটর বাছাইয়ের গাইড"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-sm sm:text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      URL Slug (ইংরেজিতে) *
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={form.slug}
                        onChange={(e) => {
                          setSlugLocked(true);
                          setForm((prev) => ({
                            ...prev,
                            slug: e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]/g, "-"),
                          }));
                        }}
                        placeholder="kishoreganj-tuition-guide"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSlugLocked(false);
                          setForm((prev) => ({
                            ...prev,
                            slug: generateSlug(prev.title),
                          }));
                        }}
                        title="শিরোনাম থেকে Slug তৈরি করুন"
                        className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer shrink-0"
                      >
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      ক্যাটাগরি (Category)
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {BLOG_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    সংক্ষিপ্ত সারসংক্ষেপ (Excerpt)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={form.excerpt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                    }
                    placeholder="১–২ বাক্যে মূল বিষয় লিখুন—এটি ব্লগ কার্ডে প্রদর্শিত হবে..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                  />
                </div>
              </div>

              {/* Rich Formatting Editor */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => insertFormatting("## ", "", "মূল শিরোনাম")}
                    title="বড় হেডিং (H2)"
                    className="px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Heading2 size={14} />
                    <span>H2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("### ", "", "উপ-শিরোনাম")}
                    title="ছোট হেডিং (H3)"
                    className="px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Heading3 size={14} />
                    <span>H3</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("**", "**", "গুরুত্বপূর্ণ লেখা")}
                    title="বোল্ড (Bold)"
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("*", "*", "ইটালিক লেখা")}
                    title="ইটালিক (Italic)"
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("- ", "", "তালিকার পয়েন্ট")}
                    title="বুলেট তালিকা"
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("1. ", "", "ক্রমিক পয়েন্ট")}
                    title="নম্বর তালিকা"
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ListOrdered size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("> ", "", "গুরুত্বপূর্ণ পরামর্শ")}
                    title="উদ্ধৃতি (Quote)"
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Quote size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLinkBox((prev) => !prev)}
                    title="লিংক যুক্ত করুন"
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      showLinkBox
                        ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                        : "hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <Link2 size={14} />
                    <span>লিংক</span>
                  </button>

                  <span className="ml-auto text-[11px] font-mono tabular-nums text-slate-400">
                    ~{estimateReadTime(form.content)} মিনিট পড়া
                  </span>
                </div>

                {showLinkBox && (
                  <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/20 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                      placeholder="লিংকের লেখা (যেমন: টিউটর রিকোয়েস্ট)"
                      className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://... বা /contact"
                      className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleInsertLink}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      যোগ করুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLinkBox(false)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <textarea
                  ref={contentTextareaRef}
                  rows={16}
                  value={form.content}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, content: e.target.value }))
                  }
                  placeholder="এখানে আপনার মূল আর্টিকেল লিখুন... উপরের টুলবার থেকে H2/H3 হেডিং, বোল্ড, বুলেট লিস্ট বা কোট ব্যবহার করতে পারবেন।"
                  className="w-full p-5 bg-white dark:bg-slate-900 text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none resize-y"
                />
              </div>
            </div>

            {/* Right Sidebar: Cover Image + SEO Panel */}
            <div className="lg:col-span-4 space-y-5">
              {/* Cover Image Card */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ImagePlus size={16} className="text-emerald-600" />
                    <span>কভার ছবি (Cover Image)</span>
                  </h3>
                  {form.coverImage && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, coverImage: "" }))}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  )}
                </div>

                <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
                  <img
                    src={resolveBlogCoverImage({
                      coverImage: form.coverImage,
                      slug: form.slug,
                    })}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={isCompressing}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isCompressing ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>
                    {isCompressing
                      ? "কমপ্রেস হচ্ছে..."
                      : "ডিভাইস থেকে ছবি আপলোড"}
                  </span>
                </button>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    অথবা ছবির লিংক দিন (URL)
                  </label>
                  <input
                    type="url"
                    value={form.coverImage.startsWith("data:") ? "" : form.coverImage}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, coverImage: e.target.value }))
                    }
                    placeholder="https://example.com/cover.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* SEO Settings & Google Snippet Preview */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles size={16} className="text-emerald-600" />
                  <span>SEO ও Google সার্চ সেটিংস</span>
                </h3>

                <div>
                  <div className="flex justify-between text-[11px] font-semibold mb-1">
                    <span className="text-slate-600 dark:text-slate-400">
                      SEO Title
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {form.seoTitle.length}/60
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={180}
                    value={form.seoTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seoTitle: e.target.value }))
                    }
                    placeholder={form.title || "সার্চ রেজাল্টের টাইটেল"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-semibold mb-1">
                    <span className="text-slate-600 dark:text-slate-400">
                      Meta Description
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {form.metaDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={350}
                    value={form.metaDescription}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        metaDescription: e.target.value,
                      }))
                    }
                    placeholder="Google সার্চে টাইটেলের নিচে দেখা যাবে এমন আকর্ষণীয় বিবরণ..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Keywords (কমা দিয়ে লিখুন)
                  </label>
                  <input
                    type="text"
                    maxLength={450}
                    value={form.keywords}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, keywords: e.target.value }))
                    }
                    placeholder="Kishoreganj tuition, home tutor, HSC physics"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    লেখকের নাম (Author)
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.authorName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, authorName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Google Snippet Live Preview */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-bold text-slate-400">
                    Google সার্চ প্রিভিউ:
                  </p>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate font-mono">
                      teacherscornerbd.com/blog/{form.slug || "post-slug"}
                    </p>
                    <p className="text-sm font-bold text-blue-700 dark:text-blue-400 line-clamp-1">
                      {seoTitleDisplay}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {metaDescDisplay}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6 fade-in">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
            SEO Blog Studio · কন্টেন্ট ম্যানেজার
          </p>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            ব্লগ ও আর্টিকেল প্রকাশনা
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            মোট {counts.total}টি পোস্ট · {counts.published}টি প্রকাশিত ·{" "}
            {counts.draft}টি ড্রাফট ·{" "}
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
              মোট {counts.totalViews.toLocaleString()} ভিউ
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {firestoreCount === 0 && (
            <button
              type="button"
              disabled={isSeeding}
              onClick={handleSeedStarters}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isSeeding ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} className="text-emerald-600" />
              )}
              <span>৩টি SEO পোস্ট ডাটাবেসে আনুন</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNewEditor}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus size={16} />
            <span>নতুন ব্লগ লিখুন</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 self-start">
          {(["All", "Published", "Draft"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {st === "All"
                ? "সবগুলো"
                : st === "Published"
                  ? "প্রকাশিত"
                  : "ড্রাফট"}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="পোস্ট খুঁজুন..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Post List */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
        </div>
      ) : displayPosts.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <FileText size={28} className="mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            কোনো ব্লগ পোস্ট পাওয়া যায়নি
          </p>
          <button
            type="button"
            onClick={openNewEditor}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            প্রথম পোস্ট লিখুন
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {displayPosts.map((post) => (
            <div
              key={post.id}
              className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <img
                  src={resolveBlogCoverImage(post)}
                  alt={post.title}
                  className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0 bg-slate-100 dark:bg-slate-800"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span
                      className={`font-bold ${
                        post.status === "Published"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {post.status === "Published" ? "Published" : "Draft"}
                    </span>
                    <span>·</span>
                    <span>{post.category}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      {formatBengaliDate(post.updatedAt || post.createdAt)}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                      <Eye size={12} className="text-emerald-600 dark:text-emerald-400" />
                      {(post.viewCount ?? 0).toLocaleString()} ভিউ
                    </span>
                    {post.isStarter && (
                      <>
                        <span>·</span>
                        <span className="text-slate-400">প্রাথমিক টেমপ্লেট</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                    {post.title}
                  </h3>
                  <p className="text-xs font-mono text-slate-400 truncate">
                    /blog/{post.slug}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditEditor(post, true)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye size={13} />
                  <span>প্রিভিউ</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditEditor(post, false)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 size={13} />
                  <span>এডিট</span>
                </button>
                {!post.isStarter && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(post)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 size={13} />
                      <span>
                        {post.status === "Published" ? "ড্রাফট করুন" : "পাবলিশ করুন"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      title="মুছে ফেলুন"
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="ব্লগ পোস্ট ডিলিট করবেন?"
        message={`"${deleteTarget?.title || ""}" স্থায়ীভাবে মুছে যাবে।`}
        isDanger={true}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          try {
            await deleteBlogPost(target.id);
            toast.success("ব্লগ পোস্ট ডিলিট করা হয়েছে।");
          } catch {
            toast.error("ডিলিট করতে সমস্যা হয়েছে।");
          }
        }}
      />
    </div>
  );
};
