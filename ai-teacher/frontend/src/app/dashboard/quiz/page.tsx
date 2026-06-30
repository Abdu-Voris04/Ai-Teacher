"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Brain, CheckCircle, XCircle, ChevronRight, RotateCcw, Trophy, Clock } from "lucide-react";
import {
  useDocuments, useQuizzes, useQuiz, useGenerateQuiz, useSubmitQuiz, useQuizResults,
} from "@/hooks/useData";
import { Button, Card, Badge, Spinner, EmptyState, Select, Modal } from "@/components/ui";
import { Document, Quiz, Question } from "@/types";
import toast from "react-hot-toast";

type View = "list" | "taking" | "result";

export default function QuizPage() {
  const searchParams = useSearchParams();
  const preselectedDoc = searchParams.get("doc");

  const { data: docs = [] } = useDocuments();
  const { data: quizzes = [], isLoading } = useQuizzes();
  const { data: results = [] } = useQuizResults();
  const generateQuiz = useGenerateQuiz();

  const [view, setView] = useState<View>("list");
  const [activeQuizId, setActiveQuizId] = useState<number | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [genOptions, setGenOptions] = useState({
    document_id: preselectedDoc || "",
    quiz_type: "mixed",
    difficulty: "medium",
    count: "10",
  });
  const [resultData, setResultData] = useState<any>(null);

  const readyDocs = (docs as Document[]).filter((d) => d.status === "ready");

  const handleGenerate = async () => {
    if (!genOptions.document_id) { toast.error("Select a document."); return; }
    try {
      const quiz = await generateQuiz.mutateAsync({
        docId: Number(genOptions.document_id),
        options: { quiz_type: genOptions.quiz_type, difficulty: genOptions.difficulty, count: Number(genOptions.count) },
      });
      setShowGenerate(false);
      setActiveQuizId(quiz.id);
      setView("taking");
    } catch {}
  };

  if (view === "taking" && activeQuizId) {
    return <TakeQuiz quizId={activeQuizId} onFinish={(res) => { setResultData(res); setView("result"); }} onExit={() => setView("list")} />;
  }

  if (view === "result" && resultData) {
    return <QuizResult result={resultData} onRetry={() => { setResultData(null); setView("list"); }} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Quiz</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Test your knowledge</p>
        </div>
        <Button icon={<Brain size={16} />} onClick={() => setShowGenerate(true)}>Generate Quiz</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : quizzes.length === 0 ? (
        <EmptyState icon={<Brain size={48} />} title="No quizzes yet"
          description="Generate your first quiz from a document."
          action={<Button onClick={() => setShowGenerate(true)}>Generate Quiz</Button>} />
      ) : (
        <div className="grid gap-3">
          {(quizzes as Quiz[]).map((quiz) => {
            const quizResults = (results as any[]).filter((r) => r.quiz === quiz.id);
            const best = quizResults.length ? Math.max(...quizResults.map((r) => r.score)) : null;
            return (
              <Card key={quiz.id} className="flex items-center gap-4 p-4 hover:shadow-md transition-shadow">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  quiz.difficulty === "easy" ? "bg-green-100 dark:bg-green-950 text-green-600" :
                  quiz.difficulty === "medium" ? "bg-amber-100 dark:bg-amber-950 text-amber-600" :
                  "bg-red-100 dark:bg-red-950 text-red-600"}`}>
                  <Brain size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate">{quiz.title}</h3>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="text-xs text-slate-400">{quiz.question_count} questions</span>
                    <Badge color={quiz.difficulty === "easy" ? "green" : quiz.difficulty === "medium" ? "amber" : "red"}>
                      {quiz.difficulty}
                    </Badge>
                    <Badge color="slate">{quiz.quiz_type.replace("_", " ")}</Badge>
                    {best !== null && <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">Best: {best}%</span>}
                  </div>
                </div>
                <Button size="sm" icon={<ChevronRight size={15} />}
                  onClick={() => { setActiveQuizId(quiz.id); setView("taking"); }}>
                  Start
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Generate modal */}
      <Modal open={showGenerate} onClose={() => setShowGenerate(false)} title="Generate New Quiz">
        <div className="space-y-4">
          <Select label="Document" value={genOptions.document_id}
            onChange={(v) => setGenOptions((o) => ({ ...o, document_id: v }))}
            options={[{ value: "", label: "Select a document…" }, ...readyDocs.map((d) => ({ value: String(d.id), label: d.title }))]} />
          <Select label="Quiz Type" value={genOptions.quiz_type}
            onChange={(v) => setGenOptions((o) => ({ ...o, quiz_type: v }))}
            options={[
              { value: "mixed", label: "Mixed" },
              { value: "multiple_choice", label: "Multiple Choice" },
              { value: "true_false", label: "True / False" },
              { value: "fill_blank", label: "Fill in the Blank" },
            ]} />
          <Select label="Difficulty" value={genOptions.difficulty}
            onChange={(v) => setGenOptions((o) => ({ ...o, difficulty: v }))}
            options={[{ value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard" }]} />
          <Select label="Number of Questions" value={genOptions.count}
            onChange={(v) => setGenOptions((o) => ({ ...o, count: v }))}
            options={["5", "10", "15", "20", "30"].map((v) => ({ value: v, label: v }))} />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowGenerate(false)}>Cancel</Button>
            <Button className="flex-1" loading={generateQuiz.isPending} onClick={handleGenerate}>Generate</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Take Quiz ─────────────────────────────────────────────────────────────────
function TakeQuiz({ quizId, onFinish, onExit }: { quizId: number; onFinish: (res: any) => void; onExit: () => void }) {
  const { data: quiz, isLoading } = useQuiz(quizId);
  const submitQuiz = useSubmitQuiz();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startTime] = useState(Date.now());
  const [submitted, setSubmitted] = useState(false);

  if (isLoading) return <div className="flex justify-center py-20"><Spinner className="w-8 h-8" /></div>;
  if (!quiz) return null;

  const questions: Question[] = quiz.questions;
  const q = questions[current];
  const total = questions.length;
  const progress = Math.round(((current + 1) / total) * 100);
  const answered = Object.keys(answers).length;

  const selectAnswer = (ans: string) => {
    setAnswers((a) => ({ ...a, [String(q.id)]: ans }));
  };

  const handleSubmit = async () => {
    if (submitted) return;
    setSubmitted(true);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);
    try {
      const result = await submitQuiz.mutateAsync({ quiz: quizId, answers, time_taken: timeTaken });
      onFinish(result);
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Submission failed.");
      setSubmitted(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-slate-900 dark:text-white truncate max-w-xs">{quiz.title}</h1>
          <p className="text-sm text-slate-500">Question {current + 1} of {total}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onExit}>Exit</Button>
      </div>

      {/* Progress */}
      <div className="w-full bg-slate-200 dark:bg-surface-700 rounded-full h-2">
        <div className="bg-primary-600 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Question card */}
      <Card className="space-y-5">
        <div>
          <Badge color="slate" className="mb-3">{q.question_type.replace("_", " ")}</Badge>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">{q.text}</h2>
        </div>

        {q.question_type === "fill_blank" ? (
          <input
            className="input"
            placeholder="Type your answer…"
            value={answers[String(q.id)] ?? ""}
            onChange={(e) => selectAnswer(e.target.value)}
          />
        ) : (
          <div className="space-y-2">
            {q.options.map((opt) => {
              const selected = answers[String(q.id)] === opt;
              return (
                <button key={opt} onClick={() => selectAnswer(opt)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-all ${
                    selected
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300"
                      : "border-slate-200 dark:border-slate-600 hover:border-primary-300 hover:bg-slate-50 dark:hover:bg-surface-700 text-slate-700 dark:text-slate-300"
                  }`}>
                  {opt}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="secondary" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0}>← Prev</Button>
        <span className="text-xs text-slate-400">{answered}/{total} answered</span>
        {current < total - 1 ? (
          <Button onClick={() => setCurrent((c) => c + 1)}>Next →</Button>
        ) : (
          <Button loading={submitQuiz.isPending || submitted} onClick={handleSubmit}
            icon={<Trophy size={15} />}>Submit Quiz</Button>
        )}
      </div>
    </div>
  );
}

// ── Quiz Result ───────────────────────────────────────────────────────────────
function QuizResult({ result, onRetry }: { result: any; onRetry: () => void }) {
  const score = result.score;
  const color = score >= 80 ? "text-green-600" : score >= 60 ? "text-amber-600" : "text-red-600";
  const emoji = score >= 80 ? "🏆" : score >= 60 ? "👍" : "📚";
  const mins = Math.floor((result.time_taken ?? 0) / 60);
  const secs = (result.time_taken ?? 0) % 60;

  return (
    <div className="max-w-md mx-auto text-center space-y-6 animate-slide-up py-8">
      <div className="text-6xl">{emoji}</div>
      <div>
        <div className={`text-5xl font-bold ${color}`}>{score}%</div>
        <p className="text-slate-500 dark:text-slate-400 mt-2">
          {result.correct_answers} / {result.total_questions} correct
        </p>
        {result.time_taken > 0 && (
          <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-1">
            <Clock size={12} /> {mins}m {secs}s
          </p>
        )}
      </div>
      <Card>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Score</span><span className="font-semibold">{score}%</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Correct</span><span className="font-semibold text-green-600">{result.correct_answers}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Incorrect</span><span className="font-semibold text-red-500">{result.total_questions - result.correct_answers}</span></div>
        </div>
      </Card>
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" icon={<RotateCcw size={15} />} onClick={onRetry}>Back to Quizzes</Button>
      </div>
    </div>
  );
}
