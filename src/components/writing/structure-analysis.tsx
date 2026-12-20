import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { SelectionPopover } from "@/components/ui/selection-popover";
import { useTypeLabels } from "@/lib/translations";
import type { StructureAnalysis as StructureAnalysisType, StructureRole } from "@/types";

interface StructureAnalysisProps {
  userAnswer: string;
  structureAnalysis: StructureAnalysisType;
  onAskAboutSelection?: (selectedText: string) => void;
}

// Split text into sentences for mapping
function splitIntoSentences(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  return sentences.filter((s) => s.trim().length > 0);
}

// Expected structure elements for a good essay
const IDEAL_STRUCTURE: StructureRole[] = ["opinion", "reason", "example", "conclusion"];

interface Group {
  role?: StructureRole;
  sentences: string[];
}

export function StructureAnalysis({
  userAnswer,
  structureAnalysis,
  onAskAboutSelection,
}: StructureAnalysisProps) {
  const { t } = useTranslation("app");
  const { getStructureRoleLabel } = useTypeLabels();
  const sentences = useMemo(() => splitIntoSentences(userAnswer), [userAnswer]);

  // Consecutive sentences of the same block form one group, labeled once by its role.
  const groups = useMemo(() => {
    const blockOf = new Map<number, { role: StructureRole; blockIndex: number }>();
    structureAnalysis.blocks.forEach((block, blockIndex) => {
      block.sentenceIndices.forEach((sentenceIndex) => {
        blockOf.set(sentenceIndex, { role: block.role, blockIndex });
      });
    });

    const result: (Group & { key: number | undefined })[] = [];
    sentences.forEach((sentence, index) => {
      const info = blockOf.get(index);
      const last = result[result.length - 1];
      if (last && last.key === info?.blockIndex && info) {
        last.sentences.push(sentence);
      } else {
        result.push({ key: info?.blockIndex, role: info?.role, sentences: [sentence] });
      }
    });
    return result;
  }, [sentences, structureAnalysis.blocks]);

  const presentRoles = useMemo(
    () => new Set(structureAnalysis.blocks.map((b) => b.role)),
    [structureAnalysis.blocks]
  );

  const body = (
    <ol className="divide-y divide-border">
      {groups.map((group, index) => (
        <li key={index} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 px-5 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:px-6">
          <span className="pt-0.5 text-xs leading-6 text-muted-foreground">
            {group.role ? getStructureRoleLabel(group.role) : ""}
          </span>
          <p lang="en" className="text-[15px] leading-relaxed">
            {group.sentences.join(" ")}
          </p>
        </li>
      ))}
    </ol>
  );

  return (
    <section>
      <h2 className="font-sans text-base font-semibold tracking-normal">{t("writing.result.structureTitle")}</h2>

      <div className="mt-3 rounded-2xl border border-border bg-card">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 border-b border-border px-5 py-3 text-sm sm:px-6">
          {IDEAL_STRUCTURE.map((role) => {
            const isPresent = presentRoles.has(role);
            return (
              <li key={role} className={`flex items-center gap-1.5 ${isPresent ? "" : "text-muted-foreground"}`}>
                {isPresent ? (
                  <Check className="size-3.5 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <span aria-hidden="true" className="inline-block w-3.5 text-center">–</span>
                )}
                {getStructureRoleLabel(role)}
                {!isPresent && <span>{t("writing.result.structureNone")}</span>}
              </li>
            );
          })}
        </ul>

        {onAskAboutSelection ? (
          <SelectionPopover onAsk={onAskAboutSelection}>
            <div className="select-text">{body}</div>
          </SelectionPopover>
        ) : (
          body
        )}

        {structureAnalysis.feedback && (
          <p className="border-t border-border px-5 py-4 text-sm leading-relaxed sm:px-6">
            {structureAnalysis.feedback}
          </p>
        )}
      </div>
    </section>
  );
}
