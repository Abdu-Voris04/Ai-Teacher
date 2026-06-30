"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, RotateCcw, ChevronRight, Trash2, Plus, Lightbulb } from "lucide-react";
import {
  useDocuments, useDecks, useDeck, useGenerateFlashcards, useReviewCard,
} from "@/hooks/useData";
import { Button, Card, Badge, Spinner, EmptyState, Modal, Select } from "@/components/ui";
import { Document, FlashcardDeck, Flashcard } from "@/types";
import { flashcardsAPI } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

type View = "list" | "study";

const QUALITY_LABELS = [
  { q: 0, label: "Blank", color: "bg-red-500" },
  { q: 2, label: "Hard", color: "bg-orange-500" },
  { q: 3, label: "Good", color: "bg-amber-500" },
  { q: 4, label: "Easy", color: "bg-green-500" },
  { q: 5, label: "Perfect", color: "bg-emerald-600" },
];

const STATUS_COLORS: Record<string, string> = {
  new: "slate", learning: "blue", review: "amber", mastered: "green",
};

export default function FlashcardsPage() {
  const searchParams = useSearchParams();
  const preselectedDoc = searchParams.get("doc");
  const { data: docs = [] } = useDocuments();
  const { data: decks = [], isLoading } = useDecks();
  const generateCards = useGenerateFlashcards();
  const qc = useQueryClient();

  const [view, setView] = useState<View>("list");
  const [activeDeckId, setActiveDeckId] = useState<number | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [genDoc, setGenDoc] = useState(preselectedDoc || "");
  const [genCount, setGenCount] = useState("20");

  const readyDocs = (docs as Document[]).filter((d) => d.status === "ready");

  const handleGenerate = async () => {
    if (!genDoc) { toast.error("Select a document."); return; }
    await generateCards.mutateAsync({ docId: Number(genDoc), count: Number(genCount) });
    setShowGenerate(false);
  };

  const handleDeleteDeck = async (id: number) => {
    await flashcardsAPI.deleteDeck(id);
    qc.invalidateQueries({ queryKey: ["decks"] });
    toast.success("Deck deleted.");
  };

  if (view === "study" && activeDeckId) {
    return <StudyMode deckId={activeDeckId} onExit={() => setView("list")} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Flashcards</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Spaced repetition study</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setShowGenerate(true)}>Generate Deck</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : decks.length === 0 ? (
        <EmptyState icon={<BookOpen size={48} />} title="No flashcard decks"
          description="Generate your first deck from a document."
          action={<Button onClick={() => setShowGenerate(true)}>Generate Deck</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(decks as FlashcardDeck[]).map((deck) => (
            <Card key={deck.id} className="flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950 flex items-center justify-center text-green-600">
                  <BookOpen size={20} />
                </div>
                <button onClick={() => handleDeleteDeck(deck.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                  <Trash2 size={15} />
                </button>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200">{deck.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{deck.card_count} cards</p>
              </div>
              <Button size="sm" className="w-full" icon={<ChevronRight size={15} />}
                onClick={() => { setActiveDeckId(deck.id); setView("study"); }}>
                Study Now
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Flashcard Deck">
        <div className="space-y-4">
          <Select label="Document" value={genDoc} onChange={setGenDoc}
            options={[{ value: "", label: "Select a document…" }, ...readyDocs.map((d) => ({ value: String(d.id), label: d.title }))]} />
          <Select label="Number of Cards" value={genCount} onChange={setGenCount}
            options={["10", "20", "30", "40", "50"].map((v) => ({ value: v, label: v }))} />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowGenerate(false)}>Cancel</Button>
            <Button className="flex-1" loading={generateCards.isPending} onClick={handleGenerate}>Generate</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Study Mode ────────────────────────────────────────────────────────────────
function StudyMode({ deckId, onExit }: { deckId: number; onExit: () => void }) {
  const { data: deck, isLoading } = useDeck(deckId);
  const reviewCard = useReviewCard();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [showHint, setShowHint] = useState(false);

  if (isLoading) return <div className="flex justify-center py-20"><Spinner className="w-8 h-8" /></div>;
  if (!deck || !deck.cards?.length) return (
    <div className="text-center py-20">
      <p className="text-slate-500">No cards in this deck.</p>
      <Button className="mt-4" onClick={onExit}>Back</Button>
    </div>
  );

  const cards: Flashcard[] = deck.cards;
  const card = cards[index];
  const progress = Math.round(((index) / cards.length) * 100);

  const handleReview = async (quality: number) => {
    await reviewCard.mutateAsync({ cardId: card.id, quality });
    if (index + 1 >= cards.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setFlipped(false);
      setShowHint(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-md mx-auto text-center space-y-6 py-16 animate-fade-in">
        <div className="text-5xl">🎉</div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Deck Complete!</h2>
        <p className="text-slate-500">You reviewed all {cards.length} cards.</p>
        <div className="flex gap-3 justify-center">
          <Button variant="secondary" icon={<RotateCcw size={15} />} onClick={() => { setIndex(0); setFlipped(false); setDone(false); }}>Review Again</Button>
          <Button onClick={onExit}>Back to Decks</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-900 dark:text-white truncate max-w-xs">{deck.title}</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">{index + 1} / {cards.length}</span>
          <Button variant="ghost" size="sm" onClick={onExit}>Exit</Button>
        </div>
      </div>

      {/* Progress */}
      <div className="w-full bg-slate-200 dark:bg-surface-700 rounded-full h-1.5">
        <div className="bg-green-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Card */}
      <div className="perspective-1000">
        <div
          onClick={() => setFlipped((f) => !f)}
          className={`relative cursor-pointer min-h-[220px] rounded-2xl transition-all duration-500 ${
            flipped ? "shadow-lg" : "shadow-md hover:shadow-lg"
          }`}
          style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0)" }}
        >
          {/* Front */}
          <div className="absolute inset-0 bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 flex flex-col items-center justify-center text-center backface-hidden">
            <Badge color="blue" className="mb-3">Question</Badge>
            <p className="text-lg font-medium text-slate-800 dark:text-slate-200 leading-relaxed">{card.front}</p>
            {card.hint && !showHint && (
              <button onClick={(e) => { e.stopPropagation(); setShowHint(true); }}
                className="mt-4 text-xs text-amber-600 hover:underline flex items-center gap-1">
                <Lightbulb size={12} /> Show hint
              </button>
            )}
            {showHint && card.hint && (
              <p className="mt-3 text-xs text-amber-600 dark:text-amber-400 italic">{card.hint}</p>
            )}
            <p className="text-xs text-slate-400 mt-4">Click to reveal answer</p>
          </div>
          {/* Back */}
          <div className="absolute inset-0 bg-primary-50 dark:bg-primary-950 border border-primary-200 dark:border-primary-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center backface-hidden"
            style={{ transform: "rotateY(180deg)" }}>
            <Badge color="green" className="mb-3">Answer</Badge>
            <p className="text-base text-slate-800 dark:text-slate-200 leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {/* Rating buttons — only show after flip */}
      {flipped && (
        <div className="animate-fade-in">
          <p className="text-center text-sm text-slate-500 mb-3">How well did you know this?</p>
          <div className="flex gap-2 justify-center flex-wrap">
            {QUALITY_LABELS.map(({ q, label, color }) => (
              <button key={q} onClick={() => handleReview(q)}
                disabled={reviewCard.isPending}
                className={`px-4 py-2 rounded-lg text-white text-sm font-medium ${color} hover:opacity-90 transition-opacity disabled:opacity-50`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
