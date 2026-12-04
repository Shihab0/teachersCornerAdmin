const FIRESTORE_RUN_QUERY_URL =
  "https://firestore.googleapis.com/v1/projects/gen-lang-client-0924275377/databases/ai-studio-d3bf5a45-c218-48bb-b98d-e0fe74d9b20b/documents/artifacts/tc-admin-panel/public/data:runQuery";

const FALLBACK_BLOG_SLUGS = [
  "kishoreganj-e-bhalo-home-tutor-khujben-kivabe",
  "kishoreganj-tuition-salary-demo-class-guide",
  "kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay",
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchPublishedBlogEntries(
  today: string
): Promise<Array<{ path: string; lastmod: string; changefreq: string; priority: string }>> {
  try {
    const res = await fetch(FIRESTORE_RUN_QUERY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(6000),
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
    });

    if (res.ok) {
      const rows = (await res.json()) as Array<{
        document?: {
          fields?: {
            slug?: { stringValue?: string };
            status?: { stringValue?: string };
            updatedAt?: { integerValue?: string; doubleValue?: number };
          };
        };
      }>;

      const entries: Array<{
        path: string;
        lastmod: string;
        changefreq: string;
        priority: string;
      }> = [];
      const seenSlugs = new Set<string>();

      for (const row of rows) {
        const fields = row.document?.fields;
        const slug = fields?.slug?.stringValue?.trim();
        const status = fields?.status?.stringValue;
        if (!slug || status !== "Published" || seenSlugs.has(slug)) continue;
        seenSlugs.add(slug);

        const rawUpdated =
          Number(fields?.updatedAt?.integerValue ?? fields?.updatedAt?.doubleValue ?? 0);
        const lastmod =
          Number.isFinite(rawUpdated) && rawUpdated > 0
            ? new Date(rawUpdated).toISOString().split("T")[0]
            : today;

        entries.push({
          path: `/blog/${encodeURIComponent(slug)}`,
          lastmod,
          changefreq: "weekly",
          priority: "0.8",
        });
      }

      if (entries.length > 0) {
        return entries;
      }
    }
  } catch {
    // Fall back gracefully to starter blog slugs
  }

  return FALLBACK_BLOG_SLUGS.map((slug) => ({
    path: `/blog/${slug}`,
    lastmod: today,
    changefreq: "weekly",
    priority: "0.8",
  }));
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

  return fallbackOrigin;
}

export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const baseUrl = resolveSafeBaseUrl(
    req.headers.get("x-forwarded-proto"),
    req.headers.get("x-forwarded-host") || req.headers.get("host"),
    url.origin
  );

  const today = new Date().toISOString().split("T")[0];

  const staticRoutes = [
    { path: "/", lastmod: today, changefreq: "daily", priority: "1.0" },
    { path: "/blog", lastmod: today, changefreq: "daily", priority: "0.9" },
    { path: "/about", lastmod: today, changefreq: "monthly", priority: "0.8" },
    { path: "/contact", lastmod: today, changefreq: "monthly", priority: "0.8" },
    { path: "/privacy-policy", lastmod: today, changefreq: "yearly", priority: "0.5" },
    { path: "/terms", lastmod: today, changefreq: "yearly", priority: "0.5" },
  ];

  const blogRoutes = await fetchPublishedBlogEntries(today);
  const routes = [...staticRoutes, ...blogRoutes];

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

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
