import { useState } from "react";
import { safeHtml } from "@/lib/sanitize";

const htmlToText = (html: string): string =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export function ExpandableHtml({
  html,
  wordCount = 4,
  className,
}: {
  html: string;
  wordCount?: number;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const words = htmlToText(html).split(" ").filter(Boolean);
  const isTruncatable = words.length > wordCount;

  if (!isTruncatable) {
    return <div className={className} dangerouslySetInnerHTML={safeHtml(html)} />;
  }

  return (
    <div>
      {expanded ? (
        <div className={className} dangerouslySetInnerHTML={safeHtml(html)} />
      ) : (
        <p className={className}>{words.slice(0, wordCount).join(" ")}…</p>
      )}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="text-xs text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity mt-1"
      >
        {expanded ? "Afficher moins" : "Afficher plus"}
      </button>
    </div>
  );
}
