import React from "react";
import { sanitizeBlogUrl } from "../../lib/blogContent";

interface RichArticleBodyProps {
  content: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong
          key={`b-${keyCounter++}`}
          className="font-bold text-slate-950 dark:text-white"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const label = linkMatch[1];
        const safeHref = sanitizeBlogUrl(linkMatch[2], false);
        if (safeHref) {
          const isExternal = safeHref.startsWith("http");
          nodes.push(
            <a
              key={`a-${keyCounter++}`}
              href={safeHref}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="font-semibold text-emerald-700 dark:text-emerald-400 underline decoration-emerald-500/40 underline-offset-4 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const RichArticleBody: React.FC<RichArticleBodyProps> = ({ content }) => {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // Horizontal Divider
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      elements.push(
        <hr
          key={`hr-${blockKey++}`}
          className="my-8 border-slate-200/80 dark:border-slate-800"
        />
      );
      i++;
      continue;
    }

    // Heading H2
    if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={`h2-${blockKey++}`}
          className="font-editorial text-[21px] sm:text-[26px] font-bold tracking-normal leading-[1.42] text-slate-950 dark:text-white pt-6 sm:pt-8 pb-2.5 border-b border-slate-200/80 dark:border-slate-800/80 text-balance"
        >
          {renderInlineFormatting(line.slice(3).trim())}
        </h2>
      );
      i++;
      continue;
    }

    // Heading H3
    if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={`h3-${blockKey++}`}
          className="font-editorial text-[18px] sm:text-[21px] font-bold tracking-normal leading-[1.45] text-slate-900 dark:text-slate-100 pt-3 sm:pt-4"
        >
          {renderInlineFormatting(line.slice(4).trim())}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote (clean hairline container — no thick left bar per design constitution)
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i++;
      }
      elements.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className="font-editorial my-6 sm:my-7 px-5 sm:px-7 py-5 sm:py-6 rounded-2xl bg-emerald-50/55 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/60 text-[16px] sm:text-[17.5px] text-slate-800 dark:text-slate-200 leading-[1.9] tracking-normal font-medium"
        >
          {renderInlineFormatting(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Unordered List
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      elements.push(
        <ul
          key={`ul-${blockKey++}`}
          className="font-editorial list-disc pl-5 sm:pl-7 my-2 space-y-3.5 text-[16.5px] sm:text-[18px] text-slate-700 dark:text-slate-200/95 leading-[1.9] tracking-normal marker:text-emerald-600 dark:marker:text-emerald-400 marker:font-bold"
        >
          {items.map((item, idx) => (
            <li key={idx} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol
          key={`ol-${blockKey++}`}
          className="font-editorial list-decimal pl-5 sm:pl-7 my-2 space-y-3.5 text-[16.5px] sm:text-[18px] text-slate-700 dark:text-slate-200/95 leading-[1.9] tracking-normal marker:text-emerald-700 dark:marker:text-emerald-400 marker:font-bold"
        >
          {items.map((item, idx) => (
            <li key={idx} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(-{3,}|\*{3,})$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("### ") &&
      !lines[i].trim().startsWith("> ") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    elements.push(
      <p
        key={`p-${blockKey++}`}
        className="font-editorial text-[16.5px] sm:text-[18.5px] text-slate-700 dark:text-slate-200/95 leading-[1.92] sm:leading-[1.96] tracking-normal font-normal"
      >
        {renderInlineFormatting(paraLines.join(" "))}
      </p>
    );
  }

  return (
    <div className="font-editorial space-y-6 sm:space-y-7 max-w-[68ch] mx-auto">
      {elements}
    </div>
  );
};
