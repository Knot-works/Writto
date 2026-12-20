import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Check, ChevronDown, Trash2, Pencil } from "lucide-react";
import type { VocabDeck } from "@/types";

const DECK_NAME_MAX_LENGTH = 50;

interface DeckSelectorProps {
  decks: VocabDeck[];
  selectedDeckId: string | null; // null = "My Vocabulary" (default)
  onSelect: (deckId: string | null) => void;
  onDelete: (deckId: string) => void;
  onRename: (deckId: string, newName: string) => void;
  defaultVocabCount: number;
}

export function DeckSelector({
  decks,
  selectedDeckId,
  onSelect,
  onDelete,
  onRename,
  defaultVocabCount,
}: DeckSelectorProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<VocabDeck | null>(null);
  const [deckToRename, setDeckToRename] = useState<VocabDeck | null>(null);
  const [newDeckName, setNewDeckName] = useState("");

  const selectedDeck = selectedDeckId
    ? decks.find((d) => d.id === selectedDeckId)
    : null;

  const handleDeleteClick = (deck: VocabDeck, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeckToDelete(deck);
    setDeleteDialogOpen(true);
  };

  const handleRenameClick = (deck: VocabDeck, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeckToRename(deck);
    setNewDeckName(deck.name);
    setRenameDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (deckToDelete) {
      onDelete(deckToDelete.id);
      if (selectedDeckId === deckToDelete.id) {
        onSelect(null); // Switch to default deck
      }
    }
    setDeleteDialogOpen(false);
    setDeckToDelete(null);
  };

  const handleConfirmRename = () => {
    if (deckToRename && newDeckName.trim()) {
      onRename(deckToRename.id, newDeckName.trim().slice(0, DECK_NAME_MAX_LENGTH));
    }
    setRenameDialogOpen(false);
    setDeckToRename(null);
    setNewDeckName("");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="h-10 min-w-[220px] max-w-full justify-between gap-3 px-3"
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate font-medium">
                {selectedDeck ? selectedDeck.name : "My単語帳"}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {selectedDeck ? selectedDeck.vocabCount : defaultVocabCount}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[min(320px,calc(100vw-2rem))] rounded-xl p-1">
          {/* Default deck */}
          <DropdownMenuItem
            onClick={() => onSelect(null)}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">My単語帳</p>
              <p className="text-xs text-muted-foreground">手動で追加した単語</p>
            </div>
            <span className="text-sm tabular-nums text-muted-foreground">{defaultVocabCount}</span>
            <Check
              className={`h-4 w-4 shrink-0 text-primary ${selectedDeckId === null ? "" : "invisible"}`}
              strokeWidth={1.75}
            />
          </DropdownMenuItem>

          {decks.length > 0 && <DropdownMenuSeparator />}

          {/* AI generated decks */}
          {decks.map((deck) => (
            <DropdownMenuItem
              key={deck.id}
              onClick={() => onSelect(deck.id)}
              className="group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{deck.name}</p>
                {deck.description && (
                  <p className="truncate text-xs text-muted-foreground">{deck.description}</p>
                )}
              </div>
              <span className="text-sm tabular-nums text-muted-foreground">{deck.vocabCount}</span>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={(e) => handleRenameClick(deck, e)}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="デッキ名を変更"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDeleteClick(deck, e)}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                  aria-label="デッキを削除"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
              <Check
                className={`h-4 w-4 shrink-0 text-primary ${selectedDeckId === deck.id ? "" : "invisible"}`}
                strokeWidth={1.75}
              />
            </DropdownMenuItem>
          ))}

          {decks.length === 0 && (
            <div className="px-3 py-3 text-sm text-muted-foreground">
              <p>AIデッキはまだありません</p>
              <p className="mt-0.5 text-xs">「AI生成」から作成できます</p>
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">デッキを削除しますか</DialogTitle>
            <DialogDescription className="pt-2">
              「{deckToDelete?.name}」とその中の
              <span className="font-medium text-foreground">
                {deckToDelete?.vocabCount}件
              </span>
              の単語・表現がすべて削除されます。この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              デッキを削除
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rename dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">デッキ名を変更</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Input
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value.slice(0, DECK_NAME_MAX_LENGTH))}
                placeholder="デッキ名を入力"
                className="text-base"
                maxLength={DECK_NAME_MAX_LENGTH}
              />
              <p className="text-xs text-muted-foreground text-right">
                <span className="tabular-nums">{newDeckName.length}/{DECK_NAME_MAX_LENGTH}</span>
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setRenameDialogOpen(false)}
              >
                キャンセル
              </Button>
              <Button
                onClick={handleConfirmRename}
                disabled={!newDeckName.trim()}
              >
                変更する
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
