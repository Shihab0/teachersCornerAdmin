import fs from "node:fs";
import path from "node:path";

const FIRESTORE_RUN_QUERY_URL =
  "https://firestore.googleapis.com/v1/projects/gen-lang-client-0924275377/databases/ai-studio-d3bf5a45-c218-48bb-b98d-e0fe74d9b20b/documents/artifacts/tc-admin-panel/public/data:runQuery";

const FALLBACK_ORIGIN = "https://teacherscornerbd.com";

interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
}

interface FirestoreRestRow {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreRestValue>;
  };
}

interface SeoBlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  authorName: string;
  readTimeMinutes: number;
  status: "Published" | "Draft";
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  viewCount: number;
  createdAt: number;
  updatedAt: number;
  publishedAt?: number;
}

const STARTER_POSTS_FALLBACK: SeoBlogPost[] = [
  {
    id: "starter-1",
    slug: "kishoreganj-e-bhalo-home-tutor-khujben-kivabe",
    title: "কিশোরগঞ্জে সন্তানের জন্য ভালো হোম টিউটর খুঁজবেন কীভাবে? অভিভাবকদের পূর্ণাঙ্গ গাইড",
    excerpt:
      "সঠিক গৃহশিক্ষক শিক্ষার্থীর ফলাফল ও আত্মবিশ্বাস বদলে দিতে পারেন। কিশোরগঞ্জে নিরাপদ ও যোগ্য টিউটর নির্বাচনের ৫টি কার্যকর ধাপ জানুন।",
    category: "অভিভাবক গাইড",
    coverImage: "",
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 4,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে ভালো হোম টিউটর খুঁজবেন কীভাবে? | Teacher's Corner",
    metaDescription:
      "কিশোরগঞ্জ শহরে সন্তানের জন্য যাচাইকৃত ও অভিজ্ঞ হোম টিউটর খোঁজার ৫টি সহজ ধাপ, ডেমো ক্লাস নিয়ম ও নিরাপত্তা পরামর্শ।",
    keywords:
      "Kishoreganj home tutor, কিশোরগঞ্জ গৃহশিক্ষক, Kishoreganj tuition media, টিউটর খোঁজার নিয়ম",
    viewCount: 0,
    createdAt: 1764068000000,
    updatedAt: 1764068000000,
    publishedAt: 1764068000000,
    content:
      "কিশোরগঞ্জে নির্ভরযোগ্য গৃহশিক্ষক বা হোম টিউটর নির্বাচনের আগে শিক্ষকের অ্যাকাডেমিক ব্যাকগ্রাউন্ড, পরিচয়, বাসার দূরত্ব ও ১-২টি ডেমো ক্লাস যাচাই করে নিন।",
  },
  {
    id: "starter-2",
    slug: "kishoreganj-tuition-salary-demo-class-guide",
    title: "কিশোরগঞ্জে শ্রেণি অনুযায়ী হোম টিউশনের বেতন কত ও ডেমো ক্লাসের নিয়ম",
    excerpt:
      "ক্লাস ১ থেকে এইচএসসি ও ইংরেজি মাধ্যমের টিউশনে কিশোরগঞ্জে প্রচলিত মাসিক সম্মানী কেমন হয় এবং কীভাবে ন্যায্য সম্মানী ঠিক করবেন।",
    category: "কিশোরগঞ্জ টিউশন",
    coverImage: "",
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 4,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে হোম টিউশনের মাসিক বেতন ও ডেমো ক্লাস গাইড",
    metaDescription:
      "কিশোরগঞ্জে প্রাইমারি, এসএসসি ও এইচএসসি টিউশনের প্রচলিত মাসিক সম্মানী, সপ্তাহে দিনের হিসাব ও ডেমো ক্লাসের নিয়ম জানুন।",
    keywords:
      "Kishoreganj tuition salary, টিউশন বেতন কিশোরগঞ্জ, HSC tutor Kishoreganj, demo class tuition",
    viewCount: 0,
    createdAt: 1764240800000,
    updatedAt: 1764240800000,
    publishedAt: 1764240800000,
    content:
      "কিশোরগঞ্জ সদর এলাকায় প্রাইমারি, মাধ্যমিক, এসএসসি ও এইচএসসি বিজ্ঞান বা ইংরেজি মাধ্যমের হোম টিউশনের প্রচলিত মাসিক সম্মানী ও ডেমো ক্লাসের নিয়মাবলি জানুন।",
  },
  {
    id: "starter-3",
    slug: "kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay",
    title: "কিশোরগঞ্জে শিক্ষক হিসেবে দ্রুত টিউশন পাওয়ার উপায় ও প্রফেশনাল সিভি গাইড",
    excerpt:
      "মেডিক্যাল, গুরুদয়াল কলেজ বা বিশ্ববিদ্যালয়ের শিক্ষার্থী হিসেবে কীভাবে নির্ভুল সিভি জমা দিয়ে দ্রুত পছন্দের টিউশন পাবেন তার কার্যকর কৌশল।",
    category: "টিউটর টিপস",
    coverImage: "",
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 3,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে শিক্ষক হিসেবে দ্রুত টিউশন পাওয়ার উপায় | Teacher's Corner",
    metaDescription:
      "কিশোরগঞ্জে টিউশন পেতে প্রফেশনাল টিউটর সিভি তৈরি, পছন্দের এলাকা ও বিষয় সেট করা এবং ডেমো ক্লাসে ভালো করার টিপস।",
    keywords:
      "tutor jobs Kishoreganj, টিউশন পেতে সিভি, Gurudayal college tutor, Kishoreganj medical tuition",
    viewCount: 0,
    createdAt: 1764413600000,
    updatedAt: 1764413600000,
    publishedAt: 1764413600000,
    content:
      "মেডিক্যাল, গুরুদয়াল কলেজ বা পাবলিক বিশ্ববিদ্যালয়ের শিক্ষার্থী হিসেবে দ্রুত টিউশন পেতে নির্ভুল সিভি, পছন্দের এলাকা ও ডেমো ক্লাসের প্রস্তুতি সম্পর্কে জানুন।",
  },
];

