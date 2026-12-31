import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock, Download, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Deal } from "../../types";

interface TuitionUpdatePostProps {
  deals: Deal[];
  hideDownload?: boolean;
}

const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1350;

type PosterStatus = "confirmed" | "processing" | "cancelled";

const EXCLUDED_NAMES = new Set([
  "এখনো সিলেক্ট হয়নি",
  "এখনো সিলেক্ট হয়নি",
  "n/a",
  "-",
]);

const STATUS_META: Record<
  PosterStatus,
  {
    color: string;
    iconBg: string;
    iconBorder: string;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>;
  }
> = {
  confirmed: {
    color: "#16d6ad",
    iconBg: "linear-gradient(145deg, rgba(22, 214, 173, 0.14), rgba(22, 214, 173, 0.04))",
    iconBorder: "rgba(22, 214, 173, 0.36)",
    Icon: CheckCircle2,
  },
  processing: {
    color: "#28bdf5",
    iconBg: "linear-gradient(145deg, rgba(40, 189, 245, 0.14), rgba(40, 189, 245, 0.04))",
    iconBorder: "rgba(40, 189, 245, 0.36)",
    Icon: Clock,
  },
  cancelled: {
    color: "#ff607b",
    iconBg: "linear-gradient(145deg, rgba(255, 96, 123, 0.14), rgba(255, 96, 123, 0.04))",
    iconBorder: "rgba(255, 96, 123, 0.38)",
    Icon: XCircle,
  },
};

const toBanglaDigits = (value: string | number): string => {
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
};

const formatBanglaDate = (): string => {
  try {
    const now = new Date();
    const day = toBanglaDigits(now.getDate());
    const year = toBanglaDigits(now.getFullYear());
    const month = new Intl.DateTimeFormat("bn-BD", { month: "long" }).format(now);
    return `${day} ${month}, ${year}`;
  } catch {
    return new Date().toLocaleDateString("en-GB");
  }
};

const mapPosterStatus = (status: Deal["tuitionStatus"]): PosterStatus => {
  if (status === "Confirmed" || status === "Running") return "confirmed";
  if (status === "Rejected" || status === "Cancelled") return "cancelled";
  return "processing";
};

const getStatusLabel = (status: Deal["tuitionStatus"]): string => {
  if (status === "Confirmed") return "কনফার্মড";
  if (status === "Running") return "রানিং";
  if (status === "Rejected") return "রিজেক্টেড";
  if (status === "Cancelled") return "ক্যানসেলড";
  return "প্রসেসিং";
};

const getSafeShortlistNames = (deal: Deal): string[] => {
  if (!deal.isShortlisted) return [];
  const rawNames =
    Array.isArray(deal.shortlistedNames) && deal.shortlistedNames.length > 0
      ? deal.shortlistedNames
      : (deal.shortlistedCandidates || []).map((c) => c.name || "");
  return rawNames
    .map((n) => n.trim())
    .filter((n) => Boolean(n) && !EXCLUDED_NAMES.has(n.toLowerCase()));
};

const hasBengaliChars = (text: string): boolean => /[\u0980-\u09FF]/.test(text);

let cachedPosterFontCSS: string | null = null;

async function getSafePosterFontCSS(): Promise<string | undefined> {
  if (cachedPosterFontCSS !== null) {
    return cachedPosterFontCSS || undefined;
  }
  try {
    const cssUrl =
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Hind+Siliguri:wght@500;600;700&display=swap";
    const res = await fetch(cssUrl);
    if (!res.ok) throw new Error("Font stylesheet fetch failed");
    const cssText = await res.text();
    const urlMatches = Array.from(cssText.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g));
    const uniqueUrls = Array.from(new Set(urlMatches.map((m) => m[1])));

    let inlinedCSS = cssText;
    await Promise.all(
      uniqueUrls.map(async (fontUrl) => {
        try {
          const fontRes = await fetch(fontUrl);
          if (!fontRes.ok) return;
          const blob = await fontRes.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("FileReader failed"));
            reader.readAsDataURL(blob);
          });
          if (dataUrl) {
            inlinedCSS = inlinedCSS.split(fontUrl).join(dataUrl);
          }
        } catch {
          // Leave URL untouched if a single subset fails
        }
      })
    );

    cachedPosterFontCSS = inlinedCSS;
    return cachedPosterFontCSS;
  } catch {
    cachedPosterFontCSS = "";
    return undefined;
  }
}

