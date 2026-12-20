import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { saveVocab } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Check, Loader2, Plus } from "lucide-react";
import { type VocabularyItem } from "@/types";

interface LearningPointsProps {
  vocabularyItems?: VocabularyItem[];
  sourcePrompt?: string;
}

export function LearningPoints({
  vocabularyItems,
  sourcePrompt,
}: LearningPointsProps) {
  const { t } = useTranslation("app");
  const { user } = useAuth();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  // If no vocabulary items, don't render
  if (!vocabularyItems || vocabularyItems.length === 0) {
    return null;
  }

  // Create items with IDs
  const items = vocabularyItems.map((item, index) => ({
    ...item,
    id: `vocab-${index}`,
  }));

  // Toggle selection
  const toggleSelection = (id: string) => {
    if (addedIds.has(id)) return;

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Select all unselected items
  const selectAll = () => {
    const allUnaddedIds = items
      .filter((item) => !addedIds.has(item.id))
      .map((item) => item.id);
    setSelectedIds(new Set(allUnaddedIds));
  };

  // Add selected items to vocabulary
  const handleAddSelected = async () => {
    if (!user || selectedIds.size === 0) return;

    setSaving(true);
    const toAdd = items.filter((item) => selectedIds.has(item.id));
    const successIds: string[] = [];

    try {
      for (const item of toAdd) {
        await saveVocab(user.uid, {
          type: item.type,
          term: item.term,
          meaning: item.meaning,
          example: "",
          source: sourcePrompt,
        });
        successIds.push(item.id);
      }

      // The rows switch to a check mark, so no success toast is needed.
      setAddedIds((prev) => new Set([...prev, ...successIds]));
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to save vocab:", err);
      toast.error(t("writing.result.addFailed"));
      if (successIds.length > 0) {
        setAddedIds((prev) => new Set([...prev, ...successIds]));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          successIds.forEach((id) => next.delete(id));
          return next;
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Count stats
  const totalCount = items.length;
  const addedCount = addedIds.size;
  const selectedCount = selectedIds.size;
  const remainingCount = totalCount - addedCount;

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-sans text-base font-semibold tracking-normal">{t("writing.result.learningTitle")}</h2>
        {remainingCount > 1 && (
          <Button
            variant="ghost"
            size="sm"
            className="-mr-2 text-muted-foreground"
            onClick={selectAll}
            disabled={saving}
          >
            {t("writing.result.selectAll")}
          </Button>
        )}
      </div>

      <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
        {items.map((item) => {
          const isAdded = addedIds.has(item.id);
          const isSelected = selectedIds.has(item.id);
          const checkboxId = `learning-${item.id}`;

          return (
            <li key={item.id}>
              <label
                htmlFor={isAdded ? undefined : checkboxId}
                className={`flex items-start gap-3 px-5 py-3.5 transition-colors duration-150 sm:px-6 ${
                  isAdded ? "cursor-default" : "cursor-pointer hover:bg-muted/60"
                } ${isSelected ? "bg-muted/60" : ""}`}
              >
                <span className="flex size-5 shrink-0 items-center justify-center pt-1">
                  {isAdded ? (
                    <Check className="size-4 text-primary" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Checkbox
                      id={checkboxId}
                      checked={isSelected}
                      onCheckedChange={() => toggleSelection(item.id)}
                      disabled={saving}
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span lang="en" className="font-medium">{item.term}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.type === "word" ? t("writing.result.learningWord") : t("writing.result.learningExpression")}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{item.meaning}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex min-h-9 items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular-nums">
          {remainingCount === 0
            ? t("writing.result.allAdded")
            : selectedCount > 0
            ? t("writing.result.selectedCount", { count: selectedCount })
            : addedCount > 0
            ? t("writing.result.addedCount", { count: addedCount })
            : t("writing.result.selectPrompt")}
        </p>
        {remainingCount > 0 && (
          <Button onClick={handleAddSelected} disabled={saving || selectedCount === 0} size="sm">
            {saving ? (
              <>
                <Loader2 className="size-4 motion-safe:animate-spin" strokeWidth={1.75} />
                {t("writing.result.adding")}
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={1.75} />
                {t("writing.result.addToVocab")}
              </>
            )}
          </Button>
        )}
      </div>
    </section>
  );
}
