import { BlogPost } from "../types";
import heroMentoringImg from "../assets/images/hero_tuition_mentoring_1795926171942.jpg";
import studyEnvironmentImg from "../assets/images/study_environment_bento_1795926172555.jpg";
import kishoreganjCampusImg from "../assets/images/kishoreganj_campus_trust_1795926171507.jpg";

export const BLOG_CATEGORIES = [
  "অভিভাবক গাইড",
  "টিউটর টিপস",
  "পরীক্ষা প্রস্তুতি",
  "কিশোরগঞ্জ টিউশন",
] as const;

const BENGALI_TO_LATIN: Record<string, string> = {
  অ: "o", আ: "a", ই: "i", ঈ: "i", উ: "u", ঊ: "u", ঋ: "ri", এ: "e", ঐ: "oi", ও: "o", ঔ: "ou",
  "া": "a", "ি": "i", "ী": "i", "ু": "u", "ূ": "u", "ৃ": "ri", "ে": "e", "ৈ": "oi", "ো": "o", "ৌ": "ou",
  ক: "k", খ: "kh", গ: "g", ঘ: "gh", ঙ: "ng",
  চ: "ch", ছ: "chh", জ: "j", ঝ: "jh", ঞ: "n",
  ট: "t", ঠ: "th", ড: "d", ঢ: "dh", ণ: "n",
  ত: "t", থ: "th", দ: "d", ধ: "dh", ন: "n",
  প: "p", ফ: "f", ব: "b", ভ: "bh", ম: "m",
  য: "j", র: "r", ল: "l", শ: "sh", ষ: "sh", স: "s", হ: "h",
  ড়: "r", ঢ়: "rh", য়: "y", ৎ: "t", "ং": "ng", "ঃ": "h", "ঁ": "", "্": "",
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

export function generateSlug(rawText: string): string {
  const transliterated = rawText
    .trim()
    .split("")
    .map((ch) => (BENGALI_TO_LATIN[ch] !== undefined ? BENGALI_TO_LATIN[ch] : ch))
    .join("");

  const cleaned = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);

  return cleaned || `post-${Date.now()}`;
}

export function sanitizeBlogUrl(raw: string, allowDataImage = false): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  if (
    allowDataImage &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Ignore invalid URLs
  }
  return "";
}

const STARTER_COVER_MAP: Record<string, string> = {
  "kishoreganj-e-bhalo-home-tutor-khujben-kivabe": heroMentoringImg,
  "kishoreganj-tuition-salary-demo-class-guide": studyEnvironmentImg,
  "kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay": kishoreganjCampusImg,
};

export function resolveBlogCoverImage(
  post: Pick<BlogPost, "coverImage" | "slug">
): string {
  const raw = (post.coverImage || "").trim();
  if (raw && !raw.startsWith("/src/")) {
    const safe = sanitizeBlogUrl(raw, true);
    if (safe) return safe;
  }
  return STARTER_COVER_MAP[post.slug] || heroMentoringImg;
}

export function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 160));
}

