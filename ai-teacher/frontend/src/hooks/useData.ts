import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  documentsAPI, analysisAPI, quizzesAPI, flashcardsAPI,
  chatsAPI, plansAPI, analyticsAPI,
} from "@/lib/api";
import toast from "react-hot-toast";

// Django REST Framework's default pagination wraps list responses like:
//   { count: 12, next: "...", previous: null, results: [...] }
// instead of returning a bare array. This helper unwraps either shape safely,
// so pages can always assume they're working with a plain array.
function asList<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

// ── Documents ─────────────────────────────────────────────────────────────────
export function useDocuments() {
  return useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then(r => asList(r.data)),
  });
}

export function useDocument(id: number) {
  return useQuery({
    queryKey: ["document", id],
    queryFn: () => documentsAPI.get(id).then(r => r.data),
    enabled: !!id,
  });
}

export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => documentsAPI.upload(formData).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document uploaded! Processing started.");
    },
    onError: (e: any) => toast.error(e.response?.data?.error || "Upload failed."),
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => documentsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document deleted.");
    },
  });
}

// ── Analysis ──────────────────────────────────────────────────────────────────
export function useAnalysis(docId: number) {
  return useQuery({
    queryKey: ["analysis", docId],
    queryFn: () => analysisAPI.get(docId).then(r => r.data),
    enabled: !!docId,
    retry: 3,
    retryDelay: 3000,
  });
}

// ── Quizzes ───────────────────────────────────────────────────────────────────
export function useQuizzes(docId?: number) {
  return useQuery({
    queryKey: ["quizzes", docId],
    queryFn: () => quizzesAPI.list(docId).then(r => asList(r.data)),
  });
}

export function useQuiz(id: number) {
  return useQuery({
    queryKey: ["quiz", id],
    queryFn: () => quizzesAPI.get(id).then(r => r.data),
    enabled: !!id,
  });
}

export function useGenerateQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docId, options }: { docId: number; options: any }) =>
      quizzesAPI.generate(docId, options).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quizzes"] });
      toast.success("Quiz generated!");
    },
    onError: (e: any) => toast.error(e.response?.data?.error || "Quiz generation failed."),
  });
}

export function useSubmitQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => quizzesAPI.submit(data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quiz-results"] }),
  });
}

export function useQuizResults() {
  return useQuery({
    queryKey: ["quiz-results"],
    queryFn: () => quizzesAPI.results().then(r => asList(r.data)),
  });
}

// ── Flashcards ────────────────────────────────────────────────────────────────
export function useDecks() {
  return useQuery({
    queryKey: ["decks"],
    queryFn: () => flashcardsAPI.decks().then(r => asList(r.data)),
  });
}

export function useDeck(id: number) {
  return useQuery({
    queryKey: ["deck", id],
    queryFn: () => flashcardsAPI.deck(id).then(r => r.data),
    enabled: !!id,
  });
}

export function useGenerateFlashcards() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docId, count }: { docId: number; count?: number }) =>
      flashcardsAPI.generate(docId, count).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["decks"] });
      toast.success("Flashcards generated!");
    },
    onError: (e: any) => toast.error(e.response?.data?.error || "Generation failed."),
  });
}

export function useReviewCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, quality }: { cardId: number; quality: number }) =>
      flashcardsAPI.review(cardId, quality).then(r => r.data),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: ["deck"] }),
  });
}

// ── Chats ─────────────────────────────────────────────────────────────────────
export function useChats() {
  return useQuery({
    queryKey: ["chats"],
    queryFn: () => chatsAPI.list().then(r => asList(r.data)),
  });
}

export function useChat(id: number) {
  return useQuery({
    queryKey: ["chat", id],
    queryFn: () => chatsAPI.get(id).then(r => r.data),
    enabled: !!id,
  });
}

export function useCreateChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => chatsAPI.create(data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["chats"] }),
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ chatId, content }: { chatId: number; content: string }) =>
      chatsAPI.send(chatId, content).then(r => r.data),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: ["chat", vars.chatId] }),
    onError: (e: any) => toast.error(e.response?.data?.error || "Failed to send message."),
  });
}

// ── Study Plans ───────────────────────────────────────────────────────────────
export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: () => plansAPI.list().then(r => asList(r.data)),
  });
}

export function usePlan(id: number) {
  return useQuery({
    queryKey: ["plan", id],
    queryFn: () => plansAPI.get(id).then(r => r.data),
    enabled: !!id,
  });
}

export function useGeneratePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docId, data }: { docId: number; data: any }) =>
      plansAPI.generate(docId, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success("Study plan generated!");
    },
    onError: (e: any) => toast.error(e.response?.data?.error || "Generation failed."),
  });
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => analyticsAPI.dashboard().then(r => r.data),
    staleTime: 30_000,
  });
}