function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function getStr(fields: Record<string, FirestoreRestValue> | undefined, key: string): string {
  return fields?.[key]?.stringValue ?? "";
}

function getNum(fields: Record<string, FirestoreRestValue> | undefined, key: string): number | undefined {
  const f = fields?.[key];
  if (!f) return undefined;
  if (typeof f.doubleValue === "number" && Number.isFinite(f.doubleValue)) return f.doubleValue;
  if (typeof f.integerValue === "string") {
    const n = Number(f.integerValue);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function decodeRow(row: FirestoreRestRow): SeoBlogPost | null {
  const doc = row.document;
  if (!doc?.name || !doc.fields) return null;
  const id = doc.name.split("/").pop()?.trim() || "";
  if (!id) return null;

  const f = doc.fields;
  const status = getStr(f, "status");
  if (status !== "Published") return null;

  const title = getStr(f, "title");
  const slug = getStr(f, "slug");
  const content = getStr(f, "content");
  if (!title || !slug || !content) return null;

  return {
    id,
    title,
    slug,
    excerpt: getStr(f, "excerpt"),
    content,
    category: getStr(f, "category") || "অভিভাবক গাইড",
    coverImage: getStr(f, "coverImage"),
    authorName: getStr(f, "authorName") || "Teacher's Corner Editorial",
    readTimeMinutes: getNum(f, "readTimeMinutes") || 3,
    status: "Published",
    seoTitle: getStr(f, "seoTitle") || title,
    metaDescription: getStr(f, "metaDescription") || getStr(f, "excerpt"),
    keywords: getStr(f, "keywords"),
    viewCount: getNum(f, "viewCount") ?? 0,
    createdAt: getNum(f, "createdAt") || Date.now(),
    updatedAt: getNum(f, "updatedAt") || Date.now(),
    publishedAt: getNum(f, "publishedAt"),
  };
}

function resolveSafeBaseUrl(
  forwardedProto: string | null,
  forwardedHost: string | null,
  fallbackOrigin: string
): string {
  const rawProto = (forwardedProto || "https").split(",")[0].trim().toLowerCase();
  const safeProto = rawProto === "http" || rawProto === "https" ? rawProto : "https";
  const rawHost = (forwardedHost || "").split(",")[0].trim();

  if (
    rawHost &&
    rawHost.length <= 253 &&
    /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) &&
    !rawHost.includes("..")
  ) {
    return `${safeProto}://${rawHost}`;
  }

  return fallbackOrigin || FALLBACK_ORIGIN;
}

async function loadIndexHtmlTemplate(baseUrl: string): Promise<string> {
  const candidatePaths = [
    path.resolve(process.cwd(), "dist/index.html"),
    path.resolve(process.cwd(), "index.html"),
  ];
  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath)) {
        const html = fs.readFileSync(filePath, "utf8");
        if (html && html.includes("<div id=\"root\">")) {
          return html;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  const res = await fetch(`${baseUrl}/index.html`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) {
    throw new Error(`Failed to load index.html template (${res.status})`);
  }
  return await res.text();
}

async function fetchPostBySlug(slug: string): Promise<{ post: SeoBlogPost | null; ok: boolean }> {
  const candidates = [slug];
  const lower = slug.toLowerCase();
  if (lower !== slug) candidates.push(lower);

  try {
    for (const candidate of candidates) {
      const res = await fetch(FIRESTORE_RUN_QUERY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(5500),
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
                      value: { stringValue: candidate },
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
        return { post: null, ok: false };
      }

      const rows = (await res.json()) as FirestoreRestRow[];
      for (const row of rows) {
        const parsed = decodeRow(row);
        if (parsed) return { post: parsed, ok: true };
      }
    }

    const starter = STARTER_POSTS_FALLBACK.find(
      (p) => p.slug.toLowerCase() === lower
    );
    return { post: starter || null, ok: true };
  } catch {
    const starter = STARTER_POSTS_FALLBACK.find(
      (p) => p.slug.toLowerCase() === lower
    );
    return { post: starter || null, ok: Boolean(starter) };
  }
}

async function fetchPublishedPostsList(): Promise<SeoBlogPost[]> {
  try {
    const res = await fetch(FIRESTORE_RUN_QUERY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5500),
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
          limit: 50,
        },
      }),
    });

    if (res.ok) {
      const rows = (await res.json()) as FirestoreRestRow[];
      const posts = rows
        .map(decodeRow)
        .filter((p): p is SeoBlogPost => Boolean(p))
        .sort((a, b) => (b.publishedAt || b.createdAt) - (a.publishedAt || a.createdAt));
      if (posts.length > 0) return posts;
    }
  } catch {
    // Fall back to starter posts
  }
  return STARTER_POSTS_FALLBACK;
}

