import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { createDeck, saveVocabBatch } from "@/lib/firestore";
import { toast } from "sonner";
import {
  callGenerateVocabulary,
  type VocabGenerationType,
  type GeneratedVocabItem,
} from "@/lib/functions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, AlertCircle, ChevronLeft, Minus, Plus } from "lucide-react";
import { SegmentedControl } from "@/components/vocabulary/segmented-control";
import type { Level, VocabDeck } from "@/types";

interface DeckGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerated: (deckId?: string) => void;
  currentVocabCount: number;
  vocabLimit: number;
  isFreePlan: boolean;
  existingDecks: VocabDeck[];
  deckLimit: number;        // Max decks for free plan
  maxVocabPerDeck: number;  // Max vocabulary per deck
}

const CATEGORIES = [
  { id: "business", label: "ビジネス" },
  { id: "it", label: "IT・テクノロジー" },
  { id: "daily", label: "日常会話" },
  { id: "travel", label: "旅行" },
  { id: "academic", label: "学術・論文" },
  { id: "medical", label: "医療・健康" },
];

const VOCAB_TYPES: { id: VocabGenerationType; label: string; desc: string }[] = [
  { id: "both", label: "両方", desc: "単語と熟語をバランスよく" },
  { id: "word", label: "単語のみ", desc: "1語の英単語" },
  { id: "expression", label: "熟語のみ", desc: "フレーズ・表現" },
];

const LEVELS: { id: Level; label: string; desc: string }[] = [
  { id: "beginner", label: "初級", desc: "中学レベル" },
  { id: "intermediate", label: "中級", desc: "高校〜TOEIC600" },
  { id: "advanced", label: "上級", desc: "TOEIC800+" },
  { id: "native", label: "ネイティブ", desc: "TOEIC900+" },
];

const COUNT_MIN = 5;
const COUNT_MAX = 100;
const COUNT_STEP = 5;
const DECK_NAME_MAX_LENGTH = 50;

