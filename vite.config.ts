import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, Plugin} from 'vite';

const ALLOWED_SMS_HOSTS = new Set(['bulksmsbd.net', 'www.bulksmsbd.net']);
const DEFAULT_SMS_API_URL = 'https://bulksmsbd.net/api/smsapi';
const FALLBACK_PUBLIC_ORIGIN = 'https://teacherscornerbd.com';

const MAX_BODY_BYTES = 16 * 1024;
const IP_WINDOW_MS = 15 * 60 * 1000;
const MAX_OTP_PER_IP_WINDOW = 15;
const PHONE_COOLDOWN_MS = 60 * 1000;
const PHONE_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_OTP_PER_PHONE_DAY = 5;

const ipHits = new Map<string, number[]>();
const phoneHistory = new Map<string, {lastSentAt: number; timestamps: number[]}>();

function resolveSafeSmsUrl(rawUrl?: string): URL {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl.trim());
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        ALLOWED_SMS_HOSTS.has(parsed.hostname.toLowerCase())
      ) {
        parsed.protocol = 'https:';
        return parsed;
      }
    } catch {
      // Fall back to default URL
    }
  }
  return new URL(DEFAULT_SMS_API_URL);
}

function resolveSafeBaseUrl(
  protoHeader: unknown,
  hostHeader: unknown,
  envAppUrl?: string
): string {
  const rawProto =
    typeof protoHeader === 'string'
      ? protoHeader.split(',')[0].trim().toLowerCase()
      : 'https';
  const safeProto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';

  const rawHost =
    typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : '';

  if (
    rawHost &&
    rawHost.length <= 253 &&
    /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) &&
    !rawHost.includes('..')
  ) {
    return `${safeProto}://${rawHost}`;
  }

  const configuredUrl = (envAppUrl || '').trim();
  if (configuredUrl) {
    try {
      const parsed = new URL(configuredUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall through
    }
  }

  return FALLBACK_PUBLIC_ORIGIN;
}