function renderPlainContentHtml(content: string): string {
  const lines = content.split(/\r?\n/);
  const blocks: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const cleanInline = line
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

    if (line.startsWith("## ")) {
      blocks.push(`<h2>${escapeHtml(cleanInline.slice(3))}</h2>`);
    } else if (line.startsWith("### ")) {
      blocks.push(`<h3>${escapeHtml(cleanInline.slice(4))}</h3>`);
    } else if (line.startsWith("> ")) {
      blocks.push(`<blockquote>${escapeHtml(cleanInline.slice(2))}</blockquote>`);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      blocks.push(`<p>• ${escapeHtml(cleanInline.slice(2))}</p>`);
    } else {
      blocks.push(`<p>${escapeHtml(cleanInline)}</p>`);
    }
  }

  return blocks.join("\n");
}

function injectMetaAndContent(
  template: string,
  options: {
    title: string;
    description: string;
    keywords?: string;
    canonicalUrl: string;
    ogType: "website" | "article";
    ogImage: string;
    jsonLd?: Record<string, unknown>;
    rootHtml: string;
    preloadPost?: SeoBlogPost;
  }
): string {
  const safeTitle = escapeHtml(options.title);
  const safeDesc = escapeHtml(options.description);
  const safeUrl = escapeHtml(options.canonicalUrl);
  const safeImg = escapeHtml(options.ogImage);

  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );

  if (options.keywords) {
    html = html.replace(
      /<meta\s+name="keywords"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="keywords" content="${escapeHtml(options.keywords)}" />`
    );
  }

  html = html.replace(
    /<link\s+rel="canonical"\s+id="canonical-link"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" id="canonical-link" href="${safeUrl}" />`
  );

  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${options.ogType}" />`
  );

  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );

  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );

  html = html.replace(
    /<meta\s+property="og:url"\s+id="og-url-meta"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" id="og-url-meta" content="${safeUrl}" />`
  );

  html = html.replace(
    /<meta\s+property="og:image"\s+id="og-image-meta"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" id="og-image-meta" content="${safeImg}" />`
  );

  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );

  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  html = html.replace(
    /<meta\s+name="twitter:image"\s+id="twitter-image-meta"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" id="twitter-image-meta" content="${safeImg}" />`
  );

  const headInjections: string[] = [];
  if (options.jsonLd) {
    headInjections.push(
      `<script type="application/ld+json" id="tc-blog-post-schema">${safeJsonScript(options.jsonLd)}</script>`
    );
  }
  if (options.preloadPost) {
    headInjections.push(
      `<script>window.__TC_PRELOADED_BLOG_POST__=${safeJsonScript(options.preloadPost)};</script>`
    );
  }

  if (headInjections.length > 0) {
    html = html.replace("</head>", `${headInjections.join("\n")}\n</head>`);
  }

  // Remove splash loader overlay on blog SSR responses so crawlers see content immediately
  html = html.replace(
    /<!-- 🚀 PWA সুন্দর লোডিং স্ক্রিন -->[\s\S]*?<div id="pwa-loader">[\s\S]*?<\/div>\s*(?=<noscript>)/i,
    ""
  );

  // Inject semantic pre-rendered HTML inside #root (React replaces #root on client mount)
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${options.rootHtml}</div>`
  );

  return html;
}

export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const baseUrl = resolveSafeBaseUrl(
    req.headers.get("x-forwarded-proto"),
    req.headers.get("x-forwarded-host") || req.headers.get("host"),
    url.origin
  );

  const trimmedPath = url.pathname.replace(/\/+$/, "") || "/";

  let template: string;
  try {
    template = await loadIndexHtmlTemplate(baseUrl);
  } catch {
    return new Response("Service temporarily unavailable", { status: 503 });
  }

  const defaultOgImage = `${baseUrl}/og-banner.jpg`;

  // Route 1: /blog (Blog Archive Index)
  if (trimmedPath.toLowerCase() === "/blog") {
    const posts = await fetchPublishedPostsList();
    const canonicalUrl = `${baseUrl}/blog`;
    const title = "টিউশন গাইড ও ব্লগ | Teacher's Corner Kishoreganj";
    const description =
      "কিশোরগঞ্জে গৃহশিক্ষক নির্বাচন, টিউশন বেতন কাঠামো, ডেমো ক্লাস নিয়ম ও পরীক্ষার প্রস্তুতি বিষয়ক বাস্তবভিত্তিক বাংলা ব্লগ।";

    const listHtml = `
