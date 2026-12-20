import type { CSSProperties } from "react";
import type { LandingCopy } from "./landing-copy";

type Segment = string | { from: string; to: string };

const PROMPT = "Do you think more people will work from home in the future?";

const ESSAY: Segment[] = [
  "I think more people will work from home in the future. First, it saves time because workers do not need to commute. Second, many companies ",
  { from: "has", to: "have" },
  " already introduced online tools, so people can ",
  { from: "make", to: "hold" },
  " meetings from anywhere. ",
  { from: "By", to: "For" },
  " these reasons, I believe working from home will become more common.",
];

const RANKS = { overall: "B+", axes: ["B", "B+", "A-", "B+"] } as const;

// First mark lands after the page settles, the rest follow one by one.
const FIRST_DELAY = 600;
const STEP = 420;

export function CorrectionPreview({ copy }: { copy: LandingCopy["preview"] }) {
  let fixIndex = 0;

  return (
    <figure className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.14)]">
      <div className="flex items-center justify-between border-b border-border px-5 py-3 sm:px-6">
        <figcaption className="text-sm font-medium">{copy.title}</figcaption>
        <span className="text-xs tabular-nums text-muted-foreground">{copy.words}</span>
      </div>

      <div className="px-5 pb-6 pt-5 sm:px-6">
        <p className="text-xs text-muted-foreground">{copy.prompt}</p>
        <p lang="en" className="mt-1 text-[15px] font-medium leading-snug">
          {PROMPT}
        </p>
        <p lang="en" className="mt-3 text-base leading-[2.35] sm:text-[17px]">
          {ESSAY.map((segment, i) => {
            if (typeof segment === "string") return <span key={i}>{segment}</span>;
            const delay = FIRST_DELAY + STEP * fixIndex++;
            return (
              <span
                key={i}
                className="pen-fix"
                style={{ "--pen-delay": `${delay}ms` } as CSSProperties}
              >
                <del>{segment.from}</del>
                <ins>{segment.to}</ins>
              </span>
            );
          })}
        </p>
      </div>

      <div className="flex items-end gap-6 border-t border-border px-5 py-5 sm:gap-10 sm:px-6">
        <div>
          <p className="text-xs text-muted-foreground">{copy.overall}</p>
          <p className="mt-1 font-serif text-[2.75rem] leading-none">{RANKS.overall}</p>
        </div>
        <dl className="grid flex-1 grid-cols-4 gap-2">
          {copy.axes.map((axis, i) => (
            <div key={axis}>
              <dt className="text-xs text-muted-foreground">{axis}</dt>
              <dd className="mt-1 font-serif text-2xl leading-none">{RANKS.axes[i]}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="rounded-b-2xl border-t border-border bg-muted/60 px-5 py-4 sm:px-6">
        <p className="text-xs text-muted-foreground">{copy.noteLabel}</p>
        <p lang="en" className="mt-1 text-[15px]">
          <del className="text-muted-foreground decoration-pen decoration-[1.5px]">make</del> meetings
          <span aria-hidden="true" className="px-2 text-muted-foreground">→</span>
          <ins className="font-semibold text-pen no-underline">hold</ins> meetings
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.noteText}</p>
      </div>
    </figure>
  );
}