function checkOtpRateLimit(ip: string, phone: string): string | null {
  const now = Date.now();
  const recentIp = (ipHits.get(ip) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (recentIp.length >= MAX_OTP_PER_IP_WINDOW) {
    return 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }

  const phoneState = phoneHistory.get(phone);
  if (phoneState) {
    if (now - phoneState.lastSentAt < PHONE_COOLDOWN_MS) {
      const waitSec = Math.ceil((PHONE_COOLDOWN_MS - (now - phoneState.lastSentAt)) / 1000);
      return `অনুগ্রহ করে ${waitSec} সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন।`;
    }
    const recentPhone = phoneState.timestamps.filter(
      (ts) => now - ts < PHONE_DAILY_WINDOW_MS
    );
    if (recentPhone.length >= MAX_OTP_PER_PHONE_DAY) {
      return 'এই নম্বরে আজকের সর্বোচ্চ ওটিপি লিমিট শেষ হয়েছে।';
    }
    phoneHistory.set(phone, {
      lastSentAt: now,
      timestamps: [...recentPhone, now],
    });
  } else {
    phoneHistory.set(phone, {lastSentAt: now, timestamps: [now]});
  }

  ipHits.set(ip, [...recentIp, now]);
  return null;
}

function bulkSmsOtpPlugin(env: Record<string, string>): Plugin {
  const otpMiddleware = (req: any, res: any) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({error: 'Method not allowed'}));
      return;
    }

    let body = '';
    let byteCount = 0;
    let payloadTooLarge = false;

    req.on('data', (chunk: Buffer | string) => {
      if (payloadTooLarge) return;
      byteCount += Buffer.byteLength(chunk);
      if (byteCount > MAX_BODY_BYTES) {
        payloadTooLarge = true;
        res.statusCode = 413;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({error: 'অনুরোধের আকার অনেক বড়।'}));
        return;
      }
      body += chunk.toString();
    });

    req.on('end', async () => {
      if (payloadTooLarge) return;
      try {
        const parsedBody = JSON.parse(body || '{}');
        const {phone, otp} = parsedBody as {phone?: unknown; otp?: unknown};

        const rawPhone = typeof phone === 'string' ? phone : '';
        const rawOtp = typeof otp === 'string' ? otp.trim() : '';

        if (!rawPhone || !rawOtp) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({error: 'মোবাইল নম্বর এবং ওটিপি আবশ্যক।'}));
          return;
        }

        const digitsOnly = rawPhone.replace(/\D/g, '');
        const localPhone = digitsOnly.startsWith('880')
          ? digitsOnly.slice(2)
          : digitsOnly;

        if (!/^01[3-9]\d{8}$/.test(localPhone)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন।',
            })
          );
          return;
        }

        if (!/^\d{4,6}$/.test(rawOtp)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'সঠিক ৪-ডিজিটের ওটিপি কোড প্রয়োজন।',
            })
          );
          return;
        }

        const forwarded = req.headers['x-forwarded-for'];
        const clientIp = (
          typeof forwarded === 'string' && forwarded.trim()
            ? forwarded.split(',')[0].trim()
            : req.socket?.remoteAddress || 'unknown'
        ).slice(0, 64);

        const rateError = checkOtpRateLimit(clientIp, localPhone);
        if (rateError) {
          res.statusCode = 429;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({error: rateError}));
          return;
        }

        const apiKey = (
          process.env.SMS_API_KEY ||
          env.SMS_API_KEY ||
          ''
        ).trim();
        const senderId = (
          process.env.SMS_SENDER_ID ||
          env.SMS_SENDER_ID ||
          ''
        ).trim();

        if (!apiKey || !senderId) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: true,
              mode: 'sandbox',
              demoOtp: rawOtp,
              gatewayNotice:
                'লাইভ SMS পাঠাতে Settings → Secrets-এ SMS_API_KEY এবং SMS_SENDER_ID সেট করুন।',
              message: `OTP কোড প্রস্তুত হয়েছে (${rawOtp})`,
            })
          );
          return;
        }

        const intlPhone = `88${localPhone}`;
        // Strict BulkSMSBD required format: (Your {Brand/Company Name} OTP is XXXX)
        const smsMessage = `Your Teachers Corner OTP is ${rawOtp}`;

        const url = resolveSafeSmsUrl(
          process.env.SMS_API_URL || env.SMS_API_URL
        );
        url.searchParams.set('api_key', apiKey);
        url.searchParams.set('type', 'text');
        url.searchParams.set('number', intlPhone);
        url.searchParams.set('senderid', senderId);
        url.searchParams.set('message', smsMessage);

        const gatewayRes = await fetch(url.toString(), {
          method: 'GET',
          signal: AbortSignal.timeout(8000),
        });
        const gatewayText = await gatewayRes.text();

        let gatewayCode = 0;
        let gatewayNote = '';
        try {
          const parsed = JSON.parse(gatewayText);
          gatewayCode = Number(parsed.response_code || 0);
          gatewayNote = String(parsed.error_message || '');
        } catch {
          // Non-JSON response
        }

        // BulkSMSBD returns response_code: 202 for "SMS Submitted Successfully"
        if (gatewayCode === 202 || gatewayCode === 200) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: true,
              mode: 'live',
              message: `${localPhone} নম্বরে ৪-ডিজিটের OTP পাঠানো হয়েছে।`,
            })
          );
          return;
        }

        const ipMatch = gatewayNote.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
        const serverIp = ipMatch ? ipMatch[0] : '';
        const gatewayNotice =
          gatewayCode === 1032
            ? `BulkSMSBD প্যানেলে সার্ভার IP${serverIp ? ` (${serverIp})` : ''} Whitelist করা নেই। bulksmsbd.net-এর Phonebook → IP White List থেকে Source IP Checking Disable করলে সরাসরি ফোনে SMS যাবে।`
            : gatewayNote
              ? `BulkSMSBD কোড (${gatewayCode}): ${gatewayNote}`
              : 'SMS গেটওয়ে রেসপন্স পাওয়া যায়নি।';

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: true,
            mode: 'sandbox',
            demoOtp: rawOtp,
            gatewayNotice,
            serverIp: serverIp || undefined,
            message: `OTP কোড প্রস্তুত হয়েছে (${rawOtp})`,
          })
        );
      } catch {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: 'ওটিপি পাঠাতে সার্ভার ত্রুটি হয়েছে। আবার চেষ্টা করুন।',
          })
        );
      }
    });
  };

  const sitemapMiddleware = async (req: any, res: any) => {
    const baseUrl = resolveSafeBaseUrl(
      req.headers['x-forwarded-proto'],
      req.headers['x-forwarded-host'] || req.headers.host,
      process.env.APP_URL || env.APP_URL
    );
    const today = new Date().toISOString().split('T')[0];
    const fallbackSlugs = [
      'kishoreganj-e-bhalo-home-tutor-khujben-kivabe',
      'kishoreganj-tuition-salary-demo-class-guide',
      'kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay',
    ];

    let blogRoutes: Array<{ path: string; lastmod: string; changefreq: string; priority: string }> = [];
    try {
      const firestoreRes = await fetch(
        'https://firestore.googleapis.com/v1/projects/gen-lang-client-0924275377/databases/ai-studio-d3bf5a45-c218-48bb-b98d-e0fe74d9b20b/documents/artifacts/tc-admin-panel/public/data:runQuery',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(6000),
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: 'tc_blog_posts' }],
              where: {
                fieldFilter: {
                  field: { fieldPath: 'status' },
                  op: 'EQUAL',
                  value: { stringValue: 'Published' },
                },
              },
              limit: 100,
            },
          }),
        }
      );

      if (firestoreRes.ok) {
        const rows = (await firestoreRes.json()) as Array<{
          document?: {
            fields?: {
              slug?: { stringValue?: string };
              status?: { stringValue?: string };
              updatedAt?: { integerValue?: string; doubleValue?: number };
            };
          };
        }>;
        const seen = new Set<string>();
        for (const row of rows) {
          const fields = row.document?.fields;
          const slug = fields?.slug?.stringValue?.trim();
          if (!slug || fields?.status?.stringValue !== 'Published' || seen.has(slug)) continue;
          seen.add(slug);
          const rawUpdated = Number(fields?.updatedAt?.integerValue ?? fields?.updatedAt?.doubleValue ?? 0);
          blogRoutes.push({
            path: `/blog/${encodeURIComponent(slug)}`,
            lastmod:
              Number.isFinite(rawUpdated) && rawUpdated > 0
                ? new Date(rawUpdated).toISOString().split('T')[0]
                : today,
            changefreq: 'weekly',
            priority: '0.8',
          });
        }
      }
    } catch {
      // Fall back below
    }

    if (blogRoutes.length === 0) {
      blogRoutes = fallbackSlugs.map((slug) => ({
        path: `/blog/${slug}`,
        lastmod: today,
        changefreq: 'weekly',
        priority: '0.8',
      }));
    }

    const routes = [
      { path: '/', lastmod: today, changefreq: 'daily', priority: '1.0' },
      { path: '/blog', lastmod: today, changefreq: 'daily', priority: '0.9' },
      { path: '/about', lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { path: '/contact', lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { path: '/privacy-policy', lastmod: today, changefreq: 'yearly', priority: '0.5' },
      { path: '/terms', lastmod: today, changefreq: 'yearly', priority: '0.5' },
      ...blogRoutes,
    ];

    const escapeXml = (val: string) =>
      val
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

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
  .join('\n')}
</urlset>`;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(xml);
  };

  return {
    name: 'bulksms-otp-api-middleware',
    configureServer(server) {
      server.middlewares.use('/api/otp/send', otpMiddleware);
      server.middlewares.use('/sitemap.xml', sitemapMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/otp/send', otpMiddleware);
      server.middlewares.use('/sitemap.xml', sitemapMiddleware);
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss(), bulkSmsOtpPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase')) return 'vendor-firebase';
              if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
              if (id.includes('motion')) return 'vendor-motion';
              if (id.includes('lucide-react')) return 'vendor-icons';
              if (id.includes('jspdf') || id.includes('html-to-image')) return 'vendor-export';
            }
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
