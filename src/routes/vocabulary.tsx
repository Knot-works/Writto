import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import {
  getVocabulary,
  deleteVocab,
  saveVocab,
  getDecks,
  deleteDeck,
  updateDeck,
} from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DictionaryPanel } from "@/components/writing/dictionary-panel";
import { DeckGeneratorDialog } from "@/components/vocabulary/deck-generator-dialog";
import { DeckSelector } from "@/components/vocabulary/deck-selector";
import { SegmentedControl } from "@/components/vocabulary/segmented-control";
import {
  Search,
  Plus,
  Trash2,
  X,
  Languages,
  ListPlus,
  ListChecks,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { VocabEntry, VocabType, VocabDeck } from "@/types";

// 無料プランの単語帳上限
const FREE_PLAN_VOCAB_LIMIT = 50;
// デッキ関連の上限
const FREE_PLAN_DECK_LIMIT = 3;  // 無料プランのデッキ数上限
const MAX_VOCAB_PER_DECK = 200;  // 1デッキあたりの単語数上限

export default function VocabularyPage() {
  const { t, i18n } = useTranslation("app");
  const { user, profile } = useAuth();
  const { open: openUpgradeModal } = useUpgradeModal();
  const isFreePlan = profile?.plan !== "pro";
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [allEntries, setAllEntries] = useState<VocabEntry[]>([]); // All entries for counting
  const [decks, setDecks] = useState<VocabDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null); // null = "My Vocabulary"
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "word" | "expression">(
    "all"
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [deckGeneratorOpen, setDeckGeneratorOpen] = useState(false);
  const [vocabType, setVocabType] = useState<VocabType>("word");
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabMeaning, setVocabMeaning] = useState("");
  const [vocabExample, setVocabExample] = useState("");
  const [saving, setSaving] = useState(false);

  // Load vocabulary for selected deck
  const loadVocabulary = useCallback(async (deckId: string | null) => {
    if (!user) return;
    try {
      const data = await getVocabulary(user.uid, 500, deckId);
      setEntries(data);
    } catch {
      // Silent fail
    }
  }, [user]);

  // Reload everything (vocabulary + decks)
  const reloadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [vocabData, decksData, allVocabData] = await Promise.all([
        getVocabulary(user.uid, 500, selectedDeckId),
        getDecks(user.uid),
        getVocabulary(user.uid, 1000), // Get all for total count
      ]);
      setEntries(vocabData);
      setDecks(decksData);
      setAllEntries(allVocabData);
    } catch {
      // Silent fail
    }
  }, [user, selectedDeckId]);

  // Reload vocabulary when dictionary panel adds new words
  const reloadVocabulary = useCallback(async () => {
    if (!user) return;
    try {
      const [vocabData, allVocabData] = await Promise.all([
        getVocabulary(user.uid, 500, selectedDeckId),
        getVocabulary(user.uid, 1000),
      ]);
      setEntries(vocabData);
      setAllEntries(allVocabData);
    } catch {
      // Silent fail - dictionary panel shows its own toast
    }
  }, [user, selectedDeckId]);

  // Initial load
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      try {
        const [vocabData, decksData, allVocabData] = await Promise.all([
          getVocabulary(user.uid, 500, null), // Default to "My Vocabulary"
          getDecks(user.uid),
          getVocabulary(user.uid, 1000),
        ]);
        setEntries(vocabData);
        setDecks(decksData);
        setAllEntries(allVocabData);
      } catch {
        const stored = localStorage.getItem("writto-vocab");
        if (stored) {
          const parsed = JSON.parse(stored);
          const entries = parsed.map((e: Record<string, unknown>) => ({
            ...e,
            createdAt: new Date(e.createdAt as string),
          }));
          setEntries(entries);
          setAllEntries(entries);
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user]);

  // Reload vocabulary when selected deck changes
  useEffect(() => {
    if (!loading) {
      loadVocabulary(selectedDeckId);
    }
  }, [selectedDeckId, loadVocabulary, loading]);

  // Handle deck deletion
  const handleDeleteDeck = async (deckId: string) => {
    if (!user) return;
    try {
      await deleteDeck(user.uid, deckId);
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      if (selectedDeckId === deckId) {
        setSelectedDeckId(null);
      }
      // Reload all entries count
      const allVocabData = await getVocabulary(user.uid, 1000);
      setAllEntries(allVocabData);
    } catch {
      // Silent fail
    }
  };

  // Handle deck rename
  const handleRenameDeck = async (deckId: string, newName: string) => {
    if (!user) return;
    try {
      await updateDeck(user.uid, deckId, { name: newName });
      setDecks((prev) =>
        prev.map((d) => (d.id === deckId ? { ...d, name: newName } : d))
      );
    } catch {
      // Silent fail
    }
  };

  // Default vocabulary count (entries without deckId)
  const defaultVocabCount = allEntries.filter((e) => !e.deckId).length;

  const handleDelete = async (entryId: string) => {
    if (!user) return;
    try {
      await deleteVocab(user.uid, entryId);
    } catch {
      // Fallback: remove from localStorage
      const stored = JSON.parse(
        localStorage.getItem("writto-vocab") || "[]"
      );
      const filtered = stored.filter(
        (e: { id: string }) => e.id !== entryId
      );
      localStorage.setItem("writto-vocab", JSON.stringify(filtered));
    }
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  // 無料プランの上限チェック（全単語で計算）
  const totalVocabCount = allEntries.length;
  const isAtLimit = isFreePlan && totalVocabCount >= FREE_PLAN_VOCAB_LIMIT;
  const remainingSlots = isFreePlan ? Math.max(0, FREE_PLAN_VOCAB_LIMIT - totalVocabCount) : Infinity;

  const handleAdd = async () => {
    if (!user || !vocabTerm.trim()) return;
    // 無料プランで上限に達している場合は追加不可
    if (isAtLimit) return;
    setSaving(true);
    try {
      const id = await saveVocab(user.uid, {
        type: vocabType,
        term: vocabTerm,
        meaning: vocabMeaning,
        example: vocabExample,
      }, selectedDeckId || undefined);

      const newEntry: VocabEntry = {
        id,
        type: vocabType,
        term: vocabTerm,
        meaning: vocabMeaning,
        example: vocabExample,
        reviewCount: 0,
        createdAt: new Date(),
        ...(selectedDeckId && { deckId: selectedDeckId }),
      };

      setEntries((prev) => [newEntry, ...prev]);
      setAllEntries((prev) => [newEntry, ...prev]);

      // Update deck vocab count in local state
      if (selectedDeckId) {
        setDecks((prev) =>
          prev.map((d) =>
            d.id === selectedDeckId
              ? { ...d, vocabCount: d.vocabCount + 1 }
              : d
          )
        );
      }
    } catch {
      // Fallback to localStorage
      const newEntry = {
        id: `local-${Date.now()}`,
        type: vocabType,
        term: vocabTerm,
        meaning: vocabMeaning,
        example: vocabExample,
        reviewCount: 0,
        createdAt: new Date().toISOString(),
      };
      const stored = JSON.parse(
        localStorage.getItem("writto-vocab") || "[]"
      );
      stored.unshift(newEntry);
      localStorage.setItem("writto-vocab", JSON.stringify(stored));
      setEntries((prev) => [
        { ...newEntry, createdAt: new Date() } as VocabEntry,
        ...prev,
      ]);
    } finally {
      setSaving(false);
      setDialogOpen(false);
      setVocabTerm("");
      setVocabMeaning("");
      setVocabExample("");
    }
  };

  const handleCloseDictionary = useCallback(() => {
    setDictionaryOpen(false);
    reloadVocabulary();
  }, [reloadVocabulary]);

  const filtered = entries.filter((e) => {
    const matchesTab =
      activeTab === "all" || e.type === activeTab;
    const matchesSearch =
      !searchQuery ||
      e.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.meaning.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const dateLocale = i18n.language === "ko" ? "ko-KR" : "ja-JP";
  const reviewLabel = (entry: VocabEntry) => {
    if (!entry.reviewCount) return t("vocabulary.review.new");
    if (!entry.nextReviewAt || entry.nextReviewAt <= new Date()) return t("vocabulary.review.due");
    return t("vocabulary.review.next", {
      date: entry.nextReviewAt.toLocaleDateString(dateLocale, { month: "numeric", day: "numeric" }),
    });
  };

  const wordCount = entries.filter((e) => e.type === "word").length;
  const expressionCount = entries.filter((e) => e.type === "expression").length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const iconProps = { className: "h-4 w-4", strokeWidth: 1.75 } as const;

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl">{t("vocabulary.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("vocabulary.subtitle")}
              {isFreePlan && (
                <span className="ml-2 tabular-nums">
                  {totalVocabCount}/{FREE_PLAN_VOCAB_LIMIT}{t("vocabulary.items")}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className={`gap-2 ${dictionaryOpen ? "bg-muted" : ""}`}
              aria-pressed={dictionaryOpen}
              aria-label={t("vocabulary.actions.search")}
              onClick={() => setDictionaryOpen(!dictionaryOpen)}
            >
              <Languages {...iconProps} />
              <span className="hidden sm:inline">{t("vocabulary.actions.search")}</span>
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              aria-label={t("vocabulary.actions.generate")}
              onClick={() => setDeckGeneratorOpen(true)}
              disabled={isAtLimit}
            >
              <ListPlus {...iconProps} />
              <span className="hidden sm:inline">{t("vocabulary.actions.generate")}</span>
            </Button>
            {allEntries.length < 4 ? (
              <Button variant="outline" className="gap-2" disabled aria-label={t("vocabulary.actions.quiz")}>
                <ListChecks {...iconProps} />
                <span className="hidden sm:inline">{t("vocabulary.actions.quiz")}</span>
              </Button>
            ) : (
              <Button asChild variant="outline" className="gap-2">
                <Link to="/vocabulary/quiz" aria-label={t("vocabulary.actions.quiz")}>
                  <ListChecks {...iconProps} />
                  <span className="hidden sm:inline">{t("vocabulary.actions.quiz")}</span>
                </Link>
              </Button>
            )}
            <Button
              className="gap-2"
              aria-label={t("vocabulary.actions.add")}
              onClick={() => setDialogOpen(true)}
              disabled={isAtLimit}
            >
              <Plus {...iconProps} />
              <span className="hidden sm:inline">{t("vocabulary.actions.add")}</span>
            </Button>
          </div>
        </div>

        {/* Deck + plan limit */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <DeckSelector
            decks={decks}
            selectedDeckId={selectedDeckId}
            onSelect={setSelectedDeckId}
            onDelete={handleDeleteDeck}
            onRename={handleRenameDeck}
            defaultVocabCount={defaultVocabCount}
          />
          {selectedDeckId && (
            <p className="min-w-0 truncate text-sm text-muted-foreground">
              {decks.find((d) => d.id === selectedDeckId)?.description || t("vocabulary.deckSelector.aiDecks")}
            </p>
          )}
        </div>

        {isFreePlan && (
          <p className={`mt-3 text-sm ${isAtLimit ? "font-medium text-destructive" : "text-muted-foreground"}`}>
            {isAtLimit
              ? t("vocabulary.freePlanBanner.reachedLimit", { limit: FREE_PLAN_VOCAB_LIMIT })
              : t("vocabulary.freePlanBanner.limit", { limit: FREE_PLAN_VOCAB_LIMIT, remaining: remainingSlots })}
            <button
              type="button"
              onClick={openUpgradeModal}
              className="ml-1 inline-block font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
            >
              {t("vocabulary.freePlanBanner.upgradeLink")}
            </button>
          </p>
        )}

        {/* Filter + search */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            label={t("vocabulary.title")}
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "all", label: t("vocabulary.tabs.all", { count: entries.length }) },
              { value: "word", label: t("vocabulary.tabs.words", { count: wordCount }) },
              { value: "expression", label: t("vocabulary.tabs.expressions", { count: expressionCount }) },
            ]}
          />
          <div className="relative sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <Input
              type="search"
              placeholder={t("vocabulary.search.placeholder")}
              aria-label={t("vocabulary.search.placeholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t("common.close")}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {/* Entries */}
        {filtered.length === 0 ? (
          <div className="mt-4 rounded-xl border border-border bg-card px-6 py-12 text-center">
            <p className="font-medium">
              {searchQuery
                ? t("vocabulary.emptySearch.title")
                : selectedDeckId
                ? t("vocabulary.emptyDeck")
                : t("vocabulary.empty.title")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {searchQuery
                ? t("vocabulary.emptySearch.description")
                : t("vocabulary.empty.description")}
            </p>
            {!searchQuery && !isAtLimit && (
              <Button onClick={() => setDialogOpen(true)} className="mt-6 gap-2">
                <Plus {...iconProps} />
                {t("vocabulary.empty.addFirst")}
              </Button>
            )}
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
            {filtered.map((entry) => (
              <li
                key={entry.id}
                className="group grid gap-x-6 gap-y-1 px-4 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_8.5rem] sm:px-5"
              >
                <div className="min-w-0">
                  <p lang="en" className="break-words font-semibold">
                    {entry.term}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {entry.type === "word" ? t("vocabulary.badges.word") : t("vocabulary.badges.expression")}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[15px]">{entry.meaning}</p>
                  {entry.example && (
                    <p lang="en" className="mt-1 text-sm text-muted-foreground">
                      {entry.example}
                    </p>
                  )}
                  {entry.source && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {t("vocabulary.source")}: {entry.source}
                    </p>
                  )}
                </div>
                <div className="flex items-start justify-between gap-2 sm:flex-col sm:items-end sm:justify-start">
                  <p className="pt-0.5 text-xs tabular-nums text-muted-foreground sm:whitespace-nowrap">
                    {reviewLabel(entry)}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${t("common.delete")}: ${entry.term}`}
                    className="-my-1 text-muted-foreground transition-[opacity,background-color,color] hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                    onClick={() => handleDelete(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Add Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-xl">{t("vocabulary.addDialog.title")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-5">
              <SegmentedControl
                label={t("vocabulary.addDialog.title")}
                value={vocabType}
                onChange={setVocabType}
                options={[
                  { value: "word", label: t("vocabulary.addDialog.typeWord") },
                  { value: "expression", label: t("vocabulary.addDialog.typeExpression") },
                ]}
              />
              <div className="space-y-2">
                <label htmlFor="vocab-term" className="text-sm font-medium">
                  {vocabType === "word" ? t("vocabulary.addDialog.typeWord") : t("vocabulary.addDialog.typeExpression")}
                </label>
                <Input
                  id="vocab-term"
                  lang="en"
                  value={vocabTerm}
                  onChange={(e) => setVocabTerm(e.target.value)}
                  placeholder={
                    vocabType === "word"
                      ? "e.g., information"
                      : "e.g., In my opinion..."
                  }
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="vocab-meaning" className="text-sm font-medium">{t("vocabulary.addDialog.meaning")}</label>
                <Input
                  id="vocab-meaning"
                  value={vocabMeaning}
                  onChange={(e) => setVocabMeaning(e.target.value)}
                  placeholder={t("vocabulary.addDialog.meaningPlaceholder")}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="vocab-example" className="text-sm font-medium">{t("vocabulary.addDialog.example")}</label>
                <Textarea
                  id="vocab-example"
                  lang="en"
                  value={vocabExample}
                  onChange={(e) => setVocabExample(e.target.value)}
                  placeholder={t("vocabulary.addDialog.examplePlaceholder")}
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  {t("vocabulary.addDialog.cancel")}
                </Button>
                <Button
                  onClick={handleAdd}
                  disabled={!vocabTerm.trim() || saving}
                >
                  {saving ? t("common.processing") : t("vocabulary.addDialog.submit")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Deck Generator Dialog */}
        <DeckGeneratorDialog
          open={deckGeneratorOpen}
          onOpenChange={setDeckGeneratorOpen}
          onGenerated={(deckId) => {
            reloadAll();
            if (deckId) {
              setSelectedDeckId(deckId);
            }
          }}
          currentVocabCount={totalVocabCount}
          vocabLimit={FREE_PLAN_VOCAB_LIMIT}
          isFreePlan={isFreePlan}
          existingDecks={decks}
          deckLimit={FREE_PLAN_DECK_LIMIT}
          maxVocabPerDeck={MAX_VOCAB_PER_DECK}
        />
      </div>

      {/* Dictionary Side Panel */}
      {dictionaryOpen && (
        <>
          {/* Mobile overlay backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={handleCloseDictionary}
          />

          {/* Panel */}
          <aside
            className={[
              "z-50 flex flex-col overflow-hidden border border-border bg-card",
              // Mobile: fixed sheet from the right
              "fixed inset-y-0 right-0 w-[min(340px,100vw)] rounded-l-2xl shadow-[0_8px_32px_rgb(0_0_0/0.12)]",
              // Desktop: sticky side column
              "lg:sticky lg:inset-auto lg:top-24 lg:w-[360px] lg:max-h-[calc(100vh-7rem)] lg:shrink-0 lg:rounded-xl lg:shadow-none",
            ].join(" ")}
          >
            <DictionaryPanel
              onClose={handleCloseDictionary}
              emptyMessage={t("vocabulary.dictionaryEmptyMessage")}
            />
          </aside>
        </>
      )}
    </div>
  );
}