<main style="max-width:960px;margin:40px auto;padding:24px;font-family:'Noto Sans Bengali',sans-serif;line-height:1.7;">
  <nav aria-label="Breadcrumb"><a href="${escapeHtml(baseUrl)}/">হোমপেজ</a> / টিউশন গাইড</nav>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <section>
    ${posts
      .map(
        (p) => `<article style="margin:24px 0;padding-bottom:16px;border-bottom:1px solid #e2e8f0;">
      <h2><a href="${escapeHtml(`${baseUrl}/blog/${encodeURIComponent(p.slug)}`)}">${escapeHtml(p.title)}</a></h2>
      <p>${escapeHtml(p.excerpt)}</p>
    </article>`
      )
      .join("\n")}
  </section>
</main>`;

    const html = injectMetaAndContent(template, {
      title,
      description,
      canonicalUrl,
      ogType: "website",
      ogImage: defaultOgImage,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonicalUrl,
      },
      rootHtml: listHtml,
    });

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=120, s-maxage=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Route 2: /blog/:slug (Individual Blog Post)
  const rawSlug = trimmedPath.slice("/blog/".length).split("/")[0] || "";
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug).trim();
  } catch {
    slug = rawSlug.trim();
  }

  if (!slug || slug.length > 200) {
    return Response.redirect(`${baseUrl}/blog`, 302);
  }

  const { post, ok } = await fetchPostBySlug(slug);

  if (!post) {
    const title = "আর্টিকেলটি খুঁজে পাওয়া যায়নি | Teacher's Corner";
    const description =
      "সম্ভবত লিংকটি পরিবর্তিত হয়েছে বা পোস্টটি এখনো প্রকাশিত হয়নি। কিশোরগঞ্জ টিউশন গাইডের সব আর্টিকেল দেখুন।";
    const notFoundHtml = `