export const TuitionUpdatePost: React.FC<TuitionUpdatePostProps> = ({
  deals,
  hideDownload = false,
}) => {
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.38);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / POSTER_WIDTH);
      }
    };

    updateScale();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Strictly order by entry creation time (fallback to updatedAt only if createdAt is absent)
  const lastFive = useMemo(() => {
    return [...(deals || [])]
      .sort((a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0))
      .slice(0, 5);
  }, [deals]);

  const counts = useMemo(() => {
    const result = { processing: 0, confirmed: 0, cancelled: 0 };
    for (const deal of lastFive) {
      result[mapPosterStatus(deal.tuitionStatus)] += 1;
    }
    return result;
  }, [lastFive]);

  const todayLabel = useMemo(() => formatBanglaDate(), []);
  const borderRadiusScaled = Math.max(18, Math.round(48 * scale));

  const handleDownload = async () => {
    if (!posterRef.current || isDownloading || lastFive.length === 0) return;
    setIsDownloading(true);
    try {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        await document.fonts.ready;
      }

      const [htmlToImage, fontEmbedCSS] = await Promise.all([
        import("html-to-image"),
        getSafePosterFontCSS(),
      ]);

      const dataUrl = await htmlToImage.toPng(posterRef.current, {
        quality: 1.0,
        pixelRatio: 2,
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        backgroundColor: "#06111f",
        skipFonts: !fontEmbedCSS,
        fontEmbedCSS: fontEmbedCSS || undefined,
        style: {
          margin: "0",
          transform: "none",
        },
      });

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `Teachers-Corner-Last-5-Updates-${new Date().toISOString().split("T")[0]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("আপডেট কার্ড ডাউনলোড হয়েছে!");
    } catch (error) {
      console.error("Error generating tuition update poster:", error);
      toast.error("কার্ড ডাউনলোড করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleDownload();
    }
  };

  return (
    <div className="flex flex-col gap-3.5 items-center w-full">
      {/* Clickable responsive preview wrapper */}
      <div
        role="button"
        tabIndex={lastFive.length > 0 ? 0 : -1}
        aria-label="সর্বশেষ ৫টি টিউশন আপডেট কার্ড ডাউনলোড করুন"
        aria-busy={isDownloading}
        onClick={handleDownload}
        onKeyDown={handleCardKeyDown}
        title="কার্ডে ক্লিক করলেই PNG ছবি হিসেবে ডাউনলোড হবে"
        className="group relative w-full max-w-[440px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#030712] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
        style={{ borderRadius: `${borderRadiusScaled}px` }}
      >
        <div
          ref={previewWrapRef}
          className="relative w-full overflow-hidden shadow-[0_24px_65px_rgba(3,16,29,0.34)]"
          style={{
            height: `${Math.round(POSTER_HEIGHT * scale)}px`,
            borderRadius: `${borderRadiusScaled}px`,
            backgroundColor: "#06111f",
          }}
        >
          {/* Scaled transform layer keeps posterRef un-transformed for crisp 1080x1350 export */}
          <div
            style={{
              width: `${POSTER_WIDTH}px`,
              height: `${POSTER_HEIGHT}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {/* Actual Exported Poster (1080 × 1350) — Flex layout prevents overlap */}
            <div
              id="tuition-post-container"
              ref={posterRef}
              style={{
                width: `${POSTER_WIDTH}px`,
                height: `${POSTER_HEIGHT}px`,
                position: "relative",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                color: "#f4f8fc",
                background:
                  "radial-gradient(ellipse 68% 36% at 88% 2%, rgba(0,185,155,0.20), transparent 62%), radial-gradient(ellipse 52% 32% at 6% 86%, rgba(14,165,233,0.12), transparent 62%), linear-gradient(155deg, #061222 0%, #071626 52%, #05111e 100%)",
                border: "2px solid rgba(51, 84, 114, 0.55)",
                borderRadius: "48px",
                boxSizing: "border-box",
                fontFamily: '"Hind Siliguri", "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif',
              }}
            >
              {/* Top Luminous Hairline Accent */}
              <div
                style={{
                  position: "absolute",
                  left: "72px",
                  right: "72px",
                  top: "0px",
                  height: "4px",
                  background:
                    "linear-gradient(90deg, #10d6ad 0%, #28bdf5 45%, rgba(40,189,245,0) 100%)",
                  borderRadius: "999px",
                  zIndex: 2,
                }}
              />

              {/* Subtle Decorative Dot Grid */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage:
                    "radial-gradient(rgba(148, 163, 184, 0.08) 1.5px, transparent 1.5px)",
                  backgroundSize: "34px 34px",
                  pointerEvents: "none",
                }}
              />

              {/* Ambient Soft Glows */}
              <div
                style={{
                  position: "absolute",
                  width: "420px",
                  height: "420px",
                  borderRadius: "9999px",
                  filter: "blur(90px)",
                  opacity: 0.14,
                  background: "#00c99c",
                  right: "-210px",
                  top: "140px",
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  width: "380px",
                  height: "380px",
                  borderRadius: "9999px",
                  filter: "blur(85px)",
                  opacity: 0.11,
                  background: "#168de0",
                  left: "-200px",
                  bottom: "150px",
                  pointerEvents: "none",
                }}
              />

              {/* Main Body Area */}
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  padding: "60px 68px 34px",
                  boxSizing: "border-box",
                  minHeight: 0,
                }}
              >
                {/* Header */}
                <header
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "46px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
                    <div
                      style={{
                        width: "102px",
                        height: "102px",
                        border: "2.5px solid rgba(36, 214, 176, 0.45)",
                        background:
                          "linear-gradient(145deg, rgba(16, 214, 173, 0.18), rgba(6, 76, 61, 0.25))",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                        borderRadius: "30px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#2be2bc",
                        fontWeight: 900,
                        fontSize: "34px",
                        fontFamily: '"Plus Jakarta Sans", "Outfit", sans-serif',
                        letterSpacing: "-2px",
                        flexShrink: 0,
                      }}
                    >
                      TC
                    </div>
                    <div>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: "36px",
                          lineHeight: 1.1,
                          letterSpacing: "-0.8px",
                          fontFamily: '"Plus Jakarta Sans", "Outfit", sans-serif',
                          color: "#f8fafc",
                        }}
                      >
                        Teacher&apos;s Corner
                      </div>
                      <div
                        style={{
                          fontSize: "23px",
                          color: "#8fa7be",
                          fontWeight: 500,
                          marginTop: "6px",
                        }}
                      >
                        কিশোরগঞ্জ
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: "23px",
                      color: "#9db3c9",
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {todayLabel}
                  </div>
                </header>

                {/* Title & Status Summary */}
                <div style={{ marginBottom: "38px" }}>
                  <h2
                    style={{
                      fontSize: "54px",
                      lineHeight: 1.18,
                      margin: "0 0 18px",
                      fontWeight: 800,
                      letterSpacing: "-0.8px",
                      color: "#ffffff",
                      fontFamily: '"Hind Siliguri", "Noto Sans Bengali", sans-serif',
                    }}
                  >
                    সর্বশেষ ৫টি টিউশন আপডেট
                  </h2>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "24px",
                      fontSize: "25px",
                      fontWeight: 600,
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "10px",
                        color: "#3cc6fa",
                      }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "9999px",
                          background: "#28bdf5",
                          display: "inline-block",
                        }}
                      />
                      প্রসেসিং <b>{toBanglaDigits(counts.processing)}</b>
                    </span>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "10px",
                        color: "#2be2bc",
                      }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "9999px",
                          background: "#16d6ad",
                          display: "inline-block",
                        }}
                      />
                      কনফার্মড <b>{toBanglaDigits(counts.confirmed)}</b>
                    </span>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "10px",
                        color: "#ff728a",
                      }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "9999px",
                          background: "#ff607b",
                          display: "inline-block",
                        }}
                      />
                      রিজেক্টেড <b>{toBanglaDigits(counts.cancelled)}</b>
                    </span>
                  </div>
                </div>

                {/* Divider */}
                <div
                  style={{
                    height: "2px",
                    background:
                      "linear-gradient(90deg, rgba(45, 75, 102, 0.9), rgba(27, 42, 57, 0.45))",
                    marginBottom: "6px",
                  }}
                />

                {/* Rows */}
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: lastFive.length === 0 ? "center" : "flex-start",
                  }}
                >
                  {lastFive.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        color: "#91a6bc",
                        fontSize: "28px",
                        fontWeight: 600,
                      }}
                    >
                      এখনো কোনো সাম্প্রতিক টিউশন আপডেট নেই
                    </div>
                  ) : (
                    lastFive.map((deal, index) => {
                      const pStatus = mapPosterStatus(deal.tuitionStatus);
                      const meta = STATUS_META[pStatus];
                      const StatusIcon = meta.Icon;
                      const isClosed = pStatus === "cancelled";

                      const shortlistNames = getSafeShortlistNames(deal);
                      const rawTutor = (deal.tutorName || "").trim();
                      const hasValidTutor =
                        Boolean(rawTutor) && !EXCLUDED_NAMES.has(rawTutor.toLowerCase());

                      const title = isClosed
                        ? "Update Closed"
                        : hasValidTutor
                          ? rawTutor
                          : shortlistNames.length > 0
                            ? shortlistNames.slice(0, 2).join(", ")
                            : "টিউটর খোঁজা হচ্ছে";

                      const detailParts = [
                        (deal.location || "").trim(),
                        (deal.studentClass || "").trim(),
                      ].filter(Boolean);
                      const detailText = detailParts.join(" · ");

                      const isBnTitle = !isClosed && hasBengaliChars(title);
                      const displayId = (deal.tuitionId || "").trim() || "TC";
                      const isLastRow = index === lastFive.length - 1;

                      return (
                        <article
                          key={deal.id || `${displayId}-${index}`}
                          style={{
                            flex: "1 1 0",
                            maxHeight: "162px",
                            minHeight: "144px",
                            display: "grid",
                            gridTemplateColumns: "62px 104px minmax(0, 1fr) 176px",
                            alignItems: "center",
                            gap: "24px",
                            borderBottom: isLastRow ? "none" : "1.5px solid rgba(35, 56, 78, 0.85)",
                            padding: "16px 0",
                            boxSizing: "border-box",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: "24px",
                              fontFamily: '"Plus Jakarta Sans", "JetBrains Mono", monospace',
                              color: "rgba(128, 152, 176, 0.72)",
                              letterSpacing: "0.5px",
                            }}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div
                            style={{
                              width: "102px",
                              height: "102px",
                              borderRadius: "28px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: meta.color,
                              background: meta.iconBg,
                              border: `2px solid ${meta.iconBorder}`,
                              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)",
                              boxSizing: "border-box",
                            }}
                          >
                            <StatusIcon size={46} strokeWidth={2.2} style={{ color: meta.color }} />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 800,
                                fontSize: isClosed ? "30px" : "34px",
                                lineHeight: 1.24,
                                color: isClosed ? "#a6b8cb" : "#f8fafc",
                                fontStyle: isClosed ? "italic" : "normal",
                                fontFamily: isBnTitle
                                  ? '"Hind Siliguri", "Noto Sans Bengali", sans-serif'
                                  : '"Plus Jakarta Sans", "Hind Siliguri", sans-serif',
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                marginBottom: "8px",
                              }}
                            >
                              {title}
                            </div>
                            <div
                              style={{
                                fontWeight: 500,
                                fontSize: "22px",
                                lineHeight: 1.4,
                                color: "#8fa7be",
                                fontFamily: '"Plus Jakarta Sans", "Hind Siliguri", sans-serif',
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {detailText && (
                                <>
                                  <span>{detailText}</span>
                                  <span style={{ color: "#4e667c" }}> &nbsp;·&nbsp; </span>
                                </>
                              )}
                              <span
                                style={{
                                  fontFamily: '"Plus Jakarta Sans", "JetBrains Mono", monospace',
                                  letterSpacing: "0.8px",
                                  color: "#a9bfd4",
                                }}
                              >
                                ID: {displayId}
                              </span>
                            </div>
                          </div>

                          <div
                            style={{
                              fontSize: "25px",
                              fontWeight: 800,
                              textAlign: "right",
                              whiteSpace: "nowrap",
                              color: meta.color,
                            }}
                          >
                            {getStatusLabel(deal.tuitionStatus)}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Footer Line */}
                <footer
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "24px",
                    borderTop: "1.5px solid rgba(35, 56, 78, 0.7)",
                    color: "#c5d3e1",
                    fontSize: "23px",
                    fontWeight: 600,
                  }}
                >
                  <span>বিশ্বস্ত টিউটর ও টিউশন সেবা</span>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: "21px",
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                      color: "#7a93ab",
                    }}
                  >
                    teacherscornerbd.com
                  </span>
                </footer>
              </div>

              {/* Bottom Branded Strip (No Phone Number) */}
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  height: "120px",
                  flexShrink: 0,
                  background: "linear-gradient(100deg, #05493b 0%, #07634b 60%, #05523e 100%)",
                  borderTop: "5px solid #0ad1a6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 68px",
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    fontWeight: 700,
                    fontSize: "23px",
                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                    color: "#ffffff",
                    letterSpacing: "1.4px",
                  }}
                >
                  <span>KISHOREGANJ</span>
                  <span style={{ color: "rgba(255,255,255,0.4)" }}>·</span>
                  <span style={{ color: "#9ef6df", fontWeight: 600, letterSpacing: "0.8px" }}>
                    VERIFIED TUTORS
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "24px",
                    fontWeight: 800,
                    fontStyle: "italic",
                    color: "#062a23",
                    background: "linear-gradient(135deg, #f3d653, #e6be2e)",
                    padding: "13px 24px",
                    borderRadius: "10px",
                    transform: "rotate(-2deg)",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.22)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Find Amazing Teachers
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Overlay (outside posterRef so PNG stays spotless) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
            isDownloading
              ? "opacity-100 bg-slate-950/65 backdrop-blur-[2px]"
              : "opacity-0 group-hover:opacity-100 bg-slate-950/35"
          }`}
          style={{ borderRadius: `${borderRadiusScaled}px` }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-lg">
            {isDownloading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                ডাউনলোড হচ্ছে...
              </>
            ) : (
              <>
                <Download size={14} />
                ক্লিক করে ডাউনলোড করুন
              </>
            )}
          </span>
        </div>
      </div>

      {/* Subtle hint or explicit Download button */}
      {hideDownload ? (
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading || lastFive.length === 0}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isDownloading ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Download size={13} />
          )}
          {isDownloading ? "ডাউনলোড হচ্ছে..." : "কার্ডে ক্লিক করলেই PNG ডাউনলোড হবে"}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading || lastFive.length === 0}
          className="flex items-center justify-center gap-2.5 w-full max-w-[440px] py-3.5 px-6 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-slate-900/15 dark:shadow-white/5 disabled:opacity-50 active:scale-[0.98] cursor-pointer"
        >
          {isDownloading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Download size={18} />
          )}
          {isDownloading ? "পোস্টার তৈরি হচ্ছে..." : "ডাউনলোড আপডেট কার্ড (PNG)"}
        </button>
      )}
    </div>
  );
};
