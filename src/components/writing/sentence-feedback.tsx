import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectionPopover } from "@/components/ui/selection-popover";
import { useTypeLabels } from "@/lib/translations";
import type { Improvement } from "@/types";

interface SentenceFeedbackProps {
  userAnswer: string;
  improvements: Improvement[];
  onAskAbout?: (index: number, improvement: Improvement) => void;
  onAskAboutSelection?: (selectedText: string) => void;
}

type DiffPart =
  | { kind: "same"; text: string }
  | { kind: "change"; removed: string; added: string };

// Word-level diff so only the words that actually changed get marked.
function diffWords(from: string, to: string): DiffPart[] {
  const a = from.split(/\s+/).filter(Boolean);
  const b = to.split(/\s+/).filter(Boolean);
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (kind: "same" | "removed" | "added", word: string) => {
    const last = parts[parts.length - 1];
    if (kind === "same") {
      if (last?.kind === "same") last.text += ` ${word}`;
      else parts.push({ kind: "same", text: word });
      return;
    }
    if (last?.kind !== "change") parts.push({ kind: "change", removed: "", added: "" });
    const change = parts[parts.length - 1] as Extract<DiffPart, { kind: "change" }>;
    if (kind === "removed") change.removed = change.removed ? `${change.removed} ${word}` : word;
    else change.added = change.added ? `${change.added} ${word}` : word;
  };

  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push("removed", a[i++]);
    } else {
      push("added", b[j++]);
    }
  }
  while (i < a.length) push("removed", a[i++]);
  while (j < b.length) push("added", b[j++]);
  return parts;
}

const isShort = (text: string, words: number, chars: number) =>
  text.split(" ").length <= words && text.length <= chars;

/**
 * Render a correction the way a teacher marks paper: removed words struck in pen,
 * added words in pen. In "above" mode a short swap is written above the struck word.
 */
function CorrectionMarks({ from, to, mode }: { from: string; to: string; mode: "above" | "inline" }) {
  const parts = diffWords(from, to);
  const nodes: ReactNode[] = [];

  parts.forEach((part, index) => {
    if (index > 0) nodes.push(" ");
    if (part.kind === "same") {
      nodes.push(part.text);
      return;
    }

    const { removed, added } = part;
    if (mode === "above" && removed && added && isShort(removed, 2, 18) && isShort(added, 3, 24)) {
      nodes.push(
        <span key={index} className="relative inline-block">
          <del className="relative no-underline after:pointer-events-none after:absolute after:inset-x-[-0.1em] after:top-[55%] after:h-[1.5px] after:rounded-full after:bg-pen after:content-['']">
            {removed}
          </del>
          <ins className="absolute bottom-[70%] left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.8em] font-semibold leading-none text-pen no-underline">
            {added}
          </ins>
        </span>
      );
      return;
    }

    if (removed) {
      nodes.push(
        <del key={`${index}-del`} className="text-muted-foreground line-through decoration-pen decoration-[1.5px]">
          {removed}
        </del>
      );
    }
    if (removed && added) nodes.push(" ");
    if (added) {
      nodes.push(
        <ins key={`${index}-ins`} className="font-semibold text-pen no-underline">
          {added}
        </ins>
      );
    }
  });

  return <>{nodes}</>;
}

interface Mark {
  start: number;
  end: number;
  improvement: Improvement;
}

// Locate each correction in the answer (first non-overlapping match, case-insensitive).
function findMarks(answer: string, improvements: Improvement[]): Mark[] {
  const lower = answer.toLowerCase();
  const marks: Mark[] = [];

  for (const improvement of improvements) {
    const needle = improvement.original.trim().toLowerCase();
    if (!needle) continue;
    let from = 0;
    while (from <= lower.length) {
      const start = lower.indexOf(needle, from);
      if (start === -1) break;
      const end = start + needle.length;
      const overlaps = marks.some((m) => start < m.end && end > m.start);
      if (!overlaps) {
        marks.push({ start, end, improvement });
        break;
      }
      from = start + 1;
    }
  }

  return marks.sort((x, y) => x.start - y.start);
}

function MarkedAnswer({ answer, improvements }: { answer: string; improvements: Improvement[] }) {
  const marks = useMemo(() => findMarks(answer, improvements), [answer, improvements]);
  const nodes: ReactNode[] = [];
  let cursor = 0;

  marks.forEach((mark, index) => {
    if (mark.start > cursor) nodes.push(answer.slice(cursor, mark.start));
    nodes.push(
      <span key={index}>
        <CorrectionMarks from={answer.slice(mark.start, mark.end)} to={mark.improvement.suggested} mode="above" />
      </span>
    );
    cursor = mark.end;
  });
  if (cursor < answer.length) nodes.push(answer.slice(cursor));

  return (
    <p lang="en" className="whitespace-pre-wrap text-base leading-[2.4] sm:text-[17px]">
      {nodes}
    </p>
  );
}

export function SentenceFeedback({
  userAnswer,
  improvements,
  onAskAbout,
  onAskAboutSelection,
}: SentenceFeedbackProps) {
  const { t } = useTranslation("app");
  const { getSkillLabel, getSubtypeLabel } = useTypeLabels();
  const hasImprovements = improvements.length > 0;

  const answer = <MarkedAnswer answer={userAnswer} improvements={improvements} />;

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-sans text-base font-semibold tracking-normal">{t("writing.result.yourAnswer")}</h2>
        {hasImprovements && (
          <p className="text-sm tabular-nums text-muted-foreground">
            {t("writing.result.correctionCount", { count: improvements.length })}
          </p>
        )}
      </div>

      <div className="mt-3 rounded-2xl border border-border bg-card px-5 py-4 sm:px-6 sm:py-5">
        {onAskAboutSelection ? (
          <SelectionPopover onAsk={onAskAboutSelection}>
            <div className="select-text">{answer}</div>
          </SelectionPopover>
        ) : (
          answer
        )}
      </div>

      {hasImprovements ? (
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
          {improvements.map((imp, index) => {
            const subtype = imp.subType ? getSubtypeLabel(imp.subType) : null;
            return (
              <li key={index} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">
                    {getSkillLabel(imp.type)}
                    {subtype && subtype !== `types.subtypes.${imp.subType}` && `・${subtype}`}
                  </p>
                  <p lang="en" className="mt-1.5 text-[15px] leading-relaxed">
                    <CorrectionMarks from={imp.original} to={imp.suggested} mode="inline" />
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{imp.explanation}</p>
                </div>
                {onAskAbout && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-mr-2 -mt-1 shrink-0 text-muted-foreground"
                    aria-label={t("writing.result.askAbout")}
                    onClick={() => onAskAbout(index, imp)}
                  >
                    <MessageCircle className="size-4" strokeWidth={1.75} />
                    <span className="hidden sm:inline">{t("writing.result.askAbout")}</span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{t("writing.result.noCorrections")}</p>
      )}
    </section>
  );
}