<main style="max-width:740px;margin:48px auto;padding:24px;font-family:'Noto Sans Bengali',sans-serif;">
  <h1>আর্টিকেলটি খুঁজে পাওয়া যায়নি</h1>
  <p>${escapeHtml(description)}</p>
  <p><a href="${escapeHtml(`${baseUrl}/blog`)}">সব ব্লগ দেখুন</a> · <a href="${escapeHtml(baseUrl)}/">হোমপেজ</a></p>
</main>`;

    const html = injectMetaAndContent(template, {
      title,
      description,
      canonicalUrl: `${baseUrl}/blog/${encodeURIComponent(slug)}`,
      ogType: "website",
      ogImage: defaultOgImage,
      rootHtml: notFoundHtml,
    });

    return new Response(html, {
      status: ok ? 404 : 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const canonicalUrl = `${baseUrl}/blog/${encodeURIComponent(post.slug)}`;
  const seoTitle = post.seoTitle || `${post.title} | Teacher's Corner`;
  const metaDesc = post.metaDescription || post.excerpt;
  const ogImage =
    post.coverImage && /^https?:\/\//i.test(post.coverImage.trim())
      ? post.coverImage.trim()
      : defaultOgImage;

  const articleHtml = `
<main style="max-width:740px;margin:40px auto;padding:24px;font-family:'Noto Sans Bengali',sans-serif;line-height:1.85;">
  <nav aria-label="Breadcrumb"><a href="${escapeHtml(baseUrl)}/">হোমপেজ</a> / <a href="${escapeHtml(`${baseUrl}/blog`)}">টিউশন গাইড</a></nav>
  <article>
    <p>${escapeHtml(post.category)} · ${escapeHtml(post.authorName)}</p>
    <h1>${escapeHtml(post.title)}</h1>
    ${post.excerpt ? `<p><strong>${escapeHtml(post.excerpt)}</strong></p>` : ""}
    ${renderPlainContentHtml(post.content)}
  </article>
</main>`;

  const html = injectMetaAndContent(template, {
    title: seoTitle,
    description: metaDesc,
    keywords: post.keywords,
    canonicalUrl,
    ogType: "article",
    ogImage,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: metaDesc,
      keywords: post.keywords,
      image: ogImage,
      author: {
        "@type": "Organization",
        name: post.authorName || "Teacher's Corner",
      },
      publisher: {
        "@type": "Organization",
        name: "Teacher's Corner Kishoreganj",
        url: baseUrl,
      },
      mainEntityOfPage: canonicalUrl,
      datePublished: new Date(post.publishedAt || post.createdAt).toISOString(),
      dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
    },
    rootHtml: articleHtml,
    preloadPost: post,
  });

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=120, s-maxage=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