export function DeckGeneratorDialog({
  open,
  onOpenChange,
  onGenerated,
  currentVocabCount,
  vocabLimit,
  isFreePlan,
  existingDecks,
  deckLimit,
  maxVocabPerDeck,
}: DeckGeneratorDialogProps) {
  const { user, profile } = useAuth();
  const [theme, setTheme] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [vocabType, setVocabType] = useState<VocabGenerationType>("both");
  const [level, setLevel] = useState<Level>("intermediate");
  const [count, setCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [generatedItems, setGeneratedItems] = useState<GeneratedVocabItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"input" | "select">("input");

  // Save destination: "new" for new deck, or existing deck ID
  const [saveDestination, setSaveDestination] = useState<"new" | string>("new");
  const [newDeckName, setNewDeckName] = useState("");

  const remainingSlots = isFreePlan ? vocabLimit - currentVocabCount : Infinity;

  // Deck limit check
  const isAtDeckLimit = isFreePlan && existingDecks.length >= deckLimit;
  const canCreateNewDeck = !isAtDeckLimit;

  // Calculate remaining slots for selected deck
  const getSelectedDeckRemainingSlots = () => {
    if (saveDestination === "new") {
      return maxVocabPerDeck;
    }
    const selectedDeck = existingDecks.find((d) => d.id === saveDestination);
    return selectedDeck ? maxVocabPerDeck - selectedDeck.vocabCount : maxVocabPerDeck;
  };

  const handleCategoryClick = (categoryId: string) => {
    if (selectedCategory === categoryId) {
      const category = CATEGORIES.find((c) => c.id === categoryId);
      if (category && theme === category.label) {
        setTheme("");
      }
      setSelectedCategory(null);
    } else {
      const prevCategory = CATEGORIES.find((c) => c.id === selectedCategory);
      const newCategory = CATEGORIES.find((c) => c.id === categoryId);

      if (newCategory) {
        if (!theme || (prevCategory && theme === prevCategory.label)) {
          setTheme(newCategory.label);
        }
      }
      setSelectedCategory(categoryId);
    }
  };

  const handleGenerate = async () => {
    if (!theme.trim()) return;

    setGenerating(true);
    setError(null);

    try {
      const result = await callGenerateVocabulary({
        theme: theme.trim(),
        category: selectedCategory || undefined,
        vocabType,
        count,
        level,
        lang: profile?.uiLanguage,
      });

      setGeneratedItems(result.vocabulary);
      setNewDeckName(theme.trim().slice(0, DECK_NAME_MAX_LENGTH));

      // Auto-select save destination if new deck not available
      if (isAtDeckLimit && existingDecks.length > 0) {
        // Find first deck with available space
        const availableDeck = existingDecks.find((d) => d.vocabCount < maxVocabPerDeck);
        if (availableDeck) {
          setSaveDestination(availableDeck.id);
        }
      }

      // Limit initial selection based on available slots
      const maxSelectable = Math.min(
        result.vocabulary.length,
        isFreePlan ? remainingSlots : result.vocabulary.length,
        maxVocabPerDeck
      );
      setSelectedItems(new Set(Array.from({ length: maxSelectable }, (_, i) => i)));
      setStep("select");
    } catch (err) {
      console.error("Failed to generate vocabulary:", err);
      setError("単語リストの生成に失敗しました。もう一度お試しください。");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleItem = (index: number) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      // Check limits: overall vocab limit (free plan) + deck capacity
      const deckSlots = getSelectedDeckRemainingSlots();
      const overallLimit = isFreePlan ? remainingSlots : Infinity;
      const maxItems = Math.min(overallLimit, deckSlots);

      if (newSelected.size >= maxItems) {
        return;
      }
      newSelected.add(index);
    }
    setSelectedItems(newSelected);
  };

  const handleSelectAll = () => {
    const deckSlots = getSelectedDeckRemainingSlots();
    const overallLimit = isFreePlan ? remainingSlots : Infinity;
    const maxSelectable = Math.min(generatedItems.length, overallLimit, deckSlots);
    setSelectedItems(new Set(Array.from({ length: maxSelectable }, (_, i) => i)));
  };

  const handleDeselectAll = () => {
    setSelectedItems(new Set());
  };

  const handleSave = async () => {
    if (!user || selectedItems.size === 0) return;

    setSaving(true);
    setError(null);

    try {
      const itemsToSave = generatedItems.filter((_, i) => selectedItems.has(i));
      let targetDeckId: string;

      if (saveDestination === "new") {
        // Create a new deck
        const deckName = newDeckName.trim() || theme.trim();
        targetDeckId = await createDeck(user.uid, {
          name: deckName.slice(0, DECK_NAME_MAX_LENGTH),
          description: selectedCategory
            ? `${CATEGORIES.find((c) => c.id === selectedCategory)?.label || ""} - ${LEVELS.find((l) => l.id === level)?.label || ""}`
            : `${LEVELS.find((l) => l.id === level)?.label || ""} レベル`,
          theme,
          category: selectedCategory || undefined,
          level,
        });
      } else {
        // Use existing deck
        targetDeckId = saveDestination;
      }

      // Save vocabulary to the deck (with duplicate prevention)
      const { savedIds, duplicateCount } = await saveVocabBatch(
        user.uid,
        itemsToSave.map((item) => ({
          type: item.type,
          term: item.term,
          meaning: item.meaning,
          example: item.example,
          source: `AI生成: ${theme}`,
        })),
        targetDeckId
      );

      // Show appropriate message
      if (duplicateCount > 0) {
        if (savedIds.length > 0) {
          toast.success(`${savedIds.length}件を追加（${duplicateCount}件は重複のためスキップ）`);
        } else {
          toast.info(`すべての単語が既に登録されています`);
        }
      } else {
        toast.success(`${savedIds.length}件を追加しました`);
      }

      onGenerated(targetDeckId);
      handleClose();
    } catch (err) {
      console.error("Failed to save vocabulary:", err);
      setError("単語の保存に失敗しました。もう一度お試しください。");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setTheme("");
    setSelectedCategory(null);
    setVocabType("both");
    setLevel("intermediate");
    setCount(10);
    setGeneratedItems([]);
    setSelectedItems(new Set());
    setError(null);
    setStep("input");
    setSaveDestination("new");
    setNewDeckName("");
    onOpenChange(false);
  };

  const handleBack = () => {
    setStep("input");
    setGeneratedItems([]);
    setSelectedItems(new Set());
  };

  const maxCount = isFreePlan ? Math.min(COUNT_MAX, remainingSlots) : COUNT_MAX;

  const chipClass = (selected: boolean, disabled = false) =>
    `inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-[background-color,border-color,color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
      disabled
        ? "cursor-not-allowed border-border text-muted-foreground opacity-40"
        : selected
        ? "border-primary bg-primary/5 font-medium text-foreground"
        : "border-border bg-card text-foreground hover:bg-muted"
    }`;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        {/* Header */}
        <div className="shrink-0 border-b border-border px-6 pb-4 pt-6 sm:px-8">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">単語デッキを生成</DialogTitle>
          </DialogHeader>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {step === "input" ? (
            <div className="space-y-6 px-6 py-6 sm:px-8">
              {/* Theme input */}
              <div className="space-y-2">
                <label htmlFor="deck-theme" className="text-sm font-semibold">テーマ・キーワード</label>
                <Input
                  id="deck-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="例: プレゼンテーション、海外旅行、プログラミング"
                  className="h-11 text-base"
                />
              </div>

              {/* Category selection */}
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  カテゴリ
                  <span className="ml-2 text-xs font-normal text-muted-foreground">任意</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleCategoryClick(cat.id)}
                        className={chipClass(isSelected)}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vocab type */}
              <div className="space-y-2">
                <p className="text-sm font-semibold">種類</p>
                <SegmentedControl
                  fullWidth
                  label="種類"
                  value={vocabType}
                  onChange={setVocabType}
                  options={VOCAB_TYPES.map((type) => ({ value: type.id, label: type.label }))}
                />
              </div>

              {/* Level */}
              <div className="space-y-2">
                <p className="text-sm font-semibold">難易度</p>
                <SegmentedControl
                  fullWidth
                  className="grid grid-cols-2 sm:flex"
                  label="難易度"
                  value={level}
                  onChange={setLevel}
                  options={LEVELS.map((lvl) => ({ value: lvl.id, label: lvl.label, hint: lvl.desc }))}
                />
              </div>

              {/* Count */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="deck-count" className="text-sm font-semibold">生成数</label>
                  {isFreePlan && remainingSlots < COUNT_MAX && (
                    <span className="text-xs tabular-nums text-muted-foreground">
                      残り{remainingSlots}件
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {/* Stepper control */}
                  <div className="flex items-center overflow-hidden rounded-lg border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setCount(Math.max(COUNT_MIN, count - COUNT_STEP))}
                      disabled={count <= COUNT_MIN}
                      className="flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                      aria-label="減らす"
                    >
                      <Minus className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <input
                      id="deck-count"
                      type="number"
                      value={count}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val)) {
                          setCount(Math.max(COUNT_MIN, Math.min(maxCount, val)));
                        }
                      }}
                      min={COUNT_MIN}
                      max={maxCount}
                      className="h-10 w-14 border-x border-border bg-transparent text-center text-base font-medium tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => setCount(Math.min(maxCount, count + COUNT_STEP))}
                      disabled={count >= maxCount}
                      className="flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                      aria-label="増やす"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  {/* Quick select buttons */}
                  <div className="flex gap-2">
                    {[10, 30, 50, 100].map((preset) => {
                      const isDisabled = isFreePlan && preset > remainingSlots;
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={count === preset}
                          onClick={() => !isDisabled && setCount(preset)}
                          disabled={isDisabled}
                          className={`${chipClass(count === preset, isDisabled)} tabular-nums`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {error && (
                <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {error}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 px-6 py-6 sm:px-8">
              {/* Selection header */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm">
                  <span className="font-semibold tabular-nums">{selectedItems.size}件</span>
                  <span className="ml-1 text-muted-foreground">選択中</span>
                  {isFreePlan && (
                    <span className="ml-2 tabular-nums text-muted-foreground">残り{remainingSlots}件</span>
                  )}
                </p>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                    全選択
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDeselectAll}>
                    全解除
                  </Button>
                </div>
              </div>

              {/* Generated items */}
              <ul className="max-h-[32vh] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-card">
                {generatedItems.map((item, index) => {
                  const isSelected = selectedItems.has(index);
                  const isDisabled = !isSelected && isFreePlan && selectedItems.size >= remainingSlots;

                  return (
                    <li key={index}>
                      <label
                        className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                          isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-muted/60"
                        }`}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleItem(index)}
                          disabled={isDisabled}
                        />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                          <span lang="en" className="font-medium">{item.term}</span>
                          <span className="min-w-0 truncate text-sm text-muted-foreground">{item.meaning}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {item.type === "word" ? "単語" : "表現"}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>

              {/* Save destination */}
              <div className="space-y-2 border-t border-border pt-4">
                <p className="text-sm font-semibold">保存先</p>
                <div className="flex flex-wrap gap-2">
                  {/* New deck option */}
                  <button
                    type="button"
                    aria-pressed={saveDestination === "new"}
                    onClick={() => canCreateNewDeck && setSaveDestination("new")}
                    disabled={!canCreateNewDeck}
                    className={chipClass(saveDestination === "new", !canCreateNewDeck)}
                  >
                    新規デッキ
                  </button>

                  {/* Existing decks */}
                  {existingDecks.map((deck) => {
                    const isDeckFull = deck.vocabCount >= maxVocabPerDeck;
                    return (
                      <button
                        key={deck.id}
                        type="button"
                        aria-pressed={saveDestination === deck.id}
                        onClick={() => !isDeckFull && setSaveDestination(deck.id)}
                        disabled={isDeckFull}
                        className={chipClass(saveDestination === deck.id, isDeckFull)}
                      >
                        <span className="max-w-[140px] truncate">{deck.name}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{deck.vocabCount}</span>
                      </button>
                    );
                  })}
                </div>
                {saveDestination === "new" && canCreateNewDeck && (
                  <Input
                    value={newDeckName}
                    onChange={(e) => setNewDeckName(e.target.value.slice(0, DECK_NAME_MAX_LENGTH))}
                    placeholder="デッキ名を入力"
                    aria-label="デッキ名"
                    className="mt-2 h-10"
                    maxLength={DECK_NAME_MAX_LENGTH}
                  />
                )}
              </div>

              {error && (
                <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="shrink-0 border-t border-border px-6 py-4 sm:px-8">
          {step === "input" ? (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={handleClose} className="h-11 px-5">
                キャンセル
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={!theme.trim() || generating}
                className="h-11 gap-2 px-6"
              >
                {generating && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                {generating ? "生成中" : "生成する"}
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" onClick={handleBack} className="h-11 gap-1.5 px-3">
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                戻る
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={handleClose} className="hidden h-11 px-5 sm:inline-flex">
                  キャンセル
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={selectedItems.size === 0 || saving || (saveDestination === "new" && !newDeckName.trim())}
                  className="h-11 gap-2 px-6"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  {saving ? "保存中" : `${selectedItems.size}件を追加`}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