export function formatBengaliDate(timestamp?: number): string {
  if (!timestamp) return "সাম্প্রতিক";
  try {
    return new Intl.DateTimeFormat("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

export async function compressCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("সঠিক ইমেজ ফাইল নির্বাচন করুন।"));
      img.onload = () => {
        const maxWidth = 1100;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("ইমেজ প্রসেস করা যায়নি।"));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        let result = canvas.toDataURL("image/webp", 0.78);
        if (!result.startsWith("data:image/webp") || result.length > 320000) {
          result = canvas.toDataURL("image/jpeg", 0.72);
        }
        if (result.length > 340000) {
          result = canvas.toDataURL("image/jpeg", 0.55);
        }
        resolve(result);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

const NOW_BASE = 1764500000000;

export const STARTER_BLOG_POSTS: BlogPost[] = [
  {
    id: "starter-1",
    slug: "kishoreganj-e-bhalo-home-tutor-khujben-kivabe",
    title: "কিশোরগঞ্জে সন্তানের জন্য ভালো হোম টিউটর খুঁজবেন কীভাবে? অভিভাবকদের পূর্ণাঙ্গ গাইড",
    excerpt:
      "সঠিক গৃহশিক্ষক শিক্ষার্থীর ফলাফল ও আত্মবিশ্বাস বদলে দিতে পারেন। কিশোরগঞ্জে নিরাপদ ও যোগ্য টিউটর নির্বাচনের ৫টি কার্যকর ধাপ জানুন।",
    category: "অভিভাবক গাইড",
    coverImage: heroMentoringImg,
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 4,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে ভালো হোম টিউটর খুঁজবেন কীভাবে? | Teacher's Corner",
    metaDescription:
      "কিশোরগঞ্জ শহরে সন্তানের জন্য যাচাইকৃত ও অভিজ্ঞ হোম টিউটর খোঁজার ৫টি সহজ ধাপ, ডেমো ক্লাস নিয়ম ও নিরাপত্তা পরামর্শ।",
    keywords:
      "Kishoreganj home tutor, কিশোরগঞ্জ গৃহশিক্ষক, Kishoreganj tuition media, টিউটর খোঁজার নিয়ম",
    createdAt: NOW_BASE - 86400000 * 5,
    updatedAt: NOW_BASE - 86400000 * 5,
    publishedAt: NOW_BASE - 86400000 * 5,
    isStarter: true,
    content: `কিশোরগঞ্জে অনেক অভিভাবকই সন্তানের পড়াশোনার মান বাড়াতে নির্ভরযোগ্য গৃহশিক্ষক বা **Home Tutor** খুঁজে থাকেন। তবে শুধু পরিচিত কারও কথায় না রেখে কয়েকটি নির্দিষ্ট বিষয় যাচাই করলে আপনার সন্তানের জন্য সেরা শিক্ষক নির্বাচন করা অনেক সহজ হয়।

## ১. অ্যাকাডেমিক ব্যাকগ্রাউন্ড ও পরিচয় যাচাই করুন
টিউটর চূড়ান্ত করার আগে তিনি কোন শিক্ষাপ্রতিষ্ঠানে পড়ছেন বা পড়েছেন তা জানা জরুরি। কিশোরগঞ্জে **শহীদ সৈয়দ নজরুল ইসলাম মেডিক্যাল কলেজ**, **সরকারি গুরুদয়াল কলেজ** কিংবা দেশের স্বনামধন্য পাবলিক বিশ্ববিদ্যালয়ের শিক্ষার্থীরা সাধারণত বিজ্ঞান, গণিত ও ইংরেজিতে শক্তিশালী ভিত্তি নিয়ে পড়াতে পারেন।

- শিক্ষকের এসএসসি ও এইচএসসি বিভাগ ও ফলাফল দেখে নিন
- স্টুডেন্ট আইডি বা জাতীয় পরিচয়পত্র যাচাইকৃত কি না নিশ্চিত হোন
- পূর্বে একই শ্রেণিতে পড়ানোর অভিজ্ঞতা থাকলে অগ্রাধিকার দিন

## ২. বাসার দূরত্ব ও সময়ানুবর্তিতা গুরুত্ব দিন
শিক্ষকের বাসা বা হল যদি আপনার বাসার কাছাকাছি হয়, তবে নিয়মিত উপস্থিত থাকা সহজ হয়। যেমন—খরমপট্টি, গাইটাল, নগুয়া, বত্রিশ, আলোর মেলা বা স্টেশন রোড এলাকায় কাছাকাছি শিক্ষক থাকলে বৃষ্টির দিনেও ক্লাস মিস হয় না।

## ৩. ১–২টি ডেমো ক্লাস (Demo Class) দেখে সিদ্ধান্ত নিন
ভালো ডিগ্রি থাকা আর সহজ করে বোঝাতে পারা এক বিষয় নয়। চূড়ান্ত করার আগে অবশ্যই **১–২টি ডেমো ক্লাস** নিন এবং লক্ষ করুন:

- শিক্ষক শিক্ষার্থীর দুর্বল জায়গাগুলো ধরতে পারছেন কি না
- সহজ উদাহরণ দিয়ে কঠিন বিষয় বোঝাচ্ছেন কি না
- সন্তান শিক্ষকের কাছে প্রশ্ন করতে স্বাচ্ছন্দ্যবোধ করছে কি না

> টিপস: ডেমো ক্লাস শেষে সন্তানের কাছ থেকে আলাদাভাবে মতামত নিন—সে শিক্ষকের পড়ানো বুঝতে পেরেছে কি না তা সবচেয়ে গুরুত্বপূর্ণ।

## ৪. সপ্তাহে কয়দিন ও পরীক্ষার রুটিন নির্ধারণ করুন
টিউশন শুরু করার প্রথম সপ্তাহেই সপ্তাহে কয়দিন পড়াবেন, প্রতিদিন কতক্ষণ পড়াবেন এবং প্রতি মাসে কয়টি **সাপ্তাহিক/মাসিক পরীক্ষা (Model Test)** নেওয়া হবে তা পরিষ্কার করে কথা বলে নিন।

## যাচাইকৃত মিডিয়ার মাধ্যমে টিউটর নেওয়ার সুবিধা
Teacher's Corner কিশোরগঞ্জে আমরা প্রতিটি শিক্ষকের পরিচয়, কলেজ/বিশ্ববিদ্যালয় ও অ্যাকাডেমিক তথ্য যাচাই করেই অভিভাবকের চাহিদা অনুযায়ী ম্যাচিং করে দিই—এবং অভিভাবকদের জন্য টিউটর রিকোয়েস্ট সম্পূর্ণ ফ্রি।`,
  },
  {
    id: "starter-2",
    slug: "kishoreganj-tuition-salary-demo-class-guide",
    title: "কিশোরগঞ্জে শ্রেণি অনুযায়ী হোম টিউশনের বেতন কত ও ডেমো ক্লাসের নিয়ম",
    excerpt:
      "ক্লাস ১ থেকে এইচএসসি ও ইংরেজি মাধ্যমের টিউশনে কিশোরগঞ্জে প্রচলিত মাসিক সম্মানী কেমন হয় এবং কীভাবে ন্যায্য সম্মানী ঠিক করবেন।",
    category: "কিশোরগঞ্জ টিউশন",
    coverImage: studyEnvironmentImg,
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 4,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে হোম টিউশনের মাসিক বেতন ও ডেমো ক্লাস গাইড",
    metaDescription:
      "কিশোরগঞ্জে প্রাইমারি, এসএসসি ও এইচএসসি টিউশনের প্রচলিত মাসিক সম্মানী, সপ্তাহে দিনের হিসাব ও ডেমো ক্লাসের নিয়ম জানুন।",
    keywords:
      "Kishoreganj tuition salary, টিউশন বেতন কিশোরগঞ্জ, HSC tutor Kishoreganj, demo class tuition",
    createdAt: NOW_BASE - 86400000 * 3,
    updatedAt: NOW_BASE - 86400000 * 3,
    publishedAt: NOW_BASE - 86400000 * 3,
    isStarter: true,
    content: `টিউটর খোঁজার সময় অভিভাবক ও শিক্ষকদের মনে সবচেয়ে সাধারণ প্রশ্ন হলো—**কিশোরগঞ্জে হোম টিউশনের মাসিক সম্মানী বা বেতন সাধারণত কেমন হওয়া উচিত?** শিক্ষার্থীর শ্রেণি, মাধ্যম (বাংলা বা ইংরেজি), বিষয় সংখ্যা ও সপ্তাহে পড়ানোর দিনের ওপর ভিত্তি করে সম্মানী নির্ধারিত হয়।

## কিশোরগঞ্জে সাধারণ মাসিক সম্মানী কাঠামো (আনুমানিক)
বাসার অবস্থান ও শিক্ষকের অভিজ্ঞতাভেদে কিছুটা কমবেশি হতে পারে, তবে কিশোরগঞ্জ সদর এলাকায় প্রচলিত গড় হার নিচে দেওয়া হলো:

- **প্রথম থেকে পঞ্চম শ্রেণি (বাংলা মাধ্যম):** সপ্তাহে ৪–৫ দিন পড়ালে সাধারণত ২,০০০ থেকে ৩,৫০০ টাকা
- **ষষ্ঠ থেকে অষ্টম শ্রেণি (বাংলা মাধ্যম):** সপ্তাহে ৪ দিন পড়ালে ৩,০০০ থেকে ৪,৫০০ টাকা
- **এসএসসি / নবম–দশম (বিজ্ঞান বা বাণিজ্য):** সপ্তাহে ৩–৪ দিন পড়ালে ৪,০০০ থেকে ৬,০০০ টাকা
- **এইচএসসি (Physics, Chemistry, Math, Biology):** বিষয়ভিত্তিক বা বিজ্ঞান শাখায় ৪,৫০০ থেকে ৭,৫০০+ টাকা
- **ইংরেজি মাধ্যম (English Medium / Version):** শ্রেণি ও সিলেবাস অনুযায়ী সাধারণত ৪,৫০০ থেকে ৮,০০০+ টাকা

## সম্মানী নির্ধারণে কোন বিষয়গুলো প্রভাব ফেলে?
একই শ্রেণির দুইটি টিউশনের বেতন আলাদা হতে পারে। মূল কারণগুলো হলো:

1. **সপ্তাহে পড়ানোর দিন:** ৩ দিন নাকি ৫ দিন ক্লাস হবে।
2. **শিক্ষার্থী সংখ্যা:** একই বাসায় একজন না কি দুইজন ভাইবোন পড়বে।
3. **বিষয়ের গভীরতা:** সব বিষয় নাকি বিশেষায়িত **Higher Math / Physics / Accounting**।
4. **দূরত্ব ও যাতায়াত:** শহরের মূল কেন্দ্র থেকে দূরে হলে যাতায়াত সময় বিবেচনা করা হয়।

## ডেমো ক্লাস ও প্রথম মাসের নিয়ম
অভিভাবক ও শিক্ষক উভয়ের বোঝাপড়ার জন্য প্রথম ১–২টি ক্লাস **ডেমো ক্লাস** হিসেবে নেওয়া হয়। ক্লাসের মান ও আচরণ সন্তোষজনক হলে অভিভাবক শিক্ষকের সাথে সরাসরি সম্মানী ও তারিখ চূড়ান্ত করবেন।

> পরামর্শ: খুব কম সম্মানীতে অনভিজ্ঞ শিক্ষক নেওয়ার চেয়ে ন্যায্য সম্মানীতে একজন নিয়মিত ও দায়িত্বশীল শিক্ষক নির্বাচন করলে শিক্ষার্থীর পড়াশোনায় দীর্ঘমেয়াদী উন্নতি দেখা যায়।`,
  },
  {
    id: "starter-3",
    slug: "kishoreganj-e-tutor-hishebe-druto-tuition-paoar-upay",
    title: "কিশোরগঞ্জে শিক্ষক হিসেবে দ্রুত টিউশন পাওয়ার উপায় ও প্রফেশনাল সিভি গাইড",
    excerpt:
      "মেডিক্যাল, গুরুদয়াল কলেজ বা বিশ্ববিদ্যালয়ের শিক্ষার্থী হিসেবে কীভাবে নির্ভুল সিভি জমা দিয়ে দ্রুত পছন্দের টিউশন পাবেন তার কার্যকর কৌশল।",
    category: "টিউটর টিপস",
    coverImage: kishoreganjCampusImg,
    authorName: "Teacher's Corner Editorial",
    readTimeMinutes: 3,
    status: "Published",
    seoTitle: "কিশোরগঞ্জে শিক্ষক হিসেবে দ্রুত টিউশন পাওয়ার উপায় | Teacher's Corner",
    metaDescription:
      "কিশোরগঞ্জে টিউশন পেতে প্রফেশনাল টিউটর সিভি তৈরি, পছন্দের এলাকা ও বিষয় সেট করা এবং ডেমো ক্লাসে ভালো করার টিপস।",
    keywords:
      "tutor jobs Kishoreganj, টিউশন পেতে সিভি, Gurudayal college tutor, Kishoreganj medical tuition",
    createdAt: NOW_BASE - 86400000,
    updatedAt: NOW_BASE - 86400000,
    publishedAt: NOW_BASE - 86400000,
    isStarter: true,
    content: `কিশোরগঞ্জে পড়াশোনার পাশাপাশি অনেক মেধাবী শিক্ষার্থীই টিউশন করাতে চান। তবে অসম্পূর্ণ সিভি বা ভুল যোগাযোগের তথ্যের কারণে অনেকেই দ্রুত টিউশন পান না। কয়েকটি সহজ নিয়ম মানলে আপনার প্রোফাইল অভিভাবক ও এডমিনের কাছে দ্রুত অগ্রাধিকার পাবে।

## ১. সিভিতে সঠিক ও সম্পূর্ণ অ্যাকাডেমিক তথ্য দিন
অভিভাবকরা সাধারণত **এসএসসি ও এইচএসসি বিভাগ, জিপিএ এবং বর্তমান প্রতিষ্ঠান** দেখে শিক্ষক নির্বাচন করেন। তাই ফরম পূরণের সময় কখনোই ঘর ফাঁকা রাখবেন না।

- বর্তমান কলেজ বা বিশ্ববিদ্যালয়ের পূর্ণ নাম ও ডিপার্টমেন্ট লিখুন
- কোন কোন শ্রেণি ও কোন বিষয় পড়াতে স্বাচ্ছন্দ্যবোধ করেন তা স্পষ্ট করুন
- পূর্বের টিউশন অভিজ্ঞতা থাকলে সংক্ষেপে উল্লেখ করুন

## ২. পছন্দের এলাকা ও যোগাযোগের নম্বর সচল রাখুন
কিশোরগঞ্জ সদরের কোন এলাকাগুলোতে (যেমন খরমপট্টি, গাইটাল, বত্রিশ, নগুয়া, উকিলপাড়া) আপনি সহজে যাতায়াত করতে পারবেন তা ঠিকভাবে উল্লেখ করুন। আর যে নম্বরটি সবসময় সচল থাকে, সেটি দিয়েই নিবন্ধন করুন—কারণ টিউশন ম্যাচিং হলে এই নম্বরেই কল ও **OTP** পাঠানো হয়।

## ৩. প্রথম ডেমো ক্লাসে সফল হওয়ার কৌশল
টিউশন পাওয়ার মূল চাবিকাঠি হলো প্রথম ডেমো ক্লাস:

- নির্ধারিত সময়ের অন্তত ৫ মিনিট আগে পৌঁছান
- প্রথম দিনেই অনেক বেশি না পড়িয়ে শিক্ষার্থীর বেসিক কোথায় দুর্বল তা বোঝার চেষ্টা করুন
- অভিভাবকের সাথে সংক্ষিপ্ত ও মার্জিতভাবে পড়ানোর পরিকল্পনা শেয়ার করুন

## ৪. OTP ও পিন ব্যবহার করে সিভি আপডেট রাখুন
আপনার বর্তমান ঠিকানা, পড়ানোর অভিজ্ঞতা বা ফ্রি সময় পরিবর্তন হলে নতুন করে সিভি না দিয়ে হোমপেজের **সিভি স্ট্যাটাস ও আপডেট** বাটন থেকে মোবাইল নম্বর ও OTP/PIN যাচাই করে নিজেই তথ্য আপডেট করতে পারবেন।`,
  },
];
